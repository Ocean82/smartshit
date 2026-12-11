---
title: "Excel SUM Not Adding Up? 8 Causes and How to Fix Them | smartsh!t"
description: "Your Excel total is wrong and there is no error to chase. Eight common causes, from numbers stored as text to skipped rows, and how to find each one."
image: "https://smartsht.com/og-image.png"
---

[← Back to smartsht.com](https://smartsht.com/)

# Excel SUM not adding up? Eight causes and how to find them

A checklist for a total that looks wrong.

When an Excel SUM total is off, the formula is rarely the problem. The usual cause is the data around it. Work through the causes below in order. The first four account for most wrong totals.

## 1. Numbers stored as text

A value such as "1,200" or an amount pasted from a website can be text. SUM skips text, so the total comes up short. Text numbers usually sit on the left side of the cell and may show a green triangle. Convert them to real numbers, then the total updates.

## 2. A range that skips a row

A total of `=SUM(B2:B9)` misses a row added in B10 or one sitting just above the total. This happens after you insert data at the edge of a range. Extend the range to cover every row you meant to add.

## 3. Double counting

If a column holds a subtotal and the rows beneath it, a grand total that sums the whole column counts those rows twice. Sum only the subtotals, or only the detail rows.

## 4. A formula typed over with a number

One cell in a column of formulas holds a plain number. It looks right, but it never updates when the inputs change. Compare the cell with the ones above and below it.

## 5. Hidden or filtered rows

SUM includes hidden and filtered rows. If you expect the total to match only the visible rows, use `SUBTOTAL(109, range)` instead.

## 6. Calculation set to manual

If the workbook is set to manual calculation, totals do not refresh when you change a number. In Excel, open the Formulas tab, choose Calculation Options, and select Automatic.

## 7. Rounding in what you see

A cell formatted to show two decimals can hold more. Displayed values then add up to a total that differs by a cent or two. Round the values with `ROUND` if the displayed figures must match the total.

## 8. A circular reference

A formula that includes its own cell in the range cannot settle on a value. Excel warns about this, and the result is often zero. Remove the cell from its own range.

## Worked example: a total that is $510 short

Download the sample, [sample-sum-not-adding-up.xlsx](https://smartsht.com/app/sample-sum-not-adding-up.xlsx). It is a six-line monthly budget in B2:B7: Rent 1,200, Utilities 180, Groceries $450, Transport 95, Insurance 210 and Phone 60. The total in B9 is `=SUM(B2:B6)` and shows **1,685**. The six lines add to **2,195**, so the total is 510 short, with no error shown.

Two things cause it, and together they account for the 510:

- **Groceries ($450) is text.** It was entered as `$450` text, so SUM skips it. That is 450 missing.
- **The range stops one row early.** `B2:B6` ends at Insurance, so Phone (60) in B7 is outside it. That is 60 missing. Together: 450 + 60 = 510.

**Find it by hand.** Select the total cell and press F2. In edit mode Excel outlines B2:B6, and the outline stops above Phone. Then select B2:B7 and look at the status bar. Right-click it and turn on Numerical Count. Six cells are filled but the count says 5, so one of them is not a number. Left-aligned Groceries is the one. Retype it as 450, change the range to `B2:B7`, and the total reads 2,195.

**What smartsht reports on this file.** The Auditor shows two findings:

- Range Gaps, high severity: "B9 uses B2:B6 but B7 (value: 60) is immediately adjacent and excluded." It suggests extending the range to B2:B7 and offers a fix you preview before applying.
- Numbers Stored As Text, medium severity: "B4 holds text that looks like a number, in a column of 5 real numbers. SUM, AVERAGE and comparisons skip text, so totals can be too low." It offers a preview fix that converts the cell to a number.

The sheet has no other findings. Open the file in smartsht, or [start from the Auditor](https://smartsht.com/app?audit=1), then import it.

## Find these automatically

The smartsht [formula auditor](https://smartsht.com/formula-auditor) checks for causes 1 through 4 and 8 in your own file: text stored as numbers or dates, ranges that skip nearby data, double counting, typed-over formulas, and circular references. It also flags inconsistent totals and outliers. It does not check hidden rows, manual calculation mode, or rounding, so check those by hand.

1. Open [smartsht](https://smartsht.com/app?audit=1) and import your .xlsx, .xls or CSV file.
2. Open the Auditor. The scan runs in your browser and needs no account.
3. Click a finding to jump to the cells involved. Apply a fix after you see the preview, or dismiss it.

[Audit an Excel file](https://smartsht.com/app?audit=1)

## Frequently asked questions

### Why is my Excel SUM not adding up correctly?

The most common causes are numbers stored as text, a range that skips a row, a total that adds a subtotal and the rows under it, hidden or filtered rows, and workbook calculation set to manual. Check each one in turn.

### How do I tell if Excel numbers are stored as text?

Text numbers usually align to the left of the cell and may show a green triangle. SUM ignores them. Convert them to numbers, then the total updates.

### Does SUM include hidden rows?

Yes. SUM adds every cell in the range, including hidden and filtered rows. To leave out rows hidden by a filter, use SUBTOTAL with function number 109 instead.

### Can smartsht find why a SUM is wrong?

It checks for several of these causes: skipped cells in a range, double counting, numbers and dates stored as text, typed-over formulas, circular references and inconsistent totals. It does not check hidden rows or Excel's calculation mode, so check those yourself.

### Is my file uploaded when smartsht checks it?

No. The check runs in your browser and does not need an account.

## Related

See the full list of checks on the [formula auditor](https://smartsht.com/formula-auditor) page, browse [spreadsheet templates](https://smartsht.com/spreadsheet-templates), or go back to the [homepage](https://smartsht.com/).

```json
{"@context":"https://schema.org","@graph":[{"@type":"WebPage","@id":"https://smartsht.com/excel-sum-not-adding-up#webpage","url":"https://smartsht.com/excel-sum-not-adding-up","name":"Excel SUM Not Adding Up? 8 Causes and How to Fix Them | smartsh!t","description":"Your Excel total is wrong and there is no error to chase. Eight common causes, from numbers stored as text to skipped rows, and how to find each one.","isPartOf":{"@id":"https://smartsht.com/#website"},"about":{"@id":"https://smartsht.com/#app"},"dateModified":"2026-12-11","inLanguage":"en-US","breadcrumb":{"@id":"https://smartsht.com/excel-sum-not-adding-up#breadcrumb"}},{"@type":"BreadcrumbList","@id":"https://smartsht.com/excel-sum-not-adding-up#breadcrumb","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":"https://smartsht.com/"},{"@type":"ListItem","position":2,"name":"Excel SUM not adding up","item":"https://smartsht.com/excel-sum-not-adding-up"}]},{"@type":"FAQPage","@id":"https://smartsht.com/excel-sum-not-adding-up#faq","isPartOf":{"@id":"https://smartsht.com/excel-sum-not-adding-up#webpage"},"mainEntity":[{"@type":"Question","name":"Why is my Excel SUM not adding up correctly?","acceptedAnswer":{"@type":"Answer","text":"The most common causes are numbers stored as text, a range that skips a row, a total that adds a subtotal and the rows under it, hidden or filtered rows, and workbook calculation set to manual. Check each one in turn."}},{"@type":"Question","name":"How do I tell if Excel numbers are stored as text?","acceptedAnswer":{"@type":"Answer","text":"Text numbers usually align to the left of the cell and may show a green triangle. SUM ignores them. Convert them to numbers, then the total updates."}},{"@type":"Question","name":"Does SUM include hidden rows?","acceptedAnswer":{"@type":"Answer","text":"Yes. SUM adds every cell in the range, including hidden and filtered rows. To leave out rows hidden by a filter, use SUBTOTAL with function number 109 instead."}},{"@type":"Question","name":"Can smartsht find why a SUM is wrong?","acceptedAnswer":{"@type":"Answer","text":"It checks for several of these causes: skipped cells in a range, double counting, numbers and dates stored as text, typed-over formulas, circular references and inconsistent totals. It does not check hidden rows or Excel's calculation mode, so check those yourself."}},{"@type":"Question","name":"Is my file uploaded when smartsht checks it?","acceptedAnswer":{"@type":"Answer","text":"No. The check runs in your browser and does not need an account."}}]}]}
```
