import { describe, expect, it } from 'vitest'
import { dateToSerial, toSerial } from './dateSerial'

describe('toSerial', () => {
  it('matches Excel and rejects impossible dates', () => {
    expect(toSerial(2024, 1, 15)).toBe(45306)
    expect(toSerial(2024, 2, 29)).toBe(45351)
    expect(toSerial(2023, 2, 29)).toBeNull()
  })
})

describe('dateToSerial', () => {
  it('reads a Date in UTC and keeps the time of day', () => {
    expect(dateToSerial(new Date(Date.UTC(2024, 0, 15)))).toBe(45306)
    expect(dateToSerial(new Date(Date.UTC(2024, 0, 15, 12)))).toBe(45306.5)
  })
})