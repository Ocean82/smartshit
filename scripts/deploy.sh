#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# SmartSht Production Deployment Script
#
# Runs ON the server (invoked by deploy-remote.sh or manually).
# Performs: pull → install → build → deploy → health check → rollback on failure.
#
# Usage:
#   ./scripts/deploy.sh              # full deploy (frontend + server)
#   ./scripts/deploy.sh --server     # server only (skip frontend build)
#   ./scripts/deploy.sh --frontend   # frontend only (skip server restart)
# ─────────────────────────────────────────────────────────────────────────────

set -euo pipefail

# The whole script is one { ... } block so bash parses it fully before running.
# Without this, `git reset --hard` below rewrites this file mid-run and bash
# keeps reading the new file at the old byte offset (undefined behavior).
{

# ─── Configuration ────────────────────────────────────────────────────────────

APP_DIR="/opt/smartsht/current"
SHARED_ENV="/opt/smartsht/.env"
LOGS_DIR="/opt/smartsht/logs"
FRONTEND_DEST="/var/www/smartsht/app"
PM2_PROCESS="smartsht-api"
# Strict readiness: 503 (curl -f fails → rollback) when a deploy-critical
# subsystem (DB, S3, Clerk) is down. Plain /health always returns 200 and only
# reflects AI-provider liveness, so it would report a DB-broken deploy healthy.
HEALTH_URL="http://127.0.0.1:8787/health?strict=1"
HEALTH_TIMEOUT=30
DEPLOY_LOG="${LOGS_DIR}/deploy.log"
# Records the commit that finished deploying (build + restart + health OK). It is
# written ONLY at the end of a successful run, so it survives `git reset --hard`
# and is the honest answer to "what is actually running?".
DEPLOYED_FILE="/opt/smartsht/.deployed-commit"

# ─── Utilities ────────────────────────────────────────────────────────────────

timestamp() { date '+%Y-%m-%d %H:%M:%S'; }
log() { echo "[$(timestamp)] $*" | tee -a "$DEPLOY_LOG"; }
die() { log "FATAL: $*"; exit 1; }

# `npm ci ... | tail -3` prints three lines even on failure, and those lines were
# just npm's banner: a failed install reported only "npm error / Node.js vX". Keep
# the whole output, but show it only when the command actually fails.
npm_step() {
  local label="$1"; shift
  local out
  if ! out=$(npm "$@" 2>&1); then
    log "FATAL: ${label} failed (npm $*)"
    printf '%s
' "$out" | tail -40 | tee -a "$DEPLOY_LOG"
    exit 1
  fi
  printf '%s
' "$out" | tail -3 | tee -a "$DEPLOY_LOG"
}

# ─── Argument Parsing ─────────────────────────────────────────────────────────

DEPLOY_SERVER=true
DEPLOY_FRONTEND=true

for arg in "$@"; do
  case "$arg" in
    --server)   DEPLOY_FRONTEND=false ;;
    --frontend) DEPLOY_SERVER=false ;;
    --help|-h)
      echo "Usage: deploy.sh [--server|--frontend]"
      echo "  (no args)    Full deploy: frontend + server"
      echo "  --server     Server only: pull, build server, restart PM2"
      echo "  --frontend   Frontend only: pull, build UI, copy to www"
      exit 0
      ;;
    *)
      die "Unknown flag: $arg (allowed: --server, --frontend)"
      ;;
  esac
done

# ─── Pre-flight Checks ───────────────────────────────────────────────────────

log "═══ Deploy started (server=$DEPLOY_SERVER, frontend=$DEPLOY_FRONTEND) ═══"

[ -d "$APP_DIR" ] || die "App directory missing: $APP_DIR"
[ -f "$SHARED_ENV" ] || die "Shared env missing: $SHARED_ENV"
command -v node >/dev/null || die "Node.js not found"
command -v pm2 >/dev/null || die "PM2 not found"

cd "$APP_DIR"

# Record current commit for rollback. A re-exec (below) passes the original one
# through, since HEAD has already moved to the new commit by then.
PREV_COMMIT="${SMARTSHT_DEPLOY_PREV:-$(git rev-parse HEAD)}"
log "Current commit: ${PREV_COMMIT:0:8}"

# ─── Pull Latest Code ─────────────────────────────────────────────────────────

log "Pulling latest from origin/main..."
git fetch origin main --quiet
git reset --hard origin/main --quiet
NEW_COMMIT=$(git rev-parse HEAD)

# This process is still the OLD deploy.sh (bash read it before the reset). If
# the update changed this script, hand over to the new version so new deploy
# steps run in the same deploy, not the next one. Guarded to re-exec once.
if [ -z "${SMARTSHT_DEPLOY_PREV:-}" ] && ! git diff --quiet "$PREV_COMMIT" "$NEW_COMMIT" -- scripts/deploy.sh; then
  log "deploy.sh changed in this update - re-running the new version"
  SMARTSHT_DEPLOY_PREV="$PREV_COMMIT" exec bash "$APP_DIR/scripts/deploy.sh" "$@"
fi
log "Updated to: ${NEW_COMMIT:0:8}"

# "Nothing to do" must mean the target commit is the one that last finished
# deploying — NOT merely the commit the box happens to have checked out. A deploy
# that dies after `git reset --hard` (e.g. during `npm ci`) leaves HEAD on the new
# commit with the old build still running; keying the skip off HEAD made that box
# permanently un-deployable, silently, until someone forced a rollback by hand.
DEPLOYED_COMMIT=""
[ -f "$DEPLOYED_FILE" ] && DEPLOYED_COMMIT=$(cat "$DEPLOYED_FILE")

# Missing models should still trigger a repair pass (fresh checkout / wiped server).
MISSING_MODELS=""
if [ "$DEPLOY_SERVER" = true ] && [ ! -f server/models/minilm/model.onnx ]; then
  MISSING_MODELS="$MISSING_MODELS server-model"
fi
if [ "$DEPLOY_FRONTEND" = true ] && [ ! -f public/models/minilm/model.onnx ]; then
  MISSING_MODELS="$MISSING_MODELS client-model"
fi

if [ "$DEPLOYED_COMMIT" = "$NEW_COMMIT" ] && [ "$PREV_COMMIT" = "$NEW_COMMIT" ] && [ -z "$MISSING_MODELS" ]; then
  log "Already at deployed commit ${NEW_COMMIT:0:8} — nothing to deploy."
  exit 0
fi

if [ "$DEPLOYED_COMMIT" != "$NEW_COMMIT" ]; then
  # The common case after a failed run: the box checked the target out but never
  # finished deploying it, so deploy it now instead of skipping.
  log "Last completed deploy: ${DEPLOYED_COMMIT:-<none recorded>}; target: ${NEW_COMMIT:0:8}"
fi

if [ "$PREV_COMMIT" = "$NEW_COMMIT" ] && [ -n "$MISSING_MODELS" ]; then
  log "No code changes, but missing:${MISSING_MODELS}. Running model repair only."
fi

# Show what changed (only when there is a real change)
if [ "$PREV_COMMIT" != "$NEW_COMMIT" ]; then
  log "Changes: $(git log --oneline "${PREV_COMMIT}..${NEW_COMMIT}" | wc -l) commit(s)"
fi

# ─── Install Dependencies ─────────────────────────────────────────────────────

# NOTE: `xlsx` is pinned to file:vendor/xlsx-0.20.3.tgz (committed to the repo),
# so `npm ci` resolves it from disk with no SheetJS CDN fetch. The git reset
# above must keep vendor/ intact — if npm ci errors on that path, the tarball
# was dropped in transit; restore vendor/xlsx-0.20.3.tgz and retry.
log "Installing root dependencies..."
npm_step "root npm ci" ci --loglevel=warn

if [ "$DEPLOY_SERVER" = true ]; then
  log "Installing server dependencies (including build tools)..."
  npm_step "server npm ci" ci --prefix server --loglevel=warn
fi

# ─── Sync Environment ─────────────────────────────────────────────────────────

# Server .env is maintained separately from the repo — copy shared env if newer
if [ "$SHARED_ENV" -nt "$APP_DIR/server/.env" ]; then
  log "Syncing shared .env → server/.env"
  cp "$SHARED_ENV" "$APP_DIR/server/.env"
  chmod 600 "$APP_DIR/server/.env"
fi

# Guard against stale BurntBeats Stripe cutover leftovers. Prefer failing the
# deploy before PM2 restart over serving checkout against the wrong account.
# Canonical IDs live in scripts/smartsht-stripe-prices.env (rotate there + ENV).
assert_smartsht_stripe_env() {
  local env_file="$1"
  local prices_file="$APP_DIR/scripts/smartsht-stripe-prices.env"
  [ -f "$env_file" ] || die "Env file missing for Stripe checks: $env_file"
  [ -f "$prices_file" ] || die "Missing $prices_file — cannot validate Stripe price IDs"
  # shellcheck disable=SC1090
  set -a
  # shellcheck disable=SC1091
  source "$prices_file"
  set +a
  [ -n "${SMARTSHT_STRIPE_PRICE_MONTHLY:-}" ] || die "SMARTSHT_STRIPE_PRICE_MONTHLY unset in $prices_file"
  [ -n "${SMARTSHT_STRIPE_PRICE_ANNUAL:-}" ] || die "SMARTSHT_STRIPE_PRICE_ANNUAL unset in $prices_file"
  [ -n "${SMARTSHT_STRIPE_SECRET_PREFIX:-}" ] || die "SMARTSHT_STRIPE_SECRET_PREFIX unset in $prices_file"

  if grep -qE '^STRIPE_PRICE_ID(_ANNUAL)?=price_[A-Za-z0-9]*P38C54' "$env_file"; then
    die "BurntBeats Stripe price IDs (P38C54…) found in $env_file — use SmartSht prices (CpwOYArhO2)"
  fi
  if ! grep -qE "^STRIPE_SECRET_KEY=${SMARTSHT_STRIPE_SECRET_PREFIX}" "$env_file"; then
    die "STRIPE_SECRET_KEY in $env_file is not the SmartSht live key (expected ${SMARTSHT_STRIPE_SECRET_PREFIX}…)"
  fi
  if ! grep -qE "^STRIPE_PRICE_ID=${SMARTSHT_STRIPE_PRICE_MONTHLY}$" "$env_file"; then
    die "STRIPE_PRICE_ID must be SmartSht monthly ${SMARTSHT_STRIPE_PRICE_MONTHLY}"
  fi
  if ! grep -qE "^STRIPE_PRICE_ID_ANNUAL=${SMARTSHT_STRIPE_PRICE_ANNUAL}$" "$env_file"; then
    die "STRIPE_PRICE_ID_ANNUAL must be SmartSht annual ${SMARTSHT_STRIPE_PRICE_ANNUAL}"
  fi
  if ! grep -qE '^STRIPE_WEBHOOK_SECRET=whsec_' "$env_file"; then
    die "STRIPE_WEBHOOK_SECRET missing/invalid in $env_file"
  fi
  log "Stripe env: SmartSht account fingerprints OK"
}

if [ "$DEPLOY_SERVER" = true ]; then
  assert_smartsht_stripe_env "$SHARED_ENV"
fi

# ─── ONNX Model Self-Heal (non-fatal) ────────────────────────────────────────
# MiniLM ONNX assets are gitignored, so a fresh checkout (or wiped server)
# would lack them. Ensure they exist before the frontend build embeds
# public/models/ into dist/ and before the server serves Path B inference.
# Each step is non-fatal (WARN on failure) so a Hugging Face network outage
# cannot block a code deploy.

run_model_step() {
  if ! "$@" 2>&1 | tee -a "$DEPLOY_LOG" | tail -2; then
    log "WARN: model step failed (non-fatal): $*"
  fi
}

if [ "$DEPLOY_SERVER" = true ] && [ ! -f server/models/minilm/model.onnx ]; then
  log "Syncing server MiniLM model (server/models/minilm)..."
  run_model_step npm run model:copy-deploy
fi

if [ "$DEPLOY_FRONTEND" = true ] && [ ! -f public/models/minilm/model.onnx ]; then
  log "Syncing client MiniLM model (public/models/minilm, quantized)..."
  run_model_step npm run model:copy-deploy -- --public-only
fi

# Always attempt precompute when the server MiniLM weights are present: the
# script reads server/models/minilm/model.onnx and writes
# public/models/minilm/intent-vectors.bin + capability-vectors.bin. It
# self-skips (cheap header read) if the binaries already match the current
# phrase sets, and regenerates when shared/intentPhrases.js or
# shared/capabilities.js has changed. Gating on output absence alone would
# ship stale vectors after a phrase edit. Runs for frontend deploys too:
# the vectors are frontend assets, so gating on DEPLOY_SERVER alone shipped
# a stale capability-vectors.bin on --frontend deploys (the runtime hash
# guard kept it correct via bootstrap, just slow). Non-fatal on failure.
if { [ "$DEPLOY_SERVER" = true ] || [ "$DEPLOY_FRONTEND" = true ]; } && [ -f server/models/minilm/model.onnx ]; then
  log "Ensuring intent + capability vectors are current (from server MiniLM → public/models/minilm/*-vectors.bin)..."
  run_model_step npm run model:precompute
fi

# ─── Build Frontend ───────────────────────────────────────────────────────────

# Reusable function: build dist/ and mirror it to FRONTEND_DEST. Called by the
# normal deploy path and again by the rollback path to restore the old frontend.
mirror_frontend() {
  # Optional arg "verify": also run the Clerk-key bundle check (forward deploys only;
  # the rollback path must not depend on files added after the previous commit).
  local verify_key="${1:-}"
  log "Building frontend (vite)..."
  # Vite `--mode production` loads repo `.env.production`, which only has
  # placeholders (git reset --hard restores them every deploy). Overlay real
  # VITE_* values from the shared secrets file so the publishable key (and any
  # other client env) is baked correctly. Process env wins over .env files.
  if [ -f "$SHARED_ENV" ]; then
    while IFS= read -r line || [ -n "$line" ]; do
      case "$line" in
        VITE_*=*)
          key=${line%%=*}
          val=${line#*=}
          export "$key=$val"
          ;;
      esac
    done < <(grep -E '^VITE_[A-Z0-9_]+=' "$SHARED_ENV" || true)
    if [ -z "${VITE_CLERK_PUBLISHABLE_KEY:-}" ] || [[ "${VITE_CLERK_PUBLISHABLE_KEY}" == *... ]]; then
      log "FATAL: VITE_CLERK_PUBLISHABLE_KEY missing or still a placeholder in $SHARED_ENV"
      return 1
    fi
    log "Frontend build env: VITE_CLERK_PUBLISHABLE_KEY is set (len=${#VITE_CLERK_PUBLISHABLE_KEY})"
  else
    log "FATAL: shared env missing at $SHARED_ENV (required for VITE_* bake)"
    return 1
  fi
  npx vite build --mode production 2>&1 | tail -5

  if [ ! -f dist/index.html ]; then
    log "Frontend build failed — dist/index.html not found"
    return 1
  fi

  # The WASM engines are emitted as external files under dist/assets/, not
  # inlined into index.html. If they're missing the app loads but can't run
  # formulas, so treat their absence as a build failure (→ rollback).
  WASM_COUNT=$(find dist/assets -maxdepth 1 -name '*.wasm' 2>/dev/null | wc -l)
  if [ "$WASM_COUNT" -eq 0 ]; then
    log "Frontend build failed — no .wasm engines found under dist/assets/"
    return 1
  fi
  log "Frontend WASM engines present: ${WASM_COUNT} file(s)"
  if [ "$verify_key" = verify ]; then
    node scripts/check-clerk-key.mjs || return 1
  fi

  BUNDLE_SIZE=$(du -sh dist/index.html | cut -f1)
  log "Frontend bundle: $BUNDLE_SIZE"

  log "Mirroring dist/ → $FRONTEND_DEST"
  if command -v rsync >/dev/null 2>&1; then
    # Full tree mirror: index.html + app/ + assets/ + models/ + sw.js + .well-known.
    # --delay-updates stages new files and renames them at the end, shrinking the
    # window where the new index.html is live but hashed assets are still copying.
    sudo rsync -a --delete --delay-updates dist/ "$FRONTEND_DEST/"
  else
    sudo cp -rf dist/. "$FRONTEND_DEST/"
    echo "  (rsync not found — copied without pruning stale hashed assets)"
  fi
  sudo chown -R www-data:www-data "$FRONTEND_DEST"
  log "Frontend deployed ✓"
}

FRONTEND_MIRRORED=false

if [ "$DEPLOY_FRONTEND" = true ]; then
  mirror_frontend verify || die "Frontend build/mirror failed"
  FRONTEND_MIRRORED=true
fi

# ─── Landing statics (index/terms/privacy/404/screenshot + brand assets) ───
# The landing webroot (/var/www/smartsht) is the domain root. Landing-specific
# files ship from landing/. Shared root assets (favicons, og-image, logo,
# robots/sitemap/llms, security.txt) are maintained in public/ as the single
# source of truth — Vite copies them into /app/ automatically, and this step
# mirrors the same set to the domain root so the two copies cannot drift.
# Rsync WITHOUT --delete: /var/www/smartsht also holds app/ and the nginx conf
# copy, and must never be pruned from the landing folder.
BRAND_FILES="apple-touch-icon.png favicon-16x16.png favicon-32x32.png favicon-48x48.png favicon.ico favicon.svg llms.txt logo.png og-image.png robots.txt sitemap.xml smart-favicon.png"

sync_brand_assets() {
  for f in $BRAND_FILES; do
    [ -f "$APP_DIR/public/$f" ] || die "Missing brand asset (must be tracked in public/): $f"
    sudo cp -f "$APP_DIR/public/$f" "/var/www/smartsht/$f"
  done
  # RFC 9116 security.txt — nested under .well-known/, not covered by $BRAND_FILES
  [ -f "$APP_DIR/public/.well-known/security.txt" ] || die "Missing brand asset: public/.well-known/security.txt"
  sudo install -D -m 644 "$APP_DIR/public/.well-known/security.txt" "/var/www/smartsht/.well-known/security.txt"
}

if [ -d "$APP_DIR/landing" ]; then
  # Keep Accept: text/markdown siblings + nginx token headers in sync with HTML.
  # Skipping this leaves agents on stale .md / wrong x-markdown-tokens.
  log "Generating landing markdown (Accept: text/markdown)..."
  (cd "$APP_DIR" && npm run markdown:pages) \
    || die "landing markdown generation failed"

  # Fail closed if generation wrote .md but left nginx token markers stale
  # (partial write / hand-edited conf). Same check as the unit test.
  log "Verifying markdown ↔ nginx token sync..."
  (cd "$APP_DIR" && node --input-type=module -e "
    import { readFileSync } from 'node:fs'
    import { applyTokenMarkers, renderLandingMarkdown } from './scripts/markdownForAgents.mjs'
    const pages = renderLandingMarkdown()
    const conf = readFileSync('./landing/smartsht.nginx.conf', 'utf8')
    if (applyTokenMarkers(conf, pages) !== conf) {
      console.error('nginx x-markdown-tokens markers are out of sync with generated .md')
      process.exit(1)
    }
    for (const page of pages) {
      const committed = readFileSync('./landing/' + page.markdownFile, 'utf8')
      if (committed !== page.markdown) {
        console.error(page.markdownFile + ' is out of sync with HTML')
        process.exit(1)
      }
    }
    console.log('markdown sync ok (' + pages.length + ' pages)')
  ") || die "landing markdown sync check failed"

  for f in index.md terms.md privacy.md works-with-excel-and-sheets.md formula-auditor.md bank-csv-categorizer.md spreadsheet-templates.md excel-sum-not-adding-up.md excel-numbers-stored-as-text.md excel-sum-missing-rows.md excel-inconsistent-formula.md vlookup-returns-wrong-value.md excel-circular-reference-warning.md; do
    [ -f "$APP_DIR/landing/$f" ] || die "Missing generated landing/$f after markdown:pages"
  done

  log "Syncing landing statics to /var/www/smartsht..."
  if command -v rsync >/dev/null 2>&1; then
    sudo rsync -a \
      --exclude 'smartsht.nginx.conf' \
      --exclude 'security-headers.inc' \
      "$APP_DIR/landing/" /var/www/smartsht/
  else
    for f in index.html index.md terms.html terms.md privacy.html privacy.md works-with-excel-and-sheets.html works-with-excel-and-sheets.md formula-auditor.html formula-auditor.md bank-csv-categorizer.html bank-csv-categorizer.md spreadsheet-templates.html spreadsheet-templates.md excel-sum-not-adding-up.html excel-sum-not-adding-up.md excel-numbers-stored-as-text.html excel-numbers-stored-as-text.md excel-sum-missing-rows.html excel-sum-missing-rows.md excel-inconsistent-formula.html excel-inconsistent-formula.md vlookup-returns-wrong-value.html vlookup-returns-wrong-value.md excel-circular-reference-warning.html excel-circular-reference-warning.md 404.html screenshot.png screenshot.webp screenshot-1350.webp auditor-panel.png auditor-panel.webp auditor-panel-1350.webp smart-logo.png smart-logo.webp; do
      if [ -f "$APP_DIR/landing/$f" ]; then
        sudo cp "$APP_DIR/landing/$f" "/var/www/smartsht/$f"
      fi
    done
    echo "  (rsync not found — copied landing files individually)"
  fi
  sync_brand_assets
  sudo chown -R www-data:www-data /var/www/smartsht
  log "Landing statics synced ✓"
fi

# ─── Nginx (CSP, sw.js cache, markdown negotiation) ──────────────────────────
# Always apply the repo site config. Skipping this leaves browsers on a stale
# CSP (WASM / Cloudflare Insights / Clerk CAPTCHA blocked) and breaks
# Accept: text/markdown (snippet include + $wants_markdown map).
#
# Order matters: install security-headers.inc BEFORE the site conf. Markdown
# and cache locations `include` that snippet; nginx -t fails if it is missing,
# and a missing include would also strip CSP from negotiated responses.
if [ -f "$APP_DIR/landing/smartsht.nginx.conf" ]; then
  log "Installing nginx site config..."
  [ -f "$APP_DIR/landing/security-headers.inc" ] || die "Missing landing/security-headers.inc"
  grep -q 'Content-Security-Policy' "$APP_DIR/landing/security-headers.inc" \
    || die "landing/security-headers.inc is missing Content-Security-Policy"
  grep -q 'include /etc/nginx/snippets/smartsht-security-headers.conf' \
    "$APP_DIR/landing/smartsht.nginx.conf" \
    || die "smartsht.nginx.conf must include smartsht-security-headers.conf"

  sudo mkdir -p /etc/nginx/snippets
  sudo cp "$APP_DIR/landing/security-headers.inc" /etc/nginx/snippets/smartsht-security-headers.conf
  [ -f /etc/nginx/snippets/smartsht-security-headers.conf ] \
    || die "Failed to install /etc/nginx/snippets/smartsht-security-headers.conf"
  grep -q 'Content-Security-Policy' /etc/nginx/snippets/smartsht-security-headers.conf \
    || die "Installed security-headers snippet lost Content-Security-Policy"

  sudo cp "$APP_DIR/landing/smartsht.nginx.conf" /var/www/smartsht/smartsht.nginx.conf
  sudo cp "$APP_DIR/landing/smartsht.nginx.conf" /etc/nginx/sites-available/smartsht.com
  sudo ln -sfn /etc/nginx/sites-available/smartsht.com /etc/nginx/sites-enabled/smartsht.com
  if sudo nginx -t; then
    sudo systemctl reload nginx
    log "nginx reloaded ✓"
  else
    die "nginx -t failed — site config not reloaded (check security-headers snippet + site conf)"
  fi
fi

# ─── Build & Restart Server ───────────────────────────────────────────────────

if [ "$DEPLOY_SERVER" = true ]; then
  log "Building server (tsc)..."
  npm run build --prefix server 2>&1 | tail -3

  if [ ! -f server/dist/server/src/index.js ]; then
    die "Server build failed — dist/server/src/index.js not found"
  fi

  # Apply pending DB migrations BEFORE the restart: new code may read columns a
  # migration adds (e.g. 008 shares.shared_by_name), so the old process keeps
  # serving until the schema is ready. The runner is idempotent (skips applied
  # files, one transaction per file). A failure aborts here, before the restart.
  log "Applying database migrations..."
  DB_URL="$(sed -n 's/^DATABASE_URL=//p' "$SHARED_ENV" | tail -1)"
  [ -n "$DB_URL" ] || die "DATABASE_URL missing in $SHARED_ENV - cannot run migrations"
  if ! MIGRATE_OUT=$(cd "$APP_DIR/server" && DATABASE_URL="$DB_URL" npm run migrate 2>&1); then
    printf '%s\n' "$MIGRATE_OUT" | tail -20 | tee -a "$DEPLOY_LOG"
    die "Database migration failed - not restarting (old build keeps serving)"
  fi
  printf '%s\n' "$MIGRATE_OUT" | grep -E 'Applied|Failed' | tee -a "$DEPLOY_LOG" || true
  log "Restarting PM2 process: $PM2_PROCESS..."
  pm2 restart "$PM2_PROCESS" --update-env 2>&1 | tail -3

  # ─── Health Check ─────────────────────────────────────────────────────────
  log "Waiting for health check (max ${HEALTH_TIMEOUT}s)..."
  HEALTHY=false
  for i in $(seq 1 "$HEALTH_TIMEOUT"); do
    if curl -sf "$HEALTH_URL" >/dev/null 2>&1; then
      HEALTHY=true
      break
    fi
    sleep 1
  done

  if [ "$HEALTHY" = true ]; then
    log "Server healthy after ${i}s ✓"
  else
    log "HEALTH CHECK FAILED — rolling back..."
    git reset --hard "$PREV_COMMIT" --quiet
    npm ci --loglevel=warn 2>&1 | tail -1
    npm ci --prefix server --loglevel=warn 2>&1 | tail -1
    npm run build --prefix server 2>&1 | tail -1
    pm2 restart "$PM2_PROCESS" --update-env 2>&1 | tail -1

    # If we already mirrored the NEW frontend to the webroot, it now mismatches
    # the rolled-back server. Rebuild from PREV_COMMIT and remirror so the live
    # SPA matches the running API. Non-fatal: a build failure here leaves the
    # new frontend up, which we surface loudly rather than aborting the rollback.
    if [ "$FRONTEND_MIRRORED" = true ]; then
      log "Restoring frontend from ${PREV_COMMIT:0:8}..."
      if mirror_frontend; then
        log "Frontend rolled back ✓"
      else
        log "WARN: frontend rollback build failed — live SPA may be newer than the API"
      fi
    fi

    die "Deploy rolled back to ${PREV_COMMIT:0:8}. Check $LOGS_DIR/error.log"
  fi
fi

# ─── Finalize ─────────────────────────────────────────────────────────────────

# Record success LAST: everything above can abort, and an aborted run must not
# leave behind a marker claiming this commit is live.
printf '%s
' "$NEW_COMMIT" > "$DEPLOYED_FILE"
log "Recorded deployed commit: ${NEW_COMMIT:0:8} → $DEPLOYED_FILE"

log "═══ Deploy complete: ${PREV_COMMIT:0:8} → ${NEW_COMMIT:0:8} ═══"
echo ""
echo "  Frontend: https://smartsht.com/app"
echo "  API:      https://smartsht.com/health"
echo "  Logs:     pm2 logs smartsht-api --lines 20"
echo ""
exit 0
}
