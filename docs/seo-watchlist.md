# SEO watchlist (Google Search Console)

Set up 2026-12-09, after the click-oriented title and description rewrite (commit `14c70f8`) and the page-name reduction pass. Pages not yet verified in Search Console are marked `?`.

## What to watch

| Page | Query to look for | Title shipped |
|---|---|---|
| `/` | excel formula checker, excel formula audit, spreadsheet auditor | Free Excel Formula Checker & Spreadsheet Auditor |
| `/formula-auditor` | excel formula auditor, excel error checker | Excel Formula Auditor & Spreadsheet Error Checker |
| `/excel-sum-not-adding-up` | excel sum not adding up | Excel SUM Not Adding Up? 8 Causes and How to Fix Them (unchanged title) |
| `/excel-sum-missing-rows` | excel sum not including all rows | Excel SUM Skipping Rows? Find the Short Range |
| `/excel-numbers-stored-as-text` | numbers stored as text excel | Numbers Stored as Text in Excel? Find Them |
| `/excel-inconsistent-formula` | excel inconsistent formula | Excel Inconsistent Formula: Find the Odd Cell Out |
| `/vlookup-returns-wrong-value` | vlookup returns wrong value | VLOOKUP Wrong Value? The Approximate Match Trap |
| `/excel-circular-reference-warning` | circular reference warning excel | Excel Circular Reference Warning: Find the Loop |
| `/bank-csv-categorizer` | bank statement csv to budget | unchanged (baseline) |
| `/spreadsheet-templates` | free budget template | 134 Free Spreadsheet Templates: Budgets, Invoices |
| `/works-with-excel-and-sheets` | second check for spreadsheets | A Second Check for Any Spreadsheet |

Old titles are in git history (`51c2b31` and earlier). Revert a page by restoring its `<title>`, meta description and the matching JSON-LD strings.

## Setup

1. Add `smartsht.com` as a Domain property in Search Console. Submit `https://smartsht.com/sitemap.xml`.
2. Use URL Inspection and Request Indexing on the five new guide URLs and `/works-with-excel-and-sheets`.
3. In Performance, filter Page by each URL above. Compare the last 28 days to the 28 days before 2026-12-09.

## Check-ins

| When | What to read | Decision rule |
|---|---|---|
| Week 2 | Indexed? Impressions per page | If a new guide is not indexed, inspect the URL and fix what Search Console reports. Do not rewrite copy yet. |
| Week 6 | Impressions, clicks, CTR, average position per page | Judge a page only if it has about 100 or more impressions. |

Reading the numbers:
- **Impressions but CTR under about 1% at positions 1-10:** the title or description is not earning the click. Test a new title.
- **Few impressions:** an indexing or ranking problem, not a wording problem. Add internal links and content depth before changing the title.
- **Good CTR, low position:** the wording works. Spend effort on content and links.
- Change one thing per page at a time and record the date here, so results are attributable.

## Log

| Date | Page | Change | Result |
|---|---|---|---|
| 2026-12-08 | all landing pages | Titles and descriptions rewritten (`14c70f8`) | pending |
| 2026-12-09 | home, formula-auditor, works-with, templates, bank | Excel and Google Sheets named less often in body copy | pending |
| 2026-12-16 | all public pages | Brand spelling standardized to `smartsht`; homepage title, description, H1, hero file-picker/trust badges, and editor section moved below the auditor workflow | pending |
| 2026-12-16 | all landing pages and `/app` | Added SoftwareApplication schema and exact homepage FAQPage schema; keyword-relevant image alt text; `/app` made indexable and added to sitemap alongside all guide routes; `/formula-auditor` title made distinct from homepage | pending |
| 2026-12-17 | templates, landing pages | All 119 templates restyled to the navy design system (number formats, widths, frozen headers); 12 templates added (131 total); counts and category breakdown updated | pending |
| 2026-12-17 | templates, landing pages | Follow-up round: deferred review minors fixed; last 3 alias cards replaced with real specs (134 total); counts, breakdown, and llms.txt swept | pending |
