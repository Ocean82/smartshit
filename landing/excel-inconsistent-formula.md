---
title: "Excel Inconsistent Formula in a Column: Find the Odd Cell | smartsh!t"
description: "One cell in a filled-down column uses a different formula, or a typed number replaced a formula. How to find it in Excel and how smartsh!t flags it."
image: "https://smartsht.com/og-image.png"
---

[← Back to smartsht.com](https://smartsht.com/)

# Excel inconsistent formula in a column: find the cell that does not match

Nine cells calculate the same way. One does something else, or nothing at all.

## What goes wrong

A column of formulas is filled down from the top. Later someone edits one cell, changes `*` to `-`, or types a number over it. The cell still shows a plausible value. It stops being right when its inputs change.

## How to find it by hand

Press Ctrl and the backtick key together to show formulas and read down the column. Better, select the column, press Ctrl+G, choose Special, then Column differences. Excel selects the cells whose formula pattern differs from the active cell. Use Row differences for formulas filled across.

Excel can also mark an inconsistent formula with a green triangle. For typed-over numbers, press Ctrl+G, choose Special, then Constants, to select every hard-typed number in the area and check whether any belongs in a column of formulas.

## How smartsh!t flags it

Two checks cover this. The inconsistent-formulas check compares formulas in a row or column by their relative pattern. When at least 70% of at least three formulas share one pattern, a cell that breaks it is flagged and the finding says how many neighbors agree. A total at the end of a column, or a total across its own row, is not flagged for being different.

The overwritten-formulas check looks for a typed number sitting between the first and last formula of a run that shares one pattern. It flags that number as a likely overwritten formula. Numbers above or below the run are ignored.

Neither check rewrites anything by itself. Each finding points you to the cell, and you restore the formula or confirm the number is intended.

## What this check does not do

These checks need a run of at least three formulas that mostly agree, so a short or mixed column gives no finding. A different formula can be correct, such as an opening balance in the first row, so a finding is a possible issue. A clean scan does not prove every formula is right, only that none broke the pattern.

## Check your own file

1. Open [smartsht](https://smartsht.com/app?audit=1) and import your .xlsx, .xls or CSV file. From Google Sheets, use File, Download, Microsoft Excel (.xlsx) first.
2. Open the Auditor. The scan runs in your browser and needs no account.
3. Click a finding to jump to the cells involved. Apply a fix after you see the preview where one is offered, or dismiss it.

[Audit an Excel file](https://smartsht.com/app?audit=1)

## Frequently asked questions

### How do I find a typed-over formula in Excel?

Press Ctrl+G, choose Special, then Constants, to select the hard-typed numbers in a range. Any that sit inside a column of formulas are candidates. Then compare each with its neighbors.

### How do I find inconsistent formulas in a column?

Select the column, press Ctrl+G, choose Special, then Column differences. Excel selects the cells whose formulas differ from the active cell.

### Will smartsht fix an inconsistent formula automatically?

No. These findings have no automatic fix. Smartsht names the cell and the pattern its neighbors share, and you decide whether to restore the formula or keep the change.

## Related

See [Excel sum not including all rows](https://smartsht.com/excel-sum-missing-rows), [why an Excel SUM is not adding up](https://smartsht.com/excel-sum-not-adding-up), [the full list of checks on the formula auditor page](https://smartsht.com/formula-auditor), or go back to the [homepage](https://smartsht.com/).

```json
{"@context":"https://schema.org","@graph":[{"@type":"WebPage","@id":"https://smartsht.com/excel-inconsistent-formula#webpage","url":"https://smartsht.com/excel-inconsistent-formula","name":"Excel Inconsistent Formula in a Column: Find the Odd Cell | smartsh!t","description":"One cell in a filled-down column uses a different formula, or a typed number replaced a formula. How to find it in Excel and how smartsh!t flags it.","isPartOf":{"@id":"https://smartsht.com/#website"},"about":{"@id":"https://smartsht.com/#app"},"dateModified":"2026-12-08","inLanguage":"en-US","breadcrumb":{"@id":"https://smartsht.com/excel-inconsistent-formula#breadcrumb"}},{"@type":"BreadcrumbList","@id":"https://smartsht.com/excel-inconsistent-formula#breadcrumb","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":"https://smartsht.com/"},{"@type":"ListItem","position":2,"name":"Excel inconsistent formula","item":"https://smartsht.com/excel-inconsistent-formula"}]},{"@type":"FAQPage","@id":"https://smartsht.com/excel-inconsistent-formula#faq","isPartOf":{"@id":"https://smartsht.com/excel-inconsistent-formula#webpage"},"mainEntity":[{"@type":"Question","name":"How do I find a typed-over formula in Excel?","acceptedAnswer":{"@type":"Answer","text":"Press Ctrl+G, choose Special, then Constants, to select the hard-typed numbers in a range. Any that sit inside a column of formulas are candidates. Then compare each with its neighbors."}},{"@type":"Question","name":"How do I find inconsistent formulas in a column?","acceptedAnswer":{"@type":"Answer","text":"Select the column, press Ctrl+G, choose Special, then Column differences. Excel selects the cells whose formulas differ from the active cell."}},{"@type":"Question","name":"Will smartsht fix an inconsistent formula automatically?","acceptedAnswer":{"@type":"Answer","text":"No. These findings have no automatic fix. Smartsht names the cell and the pattern its neighbors share, and you decide whether to restore the formula or keep the change."}}]}]}
```
