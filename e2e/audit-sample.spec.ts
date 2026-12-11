import { expect, test } from '@playwright/test'
import { cell, gotoApp } from './helpers'

test('the sample file opens in the Auditor with no file and no account', async ({ page }) => {
  await gotoApp(page, '?audit=1&sample=1')
  await expect(cell(page, 'A1')).toContainText('Rep', { timeout: 20_000 })
  await expect(page.getByText('Typed number inside formulas in F5').first()).toBeVisible({ timeout: 15_000 })
  await expect(page.getByText('Range may exclude adjacent data in C11').first()).toBeVisible()
  expect(new URL(page.url()).searchParams.has('sample')).toBe(false)
})

test('the audit entry card offers the sample', async ({ page }) => {
  await gotoApp(page, '?audit=1')
  await page.getByRole('button', { name: 'Try a sample file' }).click()
  await expect(cell(page, 'A1')).toContainText('Rep', { timeout: 20_000 })
  await expect(page.getByText('Typed number inside formulas in F5').first()).toBeVisible({ timeout: 15_000 })
})
