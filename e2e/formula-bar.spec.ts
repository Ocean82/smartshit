/** Formula bar editing and autocomplete token replacement (focus-sensitive, needs a real browser). */
import { expect, test } from '@playwright/test'
import { cell, editCell, gotoApp } from './helpers'

test('autocomplete replaces only the active function token', async ({ page }) => {
  await gotoApp(page)
  await cell(page, 'C3').click()
  await page.keyboard.type('=SUM(A1)+IFERR')
  await page.keyboard.press('Enter') // accepts the suggestion
  await expect(page.getByLabel('Formula')).toHaveValue('=SUM(A1)+IFERROR(')
})

test('Enter in the bar accepts the suggestion and the popup anchors under the bar', async ({ page }) => {
  await gotoApp(page)
  await cell(page, 'C3').click()
  const bar = page.getByLabel('Formula')
  await bar.click()
  await page.keyboard.type('=SUM(A1)+IFERR')
  const popup = page.getByText('IFERROR').first()
  await expect(popup).toBeVisible()
  const barBox = await bar.boundingBox()
  const popupBox = await popup.boundingBox()
  expect(Math.abs(popupBox!.y - (barBox!.y + barBox!.height))).toBeLessThan(40)
  await page.keyboard.press('Enter')
  await expect(bar).toHaveValue('=SUM(A1)+IFERROR(')
  await expect(page.locator('[data-cell-editor]')).toBeVisible() // still editing, not committed
})

test('focus can move from the bar to the cell editor without committing', async ({ page }) => {
  await gotoApp(page)
  await cell(page, 'E1').click()
  const bar = page.getByLabel('Formula')
  await bar.click()
  await page.keyboard.type('abc')
  await page.locator('[data-cell-editor]').click()
  await page.keyboard.type('d')
  await expect(bar).toHaveValue('abcd') // still editing, nothing committed
  await page.keyboard.press('Escape')
  await expect(cell(page, 'E1')).not.toContainText('abc')
})

test('point mode: clicking and dragging cells inserts references', async ({ page }) => {
  await gotoApp(page)
  await editCell(page, 'A1', '2')
  await editCell(page, 'A2', '3')
  await cell(page, 'C1').dblclick()
  await page.keyboard.type('=SUM(')
  const editor = page.locator('[data-cell-editor]')
  await cell(page, 'A1').click()
  await expect(editor).toHaveValue('=SUM(A1')
  await cell(page, 'A1').hover()
  await page.mouse.down()
  await cell(page, 'A2').hover()
  await page.mouse.up()
  await expect(editor).toHaveValue('=SUM(A1:A2')
  await page.keyboard.type(')')
  await page.keyboard.press('Enter')
  await expect(cell(page, 'C1')).toContainText('5')
})

test('referenced cells are outlined on the grid while editing a formula', async ({ page }) => {
  await gotoApp(page)
  await cell(page, 'C1').dblclick()
  await page.keyboard.type('=A1+B2')
  await expect(cell(page, 'A1')).toHaveCSS('box-shadow', /rgb\(37, 99, 235\)/)
  await expect(cell(page, 'B2')).toHaveCSS('box-shadow', /rgb\(220, 38, 38\)/)
  await expect(cell(page, 'D4')).not.toHaveCSS('box-shadow', /rgb\(37, 99, 235\)/)
  await page.keyboard.press('Escape')
  await expect(cell(page, 'A1')).not.toHaveCSS('box-shadow', /rgb\(37, 99, 235\)/)
})

test('F4 cycles absolute markers and a signature hint follows the call', async ({ page }) => {
  await gotoApp(page)
  await cell(page, 'C1').dblclick()
  await page.keyboard.type('=SUM(A1, ')
  await expect(page.getByRole('tooltip')).toContainText('SUM(')
  await page.keyboard.type('B2')
  await page.keyboard.press('F4')
  await expect(page.getByLabel('Formula')).toHaveValue('=SUM(A1, $B$2')
  await page.keyboard.press('F4')
  await expect(page.getByLabel('Formula')).toHaveValue('=SUM(A1, B$2')
})

test('name box selects ranges and flags unknown names', async ({ page }) => {
  await gotoApp(page)
  const nameBtn = page.getByTitle(/Name Box/)
  await nameBtn.click()
  await page.keyboard.type('B2:D4')
  await page.keyboard.press('Enter')
  await expect(nameBtn).toHaveText('B2:D4')
  await nameBtn.click()
  await page.keyboard.type('nonsense')
  await page.keyboard.press('Enter')
  const box = page.getByLabel('Cell reference (Go to cell)')
  await expect(box).toHaveAttribute('aria-invalid', 'true')
  await page.keyboard.press('Escape')
  await expect(nameBtn).toHaveText('B2:D4')
})

test('formula bar expands to show a long formula', async ({ page }) => {
  await gotoApp(page)
  await cell(page, 'A1').click()
  const bar = page.getByLabel('Formula')
  await bar.click()
  await page.keyboard.type('=' + 'SUM(A1)+'.repeat(20) + '1')
  const collapsed = (await bar.boundingBox())!.height
  await page.getByRole('button', { name: 'Expand editor' }).click()
  await expect(bar).toBeFocused() // expanding must not end the edit
  expect((await bar.boundingBox())!.height).toBeGreaterThan(collapsed * 2)
  await page.getByRole('button', { name: 'Collapse editor' }).click()
  await expect(bar).toHaveValue(/^=SUM\(A1\)\+.*\+1$/)
})

test('formula text is coloured in the cell editor and the bar, aligned with the real input', async ({ page }) => {
  await gotoApp(page)
  await cell(page, 'C1').dblclick()
  await page.keyboard.type('=A1+B2')
  const mirrorRef = cell(page, 'C1').locator('[aria-hidden="true"] span', { hasText: 'A1' })
  await expect(mirrorRef).toHaveCSS('color', 'rgb(37, 99, 235)')
  await expect(page.locator('[data-cell-editor]')).toHaveCSS('color', 'rgba(0, 0, 0, 0)')
  // The coloured copy must sit exactly over the real text: compare caret position at the end of the text.
  const mirrorBox = await cell(page, 'C1').locator('[aria-hidden="true"]').evaluate((m) => {
    const r = document.createRange(); r.selectNodeContents(m); const b = r.getBoundingClientRect(); return { left: b.left, width: b.width }
  })
  const inputBox = await page.locator('[data-cell-editor]').evaluate((el) => {
    const i = el as HTMLInputElement; const s = document.createElement('span')
    const cs = getComputedStyle(i); s.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font:${cs.font}`; s.textContent = i.value
    document.body.appendChild(s); const w = s.getBoundingClientRect().width; s.remove()
    return { left: i.getBoundingClientRect().left + parseFloat(cs.paddingLeft), width: w }
  })
  expect(Math.abs(mirrorBox.left - inputBox.left)).toBeLessThan(1.5)
  expect(Math.abs(mirrorBox.width - inputBox.width)).toBeLessThan(1.5)
  await expect(page.getByLabel('Formula').locator('xpath=preceding-sibling::div[@aria-hidden="true"]/span', { hasText: 'B2' })).toHaveCSS('color', 'rgb(220, 38, 38)')
  await page.keyboard.press('Escape')
})

test('formula bar can be edited and Enter commits', async ({ page }) => {
  await gotoApp(page)
  await editCell(page, 'A1', '5')
  await cell(page, 'B1').click()
  const bar = page.getByLabel('Formula')
  await bar.click()
  await expect(bar).toBeFocused()
  await page.keyboard.type('=A1*2')
  await expect(bar).toHaveValue('=A1*2') // edit stayed open after the click
  await page.keyboard.press('Enter')
  await expect(cell(page, 'B1')).toContainText('10')
  await expect(cell(page, 'B2')).toHaveAttribute('aria-selected', 'true')
})

test('focus can move between the bar and the cell editor without committing; Esc cancels', async ({ page }) => {
  await gotoApp(page)
  await cell(page, 'D1').dblclick()
  await page.keyboard.type('abc')
  const bar = page.getByLabel('Formula')
  await bar.click()
  await page.keyboard.type('d')
  await expect(bar).toHaveValue('abcd')
  await page.keyboard.press('Escape')
  await expect(cell(page, 'D1')).not.toContainText('abc')
})
