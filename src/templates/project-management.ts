// Category: Project Management. Edit as data — no logic here.
import type { TemplateSpec } from './types';

export const projectManagementTemplates: TemplateSpec[] = [
  {
    "tool": "create_project_timeline",
    "label": "project timeline",
    "cells": {
      "A1": {
        "value": "Project Timeline / Gantt"
      },
      "A3": {
        "value": "Task"
      },
      "B3": {
        "value": "Owner"
      },
      "C3": {
        "value": "Start Date"
      },
      "D3": {
        "value": "End Date"
      },
      "E3": {
        "value": "Duration (days)"
      },
      "F3": {
        "value": "Status"
      },
      "G3": {
        "value": "Dependencies"
      },
      "A4": {
        "value": "Requirements Gathering"
      },
      "B4": {
        "value": "Alice Nguyen"
      },
      "C4": {
        "value": 46204
      },
      "D4": {
        "value": 46215
      },
      "E4": {
        "value": 10
      },
      "F4": {
        "value": "Complete"
      },
      "G4": {
        "value": "—"
      },
      "A5": {
        "value": "UI/UX Design"
      },
      "B5": {
        "value": "Carlos Ruiz"
      },
      "C5": {
        "value": 46218
      },
      "D5": {
        "value": 46229
      },
      "E5": {
        "value": 10
      },
      "F5": {
        "value": "In Progress"
      },
      "G5": {
        "value": "Requirements Gathering"
      },
      "A6": {
        "value": "Backend Development"
      },
      "B6": {
        "value": "Mei Chen"
      },
      "C6": {
        "value": 46225
      },
      "D6": {
        "value": 46250
      },
      "E6": {
        "value": 20
      },
      "F6": {
        "value": "Not Started"
      },
      "G6": {
        "value": "UI/UX Design"
      },
      "A7": {
        "value": "Frontend Integration"
      },
      "B7": {
        "value": "David Park"
      },
      "C7": {
        "value": 46239
      },
      "D7": {
        "value": 46257
      },
      "E7": {
        "value": 15
      },
      "F7": {
        "value": "Not Started"
      },
      "G7": {
        "value": "UI/UX Design, Backend Development"
      },
      "A8": {
        "value": "QA Testing"
      },
      "B8": {
        "value": "Fatima Ali"
      },
      "C8": {
        "value": 46253
      },
      "D8": {
        "value": 46264
      },
      "E8": {
        "value": 10
      },
      "F8": {
        "value": "Not Started"
      },
      "G8": {
        "value": "Frontend Integration"
      },
      "A10": {
        "value": "TOTAL PROJECT DAYS"
      },
      "E10": {
        "value": null,
        "formula": "=SUM(E4:E8)"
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
          "numberFormat": "date",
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
          "A8",
          "B4",
          "B6",
          "B8",
          "F4",
          "F6",
          "F8",
          "G4",
          "G6",
          "G8"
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
          "C8",
          "D4",
          "D6",
          "D8"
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
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E10"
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
      "B": 20,
      "C": 12,
      "D": 12,
      "E": 14,
      "F": 20,
      "G": 20
    },
    "frozenRows": 3
  },
  {
    "tool": "create_sprint_planning",
    "label": "sprint planning",
    "cells": {
      "A1": {
        "value": "Sprint Planning"
      },
      "A2": {
        "value": "Sprint 14 — Jun 24 to Jul 5, 2024"
      },
      "A4": {
        "value": "Story"
      },
      "B4": {
        "value": "Assignee"
      },
      "C4": {
        "value": "Priority"
      },
      "D4": {
        "value": "Story Points"
      },
      "E4": {
        "value": "Status"
      },
      "F4": {
        "value": "Sprint Goal"
      },
      "A5": {
        "value": "Implement user auth flow"
      },
      "B5": {
        "value": "Mei Chen"
      },
      "C5": {
        "value": "High"
      },
      "D5": {
        "value": 8
      },
      "E5": {
        "value": "In Progress"
      },
      "F5": {
        "value": "Core Auth"
      },
      "A6": {
        "value": "Design settings page"
      },
      "B6": {
        "value": "Carlos Ruiz"
      },
      "C6": {
        "value": "Medium"
      },
      "D6": {
        "value": 5
      },
      "E6": {
        "value": "To Do"
      },
      "F6": {
        "value": "Settings MVP"
      },
      "A7": {
        "value": "Fix payment webhook retry"
      },
      "B7": {
        "value": "David Park"
      },
      "C7": {
        "value": "High"
      },
      "D7": {
        "value": 3
      },
      "E7": {
        "value": "Done"
      },
      "F7": {
        "value": "Core Auth"
      },
      "A8": {
        "value": "Add CSV export to reports"
      },
      "B8": {
        "value": "Alice Nguyen"
      },
      "C8": {
        "value": "Low"
      },
      "D8": {
        "value": 2
      },
      "E8": {
        "value": "To Do"
      },
      "F8": {
        "value": "QoL"
      },
      "A9": {
        "value": "Write API rate-limit tests"
      },
      "B9": {
        "value": "Fatima Ali"
      },
      "C9": {
        "value": "Medium"
      },
      "D9": {
        "value": 3
      },
      "E9": {
        "value": "In Progress"
      },
      "F9": {
        "value": "Core Auth"
      },
      "A11": {
        "value": "TOTAL POINTS"
      },
      "D11": {
        "value": null,
        "formula": "=SUM(D5:D9)"
      },
      "A12": {
        "value": "VELOCITY TARGET"
      },
      "D12": {
        "value": 22
      }
    },
    "formats": [
      {
        "ids": [
          "A6",
          "B6",
          "C6",
          "E6",
          "F6",
          "A8",
          "B8",
          "C8",
          "E8",
          "F8",
          "A12"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "D6",
          "D8",
          "D12"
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
          "D5",
          "D7",
          "D9"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "D11"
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
      "D": 16,
      "E": 20,
      "F": 20
    },
    "frozenRows": 4
  },
  {
    "tool": "create_resource_allocation",
    "label": "resource allocation",
    "cells": {
      "A1": {
        "value": "Resource Allocation"
      },
      "A2": {
        "value": "Q3 2024"
      },
      "A4": {
        "value": "Team Member"
      },
      "B4": {
        "value": "Role"
      },
      "C4": {
        "value": "Project A (%)"
      },
      "D4": {
        "value": "Project B (%)"
      },
      "E4": {
        "value": "Project C (%)"
      },
      "F4": {
        "value": "Admin (%)"
      },
      "G4": {
        "value": "Total (%)"
      },
      "H4": {
        "value": "Available"
      },
      "A5": {
        "value": "Alice Nguyen"
      },
      "B5": {
        "value": "Tech Lead"
      },
      "C5": {
        "value": 0.5
      },
      "D5": {
        "value": 0.2
      },
      "E5": {
        "value": 0
      },
      "F5": {
        "value": 0.1
      },
      "G5": {
        "value": null,
        "formula": "=C5+D5+E5+F5"
      },
      "H5": {
        "value": null,
        "formula": "=(1-G5)"
      },
      "A6": {
        "value": "Carlos Ruiz"
      },
      "B6": {
        "value": "Designer"
      },
      "C6": {
        "value": 0.3
      },
      "D6": {
        "value": 0.4
      },
      "E6": {
        "value": 0.2
      },
      "F6": {
        "value": 0.05
      },
      "G6": {
        "value": null,
        "formula": "=C6+D6+E6+F6"
      },
      "H6": {
        "value": null,
        "formula": "=(1-G6)"
      },
      "A7": {
        "value": "Mei Chen"
      },
      "B7": {
        "value": "Backend Dev"
      },
      "C7": {
        "value": 0.6
      },
      "D7": {
        "value": 0.3
      },
      "E7": {
        "value": 0
      },
      "F7": {
        "value": 0.1
      },
      "G7": {
        "value": null,
        "formula": "=C7+D7+E7+F7"
      },
      "H7": {
        "value": null,
        "formula": "=(1-G7)"
      },
      "A8": {
        "value": "David Park"
      },
      "B8": {
        "value": "Frontend Dev"
      },
      "C8": {
        "value": 0.4
      },
      "D8": {
        "value": 0
      },
      "E8": {
        "value": 0.5
      },
      "F8": {
        "value": 0.05
      },
      "G8": {
        "value": null,
        "formula": "=C8+D8+E8+F8"
      },
      "H8": {
        "value": null,
        "formula": "=(1-G8)"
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
          "D6",
          "E6",
          "F6",
          "G6",
          "C8",
          "D8",
          "E8",
          "F8",
          "G8",
          "H6",
          "H8"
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
          "A7",
          "B5",
          "B7"
        ],
        "format": {
          "textAlign": "left"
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
          "C7",
          "D5",
          "D7",
          "E5",
          "E7",
          "F5",
          "F7",
          "G5",
          "G7",
          "H5",
          "H7"
        ],
        "format": {
          "numberFormat": "percent",
          "textAlign": "right"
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
      "C": 14,
      "D": 14,
      "E": 14,
      "F": 14,
      "G": 14,
      "H": 16
    },
    "frozenRows": 4
  },
  {
    "tool": "create_project_budget",
    "label": "project budget",
    "cells": {
      "A1": {
        "value": "Project Budget"
      },
      "A2": {
        "value": "Website Redesign — 2024"
      },
      "A4": {
        "value": "Category"
      },
      "B4": {
        "value": "Description"
      },
      "C4": {
        "value": "Estimated"
      },
      "D4": {
        "value": "Actual"
      },
      "E4": {
        "value": "Variance"
      },
      "F4": {
        "value": "Status"
      },
      "A5": {
        "value": "Design"
      },
      "B5": {
        "value": "UX research & mockups"
      },
      "C5": {
        "value": 15000
      },
      "D5": {
        "value": 14200
      },
      "E5": {
        "value": null,
        "formula": "=C5-D5"
      },
      "F5": {
        "value": "Under Budget"
      },
      "A6": {
        "value": "Development"
      },
      "B6": {
        "value": "Frontend & backend build"
      },
      "C6": {
        "value": 45000
      },
      "D6": {
        "value": 48500
      },
      "E6": {
        "value": null,
        "formula": "=C6-D6"
      },
      "F6": {
        "value": "Over Budget"
      },
      "A7": {
        "value": "QA & Testing"
      },
      "B7": {
        "value": "Manual + automated testing"
      },
      "C7": {
        "value": 8000
      },
      "D7": {
        "value": 7800
      },
      "E7": {
        "value": null,
        "formula": "=C7-D7"
      },
      "F7": {
        "value": "On Track"
      },
      "A8": {
        "value": "Infrastructure"
      },
      "B8": {
        "value": "Hosting, CDN, CI/CD"
      },
      "C8": {
        "value": 6000
      },
      "D8": {
        "value": 5900
      },
      "E8": {
        "value": null,
        "formula": "=C8-D8"
      },
      "F8": {
        "value": "On Track"
      },
      "A9": {
        "value": "Contingency"
      },
      "B9": {
        "value": "10% buffer"
      },
      "C9": {
        "value": 7400
      },
      "D9": {
        "value": 0
      },
      "E9": {
        "value": null,
        "formula": "=C9-D9"
      },
      "F9": {
        "value": "Unspent"
      },
      "A11": {
        "value": "Totals"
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
        "formula": "=C11-D11"
      }
    },
    "formats": [
      {
        "ids": [
          "A6",
          "B6",
          "F6",
          "A8",
          "B8",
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
          "B9",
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
    "tool": "create_risk_register",
    "label": "risk register",
    "cells": {
      "A1": {
        "value": "Risk Register"
      },
      "A2": {
        "value": "Platform Migration Project"
      },
      "A4": {
        "value": "Risk ID"
      },
      "B4": {
        "value": "Description"
      },
      "C4": {
        "value": "Probability"
      },
      "D4": {
        "value": "Impact"
      },
      "E4": {
        "value": "Score"
      },
      "F4": {
        "value": "Mitigation"
      },
      "G4": {
        "value": "Owner"
      },
      "H4": {
        "value": "Status"
      },
      "A5": {
        "value": "R-001"
      },
      "B5": {
        "value": "Key developer leaves mid-sprint"
      },
      "C5": {
        "value": 3
      },
      "D5": {
        "value": 5
      },
      "E5": {
        "value": null,
        "formula": "=C5*D5"
      },
      "F5": {
        "value": "Cross-train team, maintain docs"
      },
      "G5": {
        "value": "Alice Nguyen"
      },
      "H5": {
        "value": "Open"
      },
      "A6": {
        "value": "R-002"
      },
      "B6": {
        "value": "Third-party API deprecation"
      },
      "C6": {
        "value": 2
      },
      "D6": {
        "value": 4
      },
      "E6": {
        "value": null,
        "formula": "=C6*D6"
      },
      "F6": {
        "value": "Abstract integration layer"
      },
      "G6": {
        "value": "David Park"
      },
      "H6": {
        "value": "Mitigating"
      },
      "A7": {
        "value": "R-003"
      },
      "B7": {
        "value": "Scope creep from stakeholders"
      },
      "C7": {
        "value": 4
      },
      "D7": {
        "value": 3
      },
      "E7": {
        "value": null,
        "formula": "=C7*D7"
      },
      "F7": {
        "value": "Strict change-request process"
      },
      "G7": {
        "value": "Carlos Ruiz"
      },
      "H7": {
        "value": "Open"
      },
      "A8": {
        "value": "R-004"
      },
      "B8": {
        "value": "Data migration causes downtime"
      },
      "C8": {
        "value": 2
      },
      "D8": {
        "value": 5
      },
      "E8": {
        "value": null,
        "formula": "=C8*D8"
      },
      "F8": {
        "value": "Staged rollout with rollback plan"
      },
      "G8": {
        "value": "Mei Chen"
      },
      "H8": {
        "value": "Mitigating"
      }
    },
    "formats": [
      {
        "ids": [
          "A6",
          "B6",
          "F6",
          "G6",
          "H6",
          "A8",
          "B8",
          "F8",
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
          "numberFormat": "currency",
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
          "F5",
          "F7",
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
          "A4",
          "B4",
          "F4",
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
          "numberFormat": "currency",
          "textAlign": "right"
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
          "E5",
          "E7"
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
      "C": 16,
      "D": 16,
      "E": 14,
      "F": 20,
      "G": 20,
      "H": 20
    },
    "frozenRows": 4
  },
  {
    "tool": "create_milestone_tracker",
    "label": "milestone tracker",
    "cells": {
      "A1": {
        "value": "Milestone Tracker"
      },
      "A2": {
        "value": "Mobile App Launch — 2024"
      },
      "A4": {
        "value": "Milestone"
      },
      "B4": {
        "value": "Target Date"
      },
      "C4": {
        "value": "Actual Date"
      },
      "D4": {
        "value": "Owner"
      },
      "E4": {
        "value": "Status"
      },
      "F4": {
        "value": "Notes"
      },
      "A5": {
        "value": "Project Kickoff"
      },
      "B5": {
        "value": 46113
      },
      "C5": {
        "value": 46113
      },
      "D5": {
        "value": "PM Team"
      },
      "E5": {
        "value": "Complete"
      },
      "F5": {
        "value": "Stakeholder alignment meeting held"
      },
      "A6": {
        "value": "Design Sign-off"
      },
      "B6": {
        "value": 46157
      },
      "C6": {
        "value": 46160
      },
      "D6": {
        "value": "Carlos Ruiz"
      },
      "E6": {
        "value": "Complete"
      },
      "F6": {
        "value": "3 days late due to revision cycle"
      },
      "A7": {
        "value": "Alpha Release"
      },
      "B7": {
        "value": 46204
      },
      "C7": {
        "value": "—"
      },
      "D7": {
        "value": "Mei Chen"
      },
      "E7": {
        "value": "In Progress"
      },
      "F7": {
        "value": "Core features 80% done"
      },
      "A8": {
        "value": "Beta Testing"
      },
      "B8": {
        "value": 46235
      },
      "C8": {
        "value": "—"
      },
      "D8": {
        "value": "Fatima Ali"
      },
      "E8": {
        "value": "Not Started"
      },
      "F8": {
        "value": "Waiting on alpha stability"
      },
      "A9": {
        "value": "App Store Submission"
      },
      "B9": {
        "value": 46266
      },
      "C9": {
        "value": "—"
      },
      "D9": {
        "value": "Alice Nguyen"
      },
      "E9": {
        "value": "Not Started"
      },
      "F9": {
        "value": "Requires legal review"
      }
    },
    "formats": [
      {
        "ids": [
          "A6",
          "D6",
          "E6",
          "F6",
          "A8",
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
          "C6"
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
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A5",
          "A7",
          "A9",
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
          "C5"
        ],
        "format": {
          "textAlign": "right",
          "numberFormat": "date"
        }
      },
      {
        "ids": [
          "A4",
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
          "B5",
          "B7",
          "B9"
        ],
        "format": {
          "numberFormat": "date",
          "textAlign": "right"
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
      "B": 12,
      "C": 20,
      "D": 20,
      "E": 20,
      "F": 20
    },
    "frozenRows": 4
  },
  {
    "tool": "create_meeting_notes",
    "label": "meeting notes",
    "cells": {
      "A1": {
        "value": "Meeting Notes"
      },
      "A2": {
        "value": "Sprint Retrospective — Jul 5, 2024"
      },
      "A4": {
        "value": "Item #"
      },
      "B4": {
        "value": "Category"
      },
      "C4": {
        "value": "Description"
      },
      "D4": {
        "value": "Action Owner"
      },
      "E4": {
        "value": "Due Date"
      },
      "F4": {
        "value": "Status"
      },
      "A5": {
        "value": 1
      },
      "B5": {
        "value": "What went well"
      },
      "C5": {
        "value": "Shipped auth feature ahead of schedule"
      },
      "D5": {
        "value": "—"
      },
      "E5": {
        "value": "—"
      },
      "F5": {
        "value": "Noted"
      },
      "A6": {
        "value": 2
      },
      "B6": {
        "value": "What went well"
      },
      "C6": {
        "value": "Cross-team pairing improved code quality"
      },
      "D6": {
        "value": "—"
      },
      "E6": {
        "value": "—"
      },
      "F6": {
        "value": "Noted"
      },
      "A7": {
        "value": 3
      },
      "B7": {
        "value": "Improvement"
      },
      "C7": {
        "value": "Stand-ups running too long—cap at 10 min"
      },
      "D7": {
        "value": "Scrum Master"
      },
      "E7": {
        "value": 46211
      },
      "F7": {
        "value": "Action"
      },
      "A8": {
        "value": 4
      },
      "B8": {
        "value": "Improvement"
      },
      "C8": {
        "value": "Deploy pipeline flaky — investigate root cause"
      },
      "D8": {
        "value": "David Park"
      },
      "E8": {
        "value": 46215
      },
      "F8": {
        "value": "Action"
      },
      "A9": {
        "value": 5
      },
      "B9": {
        "value": "Decision"
      },
      "C9": {
        "value": "Switch to trunk-based development next sprint"
      },
      "D9": {
        "value": "Alice Nguyen"
      },
      "E9": {
        "value": 46211
      },
      "F9": {
        "value": "Decided"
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
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B6",
          "C6",
          "D6",
          "F6",
          "B8",
          "C8",
          "D8",
          "F8"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "E6"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E8"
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
          "A9"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "A4",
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
          "C9",
          "D5",
          "D7",
          "D9",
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
          "B4",
          "C4",
          "D4",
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
          "E5"
        ],
        "format": {
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "E7",
          "E9"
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
      "E": 12,
      "F": 20
    },
    "frozenRows": 4
  },
  {
    "tool": "create_client_deliverables",
    "label": "client deliverables",
    "cells": {
      "A1": {
        "value": "Client Deliverables"
      },
      "A2": {
        "value": "Acme Corp — Brand Refresh Project"
      },
      "A4": {
        "value": "Deliverable"
      },
      "B4": {
        "value": "Phase"
      },
      "C4": {
        "value": "Due Date"
      },
      "D4": {
        "value": "Submitted"
      },
      "E4": {
        "value": "Approved"
      },
      "F4": {
        "value": "Invoice Amount"
      },
      "G4": {
        "value": "Status"
      },
      "A5": {
        "value": "Discovery Report"
      },
      "B5": {
        "value": "Phase 1"
      },
      "C5": {
        "value": 46152
      },
      "D5": {
        "value": 46151
      },
      "E5": {
        "value": 46154
      },
      "F5": {
        "value": 5000
      },
      "G5": {
        "value": "Paid"
      },
      "A6": {
        "value": "Brand Guidelines v1"
      },
      "B6": {
        "value": "Phase 2"
      },
      "C6": {
        "value": 46188
      },
      "D6": {
        "value": 46187
      },
      "E6": {
        "value": 46193
      },
      "F6": {
        "value": 12000
      },
      "G6": {
        "value": "Paid"
      },
      "A7": {
        "value": "Website Mockups"
      },
      "B7": {
        "value": "Phase 2"
      },
      "C7": {
        "value": 46204
      },
      "D7": {
        "value": 46206
      },
      "E7": {
        "value": "—"
      },
      "F7": {
        "value": 8000
      },
      "G7": {
        "value": "Under Review"
      },
      "A8": {
        "value": "Final Assets Package"
      },
      "B8": {
        "value": "Phase 3"
      },
      "C8": {
        "value": 46235
      },
      "D8": {
        "value": "—"
      },
      "E8": {
        "value": "—"
      },
      "F8": {
        "value": 15000
      },
      "G8": {
        "value": "Not Started"
      },
      "A10": {
        "value": "TOTAL CONTRACT VALUE"
      },
      "F10": {
        "value": null,
        "formula": "=SUM(F5:F8)"
      }
    },
    "formats": [
      {
        "ids": [
          "A6",
          "B6",
          "G6",
          "A8",
          "B8",
          "D8",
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
          "E6"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "textAlign": "right",
          "numberFormat": "date"
        }
      },
      {
        "ids": [
          "C6",
          "C8"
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
          "B5",
          "B7",
          "E7",
          "G5",
          "G7"
        ],
        "format": {
          "textAlign": "left"
        }
      },
      {
        "ids": [
          "D5",
          "D7",
          "E5"
        ],
        "format": {
          "textAlign": "right",
          "numberFormat": "date"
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
          "D4",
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
          "C5",
          "C7"
        ],
        "format": {
          "numberFormat": "date",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C4",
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
          "F7"
        ],
        "format": {
          "numberFormat": "currency",
          "textAlign": "right"
        }
      },
      {
        "ids": [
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
      "D": 20,
      "E": 20,
      "F": 16,
      "G": 20
    },
    "frozenRows": 4
  },
  {
    "tool": "create_blank_calendar",
    "label": "monthly calendar",
    "cells": {
      "A1": {
        "value": "December 2026"
      },
      "A2": {
        "value": "Mon"
      },
      "B2": {
        "value": "Tue"
      },
      "C2": {
        "value": "Wed"
      },
      "D2": {
        "value": "Thu"
      },
      "E2": {
        "value": "Fri"
      },
      "F2": {
        "value": "Sat"
      },
      "G2": {
        "value": "Sun"
      },
      "B3": {
        "value": 1
      },
      "C3": {
        "value": 2
      },
      "D3": {
        "value": 3
      },
      "E3": {
        "value": 4
      },
      "F3": {
        "value": 5
      },
      "G3": {
        "value": 6
      },
      "A4": {
        "value": 7
      },
      "B4": {
        "value": 8
      },
      "C4": {
        "value": 9
      },
      "D4": {
        "value": 10
      },
      "E4": {
        "value": 11
      },
      "F4": {
        "value": 12
      },
      "G4": {
        "value": 13
      },
      "A5": {
        "value": 14
      },
      "B5": {
        "value": 15
      },
      "C5": {
        "value": 16
      },
      "D5": {
        "value": 17
      },
      "E5": {
        "value": 18
      },
      "F5": {
        "value": 19
      },
      "G5": {
        "value": 20
      },
      "A6": {
        "value": 21
      },
      "B6": {
        "value": 22
      },
      "C6": {
        "value": 23
      },
      "D6": {
        "value": 24
      },
      "E6": {
        "value": 25
      },
      "F6": {
        "value": 26
      },
      "G6": {
        "value": 27
      },
      "A7": {
        "value": 28
      },
      "B7": {
        "value": 29
      },
      "C7": {
        "value": 30
      },
      "D7": {
        "value": 31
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
          "A2",
          "B2",
          "C2",
          "D2",
          "E2",
          "F2",
          "G2"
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
          "B3",
          "C3",
          "D3",
          "E3",
          "F3",
          "G3",
          "A7",
          "B7",
          "C7",
          "D7",
          "A5",
          "B5",
          "C5",
          "D5",
          "E5",
          "F5",
          "G5"
        ],
        "format": {
          "numberFormat": "number-int",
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
          "A6",
          "B6",
          "C6",
          "D6",
          "E6",
          "F6",
          "G6"
        ],
        "format": {
          "numberFormat": "number-int",
          "textAlign": "right",
          "bgColor": "#F8FAFC"
        }
      }
    ],
    "columnWidths": {
      "A": 14,
      "B": 14,
      "C": 14,
      "D": 14,
      "E": 14,
      "F": 14,
      "G": 14
    },
    "frozenRows": 2
  },
  {
    "tool": "create_decision_matrix",
    "label": "decision matrix",
    "cells": {
      "A1": {
        "value": "Decision Matrix — Choosing a Laptop"
      },
      "A2": {
        "value": "Score each option 1–5 per criterion; weights should sum to 100%"
      },
      "A3": {
        "value": "Criterion"
      },
      "B3": {
        "value": "Weight"
      },
      "C3": {
        "value": "ThinkPad X1"
      },
      "D3": {
        "value": "MacBook Air"
      },
      "E3": {
        "value": "Dell XPS 14"
      },
      "A4": {
        "value": "Price"
      },
      "B4": {
        "value": 0.25
      },
      "C4": {
        "value": 3
      },
      "D4": {
        "value": 4
      },
      "E4": {
        "value": 4
      },
      "A5": {
        "value": "Performance"
      },
      "B5": {
        "value": 0.3
      },
      "C5": {
        "value": 5
      },
      "D5": {
        "value": 4
      },
      "E5": {
        "value": 5
      },
      "A6": {
        "value": "Battery life"
      },
      "B6": {
        "value": 0.2
      },
      "C6": {
        "value": 3
      },
      "D6": {
        "value": 5
      },
      "E6": {
        "value": 4
      },
      "A7": {
        "value": "Portability"
      },
      "B7": {
        "value": 0.15
      },
      "C7": {
        "value": 4
      },
      "D7": {
        "value": 5
      },
      "E7": {
        "value": 3
      },
      "A8": {
        "value": "Support & warranty"
      },
      "B8": {
        "value": 0.1
      },
      "C8": {
        "value": 4
      },
      "D8": {
        "value": 4
      },
      "E8": {
        "value": 5
      },
      "A9": {
        "value": "Weighted score"
      },
      "C9": {
        "value": null,
        "formula": "=SUMPRODUCT($B$4:$B$8,C4:C8)"
      },
      "D9": {
        "value": null,
        "formula": "=SUMPRODUCT($B$4:$B$8,D4:D8)"
      },
      "E9": {
        "value": null,
        "formula": "=SUMPRODUCT($B$4:$B$8,E4:E8)"
      },
      "A10": {
        "value": "Weight check"
      },
      "B10": {
        "value": null,
        "formula": "=SUM(B4:B8)"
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
          "E3"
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
          "A5"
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
          "numberFormat": "percent",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "C5",
          "D5",
          "E5"
        ],
        "format": {
          "bgColor": "#F8FAFC",
          "numberFormat": "number-int",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B4",
          "B6",
          "B7",
          "B8"
        ],
        "format": {
          "numberFormat": "percent",
          "textAlign": "right"
        }
      },
      {
        "ids": [
          "B10"
        ],
        "format": {
          "numberFormat": "percent",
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
          "C6",
          "C7",
          "C8",
          "D4",
          "D6",
          "D7",
          "D8",
          "E4",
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
          "C9",
          "D9",
          "E9"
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
          "A9"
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
          "A10"
        ],
        "format": {
          "bold": true,
          "bgColor": "#E2E8F0",
          "borders": {
            "top": "1px solid #94A3B8"
          }
        }
      }
    ],
    "columnWidths": {
      "A": 26,
      "B": 12,
      "C": 16,
      "D": 16,
      "E": 16
    },
    "frozenRows": 3
  }
];
