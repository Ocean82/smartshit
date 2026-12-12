---
title: "Free Excel Formula Checker & Spreadsheet Auditor | smartsh!t"
description: "Free Excel formula checker. Finds skipped SUM cells, #REF! errors, circular references and typed-over formulas, and names the cell. No account needed."
image: "https://smartsht.com/og-image.png"
---

[← Back to smartsht.com](https://smartsht.com/)

# Formula auditor and Excel error checker

Runs in the browser. No account required to scan.

The smartsht formula auditor is a free spreadsheet audit tool and Excel formula checker. It reads an Excel or CSV file and flags formula mistakes that still look correct: a SUM that skips a row, a column where one formula does not match the others, a cell that shows #REF! or #DIV/0!, a number that is far from the rest, a circular reference, or a hardcoded number buried in a formula. The check runs on your machine. The file is not uploaded for the scan.

[Check a spreadsheet free](https://smartsht.com/app?audit=1)

## How to check an Excel file for errors

1. **Import.** Open an .xlsx, .xls or CSV file. From Google Sheets, use File, Download, Microsoft Excel (.xlsx) first.
2. **Scan.** Open the Auditor. The scan runs in your browser and needs no account.
3. **Review.** Click a finding to jump to the cell. Fix it yourself, apply a suggested fix after you see the preview, or dismiss it.

![smartsht Auditor panel beside a budget sheet, showing a health score of 80 out of 100 and a list of low-priority findings](https://smartsht.com/auditor-panel.png)

The Auditor panel next to a budget sheet: a health score, the sheet it checked, and one card per finding.

sample-audit.xlsx 60 / 100

- High SUM in C11 skips C9, so one row could be missing from the total
- High F5 is a typed number in a column of formulas. Confirm it is intended
- Medium B6 holds a date stored as text and will not sort
- Medium H6 holds a number stored as text, so SUM skips it
- Medium G7 is 5 in a column of fractions such as 0.05
- Medium VLOOKUP in C13 matches approximately

The real result for our sample file, which has six mistakes planted in it. [Run it yourself](https://smartsht.com/app?audit=1&sample=1). Your findings depend on your file, and a flagged cell is not always a mistake.

## What it looks for

More than 20 checks, in four groups. Each finding names the cells involved and says why it was flagged.

### Math and range errors

- **Formula errors.** Cells that show #REF!, #DIV/0!, #VALUE!, #N/A, #NAME? or #NUM!, with a plain reason and a suggested fix.
- **Range gaps.** A SUM that stops short of nearby data, such as a total that skips the row above it or sits one empty row away from more values. Anchored ranges like $A$2:$A$9 are checked too.
- **Double counting.** A SUM whose range includes a subtotal of some of the same cells, so those cells are added twice.
- **Circular references.** A formula that depends on its own result, directly or through another sheet.
- **Outliers.** A value far from the rest of the column, which is often a typo or a unit mismatch.
- **Percent and decimal mixes.** A rate column holding both 0.08 and 8, where one entry is 100 times too big.

### Formula structure

- **Inconsistent formulas.** A column of formulas where one cell was typed differently from the rest, including a total that adds up fewer rows than the totals beside it.
- **Typed-over formulas.** A plain number sitting in the middle of a column of formulas, where a formula was probably overwritten.
- **Hardcoded numbers.** A number typed inside a formula, such as `=B2*4817`, that belongs in its own input cell.
- **Empty-cell references.** A filled-down formula that reads an empty cell where the rows around it read data, often a missing $ on a rate.
- **Cross-sheet links.** Formulas that read from another sheet and break if that sheet is deleted, and formulas that point at a sheet the workbook does not have.

### Data and lookup traps

- **Numbers stored as text.** Values such as "1,200" in a column of numbers, which SUM and AVERAGE skip. One click converts them, after a preview.
- **Dates stored as text.** Values such as "1/15/2024" in a column of real dates, which sort, filter and chart as labels. One click converts them, after a preview.
- **Approximate lookups.** VLOOKUP, HLOOKUP, MATCH or LOOKUP that match approximately, often because the last argument was left out.
- **Duplicate lookup keys.** An exact lookup over a key column that lists the same key twice, so it returns the first match and ignores the rest.

### Model hygiene and your own rules

- **Unused inputs.** A labelled assumption that no formula reads, so changing it changes nothing.
- **Volatile functions.** NOW, TODAY, RAND, INDIRECT and OFFSET, which recalculate on every change or break when rows move.
- **Duplicate formulas.** The same formula pasted unchanged into several cells.
- **Your own rules.** Add a rule for a column, such as column B must be greater than 0, and it runs with the rest.

## Send the audit report to a manager or client

Export the scan as a single HTML report that looks like the example above, with the health score, each finding, the cells involved, and a suggested fix. Open it in any browser, or print it to PDF to send to a manager, client or teammate. The report is built on your machine and the file is not uploaded. Reports from the Free plan end with a short smartsht footer. Pro reports leave it out.

## Review findings your way

Dismiss a finding you have checked and it stays hidden until one of its cells changes. Each finding is dismissed on its own, so keeping one does not keep the others. Dismissed findings stay listed so you can restore them. You can also turn the auditor off, and back on later, whenever you like.

## Fixing what it finds

You can apply a suggested fix yourself, or ask the assistant to fix it. By default you see the change before it lands. Auto mode applies low-risk edits and can be undone. The Free plan includes auditor scans and 3 free auto-fixes to try. Pro ($7/month at the early adopter rate, or $59/year) includes unlimited auto-fix.

An AI question is separate from the scan. The auditor stays local. A question sends that question and a summary of the cells it needs to our server, or to your own provider if you bring an API key.

## What a scan does not do

It does not prove the business logic is right. A budget can add up and still use the wrong rent. It checks the sheet smartsht can see, so macros and add-ins are not run. Imported formulas recalculate live when they match Excel's saved result (files with more than 50,000 formulas keep Excel's saved values). Formulas that use unsupported or volatile functions, differ from Excel's result, or link to other workbooks keep Excel's saved value, and smartsh!t tells you which.

[Check a spreadsheet free](https://smartsht.com/app?audit=1)

## Frequently asked questions

### How do I check an Excel file for formula errors?

Import the file into smartsht and open the Auditor. It scans the sheet you have open for error values such as #REF! and #DIV/0!, skipped ranges, inconsistent formula patterns, circular references and hardcoded numbers. The scan runs in your browser and needs no account.

### Is the formula auditor free?

Yes. Scans are free and need no account. The Free plan includes 3 free auto-fixes to try. Pro, at $7/month (early adopter rate) or $59/year, includes unlimited auto-fix.

### Is my spreadsheet uploaded when I audit it?

No. The audit runs in your browser and the file is not uploaded for the scan. An AI question is separate: it sends the question and a summary of the cells it needs to our server, or to your own provider if you bring an API key.

### Can I audit a Google Sheets file?

Yes. Download the sheet from Google Sheets as an .xlsx or CSV file, then open it in smartsht.

### Can I send the audit results to someone else?

Yes. Export a single HTML report with the score and every finding, then open it in a browser or print it to PDF.

### What can the auditor not catch?

It checks how the sheet is built, not whether the numbers mean the right thing. A budget can add up and still use the wrong rent.

## Related

See [how smartsht fits into your workflow](https://smartsht.com/works-with-excel-and-sheets), learn [why an Excel SUM is not adding up](https://smartsht.com/excel-sum-not-adding-up), see the guides to common errors ( [Excel numbers stored as text](https://smartsht.com/excel-numbers-stored-as-text), [Excel SUM not including all rows](https://smartsht.com/excel-sum-missing-rows), [Excel inconsistent formula](https://smartsht.com/excel-inconsistent-formula), [VLOOKUP returning the wrong value](https://smartsht.com/vlookup-returns-wrong-value), [Excel circular reference warning](https://smartsht.com/excel-circular-reference-warning)), read about [pricing](https://smartsht.com/#pricing), or go back to the [homepage](https://smartsht.com/).

```json
{"@context":"https://schema.org","@graph":[{"@type":"WebPage","@id":"https://smartsht.com/formula-auditor#webpage","url":"https://smartsht.com/formula-auditor","name":"Free Excel Formula Checker & Spreadsheet Auditor | smartsh!t","description":"Free Excel formula checker. Finds skipped SUM cells, #REF! errors, circular references and typed-over formulas, and names the cell. No account needed.","isPartOf":{"@id":"https://smartsht.com/#website"},"about":{"@id":"https://smartsht.com/#app"},"dateModified":"2026-12-08","inLanguage":"en-US","breadcrumb":{"@id":"https://smartsht.com/formula-auditor#breadcrumb"}},{"@type":"BreadcrumbList","@id":"https://smartsht.com/formula-auditor#breadcrumb","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":"https://smartsht.com/"},{"@type":"ListItem","position":2,"name":"Formula auditor","item":"https://smartsht.com/formula-auditor"}]},{"@type":"FAQPage","@id":"https://smartsht.com/formula-auditor#faq","isPartOf":{"@id":"https://smartsht.com/formula-auditor#webpage"},"mainEntity":[{"@type":"Question","name":"How do I check an Excel file for formula errors?","acceptedAnswer":{"@type":"Answer","text":"Import the file into smartsht and open the Auditor. It scans the sheet you have open for error values such as #REF! and #DIV/0!, skipped ranges, inconsistent formula patterns, circular references and hardcoded numbers. The scan runs in your browser and needs no account."}},{"@type":"Question","name":"Is the formula auditor free?","acceptedAnswer":{"@type":"Answer","text":"Yes. Scans are free and need no account. The Free plan includes 3 free auto-fixes to try. Pro, at $7/month (early adopter rate) or $59/year, includes unlimited auto-fix."}},{"@type":"Question","name":"Is my spreadsheet uploaded when I audit it?","acceptedAnswer":{"@type":"Answer","text":"No. The audit runs in your browser and the file is not uploaded for the scan. An AI question is separate: it sends the question and a summary of the cells it needs to our server, or to your own provider if you bring an API key."}},{"@type":"Question","name":"Can I audit a Google Sheets file?","acceptedAnswer":{"@type":"Answer","text":"Yes. Download the sheet from Google Sheets as an .xlsx or CSV file, then open it in smartsht."}},{"@type":"Question","name":"Can I send the audit results to someone else?","acceptedAnswer":{"@type":"Answer","text":"Yes. Export a single HTML report with the score and every finding, then open it in a browser or print it to PDF."}},{"@type":"Question","name":"What can the auditor not catch?","acceptedAnswer":{"@type":"Answer","text":"It checks how the sheet is built, not whether the numbers mean the right thing. A budget can add up and still use the wrong rent."}}]}]}
```
