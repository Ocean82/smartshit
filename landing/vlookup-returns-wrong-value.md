---
title: "VLOOKUP Returning the Wrong Value? Check Approximate Match | smartsh!t"
description: "VLOOKUP, HLOOKUP, MATCH and LOOKUP default to approximate matching. Why that returns a wrong row with no error, how to check, and how smartsh!t flags it."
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

## How smartsh!t flags it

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
{"@context":"https://schema.org","@graph":[{"@type":"WebPage","@id":"https://smartsht.com/vlookup-returns-wrong-value#webpage","url":"https://smartsht.com/vlookup-returns-wrong-value","name":"VLOOKUP Returning the Wrong Value? Check Approximate Match | smartsh!t","description":"VLOOKUP, HLOOKUP, MATCH and LOOKUP default to approximate matching. Why that returns a wrong row with no error, how to check, and how smartsh!t flags it.","isPartOf":{"@id":"https://smartsht.com/#website"},"about":{"@id":"https://smartsht.com/#app"},"dateModified":"2026-12-08","inLanguage":"en-US","breadcrumb":{"@id":"https://smartsht.com/vlookup-returns-wrong-value#breadcrumb"}},{"@type":"BreadcrumbList","@id":"https://smartsht.com/vlookup-returns-wrong-value#breadcrumb","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":"https://smartsht.com/"},{"@type":"ListItem","position":2,"name":"VLOOKUP returning the wrong value","item":"https://smartsht.com/vlookup-returns-wrong-value"}]},{"@type":"FAQPage","@id":"https://smartsht.com/vlookup-returns-wrong-value#faq","isPartOf":{"@id":"https://smartsht.com/vlookup-returns-wrong-value#webpage"},"mainEntity":[{"@type":"Question","name":"Why does VLOOKUP return the wrong value?","acceptedAnswer":{"@type":"Answer","text":"Most often the last argument is missing or TRUE, so VLOOKUP matches approximately and expects the first column sorted ascending. On unsorted data it can return a wrong row with no error."}},{"@type":"Question","name":"How do I make VLOOKUP match exactly?","acceptedAnswer":{"@type":"Answer","text":"Add FALSE, or 0, as the fourth argument. For MATCH, add 0 as the third argument. XLOOKUP matches exactly by default."}},{"@type":"Question","name":"Does smartsht flag every approximate VLOOKUP?","acceptedAnswer":{"@type":"Answer","text":"Yes, it flags each one it can read, including ones you meant to write, because it does not test whether the table is sorted. Dismiss a finding after you have checked it."}}]}]}
```
