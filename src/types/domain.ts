/**
 * Domain Types
 *
 * Core spreadsheet data structures - pure domain logic, no UI concerns.
 */

/** Cell hyperlink metadata. v1 uses `url`; `displayText` reserved for later. */
export interface Hyperlink {
  url: string;
  displayText?: string;
}

export interface CellData {
  value: string | number | boolean | null;
  formula?: string;
  displayValue?: string;
  format?: CellFormat;
  validation?: DataValidation;
  validationError?: string;
  hyperlink?: Hyperlink;
}

export interface CellFormat {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  /** Strikethrough text decoration (independent of underline; both can be set). */
  strikethrough?: boolean;
  /** Font family name, e.g. "Arial", "Times New Roman", "Courier New". */
  fontFamily?: string;
  /** Vertical alignment of cell content. Only applies when explicitly set. */
  verticalAlign?: 'top' | 'middle' | 'bottom';
  /** When true, long text wraps within the cell instead of truncating. */
  textWrap?: boolean;
  fontSize?: number;
  fontColor?: string;
  bgColor?: string;
  textAlign?: 'left' | 'center' | 'right';
  numberFormat?: string;
  borders?: {
    top?: string;
    right?: string;
    bottom?: string;
    left?: string;
  };
  conditionalRules?: ConditionalRule[];
}

export interface ConditionalRule {
  type: ConditionalRuleType;
  value: number | string;
  value2?: number | string;
  style: Partial<CellFormat>;
  /** Fill color for data-bar rules (defaults to a soft blue). */
  dataBarColor?: string;
  /** Negative color for data bars (defaults to red). */
  dataBarNegativeColor?: string;
  /** Whether data bar shows gradient fill. */
  dataBarGradient?: boolean;
  /** Color scale configuration (2 or 3 color stops). */
  colorScaleConfig?: ColorScaleStop[];
  /** Icon set configuration. */
  iconSetConfig?: IconSetConfig;
  /** When true, stop evaluating subsequent rules if this rule matches. */
  stopIfTrue?: boolean;
}

export type ConditionalRuleType =
  | 'greaterThan'
  | 'lessThan'
  | 'equals'
  | 'notEquals'
  | 'between'
  | 'notBetween'
  | 'text'
  | 'colorScale'
  | 'dataBar'
  | 'iconSet'
  | 'duplicateValues'
  | 'uniqueValues'
  | 'top10'
  | 'bottom10'
  | 'aboveAverage'
  | 'belowAverage';

export interface ColorScaleStop {
  /** Position type: 'min' | 'max' | 'percent' | 'percentile' | 'number' */
  type: 'min' | 'max' | 'percent' | 'percentile' | 'number';
  /** Value for 'percent', 'percentile', 'number' types. */
  value?: number;
  /** CSS color string. */
  color: string;
}

export interface IconSetConfig {
  /** Icon set type name (e.g., '3Arrows', '3TrafficLights', '5Rating'). */
  iconSetType: IconSetType;
  /** Thresholds (as percentages) for switching icons. Length = iconCount - 1. */
  thresholds: number[];
  /** Whether to show the cell value alongside the icon. */
  showValue?: boolean;
  /** Whether to reverse the icon order. */
  reverseOrder?: boolean;
}

export type IconSetType =
  | '3Arrows'
  | '3ArrowsGray'
  | '3TrafficLights'
  | '3Signs'
  | '3Flags'
  | '3Stars'
  | '3Symbols'
  | '4Arrows'
  | '4ArrowsGray'
  | '4TrafficLights'
  | '4Rating'
  | '5Arrows'
  | '5ArrowsGray'
  | '5Rating'
  | '5Quarters';

export interface DataValidation {
  type: 'number' | 'text' | 'date' | 'list' | 'custom' | 'checkbox';
  /** Criteria/operator for the validation rule */
  criteria?: string;
  /** Allowed values for list type */
  values?: string[];
  /** Minimum value (number) or minimum length (text) */
  min?: number;
  /** Maximum value (number) or maximum length (text) */
  max?: number;
  /** Custom error message */
  message?: string;
  /** Text to check for contains/startsWith/endsWith (text type) */
  containsText?: string;
  /** Minimum date (ISO string) for date range validation */
  dateMin?: string;
  /** Maximum date (ISO string) for date range validation */
  dateMax?: string;
  /** Value when checkbox is checked (default: "TRUE"). Only for checkbox type. */
  checkedValue?: string;
  /** Value when checkbox is unchecked (default: "FALSE"). Only for checkbox type. */
  uncheckedValue?: string;
}

export interface PivotField {
  sourceColumn: string;
  aggregation: 'sum' | 'count' | 'average' | 'min' | 'max' | 'distinctCount';
  label?: string;
}

export interface PivotConfig {
  sourceSheetId: string;
  sourceRange: { startRow: number; endRow: number; startCol: number; endCol: number };
  rows: PivotField[];
  columns: PivotField[];
  values: PivotField[];
  hasHeader?: boolean;
}

export interface PivotResult {
  headers: string[];
  rows: Array<(string | number)[]>;
  grandTotals: (string | number)[];
}

export interface FilterConfig {
  column: number;
  /** Allow-list of values (legacy / multi-select). */
  values?: (string | number)[];
  /** Comparison operator for dialog-driven filters. */
  condition?: FilterConditionType;
  /** Single comparison value for comparison filters. */
  value?: string | number;
  /** Second value for 'between'/'notBetween' conditions. */
  value2?: string | number;
  /** Whether to include blank cells (defaults to false). */
  includeBlank?: boolean;
  /** Logical join when multiple conditions on same column: 'and' | 'or'. Default: 'and'. */
  logic?: 'and' | 'or';
}

export type FilterConditionType =
  | 'equals'
  | 'notEquals'
  | 'contains'
  | 'notContains'
  | 'startsWith'
  | 'endsWith'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'between'
  | 'notBetween'
  | 'isEmpty'
  | 'isNotEmpty'
  | 'wildcard';

export interface SortConfig {
  column: number;
  direction: 'asc' | 'desc';
}

/** Multi-column sort: ordered list of sort rules applied sequentially. */
export interface MultiSortConfig {
  rules: SortRule[];
  hasHeader?: boolean;
}

export interface SortRule {
  column: number;
  direction: 'asc' | 'desc';
}

export interface SheetData {
  id: string;
  name: string;
  cells: Record<string, CellData>;
  columnWidths: Record<number, number>;
  rowHeights: Record<number, number>;
  /** Sheet rows omitted from the grid display (keys are 0-based row indices). */
  hiddenRows?: Record<number, true>;
  /** Sheet columns omitted from the grid display (keys are 0-based col indices). */
  hiddenCols?: Record<number, true>;
  /** Tab accent color (CSS). */
  tabColor?: string;
  /** When true, sheet is omitted from the main tab strip. */
  hidden?: boolean;
  frozenRows?: number;
  frozenCols?: number;
  /**
   * The sheet's filter, saved with the workbook like Excel's per-sheet AutoFilter. Present (even
   * empty) means the filter is turned on and the headers show filter buttons; absent means off.
   * The store mirrors the active sheet's value in `filterOn` / `activeFilters`.
   */
  filters?: FilterConfig[];
  sortConfig?: SortConfig;
  charts?: ChartConfig[];
  /** Floating images over the grid (absolute x/y within the sheet viewport overlay). */
  images?: SheetImage[];
  mergedCells?: string[];
  pivotConfig?: PivotConfig;
  pivotResult?: PivotResult;
}

/** Floating image on a sheet. `src` is a data URL for v1 persistence. */
export interface SheetImage {
  id: string;
  /** ponytail: data URL; move to workbook asset map / IndexedDB if JSON size hurts. */
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ChartSnapshot {
  labels: string[];
  series: { label: string; values: number[]; color?: string }[];
}

export interface ChartConfig {
  id: string;
  type: 'bar' | 'line' | 'pie' | 'scatter' | 'area' | 'column';
  title: string;
  dataRange: string;
  labelRange?: string;
  position: { x: number; y: number; width: number; height: number };
  colors?: string[];
  /** Multi-series definitions. When present, each series is plotted separately. */
  series?: ChartSeries[];
  /** Pre-aggregated data snapshot. When present, the renderer uses this
   *  instead of reading cell ranges. Produced by goal-driven grouped charts. */
  snapshot?: ChartSnapshot;
  /** Trend line configuration. Only applies to line/scatter/area/column/bar charts. */
  trendLine?: TrendLineConfig;
  /** Axis configuration (min/max, labels, gridlines). */
  axisConfig?: AxisConfig;
}

export interface ChartSeries {
  /** Column or range for this series data values */
  dataRange: string;
  /** Series display name (shown in legend) */
  label: string;
  /** Optional color override for this series */
  color?: string;
}

export interface TrendLineConfig {
  type: 'linear' | 'exponential' | 'polynomial' | 'movingAverage';
  /** Polynomial degree (only for type: 'polynomial'). Defaults to 2. */
  degree?: number;
  /** Window size for moving average. Defaults to 3. */
  period?: number;
  /** Color of the trend line */
  color?: string;
  /** Show the equation label on chart */
  showEquation?: boolean;
}

export interface AxisConfig {
  /** Custom Y-axis minimum value (auto-scaled if omitted) */
  yMin?: number;
  /** Custom Y-axis maximum value (auto-scaled if omitted) */
  yMax?: number;
  /** X-axis label */
  xLabel?: string;
  /** Y-axis label */
  yLabel?: string;
  /** Show gridlines (defaults to true) */
  showGrid?: boolean;
}

export interface NamedRange {
  name: string;
  sheetId: string;
  /** Absolute A1 range on `sheetId`, e.g. "$B$2:$B$100". */
  range: string;
}

export interface WorkbookData {
  id: string;
  name: string;
  sheets: SheetData[];
  activeSheetId: string;
  createdAt: number;
  updatedAt: number;
  /** Workbook-scoped named ranges (formula engine expands these on eval). */
  namedRanges?: NamedRange[];
  /** Registered ONNX model assets, keyed by name */
  modelAssets?: Record<string, import('@/onnx/types').ModelAsset>;
}

export interface FileItem {
  id: string;
  name: string;
  type: 'file' | 'folder';
  parentId: string | null;
  workbookId?: string;
  /** Set when moved to Trash (epoch ms). Trashed items are hidden and purged after 30 days. */
  deletedAt?: number;
  /** Id of the trashed folder that took this item with it; restoring that folder restores the item. */
  trashedWith?: string;
  /** Cloud workbook id this file syncs to. Absent = local-only, not yet in cloud. */
  cloudWorkbookId?: string;
  children?: string[];
  createdAt: number;
  updatedAt: number;
}

export type CellRef = { row: number; col: number };

export interface Selection {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
}