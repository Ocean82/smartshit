/**
 * Task-based formula finder for the Insert Function dialog.
 * Users describe what they want ("count cells that match"), we point at the function.
 * `{range}` in an example is replaced by the current selection (or a sample range).
 */
export interface FormulaTask {
  goal: string
  /** Extra words people might type that the goal does not contain. */
  keywords: string
  fn: string
  /** Ready-to-use example; may contain `{range}`. */
  example: string
  /** Short "use X instead of Y" guidance. */
  note?: string
}

export const FORMULA_TASKS: FormulaTask[] = [
  // Sum, count, average
  { goal: 'Add up numbers', keywords: 'total sum add', fn: 'SUM', example: '=SUM({range})' },
  { goal: 'Add up numbers that match one condition', keywords: 'conditional total sumif', fn: 'SUMIF', example: '=SUMIF(A2:A100,"East",B2:B100)', note: 'Use SUMIFS when you have more than one condition.' },
  { goal: 'Add up numbers that match several conditions', keywords: 'multiple criteria sumifs', fn: 'SUMIFS', example: '=SUMIFS(C2:C100,A2:A100,"East",B2:B100,">100")' },
  { goal: 'Count cells that contain numbers', keywords: 'how many', fn: 'COUNT', example: '=COUNT({range})', note: 'COUNTA counts any non-empty cell, including text.' },
  { goal: 'Count cells that are not empty', keywords: 'filled populated', fn: 'COUNTA', example: '=COUNTA({range})' },
  { goal: 'Count empty cells', keywords: 'blank missing', fn: 'COUNTBLANK', example: '=COUNTBLANK({range})' },
  { goal: 'Count cells that match a condition', keywords: 'how many countif', fn: 'COUNTIF', example: '=COUNTIF({range},">50")', note: 'Use COUNTIFS for more than one condition.' },
  { goal: 'Count cells that match several conditions', keywords: 'multiple criteria countifs', fn: 'COUNTIFS', example: '=COUNTIFS(A2:A100,"East",B2:B100,">100")' },
  { goal: 'Find the average', keywords: 'mean', fn: 'AVERAGE', example: '=AVERAGE({range})' },
  { goal: 'Find the average of values that match a condition', keywords: 'conditional mean averageif', fn: 'AVERAGEIF', example: '=AVERAGEIF(A2:A100,"East",B2:B100)' },
  { goal: 'Find the middle value', keywords: 'median', fn: 'MEDIAN', example: '=MEDIAN({range})' },
  { goal: 'Find the biggest or smallest value', keywords: 'maximum minimum highest lowest max min', fn: 'MAX', example: '=MAX({range})', note: 'Use MIN for the smallest value.' },
  { goal: 'Find the 2nd, 3rd or nth largest value', keywords: 'top rank nth', fn: 'LARGE', example: '=LARGE({range},2)', note: 'SMALL does the same from the bottom.' },
  { goal: 'Rank a value in a list', keywords: 'position order standing', fn: 'RANK', example: '=RANK(B2,{range})' },
  { goal: 'Multiply two columns and add the results', keywords: 'weighted average price quantity revenue sumproduct', fn: 'SUMPRODUCT', example: '=SUMPRODUCT(B2:B100,C2:C100)' },
  // Lookup
  { goal: 'Look up a value in a table', keywords: 'find price by name vlookup search table', fn: 'XLOOKUP', example: '=XLOOKUP(E2,A2:A100,B2:B100,"Not found")', note: 'XLOOKUP replaces VLOOKUP: it looks in any direction and needs no column number.' },
  { goal: 'Look up a value in the first column of a table', keywords: 'vlookup vertical', fn: 'VLOOKUP', example: '=VLOOKUP(E2,A2:C100,2,FALSE)', note: 'Use FALSE as the last argument for an exact match.' },
  { goal: 'Look up a value using both row and column', keywords: 'two way index match lookup', fn: 'INDEX', example: '=INDEX(B2:D10,MATCH(F1,A2:A10,0),MATCH(G1,B1:D1,0))' },
  { goal: 'Find the position of a value in a list', keywords: 'row number where match', fn: 'MATCH', example: '=MATCH(E2,A2:A100,0)' },
  { goal: 'Return all rows that meet a condition', keywords: 'filter list extract subset', fn: 'FILTER', example: '=FILTER(A2:C100,B2:B100>100,"No results")' },
  { goal: 'Remove duplicates from a list', keywords: 'unique distinct dedupe', fn: 'UNIQUE', example: '=UNIQUE({range})' },
  { goal: 'Sort a list', keywords: 'order ascending descending', fn: 'SORT', example: '=SORT({range},1,TRUE)' },
  // Logic
  { goal: 'Show one result or another depending on a test', keywords: 'if then else condition', fn: 'IF', example: '=IF(A2>100,"High","Low")' },
  { goal: 'Check several conditions in order', keywords: 'nested if grade tiers', fn: 'IFS', example: '=IFS(A2>=90,"A",A2>=80,"B",TRUE,"C")', note: 'IFS is easier to read than IF inside IF.' },
  { goal: 'Replace an error with something else', keywords: 'hide #n/a #div/0 error', fn: 'IFERROR', example: '=IFERROR(A2/B2,0)' },
  { goal: 'Check that all of several conditions are true', keywords: 'and both', fn: 'AND', example: '=AND(A2>0,B2<100)', note: 'OR returns TRUE if any one is true.' },
  { goal: 'Map a value to a label', keywords: 'switch case lookup code', fn: 'SWITCH', example: '=SWITCH(A2,1,"Low",2,"Medium",3,"High","Unknown")' },
  { goal: 'Check whether a cell is empty', keywords: 'blank', fn: 'ISBLANK', example: '=ISBLANK(A2)' },
  // Text
  { goal: 'Join text from several cells', keywords: 'combine concatenate merge names', fn: 'TEXTJOIN', example: '=TEXTJOIN(" ",TRUE,A2:C2)', note: 'TEXTJOIN adds a separator and can skip empty cells.' },
  { goal: 'Take the first characters of text', keywords: 'left start prefix', fn: 'LEFT', example: '=LEFT(A2,3)', note: 'RIGHT takes from the end, MID from the middle.' },
  { goal: 'Take characters from the middle of text', keywords: 'substring extract', fn: 'MID', example: '=MID(A2,4,5)' },
  { goal: 'Split text at a character', keywords: 'separate first name last name before after', fn: 'LEFT', example: '=LEFT(A2,FIND(" ",A2)-1)', note: 'Use MID or RIGHT with FIND for the part after the character.' },
  { goal: 'Remove extra spaces', keywords: 'clean trim whitespace', fn: 'TRIM', example: '=TRIM(A2)' },
  { goal: 'Replace part of some text', keywords: 'find and replace swap', fn: 'SUBSTITUTE', example: '=SUBSTITUTE(A2,"old","new")' },
  { goal: 'Change text to upper, lower or title case', keywords: 'capitalize uppercase lowercase proper', fn: 'PROPER', example: '=PROPER(A2)', note: 'UPPER and LOWER do the other cases.' },
  { goal: 'Count characters in text', keywords: 'length', fn: 'LEN', example: '=LEN(A2)' },
  { goal: 'Find where text appears inside other text', keywords: 'position contains search', fn: 'SEARCH', example: '=SEARCH("abc",A2)', note: 'FIND is the same but case-sensitive.' },
  { goal: 'Format a number or date as text', keywords: 'text format currency percent', fn: 'TEXT', example: '=TEXT(A2,"$#,##0.00")' },
  { goal: 'Turn text into a number', keywords: 'convert value', fn: 'VALUE', example: '=VALUE(A2)' },
  // Dates
  { goal: "Get today's date", keywords: 'current now', fn: 'TODAY', example: '=TODAY()', note: 'NOW also includes the time.' },
  { goal: 'Count days, months or years between two dates', keywords: 'difference age duration', fn: 'DATEDIF', example: '=DATEDIF(A2,B2,"D")', note: 'Use "M" for months or "Y" for years.' },
  { goal: 'Count working days between two dates', keywords: 'business days weekdays', fn: 'NETWORKDAYS', example: '=NETWORKDAYS(A2,B2)' },
  { goal: 'Add months to a date', keywords: 'next month future due', fn: 'EDATE', example: '=EDATE(A2,3)' },
  { goal: 'Get the last day of a month', keywords: 'end of month', fn: 'EOMONTH', example: '=EOMONTH(A2,0)' },
  { goal: 'Build a date from year, month and day', keywords: 'create combine', fn: 'DATE', example: '=DATE(2025,12,31)' },
  { goal: 'Get the year, month or day from a date', keywords: 'extract', fn: 'YEAR', example: '=YEAR(A2)', note: 'MONTH and DAY work the same way.' },
  // Numbers and money
  { goal: 'Round a number', keywords: 'decimals places', fn: 'ROUND', example: '=ROUND(A2,2)' },
  { goal: 'Get the remainder after dividing', keywords: 'modulo even odd', fn: 'MOD', example: '=MOD(A2,2)' },
  { goal: 'Pick a random whole number', keywords: 'random between', fn: 'RANDBETWEEN', example: '=RANDBETWEEN(1,100)' },
  { goal: 'Work out a loan payment', keywords: 'mortgage monthly payment interest', fn: 'PMT', example: '=PMT(5%/12,60,-20000)' },
  { goal: 'Work out the value of future cash flows today', keywords: 'net present value discount', fn: 'NPV', example: '=NPV(8%,B2:B6)' },
]

export interface TaskMatch {
  task: FormulaTask
  score: number
}

/** Rank tasks by how many typed words appear in the goal, keywords or function name. Empty query returns nothing. */
export function searchTasks(query: string, tasks: FormulaTask[] = FORMULA_TASKS): TaskMatch[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const out: TaskMatch[] = []
  for (const task of tasks) {
    const goal = task.goal.toLowerCase()
    const hay = `${goal} ${task.keywords.toLowerCase()} ${task.fn.toLowerCase()}`
    let score = 0
    for (const w of words) {
      if (goal.includes(w)) score += 3
      else if (hay.includes(w)) score += 2
      else { score = 0; break } // every word must match somewhere
    }
    if (score > 0) out.push({ task, score })
  }
  return out.sort((a, b) => b.score - a.score)
}

/** Replace `{range}` with the selection when it spans several cells, else a sample range. */
export function fillExample(example: string, selectionRef: string): string {
  const range = selectionRef.includes(':') ? selectionRef : 'A2:A100'
  return example.replace(/\{range\}/g, range)
}
