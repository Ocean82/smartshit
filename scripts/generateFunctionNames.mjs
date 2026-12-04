/**
 * Build src/data/functionNames/<language>.json from PhpSpreadsheet's locale files.
 *
 * Each language file maps an English function name to the name Excel uses in that language
 * (SUM -> SUMME in German), plus the TRUE and FALSE words. Only names that differ from the
 * English one are kept. PhpSpreadsheet is MIT licensed; see src/data/functionNames/NOTICE.md.
 *
 * Run: node scripts/generateFunctionNames.mjs "D:/gits/PhpSpreadsheet-master/PhpSpreadsheet-master/src/PhpSpreadsheet/Calculation/locale"
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = path.join(ROOT, 'src', 'data', 'functionNames')
const LINE = /^([A-Za-z0-9_.]+)\s*=\s*(\S+)\s*$/

/** Every English-name to local-name pair of one `functions` file, same-name pairs included. */
export function parsePairs(text) {
  const pairs = []
  for (const raw of text.split(/\r?\n/)) {
    if (raw.startsWith('#')) continue
    const m = LINE.exec(raw)
    if (m) pairs.push([m[1].toUpperCase(), m[2].toUpperCase()])
  }
  return pairs
}

/**
 * The names worth keeping for one language: those that differ from English, minus any whose
 * local name is also an English function name (Danish TIME is HOUR, but English TIME is a different
 * function) and any local name shared by two functions. Dropping them keeps reading and writing
 * exact inverses; those few functions are shown and accepted in English.
 */
export function usableNames(pairs, englishNames) {
  const used = new Map()
  for (const [, local] of pairs) used.set(local, (used.get(local) ?? 0) + 1)
  const out = {}
  const dropped = []
  for (const [english, local] of pairs) {
    if (local === english) continue
    if (englishNames.has(local) || used.get(local) > 1) dropped.push(`${english}=${local}`)
    else out[english] = local
  }
  return { names: Object.fromEntries(Object.entries(out).sort(([a], [b]) => a.localeCompare(b))), dropped }
}

function main() {
  const source = process.argv[2]
  if (!source) {
    console.error('Usage: node scripts/generateFunctionNames.mjs <PhpSpreadsheet Calculation/locale directory>')
    process.exit(1)
  }
  const languages = fs
    .readdirSync(source, { withFileTypes: true })
    .filter((e) => e.isDirectory() && e.name !== 'en' && fs.existsSync(path.join(source, e.name, 'functions')))
    .map((e) => e.name)
  const pairsByLanguage = new Map(
    languages.map((l) => [l, parsePairs(fs.readFileSync(path.join(source, l, 'functions'), 'utf8'))]),
  )
  const englishNames = new Set([...pairsByLanguage.values()].flatMap((pairs) => pairs.map(([english]) => english)))
  fs.mkdirSync(OUT_DIR, { recursive: true })
  const written = []
  for (const [language, pairs] of pairsByLanguage) {
    const { names, dropped } = usableNames(pairs, englishNames)
    fs.writeFileSync(path.join(OUT_DIR, `${language}.json`), JSON.stringify(names, null, 1) + '\n')
    written.push(`${language} ${Object.keys(names).length}${dropped.length ? ` (left in English: ${dropped.join(' ')})` : ''}`)
  }
  console.log(`Wrote ${written.length} languages:\n${written.join('\n')}`)
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main()
