---
title: "Numbers Stored as Text in Excel? Find Them | smartsh!t"
description: "SUM and AVERAGE quietly ignore numbers stored as text. Find the cells in Excel or Google Sheets, convert them in one pass, or let smartsht flag them for you."
image: "https://smartsht.com/og-image.png"
---

[← Back to smartsht.com](https://smartsht.com/)

# Excel numbers stored as text: find them before they shrink your total

A cell can look like a number and still be text. Formulas ignore it and say nothing.

## What goes wrong

Paste an amount from a website, import a bank CSV, or type `$60` into a text-formatted cell, and Excel may keep it as text. It looks fine. `SUM` and `AVERAGE` skip it. The total comes up short and no error shows.

## How to find it by hand

Look for cells aligned to the left in a column where the other numbers sit on the right. Excel often marks them with a green triangle and a "Number Stored as Text" warning.

To test a cell, type `=ISTEXT(B5)` next to it. To test a column, compare `=COUNT(B2:B50)` with `=COUNTA(B2:B50)`. If the second number is bigger, something in the column is not a number, or is a label.

To fix them, use the warning menu and pick Convert to Number. Or select the column, choose Data, then Text to Columns, then Finish. In Google Sheets, `=VALUE(B5)` converts one cell.

## How smartsht flags it

The numbers-as-text check looks at each block of cells in a column. If the block has at least three real numbers, it lists the cells that hold text that reads like a number, such as `1,200`, `$60`, `(45)` or `12%`. It reports them in one finding per block and names the cells.

It skips values that look like identifiers: anything starting with a zero, such as a zip code, and anything with more than 12 digits. It also skips a column that has more number-like text than real numbers, since that is a label column.

The fix converts the text to real numbers in the column's own number format. By default you see a preview first, and nothing changes until you accept.

## What this check does not do

It only checks columns that already hold at least three real numbers. A column that is entirely text, or text such as a date or a part code, is not flagged here. Dates stored as text are a separate check. A finding is a possible issue, and a clean scan does not prove the sheet is right.

## Check your own file

1. Open [smartsht](https://smartsht.com/app?audit=1) and import your .xlsx, .xls or CSV file. From Google Sheets, use File, Download, Microsoft Excel (.xlsx) first.
2. Open the Auditor. The scan runs in your browser and needs no account.
3. Click a finding to jump to the cells involved. Apply a fix after you see the preview where one is offered, or dismiss it.

[Audit an Excel file](https://smartsht.com/app?audit=1)

## Frequently asked questions

### Why does Excel SUM ignore some of my numbers?

SUM only adds real numbers. A value stored as text, such as an amount pasted from a website, is skipped without an error, so the total comes up short.

### How do I convert text to numbers in Excel?

Use the green-triangle warning menu and choose Convert to Number, or select the column and use Data, Text to Columns, Finish. In Google Sheets, wrap a cell in VALUE.

### Does smartsht change my file when it finds text numbers?

No. By default it shows a preview of the conversion first, and it never overwrites the original file.

## Related

See [why an Excel SUM is not adding up](https://smartsht.com/excel-sum-not-adding-up), [Excel sum not including all rows](https://smartsht.com/excel-sum-missing-rows), [the full list of checks on the formula auditor page](https://smartsht.com/formula-auditor), or go back to the [homepage](https://smartsht.com/).

```json
{"@context":"https://schema.org","@graph":[{"@type":"WebPage","@id":"https://smartsht.com/excel-numbers-stored-as-text#webpage","url":"https://smartsht.com/excel-numbers-stored-as-text","name":"Numbers Stored as Text in Excel? Find Them | smartsh!t","description":"SUM and AVERAGE quietly ignore numbers stored as text. Find the cells in Excel or Google Sheets, convert them in one pass, or let smartsht flag them for you.","isPartOf":{"@id":"https://smartsht.com/#website"},"about":{"@id":"https://smartsht.com/#app"},"dateModified":"2026-12-08","inLanguage":"en-US","breadcrumb":{"@id":"https://smartsht.com/excel-numbers-stored-as-text#breadcrumb"}},{"@type":"BreadcrumbList","@id":"https://smartsht.com/excel-numbers-stored-as-text#breadcrumb","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":"https://smartsht.com/"},{"@type":"ListItem","position":2,"name":"Numbers stored as text","item":"https://smartsht.com/excel-numbers-stored-as-text"}]},{"@type":"FAQPage","@id":"https://smartsht.com/excel-numbers-stored-as-text#faq","isPartOf":{"@id":"https://smartsht.com/excel-numbers-stored-as-text#webpage"},"mainEntity":[{"@type":"Question","name":"Why does Excel SUM ignore some of my numbers?","acceptedAnswer":{"@type":"Answer","text":"SUM only adds real numbers. A value stored as text, such as an amount pasted from a website, is skipped without an error, so the total comes up short."}},{"@type":"Question","name":"How do I convert text to numbers in Excel?","acceptedAnswer":{"@type":"Answer","text":"Use the green-triangle warning menu and choose Convert to Number, or select the column and use Data, Text to Columns, Finish. In Google Sheets, wrap a cell in VALUE."}},{"@type":"Question","name":"Does smartsht change my file when it finds text numbers?","acceptedAnswer":{"@type":"Answer","text":"No. By default it shows a preview of the conversion first, and it never overwrites the original file."}}]}]}
```
