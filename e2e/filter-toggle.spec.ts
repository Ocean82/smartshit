/** Filter on/off like Excel (Data > Filter) and Google Sheets (Create a filter): Ctrl/Cmd+Shift+L. */
import { expect, test, type Page } from '@playwright/test'
import { cell, editCell, gotoApp } from './helpers'

const filterButtons = (page: Page) => page.locator('[data-filter-button]')
const colHeader = (page: Page, col: number) => page.locator(`[data-col-header="${col}"]`)

async function seedFruit(page: Page) {
  await editCell(page, 'A1', 'Fruit')
  await editCell(page, 'B1', 'Qty')
  await editCell(page, 'A2', 'apple')
  await editCell(page, 'A3', 'banana')
  await editCell(page, 'A4', 'cherry')
  await editCell(page, 'B2', '1')
  await editCell(page, 'B3', '2')
  await editCell(page, 'B4', '3')
  await cell(page, 'A1').click()
}

test('no filter buttons until the filter is turned on; a header press selects the column', async ({ page }) => {
  await gotoApp(page)
  await seedFruit(page)
  await expect(filterButtons(page)).toHaveCount(0)
  await colHeader(page, 1).click() // centre of the header, where the hidden button used to sit
  await expect(page.getByLabel('Column filter')).toHaveCount(0)
  await expect(colHeader(page, 1)).toHaveClass(/bg-blue-100/)
})

test('Ctrl+Shift+L shows a button on each data column, filtering works, and turning it off shows every row', async ({ page }) => {
  await gotoApp(page)
  await seedFruit(page)
  await page.keyboard.press('Control+Shift+L')
  await expect(filterButtons(page)).toHaveCount(2) // A and B hold data; C onward do not
  await expect(page.getByTitle('Remove filter (Ctrl+Shift+L)')).toBeVisible()

  await page.getByLabel('Filter column A', { exact: true }).click()
  const panel = page.getByLabel('Column filter')
  await panel.getByLabel('banana').uncheck()
  await panel.getByRole('button', { name: 'Apply' }).click()
  await expect(cell(page, 'A3')).toHaveCount(0) // banana row hidden
  await expect(page.getByLabel('Filter column A (filtered)')).toBeVisible()

  await page.keyboard.press('Control+Shift+L')
  await expect(filterButtons(page)).toHaveCount(0)
  await expect(cell(page, 'A3')).toContainText('banana')
  await expect(page.getByTitle('Create a filter (Ctrl+Shift+L)')).toBeVisible()
})

test('the toolbar Filter button toggles the same way', async ({ page }) => {
  await gotoApp(page)
  await seedFruit(page)
  await page.getByTitle('Create a filter (Ctrl+Shift+L)').click()
  await expect(filterButtons(page)).toHaveCount(2)
  await page.getByTitle('Remove filter (Ctrl+Shift+L)').click()
  await expect(filterButtons(page)).toHaveCount(0)
})

test('each sheet keeps its own filter', async ({ page }) => {
  await gotoApp(page)
  await seedFruit(page)
  const tabs = page.getByRole('tab')
  const home = (await tabs.first().getAttribute('aria-label'))!
  await page.keyboard.press('Control+Shift+L')
  await expect(filterButtons(page)).toHaveCount(2)
  await page.getByRole('button', { name: 'Add sheet' }).click()
  await expect(tabs).toHaveCount(2)
  await expect(filterButtons(page)).toHaveCount(0)
  await page.getByRole('tab', { name: home }).click()
  await expect(filterButtons(page)).toHaveCount(2)
})

test('the filter is saved with the workbook and is back after a reload', async ({ page }) => {
  await gotoApp(page)
  await seedFruit(page)
  await page.keyboard.press('Control+Shift+L')
  await page.getByLabel('Filter column A', { exact: true }).click()
  const panel = page.getByLabel('Column filter')
  await panel.getByLabel('banana').uncheck()
  await panel.getByRole('button', { name: 'Apply' }).click()
  await expect(cell(page, 'A3')).toHaveCount(0)
  // Wait until autosave has written the filter itself, not just the earlier cell edits.
  await expect.poll(() => page.evaluate(() => localStorage.getItem('smartsht-state-v1') ?? ''), { timeout: 10_000 })
    .toContain('"filters":[{"column":0')
  await page.reload()
  await expect(page.getByRole('grid', { name: 'Spreadsheet grid' })).toBeVisible()
  await expect(page.getByLabel('Filter column A (filtered)')).toBeVisible()
  await expect(cell(page, 'A2')).toContainText('apple')
  await expect(cell(page, 'A3')).toHaveCount(0) // banana still filtered out
  // Removing the filter is saved too.
  await page.keyboard.press('Control+Shift+L')
  await expect.poll(() => page.evaluate(() => localStorage.getItem('smartsht-state-v1') ?? ''), { timeout: 10_000 })
    .not.toContain('"filters":')
  await page.reload()
  await expect(page.getByRole('grid', { name: 'Spreadsheet grid' })).toBeVisible()
  await expect(filterButtons(page)).toHaveCount(0)
  await expect(cell(page, 'A3')).toContainText('banana')
})

test('the shortcut does nothing while a cell is being edited', async ({ page }) => {
  await gotoApp(page)
  await seedFruit(page)
  await cell(page, 'C1').dblclick()
  await page.keyboard.type('x')
  await page.keyboard.press('Control+Shift+L')
  await expect(filterButtons(page)).toHaveCount(0)
  await expect(page.locator('[data-cell-editor]')).toHaveValue('x')
  await page.keyboard.press('Escape')
})

test('mid-formula, pressing a filter button points at the column instead of opening the filter', async ({ page }) => {
  await gotoApp(page)
  await seedFruit(page)
  await page.keyboard.press('Control+Shift+L')
  await cell(page, 'D1').dblclick()
  await page.keyboard.type('=SUM(')
  await page.getByLabel('Filter column B', { exact: true }).click()
  await expect(page.locator('[data-cell-editor]')).toHaveValue('=SUM(B:B')
  await expect(page.getByLabel('Column filter')).toHaveCount(0)
  await page.keyboard.press('Escape')
})
