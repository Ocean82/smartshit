---
title: "Excel SUM Not Including All Rows? Find the Skipped Range | smartsh!t"
description: "A SUM, AVERAGE or COUNT range that stops one row short gives a wrong total with no error. How to spot it in Excel and how smartsh!t flags range gaps."
image: "https://smartsht.com/og-image.png"
---

[← Back to smartsht.com](https://smartsht.com/)

# Excel SUM not including all rows? Find the range that stops short

The formula is fine. The range just does not reach the data.

## What goes wrong

A total reads `=SUM(B2:B9)`. Someone adds a row in B10, or the data was always one row longer than the range. Excel does not complain. The total is simply too small. The same thing happens with `AVERAGE`, `COUNT`, `MIN` and `MAX`.

## How to find it by hand

Click the total, press F2, and look at the colored border Excel draws around the range. Check whether it reaches the first and last data row, and whether numbers sit just outside it.

Press Ctrl and the backtick key together to show every formula on the sheet and scan the ranges. Then compare the result with a quick check: select the data column and read the Sum in the status bar.

A whole-column reference such as `=SUM(B:B)` cannot skip a row, but it also adds anything else in that column, so use it only when the column holds nothing else.

## How smartsh!t flags it

The range-gaps check reads `SUM`, `AVERAGE`, `COUNT`, `COUNTA`, `MIN`, `MAX` and `SUBTOTAL` formulas with a plain range on the same sheet, such as `B2:B9` or `$B$2:$B$9`. It checks every edge of the range: above, below, left and right.

It flags the formula when the cells next to the range hold numbers or item-level formulas. It also looks across one empty row or column. It does not count other totals as data, and it treats a whole number from 1900 to 2100 above or left of the range as a year header.

The finding names the formula cell and the cells left out, and suggests an extended range. When the left-out cells are plain numbers directly beside the range, the fix can rewrite the range after you preview it.

## What this check does not do

It only reads bounded ranges on the same sheet, such as B2:B9. It does not check whole-column references, ranges on other sheets, or whether the cells inside the range are the right ones. If a gap is intended, such as a total that skips a row on purpose, dismiss the finding. A finding is a possible issue, not a verdict.

## Check your own file

1. Open [smartsht](https://smartsht.com/app?audit=1) and import your .xlsx, .xls or CSV file. From Google Sheets, use File, Download, Microsoft Excel (.xlsx) first.
2. Open the Auditor. The scan runs in your browser and needs no account.
3. Click a finding to jump to the cells involved. Apply a fix after you see the preview where one is offered, or dismiss it.

[Audit an Excel file](https://smartsht.com/app?audit=1)

## Frequently asked questions

### Why is my SUM missing the last row?

The range was probably set before the row existed. Rows added just below the range are not included until you extend it. Click the total and check where the colored range border ends.

### Does Excel warn when a SUM range stops short?

Sometimes. Excel can mark a formula that omits adjacent cells with a green triangle, but the check is switchable and misses many layouts. Do not rely on it alone.

### Which formulas does smartsht check for skipped cells?

SUM, AVERAGE, COUNT, COUNTA, MIN, MAX and SUBTOTAL, when they use a plain range on the same sheet.

## Related

See [why an Excel SUM is not adding up](https://smartsht.com/excel-sum-not-adding-up), [numbers stored as text](https://smartsht.com/excel-numbers-stored-as-text), [Excel inconsistent formula](https://smartsht.com/excel-inconsistent-formula), or go back to the [homepage](https://smartsht.com/).

```json
{"@context":"https://schema.org","@graph":[{"@type":"WebPage","@id":"https://smartsht.com/excel-sum-missing-rows#webpage","url":"https://smartsht.com/excel-sum-missing-rows","name":"Excel SUM Not Including All Rows? Find the Skipped Range | smartsh!t","description":"A SUM, AVERAGE or COUNT range that stops one row short gives a wrong total with no error. How to spot it in Excel and how smartsh!t flags range gaps.","isPartOf":{"@id":"https://smartsht.com/#website"},"about":{"@id":"https://smartsht.com/#app"},"dateModified":"2026-12-08","inLanguage":"en-US","breadcrumb":{"@id":"https://smartsht.com/excel-sum-missing-rows#breadcrumb"}},{"@type":"BreadcrumbList","@id":"https://smartsht.com/excel-sum-missing-rows#breadcrumb","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":"https://smartsht.com/"},{"@type":"ListItem","position":2,"name":"Excel SUM not including all rows","item":"https://smartsht.com/excel-sum-missing-rows"}]},{"@type":"FAQPage","@id":"https://smartsht.com/excel-sum-missing-rows#faq","isPartOf":{"@id":"https://smartsht.com/excel-sum-missing-rows#webpage"},"mainEntity":[{"@type":"Question","name":"Why is my SUM missing the last row?","acceptedAnswer":{"@type":"Answer","text":"The range was probably set before the row existed. Rows added just below the range are not included until you extend it. Click the total and check where the colored range border ends."}},{"@type":"Question","name":"Does Excel warn when a SUM range stops short?","acceptedAnswer":{"@type":"Answer","text":"Sometimes. Excel can mark a formula that omits adjacent cells with a green triangle, but the check is switchable and misses many layouts. Do not rely on it alone."}},{"@type":"Question","name":"Which formulas does smartsht check for skipped cells?","acceptedAnswer":{"@type":"Answer","text":"SUM, AVERAGE, COUNT, COUNTA, MIN, MAX and SUBTOTAL, when they use a plain range on the same sheet."}}]}]}
```
