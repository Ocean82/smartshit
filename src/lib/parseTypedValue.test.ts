import { describe, expect, it } from 'vitest'
import { inferFormulaFormat, inheritFormulaFormat, localeDateOrder, localeNumberSeparators, parseDateText, parseTypedValue, resolveAiValue } from './parseTypedValue'

const parse = (s: string) => parseTypedValue(s)
const serial = (y: number, m: number, d: number) => (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86_400_000

describe('parseTypedValue', () => {
  it('keeps blank, whitespace and ordinary text as they are', () => {
    expect(parse('')).toEqual({ value: null })
    expect(parse('   ')).toEqual({ value: '   ' })
    expect(parse('hello')).toEqual({ value: 'hello' })
    expect(parse('Q3 2024')).toEqual({ value: 'Q3 2024' })
  })

  it('reads plain numbers, and no other JavaScript number syntax', () => {
    expect(parse('5')).toEqual({ value: 5 })
    expect(parse('-2.5')).toEqual({ value: -2.5 })
    expect(parse('.5')).toEqual({ value: 0.5 })
    expect(parse('1e3')).toEqual({ value: 1000 })
    for (const odd of ['0x1F', 'Infinity', '-Infinity', '0b11', '1_000']) expect(parse(odd)).toEqual({ value: odd })
  })

  it('reads booleans in any case', () => {
    expect(parse('TRUE')).toEqual({ value: true })
    expect(parse('false')).toEqual({ value: false })
  })

  it('lets a leading apostrophe force text', () => {
    expect(parse("'123")).toEqual({ value: '123' })
    expect(parse("'1/15/2024")).toEqual({ value: '1/15/2024' })
  })

  it('reads thousands separators, with a format that matches what was typed', () => {
    expect(parse('1,200')).toEqual({ value: 1200, numberFormat: 'number-int' })
    expect(parse('-1,234.5')).toEqual({ value: -1234.5, numberFormat: 'number' })
    expect(parse('1,20')).toEqual({ value: '1,20' })
  })

  it('reads currency, including negatives', () => {
    expect(parse('$5')).toEqual({ value: 5, numberFormat: 'currency-int' })
    expect(parse('$1,234.56')).toEqual({ value: 1234.56, numberFormat: 'currency' })
    expect(parse('-$5')).toEqual({ value: -5, numberFormat: 'currency-int' })
    expect(parse('($5.50)')).toEqual({ value: -5.5, numberFormat: 'currency' })
    expect(parse('\u00A310')).toEqual({ value: 10, numberFormat: 'currency-gbp' })
    expect(parse('\u20AC10')).toEqual({ value: 10, numberFormat: 'currency-eur' })
    expect(parse('$')).toEqual({ value: '$' })
    expect(parse('($5')).toEqual({ value: '($5' })
  })

  it('reads percentages as fractions', () => {
    expect(parse('12%')).toEqual({ value: 0.12, numberFormat: 'percent-int' })
    expect(parse('12.3%')).toEqual({ value: 0.123, numberFormat: 'percent' })
    expect(parse('-5%')).toEqual({ value: -0.05, numberFormat: 'percent-int' })
  })

  it('reads a number in parentheses as negative', () => {
    expect(parse('(30)')).toEqual({ value: -30 })
    expect(parse('(1,200.5)')).toEqual({ value: -1200.5 })
  })

  it('reads dates as serials with a matching format', () => {
    expect(parse('1/15/2024')).toEqual({ value: serial(2024, 1, 15), numberFormat: 'date' })
    expect(parse('2024-01-15')).toEqual({ value: serial(2024, 1, 15), numberFormat: 'date-iso' })
    expect(parse('Jan 15, 2024')).toEqual({ value: serial(2024, 1, 15), numberFormat: 'date-long' })
    expect(parse('January 15 2024')).toEqual({ value: serial(2024, 1, 15), numberFormat: 'date-long' })
    expect(parse('15-Jan-2024')).toEqual({ value: serial(2024, 1, 15), numberFormat: 'date-long' })
    expect(parse('1/15/24')).toEqual({ value: serial(2024, 1, 15), numberFormat: 'date' })
    expect(parse('1/15/99')).toEqual({ value: serial(1999, 1, 15), numberFormat: 'date' })
  })

  it('reads a first part above 12 as day-first', () => {
    expect(parse('15/1/2024')).toEqual({ value: serial(2024, 1, 15), numberFormat: 'date-short-eu' })
  })

  it('leaves impossible dates, year-less forms and lookalikes as text', () => {
    for (const text of ['2/30/2024', '13/13/2024', '3/4', '1-2', '2024-13-01', 'Foo 15, 2024', 'Mayhem 5, 2024']) {
      expect(parse(text)).toEqual({ value: text })
    }
  })

  it('reads times as day fractions', () => {
    expect(parse('15:45')).toEqual({ value: (15 * 60 + 45) / 1440, numberFormat: 'time-24' })
    expect(parse('3:45 PM')).toEqual({ value: (15 * 60 + 45) / 1440, numberFormat: 'time' })
    expect(parse('12:00 AM')).toEqual({ value: 0, numberFormat: 'time' })
    expect(parse('3:45:30 pm').numberFormat).toBe('time-seconds')
    expect(parse('25:00')).toEqual({ value: '25:00' })
    expect(parse('13:00 PM')).toEqual({ value: '13:00 PM' })
  })
})

describe('inferFormulaFormat', () => {
  it('formats a date or time function result, with or without a day offset', () => {
    expect(inferFormulaFormat('=TODAY()')).toBe('date')
    expect(inferFormulaFormat('=today()+30')).toBe('date')
    expect(inferFormulaFormat('=DATE(2024,1,15)')).toBe('date')
    expect(inferFormulaFormat('=EDATE(DATE(2024,1,31),1)')).toBe('date')
    expect(inferFormulaFormat('=NOW()')).toBe('datetime')
    expect(inferFormulaFormat('=TIME(14,30,0)')).toBe('time')
  })
  it('leaves a day count, other functions and mixed formulas unformatted', () => {
    expect(inferFormulaFormat('=TODAY()-DATE(2024,1,1)')).toBeUndefined()
    expect(inferFormulaFormat('=DAYS(TODAY(),A1)')).toBeUndefined()
    expect(inferFormulaFormat('=YEAR(TODAY())')).toBeUndefined()
    expect(inferFormulaFormat('=A1+30')).toBeUndefined()
    expect(inferFormulaFormat('=TODAY()*2')).toBeUndefined()
  })
})

describe('inheritFormulaFormat', () => {
  const formats: Record<string, string> = { A1: 'date-iso', B1: 'time', C1: 'currency', D1: '' }
  const formatOf = (id: string) => formats[id]
  it('takes the date or time format of the referenced cell, with or without an offset', () => {
    expect(inheritFormulaFormat('=A1', formatOf)).toBe('date-iso')
    expect(inheritFormulaFormat('=a1+30', formatOf)).toBe('date-iso')
    expect(inheritFormulaFormat('=$A$1 - 7', formatOf)).toBe('date-iso')
    expect(inheritFormulaFormat('=B1+0.5', formatOf)).toBe('time')
  })
  it('ignores other formats, other cells and anything more complex', () => {
    expect(inheritFormulaFormat('=C1+1', formatOf)).toBeUndefined()
    expect(inheritFormulaFormat('=D1', formatOf)).toBeUndefined()
    expect(inheritFormulaFormat('=Z9', formatOf)).toBeUndefined()
    expect(inheritFormulaFormat('=A1*2', formatOf)).toBeUndefined()
    expect(inheritFormulaFormat('=A1+B1', formatOf)).toBeUndefined()
  })
})

describe('date order', () => {
  it('reads an ambiguous date by the given order, falling back when it is impossible', () => {
    expect(parseTypedValue('3/4/2024', 'mdy')).toEqual({ value: serial(2024, 3, 4), numberFormat: 'date' })
    expect(parseTypedValue('3/4/2024', 'dmy')).toEqual({ value: serial(2024, 4, 3), numberFormat: 'date-short-eu' })
    expect(parseTypedValue('15/1/2024', 'mdy')).toEqual({ value: serial(2024, 1, 15), numberFormat: 'date-short-eu' })
    expect(parseTypedValue('1/15/2024', 'dmy')).toEqual({ value: serial(2024, 1, 15), numberFormat: 'date' })
    expect(parseTypedValue('31/2/2024', 'dmy')).toEqual({ value: '31/2/2024' })
  })
  it('reads a year-first date the same way in every locale', () => {
    expect(parseTypedValue('2024/1/15', 'dmy')).toEqual({ value: serial(2024, 1, 15), numberFormat: 'date-iso' })
    expect(parseTypedValue('2024.01.15', 'mdy')).toEqual({ value: serial(2024, 1, 15), numberFormat: 'date-iso' })
  })
  it('takes the order from the browser locale', () => {
    expect(['mdy', 'dmy']).toContain(localeDateOrder())
  })
})

describe('resolveAiValue', () => {
  it('passes numbers, booleans and null through', () => {
    expect(resolveAiValue(42)).toEqual({ value: 42 })
    expect(resolveAiValue(true)).toEqual({ value: true })
    expect(resolveAiValue(null)).toEqual({ value: null })
    expect(resolveAiValue(undefined)).toEqual({ value: null })
  })
  it('reads strings as if typed', () => {
    expect(resolveAiValue('1,200')).toEqual({ value: 1200, numberFormat: 'number-int' })
    expect(resolveAiValue('12%')).toEqual({ value: 0.12, numberFormat: 'percent-int' })
    expect(resolveAiValue('2024-01-15')).toEqual({ value: serial(2024, 1, 15), numberFormat: 'date-iso' })
    expect(resolveAiValue('Revenue')).toEqual({ value: 'Revenue' })
  })
  it('keeps identifiers as text', () => {
    expect(resolveAiValue('007')).toEqual({ value: '007' })
    expect(resolveAiValue('02134')).toEqual({ value: '02134' })
    expect(resolveAiValue('4111111111111111')).toEqual({ value: '4111111111111111' })
    expect(resolveAiValue('0.5')).toEqual({ value: 0.5 })
  })
  it('keeps the cell format and honours a Text-formatted cell', () => {
    expect(resolveAiValue('$5', 'currency-eur')).toEqual({ value: 5 })
    expect(resolveAiValue('1,200', 'text')).toEqual({ value: '1,200' })
  })
})

describe('decimal-comma locales', () => {
  const de = { decimal: ',', dateOrder: 'dmy' } as const
  const us = { decimal: '.', dateOrder: 'mdy' } as const
  const NBSP = '\u00a0'
  const NARROW = '\u202f'

  it('reads a decimal comma', () => {
    expect(parseTypedValue('1,5', de)).toEqual({ value: 1.5 })
    expect(parseTypedValue('-0,25', de)).toEqual({ value: -0.25 })
    expect(parseTypedValue(',5', de)).toEqual({ value: ',5' })
  })

  it('reads dot, space and apostrophe thousands separators', () => {
    expect(parseTypedValue('1.234,56', de)).toEqual({ value: 1234.56, numberFormat: 'number' })
    expect(parseTypedValue('1.234.567', de)).toEqual({ value: 1234567, numberFormat: 'number-int' })
    expect(parseTypedValue(`1${NBSP}234,5`, de)).toEqual({ value: 1234.5, numberFormat: 'number' })
    expect(parseTypedValue(`1${NARROW}234`, de)).toEqual({ value: 1234, numberFormat: 'number-int' })
    expect(parseTypedValue("1'234,5", de)).toEqual({ value: 1234.5, numberFormat: 'number' })
  })

  it('reads a lone dot with three digits after it as thousands, as Excel does there', () => {
    expect(parseTypedValue('1.234', de)).toEqual({ value: 1234, numberFormat: 'number-int' })
    expect(parseTypedValue('1.5', de)).toEqual({ value: 1.5 })
  })

  it('reads currency before or after the amount, percents and negatives', () => {
    expect(parseTypedValue('5,50 \u20AC', de)).toEqual({ value: 5.5, numberFormat: 'currency-eur' })
    expect(parseTypedValue('1.234,56\u20AC', de)).toEqual({ value: 1234.56, numberFormat: 'currency-eur' })
    expect(parseTypedValue('-5 \u20AC', de)).toEqual({ value: -5, numberFormat: 'currency-eur' })
    expect(parseTypedValue('(5,50 \u20AC)', de)).toEqual({ value: -5.5, numberFormat: 'currency-eur' })
    expect(parseTypedValue('12,5 %', de)).toEqual({ value: 0.125, numberFormat: 'percent' })
    expect(parseTypedValue('(30,5)', de)).toEqual({ value: -30.5 })
  })

  it('reads dotted dates, day first', () => {
    expect(parseTypedValue('15.01.2024', de)).toEqual({ value: serial(2024, 1, 15), numberFormat: 'date-short-eu' })
    expect(parseTypedValue('3.4.24', de)).toEqual({ value: serial(2024, 4, 3), numberFormat: 'date-short-eu' })
    expect(parseDateText('31.2.2024', de)).toBeNull()
  })

  it('leaves text that only looks like a number alone', () => {
    for (const text of ['1,2,3', '1,5,', '12 apples', '1.2.3.4', 'Q3 2024', '10,5x', '1 2']) {
      expect(parseTypedValue(text, de), text).toEqual({ value: text })
    }
  })

  it('does not disturb times or other dates', () => {
    expect(parseTypedValue('15:45', de)).toEqual({ value: (15 * 60 + 45) / 1440, numberFormat: 'time-24' })
    expect(parseTypedValue('2024-01-15', de)).toEqual({ value: serial(2024, 1, 15), numberFormat: 'date-iso' })
    expect(parseTypedValue('15 Jan 2024', de).numberFormat).toBe('date-long')
  })

  it('changes nothing where the decimal is a dot', () => {
    expect(parseTypedValue('1,5', us)).toEqual({ value: '1,5' })
    expect(parseTypedValue('1,200', us)).toEqual({ value: 1200, numberFormat: 'number-int' })
    expect(parseTypedValue('1.234', us)).toEqual({ value: 1.234 })
    expect(parseTypedValue('15.01.2024', us)).toEqual({ value: '15.01.2024' })
    expect(parseTypedValue('5 \u20AC', us)).toEqual({ value: '5 \u20AC' })
  })

  it('applies to the assistant parser and the Text format too', () => {
    expect(resolveAiValue('1.234,5', undefined, de)).toEqual({ value: 1234.5, numberFormat: 'number' })
    expect(resolveAiValue('1,5', 'text', de)).toEqual({ value: '1,5' })
  })

  it('reads the separators from the browser locale', () => {
    const sep = localeNumberSeparators()
    expect(['.', ',']).toContain(sep.decimal)
    expect(sep.group.length).toBeGreaterThan(0)
  })
})