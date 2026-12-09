---
title: "Excel Circular Reference Warning: How to Find and Break It | smartsh!t"
description: "A circular reference is a formula that depends on its own result. How to find the cell in Excel and Google Sheets, and how smartsh!t flags the loop."
image: "https://smartsht.com/og-image.png"
---

[← Back to smartsht.com](https://smartsht.com/)

# Excel circular reference warning: find the loop and break it

A formula that depends on its own result cannot settle on a value.

## What goes wrong

A cell refers to itself, directly or through other cells. `=SUM(B2:B10)` typed into B10 is the classic case. A longer loop works the same way: A1 reads B1, and B1 reads A1. Excel warns once and then often shows 0, which looks like an answer.

## How to find it by hand

In Excel, open the Formulas tab, choose Error Checking, then Circular References. The menu lists a cell in the loop, and the status bar shows an address when the loop is on the active sheet. Use Trace Precedents to follow the chain.

Do not switch on iterative calculation to silence the warning unless you built the loop on purpose. It hides the warning and lets the loop run. In Google Sheets, the cell shows a "Circular dependency detected" error.

Fix it by removing the cell from its own range, or by splitting the calculation so each cell reads only inputs and earlier results.

## How smartsh!t flags it

The circular-references check builds a map of which formula cells read which other formula cells, then looks for a path that returns to where it started. It catches a cell that refers to itself and a loop closed through a range. It also follows references across sheets, so a loop that runs from one sheet to another and back is found.

It reports each loop as a critical finding with the chain of cells in the title and names the cells involved. It reports loops that include a cell on the sheet you are auditing. It has no automatic fix, since breaking a loop means deciding which dependency is wrong.

## What this check does not do

It checks formula references that the app can read. It does not decide which cell in a loop is the mistake, and it does not tell you whether a loop is intentional, such as an iterative interest calculation. A finding is a possible issue, and a clean scan does not prove the workbook is correct.

## Check your own file

1. Open [smartsht](https://smartsht.com/app?audit=1) and import your .xlsx, .xls or CSV file. From Google Sheets, use File, Download, Microsoft Excel (.xlsx) first.
2. Open the Auditor. The scan runs in your browser and needs no account.
3. Click a finding to jump to the cells involved. Apply a fix after you see the preview where one is offered, or dismiss it.

[Audit an Excel file](https://smartsht.com/app?audit=1)

## Frequently asked questions

### How do I find a circular reference in Excel?

Open the Formulas tab, choose Error Checking, then Circular References. Excel lists a cell in the loop. The status bar also shows an address when the loop is on the active sheet. Use Trace Precedents to follow the chain.

### Why does my formula show 0 after the circular reference warning?

Excel cannot calculate a formula that depends on its own result, so it often shows 0. Remove the cell from its own range and the value recalculates.

### Does smartsht find circular references across sheets?

Yes. It follows formula references between sheets, so a loop that runs through another sheet is found when it includes a cell on the audited sheet.

## Related

See [why an Excel SUM is not adding up](https://smartsht.com/excel-sum-not-adding-up), [Excel sum not including all rows](https://smartsht.com/excel-sum-missing-rows), [the full list of checks on the formula auditor page](https://smartsht.com/formula-auditor), or go back to the [homepage](https://smartsht.com/).

```json
{"@context":"https://schema.org","@graph":[{"@type":"WebPage","@id":"https://smartsht.com/excel-circular-reference-warning#webpage","url":"https://smartsht.com/excel-circular-reference-warning","name":"Excel Circular Reference Warning: How to Find and Break It | smartsh!t","description":"A circular reference is a formula that depends on its own result. How to find the cell in Excel and Google Sheets, and how smartsh!t flags the loop.","isPartOf":{"@id":"https://smartsht.com/#website"},"about":{"@id":"https://smartsht.com/#app"},"dateModified":"2026-12-08","inLanguage":"en-US","breadcrumb":{"@id":"https://smartsht.com/excel-circular-reference-warning#breadcrumb"}},{"@type":"BreadcrumbList","@id":"https://smartsht.com/excel-circular-reference-warning#breadcrumb","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":"https://smartsht.com/"},{"@type":"ListItem","position":2,"name":"Excel circular reference warning","item":"https://smartsht.com/excel-circular-reference-warning"}]},{"@type":"FAQPage","@id":"https://smartsht.com/excel-circular-reference-warning#faq","isPartOf":{"@id":"https://smartsht.com/excel-circular-reference-warning#webpage"},"mainEntity":[{"@type":"Question","name":"How do I find a circular reference in Excel?","acceptedAnswer":{"@type":"Answer","text":"Open the Formulas tab, choose Error Checking, then Circular References. Excel lists a cell in the loop. The status bar also shows an address when the loop is on the active sheet. Use Trace Precedents to follow the chain."}},{"@type":"Question","name":"Why does my formula show 0 after the circular reference warning?","acceptedAnswer":{"@type":"Answer","text":"Excel cannot calculate a formula that depends on its own result, so it often shows 0. Remove the cell from its own range and the value recalculates."}},{"@type":"Question","name":"Does smartsht find circular references across sheets?","acceptedAnswer":{"@type":"Answer","text":"Yes. It follows formula references between sheets, so a loop that runs through another sheet is found when it includes a cell on the audited sheet."}}]}]}
```
