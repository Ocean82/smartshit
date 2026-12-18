// Category: Legal & Compliance. Edit as data — no logic here.
import type { TemplateSpec } from './types';

export const legalComplianceTemplates: TemplateSpec[] = [
  {
    "tool": "create_contract_renewal_calendar",
    "label": "contract renewal calendar",
    "cells": {
      "A1": {
        "value": "Contract Renewal Calendar"
      },
      "A2": {
        "value": "Year: 2024"
      },
      "A4": {
        "value": "Contract"
      },
      "B4": {
        "value": "Vendor/Party"
      },
      "C4": {
        "value": "Start Date"
      },
      "D4": {
        "value": "End Date"
      },
      "E4": {
        "value": "Annual Value"
      },
      "F4": {
        "value": "Notice Period (Days)"
      },
      "G4": {
        "value": "Auto-Renew"
      },
      "H4": {
        "value": "Status"
      },
      "A5": {
        "value": "Cloud Hosting Agreement"
      },
      "B5": {
        "value": "AWS Inc."
      },
      "C5": {
        "value": 45017
      },
      "D5": {
        "value": 45382
      },
      "E5": {
        "value": 54000
      },
      "F5": {
        "value": 60
      },
      "G5": {
        "value": "Yes"
      },
      "H5": {
        "value": "Renewed"
      },
      "A6": {
        "value": "Office Lease"
      },
      "B6": {
        "value": "Meridian Properties"
      },
      "C6": {
        "value": 44562
      },
      "D6": {
        "value": 45657
      },
      "E6": {
        "value": 96000
      },
      "F6": {
        "value": 90
      },
      "G6": {
        "value": "No"
      },
      "H6": {
        "value": "Expiring Soon"
      },
      "A7": {
        "value": "Legal Retainer"
      },
      "B7": {
        "value": "Whitfield & Associates LLP"
      },
      "C7": {
        "value": 46023
      },
      "D7": {
        "value": 45657
      },
      "E7": {
        "value": 36000
      },
      "F7": {
        "value": 30
      },
      "G7": {
        "value": "Yes"
      },
      "H7": {
        "value": "Active"
      },
      "A8": {
        "value": "SaaS License (CRM)"
      },
      "B8": {
        "value": "Salesforce"
      },
      "C8": {
        "value": 45108
      },
      "D8": {
        "value": 45473
      },
      "E8": {
        "value": 18000
      },
      "F8": {
        "value": 45
      },
      "G8": {
        "value": "Yes"
      },
      "H8": {
        "value": "Review Pending"
      },
      "A10": {
        "value": "TOTAL ANNUAL VALUE"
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
          "B6",
          "G6",
          "H6",
          "A8",
          "B8",
          "G8",
          "H8"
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
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E6",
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
          "G5",
          "G7",
          "H5",
          "H7"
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
          "A4",
          "B4",
          "G4",
          "H4"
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
          "numberFormat": "date",
          "textAlign": "right"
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
          "E10"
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
          "F5",
          "F7"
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
      "C": 12,
      "D": 12,
      "E": 16,
      "F": 14,
      "G": 20,
      "H": 20
    },
    "frozenRows": 4
  },
  {
    "tool": "create_legal_matter_tracker",
    "label": "legal matter tracker",
    "cells": {
      "A1": {
        "value": "Legal Matter Tracker"
      },
      "A3": {
        "value": "Matter ID"
      },
      "B3": {
        "value": "Matter Name"
      },
      "C3": {
        "value": "Type"
      },
      "D3": {
        "value": "Assigned Attorney"
      },
      "E3": {
        "value": "Status"
      },
      "F3": {
        "value": "Date Opened"
      },
      "G3": {
        "value": "Estimated Cost"
      },
      "H3": {
        "value": "Priority"
      },
      "A4": {
        "value": "LM-2024-001"
      },
      "B4": {
        "value": "Smith v. Acme Corp"
      },
      "C4": {
        "value": "Litigation"
      },
      "D4": {
        "value": "J. Whitfield"
      },
      "E4": {
        "value": "Discovery"
      },
      "F4": {
        "value": 46037
      },
      "G4": {
        "value": 75000
      },
      "H4": {
        "value": "High"
      },
      "A5": {
        "value": "LM-2024-002"
      },
      "B5": {
        "value": "Series B Financing"
      },
      "C5": {
        "value": "Corporate"
      },
      "D5": {
        "value": "M. Patel"
      },
      "E5": {
        "value": "Drafting"
      },
      "F5": {
        "value": 46054
      },
      "G5": {
        "value": 45000
      },
      "H5": {
        "value": "High"
      },
      "A6": {
        "value": "LM-2024-003"
      },
      "B6": {
        "value": "Patent Application #4892"
      },
      "C6": {
        "value": "IP"
      },
      "D6": {
        "value": "R. Tanaka"
      },
      "E6": {
        "value": "Filed"
      },
      "F6": {
        "value": 46073
      },
      "G6": {
        "value": 15000
      },
      "H6": {
        "value": "Medium"
      },
      "A7": {
        "value": "LM-2024-004"
      },
      "B7": {
        "value": "Employee Dispute - HR Claim"
      },
      "C7": {
        "value": "Employment"
      },
      "D7": {
        "value": "J. Whitfield"
      },
      "E7": {
        "value": "Mediation"
      },
      "F7": {
        "value": 45356
      },
      "G7": {
        "value": 25000
      },
      "H7": {
        "value": "Medium"
      },
      "A9": {
        "value": "TOTAL ESTIMATED COST"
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
          "C5",
          "D5",
          "E5",
          "H5",
          "A7",
          "B7",
          "C7",
          "D7",
          "E7",
          "H7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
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
          "G5",
          "G7"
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
          "G4",
          "G6"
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
          "B4",
          "B6",
          "C4",
          "C6",
          "D4",
          "D6",
          "E4",
          "E6",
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
          "C3",
          "D3",
          "E3",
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
      "C": 20,
      "D": 20,
      "E": 20,
      "F": 12,
      "G": 16,
      "H": 20
    },
    "frozenRows": 3
  },
  {
    "tool": "create_compliance_audit_checklist",
    "label": "compliance audit checklist",
    "cells": {
      "A1": {
        "value": "Compliance Audit Checklist"
      },
      "A2": {
        "value": "Audit Period: Q1 2024"
      },
      "A4": {
        "value": "Control Area"
      },
      "B4": {
        "value": "Requirement"
      },
      "C4": {
        "value": "Framework"
      },
      "D4": {
        "value": "Owner"
      },
      "E4": {
        "value": "Evidence"
      },
      "F4": {
        "value": "Status"
      },
      "G4": {
        "value": "Last Reviewed"
      },
      "A5": {
        "value": "Data Privacy"
      },
      "B5": {
        "value": "Customer consent records maintained"
      },
      "C5": {
        "value": "GDPR Art. 7"
      },
      "D5": {
        "value": "DPO"
      },
      "E5": {
        "value": "Consent DB export"
      },
      "F5": {
        "value": "Compliant"
      },
      "G5": {
        "value": 45352
      },
      "A6": {
        "value": "Access Control"
      },
      "B6": {
        "value": "Quarterly access reviews completed"
      },
      "C6": {
        "value": "SOC 2 CC6.1"
      },
      "D6": {
        "value": "IT Security"
      },
      "E6": {
        "value": "Access review log"
      },
      "F6": {
        "value": "Compliant"
      },
      "G6": {
        "value": 46068
      },
      "A7": {
        "value": "Financial Reporting"
      },
      "B7": {
        "value": "Revenue recognition policy documented"
      },
      "C7": {
        "value": "ASC 606"
      },
      "D7": {
        "value": "Controller"
      },
      "E7": {
        "value": "Policy document v3.1"
      },
      "F7": {
        "value": "Non-Compliant"
      },
      "G7": {
        "value": 46042
      },
      "A8": {
        "value": "Incident Response"
      },
      "B8": {
        "value": "IR plan tested within last 12 months"
      },
      "C8": {
        "value": "SOC 2 CC7.4"
      },
      "D8": {
        "value": "CISO"
      },
      "E8": {
        "value": "Tabletop exercise report"
      },
      "F8": {
        "value": "Compliant"
      },
      "G8": {
        "value": 45361
      },
      "A9": {
        "value": "Vendor Risk"
      },
      "B9": {
        "value": "Third-party risk assessments current"
      },
      "C9": {
        "value": "SOC 2 CC9.2"
      },
      "D9": {
        "value": "Procurement"
      },
      "E9": {
        "value": "Vendor questionnaires"
      },
      "F9": {
        "value": "In Progress"
      },
      "G9": {
        "value": 46081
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
          "textAlign": "right",
          "numberFormat": "date"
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
          "E9",
          "F5",
          "F7",
          "F9"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "G5",
          "G7",
          "G9"
        ],
        "format": {
          "textAlign": "right",
          "numberFormat": "date"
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
          "G4"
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
      "E": 20,
      "F": 20,
      "G": 20
    },
    "frozenRows": 4
  },
  {
    "tool": "create_nda_log",
    "label": "nda log",
    "cells": {
      "A1": {
        "value": "NDA Log"
      },
      "A3": {
        "value": "NDA ID"
      },
      "B3": {
        "value": "Counterparty"
      },
      "C3": {
        "value": "Type"
      },
      "D3": {
        "value": "Effective Date"
      },
      "E3": {
        "value": "Expiration Date"
      },
      "F3": {
        "value": "Scope"
      },
      "G3": {
        "value": "Signed By"
      },
      "H3": {
        "value": "Status"
      },
      "A4": {
        "value": "NDA-2024-001"
      },
      "B4": {
        "value": "TechVentures Capital"
      },
      "C4": {
        "value": "Mutual"
      },
      "D4": {
        "value": 46032
      },
      "E4": {
        "value": 46032
      },
      "F4": {
        "value": "Due diligence — Series B"
      },
      "G4": {
        "value": "CEO"
      },
      "H4": {
        "value": "Active"
      },
      "A5": {
        "value": "NDA-2024-002"
      },
      "B5": {
        "value": "DataSync Solutions"
      },
      "C5": {
        "value": "One-Way"
      },
      "D5": {
        "value": 46058
      },
      "E5": {
        "value": 45693
      },
      "F5": {
        "value": "API integration partnership"
      },
      "G5": {
        "value": "CTO"
      },
      "H5": {
        "value": "Active"
      },
      "A6": {
        "value": "NDA-2024-003"
      },
      "B6": {
        "value": "Johnson & Keller LLC"
      },
      "C6": {
        "value": "Mutual"
      },
      "D6": {
        "value": 45352
      },
      "E6": {
        "value": 46447
      },
      "F6": {
        "value": "M&A exploration"
      },
      "G6": {
        "value": "CEO"
      },
      "H6": {
        "value": "Active"
      },
      "A7": {
        "value": "NDA-2023-018"
      },
      "B7": {
        "value": "CloudFirst Inc."
      },
      "C7": {
        "value": "One-Way"
      },
      "D7": {
        "value": 45092
      },
      "E7": {
        "value": 45458
      },
      "F7": {
        "value": "Vendor evaluation"
      },
      "G7": {
        "value": "VP Engineering"
      },
      "H7": {
        "value": "Expiring Soon"
      }
    },
    "formats": [
      {
        "ids": [
          "A5",
          "B5",
          "C5",
          "F5",
          "G5",
          "H5",
          "A7",
          "B7",
          "C7",
          "F7",
          "G7",
          "H7"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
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
          "C4",
          "C6",
          "F4",
          "F6",
          "G4",
          "G6",
          "H4",
          "H6"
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
          "F3",
          "G3",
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
          "D4",
          "D6",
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
      "E": 12,
      "F": 20,
      "G": 20,
      "H": 20
    },
    "frozenRows": 3
  },
  {
    "tool": "create_insurance_policy_tracker",
    "label": "insurance policy tracker",
    "cells": {
      "A1": {
        "value": "Insurance Policy Tracker"
      },
      "A3": {
        "value": "Policy Type"
      },
      "B3": {
        "value": "Carrier"
      },
      "C3": {
        "value": "Policy Number"
      },
      "D3": {
        "value": "Coverage Limit"
      },
      "E3": {
        "value": "Annual Premium"
      },
      "F3": {
        "value": "Effective Date"
      },
      "G3": {
        "value": "Renewal Date"
      },
      "H3": {
        "value": "Status"
      },
      "A4": {
        "value": "General Liability"
      },
      "B4": {
        "value": "Hartford Insurance"
      },
      "C4": {
        "value": "GL-9928451"
      },
      "D4": {
        "value": 2000000
      },
      "E4": {
        "value": 4800
      },
      "F4": {
        "value": 46023
      },
      "G4": {
        "value": 45658
      },
      "H4": {
        "value": "Active"
      },
      "A5": {
        "value": "Professional Liability (E&O)"
      },
      "B5": {
        "value": "Chubb Ltd."
      },
      "C5": {
        "value": "PL-7741209"
      },
      "D5": {
        "value": 5000000
      },
      "E5": {
        "value": 8200
      },
      "F5": {
        "value": 45366
      },
      "G5": {
        "value": 45731
      },
      "H5": {
        "value": "Active"
      },
      "A6": {
        "value": "Cyber Liability"
      },
      "B6": {
        "value": "Coalition Inc."
      },
      "C6": {
        "value": "CY-3358820"
      },
      "D6": {
        "value": 3000000
      },
      "E6": {
        "value": 6500
      },
      "F6": {
        "value": 46054
      },
      "G6": {
        "value": 45689
      },
      "H6": {
        "value": "Active"
      },
      "A7": {
        "value": "Directors & Officers (D&O)"
      },
      "B7": {
        "value": "AIG"
      },
      "C7": {
        "value": "DO-5512874"
      },
      "D7": {
        "value": 10000000
      },
      "E7": {
        "value": 12000
      },
      "F7": {
        "value": 45170
      },
      "G7": {
        "value": 45536
      },
      "H7": {
        "value": "Renewal Due"
      },
      "A9": {
        "value": "TOTAL ANNUAL PREMIUMS"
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
          "H5",
          "A7",
          "B7",
          "C7",
          "H7"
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
          "numberFormat": "number-int",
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
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "F5",
          "G5",
          "F7",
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
          "C4",
          "C6",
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
          "C3",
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
          "F6",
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
      "C": 20,
      "D": 14,
      "E": 16,
      "F": 12,
      "G": 12,
      "H": 20
    },
    "frozenRows": 3
  },
  {
    "tool": "create_regulatory_filing_deadlines",
    "label": "regulatory filing deadlines",
    "cells": {
      "A1": {
        "value": "Regulatory Filing Deadlines"
      },
      "A2": {
        "value": "Fiscal Year: 2024"
      },
      "A4": {
        "value": "Filing"
      },
      "B4": {
        "value": "Regulatory Body"
      },
      "C4": {
        "value": "Frequency"
      },
      "D4": {
        "value": "Due Date"
      },
      "E4": {
        "value": "Responsible Party"
      },
      "F4": {
        "value": "Penalty (Late)"
      },
      "G4": {
        "value": "Status"
      },
      "A5": {
        "value": "Annual Report (10-K)"
      },
      "B5": {
        "value": "SEC"
      },
      "C5": {
        "value": "Annual"
      },
      "D5": {
        "value": 45382
      },
      "E5": {
        "value": "CFO"
      },
      "F5": {
        "value": 50000
      },
      "G5": {
        "value": "Filed"
      },
      "A6": {
        "value": "Sales Tax Return"
      },
      "B6": {
        "value": "State Dept. of Revenue"
      },
      "C6": {
        "value": "Quarterly"
      },
      "D6": {
        "value": 45412
      },
      "E6": {
        "value": "Controller"
      },
      "F6": {
        "value": 5000
      },
      "G6": {
        "value": "In Progress"
      },
      "A7": {
        "value": "EEO-1 Report"
      },
      "B7": {
        "value": "EEOC"
      },
      "C7": {
        "value": "Annual"
      },
      "D7": {
        "value": 45447
      },
      "E7": {
        "value": "HR Director"
      },
      "F7": {
        "value": 10000
      },
      "G7": {
        "value": "Not Started"
      },
      "A8": {
        "value": "OSHA 300A Summary"
      },
      "B8": {
        "value": "OSHA"
      },
      "C8": {
        "value": "Annual"
      },
      "D8": {
        "value": 46054
      },
      "E8": {
        "value": "Safety Officer"
      },
      "F8": {
        "value": 15000
      },
      "G8": {
        "value": "Filed"
      },
      "A9": {
        "value": "Data Breach Notification"
      },
      "B9": {
        "value": "State AG / FTC"
      },
      "C9": {
        "value": "As Required"
      },
      "D9": {
        "value": "Within 72 hours"
      },
      "E9": {
        "value": "DPO / Legal"
      },
      "F9": {
        "value": 100000
      },
      "G9": {
        "value": "N/A — No Incidents"
      },
      "A11": {
        "value": "MAX PENALTY EXPOSURE"
      },
      "F11": {
        "value": null,
        "formula": "=SUM(F5:F9)"
      }
    },
    "formats": [
      {
        "ids": [
          "A6",
          "B6",
          "C6",
          "E6",
          "G6",
          "A8",
          "B8",
          "C8",
          "E8",
          "G8"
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
          "numberFormat": "date",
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
          "E5",
          "E7",
          "E9",
          "G5",
          "G7",
          "G9"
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
          "E4",
          "G4"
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
          "D7"
        ],
        "format": {
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D9"
        ],
        "format": {
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D4",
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
          "F5",
          "F7",
          "F9"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "F11"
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
      "D": 12,
      "E": 20,
      "F": 16,
      "G": 20
    },
    "frozenRows": 4
  }
];
