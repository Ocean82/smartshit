// Category: Small Business: Operations & HR. Edit as data — no logic here.
import type { TemplateSpec } from './types';

export const smallBusinessOpsTemplates: TemplateSpec[] = [
  {
    "tool": "create_employee_schedule",
    "label": "employee schedule",
    "cells": {
      "A1": {
        "value": "Employee Schedule"
      },
      "A2": {
        "value": "Week of: __________"
      },
      "A4": {
        "value": "Employee"
      },
      "B4": {
        "value": "Monday"
      },
      "C4": {
        "value": "Tuesday"
      },
      "D4": {
        "value": "Wednesday"
      },
      "E4": {
        "value": "Thursday"
      },
      "F4": {
        "value": "Friday"
      },
      "G4": {
        "value": "Total Hours"
      },
      "A5": {
        "value": "Sarah Mitchell"
      },
      "B5": {
        "value": "9am–5pm"
      },
      "C5": {
        "value": "9am–5pm"
      },
      "D5": {
        "value": "Off"
      },
      "E5": {
        "value": "9am–5pm"
      },
      "F5": {
        "value": "9am–5pm"
      },
      "G5": {
        "value": 32
      },
      "A6": {
        "value": "James Rivera"
      },
      "B6": {
        "value": "10am–6pm"
      },
      "C6": {
        "value": "10am–6pm"
      },
      "D6": {
        "value": "10am–6pm"
      },
      "E6": {
        "value": "10am–6pm"
      },
      "F6": {
        "value": "Off"
      },
      "G6": {
        "value": 32
      },
      "A7": {
        "value": "Priya Patel"
      },
      "B7": {
        "value": "8am–4pm"
      },
      "C7": {
        "value": "8am–4pm"
      },
      "D7": {
        "value": "8am–4pm"
      },
      "E7": {
        "value": "8am–4pm"
      },
      "F7": {
        "value": "8am–4pm"
      },
      "G7": {
        "value": 40
      },
      "A8": {
        "value": "Marcus Lee"
      },
      "B8": {
        "value": "Off"
      },
      "C8": {
        "value": "12pm–8pm"
      },
      "D8": {
        "value": "12pm–8pm"
      },
      "E8": {
        "value": "12pm–8pm"
      },
      "F8": {
        "value": "12pm–8pm"
      },
      "G8": {
        "value": 32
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
          "F6",
          "A8",
          "B8",
          "C8",
          "D8",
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
          "G6",
          "G8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "number-int",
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
          "C4",
          "D4",
          "E4",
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
          "G5",
          "G7"
        ],
        "format": {
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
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
      "F": 20,
      "G": 14
    },
    "frozenRows": 4
  },
  {
    "tool": "create_pto_tracker",
    "label": "pto tracker",
    "cells": {
      "A1": {
        "value": "PTO Tracker"
      },
      "A2": {
        "value": "Year: 2024"
      },
      "A4": {
        "value": "Employee"
      },
      "B4": {
        "value": "Total Days"
      },
      "C4": {
        "value": "Used"
      },
      "D4": {
        "value": "Pending"
      },
      "E4": {
        "value": "Remaining"
      },
      "F4": {
        "value": "Last Request"
      },
      "A5": {
        "value": "Sarah Mitchell"
      },
      "B5": {
        "value": 20
      },
      "C5": {
        "value": 8
      },
      "D5": {
        "value": 3
      },
      "E5": {
        "value": null,
        "formula": "=B5-C5-D5"
      },
      "F5": {
        "value": 45366
      },
      "A6": {
        "value": "James Rivera"
      },
      "B6": {
        "value": 15
      },
      "C6": {
        "value": 5
      },
      "D6": {
        "value": 0
      },
      "E6": {
        "value": null,
        "formula": "=B6-C6-D6"
      },
      "F6": {
        "value": 46073
      },
      "A7": {
        "value": "Priya Patel"
      },
      "B7": {
        "value": 20
      },
      "C7": {
        "value": 12
      },
      "D7": {
        "value": 2
      },
      "E7": {
        "value": null,
        "formula": "=B7-C7-D7"
      },
      "F7": {
        "value": 45383
      },
      "A8": {
        "value": "Marcus Lee"
      },
      "B8": {
        "value": 18
      },
      "C8": {
        "value": 3
      },
      "D8": {
        "value": 5
      },
      "E8": {
        "value": null,
        "formula": "=B8-C8-D8"
      },
      "F8": {
        "value": 45392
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
          "F6",
          "F8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "right",
          "numberFormat": "date"
        }
      },
      {
        "ids": [
          "B6",
          "B8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "number-int",
          "textAlign": "right"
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
          "numberFormat": "currency",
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
          "F5",
          "F7"
        ],
        "format": {
          "textAlign": "right",
          "numberFormat": "date"
        }
      },
      {
        "ids": [
          "A4",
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
          "B5",
          "B7"
        ],
        "format": {
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B4",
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
          "C5",
          "C7",
          "D5",
          "D7",
          "E5",
          "E7"
        ],
        "format": {
          "numberFormat": "currency",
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
      "B": 14,
      "C": 16,
      "D": 16,
      "E": 16,
      "F": 20
    },
    "frozenRows": 4
  },
  {
    "tool": "create_hiring_pipeline",
    "label": "hiring pipeline",
    "cells": {
      "A1": {
        "value": "Hiring Pipeline"
      },
      "A3": {
        "value": "Candidate"
      },
      "B3": {
        "value": "Role"
      },
      "C3": {
        "value": "Stage"
      },
      "D3": {
        "value": "Applied"
      },
      "E3": {
        "value": "Recruiter"
      },
      "F3": {
        "value": "Rating"
      },
      "G3": {
        "value": "Next Step"
      },
      "A4": {
        "value": "Emily Zhang"
      },
      "B4": {
        "value": "Frontend Engineer"
      },
      "C4": {
        "value": "Technical Interview"
      },
      "D4": {
        "value": 45352
      },
      "E4": {
        "value": "Dana Ross"
      },
      "F4": {
        "value": 4
      },
      "G4": {
        "value": "Panel Review"
      },
      "A5": {
        "value": "Kevin Okafor"
      },
      "B5": {
        "value": "Product Manager"
      },
      "C5": {
        "value": "Phone Screen"
      },
      "D5": {
        "value": 45361
      },
      "E5": {
        "value": "Dana Ross"
      },
      "F5": {
        "value": 3
      },
      "G5": {
        "value": "Schedule On-site"
      },
      "A6": {
        "value": "Laura Chen"
      },
      "B6": {
        "value": "UX Designer"
      },
      "C6": {
        "value": "Offer Sent"
      },
      "D6": {
        "value": 46068
      },
      "E6": {
        "value": "Tom Baker"
      },
      "F6": {
        "value": 5
      },
      "G6": {
        "value": "Awaiting Response"
      },
      "A7": {
        "value": "Andre Williams"
      },
      "B7": {
        "value": "DevOps Engineer"
      },
      "C7": {
        "value": "Resume Review"
      },
      "D7": {
        "value": 45369
      },
      "E7": {
        "value": "Tom Baker"
      },
      "F7": {
        "value": 3
      },
      "G7": {
        "value": "Phone Screen"
      }
    },
    "formats": [
      {
        "ids": [
          "A5",
          "B5",
          "C5",
          "E5",
          "G5",
          "A7",
          "B7",
          "C7",
          "E7",
          "G7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "D5",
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
          "F5",
          "F7"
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
          "A6",
          "B4",
          "B6",
          "C4",
          "C6",
          "E4",
          "E6",
          "G4",
          "G6"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A3",
          "B3",
          "C3",
          "E3",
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
          "D4",
          "D6"
        ],
        "format": {
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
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
          "F4",
          "F6"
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
      "B": 20,
      "C": 20,
      "D": 12,
      "E": 20,
      "F": 14,
      "G": 20
    },
    "frozenRows": 3
  },
  {
    "tool": "create_vendor_manager",
    "label": "vendor manager",
    "cells": {
      "A1": {
        "value": "Vendor Manager"
      },
      "A3": {
        "value": "Vendor"
      },
      "B3": {
        "value": "Category"
      },
      "C3": {
        "value": "Contact"
      },
      "D3": {
        "value": "Contract End"
      },
      "E3": {
        "value": "Monthly Cost"
      },
      "F3": {
        "value": "Rating"
      },
      "G3": {
        "value": "Status"
      },
      "A4": {
        "value": "CloudHost Pro"
      },
      "B4": {
        "value": "Infrastructure"
      },
      "C4": {
        "value": "alex@cloudhost.io"
      },
      "D4": {
        "value": 45657
      },
      "E4": {
        "value": 450
      },
      "F4": {
        "value": 5
      },
      "G4": {
        "value": "Active"
      },
      "A5": {
        "value": "PaperStream Inc"
      },
      "B5": {
        "value": "Office Supplies"
      },
      "C5": {
        "value": "orders@paperstream.com"
      },
      "D5": {
        "value": 45473
      },
      "E5": {
        "value": 120
      },
      "F5": {
        "value": 3
      },
      "G5": {
        "value": "Renewal Due"
      },
      "A6": {
        "value": "SafeGuard Security"
      },
      "B6": {
        "value": "Security"
      },
      "C6": {
        "value": "support@safeguard.co"
      },
      "D6": {
        "value": 45731
      },
      "E6": {
        "value": 200
      },
      "F6": {
        "value": 4
      },
      "G6": {
        "value": "Active"
      },
      "A7": {
        "value": "QuickShip Logistics"
      },
      "B7": {
        "value": "Shipping"
      },
      "C7": {
        "value": "biz@quickship.net"
      },
      "D7": {
        "value": 45536
      },
      "E7": {
        "value": 800
      },
      "F7": {
        "value": 4
      },
      "G7": {
        "value": "Active"
      },
      "A9": {
        "value": "TOTAL MONTHLY"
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
          "C5",
          "G5",
          "A7",
          "B7",
          "C7",
          "G7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "D5",
          "D7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "right",
          "numberFormat": "date"
        }
      },
      {
        "ids": [
          "E5",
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
          "numberFormat": "number-int",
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
          "G4",
          "G6"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "D4",
          "D6"
        ],
        "format": {
          "textAlign": "right",
          "numberFormat": "date"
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
          "C3",
          "D3",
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
          "F4",
          "F6"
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
      "B": 20,
      "C": 20,
      "D": 20,
      "E": 16,
      "F": 14,
      "G": 20
    },
    "frozenRows": 3
  },
  {
    "tool": "create_inventory_reorder",
    "label": "inventory reorder",
    "cells": {
      "A1": {
        "value": "Inventory Reorder Planner"
      },
      "A3": {
        "value": "SKU"
      },
      "B3": {
        "value": "Product"
      },
      "C3": {
        "value": "On Hand"
      },
      "D3": {
        "value": "Reorder Point"
      },
      "E3": {
        "value": "Order Qty"
      },
      "F3": {
        "value": "Unit Cost"
      },
      "G3": {
        "value": "Order Total"
      },
      "H3": {
        "value": "Status"
      },
      "A4": {
        "value": "SKU-1001"
      },
      "B4": {
        "value": "Toner Cartridge"
      },
      "C4": {
        "value": 8
      },
      "D4": {
        "value": 10
      },
      "E4": {
        "value": 24
      },
      "F4": {
        "value": 32
      },
      "G4": {
        "value": null,
        "formula": "=E4*F4"
      },
      "H4": {
        "value": "Reorder"
      },
      "A5": {
        "value": "SKU-1002"
      },
      "B5": {
        "value": "Copy Paper (Ream)"
      },
      "C5": {
        "value": 45
      },
      "D5": {
        "value": 20
      },
      "E5": {
        "value": 0
      },
      "F5": {
        "value": 6
      },
      "G5": {
        "value": null,
        "formula": "=E5*F5"
      },
      "H5": {
        "value": "In Stock"
      },
      "A6": {
        "value": "SKU-1003"
      },
      "B6": {
        "value": "Bubble Mailers (50pk)"
      },
      "C6": {
        "value": 3
      },
      "D6": {
        "value": 5
      },
      "E6": {
        "value": 10
      },
      "F6": {
        "value": 18
      },
      "G6": {
        "value": null,
        "formula": "=E6*F6"
      },
      "H6": {
        "value": "Reorder"
      },
      "A7": {
        "value": "SKU-1004"
      },
      "B7": {
        "value": "Desk Lamp LED"
      },
      "C7": {
        "value": 2
      },
      "D7": {
        "value": 4
      },
      "E7": {
        "value": 6
      },
      "F7": {
        "value": 45
      },
      "G7": {
        "value": null,
        "formula": "=E7*F7"
      },
      "H7": {
        "value": "Critical"
      },
      "A9": {
        "value": "TOTAL ORDER COST"
      },
      "G9": {
        "value": null,
        "formula": "=SUM(G4:G7)"
      }
    },
    "formats": [
      {
        "ids": [
          "A5",
          "B5",
          "H5",
          "A7",
          "B7",
          "H7"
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
          "F5",
          "G5",
          "C7",
          "D7",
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
          "E5",
          "E7"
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
          "A6",
          "B4",
          "B6",
          "H4",
          "H6"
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
          "H3"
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
          "E4",
          "E6"
        ],
        "format": {
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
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
      "E": 14,
      "F": 16,
      "G": 16,
      "H": 20
    },
    "frozenRows": 3
  },
  {
    "tool": "create_meeting_agenda",
    "label": "meeting agenda",
    "cells": {
      "A1": {
        "value": "Meeting Agenda"
      },
      "A2": {
        "value": "Date: __________"
      },
      "A4": {
        "value": "Time"
      },
      "B4": {
        "value": "Topic"
      },
      "C4": {
        "value": "Presenter"
      },
      "D4": {
        "value": "Duration (min)"
      },
      "E4": {
        "value": "Notes"
      },
      "A5": {
        "value": "9:00 AM"
      },
      "B5": {
        "value": "Welcome & Announcements"
      },
      "C5": {
        "value": "Manager"
      },
      "D5": {
        "value": 5
      },
      "E5": {
        "value": "Team updates"
      },
      "A6": {
        "value": "9:05 AM"
      },
      "B6": {
        "value": "Q2 Revenue Review"
      },
      "C6": {
        "value": "Finance Lead"
      },
      "D6": {
        "value": 15
      },
      "E6": {
        "value": "Dashboard walkthrough"
      },
      "A7": {
        "value": "9:20 AM"
      },
      "B7": {
        "value": "Product Roadmap Update"
      },
      "C7": {
        "value": "Product Manager"
      },
      "D7": {
        "value": 20
      },
      "E7": {
        "value": "New feature timeline"
      },
      "A8": {
        "value": "9:40 AM"
      },
      "B8": {
        "value": "Hiring Status & Needs"
      },
      "C8": {
        "value": "HR Lead"
      },
      "D8": {
        "value": 10
      },
      "E8": {
        "value": "Open positions review"
      },
      "A9": {
        "value": "9:50 AM"
      },
      "B9": {
        "value": "Action Items & Wrap-Up"
      },
      "C9": {
        "value": "All"
      },
      "D9": {
        "value": 10
      },
      "E9": {
        "value": "Assign follow-ups"
      },
      "A11": {
        "value": "TOTAL DURATION"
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
          "B6",
          "C6",
          "E6",
          "A8",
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
          "numberFormat": "number-int",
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
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D11"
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
      "D": 14,
      "E": 20
    },
    "frozenRows": 4
  },
  {
    "tool": "create_performance_review",
    "label": "performance review",
    "cells": {
      "A1": {
        "value": "Performance Review"
      },
      "A2": {
        "value": "Review Period: Q1 2024"
      },
      "A4": {
        "value": "Employee"
      },
      "B4": {
        "value": "Department"
      },
      "C4": {
        "value": "Goals Met"
      },
      "D4": {
        "value": "Quality (1-5)"
      },
      "E4": {
        "value": "Communication (1-5)"
      },
      "F4": {
        "value": "Initiative (1-5)"
      },
      "G4": {
        "value": "Overall Score"
      },
      "A5": {
        "value": "Sarah Mitchell"
      },
      "B5": {
        "value": "Engineering"
      },
      "C5": {
        "value": "4/5"
      },
      "D5": {
        "value": 5
      },
      "E5": {
        "value": 4
      },
      "F5": {
        "value": 4
      },
      "G5": {
        "value": null,
        "formula": "=(D5+E5+F5)/3"
      },
      "A6": {
        "value": "James Rivera"
      },
      "B6": {
        "value": "Marketing"
      },
      "C6": {
        "value": "3/5"
      },
      "D6": {
        "value": 4
      },
      "E6": {
        "value": 5
      },
      "F6": {
        "value": 3
      },
      "G6": {
        "value": null,
        "formula": "=(D6+E6+F6)/3"
      },
      "A7": {
        "value": "Priya Patel"
      },
      "B7": {
        "value": "Operations"
      },
      "C7": {
        "value": "5/5"
      },
      "D7": {
        "value": 5
      },
      "E7": {
        "value": 5
      },
      "F7": {
        "value": 5
      },
      "G7": {
        "value": null,
        "formula": "=(D7+E7+F7)/3"
      },
      "A8": {
        "value": "Marcus Lee"
      },
      "B8": {
        "value": "Sales"
      },
      "C8": {
        "value": "3/5"
      },
      "D8": {
        "value": 3
      },
      "E8": {
        "value": 4
      },
      "F8": {
        "value": 4
      },
      "G8": {
        "value": null,
        "formula": "=(D8+E8+F8)/3"
      },
      "A10": {
        "value": "TEAM AVERAGE"
      },
      "G10": {
        "value": null,
        "formula": "=AVERAGE(G5:G8)"
      }
    },
    "formats": [
      {
        "ids": [
          "A6",
          "B6",
          "C6",
          "A8",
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
          "D6",
          "E6",
          "F6",
          "D8",
          "E8",
          "F8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "G6",
          "G8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A5",
          "A7",
          "A10",
          "B5",
          "B7",
          "C5",
          "C7"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "A4",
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
          "D5",
          "D7",
          "E5",
          "E7",
          "F5",
          "F7"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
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
          "G5",
          "G7",
          "G10"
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
      "E": 16,
      "F": 16,
      "G": 14
    },
    "frozenRows": 4
  },
  {
    "tool": "create_onboarding_checklist",
    "label": "onboarding checklist",
    "cells": {
      "A1": {
        "value": "Onboarding Checklist"
      },
      "A2": {
        "value": "New Hire: __________"
      },
      "A4": {
        "value": "Task"
      },
      "B4": {
        "value": "Category"
      },
      "C4": {
        "value": "Owner"
      },
      "D4": {
        "value": "Due By"
      },
      "E4": {
        "value": "Status"
      },
      "A5": {
        "value": "Send offer letter"
      },
      "B5": {
        "value": "Pre-boarding"
      },
      "C5": {
        "value": "HR"
      },
      "D5": {
        "value": "Day -7"
      },
      "E5": {
        "value": "Done"
      },
      "A6": {
        "value": "Set up workstation"
      },
      "B6": {
        "value": "IT Setup"
      },
      "C6": {
        "value": "IT"
      },
      "D6": {
        "value": "Day -1"
      },
      "E6": {
        "value": "Done"
      },
      "A7": {
        "value": "Orientation meeting"
      },
      "B7": {
        "value": "Day 1"
      },
      "C7": {
        "value": "HR"
      },
      "D7": {
        "value": "Day 1"
      },
      "E7": {
        "value": "Pending"
      },
      "A8": {
        "value": "Benefits enrollment"
      },
      "B8": {
        "value": "Admin"
      },
      "C8": {
        "value": "HR"
      },
      "D8": {
        "value": "Week 1"
      },
      "E8": {
        "value": "Pending"
      },
      "A9": {
        "value": "Assign mentor"
      },
      "B9": {
        "value": "Team Integration"
      },
      "C9": {
        "value": "Manager"
      },
      "D9": {
        "value": "Day 1"
      },
      "E9": {
        "value": "Pending"
      },
      "A10": {
        "value": "30-day check-in"
      },
      "B10": {
        "value": "Follow-up"
      },
      "C10": {
        "value": "Manager"
      },
      "D10": {
        "value": "Day 30"
      },
      "E10": {
        "value": "Not Started"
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
          "E8",
          "A10",
          "B10",
          "C10",
          "D10",
          "E10"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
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
          "D9",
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
    "tool": "create_inventory_tracker",
    "label": "inventory tracker",
    "cells": {
      "A1": {
        "value": "Inventory Tracker"
      },
      "A2": {
        "value": "Stock valuation by SKU — for reorder planning use the Inventory Reorder Planner"
      },
      "A3": {
        "value": "SKU"
      },
      "B3": {
        "value": "Item"
      },
      "C3": {
        "value": "Category"
      },
      "D3": {
        "value": "Unit Cost"
      },
      "E3": {
        "value": "Qty On Hand"
      },
      "F3": {
        "value": "Inventory Value"
      },
      "G3": {
        "value": "Supplier"
      },
      "H3": {
        "value": "Last Counted"
      },
      "A4": {
        "value": "WID-001"
      },
      "B4": {
        "value": "Widget Pro"
      },
      "C4": {
        "value": "Hardware"
      },
      "D4": {
        "value": 12.5
      },
      "E4": {
        "value": 150
      },
      "F4": {
        "value": null,
        "formula": "=D4*E4"
      },
      "G4": {
        "value": "Acme Supply"
      },
      "H4": {
        "value": 46357
      },
      "A5": {
        "value": "CLD-002"
      },
      "B5": {
        "value": "Cloud Suite (licenses)"
      },
      "C5": {
        "value": "Subscription"
      },
      "D5": {
        "value": 2
      },
      "E5": {
        "value": 320
      },
      "F5": {
        "value": null,
        "formula": "=D5*E5"
      },
      "G5": {
        "value": "Cloudhost"
      },
      "H5": {
        "value": 46357
      },
      "A6": {
        "value": "DAT-003"
      },
      "B6": {
        "value": "Data Pack"
      },
      "C6": {
        "value": "Digital"
      },
      "D6": {
        "value": 8
      },
      "E6": {
        "value": 200
      },
      "F6": {
        "value": null,
        "formula": "=D6*E6"
      },
      "G6": {
        "value": "Internal"
      },
      "H6": {
        "value": 46354
      },
      "A7": {
        "value": "PRE-004"
      },
      "B7": {
        "value": "Premium Plan"
      },
      "C7": {
        "value": "Subscription"
      },
      "D7": {
        "value": 2
      },
      "E7": {
        "value": 85
      },
      "F7": {
        "value": null,
        "formula": "=D7*E7"
      },
      "G7": {
        "value": "Billing dept"
      },
      "H7": {
        "value": 46361
      },
      "A8": {
        "value": "LAN-005"
      },
      "B8": {
        "value": "Onsite Support Hours"
      },
      "C8": {
        "value": "Service"
      },
      "D8": {
        "value": 45
      },
      "E8": {
        "value": 24
      },
      "F8": {
        "value": null,
        "formula": "=D8*E8"
      },
      "G8": {
        "value": "FieldOps"
      },
      "H8": {
        "value": 46356
      },
      "A9": {
        "value": "Total Inventory Value"
      },
      "F9": {
        "value": null,
        "formula": "=SUM(F4:F8)"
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
          "C5",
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
          "A7",
          "B7",
          "C7",
          "D7",
          "E7",
          "F7",
          "G7",
          "H7"
        ],
        "format": {
          "bgColor": "#F8FAFC"
        }
      },
      {
        "ids": [
          "D4",
          "D5",
          "D6",
          "D7",
          "D8"
        ],
        "format": {
          "fontColor": "#1D4ED8",
          "bgColor": "#EFF6FF"
        }
      },
      {
        "ids": [
          "E4",
          "E5",
          "E6",
          "E7",
          "E8"
        ],
        "format": {
          "fontColor": "#1D4ED8",
          "bgColor": "#EFF6FF"
        }
      },
      {
        "ids": [
          "D4",
          "D5",
          "D6",
          "D7",
          "D8"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E4",
          "E5",
          "E6",
          "E7",
          "E8"
        ],
        "format": {
          "numberFormat": "number-int",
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
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "H4",
          "H5",
          "H6",
          "H7",
          "H8"
        ],
        "format": {
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A9",
          "F9"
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
      "A": 12,
      "B": 26,
      "C": 16,
      "D": 13,
      "E": 14,
      "F": 17,
      "G": 18,
      "H": 13
    },
    "frozenRows": 3
  }
];
