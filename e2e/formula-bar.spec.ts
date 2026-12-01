/** Formula bar editing and autocomplete token replacement (focus-sensitive, needs a real browser). */
import { expect, test, type Locator, type Page } from '@playwright/test'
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

/**
 * The coloured mirror must sit exactly under the real text. Render the same formula twice in black,
 * once from the mirror alone and once from the field alone, then find the pixel shift that best
 * lines up their ink. Input and div text anti-alias slightly differently, so exact bytes can't be
 * compared; a non-zero best shift is a real misalignment.
 */
async function expectMirrorAligned(page: Page, field: Locator, box: Locator) {
  const shot = async (mode: 'mirror' | 'field') => {
    await field.evaluate((_el, m) => {
      let st = document.getElementById('__align') as HTMLStyleElement | null
      if (!st) { st = document.createElement('style'); st.id = '__align'; document.head.appendChild(st) }
      st.textContent = `[data-formula-mirror] span{color:#000 !important} [data-formula-mirror]{${m === 'mirror' ? '' : 'visibility:hidden !important'}} `
        + `[data-cell-editor],[data-formula-bar-input]{caret-color:transparent !important;color:${m === 'field' ? '#000' : 'transparent'} !important}`
    }, mode)
    return (await box.screenshot({ animations: 'disabled' })).toString('base64')
  }
  const a = await shot('mirror')
  const b = await shot('field')
  await field.evaluate(() => document.getElementById('__align')?.remove())
  const result = await page.evaluate(async ([pa, pb]) => {
    const ink = async (b64: string) => {
      const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode()
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height
      const ctx = c.getContext('2d')!; ctx.drawImage(img, 0, 0)
      const d = ctx.getImageData(0, 0, c.width, c.height).data
      const cols = new Array(c.width).fill(0), rows = new Array(c.height).fill(0)
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
        const i = (y * c.width + x) * 4, v = 255 - (d[i] + d[i + 1] + d[i + 2]) / 3
        if (v > 40) { cols[x] += v; rows[y] += v } // ignore faint chrome/background
      }
      return { cols, rows }
    }
    const bestShift = (p: number[], q: number[]) => {
      let best = 0, bestErr = Infinity
      for (let s = -6; s <= 6; s++) {
        let err = 0
        for (let i = 0; i < p.length; i++) err += Math.abs(p[i] - (q[i + s] ?? 0))
        if (err < bestErr) { bestErr = err; best = s }
      }
      return best
    }
    const A = await ink(pa), B = await ink(pb)
    const total = A.cols.reduce((x, y) => x + y, 0)
    return { dx: bestShift(A.cols, B.cols), dy: bestShift(A.rows, B.rows), total }
  }, [a, b])
  expect(result.total, 'harness rendered visible text').toBeGreaterThan(0)
  expect({ dx: result.dx, dy: result.dy }, 'mirror offset from the real text (px)').toEqual({ dx: 0, dy: 0 })
}

const LONG = '=SUM(A1:B2)+IF(C1>0, "x", D4)*A1+VLOOKUP(E1, A1:C20, 2, FALSE)+AVERAGE(A1:A9)+MAX(B1:B9)+MIN(C1:C9)'

test('formula text is coloured in the cell editor and the bar', async ({ page }) => {
  await gotoApp(page)
  await cell(page, 'C1').dblclick()
  await page.keyboard.type('=A1+B2')
  await expect(cell(page, 'C1').locator('[data-formula-mirror] span', { hasText: 'A1' })).toHaveCSS('color', 'rgb(37, 99, 235)')
  await expect(page.locator('[data-cell-editor]')).toHaveCSS('color', 'rgba(0, 0, 0, 0)')
  await expect(page.locator('[data-formula-mirror] span', { hasText: 'B2' }).last()).toHaveCSS('color', 'rgb(220, 38, 38)')
  await page.keyboard.press('Escape')
})

test('coloured mirror is pixel-aligned in the cell editor (short and scrolled)', async ({ page }) => {
  await gotoApp(page)
  await cell(page, 'C2').dblclick()
  const input = page.locator('[data-cell-editor]')
  await page.keyboard.type('=SUM(A1:B2)+IF(C1>0, "x", D4)*A1')
  await expectMirrorAligned(page, input, input.locator('..'))
  await page.keyboard.type(LONG.slice(31)) // long enough to hit the editor's max width and scroll
  await expectMirrorAligned(page, input, input.locator('..'))
})

test('coloured mirror is pixel-aligned in the formula bar (collapsed, scrolled, expanded)', async ({ page }) => {
  await gotoApp(page)
  await cell(page, 'C2').click()
  const bar = page.getByLabel('Formula')
  const box = bar.locator('..')
  await bar.click()
  await page.keyboard.type(LONG + LONG)
  await expectMirrorAligned(page, bar, box)
  await page.getByRole('button', { name: 'Expand editor' }).click()
  await expectMirrorAligned(page, bar, box)
})

test('the cell editor grows with its text and is capped', async ({ page }) => {
  await gotoApp(page)
  await cell(page, 'B2').dblclick()
  const input = page.locator('[data-cell-editor]')
  const cellWidth = (await cell(page, 'B2').boundingBox())!.width
  await page.keyboard.type('short')
  expect(Math.abs((await input.boundingBox())!.width - cellWidth)).toBeLessThanOrEqual(1) // cell border
  await page.keyboard.type(' this text is much longer than one cell is wide, so the editor must grow')
  const grown = (await input.boundingBox())!.width
  expect(grown).toBeGreaterThan(cellWidth * 2)
  await page.keyboard.type(' x'.repeat(300))
  expect((await input.boundingBox())!.width).toBeLessThanOrEqual(901)
  await page.keyboard.press('Escape')
})

test('pointing at column and row headers inserts whole-column/row references', async ({ page }) => {
  await gotoApp(page)
  await cell(page, 'F1').dblclick()
  await page.keyboard.type('=SUM(')
  const editor = page.locator('[data-cell-editor]')
  const colHeader = (c: number) => page.locator(`[data-col-header="${c}"]`)
  await colHeader(1).click()
  await expect(editor).toHaveValue('=SUM(B:B')
  await colHeader(1).hover()
  await page.mouse.down()
  await colHeader(3).hover()
  await page.mouse.up()
  await expect(editor).toHaveValue('=SUM(B:D')
  await page.keyboard.type(',')
  await page.locator('[data-row-header="2"]').click()
  await expect(editor).toHaveValue('=SUM(B:D,3:3')
  // The header click was consumed: still editing, and the hidden filter button under the click did not open.
  await expect(editor).toBeFocused()
  await expect(page.getByLabel('Column filter')).toHaveCount(0)
  await page.keyboard.press('Escape')
})

test('pointing at a merged cell inserts its top-left cell', async ({ page }) => {
  await gotoApp(page)
  await cell(page, 'B2').hover()
  await page.mouse.down()
  await cell(page, 'C3').hover()
  await page.mouse.up()
  await cell(page, 'B2').click({ button: 'right', modifiers: ['Shift'] })
  await page.getByText('Merge Cells', { exact: true }).click()
  await cell(page, 'E1').dblclick()
  await page.keyboard.type('=')
  // Click inside the merge, on its covered lower-right part.
  const box = (await cell(page, 'B2').boundingBox())!
  await page.mouse.click(box.x + box.width - 8, box.y + box.height - 6)
  await expect(page.locator('[data-cell-editor]')).toHaveValue('=B2')
  await page.keyboard.press('Escape')
})

test('arrow keys point at cells while a reference is expected', async ({ page }) => {
  await gotoApp(page)
  await editCell(page, 'C1', '4')
  await editCell(page, 'C2', '6')
  await cell(page, 'C3').dblclick()
  await page.keyboard.type('=SUM(')
  const editor = page.locator('[data-cell-editor]')
  await page.keyboard.press('ArrowUp')
  await expect(editor).toHaveValue('=SUM(C2')
  await page.keyboard.press('Shift+ArrowUp')
  await expect(editor).toHaveValue('=SUM(C1:C2')
  await page.keyboard.type(')')
  await page.keyboard.press('ArrowLeft') // no reference fits after ")": the caret moves instead
  await expect(editor).toHaveValue('=SUM(C1:C2)')
  await page.keyboard.press('Enter')
  await expect(cell(page, 'C3')).toContainText('10')
})

test('pointing at another sheet inserts a sheet-qualified reference and commits on the home sheet', async ({ page }) => {
  await gotoApp(page)
  const tabs = page.getByRole('tab')
  const homeName = (await tabs.first().getAttribute('aria-label'))!
  await page.getByRole('button', { name: 'Add sheet' }).click()
  await expect(tabs).toHaveCount(2)
  const otherTab = tabs.nth(1)
  const otherName = (await otherTab.getAttribute('aria-label'))!
  await otherTab.click()
  await editCell(page, 'A1', '5')
  await page.getByRole('tab', { name: homeName }).click()

  await cell(page, 'C1').dblclick()
  await page.keyboard.type('=')
  await otherTab.click()
  await expect(otherTab).toHaveAttribute('aria-selected', 'true')
  const bar = page.getByLabel('Formula')
  await expect(bar).toBeFocused() // the edit moved to the bar, still open
  await cell(page, 'A1').click()
  const qualified = /^[A-Za-z_][A-Za-z0-9._]*$/.test(otherName) ? otherName : `'${otherName}'`
  await expect(bar).toHaveValue(`=${qualified}!A1`)
  await page.keyboard.type('*2')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('tab', { name: homeName })).toHaveAttribute('aria-selected', 'true')
  await expect(cell(page, 'C1')).toContainText('10')
})

test('Esc while pointing on another sheet returns home without writing', async ({ page }) => {
  await gotoApp(page)
  const tabs = page.getByRole('tab')
  const homeName = (await tabs.first().getAttribute('aria-label'))!
  await page.getByRole('button', { name: 'Add sheet' }).click()
  await page.getByRole('tab', { name: homeName }).click()
  await cell(page, 'D1').dblclick()
  await page.keyboard.type('=')
  await tabs.nth(1).click()
  await cell(page, 'B2').click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('tab', { name: homeName })).toHaveAttribute('aria-selected', 'true')
  await expect(cell(page, 'D1')).toHaveText('')
})

test('double-clicking inside the editor (word select) keeps the typed text', async ({ page }) => {
  await gotoApp(page)
  await cell(page, 'B2').dblclick()
  await page.keyboard.type('hello world')
  const editor = page.locator('[data-cell-editor]')
  await editor.dblclick()
  await expect(editor).toHaveValue('hello world')
  await page.keyboard.press('Escape')
})

test('double-clicking another cell while pointing does not abandon the formula', async ({ page }) => {
  await gotoApp(page)
  await cell(page, 'C1').dblclick()
  await page.keyboard.type('=SUM(')
  await cell(page, 'A1').dblclick()
  const editor = page.locator('[data-cell-editor]')
  await expect(editor).toHaveValue('=SUM(A1')
  await expect(cell(page, 'C1').locator('[data-cell-editor]')).toHaveCount(1)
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

test.describe('touch pointing', () => {
  test.use({ hasTouch: true })

  const centre = async (loc: Locator) => {
    const b = (await loc.boundingBox())!
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 }
  }

  test('a tap points at a cell; tapping the editor or double-tapping does not', async ({ page }) => {
    await gotoApp(page)
    await cell(page, 'C1').dblclick()
    await page.keyboard.type('=SUM(')
    const editor = page.locator('[data-cell-editor]')
    const a1 = await centre(cell(page, 'A1'))
    await page.touchscreen.tap(a1.x, a1.y)
    await expect(editor).toHaveValue('=SUM(A1')
    await expect(editor).toBeFocused()
    // A quick second tap on the same cell re-points instead of starting an edit in A1.
    await page.touchscreen.tap(a1.x, a1.y)
    await expect(editor).toHaveValue('=SUM(A1')
    await expect(cell(page, 'C1').locator('[data-cell-editor]')).toHaveCount(1)
    // Tapping the editor itself only places the caret.
    const e = await centre(editor)
    await page.touchscreen.tap(e.x, e.y)
    await expect(editor).toHaveValue('=SUM(A1')
    await page.keyboard.press('Escape')
  })

  test('a touch-drag points at a range', async ({ page }) => {
    await gotoApp(page)
    await cell(page, 'C1').dblclick()
    await page.keyboard.type('=SUM(')
    const from = await centre(cell(page, 'A1'))
    const to = await centre(cell(page, 'A3'))
    const cdp = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', p?: { x: number; y: number }) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y }] : [] })
    await touch('touchStart', from)
    for (let i = 1; i <= 6; i++) await touch('touchMove', { x: from.x, y: from.y + ((to.y - from.y) * i) / 6 })
    await touch('touchEnd')
    await expect(page.locator('[data-cell-editor]')).toHaveValue('=SUM(A1:A3')
    await page.keyboard.press('Escape')
  })
})
