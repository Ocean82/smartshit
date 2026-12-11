---
title: "VLOOKUP Wrong Value? The Approximate Match Trap | smartsh!t"
description: "VLOOKUP can return the wrong row without any error when its last argument is missing. See why, how to check every lookup, and how smartsht flags them."
image: "https://smartsht.com/og-image.png"
---

[← Back to smartsht.com](https://smartsht.com/)

# VLOOKUP returning the wrong value? Check the match mode

Leave out one argument and VLOOKUP guesses the nearest row instead of the exact one.

## What goes wrong

The last argument of `VLOOKUP` and `HLOOKUP` sets the match mode. Leave it out, or use `TRUE`, and Excel matches approximately. That mode assumes the first column is sorted ascending. On unsorted data it can return the wrong row and show no error.

`MATCH` behaves the same way when its third argument is missing. `LOOKUP` has no exact mode at all.

## How to find it by hand

Click the cell and read the formula. A call like `=VLOOKUP(A2,Prices!A:C,3)` has no fourth argument, so it matches approximately. Add `FALSE` as the last argument, or `0` as the third argument of `MATCH`, to force an exact match.

If your Excel has it, `XLOOKUP` matches exactly by default. To audit a whole sheet, press Ctrl and the backtick key together to show formulas and read the lookups, or use Find to search for `VLOOKUP(`.

Approximate matching is the right choice for some jobs, such as tax brackets or grade bands, as long as the table is sorted.

## Worked example: a price that is not on the list

Download the sample, [sample-vlookup-wrong-value.xlsx](https://smartsht.com/app/sample-vlookup-wrong-value.xlsx). A price list in F2:H5 is sorted by code: 1001 Notebook 4.50, 1002 Pen 1.20, 1003 Stapler 8.00, 1005 Folder 2.75. Three orders look up their unit price in C2:C4 with `=VLOOKUP(A2,F2:H5,3)`, with no match-mode argument.

- Order 1001, quantity 10: the price is 4.50, so the line total is 45. Correct.
- Order 1004, quantity 5: code 1004 is not on the list. An exact lookup would show `#N/A`. The approximate lookup instead returns the price of the nearest smaller code, 1003, which is 8.00. The line total is 40, with no error.
- Order 1005, quantity 20: the price is 2.75, so the line total is 55. Correct.

Only one cell is wrong, and nothing on the sheet looks different. On an unsorted price list the same formula can also return the price of a row that is not close to the code at all.

**Find it by hand.** Click C3 and add `FALSE` as the last argument: `=VLOOKUP(A3,F2:H5,3,FALSE)`. It now shows `#N/A`, which tells you code 1004 is missing from the list. Fix the code or add the item. Do the same for C2 and C4 and both still return 4.50 and 2.75.

**What smartsht reports on this file.** The Auditor shows three medium-severity findings, titled "Approximate VLOOKUP in C2", "Approximate VLOOKUP in C3" and "Approximate VLOOKUP in C4". Each says the formula "leaves out the match-mode argument, so it matches approximately", includes the formula, and suggests adding `FALSE` as the last argument unless a nearest-value match is intended. There is no automatic fix. smartsht flags all three even though only C3 returns a wrong price, because it reads the formula and does not compare the lookup code against the list.

## How smartsht flags it

The approximate-lookup check reads each formula for `VLOOKUP`, `HLOOKUP`, `MATCH` and `LOOKUP`. It flags `VLOOKUP` and `HLOOKUP` when the match-mode argument is missing, `TRUE`, `1` or `-1`. It flags `MATCH` when the match type is missing, `TRUE`, `1` or `-1`. It flags every `LOOKUP` that has a lookup value and a range.

It reports one finding per cell with the formula in the message, and suggests adding `FALSE`, or using `XLOOKUP`, unless a nearest-value match is what you meant. It has no automatic fix, because switching to exact match changes which row comes back.

## What this check does not do

It does not check whether the lookup range is actually sorted, so an intentional approximate lookup on a sorted table is still flagged. Dismiss it once you have checked. It does not check why an exact lookup fails, such as extra spaces or numbers stored as text in the key column. A finding is a possible issue.

## Check your own file

1. Open [smartsht](https://smartsht.com/app?audit=1) and import your .xlsx, .xls or CSV file. From Google Sheets, use File, Download, Microsoft Excel (.xlsx) first.
2. Open the Auditor. The scan runs in your browser and needs no account.
3. Click a finding to jump to the cells involved. Apply a fix after you see the preview where one is offered, or dismiss it.

[Audit an Excel file](https://smartsht.com/app?audit=1)

## Frequently asked questions

### Why does VLOOKUP return the wrong value?

Most often the last argument is missing or TRUE, so VLOOKUP matches approximately and expects the first column sorted ascending. On unsorted data it can return a wrong row with no error.

### How do I make VLOOKUP match exactly?

Add FALSE, or 0, as the fourth argument. For MATCH, add 0 as the third argument. XLOOKUP matches exactly by default.

### Does smartsht flag every approximate VLOOKUP?

Yes, it flags each one it can read, including ones you meant to write, because it does not test whether the table is sorted. Dismiss a finding after you have checked it.

## Related

See [numbers stored as text](https://smartsht.com/excel-numbers-stored-as-text), [Excel inconsistent formula](https://smartsht.com/excel-inconsistent-formula), [the full list of checks on the formula auditor page](https://smartsht.com/formula-auditor), or go back to the [homepage](https://smartsht.com/).

```json
{"@context":"https://schema.org","@graph":[{"@type":"WebPage","@id":"https://smartsht.com/vlookup-returns-wrong-value#webpage","url":"https://smartsht.com/vlookup-returns-wrong-value","name":"VLOOKUP Wrong Value? The Approximate Match Trap | smartsh!t","description":"VLOOKUP can return the wrong row without any error when its last argument is missing. See why, how to check every lookup, and how smartsht flags them.","isPartOf":{"@id":"https://smartsht.com/#website"},"about":{"@id":"https://smartsht.com/#app"},"dateModified":"2026-12-11","inLanguage":"en-US","breadcrumb":{"@id":"https://smartsht.com/vlookup-returns-wrong-value#breadcrumb"}},{"@type":"BreadcrumbList","@id":"https://smartsht.com/vlookup-returns-wrong-value#breadcrumb","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":"https://smartsht.com/"},{"@type":"ListItem","position":2,"name":"VLOOKUP returning the wrong value","item":"https://smartsht.com/vlookup-returns-wrong-value"}]},{"@type":"FAQPage","@id":"https://smartsht.com/vlookup-returns-wrong-value#faq","isPartOf":{"@id":"https://smartsht.com/vlookup-returns-wrong-value#webpage"},"mainEntity":[{"@type":"Question","name":"Why does VLOOKUP return the wrong value?","acceptedAnswer":{"@type":"Answer","text":"Most often the last argument is missing or TRUE, so VLOOKUP matches approximately and expects the first column sorted ascending. On unsorted data it can return a wrong row with no error."}},{"@type":"Question","name":"How do I make VLOOKUP match exactly?","acceptedAnswer":{"@type":"Answer","text":"Add FALSE, or 0, as the fourth argument. For MATCH, add 0 as the third argument. XLOOKUP matches exactly by default."}},{"@type":"Question","name":"Does smartsht flag every approximate VLOOKUP?","acceptedAnswer":{"@type":"Answer","text":"Yes, it flags each one it can read, including ones you meant to write, because it does not test whether the table is sorted. Dismiss a finding after you have checked it."}}]}]}
```
