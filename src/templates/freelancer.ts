// GENERATED from the legacy template switch (see registry.test.ts for the
// equivalence proof). Category: Freelancer. Edit as data — no logic here.
import type { TemplateSpec } from './types';

export const freelancerTemplates: TemplateSpec[] = [
  {
    "tool": "create_freelancer_invoice",
    "label": "freelancer invoice",
    "cells": {
      "A1": {
        "value": "Invoice"
      },
      "A3": {
        "value": "Invoice #:"
      },
      "B3": {
        "value": "INV-001"
      },
      "A4": {
        "value": "Date:"
      },
      "B4": {
        "value": 46037
      },
      "A5": {
        "value": "Due Date:"
      },
      "B5": {
        "value": 46068
      },
      "A7": {
        "value": "Bill To:"
      },
      "B7": {
        "value": "Client Name"
      },
      "A8": {
        "value": ""
      },
      "B8": {
        "value": "Client Address"
      },
      "A10": {
        "value": "Description"
      },
      "B10": {
        "value": "Hours"
      },
      "C10": {
        "value": "Rate"
      },
      "D10": {
        "value": "Amount"
      },
      "A11": {
        "value": "Web Design"
      },
      "B11": {
        "value": 40
      },
      "C11": {
        "value": 100
      },
      "D11": {
        "value": null,
        "formula": "=B11*C11"
      },
      "A12": {
        "value": "Development"
      },
      "B12": {
        "value": 60
      },
      "C12": {
        "value": 120
      },
      "D12": {
        "value": null,
        "formula": "=B12*C12"
      },
      "A13": {
        "value": "Consulting"
      },
      "B13": {
        "value": 10
      },
      "C13": {
        "value": 150
      },
      "D13": {
        "value": null,
        "formula": "=B13*C13"
      },
      "A15": {
        "value": "SUBTOTAL"
      },
      "D15": {
        "value": null,
        "formula": "=SUM(D11:D13)"
      },
      "A16": {
        "value": "Tax (10%)"
      },
      "D16": {
        "value": null,
        "formula": "=D15*0.1"
      },
      "A17": {
        "value": "TOTAL DUE"
      },
      "D17": {
        "value": null,
        "formula": "=D15+D16"
      }
    },
    "formats": [
      {
        "ids": [
          "A12",
          "A16"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B12"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C12",
          "D12",
          "D16"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "currency",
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
          "A15"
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
          "A17"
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
          "B13"
        ],
        "format": {
          "numberFormat": "number-int",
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
          "C11",
          "C13",
          "D11",
          "D13"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D15"
        ],
        "format": {
          "numberFormat": "currency",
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
          "D17"
        ],
        "format": {
          "numberFormat": "currency",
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
          "A3",
          "B3",
          "A4",
          "A5",
          "A7",
          "B7",
          "A8",
          "B8"
        ],
        "format": {
          "fontColor": "#64748B",
          "fontSize": 12
        }
      },
      {
        "ids": [
          "B4",
          "B5"
        ],
        "format": {
          "fontColor": "#64748B",
          "fontSize": 12,
          "numberFormat": "date",
          "textAlign": "right"
        }
      }
    ],
    "columnWidths": {
      "A": 30,
      "B": 14,
      "C": 16,
      "D": 16
    },
    "frozenRows": 10
  },
  {
    "tool": "create_quarterly_tax",
    "label": "quarterly tax",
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
        "value": "Expenses"
      },
      "D3": {
        "value": "Net Income"
      },
      "E3": {
        "value": "Tax Rate"
      },
      "F3": {
        "value": "Est. Tax Due"
      },
      "A4": {
        "value": "Q1 (Jan-Mar)"
      },
      "B4": {
        "value": 15000
      },
      "C4": {
        "value": 3000
      },
      "D4": {
        "value": null,
        "formula": "=B4-C4"
      },
      "E4": {
        "value": 0.3
      },
      "F4": {
        "value": null,
        "formula": "=D4*E4"
      },
      "A5": {
        "value": "Q2 (Apr-Jun)"
      },
      "B5": {
        "value": 18000
      },
      "C5": {
        "value": 4000
      },
      "D5": {
        "value": null,
        "formula": "=B5-C5"
      },
      "E5": {
        "value": 0.3
      },
      "F5": {
        "value": null,
        "formula": "=D5*E5"
      },
      "A6": {
        "value": "Q3 (Jul-Sep)"
      },
      "B6": {
        "value": 12000
      },
      "C6": {
        "value": 2500
      },
      "D6": {
        "value": null,
        "formula": "=B6-C6"
      },
      "E6": {
        "value": 0.3
      },
      "F6": {
        "value": null,
        "formula": "=D6*E6"
      },
      "A7": {
        "value": "Q4 (Oct-Dec)"
      },
      "B7": {
        "value": 16000
      },
      "C7": {
        "value": 3500
      },
      "D7": {
        "value": null,
        "formula": "=B7-C7"
      },
      "E7": {
        "value": 0.3
      },
      "F7": {
        "value": null,
        "formula": "=D7*E7"
      },
      "A9": {
        "value": "ANNUAL TOTAL"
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
          "numberFormat": "currency",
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
          "numberFormat": "currency",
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
          "numberFormat": "currency",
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
    "tool": "create_mileage_tracker",
    "label": "mileage tracker",
    "cells": {
      "A1": {
        "value": "Mileage Tracker"
      },
      "A3": {
        "value": "Date"
      },
      "B3": {
        "value": "Start Location"
      },
      "C3": {
        "value": "End Location"
      },
      "D3": {
        "value": "Miles"
      },
      "E3": {
        "value": "Purpose"
      },
      "F3": {
        "value": "Deduction"
      },
      "A4": {
        "value": 46027
      },
      "B4": {
        "value": "Office"
      },
      "C4": {
        "value": "Client Site"
      },
      "D4": {
        "value": 25
      },
      "E4": {
        "value": "Client meeting"
      },
      "F4": {
        "value": null,
        "formula": "=D4*0.655"
      },
      "A5": {
        "value": 46032
      },
      "B5": {
        "value": "Home"
      },
      "C5": {
        "value": "Coffee Shop"
      },
      "D5": {
        "value": 12
      },
      "E5": {
        "value": "Work session"
      },
      "F5": {
        "value": null,
        "formula": "=D5*0.655"
      },
      "A6": {
        "value": 46037
      },
      "B6": {
        "value": "Office"
      },
      "C6": {
        "value": "Warehouse"
      },
      "D6": {
        "value": 30
      },
      "E6": {
        "value": "Supply pickup"
      },
      "F6": {
        "value": null,
        "formula": "=D6*0.655"
      },
      "A8": {
        "value": "Totals"
      },
      "D8": {
        "value": null,
        "formula": "=SUM(D4:D6)"
      },
      "F8": {
        "value": null,
        "formula": "=SUM(F4:F6)"
      }
    },
    "formats": [
      {
        "ids": [
          "A5"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D5"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "number",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B5",
          "C5",
          "E5"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "F5"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A4",
          "A6"
        ],
        "format": {
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D4",
          "D6"
        ],
        "format": {
          "numberFormat": "number",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A8"
        ],
        "format": {
          "numberFormat": "date",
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
          "A3",
          "D3",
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
          "B4",
          "B6",
          "C4",
          "C6",
          "E4",
          "E6"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B3",
          "C3",
          "E3"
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
          "F4",
          "F6"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D8"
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
          "F8"
        ],
        "format": {
          "numberFormat": "currency",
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
      "B": 20,
      "C": 20,
      "D": 16,
      "E": 20,
      "F": 16
    },
    "frozenRows": 3
  },
  {
    "tool": "create_client_tracker",
    "label": "client tracker",
    "cells": {
      "A1": {
        "value": "Client Tracker"
      },
      "A3": {
        "value": "Client"
      },
      "B3": {
        "value": "Project"
      },
      "C3": {
        "value": "Status"
      },
      "D3": {
        "value": "Invoice"
      },
      "E3": {
        "value": "Amount"
      },
      "F3": {
        "value": "Paid"
      },
      "G3": {
        "value": "Balance"
      },
      "A4": {
        "value": "Acme Corp"
      },
      "B4": {
        "value": "Website Redesign"
      },
      "C4": {
        "value": "Active"
      },
      "D4": {
        "value": "INV-001"
      },
      "E4": {
        "value": 5000
      },
      "F4": {
        "value": 2500
      },
      "G4": {
        "value": null,
        "formula": "=E4-F4"
      },
      "A5": {
        "value": "Beta LLC"
      },
      "B5": {
        "value": "Mobile App"
      },
      "C5": {
        "value": "Active"
      },
      "D5": {
        "value": "INV-002"
      },
      "E5": {
        "value": 12000
      },
      "F5": {
        "value": 4000
      },
      "G5": {
        "value": null,
        "formula": "=E5-F5"
      },
      "A6": {
        "value": "Gamma Inc"
      },
      "B6": {
        "value": "Consulting"
      },
      "C6": {
        "value": "Completed"
      },
      "D6": {
        "value": "INV-003"
      },
      "E6": {
        "value": 3000
      },
      "F6": {
        "value": 3000
      },
      "G6": {
        "value": null,
        "formula": "=E6-F6"
      },
      "A8": {
        "value": "Totals"
      },
      "E8": {
        "value": null,
        "formula": "=SUM(E4:E6)"
      },
      "F8": {
        "value": null,
        "formula": "=SUM(F4:F6)"
      },
      "G8": {
        "value": null,
        "formula": "=SUM(G4:G6)"
      }
    },
    "formats": [
      {
        "ids": [
          "A5",
          "B5",
          "C5",
          "D5"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "E5",
          "F5",
          "G5"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A4",
          "A6",
          "B4",
          "B6",
          "C4",
          "C6",
          "D4",
          "D6"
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
          "B3",
          "C3",
          "D3"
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
          "E4",
          "E6",
          "F4",
          "F6",
          "G4",
          "G6"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E8",
          "F8",
          "G8"
        ],
        "format": {
          "numberFormat": "currency",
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
      "C": 20,
      "D": 20,
      "E": 16,
      "F": 16,
      "G": 16
    },
    "frozenRows": 3
  },
  {
    "tool": "create_hourly_timesheet",
    "label": "hourly timesheet",
    "cells": {
      "A1": {
        "value": "Hourly Timesheet"
      },
      "A2": {
        "value": "Week of: __________"
      },
      "A4": {
        "value": "Day"
      },
      "B4": {
        "value": "Project"
      },
      "C4": {
        "value": "Start"
      },
      "D4": {
        "value": "End"
      },
      "E4": {
        "value": "Hours"
      },
      "F4": {
        "value": "Rate"
      },
      "G4": {
        "value": "Total"
      },
      "A5": {
        "value": "Mon"
      },
      "B5": {
        "value": "Project A"
      },
      "C5": {
        "value": "09:00"
      },
      "D5": {
        "value": "17:00"
      },
      "E5": {
        "value": 8
      },
      "F5": {
        "value": 100
      },
      "G5": {
        "value": null,
        "formula": "=E5*F5"
      },
      "A6": {
        "value": "Tue"
      },
      "B6": {
        "value": "Project A"
      },
      "C6": {
        "value": "09:00"
      },
      "D6": {
        "value": "17:00"
      },
      "E6": {
        "value": 8
      },
      "F6": {
        "value": 100
      },
      "G6": {
        "value": null,
        "formula": "=E6*F6"
      },
      "A7": {
        "value": "Wed"
      },
      "B7": {
        "value": "Project B"
      },
      "C7": {
        "value": "10:00"
      },
      "D7": {
        "value": "16:00"
      },
      "E7": {
        "value": 6
      },
      "F7": {
        "value": 100
      },
      "G7": {
        "value": null,
        "formula": "=E7*F7"
      },
      "A8": {
        "value": "Thu"
      },
      "B8": {
        "value": "Project A"
      },
      "C8": {
        "value": "09:00"
      },
      "D8": {
        "value": "17:00"
      },
      "E8": {
        "value": 8
      },
      "F8": {
        "value": 100
      },
      "G8": {
        "value": null,
        "formula": "=E8*F8"
      },
      "A9": {
        "value": "Fri"
      },
      "B9": {
        "value": "Project B"
      },
      "C9": {
        "value": "09:00"
      },
      "D9": {
        "value": "15:00"
      },
      "E9": {
        "value": 6
      },
      "F9": {
        "value": 100
      },
      "G9": {
        "value": null,
        "formula": "=E9*F9"
      },
      "A11": {
        "value": "Total"
      },
      "E11": {
        "value": null,
        "formula": "=SUM(E5:E9)"
      },
      "G11": {
        "value": null,
        "formula": "=SUM(G5:G9)"
      }
    },
    "formats": [
      {
        "ids": [
          "A6",
          "B6",
          "C6",
          "D6",
          "A8",
          "B8",
          "C8",
          "D8"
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
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "F6",
          "G6",
          "F8",
          "G8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "currency",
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
          "C5",
          "C7",
          "C9",
          "D5",
          "D7",
          "D9"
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
          "C4",
          "D4"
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
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E11"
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
          "F5",
          "F7",
          "F9",
          "G5",
          "G7",
          "G9"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "G11"
        ],
        "format": {
          "numberFormat": "currency",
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
      "D": 20,
      "E": 14,
      "F": 16,
      "G": 16
    },
    "frozenRows": 4
  },
  {
    "tool": "create_project_quote",
    "label": "project quote",
    "cells": {
      "A1": {
        "value": "PROJECT QUOTE"
      },
      "A3": {
        "value": "Client:"
      },
      "B3": {
        "value": ""
      },
      "A4": {
        "value": "Project:"
      },
      "B4": {
        "value": ""
      },
      "A5": {
        "value": "Date:"
      },
      "B5": {
        "value": 46037
      },
      "A7": {
        "value": "Item"
      },
      "B7": {
        "value": "Description"
      },
      "C7": {
        "value": "Qty"
      },
      "D7": {
        "value": "Unit Price"
      },
      "E7": {
        "value": "Total"
      },
      "A8": {
        "value": "Design"
      },
      "B8": {
        "value": "UI/UX design"
      },
      "C8": {
        "value": 1
      },
      "D8": {
        "value": 2000
      },
      "E8": {
        "value": null,
        "formula": "=C8*D8"
      },
      "A9": {
        "value": "Development"
      },
      "B9": {
        "value": "Frontend build"
      },
      "C9": {
        "value": 1
      },
      "D9": {
        "value": 5000
      },
      "E9": {
        "value": null,
        "formula": "=C9*D9"
      },
      "A10": {
        "value": "Testing"
      },
      "B10": {
        "value": "QA & bug fixes"
      },
      "C10": {
        "value": 1
      },
      "D10": {
        "value": 1000
      },
      "E10": {
        "value": null,
        "formula": "=C10*D10"
      },
      "A12": {
        "value": "SUBTOTAL"
      },
      "E12": {
        "value": null,
        "formula": "=SUM(E8:E10)"
      },
      "A13": {
        "value": "Tax (10%)"
      },
      "E13": {
        "value": null,
        "formula": "=E12*0.1"
      },
      "A14": {
        "value": "Total"
      },
      "E14": {
        "value": null,
        "formula": "=E12+E13"
      }
    },
    "formats": [
      {
        "ids": [
          "A9",
          "B9",
          "A13"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "C9"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D9",
          "E9",
          "E13"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A8",
          "A10",
          "B8",
          "B10"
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
          "bgColor": "#E2E8F0",
          "borders": {
            "top": "1px solid #94A3B8"
          }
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
          "A7",
          "B7"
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
          "C8",
          "C10"
        ],
        "format": {
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C7",
          "D7",
          "E7"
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
          "D8",
          "D10",
          "E8",
          "E10"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E12"
        ],
        "format": {
          "numberFormat": "currency",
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
          "E14"
        ],
        "format": {
          "numberFormat": "currency",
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
          "A3",
          "B3",
          "A4",
          "B4",
          "A5"
        ],
        "format": {
          "fontColor": "#64748B",
          "fontSize": 12
        }
      },
      {
        "ids": [
          "B5"
        ],
        "format": {
          "fontColor": "#64748B",
          "fontSize": 12,
          "numberFormat": "date",
          "textAlign": "right"
        }
      }
    ],
    "columnWidths": {
      "A": 30,
      "B": 20,
      "C": 14,
      "D": 16,
      "E": 16
    },
    "frozenRows": 7
  },
  {
    "tool": "create_income_expense_log",
    "label": "income expense log",
    "cells": {
      "A1": {
        "value": "Income & Expense Log"
      },
      "A3": {
        "value": "Date"
      },
      "B3": {
        "value": "Type"
      },
      "C3": {
        "value": "Category"
      },
      "D3": {
        "value": "Description"
      },
      "E3": {
        "value": "Amount"
      },
      "F3": {
        "value": "Balance"
      },
      "A4": {
        "value": 46023
      },
      "B4": {
        "value": "Income"
      },
      "C4": {
        "value": "Client Payment"
      },
      "D4": {
        "value": "Acme Corp invoice"
      },
      "E4": {
        "value": 5000
      },
      "F4": {
        "value": 5000
      },
      "A5": {
        "value": 46025
      },
      "B5": {
        "value": "Expense"
      },
      "C5": {
        "value": "Software"
      },
      "D5": {
        "value": "Adobe subscription"
      },
      "E5": {
        "value": -55
      },
      "F5": {
        "value": null,
        "formula": "=F4+E5"
      },
      "A6": {
        "value": 46027
      },
      "B6": {
        "value": "Expense"
      },
      "C6": {
        "value": "Office"
      },
      "D6": {
        "value": "Desk supplies"
      },
      "E6": {
        "value": -120
      },
      "F6": {
        "value": null,
        "formula": "=F5+E6"
      },
      "A7": {
        "value": 46032
      },
      "B7": {
        "value": "Income"
      },
      "C7": {
        "value": "Consulting"
      },
      "D7": {
        "value": "Beta LLC"
      },
      "E7": {
        "value": 2000
      },
      "F7": {
        "value": null,
        "formula": "=F6+E7"
      },
      "A8": {
        "value": 46037
      },
      "B8": {
        "value": "Expense"
      },
      "C8": {
        "value": "Travel"
      },
      "D8": {
        "value": "Client meeting transport"
      },
      "E8": {
        "value": -85
      },
      "F8": {
        "value": null,
        "formula": "=F7+E8"
      },
      "A10": {
        "value": "Totals"
      },
      "C10": {
        "value": null,
        "formula": "=SUMIF(B4:B8,\"Income\",E4:E8)"
      },
      "E10": {
        "value": null,
        "formula": "=SUMIF(B4:B8,\"Expense\",E4:E8)"
      },
      "F10": {
        "value": null,
        "formula": "=F8"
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
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B5",
          "C5",
          "D5",
          "B7",
          "C7",
          "D7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "E5",
          "F5",
          "E7",
          "F7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "currency",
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
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A10"
        ],
        "format": {
          "numberFormat": "date",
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
          "A3",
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
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B3",
          "C3",
          "D3"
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
          "C10"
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
          "E4",
          "E6",
          "E8",
          "F4",
          "F6",
          "F8"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E10",
          "F10"
        ],
        "format": {
          "numberFormat": "currency",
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
      "B": 20,
      "C": 20,
      "D": 20,
      "E": 16,
      "F": 16
    },
    "frozenRows": 3
  },
  {
    "tool": "create_equipment_depreciation",
    "label": "equipment depreciation",
    "cells": {
      "A1": {
        "value": "Equipment Depreciation Tracker"
      },
      "A3": {
        "value": "Item"
      },
      "B3": {
        "value": "Purchase Date"
      },
      "C3": {
        "value": "Cost"
      },
      "D3": {
        "value": "Salvage Value"
      },
      "E3": {
        "value": "Useful Life (yr)"
      },
      "F3": {
        "value": "Annual Depreciation"
      },
      "G3": {
        "value": "Current Value"
      },
      "A4": {
        "value": "MacBook Pro"
      },
      "B4": {
        "value": 45078
      },
      "C4": {
        "value": 2500
      },
      "D4": {
        "value": 500
      },
      "E4": {
        "value": 4
      },
      "F4": {
        "value": null,
        "formula": "=(C4-D4)/E4"
      },
      "G4": {
        "value": null,
        "formula": "=C4-F4"
      },
      "A5": {
        "value": "Camera"
      },
      "B5": {
        "value": 44941
      },
      "C5": {
        "value": 3000
      },
      "D5": {
        "value": 600
      },
      "E5": {
        "value": 5
      },
      "F5": {
        "value": null,
        "formula": "=(C5-D5)/E5"
      },
      "G5": {
        "value": null,
        "formula": "=C5-F5"
      },
      "A6": {
        "value": "Standing Desk"
      },
      "B6": {
        "value": 45170
      },
      "C6": {
        "value": 800
      },
      "D6": {
        "value": 100
      },
      "E6": {
        "value": 7
      },
      "F6": {
        "value": null,
        "formula": "=(C6-D6)/E6"
      },
      "G6": {
        "value": null,
        "formula": "=C6-F6"
      },
      "A8": {
        "value": "Totals"
      },
      "C8": {
        "value": null,
        "formula": "=SUM(C4:C6)"
      },
      "F8": {
        "value": null,
        "formula": "=SUM(F4:F6)"
      },
      "G8": {
        "value": null,
        "formula": "=SUM(G4:G6)"
      }
    },
    "formats": [
      {
        "ids": [
          "A5"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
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
          "C5",
          "E5",
          "F5",
          "G5"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D5"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "number-int",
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
          "B6"
        ],
        "format": {
          "numberFormat": "date",
          "textAlign": "right"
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
          "C6",
          "E4",
          "E6",
          "F4",
          "F6",
          "G4",
          "G6"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C8",
          "F8",
          "G8"
        ],
        "format": {
          "numberFormat": "currency",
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
          "D4",
          "D6"
        ],
        "format": {
          "numberFormat": "number-int",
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
      "B": 12,
      "C": 16,
      "D": 14,
      "E": 16,
      "F": 16,
      "G": 16
    },
    "frozenRows": 3
  },
  {
    "tool": "create_profit_margin",
    "label": "profit margin",
    "cells": {
      "A1": {
        "value": "Profit Margin Calculator"
      },
      "A3": {
        "value": "Product"
      },
      "B3": {
        "value": "Selling Price"
      },
      "C3": {
        "value": "Cost"
      },
      "D3": {
        "value": "Profit"
      },
      "E3": {
        "value": "Margin %"
      },
      "A4": {
        "value": "Product A"
      },
      "B4": {
        "value": 100
      },
      "C4": {
        "value": 60
      },
      "D4": {
        "value": null,
        "formula": "=B4-C4"
      },
      "E4": {
        "value": null,
        "formula": "=D4/B4"
      },
      "A5": {
        "value": "Product B"
      },
      "B5": {
        "value": 250
      },
      "C5": {
        "value": 150
      },
      "D5": {
        "value": null,
        "formula": "=B5-C5"
      },
      "E5": {
        "value": null,
        "formula": "=D5/B5"
      },
      "A6": {
        "value": "Product C"
      },
      "B6": {
        "value": 75
      },
      "C6": {
        "value": 30
      },
      "D6": {
        "value": null,
        "formula": "=B6-C6"
      },
      "E6": {
        "value": null,
        "formula": "=D6/B6"
      },
      "A8": {
        "value": "AVERAGE MARGIN"
      },
      "E8": {
        "value": null,
        "formula": "=AVERAGE(E4:E6)"
      }
    },
    "formats": [
      {
        "ids": [
          "A5",
          "A8"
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
          "D5"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E5",
          "E8"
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
          "D6"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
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
      "E": 14
    },
    "frozenRows": 3
  },
  {
    "tool": "create_freelancer_dashboard",
    "label": "freelancer dashboard",
    "cells": {
      "A1": {
        "value": "Freelancer Dashboard"
      },
      "A3": {
        "value": "This Month"
      },
      "B3": {
        "value": "Amount"
      },
      "A4": {
        "value": "Income"
      },
      "B4": {
        "value": 8000
      },
      "A5": {
        "value": "Expenses"
      },
      "B5": {
        "value": 1500
      },
      "A6": {
        "value": "Net Profit"
      },
      "B6": {
        "value": null,
        "formula": "=B4-B5"
      },
      "A8": {
        "value": "Outstanding Invoices"
      },
      "B8": {
        "value": "Amount"
      },
      "C8": {
        "value": "Days Overdue"
      },
      "A9": {
        "value": "INV-001"
      },
      "B9": {
        "value": 2500
      },
      "C9": {
        "value": 0
      },
      "A10": {
        "value": "INV-002"
      },
      "B10": {
        "value": 4000
      },
      "C10": {
        "value": 15
      },
      "A11": {
        "value": "INV-003"
      },
      "B11": {
        "value": 1500
      },
      "C11": {
        "value": 30
      },
      "A13": {
        "value": "Total Outstanding"
      },
      "B13": {
        "value": null,
        "formula": "=SUM(B9:B11)"
      },
      "A15": {
        "value": "YTD Income"
      },
      "B15": {
        "value": 48000
      },
      "A16": {
        "value": "YTD Expenses"
      },
      "B16": {
        "value": 9000
      },
      "A17": {
        "value": "YTD Net"
      },
      "B17": {
        "value": null,
        "formula": "=B15-B16"
      }
    },
    "formats": [
      {
        "ids": [
          "A5",
          "A9",
          "C9",
          "A11",
          "C11",
          "A16"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B5",
          "B9",
          "B11",
          "B16"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A4",
          "A10",
          "A15",
          "A17",
          "C10"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A8",
          "C8",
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
          "A6"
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
          "A13"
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
          "B4",
          "B10",
          "B15",
          "B17"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B8"
        ],
        "format": {
          "numberFormat": "currency",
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
          "B6"
        ],
        "format": {
          "numberFormat": "currency",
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
          "B13"
        ],
        "format": {
          "numberFormat": "currency",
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
      "C": 20
    },
    "frozenRows": 3
  },
  {
    "tool": "create_freelance_tax_estimator",
    "label": "annual tax estimator",
    "cells": {
      "A1": {
        "value": "Annual Tax Estimator"
      },
      "A3": {
        "value": "Income Source"
      },
      "B3": {
        "value": "Annual Income"
      },
      "C3": {
        "value": "Deductions"
      },
      "D3": {
        "value": "Taxable Income"
      },
      "E3": {
        "value": "Tax Rate"
      },
      "F3": {
        "value": "Tax Owed"
      },
      "A4": {
        "value": "Web Development"
      },
      "B4": {
        "value": 72000
      },
      "C4": {
        "value": 12000
      },
      "D4": {
        "value": null,
        "formula": "=B4-C4"
      },
      "E4": {
        "value": 0.22
      },
      "F4": {
        "value": null,
        "formula": "=D4*E4"
      },
      "A5": {
        "value": "Graphic Design"
      },
      "B5": {
        "value": 28000
      },
      "C5": {
        "value": 5000
      },
      "D5": {
        "value": null,
        "formula": "=B5-C5"
      },
      "E5": {
        "value": 0.22
      },
      "F5": {
        "value": null,
        "formula": "=D5*E5"
      },
      "A6": {
        "value": "Consulting"
      },
      "B6": {
        "value": 18000
      },
      "C6": {
        "value": 3000
      },
      "D6": {
        "value": null,
        "formula": "=B6-C6"
      },
      "E6": {
        "value": 0.12
      },
      "F6": {
        "value": null,
        "formula": "=D6*E6"
      },
      "A7": {
        "value": "Online Courses"
      },
      "B7": {
        "value": 9500
      },
      "C7": {
        "value": 1500
      },
      "D7": {
        "value": null,
        "formula": "=B7-C7"
      },
      "E7": {
        "value": 0.12
      },
      "F7": {
        "value": null,
        "formula": "=D7*E7"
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
      "F9": {
        "value": null,
        "formula": "=SUM(F4:F7)"
      },
      "A11": {
        "value": "Self-Employment Tax (15.3%)"
      },
      "F11": {
        "value": null,
        "formula": "=D9*0.153"
      },
      "A12": {
        "value": "TOTAL TAX LIABILITY"
      },
      "F12": {
        "value": null,
        "formula": "=F9+F11"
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
          "numberFormat": "currency",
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
          "A6",
          "A11"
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
          "bgColor": "#E2E8F0",
          "borders": {
            "top": "1px solid #94A3B8"
          }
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
          "B4",
          "B6",
          "C4",
          "C6",
          "D4",
          "D6",
          "F4",
          "F6",
          "F11"
        ],
        "format": {
          "numberFormat": "currency",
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
          "numberFormat": "currency",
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
          "F12"
        ],
        "format": {
          "numberFormat": "currency",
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
      "C": 16,
      "D": 16,
      "E": 14,
      "F": 16
    },
    "frozenRows": 3
  },
  {
    "tool": "create_rate_calculator",
    "label": "rate calculator",
    "cells": {
      "A1": {
        "value": "Freelancer Rate Calculator"
      },
      "A3": {
        "value": "Expense Category"
      },
      "B3": {
        "value": "Monthly Cost"
      },
      "C3": {
        "value": "Annual Cost"
      },
      "A4": {
        "value": "Rent / Mortgage"
      },
      "B4": {
        "value": 2200
      },
      "C4": {
        "value": null,
        "formula": "=B4*12"
      },
      "A5": {
        "value": "Health Insurance"
      },
      "B5": {
        "value": 450
      },
      "C5": {
        "value": null,
        "formula": "=B5*12"
      },
      "A6": {
        "value": "Software & Tools"
      },
      "B6": {
        "value": 200
      },
      "C6": {
        "value": null,
        "formula": "=B6*12"
      },
      "A7": {
        "value": "Retirement Savings"
      },
      "B7": {
        "value": 500
      },
      "C7": {
        "value": null,
        "formula": "=B7*12"
      },
      "A8": {
        "value": "Taxes (30%)"
      },
      "B8": {
        "value": null,
        "formula": "=SUM(B4:B7)*0.3"
      },
      "C8": {
        "value": null,
        "formula": "=B8*12"
      },
      "A10": {
        "value": "Total Annual Costs"
      },
      "C10": {
        "value": null,
        "formula": "=SUM(C4:C8)"
      },
      "A11": {
        "value": "Desired Profit"
      },
      "C11": {
        "value": 30000
      },
      "A12": {
        "value": "Target Annual Revenue"
      },
      "C12": {
        "value": null,
        "formula": "=C10+C11"
      },
      "A14": {
        "value": "Billable Hours/Week"
      },
      "B14": {
        "value": 30
      },
      "A15": {
        "value": "Weeks Worked/Year"
      },
      "B15": {
        "value": 48
      },
      "A16": {
        "value": "Total Billable Hours"
      },
      "B16": {
        "value": null,
        "formula": "=B14*B15"
      },
      "A18": {
        "value": "MINIMUM HOURLY RATE"
      },
      "B18": {
        "value": null,
        "formula": "=C12/B16"
      }
    },
    "formats": [
      {
        "ids": [
          "A5",
          "A7",
          "A12",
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
          "B15"
        ],
        "format": {
          "bgColor": "#EFF6FF",
          "fontColor": "#1D4ED8",
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C5",
          "C7",
          "C12"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B4",
          "B6",
          "B14",
          "C11"
        ],
        "format": {
          "fontColor": "#1D4ED8",
          "bgColor": "#EFF6FF",
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A4",
          "A6",
          "A11",
          "A14",
          "A18"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A8",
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
          "A16"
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
          "B18",
          "C4",
          "C6"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B8",
          "C8",
          "C10"
        ],
        "format": {
          "numberFormat": "currency",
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
          "B16"
        ],
        "format": {
          "numberFormat": "currency",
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
      "B": 16,
      "C": 16
    },
    "frozenRows": 3
  },
  {
    "tool": "create_contract_log",
    "label": "contract log",
    "cells": {
      "A1": {
        "value": "Contract Log"
      },
      "A3": {
        "value": "Client"
      },
      "B3": {
        "value": "Project"
      },
      "C3": {
        "value": "Start Date"
      },
      "D3": {
        "value": "End Date"
      },
      "E3": {
        "value": "Contract Value"
      },
      "F3": {
        "value": "Status"
      },
      "G3": {
        "value": "Invoiced"
      },
      "H3": {
        "value": "Remaining"
      },
      "A4": {
        "value": "TechStart Inc"
      },
      "B4": {
        "value": "Platform Redesign"
      },
      "C4": {
        "value": 46037
      },
      "D4": {
        "value": 45458
      },
      "E4": {
        "value": 45000
      },
      "F4": {
        "value": "Active"
      },
      "G4": {
        "value": 22500
      },
      "H4": {
        "value": null,
        "formula": "=E4-G4"
      },
      "A5": {
        "value": "GreenLeaf Co"
      },
      "B5": {
        "value": "Brand Identity"
      },
      "C5": {
        "value": 46054
      },
      "D5": {
        "value": 45412
      },
      "E5": {
        "value": 12000
      },
      "F5": {
        "value": "Active"
      },
      "G5": {
        "value": 8000
      },
      "H5": {
        "value": null,
        "formula": "=E5-G5"
      },
      "A6": {
        "value": "Nova Health"
      },
      "B6": {
        "value": "Mobile App MVP"
      },
      "C6": {
        "value": 45170
      },
      "D6": {
        "value": 46053
      },
      "E6": {
        "value": 32000
      },
      "F6": {
        "value": "Completed"
      },
      "G6": {
        "value": 32000
      },
      "H6": {
        "value": null,
        "formula": "=E6-G6"
      },
      "A7": {
        "value": "Apex Fitness"
      },
      "B7": {
        "value": "Dashboard UI"
      },
      "C7": {
        "value": 45352
      },
      "D7": {
        "value": 45443
      },
      "E7": {
        "value": 18000
      },
      "F7": {
        "value": "Pending"
      },
      "G7": {
        "value": 0
      },
      "H7": {
        "value": null,
        "formula": "=E7-G7"
      },
      "A9": {
        "value": "Totals"
      },
      "E9": {
        "value": null,
        "formula": "=SUM(E4:E7)"
      },
      "G9": {
        "value": null,
        "formula": "=SUM(G4:G7)"
      },
      "H9": {
        "value": null,
        "formula": "=SUM(H4:H7)"
      }
    },
    "formats": [
      {
        "ids": [
          "A5",
          "B5",
          "F5",
          "A7",
          "B7",
          "F7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "C5",
          "D5",
          "C7",
          "D7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E5",
          "G5",
          "H5",
          "E7",
          "G7",
          "H7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A4",
          "A6",
          "B4",
          "B6",
          "F4",
          "F6"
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
          "A3",
          "B3",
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
          "C4",
          "C6",
          "D4",
          "D6",
          "E4"
        ],
        "format": {
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C3",
          "D3",
          "E3",
          "G3",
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
          "E6",
          "G4",
          "G6",
          "H4",
          "H6"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E9",
          "G9",
          "H9"
        ],
        "format": {
          "numberFormat": "currency",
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
          "E4"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      }
    ],
    "columnWidths": {
      "A": 30,
      "B": 20,
      "C": 12,
      "D": 12,
      "E": 16,
      "F": 20,
      "G": 16,
      "H": 16
    },
    "frozenRows": 3
  },
  {
    "tool": "create_project_profitability",
    "label": "project profitability",
    "cells": {
      "A1": {
        "value": "Project Profitability Tracker"
      },
      "A3": {
        "value": "Project"
      },
      "B3": {
        "value": "Client"
      },
      "C3": {
        "value": "Revenue"
      },
      "D3": {
        "value": "Hours Spent"
      },
      "E3": {
        "value": "Hourly Rate"
      },
      "F3": {
        "value": "Direct Costs"
      },
      "G3": {
        "value": "Net Profit"
      },
      "H3": {
        "value": "Profit Margin"
      },
      "A4": {
        "value": "E-commerce Site"
      },
      "B4": {
        "value": "RetailMax"
      },
      "C4": {
        "value": 15000
      },
      "D4": {
        "value": 120
      },
      "E4": {
        "value": null,
        "formula": "=C4/D4"
      },
      "F4": {
        "value": 2200
      },
      "G4": {
        "value": null,
        "formula": "=C4-F4"
      },
      "H4": {
        "value": null,
        "formula": "=G4/C4"
      },
      "A5": {
        "value": "SaaS Dashboard"
      },
      "B5": {
        "value": "CloudSync"
      },
      "C5": {
        "value": 22000
      },
      "D5": {
        "value": 180
      },
      "E5": {
        "value": null,
        "formula": "=C5/D5"
      },
      "F5": {
        "value": 4500
      },
      "G5": {
        "value": null,
        "formula": "=C5-F5"
      },
      "H5": {
        "value": null,
        "formula": "=G5/C5"
      },
      "A6": {
        "value": "Brand Refresh"
      },
      "B6": {
        "value": "Bloom Co"
      },
      "C6": {
        "value": 8000
      },
      "D6": {
        "value": 45
      },
      "E6": {
        "value": null,
        "formula": "=C6/D6"
      },
      "F6": {
        "value": 600
      },
      "G6": {
        "value": null,
        "formula": "=C6-F6"
      },
      "H6": {
        "value": null,
        "formula": "=G6/C6"
      },
      "A7": {
        "value": "API Integration"
      },
      "B7": {
        "value": "FinServ Ltd"
      },
      "C7": {
        "value": 11000
      },
      "D7": {
        "value": 95
      },
      "E7": {
        "value": null,
        "formula": "=C7/D7"
      },
      "F7": {
        "value": 1800
      },
      "G7": {
        "value": null,
        "formula": "=C7-F7"
      },
      "H7": {
        "value": null,
        "formula": "=G7/C7"
      },
      "A9": {
        "value": "Totals"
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
      },
      "G9": {
        "value": null,
        "formula": "=SUM(G4:G7)"
      },
      "A10": {
        "value": "AVG EFFECTIVE RATE"
      },
      "E10": {
        "value": null,
        "formula": "=C9/D9"
      },
      "A11": {
        "value": "AVG PROFIT MARGIN"
      },
      "H11": {
        "value": null,
        "formula": "=G9/C9"
      }
    },
    "formats": [
      {
        "ids": [
          "A5",
          "B5",
          "A7",
          "B7",
          "A11"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "C5",
          "E5",
          "F5",
          "G5",
          "C7",
          "E7",
          "F7",
          "G7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D5",
          "D7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "H5",
          "H7",
          "H11"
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
          "A10",
          "B4",
          "B6"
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
          "A3",
          "B3"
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
          "E4",
          "E6",
          "E10",
          "F4",
          "F6",
          "G4",
          "G6"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C9",
          "F9",
          "G9"
        ],
        "format": {
          "numberFormat": "currency",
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
          "C3",
          "D3",
          "E3",
          "F3",
          "G3",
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
          "D4",
          "D6"
        ],
        "format": {
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D9"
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
          "H4",
          "H6"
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
      "B": 20,
      "C": 16,
      "D": 14,
      "E": 16,
      "F": 16,
      "G": 16,
      "H": 14
    },
    "frozenRows": 3
  }
];
