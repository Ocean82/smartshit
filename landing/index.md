---
title: "Formula Checker for Excel & Google Sheets | smartsh!t"
description: "Check an Excel or Google Sheets file for broken totals and formula errors before you share it. The check runs in your browser. Free, no account needed."
image: "https://smartsht.com/og-image.png"
---

A second set of eyes for your spreadsheet

# Keep your spreadsheet app. Check the work before you share it. *A companion for Excel and Google Sheets.*

Open a workbook from Excel or Google Sheets and 20+ checks flag possible issues, such as a total that skips a row or a typed-over formula. Each finding names the cell and says why it was flagged. Your original file is never changed, and the check runs in your browser.

[Choose a file to check](https://smartsht.com/app?audit=1) [See how it works](#how-it-works)

- No credit card
- Check without an account
- .xlsx, .xls and CSV
- Original file never changed

![smartsh!t Auditor panel beside a budget sheet, showing a health score of 88 out of 100 and a list of low-priority findings](https://smartsht.com/screenshot.png)

## Ask what a flagged cell means

Every finding can be explained in plain English. Explanations are optional, and the check works without them.

Explain a formula

What does =SUM(F12:F26) in F28 do?

It adds F12 through F26. Row 27 also holds an expense but sits outside that range.

Check whether row 27 belongs in the total. If it does, the range should end at F27.

Review a finding

Why was B11 flagged?

**⚠️ Possible issue:** SUM in B11 skips B10 (range gap). Row 7 is 8× the column average, which may be intentional.

I can show a corrected formula. You decide whether to apply it, and your original file stays as it is.

## Find what looks fine at a glance

Before you send a budget to a client, or after someone sends you a model, open it here. smartsh!t scans the active sheet and lists what deserves a second look. To check another sheet, switch to it and run the check again.

- A health score from 0 to 100
- Each possible issue, with the cells involved and why it was flagged
- A suggested formula you can preview, then apply yourself or dismiss
- A report for your manager or client that lists what was and was not scanned

[Choose a file to check](https://smartsht.com/app?audit=1)

Q3-budget.xlsx 62 / 100

- High SUM in B11 may skip B10, so one expense could be missing from the total
- High D6 is a typed number in a column of formulas. Confirm it is intended
- Medium 14 dates in column A are stored as text and will not sort
- Low Row 7 is 8 times the column average, possibly a typo

Example report. Your findings depend on your file, and a flagged cell is not always a mistake.

0

Uploads needed for the audit

20+

Auditor rules for silent formula errors

Read-only

Your original file is never overwritten

MIT

Open-source license

💰 Budgets 📊 Expense reports 🧾 Client invoices 📈 Sales trackers 🏦 Financial models 📥 Bank CSV exports

🛡️

### A local check, with its limits stated

The smartsh!t Auditor runs 20+ checks: range gaps in SUM formulas, double counting, #REF! and #DIV/0! errors, inconsistent or typed-over formulas, numbers and dates stored as text, approximate VLOOKUPs, percent-versus-decimal mixes, circular references, outliers, and hardcoded numbers. It runs in your browser with no upload, and it gives you a health score and a report you can send. Some checks are heuristics: a hardcoded number or an outlier can be intentional, so findings are possible issues, and a clean result does not guarantee the workbook is correct. Import covers up to 5,000 rows and 200 columns.

[Try the Auditor Free](https://smartsht.com/app?audit=1)

## A built-in editor for quick fixes

Make a small correction or start a new sheet without leaving the review. For heavy editing, macros, and live co-editing, stay in Excel or Google Sheets.

📊

Charts & Graphs

Bar, line, pie, scatter, area. Trend lines and multi-series.

🔢

Real Formulas

SUM, VLOOKUP, IF, COUNTIF — with autocomplete and plain-English explanations.

🎨

Conditional Formatting

Color scales, data bars, icon sets. "Highlight anything over $500" just works.

🔍

Formula Auditor

Flags range gaps, inconsistent formulas, outliers, and hidden errors for you to review.

📱

Mobile Ready

Full touch UI with mobile toolbar, responsive grid, and PWA install.

📋

Pivot Tables

Group, aggregate, and cross-tabulate from the pivot dialog. "Summarize by category" in chat builds a category total.

🔗

Share Links

Generate a view link for anyone. No account needed to see shared sheets.

⌨️

Keyboard Power

Command palette, shortcuts, find/replace. Full keyboard navigation for power users.

## Works alongside the tools you already use

Review in smartsh!t, then fix the real file in Excel or Google Sheets.

### The Auditor flags possible formula errors

A local check with 20+ rules looks for skipped cells in SUMs, double counting, error values like #REF! and #DIV/0!, inconsistent or typed-over formulas, text stored as numbers or dates, approximate lookups, outliers, and hardcoded constants. You can add your own rules. It runs in your browser, with no account. It checks the active sheet. Dismiss what you have reviewed, and export the result as a shareable report. Auto-fix is limited on the free plan. [How the formula auditor works](https://smartsht.com/formula-auditor).

### Preview before anything changes

Nothing touches your original file. Inside smartsh!t, every AI suggestion shows a diff you approve or reject by default. Switch to Auto to apply low-risk edits immediately, with undo.

### AI functions, right in your cells

Type `=AI.CLASSIFY`, `=AI.SUMMARIZE`, `=AI.TRANSLATE`, `=AI.SENTIMENT`, `=AI.EXTRACT`, `=AI.PREDICT`, and more like any formula. Classify support tickets, summarize notes, translate text, pull out names or amounts, or forecast next month — no scripts, no add-ons. It recalculates like a normal cell.

### The workbook stays in your browser

The file is not uploaded unless you turn on cloud backup. The auditor stays local. An AI question sends that question and a cell summary to our server, or to your own provider if you bring a key.

### Import a file and it explains itself

Open a spreadsheet someone sent you and smartsh!t shows what it tracks, the key totals, and anything that looks wrong, before you ask. Drop in a bank CSV from Chase, Wells Fargo, Capital One, Bank of America, or Citi and the transactions are categorized for you. [How the bank CSV categorizer works](https://smartsht.com/bank-csv-categorizer).

### Send proof, not a screenshot

Export the audit as one HTML report with the health score, each finding, the cells involved, and a suggested fix. Print it to PDF for a manager or client. It is built in your browser and never uploaded.

### Plain English, when you want it

Ask what a formula does, why a cell was flagged, or how to fix it. You can also say "build an invoice" to start a new sheet. The AI assistant is optional, and the audit works without it.

### Excel import and export

Open .xlsx, .xls and CSV files up to 5,000 rows and 200 columns. Your original is never overwritten. You can export a copy, but some Excel features and formatting may not carry over, so keep your original as the master. Imported formulas keep Excel's saved values until you edit the cell.

### Folders and a 30-day Trash

Every file is its own workbook, so opening one never overwrites another. Sort files into folders, and restore anything you delete from Trash for 30 days.

### Fast hybrid AI architecture

Common requests like budgets, invoices, sorting, and formatting resolve on your device in milliseconds, with no API round-trip. They do not use your daily AI questions. Complex questions go to cloud AI with streaming responses, so you are never waiting on a blank screen.

### One sentence to a professional-looking sheet

Say "make this look professional" and smartsh!t applies formatting and layout to the whole sheet. It changes styling only. Your values and formulas are never touched, and you can preview and undo the change.

### 119 ready-made templates for new sheets

Monthly budgets, expense trackers, invoice generators, sales dashboards, project trackers, GPA calculators, workout logs, and more. Professional-grade spreadsheet templates built by AI in seconds.

### Bring Your Own API Key

Use your own OpenRouter, Groq, or OpenAI-compatible key. The app is open source under the MIT license. We do not bill those calls. The prompt and cell summary go to the provider you chose, and that provider bills the tokens.

## Simple pricing

Free to start, upgrade when you need more AI.

### Free

$0 forever

- Full spreadsheet with formulas
- 7 AI questions per day
- All templates (budgets, invoices, trackers)
- Excel and CSV import/export
- Auditor scans + 3 lifetime auto-fixes
- Shareable audit report (HTML or PDF)
- 1 cloud workbook
- Read-only share links
- Workbook stays in your browser
- Bring Your Own Key (unlimited AI)

[Get Started Free](https://smartsht.com/app)

### Pro

~~$12/mo~~ $7/month — early adopter rate

- Everything in Free
- **Unlimited AI questions**
- **Unlimited auto-fix**
- Unlimited cloud backup and sync
- Version history (last 50 saves)
- Audit reports without the smartsht footer

[Upgrade to Pro](https://smartsht.com/app?upgrade=monthly)

### Pro Annual

$59/year ($4.92/mo — save 30%)

- Everything in Pro
- **Unlimited AI questions**
- **Unlimited auto-fix**
- Unlimited cloud backup and sync
- Version history (last 50 saves)
- Audit reports without the smartsht footer
- **Save $25 vs monthly**

[Get Pro Annual](https://smartsht.com/app?upgrade=annual)

## Where each tool fits

Excel and Google Sheets stay your main tools. smartsh!t adds a second check. [Read the full comparison](https://smartsht.com/excel-alternative).

| Job | Excel or Google Sheets | smartsh!t alongside |
| --- | --- | --- |
| Build and maintain the workbook | ✅ Your main tool | Quick fixes and new sheets |
| Macros, add-ons, live co-editing | ✅ Supported | Not supported. View-only links |
| Second-opinion formula check | Built-in error checking | ✅ 20+ checks and a health score |
| Shareable review report | Not built in | ✅ HTML or PDF |
| Where the check runs | Your app or the cloud | ✅ In your browser |
| Bring your own AI key | ❌ | ✅ |
| Open source | ❌ | ✅ MIT license |

Keep your macros, add-ons, and live collaboration where they are. Use smartsh!t to check a workbook before you send it, or to review one someone sent you.

## Frequently asked questions

Straight answers about pricing, privacy, and what the app can do.

### Is smartsht free?

Yes. The Free plan includes the full spreadsheet, templates, Excel/CSV import and export, the in-browser formula auditor, and 7 AI questions per day. Bring your own API key to send questions to your provider instead of using the daily limit. That provider bills the tokens. The spreadsheet, import and export, and the auditor work without an account; AI questions and cloud backup need a free sign-in.

### How much is Pro?

Pro is $7 per month at the early adopter rate (listed vs $12/mo). It unlocks unlimited AI questions, unlimited auto-fix, unlimited cloud backup and sync, version history, and audit reports without the smartsht footer.

### Does my spreadsheet data stay private?

The workbook stays in your browser unless you turn on cloud backup. The formula auditor runs locally. An AI question sends that question and a summary of relevant cells to our server, or to the provider on your own API key.

### Can I import Excel files?

Yes. You can import .xlsx, .xls and CSV files up to 5,000 rows and 200 columns. Your original file is never overwritten. The audit reads the active sheet, and some Excel features may not carry over, so keep your original as the master. Imported formulas keep Excel's saved values until you edit the cell.

### What does the formula auditor catch?

The auditor runs 20+ checks, including skipped cells in SUM ranges, double counting, error values such as #REF! and #DIV/0!, inconsistent or typed-over formulas, numbers and dates stored as text, approximate lookups, circular references, statistical outliers, and hardcoded constants. It reports them as possible issues and can propose fixes with a preview before anything changes.

### Can I share an Excel audit report?

Yes. Export the scan as a single HTML report with the health score, each finding and a suggested fix, then open it in a browser or print it to PDF. It is built in your browser, so the file is not uploaded. Pro reports leave off the smartsht footer.

### Do I need to install anything?

No. smartsht runs in the browser. Open smartsht.com/app on Windows, macOS, Linux, or a mobile browser — no desktop install required.

### Does smartsht replace Excel?

No. It works alongside Excel. Keep building and editing there, and use smartsht to check a workbook before you share it. It has a built-in editor for quick fixes, but it does not run VBA macros or add-ins.

### Can I check a Google Sheets file?

Yes. In Google Sheets choose File, Download, Microsoft Excel (.xlsx), then open that file in smartsht. Your Google Sheet is not changed. Collaboration in smartsht is view-only share links, not live editing.

### Do local commands use my 7 daily AI questions?

No. Common edits such as sorting, formatting, templates, and budget builders run on your device, so they do not count. Only questions sent to the cloud AI use the daily limit. Pro removes the limit, and a bring-your-own key sends questions to your own provider instead.

### How is smartsht different from Copilot and Gemini?

Copilot and Gemini live inside the spreadsheet and help you write formulas. smartsht is a separate second check. It audits the active sheet with 20+ checks and a health score, produces a report, keeps the workbook in your browser by default, accepts your own API key, and is open source under the MIT license.

### Does a clean audit mean my workbook is correct?

No. Some checks are heuristics that flag possible issues, and a hardcoded number or an outlier can be intentional. A clean result means these checks found nothing, not that the workbook is correct. The report states what was scanned.

## Check it before you send it.

Free to start, no account needed to audit, and your original file stays untouched.

[Choose a file to check](https://smartsht.com/app?audit=1) [Questions? Email us](mailto:support@smartsht.com)

```json
{"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":"https://smartsht.com/#organization","name":"smartsht","alternateName":"smartsh!t","legalName":"smartsht","url":"https://smartsht.com/","description":"Maker of smartsh!t, a browser-based companion that checks Excel and Google Sheets files for formula issues.","logo":{"@type":"ImageObject","@id":"https://smartsht.com/#logo","url":"https://smartsht.com/logo.png","contentUrl":"https://smartsht.com/logo.png","width":512,"height":512,"caption":"smartsht logo"},"image":{"@id":"https://smartsht.com/#logo"},"email":"support@smartsht.com","contactPoint":{"@type":"ContactPoint","email":"support@smartsht.com","contactType":"customer support","availableLanguage":["English"],"url":"https://smartsht.com/"},"sameAs":["https://github.com/Ocean82/smartshit","https://github.com/sponsors/Ocean82","https://www.facebook.com/SmartSht/"]},{"@type":"WebSite","@id":"https://smartsht.com/#website","name":"smartsht","alternateName":"smartsh!t","url":"https://smartsht.com/","description":"A second set of eyes for your Excel and Google Sheets files. Find possible formula issues before you share your work.","publisher":{"@id":"https://smartsht.com/#organization"},"inLanguage":"en-US"},{"@type":"WebPage","@id":"https://smartsht.com/#webpage","url":"https://smartsht.com/","name":"Formula Checker for Excel & Google Sheets | smartsh!t","description":"Check an Excel or Google Sheets file for broken totals and formula errors before you share it. The check runs in your browser. Free, no account needed.","isPartOf":{"@id":"https://smartsht.com/#website"},"about":{"@id":"https://smartsht.com/#app"},"primaryImageOfPage":{"@id":"https://smartsht.com/#screenshot"},"mainEntity":{"@id":"https://smartsht.com/#app"},"publisher":{"@id":"https://smartsht.com/#organization"},"inLanguage":"en-US","dateModified":"2026-12-08"},{"@type":"ImageObject","@id":"https://smartsht.com/#screenshot","url":"https://smartsht.com/screenshot.png","contentUrl":"https://smartsht.com/screenshot.png","width":900,"height":438,"caption":"smartsht Auditor panel beside a budget sheet, showing a health score of 88 out of 100 and a list of low-priority findings"},{"@type":["SoftwareApplication","WebApplication"],"@id":"https://smartsht.com/#app","name":"smartsht","alternateName":"smartsh!t","url":"https://smartsht.com/","installUrl":"https://smartsht.com/app","applicationCategory":"BusinessApplication","operatingSystem":"Windows, macOS, Linux, ChromeOS, Android, iOS","browserRequirements":"Requires JavaScript. Modern evergreen browser.","isAccessibleForFree":true,"description":"A companion to Excel and Google Sheets. Open a workbook, review possible formula issues by priority, ask for a plain-English explanation, and export a report. Includes a built-in editor for quick fixes and new sheets.","featureList":["Natural language spreadsheet commands","Spreadsheet formulas and functions","AI functions in cells (AI.SUMMARIZE, AI.CLASSIFY, AI.TRANSLATE, AI.SENTIMENT, AI.EXTRACT, AI.PREDICT, and more)","Formula error auditor","Charts (bar, line, pie, scatter, area, column)","Pivot tables","Conditional formatting","Filtering and sorting","Budget and expense templates","Invoice generator","100+ ready-made templates","Excel and CSV import/export","Print and save to PDF","Privacy-first local storage","Installable web app","Cloud backup and sync","Version history","View-only share links","Images in sheets","Bring Your Own Key (BYOK)","Visual action previews before changes"],"screenshot":[{"@id":"https://smartsht.com/#screenshot"},"https://smartsht.com/og-image.png"],"image":["https://smartsht.com/og-image.png",{"@id":"https://smartsht.com/#screenshot"}],"publisher":{"@id":"https://smartsht.com/#organization"},"author":{"@id":"https://smartsht.com/#organization"},"creator":{"@id":"https://smartsht.com/#organization"},"softwareHelp":{"@id":"https://smartsht.com/#faq"},"license":"https://github.com/Ocean82/smartshit/blob/main/LICENSE","sameAs":["https://github.com/Ocean82/smartshit","https://www.facebook.com/SmartSht/"],"potentialAction":{"@type":"UseAction","target":{"@type":"EntryPoint","urlTemplate":"https://smartsht.com/app","actionPlatform":["https://schema.org/DesktopWebPlatform","https://schema.org/MobileWebPlatform"]}},"offers":{"@type":"Offer","@id":"https://smartsht.com/#offer-free","name":"Free","url":"https://smartsht.com/app","price":0,"priceCurrency":"USD","availability":"https://schema.org/InStock","seller":{"@id":"https://smartsht.com/#organization"},"description":"Free forever: 7 AI questions per day, full spreadsheet, all templates, Excel import/export, in-browser auditor, BYOK. Pro is $7/month."},"hasOfferCatalog":{"@type":"OfferCatalog","name":"smartsht plans","url":"https://smartsht.com/#pricing","itemListElement":[{"@type":"Offer","@id":"https://smartsht.com/#offer-free","name":"Free","url":"https://smartsht.com/app","price":0,"priceCurrency":"USD","availability":"https://schema.org/InStock","seller":{"@id":"https://smartsht.com/#organization"},"description":"7 AI questions per day, full spreadsheet, all templates, Excel import/export, in-browser auditor, 3 lifetime auto-fixes, 1 cloud workbook, view-only share links, BYOK billed by your provider"},{"@type":"Offer","@id":"https://smartsht.com/#offer-pro","name":"Pro","url":"https://smartsht.com/#pricing","price":7,"priceCurrency":"USD","availability":"https://schema.org/InStock","priceValidUntil":"2027-12-31","seller":{"@id":"https://smartsht.com/#organization"},"priceSpecification":{"@type":"UnitPriceSpecification","price":7,"priceCurrency":"USD","billingDuration":"P1M","referenceQuantity":{"@type":"QuantitativeValue","value":1,"unitCode":"MON"}},"description":"Unlimited AI questions, unlimited auto-fix, unlimited cloud backup and sync, version history. Early adopter rate."},{"@type":"Offer","@id":"https://smartsht.com/#offer-pro-annual","name":"Pro Annual","url":"https://smartsht.com/#pricing","price":59,"priceCurrency":"USD","availability":"https://schema.org/InStock","priceValidUntil":"2027-12-31","seller":{"@id":"https://smartsht.com/#organization"},"priceSpecification":{"@type":"UnitPriceSpecification","price":59,"priceCurrency":"USD","billingDuration":"P1Y","referenceQuantity":{"@type":"QuantitativeValue","value":1,"unitCode":"ANN"}},"description":"Everything in Pro, billed yearly at $59/year ($4.92/mo) — save 30% vs monthly."}]}},{"@type":"FAQPage","@id":"https://smartsht.com/#faq","url":"https://smartsht.com/#faq","isPartOf":{"@id":"https://smartsht.com/#webpage"},"mainEntity":[{"@type":"Question","@id":"https://smartsht.com/#faq-free","name":"Is smartsht free?","url":"https://smartsht.com/#faq-free","acceptedAnswer":{"@type":"Answer","text":"Yes. The Free plan includes the full spreadsheet, templates, Excel/CSV import and export, the in-browser formula auditor, and 7 AI questions per day. Bring your own API key to send questions to your provider instead of using the daily limit. That provider bills the tokens. The spreadsheet, import and export, and the auditor work without an account; AI questions and cloud backup need a free sign-in."}},{"@type":"Question","@id":"https://smartsht.com/#faq-pro","name":"How much is Pro?","url":"https://smartsht.com/#faq-pro","acceptedAnswer":{"@type":"Answer","text":"Pro is $7 per month at the early adopter rate (listed vs $12/mo). It unlocks unlimited AI questions, unlimited auto-fix, unlimited cloud backup and sync, version history, and audit reports without the smartsht footer."}},{"@type":"Question","@id":"https://smartsht.com/#faq-privacy","name":"Does my spreadsheet data stay private?","url":"https://smartsht.com/#faq-privacy","acceptedAnswer":{"@type":"Answer","text":"The workbook stays in your browser unless you turn on cloud backup. The formula auditor runs locally. An AI question sends that question and a summary of relevant cells to our server, or to the provider on your own API key."}},{"@type":"Question","@id":"https://smartsht.com/#faq-excel","name":"Can I import Excel files?","url":"https://smartsht.com/#faq-excel","acceptedAnswer":{"@type":"Answer","text":"Yes. You can import .xlsx, .xls and CSV files up to 5,000 rows and 200 columns. Your original file is never overwritten. The audit reads the active sheet, and some Excel features may not carry over, so keep your original as the master. Imported formulas keep Excel's saved values until you edit the cell."}},{"@type":"Question","@id":"https://smartsht.com/#faq-auditor","name":"What does the formula auditor catch?","url":"https://smartsht.com/#faq-auditor","acceptedAnswer":{"@type":"Answer","text":"The auditor runs 20+ checks, including skipped cells in SUM ranges, double counting, error values such as #REF! and #DIV/0!, inconsistent or typed-over formulas, numbers and dates stored as text, approximate lookups, circular references, statistical outliers, and hardcoded constants. It reports them as possible issues and can propose fixes with a preview before anything changes."}},{"@type":"Question","@id":"https://smartsht.com/#faq-audit-report","name":"Can I share an Excel audit report?","url":"https://smartsht.com/#faq-audit-report","acceptedAnswer":{"@type":"Answer","text":"Yes. Export the scan as a single HTML report with the health score, each finding and a suggested fix, then open it in a browser or print it to PDF. It is built in your browser, so the file is not uploaded. Pro reports leave off the smartsht footer."}},{"@type":"Question","@id":"https://smartsht.com/#faq-install","name":"Do I need to install anything?","url":"https://smartsht.com/#faq-install","acceptedAnswer":{"@type":"Answer","text":"No. smartsht runs in the browser. Open smartsht.com/app on Windows, macOS, Linux, or a mobile browser — no desktop install required."}},{"@type":"Question","@id":"https://smartsht.com/#faq-replace-excel","name":"Does smartsht replace Excel?","url":"https://smartsht.com/#faq-replace-excel","acceptedAnswer":{"@type":"Answer","text":"No. It works alongside Excel. Keep building and editing there, and use smartsht to check a workbook before you share it. It has a built-in editor for quick fixes, but it does not run VBA macros or add-ins."}},{"@type":"Question","@id":"https://smartsht.com/#faq-google-sheets","name":"Can I check a Google Sheets file?","url":"https://smartsht.com/#faq-google-sheets","acceptedAnswer":{"@type":"Answer","text":"Yes. In Google Sheets choose File, Download, Microsoft Excel (.xlsx), then open that file in smartsht. Your Google Sheet is not changed. Collaboration in smartsht is view-only share links, not live editing."}},{"@type":"Question","@id":"https://smartsht.com/#faq-local-commands","name":"Do local commands use my 7 daily AI questions?","url":"https://smartsht.com/#faq-local-commands","acceptedAnswer":{"@type":"Answer","text":"No. Common edits such as sorting, formatting, templates, and budget builders run on your device, so they do not count. Only questions sent to the cloud AI use the daily limit. Pro removes the limit, and a bring-your-own key sends questions to your own provider instead."}},{"@type":"Question","@id":"https://smartsht.com/#faq-vs-copilot","name":"How is smartsht different from Copilot and Gemini?","url":"https://smartsht.com/#faq-vs-copilot","acceptedAnswer":{"@type":"Answer","text":"Copilot and Gemini live inside the spreadsheet and help you write formulas. smartsht is a separate second check. It audits the active sheet with 20+ checks and a health score, produces a report, keeps the workbook in your browser by default, accepts your own API key, and is open source under the MIT license."}},{"@type":"Question","@id":"https://smartsht.com/#faq-clean-audit","name":"Does a clean audit mean my workbook is correct?","url":"https://smartsht.com/#faq-clean-audit","acceptedAnswer":{"@type":"Answer","text":"No. Some checks are heuristics that flag possible issues, and a hardcoded number or an outlier can be intentional. A clean result means these checks found nothing, not that the workbook is correct. The report states what was scanned."}}]}]}
```
