// GENERATED from the legacy template switch (see registry.test.ts for the
// equivalence proof). Category: Personal Finance. Edit as data — no logic here.
import type { TemplateSpec } from './types';

export const personalFinanceTemplates: TemplateSpec[] = [
  {
    "tool": "create_wedding_budget",
    "label": "wedding budget",
    "cells": {
      "A1": {
        "value": "Wedding Budget"
      },
      "A2": {
        "value": "Total Budget: __________"
      },
      "A4": {
        "value": "Category"
      },
      "B4": {
        "value": "Vendor"
      },
      "C4": {
        "value": "Estimated"
      },
      "D4": {
        "value": "Actual"
      },
      "E4": {
        "value": "Difference"
      },
      "F4": {
        "value": "Deposit Paid"
      },
      "G4": {
        "value": "Balance Due"
      },
      "A5": {
        "value": "Venue"
      },
      "C5": {
        "value": 5000
      },
      "D5": {
        "value": 0
      },
      "E5": {
        "value": null,
        "formula": "=C5-D5"
      },
      "F5": {
        "value": 0
      },
      "G5": {
        "value": null,
        "formula": "=D5-F5"
      },
      "A6": {
        "value": "Catering"
      },
      "C6": {
        "value": 4000
      },
      "D6": {
        "value": 0
      },
      "E6": {
        "value": null,
        "formula": "=C6-D6"
      },
      "F6": {
        "value": 0
      },
      "G6": {
        "value": null,
        "formula": "=D6-F6"
      },
      "A7": {
        "value": "Photography"
      },
      "C7": {
        "value": 2500
      },
      "D7": {
        "value": 0
      },
      "E7": {
        "value": null,
        "formula": "=C7-D7"
      },
      "F7": {
        "value": 0
      },
      "G7": {
        "value": null,
        "formula": "=D7-F7"
      },
      "A8": {
        "value": "Flowers"
      },
      "C8": {
        "value": 1500
      },
      "D8": {
        "value": 0
      },
      "E8": {
        "value": null,
        "formula": "=C8-D8"
      },
      "F8": {
        "value": 0
      },
      "G8": {
        "value": null,
        "formula": "=D8-F8"
      },
      "A9": {
        "value": "Music/DJ"
      },
      "C9": {
        "value": 1200
      },
      "D9": {
        "value": 0
      },
      "E9": {
        "value": null,
        "formula": "=C9-D9"
      },
      "F9": {
        "value": 0
      },
      "G9": {
        "value": null,
        "formula": "=D9-F9"
      },
      "A10": {
        "value": "Attire"
      },
      "C10": {
        "value": 2000
      },
      "D10": {
        "value": 0
      },
      "E10": {
        "value": null,
        "formula": "=C10-D10"
      },
      "F10": {
        "value": 0
      },
      "G10": {
        "value": null,
        "formula": "=D10-F10"
      },
      "A12": {
        "value": "Total"
      },
      "C12": {
        "value": null,
        "formula": "=SUM(C5:C10)"
      },
      "D12": {
        "value": null,
        "formula": "=SUM(D5:D10)"
      },
      "E12": {
        "value": null,
        "formula": "=SUM(E5:E10)"
      },
      "F12": {
        "value": null,
        "formula": "=SUM(F5:F10)"
      },
      "G12": {
        "value": null,
        "formula": "=SUM(G5:G10)"
      }
    },
    "formats": [
      {
        "ids": [
          "A6",
          "A8",
          "A10"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "C6",
          "C8",
          "C10"
        ],
        "format": {
          "bgColor": "#EFF6FF",
          "fontColor": "#1D4ED8",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D6",
          "E6",
          "F6",
          "G6",
          "D8",
          "E8",
          "F8",
          "G8",
          "D10",
          "E10",
          "F10",
          "G10"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C5",
          "C7",
          "C9"
        ],
        "format": {
          "fontColor": "#1D4ED8",
          "bgColor": "#EFF6FF",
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
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A12"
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
          "A4",
          "B4"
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
          "C12",
          "D12",
          "E12",
          "F12",
          "G12"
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
          "C4",
          "D4",
          "E4",
          "F4",
          "G4"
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
          "D5",
          "D7",
          "D9",
          "E5",
          "E7",
          "E9",
          "F5",
          "F7",
          "F9",
          "G5",
          "G7",
          "G9"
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
      "C": 16,
      "D": 16,
      "E": 16,
      "F": 16,
      "G": 16
    },
    "frozenRows": 4
  },
  {
    "tool": "create_student_loan_payoff",
    "label": "student loan payoff",
    "cells": {
      "A1": {
        "value": "Student Loan Payoff Tracker"
      },
      "A3": {
        "value": "Loan Name"
      },
      "B3": {
        "value": "Balance"
      },
      "C3": {
        "value": "Interest Rate"
      },
      "D3": {
        "value": "Min Payment"
      },
      "E3": {
        "value": "Extra Payment"
      },
      "F3": {
        "value": "Total Payment"
      },
      "G3": {
        "value": "Payoff Date"
      },
      "H3": {
        "value": "Total Interest"
      },
      "A4": {
        "value": "Federal Subsidized"
      },
      "B4": {
        "value": 15000
      },
      "C4": {
        "value": 0.045
      },
      "D4": {
        "value": 200
      },
      "E4": {
        "value": 100
      },
      "F4": {
        "value": null,
        "formula": "=D4+E4"
      },
      "G4": {
        "value": "2028-06"
      },
      "H4": {
        "value": 2100
      },
      "A5": {
        "value": "Federal Unsubsidized"
      },
      "B5": {
        "value": 20000
      },
      "C5": {
        "value": 0.065
      },
      "D5": {
        "value": 280
      },
      "E5": {
        "value": 0
      },
      "F5": {
        "value": null,
        "formula": "=D5+E5"
      },
      "G5": {
        "value": "2030-12"
      },
      "H5": {
        "value": 5200
      },
      "A6": {
        "value": "Private Loan"
      },
      "B6": {
        "value": 10000
      },
      "C6": {
        "value": 0.08
      },
      "D6": {
        "value": 150
      },
      "E6": {
        "value": 50
      },
      "F6": {
        "value": null,
        "formula": "=D6+E6"
      },
      "G6": {
        "value": "2027-09"
      },
      "H6": {
        "value": 1800
      },
      "A8": {
        "value": "Totals"
      },
      "B8": {
        "value": null,
        "formula": "=SUM(B4:B6)"
      },
      "D8": {
        "value": null,
        "formula": "=SUM(D4:D6)"
      },
      "E8": {
        "value": null,
        "formula": "=SUM(E4:E6)"
      },
      "F8": {
        "value": null,
        "formula": "=SUM(F4:F6)"
      },
      "H8": {
        "value": null,
        "formula": "=SUM(H4:H6)"
      }
    },
    "formats": [
      {
        "ids": [
          "A5",
          "G5"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B5",
          "D5",
          "E5",
          "F5",
          "H5"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C5"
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
          "G4",
          "G6"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A8"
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
          "A3",
          "G3"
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
          "D4",
          "D6",
          "E4",
          "E6",
          "F4",
          "F6",
          "H4",
          "H6"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B8",
          "D8",
          "E8",
          "F8",
          "H8"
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
          "H3"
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
          "C6"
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
      "C": 14,
      "D": 16,
      "E": 16,
      "F": 16,
      "G": 20,
      "H": 16
    },
    "frozenRows": 3
  },
  {
    "tool": "create_retirement_calculator",
    "label": "retirement calculator",
    "cells": {
      "A1": {
        "value": "Retirement Calculator"
      },
      "A3": {
        "value": "Current Age"
      },
      "B3": {
        "value": 30
      },
      "A4": {
        "value": "Retirement Age"
      },
      "B4": {
        "value": 65
      },
      "A5": {
        "value": "Current Savings"
      },
      "B5": {
        "value": 50000
      },
      "A6": {
        "value": "Monthly Contribution"
      },
      "B6": {
        "value": 500
      },
      "A7": {
        "value": "Annual Return %"
      },
      "B7": {
        "value": 0.07
      },
      "A8": {
        "value": "Inflation %"
      },
      "B8": {
        "value": 0.03
      },
      "A10": {
        "value": "Years to Retirement"
      },
      "B10": {
        "value": null,
        "formula": "=B4-B3"
      },
      "A11": {
        "value": "Total Contributions"
      },
      "B11": {
        "value": null,
        "formula": "=B5+(B10*12*B6)"
      },
      "A12": {
        "value": "Projected Nest Egg"
      },
      "B12": {
        "value": null,
        "formula": "=B5*((1+B7)^B10)+B6*(((1+B7)^B10-1)/B7)*12"
      },
      "A13": {
        "value": "Real Return %"
      },
      "B13": {
        "value": null,
        "formula": "=B7-B8"
      },
      "A14": {
        "value": "Inflation-Adjusted Value"
      },
      "B14": {
        "value": null,
        "formula": "=B12/((1+B8)^B10)"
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
          "B3",
          "B4"
        ],
        "format": {
          "fontColor": "#1D4ED8",
          "bgColor": "#EFF6FF",
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A3",
          "A4",
          "A5",
          "A6",
          "A7",
          "A8"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B5",
          "B6"
        ],
        "format": {
          "fontColor": "#1D4ED8",
          "bgColor": "#EFF6FF",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B7",
          "B8"
        ],
        "format": {
          "fontColor": "#1D4ED8",
          "bgColor": "#EFF6FF",
          "numberFormat": "percent",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A10",
          "A11",
          "A12",
          "A13",
          "A14"
        ],
        "format": {
          "bold": true,
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B10"
        ],
        "format": {
          "bold": true,
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B11",
          "B12"
        ],
        "format": {
          "bold": true,
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B13"
        ],
        "format": {
          "bold": true,
          "numberFormat": "percent",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B14"
        ],
        "format": {
          "bold": true,
          "bgColor": "#DBEAFE",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      }
    ],
    "columnWidths": {
      "A": 30,
      "B": 18
    },
    "frozenRows": 1
  },
  {
    "tool": "create_emergency_fund",
    "label": "emergency fund",
    "cells": {
      "A1": {
        "value": "Emergency Fund Tracker"
      },
      "A2": {
        "value": "Goal: 3-6 months of expenses"
      },
      "A4": {
        "value": "Monthly Expenses"
      },
      "B4": {
        "value": 3000
      },
      "A5": {
        "value": "Target (3 months)"
      },
      "B5": {
        "value": null,
        "formula": "=B4*3"
      },
      "A6": {
        "value": "Target (6 months)"
      },
      "B6": {
        "value": null,
        "formula": "=B4*6"
      },
      "A8": {
        "value": "Month"
      },
      "B8": {
        "value": "Contribution"
      },
      "C8": {
        "value": "Balance"
      },
      "D8": {
        "value": "% of Goal"
      },
      "A9": {
        "value": "Jan"
      },
      "B9": {
        "value": 500
      },
      "C9": {
        "value": 500
      },
      "D9": {
        "value": null,
        "formula": "=C9/$B$6"
      },
      "A10": {
        "value": "Feb"
      },
      "B10": {
        "value": 500
      },
      "C10": {
        "value": null,
        "formula": "=C9+B10"
      },
      "D10": {
        "value": null,
        "formula": "=C10/$B$6"
      },
      "A11": {
        "value": "Mar"
      },
      "B11": {
        "value": 500
      },
      "C11": {
        "value": null,
        "formula": "=C10+B11"
      },
      "D11": {
        "value": null,
        "formula": "=C11/$B$6"
      },
      "A12": {
        "value": "Apr"
      },
      "B12": {
        "value": 500
      },
      "C12": {
        "value": null,
        "formula": "=C11+B12"
      },
      "D12": {
        "value": null,
        "formula": "=C12/$B$6"
      },
      "A13": {
        "value": "May"
      },
      "B13": {
        "value": 500
      },
      "C13": {
        "value": null,
        "formula": "=C12+B13"
      },
      "D13": {
        "value": null,
        "formula": "=C13/$B$6"
      },
      "A14": {
        "value": "Jun"
      },
      "B14": {
        "value": 500
      },
      "C14": {
        "value": null,
        "formula": "=C13+B14"
      },
      "D14": {
        "value": null,
        "formula": "=C14/$B$6"
      }
    },
    "formats": [
      {
        "ids": [
          "A10",
          "A12",
          "A14"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B10",
          "C10",
          "B12",
          "C12",
          "B14",
          "C14"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D10",
          "D12",
          "D14"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "percent",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A9",
          "A11",
          "A13"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A8"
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
          "B9",
          "B11",
          "B13",
          "C9",
          "C11",
          "C13"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B8",
          "C8",
          "D8"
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
          "D9",
          "D11",
          "D13"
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
          "A4",
          "A5",
          "A6"
        ],
        "format": {
          "bold": true,
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B4"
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
          "B5",
          "B6"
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
      "D": 14
    },
    "frozenRows": 8
  },
  {
    "tool": "create_debt_snowball",
    "label": "debt snowball",
    "cells": {
      "A1": {
        "value": "Debt Snowball Tracker"
      },
      "A2": {
        "value": "List debts smallest to largest balance"
      },
      "A4": {
        "value": "Debt Name"
      },
      "B4": {
        "value": "Balance"
      },
      "C4": {
        "value": "Interest Rate"
      },
      "D4": {
        "value": "Min Payment"
      },
      "E4": {
        "value": "Extra Payment"
      },
      "F4": {
        "value": "Payoff Order"
      },
      "A5": {
        "value": "Credit Card A"
      },
      "B5": {
        "value": 1200
      },
      "C5": {
        "value": 0.1999
      },
      "D5": {
        "value": 50
      },
      "E5": {
        "value": 100
      },
      "F5": {
        "value": 1
      },
      "A6": {
        "value": "Credit Card B"
      },
      "B6": {
        "value": 3500
      },
      "C6": {
        "value": 0.1799
      },
      "D6": {
        "value": 70
      },
      "E6": {
        "value": 0
      },
      "F6": {
        "value": 2
      },
      "A7": {
        "value": "Car Loan"
      },
      "B7": {
        "value": 8000
      },
      "C7": {
        "value": 0.055
      },
      "D7": {
        "value": 200
      },
      "E7": {
        "value": 0
      },
      "F7": {
        "value": 3
      },
      "A8": {
        "value": "Student Loan"
      },
      "B8": {
        "value": 15000
      },
      "C8": {
        "value": 0.045
      },
      "D8": {
        "value": 250
      },
      "E8": {
        "value": 0
      },
      "F8": {
        "value": 4
      },
      "A10": {
        "value": "Totals"
      },
      "B10": {
        "value": null,
        "formula": "=SUM(B5:B8)"
      },
      "D10": {
        "value": null,
        "formula": "=SUM(D5:D8)"
      },
      "E10": {
        "value": null,
        "formula": "=SUM(E5:E8)"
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
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B6",
          "D6",
          "E6",
          "F6",
          "B8",
          "D8",
          "E8",
          "F8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C6",
          "C8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "percent",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A5",
          "A7"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A10"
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
          "D5",
          "D7",
          "E5",
          "E7",
          "F5",
          "F7"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B10",
          "D10",
          "E10"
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
          "B4",
          "C4",
          "D4",
          "E4",
          "F4"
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
          "C5",
          "C7"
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
      "B": 16,
      "C": 14,
      "D": 16,
      "E": 16,
      "F": 16
    },
    "frozenRows": 4
  },
  {
    "tool": "create_savings_goal",
    "label": "savings goal",
    "cells": {
      "A1": {
        "value": "Savings Goal Tracker"
      },
      "A3": {
        "value": "Goal Name"
      },
      "B3": {
        "value": "Vacation Fund"
      },
      "A4": {
        "value": "Target Amount"
      },
      "B4": {
        "value": 5000
      },
      "A5": {
        "value": "Start Date"
      },
      "B5": {
        "value": 46023
      },
      "A6": {
        "value": "Target Date"
      },
      "B6": {
        "value": 45657
      },
      "A8": {
        "value": "Month"
      },
      "B8": {
        "value": "Deposit"
      },
      "C8": {
        "value": "Running Total"
      },
      "D8": {
        "value": "% Complete"
      },
      "E8": {
        "value": "Remaining"
      },
      "A9": {
        "value": "Jan"
      },
      "B9": {
        "value": 400
      },
      "C9": {
        "value": 400
      },
      "D9": {
        "value": null,
        "formula": "=C9/$B$4"
      },
      "E9": {
        "value": null,
        "formula": "=$B$4-C9"
      },
      "A10": {
        "value": "Feb"
      },
      "B10": {
        "value": 400
      },
      "C10": {
        "value": null,
        "formula": "=C9+B10"
      },
      "D10": {
        "value": null,
        "formula": "=C10/$B$4"
      },
      "E10": {
        "value": null,
        "formula": "=$B$4-C10"
      },
      "A11": {
        "value": "Mar"
      },
      "B11": {
        "value": 400
      },
      "C11": {
        "value": null,
        "formula": "=C10+B11"
      },
      "D11": {
        "value": null,
        "formula": "=C11/$B$4"
      },
      "E11": {
        "value": null,
        "formula": "=$B$4-C11"
      },
      "A12": {
        "value": "Apr"
      },
      "B12": {
        "value": 400
      },
      "C12": {
        "value": null,
        "formula": "=C11+B12"
      },
      "D12": {
        "value": null,
        "formula": "=C12/$B$4"
      },
      "E12": {
        "value": null,
        "formula": "=$B$4-C12"
      },
      "A13": {
        "value": "May"
      },
      "B13": {
        "value": 400
      },
      "C13": {
        "value": null,
        "formula": "=C12+B13"
      },
      "D13": {
        "value": null,
        "formula": "=C13/$B$4"
      },
      "E13": {
        "value": null,
        "formula": "=$B$4-C13"
      },
      "A14": {
        "value": "Jun"
      },
      "B14": {
        "value": 400
      },
      "C14": {
        "value": null,
        "formula": "=C13+B14"
      },
      "D14": {
        "value": null,
        "formula": "=C14/$B$4"
      },
      "E14": {
        "value": null,
        "formula": "=$B$4-C14"
      }
    },
    "formats": [
      {
        "ids": [
          "A10",
          "A12",
          "A14"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B10",
          "C10",
          "E10",
          "B12",
          "C12",
          "E12",
          "B14",
          "C14",
          "E14"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D10",
          "D12",
          "D14"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "percent",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A9",
          "A11",
          "A13"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A8"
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
          "B9",
          "B11",
          "B13",
          "C9",
          "C11",
          "C13",
          "E9",
          "E11",
          "E13"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B8",
          "C8",
          "D8",
          "E8"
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
          "D9",
          "D11",
          "D13"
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
      },
      {
        "ids": [
          "A3",
          "A4",
          "A5",
          "A6"
        ],
        "format": {
          "bold": true,
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B4"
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
          "B5",
          "B6"
        ],
        "format": {
          "textAlign": "right",
          "numberFormat": "date",
          "fontColor": "#1D4ED8",
          "bgColor": "#EFF6FF"
        }
      }
    ],
    "columnWidths": {
      "A": 30,
      "B": 16,
      "C": 16,
      "D": 14,
      "E": 16
    },
    "frozenRows": 8
  },
  {
    "tool": "create_net_worth_tracker",
    "label": "net worth tracker",
    "cells": {
      "A1": {
        "value": "Net Worth Tracker"
      },
      "A3": {
        "value": "ASSETS"
      },
      "C3": {
        "value": "Amount"
      },
      "A4": {
        "value": "Checking Account"
      },
      "C4": {
        "value": 5000
      },
      "A5": {
        "value": "Savings Account"
      },
      "C5": {
        "value": 15000
      },
      "A6": {
        "value": "Investments"
      },
      "C6": {
        "value": 45000
      },
      "A7": {
        "value": "Retirement (401k/IRA)"
      },
      "C7": {
        "value": 80000
      },
      "A8": {
        "value": "Home Value"
      },
      "C8": {
        "value": 250000
      },
      "A9": {
        "value": "Car Value"
      },
      "C9": {
        "value": 12000
      },
      "A10": {
        "value": "Other Assets"
      },
      "C10": {
        "value": 5000
      },
      "A11": {
        "value": "TOTAL ASSETS"
      },
      "C11": {
        "value": null,
        "formula": "=SUM(C4:C10)"
      },
      "A13": {
        "value": "LIABILITIES"
      },
      "A14": {
        "value": "Mortgage"
      },
      "C14": {
        "value": 180000
      },
      "A15": {
        "value": "Car Loan"
      },
      "C15": {
        "value": 8000
      },
      "A16": {
        "value": "Student Loans"
      },
      "C16": {
        "value": 25000
      },
      "A17": {
        "value": "Credit Cards"
      },
      "C17": {
        "value": 3000
      },
      "A18": {
        "value": "Other Debts"
      },
      "C18": {
        "value": 0
      },
      "A19": {
        "value": "TOTAL LIABILITIES"
      },
      "C19": {
        "value": null,
        "formula": "=SUM(C14:C18)"
      },
      "A21": {
        "value": "NET WORTH"
      },
      "C21": {
        "value": null,
        "formula": "=C11-C19"
      }
    },
    "formats": [
      {
        "ids": [
          "A5",
          "A7",
          "A9",
          "A14",
          "A16",
          "A18"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "C5",
          "C7",
          "C9",
          "C14",
          "C16",
          "C18"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A13"
        ],
        "format": {
          "bold": true,
          "bgColor": "#EFF6FF",
          "fontColor": "#1E3A8A"
        }
      },
      {
        "ids": [
          "A4",
          "A6",
          "A8",
          "A10",
          "A15",
          "A17"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A11",
          "A19"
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
          "A21"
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
          "C4",
          "C6",
          "C8",
          "C10",
          "C15",
          "C17"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C11",
          "C19"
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
          "C21"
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
          "C3"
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
      "C": 16
    },
    "frozenRows": 3
  },
  {
    "tool": "create_holiday_budget",
    "label": "holiday budget",
    "cells": {
      "A1": {
        "value": "Holiday Gift Budget"
      },
      "A2": {
        "value": "Total Budget: __________"
      },
      "A4": {
        "value": "Recipient"
      },
      "B4": {
        "value": "Relationship"
      },
      "C4": {
        "value": "Budget"
      },
      "D4": {
        "value": "Spent"
      },
      "E4": {
        "value": "Remaining"
      },
      "F4": {
        "value": "Gift Idea"
      },
      "A5": {
        "value": "Mom"
      },
      "B5": {
        "value": "Parent"
      },
      "C5": {
        "value": 100
      },
      "D5": {
        "value": 75
      },
      "E5": {
        "value": null,
        "formula": "=C5-D5"
      },
      "F5": {
        "value": "Sweater"
      },
      "A6": {
        "value": "Dad"
      },
      "B6": {
        "value": "Parent"
      },
      "C6": {
        "value": 100
      },
      "D6": {
        "value": 0
      },
      "E6": {
        "value": null,
        "formula": "=C6-D6"
      },
      "F6": {
        "value": "Book set"
      },
      "A7": {
        "value": "Sister"
      },
      "B7": {
        "value": "Sibling"
      },
      "C7": {
        "value": 50
      },
      "D7": {
        "value": 30
      },
      "E7": {
        "value": null,
        "formula": "=C7-D7"
      },
      "F7": {
        "value": "Candle set"
      },
      "A8": {
        "value": "Best Friend"
      },
      "B8": {
        "value": "Friend"
      },
      "C8": {
        "value": 40
      },
      "D8": {
        "value": 0
      },
      "E8": {
        "value": null,
        "formula": "=C8-D8"
      },
      "A9": {
        "value": "Coworker"
      },
      "B9": {
        "value": "Work"
      },
      "C9": {
        "value": 25
      },
      "D9": {
        "value": 0
      },
      "E9": {
        "value": null,
        "formula": "=C9-D9"
      },
      "A11": {
        "value": "Total"
      },
      "C11": {
        "value": null,
        "formula": "=SUM(C5:C9)"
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
          "B6",
          "F6",
          "A8",
          "B8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "C6",
          "D6",
          "E6",
          "C8",
          "D8",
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
          "A9",
          "B5",
          "B7",
          "B9",
          "F5",
          "F7"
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
          "A4",
          "B4",
          "F4"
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
          "C5",
          "C7",
          "C9",
          "D5",
          "D7",
          "D9",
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
          "C11",
          "D11",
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
          "C4",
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
      "C": 16,
      "D": 16,
      "E": 16,
      "F": 20
    },
    "frozenRows": 4
  },
  {
    "tool": "create_travel_budget",
    "label": "travel budget",
    "cells": {
      "A1": {
        "value": "Travel Budget Planner"
      },
      "A2": {
        "value": "Trip: __________"
      },
      "A3": {
        "value": "Dates: __________"
      },
      "A5": {
        "value": "Category"
      },
      "B5": {
        "value": "Estimated"
      },
      "C5": {
        "value": "Actual"
      },
      "D5": {
        "value": "Difference"
      },
      "E5": {
        "value": "Notes"
      },
      "A6": {
        "value": "Flights"
      },
      "B6": {
        "value": 800
      },
      "C6": {
        "value": 0
      },
      "D6": {
        "value": null,
        "formula": "=B6-C6"
      },
      "A7": {
        "value": "Hotel"
      },
      "B7": {
        "value": 1200
      },
      "C7": {
        "value": 0
      },
      "D7": {
        "value": null,
        "formula": "=B7-C7"
      },
      "A8": {
        "value": "Car Rental"
      },
      "B8": {
        "value": 300
      },
      "C8": {
        "value": 0
      },
      "D8": {
        "value": null,
        "formula": "=B8-C8"
      },
      "A9": {
        "value": "Food"
      },
      "B9": {
        "value": 500
      },
      "C9": {
        "value": 0
      },
      "D9": {
        "value": null,
        "formula": "=B9-C9"
      },
      "A10": {
        "value": "Activities"
      },
      "B10": {
        "value": 400
      },
      "C10": {
        "value": 0
      },
      "D10": {
        "value": null,
        "formula": "=B10-C10"
      },
      "A11": {
        "value": "Shopping"
      },
      "B11": {
        "value": 200
      },
      "C11": {
        "value": 0
      },
      "D11": {
        "value": null,
        "formula": "=B11-C11"
      },
      "A12": {
        "value": "Miscellaneous"
      },
      "B12": {
        "value": 150
      },
      "C12": {
        "value": 0
      },
      "D12": {
        "value": null,
        "formula": "=B12-C12"
      },
      "A14": {
        "value": "Total"
      },
      "B14": {
        "value": null,
        "formula": "=SUM(B6:B12)"
      },
      "C14": {
        "value": null,
        "formula": "=SUM(C6:C12)"
      },
      "D14": {
        "value": null,
        "formula": "=SUM(D6:D12)"
      }
    },
    "formats": [
      {
        "ids": [
          "A7",
          "A9",
          "A11"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B7",
          "B9",
          "B11"
        ],
        "format": {
          "bgColor": "#EFF6FF",
          "fontColor": "#1D4ED8",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C7",
          "D7",
          "C9",
          "D9",
          "C11",
          "D11"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B6",
          "B8",
          "B10",
          "B12"
        ],
        "format": {
          "fontColor": "#1D4ED8",
          "bgColor": "#EFF6FF",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A6",
          "A8",
          "A10",
          "A12"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A14"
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
          "A5",
          "E5"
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
          "B14",
          "C14",
          "D14"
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
          "B5",
          "C5",
          "D5"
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
          "C6",
          "C8",
          "C10",
          "C12",
          "D6",
          "D8",
          "D10",
          "D12"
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
          "A2",
          "A3"
        ],
        "format": {
          "fontColor": "#64748B",
          "fontSize": 12
        }
      }
    ],
    "columnWidths": {
      "A": 30,
      "B": 16,
      "C": 16,
      "D": 16,
      "E": 20
    },
    "frozenRows": 5
  },
  {
    "tool": "create_baby_budget",
    "label": "baby budget",
    "cells": {
      "A1": {
        "value": "Baby Expense Tracker"
      },
      "A3": {
        "value": "Category"
      },
      "B3": {
        "value": "Budgeted"
      },
      "C3": {
        "value": "Spent"
      },
      "D3": {
        "value": "Remaining"
      },
      "A4": {
        "value": "Nursery/Furniture"
      },
      "B4": {
        "value": 2000
      },
      "C4": {
        "value": 0
      },
      "D4": {
        "value": null,
        "formula": "=B4-C4"
      },
      "A5": {
        "value": "Car Seat/Stroller"
      },
      "B5": {
        "value": 800
      },
      "C5": {
        "value": 0
      },
      "D5": {
        "value": null,
        "formula": "=B5-C5"
      },
      "A6": {
        "value": "Clothing"
      },
      "B6": {
        "value": 500
      },
      "C6": {
        "value": 0
      },
      "D6": {
        "value": null,
        "formula": "=B6-C6"
      },
      "A7": {
        "value": "Diapers & Wipes"
      },
      "B7": {
        "value": 1200
      },
      "C7": {
        "value": 0
      },
      "D7": {
        "value": null,
        "formula": "=B7-C7"
      },
      "A8": {
        "value": "Formula/Feeding"
      },
      "B8": {
        "value": 600
      },
      "C8": {
        "value": 0
      },
      "D8": {
        "value": null,
        "formula": "=B8-C8"
      },
      "A9": {
        "value": "Healthcare"
      },
      "B9": {
        "value": 500
      },
      "C9": {
        "value": 0
      },
      "D9": {
        "value": null,
        "formula": "=B9-C9"
      },
      "A10": {
        "value": "Toys & Books"
      },
      "B10": {
        "value": 300
      },
      "C10": {
        "value": 0
      },
      "D10": {
        "value": null,
        "formula": "=B10-C10"
      },
      "A12": {
        "value": "Total"
      },
      "B12": {
        "value": null,
        "formula": "=SUM(B4:B10)"
      },
      "C12": {
        "value": null,
        "formula": "=SUM(C4:C10)"
      },
      "D12": {
        "value": null,
        "formula": "=SUM(D4:D10)"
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
          "B7",
          "B9"
        ],
        "format": {
          "bgColor": "#EFF6FF",
          "fontColor": "#1D4ED8",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C5",
          "D5",
          "C7",
          "D7",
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
          "B4",
          "B6",
          "B8",
          "B10"
        ],
        "format": {
          "fontColor": "#1D4ED8",
          "bgColor": "#EFF6FF",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A4",
          "A6",
          "A8",
          "A10"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A12"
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
          "B12",
          "C12",
          "D12"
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
          "D3"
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
          "C6",
          "C8",
          "C10",
          "D4",
          "D6",
          "D8",
          "D10"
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
      }
    ],
    "columnWidths": {
      "A": 30,
      "B": 16,
      "C": 16,
      "D": 16
    },
    "frozenRows": 3
  },
  {
    "tool": "create_college_savings",
    "label": "college savings",
    "cells": {
      "A1": {
        "value": "College Savings Tracker"
      },
      "A3": {
        "value": "Child's Name"
      },
      "B3": {
        "value": ""
      },
      "A4": {
        "value": "Current Age"
      },
      "B4": {
        "value": 2
      },
      "A5": {
        "value": "Target College Age"
      },
      "B5": {
        "value": 18
      },
      "A6": {
        "value": "Annual Cost (Today $)"
      },
      "B6": {
        "value": 25000
      },
      "A7": {
        "value": "Inflation Rate"
      },
      "B7": {
        "value": 0.05
      },
      "A8": {
        "value": "Expected Return"
      },
      "B8": {
        "value": 0.07
      },
      "A9": {
        "value": "Current Balance"
      },
      "B9": {
        "value": 5000
      },
      "A10": {
        "value": "Monthly Contribution"
      },
      "B10": {
        "value": 300
      },
      "A12": {
        "value": "Years to College"
      },
      "B12": {
        "value": null,
        "formula": "=B5-B4"
      },
      "A13": {
        "value": "Future Annual Cost"
      },
      "B13": {
        "value": null,
        "formula": "=B6*((1+B7)^B12)"
      },
      "A14": {
        "value": "Total 4-Year Cost"
      },
      "B14": {
        "value": null,
        "formula": "=B13*4"
      },
      "A15": {
        "value": "Projected Savings"
      },
      "B15": {
        "value": null,
        "formula": "=B9*((1+B8)^B12)+B10*(((1+B8)^B12-1)/B8)*12"
      },
      "A16": {
        "value": "Shortfall / Surplus"
      },
      "B16": {
        "value": null,
        "formula": "=B15-B14"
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
          "A3",
          "A4",
          "A5",
          "A6",
          "A7",
          "A8",
          "A9",
          "A10"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B4",
          "B5"
        ],
        "format": {
          "fontColor": "#1D4ED8",
          "bgColor": "#EFF6FF",
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B6",
          "B9",
          "B10"
        ],
        "format": {
          "fontColor": "#1D4ED8",
          "bgColor": "#EFF6FF",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B7",
          "B8"
        ],
        "format": {
          "fontColor": "#1D4ED8",
          "bgColor": "#EFF6FF",
          "numberFormat": "percent",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A12",
          "A13",
          "A14",
          "A15",
          "A16"
        ],
        "format": {
          "bold": true,
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B12"
        ],
        "format": {
          "bold": true,
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B13",
          "B14",
          "B15"
        ],
        "format": {
          "bold": true,
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B16"
        ],
        "format": {
          "bold": true,
          "bgColor": "#DBEAFE",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      }
    ],
    "columnWidths": {
      "A": 30,
      "B": 18
    },
    "frozenRows": 1
  },
  {
    "tool": "create_subscription_tracker",
    "label": "subscription tracker",
    "cells": {
      "A1": {
        "value": "Subscription Tracker"
      },
      "A3": {
        "value": "Service"
      },
      "B3": {
        "value": "Category"
      },
      "C3": {
        "value": "Monthly Cost"
      },
      "D3": {
        "value": "Annual Cost"
      },
      "E3": {
        "value": "Billing Date"
      },
      "F3": {
        "value": "Status"
      },
      "A4": {
        "value": "Netflix"
      },
      "B4": {
        "value": "Streaming"
      },
      "C4": {
        "value": 15.49
      },
      "D4": {
        "value": null,
        "formula": "=C4*12"
      },
      "E4": {
        "value": "15th"
      },
      "F4": {
        "value": "Active"
      },
      "A5": {
        "value": "Spotify"
      },
      "B5": {
        "value": "Music"
      },
      "C5": {
        "value": 10.99
      },
      "D5": {
        "value": null,
        "formula": "=C5*12"
      },
      "E5": {
        "value": "3rd"
      },
      "F5": {
        "value": "Active"
      },
      "A6": {
        "value": "Adobe Creative Cloud"
      },
      "B6": {
        "value": "Software"
      },
      "C6": {
        "value": 54.99
      },
      "D6": {
        "value": null,
        "formula": "=C6*12"
      },
      "E6": {
        "value": "22nd"
      },
      "F6": {
        "value": "Active"
      },
      "A7": {
        "value": "Gym Membership"
      },
      "B7": {
        "value": "Fitness"
      },
      "C7": {
        "value": 39.99
      },
      "D7": {
        "value": null,
        "formula": "=C7*12"
      },
      "E7": {
        "value": "1st"
      },
      "F7": {
        "value": "Active"
      },
      "A8": {
        "value": "iCloud Storage"
      },
      "B8": {
        "value": "Cloud"
      },
      "C8": {
        "value": 2.99
      },
      "D8": {
        "value": null,
        "formula": "=C8*12"
      },
      "E8": {
        "value": "10th"
      },
      "F8": {
        "value": "Active"
      },
      "A10": {
        "value": "MONTHLY TOTAL"
      },
      "C10": {
        "value": null,
        "formula": "=SUM(C4:C8)"
      },
      "D10": {
        "value": null,
        "formula": "=SUM(D4:D8)"
      }
    },
    "formats": [
      {
        "ids": [
          "A6",
          "B6",
          "E6",
          "F6",
          "A8",
          "B8",
          "E8",
          "F8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "C6",
          "D6",
          "C8",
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
          "B5",
          "B7",
          "E5",
          "E7",
          "F5",
          "F7"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A4",
          "B4",
          "E4",
          "F4"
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
          "A10"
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
          "A3",
          "B3",
          "E3",
          "F3"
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
          "C5",
          "C7",
          "D5",
          "D7"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C4",
          "D4"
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
          "C10",
          "D10"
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
          "C3",
          "D3"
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
      "B": 20,
      "C": 16,
      "D": 16,
      "E": 20,
      "F": 20
    },
    "frozenRows": 3
  },
  {
    "tool": "create_net_worth_calculator",
    "label": "net worth calculator",
    "cells": {
      "A1": {
        "value": "Net Worth Calculator"
      },
      "A3": {
        "value": "ASSETS"
      },
      "B3": {
        "value": "Value"
      },
      "A4": {
        "value": "Cash & Checking"
      },
      "B4": {
        "value": 8500
      },
      "A5": {
        "value": "Savings Accounts"
      },
      "B5": {
        "value": 22000
      },
      "A6": {
        "value": "Brokerage Investments"
      },
      "B6": {
        "value": 67000
      },
      "A7": {
        "value": "401(k) / IRA"
      },
      "B7": {
        "value": 125000
      },
      "A8": {
        "value": "Primary Residence"
      },
      "B8": {
        "value": 380000
      },
      "A9": {
        "value": "Vehicle"
      },
      "B9": {
        "value": 18000
      },
      "A10": {
        "value": "Total Assets"
      },
      "B10": {
        "value": null,
        "formula": "=SUM(B4:B9)"
      },
      "A12": {
        "value": "LIABILITIES"
      },
      "B12": {
        "value": "Balance"
      },
      "A13": {
        "value": "Mortgage"
      },
      "B13": {
        "value": 265000
      },
      "A14": {
        "value": "Auto Loan"
      },
      "B14": {
        "value": 12000
      },
      "A15": {
        "value": "Student Loans"
      },
      "B15": {
        "value": 34000
      },
      "A16": {
        "value": "Credit Card Debt"
      },
      "B16": {
        "value": 4200
      },
      "A17": {
        "value": "Total Liabilities"
      },
      "B17": {
        "value": null,
        "formula": "=SUM(B13:B16)"
      },
      "A19": {
        "value": "NET WORTH"
      },
      "B19": {
        "value": null,
        "formula": "=B10-B17"
      }
    },
    "formats": [
      {
        "ids": [
          "A5",
          "A7",
          "A9",
          "A13",
          "A15"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B5",
          "B7",
          "B9",
          "B13",
          "B15"
        ],
        "format": {
          "bgColor": "#EFF6FF",
          "fontColor": "#1D4ED8",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B4",
          "B6",
          "B8",
          "B14",
          "B16"
        ],
        "format": {
          "fontColor": "#1D4ED8",
          "bgColor": "#EFF6FF",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A4",
          "A6",
          "A8",
          "A14",
          "A16"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A12",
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
          "A10",
          "A17"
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
          "A19"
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
          "B12",
          "B3"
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
          "B10",
          "B17"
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
          "B19"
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
      }
    ],
    "columnWidths": {
      "A": 30,
      "B": 16
    },
    "frozenRows": 3
  },
  {
    "tool": "create_emergency_fund_planner",
    "label": "emergency fund planner",
    "cells": {
      "A1": {
        "value": "Emergency Fund Planner"
      },
      "A3": {
        "value": "Monthly Expenses"
      },
      "B3": {
        "value": 4200
      },
      "A4": {
        "value": "Target Months"
      },
      "B4": {
        "value": 6
      },
      "A5": {
        "value": "Fund Goal"
      },
      "B5": {
        "value": null,
        "formula": "=B3*B4"
      },
      "A6": {
        "value": "Current Savings"
      },
      "B6": {
        "value": 5600
      },
      "A7": {
        "value": "Monthly Contribution"
      },
      "B7": {
        "value": 600
      },
      "A8": {
        "value": "Months to Goal"
      },
      "B8": {
        "value": null,
        "formula": "=(B5-B6)/B7"
      },
      "A10": {
        "value": "Month"
      },
      "B10": {
        "value": "Contribution"
      },
      "C10": {
        "value": "Balance"
      },
      "D10": {
        "value": "% of Goal"
      },
      "A11": {
        "value": "Month 1"
      },
      "B11": {
        "value": 600
      },
      "C11": {
        "value": null,
        "formula": "=B6+B11"
      },
      "D11": {
        "value": null,
        "formula": "=C11/$B$5"
      },
      "A12": {
        "value": "Month 2"
      },
      "B12": {
        "value": 600
      },
      "C12": {
        "value": null,
        "formula": "=C11+B12"
      },
      "D12": {
        "value": null,
        "formula": "=C12/$B$5"
      },
      "A13": {
        "value": "Month 3"
      },
      "B13": {
        "value": 600
      },
      "C13": {
        "value": null,
        "formula": "=C12+B13"
      },
      "D13": {
        "value": null,
        "formula": "=C13/$B$5"
      },
      "A14": {
        "value": "Month 4"
      },
      "B14": {
        "value": 600
      },
      "C14": {
        "value": null,
        "formula": "=C13+B14"
      },
      "D14": {
        "value": null,
        "formula": "=C14/$B$5"
      }
    },
    "formats": [
      {
        "ids": [
          "A12",
          "A14"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B12",
          "C12",
          "B14",
          "C14"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D12",
          "D14"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "percent",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A11",
          "A13"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A10"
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
          "B11",
          "B13",
          "C11",
          "C13"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B10",
          "C10",
          "D10"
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
          "D11",
          "D13"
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
      },
      {
        "ids": [
          "A3",
          "A4",
          "A5",
          "A6",
          "A7",
          "A8"
        ],
        "format": {
          "bold": true,
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B3",
          "B6",
          "B7"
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
          "B4"
        ],
        "format": {
          "bgColor": "#EFF6FF",
          "textAlign": "right",
          "numberFormat": "number-int",
          "fontColor": "#1D4ED8"
        }
      },
      {
        "ids": [
          "B5"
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
      "D": 14
    },
    "frozenRows": 10
  },
  {
    "tool": "create_investment_tracker",
    "label": "investment portfolio tracker",
    "cells": {
      "A1": {
        "value": "Investment Portfolio Tracker"
      },
      "A2": {
        "value": "Holdings as of December 2026 — example prices; update with live quotes"
      },
      "A3": {
        "value": "Account"
      },
      "B3": {
        "value": "Holding"
      },
      "C3": {
        "value": "Ticker"
      },
      "D3": {
        "value": "Shares"
      },
      "E3": {
        "value": "Avg Cost"
      },
      "F3": {
        "value": "Current Price"
      },
      "G3": {
        "value": "Market Value"
      },
      "H3": {
        "value": "Cost Basis"
      },
      "I3": {
        "value": "Gain/Loss $"
      },
      "J3": {
        "value": "Gain/Loss %"
      },
      "A4": {
        "value": "Brokerage"
      },
      "B4": {
        "value": "Apple"
      },
      "C4": {
        "value": "AAPL"
      },
      "D4": {
        "value": 25
      },
      "E4": {
        "value": 150
      },
      "F4": {
        "value": 230
      },
      "G4": {
        "value": null,
        "formula": "=D4*F4"
      },
      "H4": {
        "value": null,
        "formula": "=D4*E4"
      },
      "I4": {
        "value": null,
        "formula": "=G4-H4"
      },
      "J4": {
        "value": null,
        "formula": "=IF(H4=0,0,I4/H4)"
      },
      "A5": {
        "value": "Brokerage"
      },
      "B5": {
        "value": "Microsoft"
      },
      "C5": {
        "value": "MSFT"
      },
      "D5": {
        "value": 10
      },
      "E5": {
        "value": 320
      },
      "F5": {
        "value": 430
      },
      "G5": {
        "value": null,
        "formula": "=D5*F5"
      },
      "H5": {
        "value": null,
        "formula": "=D5*E5"
      },
      "I5": {
        "value": null,
        "formula": "=G5-H5"
      },
      "J5": {
        "value": null,
        "formula": "=IF(H5=0,0,I5/H5)"
      },
      "A6": {
        "value": "Roth IRA"
      },
      "B6": {
        "value": "S&P 500 ETF"
      },
      "C6": {
        "value": "VOO"
      },
      "D6": {
        "value": 40
      },
      "E6": {
        "value": 420
      },
      "F6": {
        "value": 560
      },
      "G6": {
        "value": null,
        "formula": "=D6*F6"
      },
      "H6": {
        "value": null,
        "formula": "=D6*E6"
      },
      "I6": {
        "value": null,
        "formula": "=G6-H6"
      },
      "J6": {
        "value": null,
        "formula": "=IF(H6=0,0,I6/H6)"
      },
      "A7": {
        "value": "Crypto"
      },
      "B7": {
        "value": "Bitcoin"
      },
      "C7": {
        "value": "BTC"
      },
      "D7": {
        "value": 0.5
      },
      "E7": {
        "value": 40000
      },
      "F7": {
        "value": 97000
      },
      "G7": {
        "value": null,
        "formula": "=D7*F7"
      },
      "H7": {
        "value": null,
        "formula": "=D7*E7"
      },
      "I7": {
        "value": null,
        "formula": "=G7-H7"
      },
      "J7": {
        "value": null,
        "formula": "=IF(H7=0,0,I7/H7)"
      },
      "A9": {
        "value": "Total Portfolio"
      },
      "G9": {
        "value": null,
        "formula": "=SUM(G4:G7)"
      },
      "H9": {
        "value": null,
        "formula": "=SUM(H4:H7)"
      },
      "I9": {
        "value": null,
        "formula": "=SUM(I4:I7)"
      },
      "J9": {
        "value": null,
        "formula": "=IF(H9=0,0,I9/H9)"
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
          "G3",
          "H3",
          "I3",
          "J3"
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
          "C5"
        ],
        "format": {
          "bgColor": "#F8FAFC"
        }
      },
      {
        "ids": [
          "D5"
        ],
        "format": {
          "bgColor": "#EFF6FF",
          "fontColor": "#1D4ED8",
          "numberFormat": "number",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E5",
          "F5"
        ],
        "format": {
          "bgColor": "#EFF6FF",
          "fontColor": "#1D4ED8",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "G5",
          "H5",
          "I5"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "J5"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "percent",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D4",
          "D6",
          "D7"
        ],
        "format": {
          "fontColor": "#1D4ED8",
          "bgColor": "#EFF6FF",
          "numberFormat": "number",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E4",
          "E6",
          "E7",
          "F4",
          "F6",
          "F7"
        ],
        "format": {
          "fontColor": "#1D4ED8",
          "bgColor": "#EFF6FF",
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "G4",
          "G6",
          "G7",
          "H4",
          "H6",
          "H7",
          "I4",
          "I6",
          "I7"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "G9",
          "H9",
          "I9"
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
          "J4",
          "J6",
          "J7"
        ],
        "format": {
          "numberFormat": "percent",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "J9"
        ],
        "format": {
          "numberFormat": "percent",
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
          "A9"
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
      "A": 18,
      "B": 20,
      "C": 10,
      "D": 12,
      "E": 14,
      "F": 14,
      "G": 16,
      "H": 16,
      "I": 16,
      "J": 14
    },
    "frozenRows": 3
  },
  {
    "tool": "create_bill_pay_calendar",
    "label": "bill pay calendar",
    "cells": {
      "A1": {
        "value": "Bill Pay Calendar"
      },
      "A2": {
        "value": "Sort by due date as bills change — December 2026 examples"
      },
      "A3": {
        "value": "Bill"
      },
      "B3": {
        "value": "Due Date"
      },
      "C3": {
        "value": "Amount"
      },
      "D3": {
        "value": "Frequency"
      },
      "E3": {
        "value": "Autopay"
      },
      "F3": {
        "value": "Status"
      },
      "A4": {
        "value": "Rent"
      },
      "B4": {
        "value": 46357
      },
      "C4": {
        "value": 1500
      },
      "D4": {
        "value": "Monthly"
      },
      "E4": {
        "value": "No"
      },
      "F4": {
        "value": "Upcoming"
      },
      "A5": {
        "value": "Electric"
      },
      "B5": {
        "value": 46361
      },
      "C5": {
        "value": 180
      },
      "D5": {
        "value": "Monthly"
      },
      "E5": {
        "value": "Yes"
      },
      "F5": {
        "value": "Autopay"
      },
      "A6": {
        "value": "Internet"
      },
      "B6": {
        "value": 46364
      },
      "C6": {
        "value": 80
      },
      "D6": {
        "value": "Monthly"
      },
      "E6": {
        "value": "Yes"
      },
      "F6": {
        "value": "Autopay"
      },
      "A7": {
        "value": "Phone"
      },
      "B7": {
        "value": 46368
      },
      "C7": {
        "value": 65
      },
      "D7": {
        "value": "Monthly"
      },
      "E7": {
        "value": "No"
      },
      "F7": {
        "value": "Upcoming"
      },
      "A8": {
        "value": "Car Insurance"
      },
      "B8": {
        "value": 46371
      },
      "C8": {
        "value": 220
      },
      "D8": {
        "value": "Monthly"
      },
      "E8": {
        "value": "Yes"
      },
      "F8": {
        "value": "Autopay"
      },
      "A9": {
        "value": "Credit Card"
      },
      "B9": {
        "value": 46376
      },
      "C9": {
        "value": 350
      },
      "D9": {
        "value": "Monthly"
      },
      "E9": {
        "value": "No"
      },
      "F9": {
        "value": "Upcoming"
      },
      "A10": {
        "value": "Gym"
      },
      "B10": {
        "value": 46384
      },
      "C10": {
        "value": 45
      },
      "D10": {
        "value": "Monthly"
      },
      "E10": {
        "value": "No"
      },
      "F10": {
        "value": "Upcoming"
      },
      "A11": {
        "value": "Total Monthly Bills"
      },
      "C11": {
        "value": null,
        "formula": "=SUM(C4:C10)"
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
          "F3"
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
          "D5",
          "E5",
          "F5"
        ],
        "format": {
          "bgColor": "#F8FAFC"
        }
      },
      {
        "ids": [
          "B5"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "date",
          "textAlign": "right"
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
          "B4",
          "B6",
          "B7",
          "B8",
          "B10",
          "B9"
        ],
        "format": {
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C4",
          "C6",
          "C7",
          "C8",
          "C9",
          "C10"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C11"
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
      "A": 26,
      "B": 12,
      "C": 14,
      "D": 14,
      "E": 10,
      "F": 14
    },
    "frozenRows": 3
  },
  {
    "tool": "create_job_application_tracker",
    "label": "job application tracker",
    "cells": {
      "A1": {
        "value": "Job Application Tracker"
      },
      "A3": {
        "value": "Company"
      },
      "B3": {
        "value": "Position"
      },
      "C3": {
        "value": "Date Applied"
      },
      "D3": {
        "value": "Source"
      },
      "E3": {
        "value": "Salary Range"
      },
      "F3": {
        "value": "Stage"
      },
      "G3": {
        "value": "Next Step"
      },
      "H3": {
        "value": "Notes"
      },
      "A4": {
        "value": "Acme Corp"
      },
      "B4": {
        "value": "Product Analyst"
      },
      "C4": {
        "value": 46344
      },
      "D4": {
        "value": "LinkedIn"
      },
      "E4": {
        "value": "$75k–$90k"
      },
      "F4": {
        "value": "Interview"
      },
      "G4": {
        "value": "Prep case study Fri"
      },
      "H4": {
        "value": "Hiring manager: Dana"
      },
      "A5": {
        "value": "Brightline"
      },
      "B5": {
        "value": "Data Analyst"
      },
      "C5": {
        "value": 46351
      },
      "D5": {
        "value": "Referral"
      },
      "E5": {
        "value": "$85k–$105k"
      },
      "F5": {
        "value": "Applied"
      },
      "G5": {
        "value": "Follow up Tue"
      },
      "H5": {
        "value": "Referral: Marcus"
      },
      "A6": {
        "value": "Northwind"
      },
      "B6": {
        "value": "Operations Analyst"
      },
      "C6": {
        "value": 46358
      },
      "D6": {
        "value": "Indeed"
      },
      "E6": {
        "value": "$70k–$85k"
      },
      "F6": {
        "value": "Phone Screen"
      },
      "G6": {
        "value": "Schedule manager call"
      },
      "H6": {
        "value": "Recruiter emailed Mon"
      },
      "A7": {
        "value": "Harbor Labs"
      },
      "B7": {
        "value": "Support Specialist"
      },
      "C7": {
        "value": 46365
      },
      "D7": {
        "value": "Company site"
      },
      "E7": {
        "value": "$55k–$65k"
      },
      "F7": {
        "value": "Applied"
      },
      "G7": {
        "value": "Wait one week"
      },
      "H7": {
        "value": "—"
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
          "A3",
          "B3",
          "C3",
          "D3",
          "E3",
          "F3",
          "G3",
          "H3"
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
          "D5",
          "E5",
          "F5",
          "G5",
          "H5"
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
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C4",
          "C6",
          "C7"
        ],
        "format": {
          "numberFormat": "date",
          "textAlign": "right"
        }
      }
    ],
    "columnWidths": {
      "A": 20,
      "B": 24,
      "C": 13,
      "D": 14,
      "E": 16,
      "F": 14,
      "G": 22,
      "H": 26
    },
    "frozenRows": 3
  },
  {
    "tool": "create_trip_itinerary",
    "label": "trip itinerary and costs",
    "cells": {
      "A1": {
        "value": "Trip Itinerary & Costs — Lisbon, 5 Days"
      },
      "A3": {
        "value": "Date"
      },
      "B3": {
        "value": "Time"
      },
      "C3": {
        "value": "Activity"
      },
      "D3": {
        "value": "Location"
      },
      "E3": {
        "value": "Est. Cost"
      },
      "F3": {
        "value": "Paid By"
      },
      "G3": {
        "value": "Notes"
      },
      "A4": {
        "value": "Day 1 — Fri, Dec 18"
      },
      "A5": {
        "value": 46374
      },
      "B5": {
        "value": "09:00"
      },
      "C5": {
        "value": "Flight arrival + hotel check-in"
      },
      "D5": {
        "value": "Baixa"
      },
      "E5": {
        "value": 180
      },
      "F5": {
        "value": "Alex"
      },
      "G5": {
        "value": "Airport metro €6.50"
      },
      "A6": {
        "value": 46374
      },
      "B6": {
        "value": "15:00"
      },
      "C6": {
        "value": "Alfama walking tour"
      },
      "D6": {
        "value": "Alfama"
      },
      "E6": {
        "value": 0
      },
      "F6": {
        "value": "—"
      },
      "G6": {
        "value": "Free walking tour"
      },
      "A7": {
        "value": "Day 1 subtotal"
      },
      "E7": {
        "value": null,
        "formula": "=SUM(E5:E6)"
      },
      "A8": {
        "value": "Day 2 — Sat, Dec 19"
      },
      "A9": {
        "value": 46375
      },
      "B9": {
        "value": "10:00"
      },
      "C9": {
        "value": "Belém day trip"
      },
      "D9": {
        "value": "Belém"
      },
      "E9": {
        "value": 45
      },
      "F9": {
        "value": "Alex"
      },
      "G9": {
        "value": "Tram 28 + pastéis"
      },
      "A10": {
        "value": 46375
      },
      "B10": {
        "value": "19:00"
      },
      "C10": {
        "value": "Dinner"
      },
      "D10": {
        "value": "Bairro Alto"
      },
      "E10": {
        "value": 70
      },
      "F10": {
        "value": "Sam"
      },
      "G10": {
        "value": "Book ahead"
      },
      "A11": {
        "value": "Day 2 subtotal"
      },
      "E11": {
        "value": null,
        "formula": "=SUM(E9:E10)"
      },
      "A12": {
        "value": "Day 3 — Sun, Dec 20"
      },
      "A13": {
        "value": 46376
      },
      "B13": {
        "value": "11:00"
      },
      "C13": {
        "value": "Sintra day trip"
      },
      "D13": {
        "value": "Sintra"
      },
      "E13": {
        "value": 65
      },
      "F13": {
        "value": "Alex"
      },
      "G13": {
        "value": "Train + palaces"
      },
      "A14": {
        "value": "Day 3 subtotal"
      },
      "E14": {
        "value": null,
        "formula": "=SUM(E13:E13)"
      },
      "A15": {
        "value": "Day 4 — Mon, Dec 21"
      },
      "A16": {
        "value": 46377
      },
      "B16": {
        "value": "09:30"
      },
      "C16": {
        "value": "Market + souvenirs"
      },
      "D16": {
        "value": "Baixa"
      },
      "E16": {
        "value": 40
      },
      "F16": {
        "value": "Sam"
      },
      "G16": {
        "value": "—"
      },
      "A17": {
        "value": "Day 4 subtotal"
      },
      "E17": {
        "value": null,
        "formula": "=SUM(E16:E16)"
      },
      "A18": {
        "value": "Day 5 — Tue, Dec 22"
      },
      "A19": {
        "value": 46378
      },
      "B19": {
        "value": "07:00"
      },
      "C19": {
        "value": "Departure"
      },
      "D19": {
        "value": "Airport"
      },
      "E19": {
        "value": 25
      },
      "F19": {
        "value": "Alex"
      },
      "G19": {
        "value": "Early metro"
      },
      "A20": {
        "value": "Day 5 subtotal"
      },
      "E20": {
        "value": null,
        "formula": "=SUM(E19:E19)"
      },
      "A21": {
        "value": "Grand Total"
      },
      "E21": {
        "value": null,
        "formula": "=SUM(E7,E11,E14,E17,E20)"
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
          "A4"
        ],
        "format": {
          "bold": true,
          "bgColor": "#EFF6FF",
          "fontColor": "#1E3A8A"
        }
      },
      {
        "ids": [
          "A8"
        ],
        "format": {
          "bold": true,
          "bgColor": "#EFF6FF",
          "fontColor": "#1E3A8A"
        }
      },
      {
        "ids": [
          "A12"
        ],
        "format": {
          "bold": true,
          "bgColor": "#EFF6FF",
          "fontColor": "#1E3A8A"
        }
      },
      {
        "ids": [
          "A15"
        ],
        "format": {
          "bold": true,
          "bgColor": "#EFF6FF",
          "fontColor": "#1E3A8A"
        }
      },
      {
        "ids": [
          "A18"
        ],
        "format": {
          "bold": true,
          "bgColor": "#EFF6FF",
          "fontColor": "#1E3A8A"
        }
      },
      {
        "ids": [
          "A6",
          "B6",
          "C6",
          "D6",
          "E6",
          "F6",
          "G6"
        ],
        "format": {
          "bgColor": "#F8FAFC"
        }
      },
      {
        "ids": [
          "A10",
          "B10",
          "C10",
          "D10",
          "E10",
          "F10",
          "G10"
        ],
        "format": {
          "bgColor": "#F8FAFC"
        }
      },
      {
        "ids": [
          "A5",
          "A6",
          "A9",
          "A10",
          "A13",
          "A16",
          "A19"
        ],
        "format": {
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E5",
          "E6",
          "E7",
          "E8",
          "E9",
          "E10",
          "E11",
          "E12",
          "E13",
          "E14",
          "E15",
          "E16",
          "E17",
          "E18",
          "E19",
          "E20",
          "E21"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A7",
          "E7"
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
          "A11",
          "E11"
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
          "A14",
          "E14"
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
          "A17",
          "E17"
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
          "A20",
          "E20"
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
          "A21",
          "E21"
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
      "A": 13,
      "B": 9,
      "C": 34,
      "D": 14,
      "E": 13,
      "F": 11,
      "G": 22
    },
    "frozenRows": 3
  },
  {
    "tool": "create_vehicle_log",
    "label": "vehicle maintenance and fuel log",
    "cells": {
      "A1": {
        "value": "Vehicle Maintenance & Fuel Log"
      },
      "A3": {
        "value": "Date"
      },
      "B3": {
        "value": "Odometer (mi)"
      },
      "C3": {
        "value": "Type"
      },
      "D3": {
        "value": "Description"
      },
      "E3": {
        "value": "Gallons"
      },
      "F3": {
        "value": "Price/Gal"
      },
      "G3": {
        "value": "Total"
      },
      "H3": {
        "value": "Other Cost"
      },
      "A4": {
        "value": 46328
      },
      "B4": {
        "value": 45200
      },
      "C4": {
        "value": "Fuel"
      },
      "D4": {
        "value": "Shell — regular unleaded"
      },
      "E4": {
        "value": 11.2
      },
      "F4": {
        "value": 3.45
      },
      "G4": {
        "value": null,
        "formula": "=E4*F4"
      },
      "A5": {
        "value": 46346
      },
      "B5": {
        "value": 45510
      },
      "C5": {
        "value": "Maintenance"
      },
      "D5": {
        "value": "Oil change"
      },
      "H5": {
        "value": 79
      },
      "A6": {
        "value": 46360
      },
      "B6": {
        "value": 45880
      },
      "C6": {
        "value": "Fuel"
      },
      "D6": {
        "value": "Costco"
      },
      "E6": {
        "value": 10.8
      },
      "F6": {
        "value": 3.29
      },
      "G6": {
        "value": null,
        "formula": "=E6*F6"
      },
      "A7": {
        "value": 46366
      },
      "B7": {
        "value": 45900
      },
      "C7": {
        "value": "Car Wash"
      },
      "D7": {
        "value": "Exterior wash"
      },
      "H7": {
        "value": 18
      },
      "A9": {
        "value": "Fuel subtotal"
      },
      "G9": {
        "value": null,
        "formula": "=SUM(G4:G7)"
      },
      "A10": {
        "value": "Maintenance & other"
      },
      "H10": {
        "value": null,
        "formula": "=SUM(H4:H7)"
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
          "A3",
          "B3",
          "C3",
          "D3",
          "E3",
          "F3",
          "G3",
          "H3"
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
          "B5"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C5",
          "D5"
        ],
        "format": {
          "bgColor": "#F8FAFC"
        }
      },
      {
        "ids": [
          "H5"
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
          "A7",
          "B4",
          "B6",
          "B7"
        ],
        "format": {
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E4",
          "E6"
        ],
        "format": {
          "numberFormat": "number",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "F4",
          "F6",
          "G4",
          "G6",
          "H7"
        ],
        "format": {
          "numberFormat": "accounting-neg",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "G9"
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
          "H10"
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
          "A9"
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
          "A10"
        ],
        "format": {
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      },
      {
        "ids": [
          "B4",
          "B5",
          "B6",
          "B7"
        ],
        "format": {
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      }
    ],
    "columnWidths": {
      "A": 12,
      "B": 14,
      "C": 16,
      "D": 28,
      "E": 11,
      "F": 12,
      "G": 14,
      "H": 14
    },
    "frozenRows": 3
  }
];
