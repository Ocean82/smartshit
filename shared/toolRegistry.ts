/**
 * Canonical tool registry — single source of truth for AI spreadsheet tools.
 *
 * Consumed by:
 * - Client fast path: `src/agent/executor.ts` (executes mutate tools directly)
 * - Client LLM path: `src/store/useStore.ts` executeAction (delegates to executor)
 * - Server: `server/src/parseResponse.ts` (allowlist) and `server/src/prompt.ts` (tool docs)
 *
 * Categories:
 * - mutate:   changes sheet cells/structure; handled by the unified executor
 * - read:     answers questions; never mutates the sheet
 * - template: builds a full sheet layout; executed by the store's template switch
 */

import type { ToolDefinition } from './toolTypes.js'

/** [name, description] pairs for the niche gallery templates (specs in src/templates). */
const NICHE_TEMPLATES: Array<[string, string]> = [
  ['create_wedding_budget', 'Track wedding expenses by category with vendor payments and deposits'],
  ['create_student_loan_payoff', 'Track multiple student loans with payoff dates and interest calculations'],
  ['create_retirement_calculator', 'Calculate retirement savings needed based on current age and goals'],
  ['create_emergency_fund', 'Track progress toward your emergency fund goal with monthly contributions'],
  ['create_debt_snowball', 'Track debts smallest to largest with payoff dates and interest saved'],
  ['create_savings_goal', 'Track progress toward any savings goal with monthly contributions'],
  ['create_net_worth_tracker', 'Track assets vs liabilities to calculate and monitor net worth over time'],
  ['create_holiday_budget', 'Track gift spending by person with budget limits and totals'],
  ['create_travel_budget', 'Plan and track trip expenses including flights, hotels, food, and activities'],
  ['create_baby_budget', 'Track baby-related expenses including nursery, gear, diapers, and healthcare'],
  ['create_college_savings', 'Track 529 plan or college savings with projected growth over time'],
  ['create_freelancer_invoice', 'Professional invoice template with hourly rates and project breakdown'],
  ['create_quarterly_tax', 'Estimate quarterly tax payments based on income and deductions'],
  ['create_mileage_tracker', 'Track business miles with dates, destinations, and purpose for tax deductions'],
  ['create_client_tracker', 'Track client projects, invoices, and payments in one place'],
  ['create_hourly_timesheet', 'Track hourly work by project with daily and weekly totals'],
  ['create_project_quote', 'Create professional project quotes with line items and totals'],
  ['create_income_expense_log', 'Track all business income and expenses with categories'],
  ['create_equipment_depreciation', 'Track business equipment with purchase dates and depreciation schedules'],
  ['create_profit_margin', 'Calculate profit margins for products or services'],
  ['create_freelancer_dashboard', 'Overview of income, expenses, and outstanding invoices'],
  ['create_rental_property', 'Track rental income, expenses, and occupancy for investment properties'],
  ['create_mortgage_calculator', 'Calculate monthly payments, interest, and amortization schedules'],
  ['create_airbnb_income', 'Track short-term rental income, expenses, and occupancy rates'],
  ['create_property_comparison', 'Compare multiple properties side by side with key metrics'],
  ['create_rent_roll', 'Track tenant rent payments and balances for multi-unit properties'],
  ['create_lease_tracker', 'Track lease terms, expiration dates, and renewal status'],
  ['create_renovation_budget', 'Track renovation costs by room with contractor payments'],
  ['create_roi_calculator', 'Calculate return on investment for property purchases'],
  ['create_pnl_statement', 'Track revenue, costs, and profit over a reporting period'],
  ['create_cash_flow', 'Project cash inflows and outflows to avoid shortfalls'],
  ['create_inventory_tracker', 'Stock valuation by SKU with quantities and last-counted dates'],
  ['create_payroll_sheet', 'Track employee hours, wages, deductions, and net pay'],
  ['create_accounts_receivable', 'Track outstanding customer invoices and payment status'],
  ['create_accounts_payable', 'Track vendor bills and payment due dates'],
  ['create_break_even', 'Calculate break-even point for products or services'],
  ['create_unit_economics', 'CAC, LTV, payback, and margin per customer for a subscription business'],
  ['create_startup_costs', 'One-time startup expenses plus cash needed to open'],
  ['create_gpa_calculator', 'Calculate GPA by semester with credit hours and grades'],
  ['create_class_schedule', 'Organize classes by day and time with room numbers and professors'],
  ['create_student_gradebook', 'Track student grades by assignment type with weighted averages'],
  ['create_assignment_tracker', 'Track assignments with due dates, status, and grades'],
  ['create_scholarship_tracker', 'Track scholarship applications, deadlines, and award amounts'],
  ['create_workout_log', 'Track exercises, sets, reps, and weights over time'],
  ['create_meal_planner', 'Plan weekly meals with calories and grocery list'],
  ['create_weight_tracker', 'Track weight over time with daily or weekly measurements'],
  ['create_habit_tracker', 'Track daily habits with streaks and completion rates'],
  ['create_medical_expenses', 'Track healthcare costs including insurance, prescriptions, and visits'],
  ['create_saas_financial_model', 'Multi-year SaaS financial model with ARR, opex, and EBITDA margins'],

  // ─── Personal Finance (new) ─────────────────────────────────────────────────
  ['create_subscription_tracker', 'Track recurring subscriptions with renewal dates, costs, and annual totals'],
  ['create_net_worth_calculator', 'Calculate net worth by listing all assets and liabilities with monthly snapshots'],
  ['create_emergency_fund_planner', 'Plan emergency fund savings with target amounts based on monthly expenses'],

  // ─── Freelancer (new) ───────────────────────────────────────────────────────
  ['create_freelance_tax_estimator', 'Estimate annual self-employment taxes with income brackets and deductions'],
  ['create_rate_calculator', 'Calculate optimal hourly and project rates based on expenses and target income'],
  ['create_contract_log', 'Track client contracts with start dates, end dates, values, and renewal status'],
  ['create_project_profitability', 'Analyze profit per project by comparing revenue against time and expenses'],

  // ─── Real Estate (new) ──────────────────────────────────────────────────────
  ['create_capex_planner', 'Plan capital expenditures for properties with cost estimates and timelines'],
  ['create_maintenance_tracker', 'Track property maintenance requests with status, costs, and vendor assignments'],
  ['create_lease_comparison', 'Compare lease terms across multiple properties with rent, fees, and concessions'],
  ['create_property_tax_tracker', 'Track property tax assessments, payments, and appeal deadlines by property'],

  // ─── Small Business: Operations & HR (new) ──────────────────────────────────
  ['create_employee_schedule', 'Create employee work schedules with shifts, days, and coverage tracking'],
  ['create_pto_tracker', 'Track employee paid time off balances, requests, and approvals'],
  ['create_hiring_pipeline', 'Track job candidates through hiring stages with interview status'],
  ['create_vendor_manager', 'Manage vendor contacts, contracts, and performance ratings'],
  ['create_inventory_reorder', 'Track inventory levels with reorder points and automatic alerts'],
  ['create_meeting_agenda', 'Structure meeting agendas with topics, time allocations, and action items'],
  ['create_performance_review', 'Track employee performance reviews with goals, ratings, and feedback'],
  ['create_onboarding_checklist', 'Manage new employee onboarding tasks with due dates and owners'],

  // ─── Small Business: Sales & Marketing (new) ────────────────────────────────
  ['create_sales_pipeline', 'Track deals through sales stages with values and close probability'],
  ['create_revenue_dashboard', 'Monitor revenue metrics with MRR, growth rates, and forecasts'],
  ['create_marketing_campaign_budget', 'Plan and track marketing campaign spending with ROI'],
  ['create_lead_tracking', 'Track sales leads with source, status, and follow-up dates'],
  ['create_customer_churn_calculator', 'Calculate and track customer churn rates with cohort analysis'],
  ['create_social_media_calendar', 'Plan social media posts with dates, platforms, and content'],
  ['create_email_campaign_metrics', 'Track email campaign performance with open rates and conversions'],
  ['create_competitor_analysis', 'Compare competitors on features, pricing, and market position'],

  // ─── Small Business: Accounting & Tax (new) ─────────────────────────────────
  ['create_cash_flow_forecast', 'Project cash inflows and outflows to avoid shortfalls'],
  ['create_quarterly_tax_estimator', 'Estimate quarterly business tax payments with income and deductions'],
  ['create_ar_aging', 'Track accounts receivable aging with 30/60/90 day buckets'],
  ['create_break_even_analysis', 'Calculate break-even point with fixed costs, variable costs, and price'],
  ['create_business_expense_report', 'Track business expenses by category with approval status'],
  ['create_mileage_log', 'Log business miles driven with dates, destinations, and tax deductions'],
  ['create_annual_budget_vs_actual', 'Compare annual budget plan against actual spending by category'],

  // ─── Education (new) ────────────────────────────────────────────────────────
  ['create_student_loan_calculator', 'Calculate student loan payoff timelines with principal, rates, and monthly payments'],
  ['create_college_cost_comparison', 'Compare college costs across institutions with financial aid'],
  ['create_gpa_what_if', 'Simulate GPA outcomes for different grade scenarios'],
  ['create_teacher_gradebook', 'Track student grades across assignments with weighted categories'],
  ['create_homeschool_curriculum', 'Plan homeschool curriculum by subject with resources and schedule'],
  ['create_study_schedule', 'Build study schedules with subjects, time blocks, and priorities'],
  ['create_tuition_savings', 'Plan tuition savings with monthly contributions and growth projections'],
  ['create_course_registration', 'Plan course registration with prerequisites, credits, and schedule conflicts'],

  // ─── Health & Wellness (new) ────────────────────────────────────────────────
  ['create_medical_expense_hsa', 'Track medical expenses with HSA contributions and reimbursements'],
  ['create_medication_schedule', 'Organize medications with dosage, frequency, and refill reminders'],
  ['create_macro_calculator', 'Calculate daily macronutrient intake with protein, carbs, fat, and calories'],
  ['create_workout_progress', 'Track workout progress with exercises, sets, reps, and personal records'],
  ['create_mood_journal', 'Log daily mood, energy levels, and mental health indicators'],
  ['create_sleep_tracker', 'Monitor sleep patterns with duration, quality, and weekly averages'],
  ['create_weight_loss_calculator', 'Calculate weight loss progress with weigh-ins and goal projections'],

  // ─── Project Management (new) ───────────────────────────────────────────────
  ['create_project_timeline', 'Plan project tasks with owners, dates, durations, and dependencies'],
  ['create_sprint_planning', 'Organize sprint stories with assignees, priorities, and story points'],
  ['create_resource_allocation', 'Track team member allocation across multiple projects'],
  ['create_project_budget', 'Track estimated vs actual project costs with variance analysis'],
  ['create_risk_register', 'Document project risks with probability, impact, and mitigations'],
  ['create_milestone_tracker', 'Track project milestones with target and actual completion dates'],
  ['create_meeting_notes', 'Capture meeting items with action owners, due dates, and status'],
  ['create_client_deliverables', 'Track client deliverables with phases, dates, and approval status'],

  // ─── Nonprofit (new) ────────────────────────────────────────────────────────
  ['create_grant_tracker', 'Track grant applications, awards, reporting deadlines, and amounts'],
  ['create_donor_database', 'Manage donor contacts with giving history and engagement'],
  ['create_event_fundraising_pnl', 'Track fundraising event income and expenses with net profit'],
  ['create_volunteer_hours', 'Log volunteer hours by person, activity, and date'],
  ['create_program_budget', 'Budget program expenses with funding sources and allocations'],
  ['create_board_meeting_minutes', 'Record board meeting attendance, decisions, and action items'],
  ['create_annual_report_data', 'Compile annual report data with program outcomes and financials'],
  ['create_in_kind_donation_valuation', 'Value in-kind donations with fair market value and donor info'],

  // ─── Legal & Compliance (new) ───────────────────────────────────────────────
  ['create_contract_renewal_calendar', 'Track contract renewal dates with values and stakeholders'],
  ['create_legal_matter_tracker', 'Track legal matters with status, attorneys, and deadlines'],
  ['create_compliance_audit_checklist', 'Manage compliance audit items with status and evidence'],
  ['create_nda_log', 'Track NDA agreements with parties, dates, and expiration'],
  ['create_insurance_policy_tracker', 'Track insurance policies with coverage, premiums, and renewals'],
  ['create_regulatory_filing_deadlines', 'Track regulatory filing deadlines with status and responsible parties'],

  // ─── Life-admin & professional additions (2026-12) ────────────────────────
  ['create_investment_tracker', 'Track investment holdings with cost basis and gain/loss by account'],
  ['create_bill_pay_calendar', 'Sort monthly bills by due date with autopay status and totals'],
  ['create_job_application_tracker', 'Track job applications with stages, next steps, and notes'],
  ['create_trip_itinerary', 'Plan a trip day by day with estimated costs and who pays'],
  ['create_vehicle_log', 'Log fuel purchases and vehicle maintenance costs by date'],
  ['create_balance_sheet', 'Assets, liabilities, and equity statement that checks it balances'],
  ['create_payroll_register', 'Run payroll with gross-to-net deductions per employee'],
  ['create_accounts_payable_aging', 'Age vendor bills into current and overdue buckets'],
  ['create_blank_calendar', 'Blank monthly calendar grid to plan days and deadlines'],
  ['create_decision_matrix', 'Weighted scoring matrix for choosing between options'],
  ['create_home_inventory', 'Room-by-room home inventory with replacement values'],
  ['create_reading_log', 'Log books read with dates, pages, and ratings'],
]

export const TOOL_REGISTRY: ToolDefinition[] = [
  // ─── Formatting (canonical + aliases) ─────────────────────────────────────
  {
    name: 'format_cells',
    category: 'mutate',
    description:
      'Format cells: bold, italic, underline, strikethrough, font family/size, text/background color, horizontal & vertical alignment, text wrap, borders, number format. Optional "range" (e.g. "A1:D1", "B", "B2:B10", or "all" for the whole sheet); defaults to the current selection only. Optional "condition" targets cells by value.',
    params: [
      { name: 'range', type: 'string', description: 'A1-style range, column letter, or single cell; "all" for the whole sheet. Omit to use the current selection only.' },
      { name: 'bold', type: 'boolean', description: 'Make text bold' },
      { name: 'italic', type: 'boolean', description: 'Make text italic' },
      { name: 'underline', type: 'boolean', description: 'Underline text' },
      { name: 'strikethrough', type: 'boolean', description: 'Strike through text' },
      { name: 'fontSize', type: 'number', description: 'Font size in px' },
      { name: 'fontFamily', type: 'string', description: 'Font family name, e.g. "Arial", "Times New Roman", "Courier New"' },
      { name: 'bgColor', type: 'string', description: 'Background color hex, e.g. "#FFF9C4"' },
      { name: 'fontColor', type: 'string', description: 'Font color hex, e.g. "#FF0000"' },
      { name: 'textAlign', type: 'string', description: 'Horizontal alignment: "left" | "center" | "right"' },
      { name: 'verticalAlign', type: 'string', description: 'Vertical alignment: "top" | "middle" | "bottom"' },
      { name: 'textWrap', type: 'boolean', description: 'Wrap long text within the cell instead of truncating' },
      { name: 'borders', type: 'object', description: 'Border style applied to all sides (string, e.g. "thin") or per-side {top,right,bottom,left}' },
      { name: 'numberFormat', type: 'string', description: 'Number format: number, number-int, currency, currency-int, currency-gbp, currency-eur, currency-jpy, accounting, accounting-neg, percent, percent-int, date, date-iso, date-long, date-short-eu, time, time-24, datetime, fraction, scientific, text' },
      {
        name: 'condition',
        type: 'object',
        description:
          'Only format matching cells: {operator: "eq"|"lt"|"gt"|"lte"|"gte"|"contains"|"negative"|"positive"|"is_number", value?: string|number}',
      },
    ],
    examples: [
      'highlight cells containing 4',
      'highlight cells that have a 4',
      'change the text to red',
      'bold the headers',
      'make headers stand out',
      'highlight negative values in red',
      'highlight weird values',
      'format column B as currency',
      'show money properly',
      'make this look like dollars',
      'show column C as percentages',
    ],
  },
  {
    name: 'format_range',
    category: 'mutate',
    aliasFor: 'format_cells',
    description: 'Legacy alias for format_cells.',
    params: [
      { name: 'range', type: 'string', description: 'Range like A1:D1 or A for full column', required: true },
      { name: 'bold', type: 'boolean', description: 'Make bold' },
      { name: 'bgColor', type: 'string', description: 'Background color hex' },
      { name: 'fontColor', type: 'string', description: 'Font color hex' },
      { name: 'fontSize', type: 'number', description: 'Font size in px' },
    ],
    examples: ['bold the headers', 'highlight row 1 in blue'],
  },
  {
    name: 'conditional_format',
    category: 'mutate',
    aliasFor: 'format_cells',
    description: 'Legacy alias for format_cells with a column + condition.',
    params: [
      { name: 'column', type: 'string', description: 'Column to evaluate', required: true },
      { name: 'condition', type: 'string', description: 'gt, lt, eq, negative, positive', required: true },
      { name: 'value', type: 'number', description: 'Threshold value' },
      { name: 'color', type: 'string', description: 'Highlight color hex' },
    ],
    examples: ['highlight negatives in red', 'color expenses over 500 orange'],
  },
  {
    name: 'style_recipe',
    category: 'mutate',
    description: 'Apply a bounded styling preset to the detected table: "header" (style the header row), "total_row" (add a totals row with SUM formulas), or "table_polish" (full banded table styling with filters).',
    params: [
      { name: 'recipe', type: 'string', description: 'One of: header, total_row, table_polish', required: true },
      { name: 'theme', type: 'string', description: 'Color theme: blue, green, purple, orange, slate, minimal (default blue)' },
    ],
    examples: ['style the header row', 'add a total row', 'polish this table', 'make the header stand out', 'add totals at the bottom'],
  },
  // ─── Layout (column width / row height / auto-fit) ────────────────────────
  {
    name: 'set_column_width',
    category: 'mutate',
    description: 'Set the pixel width of one or more columns.',
    params: [
      { name: 'column', type: 'string', description: 'Column letter ("B"), range ("B:D"), or comma list ("B,D,F")', required: true },
      { name: 'width', type: 'number', description: 'Width in pixels (clamped to 40–400)', required: true },
    ],
    examples: ['make column B wider', 'set column C width to 200', 'widen columns B:D'],
  },
  {
    name: 'set_row_height',
    category: 'mutate',
    description: 'Set the pixel height of one or more rows.',
    params: [
      { name: 'row', type: 'string', description: 'Row number ("2"), range ("2:5"), or comma list ("2,4"); 1-indexed', required: true },
      { name: 'height', type: 'number', description: 'Height in pixels (clamped to 20–400)', required: true },
    ],
    examples: ['make row 1 taller', 'set row 2 height to 40', 'set rows 2:10 height to 32'],
  },
  {
    name: 'auto_fit',
    category: 'mutate',
    description: "Auto-fit row heights to wrapped content (default) or column widths to natural content when target is 'columns'. Omit the row/column selector to fit all populated rows/columns.",
    params: [
      { name: 'target', type: 'string', description: "Axis to fit: 'rows' (default) or 'columns'." },
      { name: 'row', type: 'string', description: 'Row number, range, or comma list to fit. Omit for all populated rows.' },
      { name: 'column', type: 'string', description: "Column letter, range, or comma list to fit when target is 'columns'. Omit for all populated columns." },
    ],
    examples: ['auto-fit the rows', 'resize rows to fit content', 'auto fit row heights', 'auto-size the columns', 'fit the columns'],
  },
  // ─── Cell operations ──────────────────────────────────────────────────────
  {
    name: 'set_cell',
    category: 'mutate',
    description: 'Write a value or formula to a specific cell',
    params: [
      { name: 'cell', type: 'string', description: 'Cell reference like A1, B3', required: true },
      { name: 'value', type: 'string', description: 'Value or formula (formulas start with =)', required: true },
    ],
    examples: ['put 500 in B3', 'set A1 to Total', 'write =SUM(B1:B10) in B11'],
  },
  {
    name: 'set_range',
    category: 'mutate',
    description: 'Fill a range of cells with values',
    params: [
      { name: 'startCell', type: 'string', description: 'Top-left cell of range', required: true },
      { name: 'values', type: 'array', description: 'Array of arrays (rows) of values', required: true },
    ],
    examples: ['fill A1:A12 with months', 'put headers Name, Amount, Date in row 1'],
  },
  {
    name: 'add_row',
    category: 'mutate',
    description: 'Add a new row of data at the end of existing data or after a specific row',
    params: [
      { name: 'values', type: 'array', description: 'Array of values for the row', required: true },
      { name: 'afterRow', type: 'number', description: 'Insert after this row (0-indexed). Omit to append.' },
    ],
    examples: ['add a row: Groceries, $400', 'add Netflix, $15, Entertainment'],
  },
  {
    name: 'delete_row',
    category: 'mutate',
    description: 'Delete a row by row number or by matching content',
    params: [
      { name: 'row', type: 'number', description: 'Row number (1-indexed)' },
      { name: 'match', type: 'string', description: 'Delete the row containing this text' },
    ],
    examples: ['delete row 5', 'remove the Netflix row'],
  },
  {
    name: 'rename_header',
    category: 'mutate',
    description: 'Rename a column header',
    params: [
      { name: 'column', type: 'string', description: 'Column letter', required: true },
      { name: 'newName', type: 'string', description: 'New header text', required: true },
    ],
    examples: ['rename column B to Actual Spending', 'change header C to Status'],
  },
  {
    name: 'apply_formula',
    category: 'mutate',
    description: 'Apply a formula to a cell or a column',
    params: [
      { name: 'cell', type: 'string', description: 'Target cell or column letter for fill-down', required: true },
      { name: 'formula', type: 'string', description: 'Formula starting with =', required: true },
    ],
    examples: ['sum column B', 'average of C2:C20 in C21', 'add a total at the bottom'],
  },
  {
    name: 'modify_column',
    category: 'mutate',
    description: 'Apply a math operation to all numeric values in a column',
    params: [
      { name: 'column', type: 'string', description: 'Column letter', required: true },
      { name: 'operation', type: 'string', description: 'multiply, add, subtract, divide', required: true },
      { name: 'factor', type: 'number', description: 'The number to apply', required: true },
    ],
    examples: ['add 10% to column B', 'double all values in C'],
  },
  {
    name: 'find_and_replace',
    category: 'mutate',
    description: 'Find and replace values across the sheet',
    params: [
      { name: 'find', type: 'string', description: 'Text to find', required: true },
      { name: 'replace', type: 'string', description: 'Replacement text', required: true },
      { name: 'column', type: 'string', description: 'Limit to specific column (optional)' },
    ],
    examples: ['replace all "TBD" with "Pending"', 'change Rent to Housing in column A'],
  },
  {
    name: 'sort_sheet',
    category: 'mutate',
    description: 'Sort the sheet by a column',
    params: [
      { name: 'column', type: 'string', description: 'Column letter to sort by', required: true },
      { name: 'direction', type: 'string', description: '"asc" or "desc"' },
    ],
    examples: [
      'sort by amount highest first',
      'sort column A alphabetically',
      'put biggest expenses first',
      'put the largest expenses first',
      'rank highest to lowest',
      'order from largest to smallest',
    ],
  },
  {
    name: 'multi_sort',
    category: 'mutate',
    description: 'Sort the sheet by multiple columns (tiered sort)',
    params: [
      { name: 'rules', type: 'array', description: 'Array of {column, direction} objects in priority order', required: true },
    ],
    examples: ['sort by category then by amount descending', 'sort by date asc, then amount desc'],
  },
  {
    name: 'filter',
    category: 'mutate',
    description: 'Filter visible rows by a column condition',
    params: [
      { name: 'column', type: 'string', description: 'Column letter or header name', required: true },
      { name: 'condition', type: 'string', description: 'equals, notEquals, contains, notContains, startsWith, endsWith, gt, gte, lt, lte, between, notBetween, isEmpty, isNotEmpty, wildcard', required: true },
      { name: 'value', type: 'string', description: 'Comparison value (not needed for isEmpty/isNotEmpty)' },
      { name: 'value2', type: 'string', description: 'Second value for between/notBetween conditions' },
    ],
    examples: [
      'filter rows where amount > 100',
      'show only rows containing Rent',
      'filter between 50 and 200',
      'show only Paid',
      'filter where status is Paid',
      'hide everything under 100',
    ],
  },
  {
    name: 'format_as_table',
    category: 'mutate',
    description: 'Auto-format the data range as a styled table with headers, banded rows, and filters',
    params: [
      { name: 'theme', type: 'string', description: 'Table theme: blue, green, purple, orange, slate, minimal (default: blue)' },
    ],
    examples: [
      'format this as a table',
      'make it look like a proper table',
      'apply table formatting with green theme',
      'make this easier to read',
      'clean up the formatting',
      'tidy up the sheet layout',
    ],
  },
  {
    name: 'add_note',
    category: 'mutate',
    description: 'Add a text note/annotation to a cell',
    params: [
      { name: 'cell', type: 'string', description: 'Cell reference (e.g., "B3")', required: true },
      { name: 'text', type: 'string', description: 'Note content', required: true },
    ],
    examples: ['add a note to B3 saying "unexpected expense"', 'annotate this cell'],
  },
  {
    name: 'remove_note',
    category: 'mutate',
    description: 'Remove a note from a cell',
    params: [
      { name: 'cell', type: 'string', description: 'Cell reference (e.g., "B3")', required: true },
    ],
    examples: ['remove the note on B3', 'clear annotation'],
  },
  {
    name: 'set_checkbox',
    category: 'mutate',
    description: 'Set a cell as a checkbox (true/false toggle)',
    params: [
      { name: 'cell', type: 'string', description: 'Cell reference or range (e.g., "C2" or "C2:C10")', required: true },
      { name: 'checked', type: 'boolean', description: 'Initial checked state (default: false)' },
    ],
    examples: ['make C2:C10 checkboxes', 'add a checkbox to D3', 'set D3 as a paid/unpaid toggle'],
  },
  {
    name: 'set_validation',
    category: 'mutate',
    description:
      'Add data validation to a cell or range: a dropdown list (type "list" with values), numeric min/max (type "number"), text length/contains (type "text"), or a date range (type "date"). Use type "none" to clear existing validation.',
    params: [
      { name: 'range', type: 'string', description: 'A1-style range ("B2:B10"), column letter ("B"), or single cell ("B2")', required: true },
      { name: 'type', type: 'string', description: 'Validation type: "list" | "number" | "text" | "date" | "none" (none clears validation)', required: true },
      { name: 'values', type: 'array', description: 'Allowed string options for the dropdown when type is "list"' },
      { name: 'min', type: 'number', description: 'Minimum value (type "number") or minimum length (type "text")' },
      { name: 'max', type: 'number', description: 'Maximum value (type "number") or maximum length (type "text")' },
      { name: 'containsText', type: 'string', description: 'Required substring for type "text"' },
      { name: 'dateMin', type: 'string', description: 'Earliest allowed date (ISO string) for type "date"' },
      { name: 'dateMax', type: 'string', description: 'Latest allowed date (ISO string) for type "date"' },
      { name: 'message', type: 'string', description: 'Custom error message shown on invalid input' },
    ],
    examples: [
      'add a dropdown with High, Medium, Low to B2:B10',
      'restrict column C to numbers 0-100',
      'only allow dates in column D this year',
      'make column E require text containing @',
      'clear validation on D2:D20',
    ],
  },
  {
    name: 'clear_sheet',
    category: 'mutate',
    description: 'Clear all data from the current sheet',
    params: [],
    examples: ['clear everything', 'start over', 'reset the sheet'],
  },
  {
    name: 'rename_sheet',
    category: 'mutate',
    description: 'Rename the current sheet tab',
    params: [
      { name: 'name', type: 'string', description: 'New sheet name', required: true },
    ],
    examples: ['rename this sheet to January', 'call this tab Expenses'],
  },
  // ─── Read-only analysis (no sheet mutation) ───────────────────────────────
  {
    name: 'find_max',
    category: 'read',
    description: 'Find the maximum value in a column and which row it belongs to',
    params: [
      { name: 'column', type: 'string', description: 'Column letter', required: true },
    ],
    examples: ['what is my biggest expense', 'highest value in B'],
  },
  {
    name: 'find_min',
    category: 'read',
    description: 'Find the minimum value in a column and which row it belongs to',
    params: [
      { name: 'column', type: 'string', description: 'Column letter', required: true },
    ],
    examples: ['smallest expense', 'lowest value in column C'],
  },
  {
    name: 'select_cells',
    category: 'read',
    description: 'Select and scroll to a cell, range, column or row, or to every cell containing a value. Never changes the sheet.',
    params: [
      { name: 'range', type: 'string', description: 'A1 cell or range, "column B", or "row 5"' },
      { name: 'find', type: 'string', description: 'Text or number to search for (case-insensitive). Use instead of range.' },
    ],
    examples: ['go to C5', 'select column B', 'find rent', 'where is the total'],
  },
  {
    name: 'count_rows',
    category: 'read',
    description: 'Count data rows matching a text or numeric condition without changing the sheet',
    params: [
      { name: 'column', type: 'string', description: 'Optional column letter or header. Omit to search each row.' },
      { name: 'operator', type: 'string', description: 'equals, contains, gt, gte, lt, lte, or not_empty', required: true },
      { name: 'value', type: 'string', description: 'Value to compare (not required for not_empty)' },
    ],
    examples: ['count how many are overdue', 'how many rows have status Paid', 'count values over 500'],
  },
  {
    name: 'export_data',
    category: 'read',
    description: 'Download the active sheet as CSV or the workbook as Excel/JSON',
    params: [
      { name: 'format', type: 'string', description: 'csv, xlsx, or json', required: true },
    ],
    examples: ['export this as CSV', 'download as Excel', 'save the workbook as JSON'],
  },
  {
    name: 'analyze_data',
    category: 'read',
    description: 'Analyze the current sheet and provide a plain-English summary',
    params: [],
    examples: ['explain this sheet', 'summarize my expenses'],
  },
  // ─── Templates (gallery / TemplateResolver; hidden from LLM prompt) ───────
  {
    name: 'create_budget_template',
    category: 'template',
    description: 'Build a monthly budget with income, expenses, totals',
    params: [],
    examples: ['build a monthly budget', 'create a budget'],
    hidden: true,
  },
  {
    name: 'create_sales_tracker',
    category: 'template',
    description: 'Create a sales tracking spreadsheet',
    params: [],
    examples: ['track sales', 'revenue tracker'],
    hidden: true,
  },
  {
    name: 'create_invoice',
    category: 'template',
    description: 'Generate a professional invoice template',
    params: [],
    examples: ['make an invoice', 'create a bill'],
    hidden: true,
  },
  {
    name: 'create_project_tracker',
    category: 'template',
    description: 'Create a project/task tracker',
    params: [],
    examples: ['project tracker', 'task list'],
    hidden: true,
  },
  {
    name: 'create_employee_roster',
    category: 'template',
    description: 'Build an employee directory',
    params: [],
    examples: ['employee roster', 'team directory'],
    hidden: true,
  },
  {
    name: 'create_kpi_dashboard',
    category: 'template',
    description: 'Create a KPI metrics dashboard',
    params: [],
    examples: ['kpi dashboard', 'metrics dashboard'],
    hidden: true,
  },
  {
    name: 'create_expense_report',
    category: 'template',
    description: 'Generate an expense report template',
    params: [],
    examples: ['expense report'],
    hidden: true,
  },
  {
    name: 'clean_sheet_data',
    category: 'template',
    description: 'Clean whitespace, normalize headers, trim data',
    params: [],
    examples: ['clean up my data', 'normalize headers'],
    hidden: true,
  },
  {
    name: 'create_chart',
    category: 'template',
    description: 'Create a chart (bar, pie, line, scatter)',
    params: [
      { name: 'type', type: 'string', description: 'bar, pie, line, scatter', required: true },
      { name: 'dataRange', type: 'string', description: 'Data range for the chart' },
    ],
    examples: ['chart my expenses', 'make a pie chart'],
    hidden: true,
  },
  {
    name: 'formula_analyzer',
    category: 'read',
    description: 'Debug and explain a complex formula. Breaks down the logic and identifies potential errors or improvements.',
    params: [
      { name: 'cell', type: 'string', description: 'Cell reference containing the formula to analyze', required: true },
    ],
    examples: ['analyze the formula in C10', 'why is this formula returning an error?', 'explain the logic of this calculation'],
  },
  {
    name: 'multi_sheet_join',
    category: 'mutate',
    description: 'Join data from another sheet into the current sheet based on a common key (like an ID or Name).',
    params: [
      { name: 'sourceSheet', type: 'string', description: 'Name of the sheet to pull data from', required: true },
      { name: 'sourceKey', type: 'string', description: 'Column in the source sheet to match on (e.g. "A")', required: true },
      { name: 'targetKey', type: 'string', description: 'Column in the current sheet to match from (e.g. "A")', required: true },
      { name: 'columnsToCopy', type: 'array', description: 'Array of column letters from source sheet to copy (e.g. ["B", "C"])', required: true },
    ],
    examples: ['pull prices from the Inventory sheet', 'join customer names from the Users tab based on ID'],
  },
  {
    name: 'save_preference',
    category: 'mutate',
    description: 'Save a user preference or instruction for future reference.',
    params: [
      { name: 'preference', type: 'string', description: 'The preference text to remember', required: true },
    ],
    examples: [],
    hidden: true,
  },
  // ─── Sandbox script execution ──────────────────────────────────────────────
  {
    name: 'execute_script',
    category: 'mutate',
    description: 'Execute a JavaScript script against the spreadsheet. Use for complex operations needing loops, conditions, or multi-step logic that cannot be expressed as a single tool call.',
    params: [
      { name: 'code', type: 'string', description: 'JavaScript code to execute in the sandbox', required: true },
      // Not required as a param: the action's top-level `description` is the
      // canonical carrier (parseResponse reads it there), and the sandbox
      // executor falls back to a default. Marking it required here would reject
      // every valid execute_script proposal.
      { name: 'description', type: 'string', description: 'Human-readable description of what the script does' },
    ],
    examples: [
      'fill blanks with the value above',
      'calculate a running total',
      'apply a custom formula to every row based on conditions',
      'transpose selected rows into columns',
      'find duplicates and highlight them',
    ],
  },
  // Multi-step makeover / macro planner output. Created locally (parser/macro),
  // not by the LLM prompt — hidden keeps it off formatToolsForPrompt.
  {
    name: 'execute_macro',
    category: 'mutate',
    description: 'Run a sequenced list of tool steps as one undo group (sheet makeover / multi-clause plan).',
    params: [
      { name: 'steps', type: 'array', description: 'Ordered tool steps: [{tool, params, description?}, ...]', required: true },
    ],
    examples: [],
    hidden: true,
  },
  // ─── Niche gallery templates (hidden from the LLM prompt) ──────────────────
  // Launched from the template gallery; executable everywhere, but excluded
  // from formatToolsForPrompt() to keep the LLM system prompt compact.
  ...NICHE_TEMPLATES.map(([name, description]): ToolDefinition => ({
    name,
    category: 'template',
    description,
    params: [],
    examples: [],
    hidden: true,
  })),
]

/** Canonical (non-alias) tool definitions. */
const CANONICAL_TOOLS = TOOL_REGISTRY.filter((t) => !t.aliasFor)

/** Names of tools that mutate the sheet (includes aliases so legacy calls keep working). */
export const MUTATION_TOOL_NAMES: string[] = TOOL_REGISTRY
  .filter((t) => t.category === 'mutate')
  .map((t) => t.name)

/** Names of template tools (executed by the store's template switch). */
export const TEMPLATE_TOOL_NAMES: string[] = TOOL_REGISTRY
  .filter((t) => t.category === 'template')
  .map((t) => t.name)

/**
 * Tools the client may Apply as sheet changes (mutate + template).
 * Read probes are not Apply actions — see READ_PROBE_TOOL_NAMES / PARSE_ACTION_TOOL_NAMES.
 */
export const ACTION_TOOL_NAMES: string[] = TOOL_REGISTRY
  .filter((t) => t.category === 'mutate' || t.category === 'template')
  .map((t) => t.name)

/**
 * Read-only probes the act-mode LLM may emit in round 1; the client runs them
 * and makes one follow-up LLM call before showing mutate Apply actions.
 */
export const READ_PROBE_TOOL_NAMES = ['count_rows', 'find_max', 'find_min'] as const

export type ReadProbeToolName = (typeof READ_PROBE_TOOL_NAMES)[number]

/** True when `tool` is a bounded act-mode read probe. */
export function isReadProbeTool(tool: string): boolean {
  return (READ_PROBE_TOOL_NAMES as readonly string[]).includes(tool)
}

/**
 * Tools a model may NEVER author in structured output.
 *
 * `execute_macro` is an execution *container*: its nested `steps` are themselves
 * tool calls, and a nested `execute_script` runs arbitrary sandboxed code that
 * `previewExecuteMacro` cannot show cell-by-cell. It is generated locally by the
 * macro planner / makeover (and is hidden from the prompt), so model-authored
 * macros are always dropped rather than applied behind a partial preview.
 */
export const MODEL_UNSAFE_CONTAINER_TOOLS: readonly string[] = ['execute_macro']

/**
 * Server parse allowlist: Apply tools plus read probes (probes never reach Apply UI).
 * Hidden execution containers are excluded so a model cannot smuggle a nested
 * script or a data write inside an `execute_macro` proposal.
 */
export const PARSE_ACTION_TOOL_NAMES: string[] = [
  ...ACTION_TOOL_NAMES.filter((t) => !MODEL_UNSAFE_CONTAINER_TOOLS.includes(t)),
  ...READ_PROBE_TOOL_NAMES,
]

/** Look up a tool definition by name (aliases included). */
export function getToolDefinition(name: string): ToolDefinition | undefined {
  return TOOL_REGISTRY.find((t) => t.name === name)
}

/** Resolve an alias to its canonical tool name; returns the input if not an alias. */
export function resolveToolName(name: string): string {
  return getToolDefinition(name)?.aliasFor ?? name
}

/** Format canonical action tools as a concise list for the LLM system prompt (hidden tools excluded). */
export function formatToolsForPrompt(): string {
  return CANONICAL_TOOLS
    .filter((t) => (t.category === 'mutate' || t.category === 'template') && !t.hidden)
    .map((t) => {
      const params = t.params.length > 0
        ? `{${t.params.map((p) => `${p.name}${p.required ? '' : '?'}`).join(', ')}}`
        : '{}'
      return `- ${t.name}: ${params} — ${t.description}`
    })
    .join('\n')
}
