---
title: "Bank CSV Categorizer: Turn Statements Into a Budget | smartsh!t"
description: "Drop in a bank statement CSV and get every transaction categorized, with income, expenses and spending by category. Runs in your browser. Free, no account."
image: "https://smartsht.com/og-image.png"
---

[← Back to smartsht.com](https://smartsht.com/)

# Bank CSV categorizer

Free. Runs in the browser. No account needed to import.

Download a transactions file from your bank, import it into smartsht, and every row gets a category. You also get total income, total expenses, net, and a spending-by-category table. Nothing is typed by hand and nothing is uploaded to be categorized.

## What you get after importing

- **A Bank Summary sheet** with date, description, category, amount and type for every transaction.
- **Totals** for income, expenses and net, plus the date range of the statement.
- **Spending by category**, with the total and the number of transactions in each.
- **A chat summary** of your top spending categories, so you can ask follow-ups like "Where am I overspending?"

## Banks it recognizes

smartsht detects the CSV layout of Chase, Capital One, Bank of America, Wells Fargo and Citi. Other banks work when the file has a date column, a description or memo column, and either an amount column or separate debit and credit columns.

## Categories

Transactions are matched on merchant names to one of these categories. Refunds are labelled with the category they came from, and anything unmatched is labelled Other.

| Housing | Utilities | Groceries |
| --- | --- | --- |
| Dining | Transportation | Insurance |
| Healthcare | Entertainment | Shopping |
| Subscriptions | Education | Personal Care |
| Pets | Savings and transfers | Income |

## What it does not do

Categories come from patterns, mostly for common US merchants, not from AI. Expect some rows in Other and a few in the wrong place. The result is an ordinary spreadsheet, so you can correct any category by hand, and then ask the assistant to build charts or a budget from it. It does not connect to your bank, and it does not read PDF statements.

## How to categorize a bank statement

1. Log in to your bank and download your transactions as a CSV file.
2. Open [smartsht](https://smartsht.com/app) and import the file. An account is not needed.
3. Read the Bank Summary sheet. Fix any category that is wrong.
4. Ask in chat, for example "Where am I overspending?" or "Make a pie chart of spending by category".

[Import a bank CSV](https://smartsht.com/app)

## Frequently asked questions

### How do I categorize bank transactions from a CSV?

Download a CSV from your bank's website, open smartsht, and import the file. smartsht recognizes the format, adds a Bank Summary sheet with every transaction assigned a category, and totals your income, expenses and spending by category.

### Which banks does it recognize?

It detects Chase, Capital One, Bank of America, Wells Fargo and Citi CSV layouts. Other banks work when the file has a date column, a description or memo column, and an amount or debit and credit columns.

### Is my bank statement uploaded?

No. The file is read and categorized in your browser. Categorizing does not use AI and does not need an account. An AI question you ask afterward is separate: it sends the question and a summary of the cells it needs to our server, or to your own provider if you bring an API key.

### How accurate is the categorization?

Categories come from merchant-name patterns, mostly for common US merchants. Anything it does not recognize is labelled Other. The result is a normal spreadsheet, so you can change any category by hand.

### Is the bank CSV categorizer free?

Yes. Importing and categorizing a bank CSV is part of the Free plan and needs no account or credit card.

## Related

Check a file for mistakes with the [formula auditor](https://smartsht.com/formula-auditor), see [how smartsht works alongside Excel and Google Sheets](https://smartsht.com/works-with-excel-and-sheets), or go back to the [homepage](https://smartsht.com/).

```json
{"@context":"https://schema.org","@graph":[{"@type":"WebPage","@id":"https://smartsht.com/bank-csv-categorizer#webpage","url":"https://smartsht.com/bank-csv-categorizer","name":"Bank CSV Categorizer: Turn Statements Into a Budget | smartsh!t","description":"Drop in a bank statement CSV and get every transaction categorized, with income, expenses and spending by category. Runs in your browser. Free, no account.","isPartOf":{"@id":"https://smartsht.com/#website"},"about":{"@id":"https://smartsht.com/#app"},"dateModified":"2026-12-08","inLanguage":"en-US","breadcrumb":{"@id":"https://smartsht.com/bank-csv-categorizer#breadcrumb"}},{"@type":"BreadcrumbList","@id":"https://smartsht.com/bank-csv-categorizer#breadcrumb","itemListElement":[{"@type":"ListItem","position":1,"name":"Home","item":"https://smartsht.com/"},{"@type":"ListItem","position":2,"name":"Bank CSV categorizer","item":"https://smartsht.com/bank-csv-categorizer"}]},{"@type":"FAQPage","@id":"https://smartsht.com/bank-csv-categorizer#faq","isPartOf":{"@id":"https://smartsht.com/bank-csv-categorizer#webpage"},"mainEntity":[{"@type":"Question","name":"How do I categorize bank transactions from a CSV?","acceptedAnswer":{"@type":"Answer","text":"Download a CSV from your bank's website, open smartsht, and import the file. smartsht recognizes the format, adds a Bank Summary sheet with every transaction assigned a category, and totals your income, expenses and spending by category."}},{"@type":"Question","name":"Which banks does it recognize?","acceptedAnswer":{"@type":"Answer","text":"It detects Chase, Capital One, Bank of America, Wells Fargo and Citi CSV layouts. Other banks work when the file has a date column, a description or memo column, and an amount or debit and credit columns."}},{"@type":"Question","name":"Is my bank statement uploaded?","acceptedAnswer":{"@type":"Answer","text":"No. The file is read and categorized in your browser. Categorizing does not use AI and does not need an account. An AI question you ask afterward is separate: it sends the question and a summary of the cells it needs to our server, or to your own provider if you bring an API key."}},{"@type":"Question","name":"How accurate is the categorization?","acceptedAnswer":{"@type":"Answer","text":"Categories come from merchant-name patterns, mostly for common US merchants. Anything it does not recognize is labelled Other. The result is a normal spreadsheet, so you can change any category by hand."}},{"@type":"Question","name":"Is the bank CSV categorizer free?","acceptedAnswer":{"@type":"Answer","text":"Yes. Importing and categorizing a bank CSV is part of the Free plan and needs no account or credit card."}}]}]}
```
