// Category: Small Business — Accounting & Tax. Edit as data — no logic here.
import type { TemplateSpec } from './types';

export const smallBusinessAccountingTemplates: TemplateSpec[] = [
  {
    "tool": "create_pnl_statement",
    "label": "pnl statement",
    "cells": {
      "A1": {
        "value": "Profit & Loss Statement"
      },
      "A2": {
        "value": "Period: __________"
      },
      "A4": {
        "value": "REVENUE"
      },
      "B4": {
        "value": "Amount"
      },
      "A5": {
        "value": "Product Sales"
      },
      "B5": {
        "value": 50000
      },
      "A6": {
        "value": "Service Revenue"
      },
      "B6": {
        "value": 30000
      },
      "A7": {
        "value": "Other Income"
      },
      "B7": {
        "value": 2000
      },
      "A8": {
        "value": "Total Revenue"
      },
      "B8": {
        "value": null,
        "formula": "=SUM(B5:B7)"
      },
      "A10": {
        "value": "COST OF GOODS SOLD"
      },
      "A11": {
        "value": "Materials"
      },
      "B11": {
        "value": 15000
      },
      "A12": {
        "value": "Direct Labor"
      },
      "B12": {
        "value": 12000
      },
      "A13": {
        "value": "Total COGS"
      },
      "B13": {
        "value": null,
        "formula": "=SUM(B11:B12)"
      },
      "A15": {
        "value": "GROSS PROFIT"
      },
      "B15": {
        "value": null,
        "formula": "=B8-B13"
      },
      "A17": {
        "value": "OPERATING EXPENSES"
      },
      "A18": {
        "value": "Rent"
      },
      "B18": {
        "value": 3000
      },
      "A19": {
        "value": "Utilities"
      },
      "B19": {
        "value": 500
      },
      "A20": {
        "value": "Marketing"
      },
      "B20": {
        "value": 2000
      },
      "A21": {
        "value": "Insurance"
      },
      "B21": {
        "value": 800
      },
      "A22": {
        "value": "Total Expenses"
      },
      "B22": {
        "value": null,
        "formula": "=SUM(B18:B21)"
      },
      "A24": {
        "value": "NET INCOME"
      },
      "B24": {
        "value": null,
        "formula": "=B15-B22"
      }
    },
    "formats": [
      {
        "ids": [
          "A6",
          "A11",
          "A18",
          "A20"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B6",
          "B11",
          "B18",
          "B20"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A10",
          "A17"
        ],
        "format": {
          "bold": true,
          "bgColor": "#EFF6FF",
          "fontColor": "#1E3A8A"
        }
      },
      {
        "ids": [
          "A5",
          "A7",
          "A12",
          "A19",
          "A21"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A8",
          "A13",
          "A15",
          "A22"
        ],
        "format": {
          "textAlign": "left",
          "bold": true,
          "bgColor": "#E2E8F0",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A24"
        ],
        "format": {
          "textAlign": "left",
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A4"
        ],
        "format": {
          "textAlign": "left",
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "B5",
          "B7",
          "B12",
          "B19",
          "B21"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B8",
          "B13",
          "B15",
          "B22"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right",
          "bold": true,
          "bgColor": "#E2E8F0",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "B24"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right",
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "B4"
        ],
        "format": {
          "textAlign": "right",
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A1"
        ],
        "format": {
          "bold": true,
          "fontSize": 16,
          "fontColor": "#1E3A8A"
        }
      },
      {
        "ids": [
          "A2"
        ],
        "format": {
          "fontColor": "#64748B",
          "fontSize": 12
        }
      }
    ],
    "columnWidths": {
      "A": 30,
      "B": 16
    },
    "frozenRows": 4
  },
  {
    "tool": "create_cash_flow_forecast",
    "label": "cash flow forecast",
    "cells": {
      "A1": {
        "value": "Cash Flow Forecast"
      },
      "A3": {
        "value": "Month"
      },
      "B3": {
        "value": "Starting Balance"
      },
      "C3": {
        "value": "Inflows"
      },
      "D3": {
        "value": "Outflows"
      },
      "E3": {
        "value": "Net Cash Flow"
      },
      "F3": {
        "value": "Ending Balance"
      },
      "A4": {
        "value": "Jan"
      },
      "B4": {
        "value": 10000
      },
      "C4": {
        "value": 25000
      },
      "D4": {
        "value": 22000
      },
      "E4": {
        "value": null,
        "formula": "=C4-D4"
      },
      "F4": {
        "value": null,
        "formula": "=B4+E4"
      },
      "A5": {
        "value": "Feb"
      },
      "B5": {
        "value": null,
        "formula": "=F4"
      },
      "C5": {
        "value": 22000
      },
      "D5": {
        "value": 20000
      },
      "E5": {
        "value": null,
        "formula": "=C5-D5"
      },
      "F5": {
        "value": null,
        "formula": "=B5+E5"
      },
      "A6": {
        "value": "Mar"
      },
      "B6": {
        "value": null,
        "formula": "=F5"
      },
      "C6": {
        "value": 28000
      },
      "D6": {
        "value": 24000
      },
      "E6": {
        "value": null,
        "formula": "=C6-D6"
      },
      "F6": {
        "value": null,
        "formula": "=B6+E6"
      },
      "A7": {
        "value": "Apr"
      },
      "B7": {
        "value": null,
        "formula": "=F6"
      },
      "C7": {
        "value": 20000
      },
      "D7": {
        "value": 23000
      },
      "E7": {
        "value": null,
        "formula": "=C7-D7"
      },
      "F7": {
        "value": null,
        "formula": "=B7+E7"
      },
      "A8": {
        "value": "May"
      },
      "B8": {
        "value": null,
        "formula": "=F7"
      },
      "C8": {
        "value": 30000
      },
      "D8": {
        "value": 21000
      },
      "E8": {
        "value": null,
        "formula": "=C8-D8"
      },
      "F8": {
        "value": null,
        "formula": "=B8+E8"
      },
      "A9": {
        "value": "Jun"
      },
      "B9": {
        "value": null,
        "formula": "=F8"
      },
      "C9": {
        "value": 26000
      },
      "D9": {
        "value": 22000
      },
      "E9": {
        "value": null,
        "formula": "=C9-D9"
      },
      "F9": {
        "value": null,
        "formula": "=B9+E9"
      }
    },
    "formats": [
      {
        "ids": [
          "A5",
          "A7",
          "A9"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B5",
          "C5",
          "D5",
          "E5",
          "F5",
          "B7",
          "C7",
          "D7",
          "E7",
          "F7",
          "B9",
          "C9",
          "D9",
          "E9",
          "F9"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A4",
          "A6",
          "A8"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A3"
        ],
        "format": {
          "textAlign": "left",
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "B4",
          "B6",
          "B8",
          "C4",
          "C6",
          "C8",
          "D4",
          "D6",
          "D8",
          "E4",
          "E6",
          "E8",
          "F4",
          "F6",
          "F8"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B3",
          "C3",
          "D3",
          "E3",
          "F3"
        ],
        "format": {
          "textAlign": "right",
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A1"
        ],
        "format": {
          "bold": true,
          "fontSize": 16,
          "fontColor": "#1E3A8A"
        }
      }
    ],
    "columnWidths": {
      "A": 30,
      "B": 16,
      "C": 16,
      "D": 16,
      "E": 16,
      "F": 16
    },
    "frozenRows": 3
  },
  {
    "tool": "create_quarterly_tax_estimator",
    "label": "quarterly tax estimator",
    "cells": {
      "A1": {
        "value": "Quarterly Tax Estimator"
      },
      "A3": {
        "value": "Quarter"
      },
      "B3": {
        "value": "Gross Income"
      },
      "C3": {
        "value": "Deductions"
      },
      "D3": {
        "value": "Taxable Income"
      },
      "E3": {
        "value": "Est. Tax Rate"
      },
      "F3": {
        "value": "Tax Owed"
      },
      "A4": {
        "value": "Q1"
      },
      "B4": {
        "value": 32000
      },
      "C4": {
        "value": 5200
      },
      "D4": {
        "value": null,
        "formula": "=B4-C4"
      },
      "E4": {
        "value": 0.25
      },
      "F4": {
        "value": null,
        "formula": "=D4*E4"
      },
      "A5": {
        "value": "Q2"
      },
      "B5": {
        "value": 38000
      },
      "C5": {
        "value": 6100
      },
      "D5": {
        "value": null,
        "formula": "=B5-C5"
      },
      "E5": {
        "value": 0.25
      },
      "F5": {
        "value": null,
        "formula": "=D5*E5"
      },
      "A6": {
        "value": "Q3"
      },
      "B6": {
        "value": 29000
      },
      "C6": {
        "value": 4800
      },
      "D6": {
        "value": null,
        "formula": "=B6-C6"
      },
      "E6": {
        "value": 0.25
      },
      "F6": {
        "value": null,
        "formula": "=D6*E6"
      },
      "A7": {
        "value": "Q4"
      },
      "B7": {
        "value": 41000
      },
      "C7": {
        "value": 7200
      },
      "D7": {
        "value": null,
        "formula": "=B7-C7"
      },
      "E7": {
        "value": 0.25
      },
      "F7": {
        "value": null,
        "formula": "=D7*E7"
      },
      "A9": {
        "value": "ANNUAL TOTALS"
      },
      "B9": {
        "value": null,
        "formula": "=SUM(B4:B7)"
      },
      "C9": {
        "value": null,
        "formula": "=SUM(C4:C7)"
      },
      "D9": {
        "value": null,
        "formula": "=SUM(D4:D7)"
      },
      "F9": {
        "value": null,
        "formula": "=SUM(F4:F7)"
      }
    },
    "formats": [
      {
        "ids": [
          "A5",
          "A7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B5",
          "C5",
          "D5",
          "F5",
          "B7",
          "C7",
          "D7",
          "F7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E5",
          "E7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "percent",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A4",
          "A6"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A9"
        ],
        "format": {
          "textAlign": "left",
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A3"
        ],
        "format": {
          "textAlign": "left",
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "B4",
          "B6",
          "C4",
          "C6",
          "D4",
          "D6",
          "F4",
          "F6"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B9",
          "C9",
          "D9",
          "F9"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right",
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "B3",
          "C3",
          "D3",
          "E3",
          "F3"
        ],
        "format": {
          "textAlign": "right",
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "E4",
          "E6"
        ],
        "format": {
          "numberFormat": "percent",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A1"
        ],
        "format": {
          "bold": true,
          "fontSize": 16,
          "fontColor": "#1E3A8A"
        }
      }
    ],
    "columnWidths": {
      "A": 30,
      "B": 16,
      "C": 16,
      "D": 16,
      "E": 14,
      "F": 16
    },
    "frozenRows": 3
  },
  {
    "tool": "create_ar_aging",
    "label": "ar aging",
    "cells": {
      "A1": {
        "value": "Accounts Receivable Aging Report"
      },
      "A3": {
        "value": "Customer"
      },
      "B3": {
        "value": "Current"
      },
      "C3": {
        "value": "1-30 Days"
      },
      "D3": {
        "value": "31-60 Days"
      },
      "E3": {
        "value": "61-90 Days"
      },
      "F3": {
        "value": "90+ Days"
      },
      "G3": {
        "value": "Total"
      },
      "A4": {
        "value": "Acme Corp"
      },
      "B4": {
        "value": 4500
      },
      "C4": {
        "value": 2200
      },
      "D4": {
        "value": 0
      },
      "E4": {
        "value": 0
      },
      "F4": {
        "value": 0
      },
      "G4": {
        "value": null,
        "formula": "=SUM(B4:F4)"
      },
      "A5": {
        "value": "Beta LLC"
      },
      "B5": {
        "value": 1200
      },
      "C5": {
        "value": 3400
      },
      "D5": {
        "value": 1800
      },
      "E5": {
        "value": 0
      },
      "F5": {
        "value": 0
      },
      "G5": {
        "value": null,
        "formula": "=SUM(B5:F5)"
      },
      "A6": {
        "value": "Gamma Inc"
      },
      "B6": {
        "value": 0
      },
      "C6": {
        "value": 0
      },
      "D6": {
        "value": 2500
      },
      "E6": {
        "value": 4100
      },
      "F6": {
        "value": 1500
      },
      "G6": {
        "value": null,
        "formula": "=SUM(B6:F6)"
      },
      "A7": {
        "value": "Delta Co"
      },
      "B7": {
        "value": 6000
      },
      "C7": {
        "value": 0
      },
      "D7": {
        "value": 0
      },
      "E7": {
        "value": 0
      },
      "F7": {
        "value": 0
      },
      "G7": {
        "value": null,
        "formula": "=SUM(B7:F7)"
      },
      "A9": {
        "value": "Totals"
      },
      "B9": {
        "value": null,
        "formula": "=SUM(B4:B7)"
      },
      "C9": {
        "value": null,
        "formula": "=SUM(C4:C7)"
      },
      "D9": {
        "value": null,
        "formula": "=SUM(D4:D7)"
      },
      "E9": {
        "value": null,
        "formula": "=SUM(E4:E7)"
      },
      "F9": {
        "value": null,
        "formula": "=SUM(F4:F7)"
      },
      "G9": {
        "value": null,
        "formula": "=SUM(G4:G7)"
      }
    },
    "formats": [
      {
        "ids": [
          "A4",
          "A5",
          "A6",
          "A7"
        ],
        "format": {
          "textAlign": "left",
          "bold": true,
          "bgColor": "#E2E8F0",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A9"
        ],
        "format": {
          "textAlign": "left",
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A3"
        ],
        "format": {
          "textAlign": "left",
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "B4",
          "B5",
          "B6",
          "B7",
          "G4",
          "G5",
          "G6",
          "G7"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right",
          "bold": true,
          "bgColor": "#E2E8F0",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "B9",
          "G9"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right",
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "B3",
          "C3",
          "D3",
          "E3",
          "F3",
          "G3"
        ],
        "format": {
          "textAlign": "right",
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "C4",
          "C5",
          "C6",
          "C7",
          "D4",
          "D5",
          "D6",
          "D7",
          "E4",
          "E5",
          "E6",
          "E7",
          "F4",
          "F5",
          "F6",
          "F7"
        ],
        "format": {
          "numberFormat": "number-int",
          "textAlign": "right",
          "bold": true,
          "bgColor": "#E2E8F0",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "C9",
          "D9",
          "E9",
          "F9"
        ],
        "format": {
          "numberFormat": "number-int",
          "textAlign": "right",
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A1"
        ],
        "format": {
          "bold": true,
          "fontSize": 16,
          "fontColor": "#1E3A8A"
        }
      }
    ],
    "columnWidths": {
      "A": 30,
      "B": 16,
      "C": 14,
      "D": 14,
      "E": 14,
      "F": 14,
      "G": 16
    },
    "frozenRows": 3
  },
  {
    "tool": "create_break_even_analysis",
    "label": "break-even analysis",
    "cells": {
      "A1": {
        "value": "Break-Even Analysis"
      },
      "A3": {
        "value": "Fixed Costs (monthly)"
      },
      "B3": {
        "value": 8500
      },
      "A4": {
        "value": "Variable Cost per Unit"
      },
      "B4": {
        "value": 22
      },
      "A5": {
        "value": "Selling Price per Unit"
      },
      "B5": {
        "value": 55
      },
      "A7": {
        "value": "Contribution Margin"
      },
      "B7": {
        "value": null,
        "formula": "=B5-B4"
      },
      "A8": {
        "value": "Break-Even Units"
      },
      "B8": {
        "value": null,
        "formula": "=B3/(B5-B4)"
      },
      "A9": {
        "value": "Break-Even Revenue"
      },
      "B9": {
        "value": null,
        "formula": "=B8*B5"
      },
      "A11": {
        "value": "Units Sold"
      },
      "B11": {
        "value": "Revenue"
      },
      "C11": {
        "value": "Total Cost"
      },
      "D11": {
        "value": "Profit/Loss"
      },
      "A12": {
        "value": 100
      },
      "B12": {
        "value": null,
        "formula": "=A12*$B$5"
      },
      "C12": {
        "value": null,
        "formula": "=$B$3+(A12*$B$4)"
      },
      "D12": {
        "value": null,
        "formula": "=B12-C12"
      },
      "A13": {
        "value": 200
      },
      "B13": {
        "value": null,
        "formula": "=A13*$B$5"
      },
      "C13": {
        "value": null,
        "formula": "=$B$3+(A13*$B$4)"
      },
      "D13": {
        "value": null,
        "formula": "=B13-C13"
      },
      "A14": {
        "value": 300
      },
      "B14": {
        "value": null,
        "formula": "=A14*$B$5"
      },
      "C14": {
        "value": null,
        "formula": "=$B$3+(A14*$B$4)"
      },
      "D14": {
        "value": null,
        "formula": "=B14-C14"
      },
      "A15": {
        "value": 400
      },
      "B15": {
        "value": null,
        "formula": "=A15*$B$5"
      },
      "C15": {
        "value": null,
        "formula": "=$B$3+(A15*$B$4)"
      },
      "D15": {
        "value": null,
        "formula": "=B15-C15"
      }
    },
    "formats": [
      {
        "ids": [
          "A13",
          "A15"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B13",
          "C13",
          "D13",
          "B15",
          "C15",
          "D15"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A12",
          "A14"
        ],
        "format": {
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A11",
          "B11",
          "C11",
          "D11"
        ],
        "format": {
          "textAlign": "right",
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "B12",
          "B14",
          "C12",
          "C14",
          "D12",
          "D14"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A1"
        ],
        "format": {
          "bold": true,
          "fontSize": 16,
          "fontColor": "#1E3A8A"
        }
      },
      {
        "ids": [
          "A3",
          "A4",
          "A5",
          "A7",
          "A8",
          "A9"
        ],
        "format": {
          "bold": true,
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B3",
          "B4",
          "B5"
        ],
        "format": {
          "bgColor": "#EFF6FF",
          "textAlign": "right",
          "numberFormat": "accounting-neg",
          "fontColor": "#1D4ED8"
        }
      },
      {
        "ids": [
          "B7",
          "B9"
        ],
        "format": {
          "bold": true,
          "textAlign": "right",
          "numberFormat": "accounting-neg"
        }
      },
      {
        "ids": [
          "B8"
        ],
        "format": {
          "bold": true,
          "textAlign": "right",
          "numberFormat": "number-int"
        }
      }
    ],
    "columnWidths": {
      "A": 30,
      "B": 16,
      "C": 16,
      "D": 16
    },
    "frozenRows": 11
  },
  {
    "tool": "create_business_expense_report",
    "label": "business expense report",
    "cells": {
      "A1": {
        "value": "Business Expense Report"
      },
      "A2": {
        "value": "Employee: __________"
      },
      "A4": {
        "value": "Date"
      },
      "B4": {
        "value": "Category"
      },
      "C4": {
        "value": "Description"
      },
      "D4": {
        "value": "Amount"
      },
      "E4": {
        "value": "Receipt"
      },
      "A5": {
        "value": 45352
      },
      "B5": {
        "value": "Travel"
      },
      "C5": {
        "value": "Flight to client site"
      },
      "D5": {
        "value": 385
      },
      "E5": {
        "value": "Yes"
      },
      "A6": {
        "value": 45352
      },
      "B6": {
        "value": "Meals"
      },
      "C6": {
        "value": "Client dinner"
      },
      "D6": {
        "value": 72
      },
      "E6": {
        "value": "Yes"
      },
      "A7": {
        "value": 45353
      },
      "B7": {
        "value": "Lodging"
      },
      "C7": {
        "value": "Hotel (1 night)"
      },
      "D7": {
        "value": 189
      },
      "E7": {
        "value": "Yes"
      },
      "A8": {
        "value": 45353
      },
      "B8": {
        "value": "Transport"
      },
      "C8": {
        "value": "Uber to meeting"
      },
      "D8": {
        "value": 28
      },
      "E8": {
        "value": "Yes"
      },
      "A9": {
        "value": 45354
      },
      "B9": {
        "value": "Supplies"
      },
      "C9": {
        "value": "Presentation materials"
      },
      "D9": {
        "value": 45
      },
      "E9": {
        "value": "No"
      },
      "A11": {
        "value": "Total"
      },
      "D11": {
        "value": null,
        "formula": "=SUM(D5:D9)"
      }
    },
    "formats": [
      {
        "ids": [
          "A6",
          "A8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B6",
          "C6",
          "E6",
          "B8",
          "C8",
          "E8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "D6",
          "D8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A5",
          "A7",
          "A9"
        ],
        "format": {
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A11"
        ],
        "format": {
          "textAlign": "right",
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A4",
          "D4"
        ],
        "format": {
          "textAlign": "right",
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "B5",
          "B7",
          "B9",
          "C5",
          "C7",
          "C9",
          "E5",
          "E7",
          "E9"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B4",
          "C4",
          "E4"
        ],
        "format": {
          "textAlign": "left",
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "D5",
          "D7",
          "D9"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D11"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right",
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A1"
        ],
        "format": {
          "bold": true,
          "fontSize": 16,
          "fontColor": "#1E3A8A"
        }
      },
      {
        "ids": [
          "A2"
        ],
        "format": {
          "fontColor": "#64748B",
          "fontSize": 12
        }
      }
    ],
    "columnWidths": {
      "A": 30,
      "B": 20,
      "C": 20,
      "D": 16,
      "E": 20
    },
    "frozenRows": 4
  },
  {
    "tool": "create_mileage_log",
    "label": "mileage log",
    "cells": {
      "A1": {
        "value": "Business Mileage Log"
      },
      "A2": {
        "value": "IRS Rate: $0.67/mile (2024)"
      },
      "A4": {
        "value": "Date"
      },
      "B4": {
        "value": "Destination"
      },
      "C4": {
        "value": "Purpose"
      },
      "D4": {
        "value": "Miles"
      },
      "E4": {
        "value": "Deduction"
      },
      "A5": {
        "value": 46027
      },
      "B5": {
        "value": "Client office - Denver"
      },
      "C5": {
        "value": "Client meeting"
      },
      "D5": {
        "value": 42
      },
      "E5": {
        "value": null,
        "formula": "=D5*0.67"
      },
      "A6": {
        "value": 46030
      },
      "B6": {
        "value": "Office Depot"
      },
      "C6": {
        "value": "Supply pickup"
      },
      "D6": {
        "value": 12
      },
      "E6": {
        "value": null,
        "formula": "=D6*0.67"
      },
      "A7": {
        "value": 46034
      },
      "B7": {
        "value": "Conference center"
      },
      "C7": {
        "value": "Industry conference"
      },
      "D7": {
        "value": 68
      },
      "E7": {
        "value": null,
        "formula": "=D7*0.67"
      },
      "A8": {
        "value": 46037
      },
      "B8": {
        "value": "Bank branch"
      },
      "C8": {
        "value": "Business deposit"
      },
      "D8": {
        "value": 8
      },
      "E8": {
        "value": null,
        "formula": "=D8*0.67"
      },
      "A9": {
        "value": 46041
      },
      "B9": {
        "value": "Vendor warehouse"
      },
      "C9": {
        "value": "Inventory inspection"
      },
      "D9": {
        "value": 55
      },
      "E9": {
        "value": null,
        "formula": "=D9*0.67"
      },
      "A11": {
        "value": "Totals"
      },
      "D11": {
        "value": null,
        "formula": "=SUM(D5:D9)"
      },
      "E11": {
        "value": null,
        "formula": "=SUM(E5:E9)"
      }
    },
    "formats": [
      {
        "ids": [
          "A6",
          "A8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D6",
          "D8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "number",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B6",
          "C6",
          "B8",
          "C8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "E6",
          "E8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A5",
          "A7",
          "A9"
        ],
        "format": {
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D5",
          "D7",
          "D9"
        ],
        "format": {
          "numberFormat": "number",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A11"
        ],
        "format": {
          "textAlign": "right",
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A4",
          "D4",
          "E4"
        ],
        "format": {
          "textAlign": "right",
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "B5",
          "B7",
          "B9",
          "C5",
          "C7",
          "C9"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B4",
          "C4"
        ],
        "format": {
          "textAlign": "left",
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "E5",
          "E7",
          "E9"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D11"
        ],
        "format": {
          "numberFormat": "number",
          "textAlign": "right",
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "E11"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right",
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A1"
        ],
        "format": {
          "bold": true,
          "fontSize": 16,
          "fontColor": "#1E3A8A"
        }
      },
      {
        "ids": [
          "A2"
        ],
        "format": {
          "fontColor": "#64748B",
          "fontSize": 12
        }
      }
    ],
    "columnWidths": {
      "A": 30,
      "B": 20,
      "C": 20,
      "D": 16,
      "E": 16
    },
    "frozenRows": 4
  },
  {
    "tool": "create_annual_budget_vs_actual",
    "label": "annual budget vs actual",
    "cells": {
      "A1": {
        "value": "Annual Budget vs Actual"
      },
      "A3": {
        "value": "Category"
      },
      "B3": {
        "value": "Budget"
      },
      "C3": {
        "value": "Actual"
      },
      "D3": {
        "value": "Variance"
      },
      "E3": {
        "value": "% Variance"
      },
      "A4": {
        "value": "Revenue"
      },
      "B4": {
        "value": 500000
      },
      "C4": {
        "value": 485000
      },
      "D4": {
        "value": null,
        "formula": "=C4-B4"
      },
      "E4": {
        "value": null,
        "formula": "=D4/B4"
      },
      "A5": {
        "value": "Payroll"
      },
      "B5": {
        "value": 200000
      },
      "C5": {
        "value": 210000
      },
      "D5": {
        "value": null,
        "formula": "=C5-B5"
      },
      "E5": {
        "value": null,
        "formula": "=D5/B5"
      },
      "A6": {
        "value": "Rent & Utilities"
      },
      "B6": {
        "value": 48000
      },
      "C6": {
        "value": 48000
      },
      "D6": {
        "value": null,
        "formula": "=C6-B6"
      },
      "E6": {
        "value": null,
        "formula": "=D6/B6"
      },
      "A7": {
        "value": "Marketing"
      },
      "B7": {
        "value": 60000
      },
      "C7": {
        "value": 72000
      },
      "D7": {
        "value": null,
        "formula": "=C7-B7"
      },
      "E7": {
        "value": null,
        "formula": "=D7/B7"
      },
      "A8": {
        "value": "Software & Tools"
      },
      "B8": {
        "value": 24000
      },
      "C8": {
        "value": 21500
      },
      "D8": {
        "value": null,
        "formula": "=C8-B8"
      },
      "E8": {
        "value": null,
        "formula": "=D8/B8"
      },
      "A9": {
        "value": "Travel"
      },
      "B9": {
        "value": 18000
      },
      "C9": {
        "value": 15200
      },
      "D9": {
        "value": null,
        "formula": "=C9-B9"
      },
      "E9": {
        "value": null,
        "formula": "=D9/B9"
      },
      "A11": {
        "value": "Totals"
      },
      "B11": {
        "value": null,
        "formula": "=SUM(B4:B9)"
      },
      "C11": {
        "value": null,
        "formula": "=SUM(C4:C9)"
      },
      "D11": {
        "value": null,
        "formula": "=SUM(D4:D9)"
      }
    },
    "formats": [
      {
        "ids": [
          "A5",
          "A7",
          "A9"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B5",
          "C5",
          "D5",
          "B7",
          "C7",
          "D7",
          "B9",
          "C9",
          "D9"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E5",
          "E7",
          "E9"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "percent",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A4",
          "A6",
          "A8"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A11"
        ],
        "format": {
          "textAlign": "left",
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A3"
        ],
        "format": {
          "textAlign": "left",
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "B4",
          "B6",
          "B8",
          "C4",
          "C6",
          "C8",
          "D4",
          "D6",
          "D8"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B11",
          "C11",
          "D11"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right",
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "B3",
          "C3",
          "D3",
          "E3"
        ],
        "format": {
          "textAlign": "right",
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "E4",
          "E6",
          "E8"
        ],
        "format": {
          "numberFormat": "percent",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A1"
        ],
        "format": {
          "bold": true,
          "fontSize": 16,
          "fontColor": "#1E3A8A"
        }
      }
    ],
    "columnWidths": {
      "A": 30,
      "B": 16,
      "C": 16,
      "D": 16,
      "E": 14
    },
    "frozenRows": 3
  },
  {
    "tool": "create_balance_sheet",
    "label": "balance sheet",
    "cells": {
      "A1": {
        "value": "Balance Sheet"
      },
      "A2": {
        "value": "As of December 31, 2026 — example figures, replace with your own"
      },
      "A3": {
        "value": "ASSETS"
      },
      "C3": {
        "value": "Amount"
      },
      "A4": {
        "value": "Cash"
      },
      "C4": {
        "value": 42000
      },
      "A5": {
        "value": "Accounts Receivable"
      },
      "C5": {
        "value": 18500
      },
      "A6": {
        "value": "Inventory"
      },
      "C6": {
        "value": 12700
      },
      "A7": {
        "value": "Total Assets"
      },
      "C7": {
        "value": null,
        "formula": "=SUM(C4:C6)"
      },
      "A9": {
        "value": "LIABILITIES"
      },
      "C9": {
        "value": "Amount"
      },
      "A10": {
        "value": "Accounts Payable"
      },
      "C10": {
        "value": 9800
      },
      "A11": {
        "value": "Credit Card"
      },
      "C11": {
        "value": 2400
      },
      "A12": {
        "value": "Short-Term Loan"
      },
      "C12": {
        "value": 15000
      },
      "A13": {
        "value": "Total Liabilities"
      },
      "C13": {
        "value": null,
        "formula": "=SUM(C10:C12)"
      },
      "A15": {
        "value": "EQUITY"
      },
      "A16": {
        "value": "Owner Equity"
      },
      "C16": {
        "value": 46000
      },
      "A17": {
        "value": "Total Equity"
      },
      "C17": {
        "value": null,
        "formula": "=C16"
      },
      "A19": {
        "value": "Total Liabilities + Equity"
      },
      "C19": {
        "value": null,
        "formula": "=C13+C17"
      },
      "A20": {
        "value": "Check (Assets − L+E)"
      },
      "C20": {
        "value": null,
        "formula": "=C7-C19"
      },
      "C15": {
        "value": "Amount"
      }
    },
    "formats": [
      {
        "ids": [
          "A1"
        ],
        "format": {
          "bold": true,
          "fontSize": 16,
          "fontColor": "#1E3A8A"
        }
      },
      {
        "ids": [
          "A2"
        ],
        "format": {
          "fontColor": "#64748B",
          "fontSize": 12
        }
      },
      {
        "ids": [
          "A3",
          "C3",
          "A9"
        ],
        "format": {
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "C9",
          "C15"
        ],
        "format": {
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          },
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A15"
        ],
        "format": {
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          },
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A5"
        ],
        "format": {
          "bgColor": "#F8FAFC"
        }
      },
      {
        "ids": [
          "C5"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C4",
          "C6",
          "C10",
          "C11",
          "C12",
          "C16"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C7",
          "C13",
          "C17"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right",
          "bold": true,
          "bgColor": "#E2E8F0",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "C19",
          "C20"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right",
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A7",
          "A13",
          "A17"
        ],
        "format": {
          "bold": true,
          "bgColor": "#E2E8F0",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A19",
          "A20"
        ],
        "format": {
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      }
    ],
    "columnWidths": {
      "A": 32,
      "B": 6,
      "C": 16
    },
    "frozenRows": 3
  },
  {
    "tool": "create_payroll_register",
    "label": "payroll register",
    "cells": {
      "A1": {
        "value": "Payroll Register — December 2026"
      },
      "A2": {
        "value": "Example flat withholding rates — not tax advice; use your payroll provider for real runs"
      },
      "A3": {
        "value": "Employee"
      },
      "B3": {
        "value": "Gross Pay"
      },
      "C3": {
        "value": "Federal Tax"
      },
      "D3": {
        "value": "State Tax"
      },
      "E3": {
        "value": "FICA"
      },
      "F3": {
        "value": "Other Deductions"
      },
      "G3": {
        "value": "Net Pay"
      },
      "A4": {
        "value": "Alicia Gomez"
      },
      "B4": {
        "value": 5200
      },
      "C4": {
        "value": 620
      },
      "D4": {
        "value": 190
      },
      "E4": {
        "value": 398
      },
      "F4": {
        "value": 120
      },
      "G4": {
        "value": null,
        "formula": "=B4-SUM(C4:F4)"
      },
      "A5": {
        "value": "Brian Chen"
      },
      "B5": {
        "value": 4800
      },
      "C5": {
        "value": 540
      },
      "D5": {
        "value": 165
      },
      "E5": {
        "value": 367
      },
      "F5": {
        "value": 0
      },
      "G5": {
        "value": null,
        "formula": "=B5-SUM(C5:F5)"
      },
      "A6": {
        "value": "Carla Diaz"
      },
      "B6": {
        "value": 3900
      },
      "C6": {
        "value": 350
      },
      "D6": {
        "value": 110
      },
      "E6": {
        "value": 298
      },
      "F6": {
        "value": 85
      },
      "G6": {
        "value": null,
        "formula": "=B6-SUM(C6:F6)"
      },
      "A7": {
        "value": "Maya Patel"
      },
      "B7": {
        "value": 4600
      },
      "C7": {
        "value": 560
      },
      "D7": {
        "value": 150
      },
      "E7": {
        "value": 352
      },
      "F7": {
        "value": 95
      },
      "G7": {
        "value": null,
        "formula": "=B7-SUM(C7:F7)"
      },
      "A8": {
        "value": "Tom Becker"
      },
      "B8": {
        "value": 3300
      },
      "C8": {
        "value": 290
      },
      "D8": {
        "value": 85
      },
      "E8": {
        "value": 253
      },
      "F8": {
        "value": 60
      },
      "G8": {
        "value": null,
        "formula": "=B8-SUM(C8:F8)"
      },
      "A9": {
        "value": "Payroll Totals"
      },
      "B9": {
        "value": null,
        "formula": "=SUM(B4:B8)"
      },
      "C9": {
        "value": null,
        "formula": "=SUM(C4:C8)"
      },
      "D9": {
        "value": null,
        "formula": "=SUM(D4:D8)"
      },
      "E9": {
        "value": null,
        "formula": "=SUM(E4:E8)"
      },
      "F9": {
        "value": null,
        "formula": "=SUM(F4:F8)"
      },
      "G9": {
        "value": null,
        "formula": "=SUM(G4:G8)"
      }
    },
    "formats": [
      {
        "ids": [
          "A1"
        ],
        "format": {
          "bold": true,
          "fontSize": 16,
          "fontColor": "#1E3A8A"
        }
      },
      {
        "ids": [
          "A2"
        ],
        "format": {
          "fontColor": "#64748B",
          "fontSize": 12
        }
      },
      {
        "ids": [
          "A3",
          "B3",
          "C3",
          "D3",
          "E3",
          "F3",
          "G3"
        ],
        "format": {
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A5",
          "B5",
          "C5",
          "D5",
          "E5",
          "F5",
          "G5"
        ],
        "format": {
          "bgColor": "#F8FAFC"
        }
      },
      {
        "ids": [
          "A7",
          "B7",
          "C7",
          "D7",
          "E7",
          "F7",
          "G7"
        ],
        "format": {
          "bgColor": "#F8FAFC"
        }
      },
      {
        "ids": [
          "B4",
          "B5",
          "B6",
          "B7",
          "B8",
          "B9"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C4",
          "C5",
          "C6",
          "C7",
          "C8",
          "C9"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D4",
          "D5",
          "D6",
          "D7",
          "D8",
          "D9"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E4",
          "E5",
          "E6",
          "E7",
          "E8",
          "E9"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "F4",
          "F5",
          "F6",
          "F7",
          "F8",
          "F9"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "G4",
          "G5",
          "G6",
          "G7",
          "G8",
          "G9"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A9",
          "B9",
          "C9",
          "D9",
          "E9",
          "F9",
          "G9"
        ],
        "format": {
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      }
    ],
    "columnWidths": {
      "A": 20,
      "B": 14,
      "C": 14,
      "D": 14,
      "E": 14,
      "F": 16,
      "G": 14
    },
    "frozenRows": 3
  },
  {
    "tool": "create_accounts_payable_aging",
    "label": "accounts payable aging",
    "cells": {
      "A1": {
        "value": "Accounts Payable Aging"
      },
      "A2": {
        "value": "Aging as of:"
      },
      "B2": {
        "value": 46373
      },
      "A4": {
        "value": "Vendor"
      },
      "B4": {
        "value": "Invoice #"
      },
      "C4": {
        "value": "Invoice Date"
      },
      "D4": {
        "value": "Due Date"
      },
      "E4": {
        "value": "Amount"
      },
      "F4": {
        "value": "Current"
      },
      "G4": {
        "value": "1–30"
      },
      "H4": {
        "value": "31–60"
      },
      "I4": {
        "value": "61–90"
      },
      "J4": {
        "value": "90+"
      },
      "A5": {
        "value": "Office Depot"
      },
      "B5": {
        "value": "OD-8812"
      },
      "C5": {
        "value": 46366
      },
      "D5": {
        "value": 46396
      },
      "E5": {
        "value": 450
      },
      "F5": {
        "value": null,
        "formula": "=E5"
      },
      "A6": {
        "value": "Staples"
      },
      "B6": {
        "value": "ST-2290"
      },
      "C6": {
        "value": 46358
      },
      "D6": {
        "value": 46373
      },
      "E6": {
        "value": 320
      },
      "F6": {
        "value": null,
        "formula": "=E6"
      },
      "A7": {
        "value": "Comcast"
      },
      "B7": {
        "value": "CC-7710"
      },
      "C7": {
        "value": 46344
      },
      "D7": {
        "value": 46364
      },
      "E7": {
        "value": 189
      },
      "G7": {
        "value": null,
        "formula": "=E7"
      },
      "A8": {
        "value": "Cloudhost"
      },
      "B8": {
        "value": "CH-5519"
      },
      "C8": {
        "value": 46331
      },
      "D8": {
        "value": 46346
      },
      "E8": {
        "value": 1299
      },
      "A9": {
        "value": "Perry Papers"
      },
      "B9": {
        "value": "PP-3341"
      },
      "C9": {
        "value": 46317
      },
      "D9": {
        "value": 46332
      },
      "E9": {
        "value": 640
      },
      "A10": {
        "value": "TechServe"
      },
      "B10": {
        "value": "TS-9020"
      },
      "C10": {
        "value": 46295
      },
      "D10": {
        "value": 46310
      },
      "E10": {
        "value": 2100
      },
      "A11": {
        "value": "Totals by bucket"
      },
      "E11": {
        "value": null,
        "formula": "=SUM(E5:E10)"
      },
      "F11": {
        "value": null,
        "formula": "=SUM(F5:F10)"
      },
      "G11": {
        "value": null,
        "formula": "=SUM(G5:G10)"
      },
      "H11": {
        "value": null,
        "formula": "=SUM(H5:H10)"
      },
      "I11": {
        "value": null,
        "formula": "=SUM(I5:I10)"
      },
      "J11": {
        "value": null,
        "formula": "=SUM(J5:J10)"
      },
      "G8": {
        "value": null,
        "formula": "=E8"
      },
      "H9": {
        "value": null,
        "formula": "=E9"
      },
      "I10": {
        "value": null,
        "formula": "=E10"
      }
    },
    "formats": [
      {
        "ids": [
          "A1"
        ],
        "format": {
          "bold": true,
          "fontSize": 16,
          "fontColor": "#1E3A8A"
        }
      },
      {
        "ids": [
          "A2"
        ],
        "format": {
          "bold": true
        }
      },
      {
        "ids": [
          "B2",
          "C5",
          "C7",
          "C8",
          "C9",
          "C10",
          "D5",
          "D7",
          "D8",
          "D9",
          "D10"
        ],
        "format": {
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A4",
          "B4",
          "C4",
          "D4",
          "E4",
          "F4",
          "G4",
          "H4",
          "I4",
          "J4"
        ],
        "format": {
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A6",
          "B6"
        ],
        "format": {
          "bgColor": "#F8FAFC"
        }
      },
      {
        "ids": [
          "C6",
          "D6"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E6",
          "F6"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E5",
          "E7",
          "E8",
          "E9",
          "E10",
          "F5",
          "G7",
          "H8",
          "I9",
          "J10"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E11",
          "F11",
          "G11",
          "H11",
          "I11",
          "J11"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right",
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A11"
        ],
        "format": {
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      }
    ],
    "columnWidths": {
      "A": 20,
      "B": 12,
      "C": 13,
      "D": 13,
      "E": 14,
      "F": 12,
      "G": 12,
      "H": 12,
      "I": 12,
      "J": 12
    },
    "frozenRows": 4
  },
  {
    "tool": "create_startup_costs",
    "label": "startup costs",
    "cells": {
      "A1": {
        "value": "Startup Costs"
      },
      "A2": {
        "value": "One-time costs to open — example figures"
      },
      "A3": {
        "value": "Item"
      },
      "B3": {
        "value": "Category"
      },
      "C3": {
        "value": "One-time Cost"
      },
      "D3": {
        "value": "Notes"
      },
      "A4": {
        "value": "Legal & registration"
      },
      "B4": {
        "value": "Legal"
      },
      "C4": {
        "value": 1200
      },
      "D4": {
        "value": "Entity filing + operating agreement"
      },
      "A5": {
        "value": "Branding & website"
      },
      "B5": {
        "value": "Marketing"
      },
      "C5": {
        "value": 2500
      },
      "D5": {
        "value": "Logo, site, domain"
      },
      "A6": {
        "value": "Equipment (2 laptops)"
      },
      "B6": {
        "value": "Equipment"
      },
      "C6": {
        "value": 4200
      },
      "D6": {
        "value": "Computers and peripherals"
      },
      "A7": {
        "value": "Software setup"
      },
      "B7": {
        "value": "Software"
      },
      "C7": {
        "value": 600
      },
      "D7": {
        "value": "First-year subscriptions"
      },
      "A8": {
        "value": "Initial inventory"
      },
      "B8": {
        "value": "Inventory"
      },
      "C8": {
        "value": 3500
      },
      "D8": {
        "value": "Opening stock"
      },
      "A9": {
        "value": "Deposits & permits"
      },
      "B9": {
        "value": "Admin"
      },
      "C9": {
        "value": 1800
      },
      "D9": {
        "value": "Security deposit + licenses"
      },
      "A10": {
        "value": "Total Startup Costs"
      },
      "C10": {
        "value": null,
        "formula": "=SUM(C4:C9)"
      },
      "A12": {
        "value": "Monthly operating expenses (est.)"
      },
      "C12": {
        "value": 4600
      },
      "A13": {
        "value": "Cash needed to start"
      },
      "C13": {
        "value": null,
        "formula": "=C10+(C12*3)"
      }
    },
    "formats": [
      {
        "ids": [
          "A1"
        ],
        "format": {
          "bold": true,
          "fontSize": 16,
          "fontColor": "#1E3A8A"
        }
      },
      {
        "ids": [
          "A2"
        ],
        "format": {
          "fontColor": "#64748B",
          "fontSize": 12
        }
      },
      {
        "ids": [
          "A3",
          "B3",
          "C3",
          "D3"
        ],
        "format": {
          "bold": true,
          "bgColor": "#1E3A8A",
          "fontColor": "#FFFFFF",
          "borders": {
            "bottom": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A5",
          "B5",
          "D5"
        ],
        "format": {
          "bgColor": "#F8FAFC"
        }
      },
      {
        "ids": [
          "A7",
          "B7",
          "D7"
        ],
        "format": {
          "bgColor": "#F8FAFC"
        }
      },
      {
        "ids": [
          "A9",
          "B9",
          "D9"
        ],
        "format": {
          "bgColor": "#F8FAFC"
        }
      },
      {
        "ids": [
          "C12"
        ],
        "format": {
          "fontColor": "#1D4ED8",
          "bgColor": "#EFF6FF"
        }
      },
      {
        "ids": [
          "C4",
          "C5",
          "C6",
          "C7",
          "C8",
          "C9",
          "C10",
          "C12",
          "C13"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A10",
          "C10"
        ],
        "format": {
          "bold": true,
          "bgColor": "#E2E8F0",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "A13",
          "C13"
        ],
        "format": {
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      }
    ],
    "columnWidths": {
      "A": 32,
      "B": 16,
      "C": 17,
      "D": 34
    },
    "frozenRows": 3
  }
];
