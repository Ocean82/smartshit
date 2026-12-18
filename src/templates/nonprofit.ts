// Category: Nonprofit. Edit as data — no logic here.
import type { TemplateSpec } from './types';

export const nonprofitTemplates: TemplateSpec[] = [
  {
    "tool": "create_grant_tracker",
    "label": "grant tracker",
    "cells": {
      "A1": {
        "value": "Grant Tracker"
      },
      "A3": {
        "value": "Grant Name"
      },
      "B3": {
        "value": "Funder"
      },
      "C3": {
        "value": "Amount"
      },
      "D3": {
        "value": "Start Date"
      },
      "E3": {
        "value": "End Date"
      },
      "F3": {
        "value": "Status"
      },
      "G3": {
        "value": "Report Due"
      },
      "A4": {
        "value": "Community Health Initiative"
      },
      "B4": {
        "value": "Ford Foundation"
      },
      "C4": {
        "value": 125000
      },
      "D4": {
        "value": 46037
      },
      "E4": {
        "value": 45671
      },
      "F4": {
        "value": "Active"
      },
      "G4": {
        "value": 45488
      },
      "A5": {
        "value": "Youth STEM Program"
      },
      "B5": {
        "value": "Gates Foundation"
      },
      "C5": {
        "value": 85000
      },
      "D5": {
        "value": 45352
      },
      "E5": {
        "value": 45716
      },
      "F5": {
        "value": "Active"
      },
      "G5": {
        "value": 45536
      },
      "A6": {
        "value": "Food Security Network"
      },
      "B6": {
        "value": "USDA NIFA"
      },
      "C6": {
        "value": 200000
      },
      "D6": {
        "value": 45170
      },
      "E6": {
        "value": 45535
      },
      "F6": {
        "value": "Closing"
      },
      "G6": {
        "value": 45565
      },
      "A7": {
        "value": "Digital Literacy Outreach"
      },
      "B7": {
        "value": "Google.org"
      },
      "C7": {
        "value": 50000
      },
      "D7": {
        "value": 45444
      },
      "E7": {
        "value": 45657
      },
      "F7": {
        "value": "Pending"
      },
      "G7": {
        "value": 45641
      },
      "A9": {
        "value": "TOTAL FUNDING"
      },
      "C9": {
        "value": null,
        "formula": "=SUM(C4:C7)"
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
          "C7"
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
          "E5",
          "G5",
          "D7",
          "E7",
          "G7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "date",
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
          "C6"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C9"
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
          "D4",
          "D6",
          "E4",
          "E6",
          "G4",
          "G6"
        ],
        "format": {
          "numberFormat": "date",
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
      "D": 12,
      "E": 12,
      "F": 20,
      "G": 12
    },
    "frozenRows": 3
  },
  {
    "tool": "create_donor_database",
    "label": "donor database",
    "cells": {
      "A1": {
        "value": "Donor Database"
      },
      "A3": {
        "value": "Donor Name"
      },
      "B3": {
        "value": "Email"
      },
      "C3": {
        "value": "Total Given"
      },
      "D3": {
        "value": "Last Gift"
      },
      "E3": {
        "value": "Last Gift Date"
      },
      "F3": {
        "value": "Donor Level"
      },
      "G3": {
        "value": "Notes"
      },
      "A4": {
        "value": "Margaret Chen"
      },
      "B4": {
        "value": "m.chen@email.com"
      },
      "C4": {
        "value": 15000
      },
      "D4": {
        "value": 5000
      },
      "E4": {
        "value": 45363
      },
      "F4": {
        "value": "Major"
      },
      "G4": {
        "value": "Annual gala sponsor"
      },
      "A5": {
        "value": "Robert & Linda Foster"
      },
      "B5": {
        "value": "fosters@email.com"
      },
      "C5": {
        "value": 8500
      },
      "D5": {
        "value": 2500
      },
      "E5": {
        "value": 46042
      },
      "F5": {
        "value": "Major"
      },
      "G5": {
        "value": "Monthly recurring"
      },
      "A6": {
        "value": "David Okonkwo"
      },
      "B6": {
        "value": "d.okonkwo@email.com"
      },
      "C6": {
        "value": 3200
      },
      "D6": {
        "value": 500
      },
      "E6": {
        "value": 45387
      },
      "F6": {
        "value": "Mid-Level"
      },
      "G6": {
        "value": "Prefers email updates"
      },
      "A7": {
        "value": "Sunrise Corp"
      },
      "B7": {
        "value": "giving@sunrisecorp.com"
      },
      "C7": {
        "value": 25000
      },
      "D7": {
        "value": 10000
      },
      "E7": {
        "value": 46081
      },
      "F7": {
        "value": "Corporate"
      },
      "G7": {
        "value": "Employee match eligible"
      },
      "A9": {
        "value": "TOTAL DONATIONS"
      },
      "C9": {
        "value": null,
        "formula": "=SUM(C4:C7)"
      }
    },
    "formats": [
      {
        "ids": [
          "A5",
          "B5",
          "F5",
          "G5",
          "A7",
          "B7",
          "F7",
          "G7"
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
          "numberFormat": "date",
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
          "F6",
          "G4",
          "G6"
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
          "F3",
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
          "C9"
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
          "numberFormat": "date",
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
      "D": 16,
      "E": 12,
      "F": 20,
      "G": 20
    },
    "frozenRows": 3
  },
  {
    "tool": "create_event_fundraising_pnl",
    "label": "event fundraising P&L",
    "cells": {
      "A1": {
        "value": "Event Fundraising P&L"
      },
      "A2": {
        "value": "Event: Annual Gala 2024"
      },
      "A4": {
        "value": "Revenue Source"
      },
      "B4": {
        "value": "Projected"
      },
      "C4": {
        "value": "Actual"
      },
      "D4": {
        "value": "Variance"
      },
      "A5": {
        "value": "Ticket Sales (200 × $150)"
      },
      "B5": {
        "value": 30000
      },
      "C5": {
        "value": 27000
      },
      "D5": {
        "value": null,
        "formula": "=C5-B5"
      },
      "A6": {
        "value": "Silent Auction"
      },
      "B6": {
        "value": 15000
      },
      "C6": {
        "value": 18500
      },
      "D6": {
        "value": null,
        "formula": "=C6-B6"
      },
      "A7": {
        "value": "Sponsorships"
      },
      "B7": {
        "value": 20000
      },
      "C7": {
        "value": 22000
      },
      "D7": {
        "value": null,
        "formula": "=C7-B7"
      },
      "A8": {
        "value": "Paddle Raise"
      },
      "B8": {
        "value": 10000
      },
      "C8": {
        "value": 14200
      },
      "D8": {
        "value": null,
        "formula": "=C8-B8"
      },
      "A9": {
        "value": "TOTAL REVENUE"
      },
      "B9": {
        "value": null,
        "formula": "=SUM(B5:B8)"
      },
      "C9": {
        "value": null,
        "formula": "=SUM(C5:C8)"
      },
      "D9": {
        "value": null,
        "formula": "=C9-B9"
      },
      "A11": {
        "value": "Expense"
      },
      "B11": {
        "value": "Budget"
      },
      "C11": {
        "value": "Actual"
      },
      "D11": {
        "value": "Variance"
      },
      "A12": {
        "value": "Venue Rental"
      },
      "B12": {
        "value": 5000
      },
      "C12": {
        "value": 5000
      },
      "D12": {
        "value": null,
        "formula": "=C12-B12"
      },
      "A13": {
        "value": "Catering"
      },
      "B13": {
        "value": 8000
      },
      "C13": {
        "value": 8750
      },
      "D13": {
        "value": null,
        "formula": "=C13-B13"
      },
      "A14": {
        "value": "Entertainment"
      },
      "B14": {
        "value": 3000
      },
      "C14": {
        "value": 2800
      },
      "D14": {
        "value": null,
        "formula": "=C14-B14"
      },
      "A15": {
        "value": "Printing & Marketing"
      },
      "B15": {
        "value": 2000
      },
      "C15": {
        "value": 1900
      },
      "D15": {
        "value": null,
        "formula": "=C15-B15"
      },
      "A16": {
        "value": "TOTAL EXPENSES"
      },
      "B16": {
        "value": null,
        "formula": "=SUM(B12:B15)"
      },
      "C16": {
        "value": null,
        "formula": "=SUM(C12:C15)"
      },
      "D16": {
        "value": null,
        "formula": "=C16-B16"
      },
      "A18": {
        "value": "NET PROCEEDS"
      },
      "C18": {
        "value": null,
        "formula": "=C9-C16"
      }
    },
    "formats": [
      {
        "ids": [
          "A6",
          "A8",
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
          "B6",
          "C6",
          "D6",
          "B8",
          "C8",
          "D8",
          "B12",
          "C12",
          "D12",
          "B14",
          "C14",
          "D14"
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
          "A11",
          "A13",
          "A15"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A9",
          "A16"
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
          "A18"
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
          "B13",
          "B15",
          "C5",
          "C7",
          "C13",
          "C15",
          "D5",
          "D7",
          "D13",
          "D15"
        ],
        "format": {
          "numberFormat": "currency",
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
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B9",
          "B16",
          "C9",
          "C16",
          "D9",
          "D16"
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
          "B4",
          "C4",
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
          "C18"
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
      "B": 16,
      "C": 16,
      "D": 16
    },
    "frozenRows": 4
  },
  {
    "tool": "create_volunteer_hours",
    "label": "volunteer hours",
    "cells": {
      "A1": {
        "value": "Volunteer Hours Log"
      },
      "A2": {
        "value": "Month: April 2024"
      },
      "A4": {
        "value": "Volunteer"
      },
      "B4": {
        "value": "Program"
      },
      "C4": {
        "value": "Week 1"
      },
      "D4": {
        "value": "Week 2"
      },
      "E4": {
        "value": "Week 3"
      },
      "F4": {
        "value": "Week 4"
      },
      "G4": {
        "value": "Total Hours"
      },
      "H4": {
        "value": "Value ($29.95/hr)"
      },
      "A5": {
        "value": "Angela Torres"
      },
      "B5": {
        "value": "Food Pantry"
      },
      "C5": {
        "value": 4
      },
      "D5": {
        "value": 6
      },
      "E5": {
        "value": 4
      },
      "F5": {
        "value": 5
      },
      "G5": {
        "value": null,
        "formula": "=SUM(C5:F5)"
      },
      "H5": {
        "value": null,
        "formula": "=G5*29.95"
      },
      "A6": {
        "value": "Brian Kowalski"
      },
      "B6": {
        "value": "Tutoring Center"
      },
      "C6": {
        "value": 3
      },
      "D6": {
        "value": 3
      },
      "E6": {
        "value": 3
      },
      "F6": {
        "value": 3
      },
      "G6": {
        "value": null,
        "formula": "=SUM(C6:F6)"
      },
      "H6": {
        "value": null,
        "formula": "=G6*29.95"
      },
      "A7": {
        "value": "Fatima Al-Hassan"
      },
      "B7": {
        "value": "Admin Support"
      },
      "C7": {
        "value": 8
      },
      "D7": {
        "value": 8
      },
      "E7": {
        "value": 6
      },
      "F7": {
        "value": 8
      },
      "G7": {
        "value": null,
        "formula": "=SUM(C7:F7)"
      },
      "H7": {
        "value": null,
        "formula": "=G7*29.95"
      },
      "A8": {
        "value": "Carlos Mendez"
      },
      "B8": {
        "value": "Event Setup"
      },
      "C8": {
        "value": 0
      },
      "D8": {
        "value": 5
      },
      "E8": {
        "value": 0
      },
      "F8": {
        "value": 8
      },
      "G8": {
        "value": null,
        "formula": "=SUM(C8:F8)"
      },
      "H8": {
        "value": null,
        "formula": "=G8*29.95"
      },
      "A10": {
        "value": "Totals"
      },
      "G10": {
        "value": null,
        "formula": "=SUM(G5:G8)"
      },
      "H10": {
        "value": null,
        "formula": "=SUM(H5:H8)"
      }
    },
    "formats": [
      {
        "ids": [
          "A5",
          "A6",
          "A7",
          "A8",
          "B5",
          "B6",
          "B7",
          "B8"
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
          "C5",
          "C6",
          "C7",
          "C8",
          "D5",
          "D6",
          "D7",
          "D8",
          "E5",
          "E6",
          "E7",
          "E8",
          "F5",
          "F6",
          "F7",
          "F8",
          "H5",
          "H6",
          "H7",
          "H8"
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
          "C4",
          "D4",
          "E4",
          "F4",
          "G4",
          "H4"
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
          "G5",
          "G6",
          "G7",
          "G8"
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
          "G10"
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
          "H10"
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
      "C": 16,
      "D": 16,
      "E": 16,
      "F": 16,
      "G": 14,
      "H": 16
    },
    "frozenRows": 4
  },
  {
    "tool": "create_program_budget",
    "label": "program budget",
    "cells": {
      "A1": {
        "value": "Program Budget"
      },
      "A2": {
        "value": "Program: Youth STEM Initiative"
      },
      "A4": {
        "value": "Line Item"
      },
      "B4": {
        "value": "Category"
      },
      "C4": {
        "value": "Budgeted"
      },
      "D4": {
        "value": "Spent"
      },
      "E4": {
        "value": "Remaining"
      },
      "F4": {
        "value": "% Used"
      },
      "A5": {
        "value": "Instructor Salaries"
      },
      "B5": {
        "value": "Personnel"
      },
      "C5": {
        "value": 45000
      },
      "D5": {
        "value": 22500
      },
      "E5": {
        "value": null,
        "formula": "=C5-D5"
      },
      "F5": {
        "value": null,
        "formula": "=D5/C5"
      },
      "A6": {
        "value": "Lab Equipment"
      },
      "B6": {
        "value": "Supplies"
      },
      "C6": {
        "value": 12000
      },
      "D6": {
        "value": 9800
      },
      "E6": {
        "value": null,
        "formula": "=C6-D6"
      },
      "F6": {
        "value": null,
        "formula": "=D6/C6"
      },
      "A7": {
        "value": "Facility Rental"
      },
      "B7": {
        "value": "Occupancy"
      },
      "C7": {
        "value": 8000
      },
      "D7": {
        "value": 4000
      },
      "E7": {
        "value": null,
        "formula": "=C7-D7"
      },
      "F7": {
        "value": null,
        "formula": "=D7/C7"
      },
      "A8": {
        "value": "Student Transportation"
      },
      "B8": {
        "value": "Travel"
      },
      "C8": {
        "value": 5000
      },
      "D8": {
        "value": 3200
      },
      "E8": {
        "value": null,
        "formula": "=C8-D8"
      },
      "F8": {
        "value": null,
        "formula": "=D8/C8"
      },
      "A9": {
        "value": "Marketing & Outreach"
      },
      "B9": {
        "value": "Admin"
      },
      "C9": {
        "value": 3000
      },
      "D9": {
        "value": 1800
      },
      "E9": {
        "value": null,
        "formula": "=C9-D9"
      },
      "F9": {
        "value": null,
        "formula": "=D9/C9"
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
      },
      "F11": {
        "value": null,
        "formula": "=D11/C11"
      }
    },
    "formats": [
      {
        "ids": [
          "A6",
          "B6",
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
          "C8"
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
          "D6",
          "E6",
          "D8",
          "E8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "F6",
          "F8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "percent",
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
          "B9"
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
          "C11",
          "D11",
          "E11"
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
          "D5",
          "D7",
          "D9",
          "E5",
          "E7",
          "E9"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "F5",
          "F7",
          "F9"
        ],
        "format": {
          "numberFormat": "percent",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "F11"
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
      "F": 14
    },
    "frozenRows": 4
  },
  {
    "tool": "create_board_meeting_minutes",
    "label": "board meeting minutes",
    "cells": {
      "A1": {
        "value": "Board Meeting Minutes"
      },
      "A2": {
        "value": "Date: April 18, 2024"
      },
      "A4": {
        "value": "Agenda Item"
      },
      "B4": {
        "value": "Presenter"
      },
      "C4": {
        "value": "Discussion Summary"
      },
      "D4": {
        "value": "Decision"
      },
      "E4": {
        "value": "Action Owner"
      },
      "F4": {
        "value": "Deadline"
      },
      "A5": {
        "value": "FY2024 Financial Review"
      },
      "B5": {
        "value": "Treasurer Kim"
      },
      "C5": {
        "value": "Revenue up 12% YoY"
      },
      "D5": {
        "value": "Approved Q3 budget"
      },
      "E5": {
        "value": "CFO"
      },
      "F5": {
        "value": 45413
      },
      "A6": {
        "value": "New Program Proposal"
      },
      "B6": {
        "value": "Director Ruiz"
      },
      "C6": {
        "value": "After-school coding initiative"
      },
      "D6": {
        "value": "Approved pilot"
      },
      "E6": {
        "value": "Director Ruiz"
      },
      "F6": {
        "value": 45458
      },
      "A7": {
        "value": "Board Recruitment"
      },
      "B7": {
        "value": "Chair Okafor"
      },
      "C7": {
        "value": "Need finance expertise"
      },
      "D7": {
        "value": "Form nominating committee"
      },
      "E7": {
        "value": "Chair Okafor"
      },
      "F7": {
        "value": 45427
      },
      "A8": {
        "value": "Annual Gala Planning"
      },
      "B8": {
        "value": "Dev. Director"
      },
      "C8": {
        "value": "Theme and venue selected"
      },
      "D8": {
        "value": "Budget of $18K approved"
      },
      "E8": {
        "value": "Events Team"
      },
      "F8": {
        "value": 45536
      }
    },
    "formats": [
      {
        "ids": [
          "A6",
          "B6",
          "C6",
          "D6",
          "E6",
          "A8",
          "B8",
          "C8",
          "D8",
          "E8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "F6",
          "F8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A5",
          "A7",
          "B5",
          "B7",
          "C5",
          "C7",
          "D5",
          "D7",
          "E5",
          "E7"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A4",
          "B4",
          "C4",
          "D4",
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
          "F5",
          "F7"
        ],
        "format": {
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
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
      "E": 20,
      "F": 12
    },
    "frozenRows": 4
  },
  {
    "tool": "create_annual_report_data",
    "label": "annual report data",
    "cells": {
      "A1": {
        "value": "Annual Report Data"
      },
      "A2": {
        "value": "Fiscal Year 2023–2024"
      },
      "A4": {
        "value": "Metric"
      },
      "B4": {
        "value": "FY2022"
      },
      "C4": {
        "value": "FY2023"
      },
      "D4": {
        "value": "FY2024"
      },
      "E4": {
        "value": "YoY Growth"
      },
      "A5": {
        "value": "Total Revenue"
      },
      "B5": {
        "value": 520000
      },
      "C5": {
        "value": 610000
      },
      "D5": {
        "value": 715000
      },
      "E5": {
        "value": null,
        "formula": "=(D5-C5)/C5"
      },
      "A6": {
        "value": "People Served"
      },
      "B6": {
        "value": 3200
      },
      "C6": {
        "value": 4100
      },
      "D6": {
        "value": 5500
      },
      "E6": {
        "value": null,
        "formula": "=(D6-C6)/C6"
      },
      "A7": {
        "value": "Volunteer Hours"
      },
      "B7": {
        "value": 8500
      },
      "C7": {
        "value": 10200
      },
      "D7": {
        "value": 12800
      },
      "E7": {
        "value": null,
        "formula": "=(D7-C7)/C7"
      },
      "A8": {
        "value": "Programs Delivered"
      },
      "B8": {
        "value": 12
      },
      "C8": {
        "value": 15
      },
      "D8": {
        "value": 18
      },
      "E8": {
        "value": null,
        "formula": "=(D8-C8)/C8"
      },
      "A9": {
        "value": "Program Expense Ratio"
      },
      "B9": {
        "value": "78%"
      },
      "C9": {
        "value": "81%"
      },
      "D9": {
        "value": "83%"
      },
      "E9": {
        "value": "N/A"
      },
      "A10": {
        "value": "Donor Retention Rate"
      },
      "B10": {
        "value": "62%"
      },
      "C10": {
        "value": "68%"
      },
      "D10": {
        "value": "74%"
      },
      "E10": {
        "value": "N/A"
      }
    },
    "formats": [
      {
        "ids": [
          "A7",
          "A9",
          "B9",
          "C9",
          "D9",
          "E9"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B7",
          "C7",
          "D7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "right",
          "numberFormat": "currency"
        }
      },
      {
        "ids": [
          "E7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "right",
          "numberFormat": "percent"
        }
      },
      {
        "ids": [
          "A6",
          "A8",
          "A10",
          "B10",
          "C10",
          "D10",
          "E10"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "B6",
          "B8",
          "C6",
          "C8",
          "D6",
          "D8"
        ],
        "format": {
          "textAlign": "right",
          "numberFormat": "currency"
        }
      },
      {
        "ids": [
          "E6",
          "E8"
        ],
        "format": {
          "textAlign": "right",
          "numberFormat": "percent"
        }
      },
      {
        "ids": [
          "A5"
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
          "B5",
          "C5",
          "D5"
        ],
        "format": {
          "textAlign": "right",
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          },
          "numberFormat": "currency"
        }
      },
      {
        "ids": [
          "E5"
        ],
        "format": {
          "textAlign": "right",
          "bold": true,
          "bgColor": "#DBEAFE",
          "borders": {
            "top": "1px solid #94A3B8"
          },
          "numberFormat": "percent"
        }
      },
      {
        "ids": [
          "A4",
          "B4",
          "C4",
          "D4",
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
      "E": 20
    },
    "frozenRows": 4
  },
  {
    "tool": "create_in_kind_donation_valuation",
    "label": "in-kind donation valuation",
    "cells": {
      "A1": {
        "value": "In-Kind Donation Valuation"
      },
      "A3": {
        "value": "Donor"
      },
      "B3": {
        "value": "Item/Service"
      },
      "C3": {
        "value": "Quantity"
      },
      "D3": {
        "value": "Fair Market Value"
      },
      "E3": {
        "value": "Total Value"
      },
      "F3": {
        "value": "Date Received"
      },
      "G3": {
        "value": "Acknowledged"
      },
      "A4": {
        "value": "Sunrise Corp"
      },
      "B4": {
        "value": "Office Furniture"
      },
      "C4": {
        "value": 10
      },
      "D4": {
        "value": 350
      },
      "E4": {
        "value": null,
        "formula": "=C4*D4"
      },
      "F4": {
        "value": 46063
      },
      "G4": {
        "value": "Yes"
      },
      "A5": {
        "value": "QuickPrint LLC"
      },
      "B5": {
        "value": "Event Banners & Flyers"
      },
      "C5": {
        "value": 1
      },
      "D5": {
        "value": 1200
      },
      "E5": {
        "value": null,
        "formula": "=C5*D5"
      },
      "F5": {
        "value": 45373
      },
      "G5": {
        "value": "Yes"
      },
      "A6": {
        "value": "Maria Santos, CPA"
      },
      "B6": {
        "value": "Pro Bono Accounting (hrs)"
      },
      "C6": {
        "value": 40
      },
      "D6": {
        "value": 150
      },
      "E6": {
        "value": null,
        "formula": "=C6*D6"
      },
      "F6": {
        "value": 45397
      },
      "G6": {
        "value": "Pending"
      },
      "A7": {
        "value": "Fresh Farms Co-op"
      },
      "B7": {
        "value": "Produce for Food Pantry (lbs)"
      },
      "C7": {
        "value": 500
      },
      "D7": {
        "value": 3
      },
      "E7": {
        "value": null,
        "formula": "=C7*D7"
      },
      "F7": {
        "value": 45383
      },
      "G7": {
        "value": "Yes"
      },
      "A9": {
        "value": "TOTAL IN-KIND VALUE"
      },
      "E9": {
        "value": null,
        "formula": "=SUM(E4:E7)"
      }
    },
    "formats": [
      {
        "ids": [
          "A5",
          "B5",
          "G5",
          "A7",
          "B7",
          "G7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "C5",
          "C7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D5",
          "E5",
          "D7",
          "E7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "F5",
          "F7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A4",
          "A6",
          "B4",
          "B6",
          "G4",
          "G6"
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
          "C4",
          "C6"
        ],
        "format": {
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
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
          "D4",
          "D6",
          "E4",
          "E6"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E9"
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
          "F4",
          "F6"
        ],
        "format": {
          "numberFormat": "date",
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
      "C": 14,
      "D": 16,
      "E": 16,
      "F": 12,
      "G": 20
    },
    "frozenRows": 3
  }
];
