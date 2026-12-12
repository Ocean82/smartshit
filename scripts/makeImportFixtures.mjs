/**
 * Generates the import fixtures under src/io/fixtures/. Every formula cell carries a cached value,
 * like a file saved by Excel. Run: node scripts/makeImportFixtures.mjs (output is deterministic).
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import * as XLSX from 'xlsx'

const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/io/fixtures')
mkdirSync(outDir, { recursive: true })

const n = (v, f, z) => ({ t: 'n', v, ...(f ? { f } : {}), ...(z ? { z } : {}) })
const s = (v, f) => ({ t: 's', v, ...(f ? { f } : {}) })
const b = (v, f) => ({ t: 'b', v, ...(f ? { f } : {}) })
const err = (code, text, f) => ({ t: 'e', v: code, w: text, f })

function sheet(cells) {
  const ws = {}
  let maxR = 0
  let maxC = 0
  for (const [addr, cell] of Object.entries(cells)) {
    ws[addr] = cell
    const { r, c } = XLSX.utils.decode_cell(addr)
    maxR = Math.max(maxR, r)
    maxC = Math.max(maxC, c)
  }
  ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: maxR, c: maxC } })
  return ws
}

function bookBytes(sheets) {
  const book = XLSX.utils.book_new()
  for (const [name, cells] of Object.entries(sheets)) XLSX.utils.book_append_sheet(book, sheet(cells), name)
  return XLSX.write(book, { type: 'buffer', bookType: 'xlsx' })
}

/** Adds an external workbook link (Target `target`) to an xlsx buffer: parts, content type, rels, workbook element. */
function injectExternalLink(buffer, target) {
  const zip = XLSX.CFB.read(buffer, { type: 'buffer' })
  const text = (p) => Buffer.from(XLSX.CFB.find(zip, '/' + p).content).toString('utf8')
  const put = (p, xml) => {
    const entry = XLSX.CFB.find(zip, '/' + p)
    if (entry) entry.content = Buffer.from(xml, 'utf8')
    else XLSX.CFB.utils.cfb_add(zip, '/' + p, Buffer.from(xml, 'utf8'))
  }
  const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships'
  const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'

  put('[Content_Types].xml', text('[Content_Types].xml').replace(
    '</Types>',
    '<Override PartName="/xl/externalLinks/externalLink1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.externalLink+xml"/></Types>',
  ))
  put('xl/workbook.xml', text('xl/workbook.xml').replace(
    '</sheets>',
    '</sheets><externalReferences><externalReference r:id="rIdExt1"/></externalReferences>',
  ))
  put('xl/_rels/workbook.xml.rels', text('xl/_rels/workbook.xml.rels').replace(
    '</Relationships>',
    `<Relationship Id="rIdExt1" Type="${REL}/externalLink" Target="externalLinks/externalLink1.xml"/></Relationships>`,
  ))
  put(
    'xl/externalLinks/externalLink1.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<externalLink xmlns="${MAIN}" xmlns:r="${REL}"><externalBook r:id="rId1"><sheetNames><sheetName val="Sheet1"/></sheetNames></externalBook></externalLink>`,
  )
  put(
    'xl/externalLinks/_rels/externalLink1.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/externalLinkPath" Target="${target}" TargetMode="External"/></Relationships>`,
  )
  return XLSX.CFB.write(zip, { type: 'buffer', fileType: 'zip' })
}

const fixtures = {
  // Every formula's cached value equals the real result, so all of them can run live.
  'live-matching.xlsx': bookBytes({
    Sheet1: {
      A1: n(10), B1: n(4), A2: n(3), B2: n(5),
      C1: n(40, 'A1*B1'),
      C2: n(15, 'A2*B2'),
      C3: n(55, 'SUM(C1:C2)'),
      D1: s('big', 'IF(A1>B1,"big","small")'),
      E1: s('Total: 55', 'CONCATENATE("Total: ",C3)'),
      F1: b(true, 'A1>B1'),
      G1: n(45306, 'DATE(2024,1,15)', 'yyyy-mm-dd'),
      H1: n(14, 'Other!A1*2'),
    },
    Other: { A1: n(7) },
  }),
  // C1 cached 999 is wrong on purpose, D1 is a saved error, E1 is a control that matches.
  'cached-mismatch.xlsx': bookBytes({
    Sheet1: {
      A1: n(1), B1: n(2),
      C1: n(999, 'A1+B1'),
      D1: err(7, '#DIV/0!', '1/0'),
      E1: n(2, 'A1*B1'),
    },
  }),
  // ENCODEURL is not in the bundled engine (evaluates to #NAME?). C1 is a control that matches.
  'unsupported-function.xlsx': bookBytes({
    Sheet1: {
      A1: s('a b'), A2: n(5),
      B1: s('a%20b', 'ENCODEURL(A1)'),
      C1: n(10, 'A2*2'),
    },
  }),
  'volatile.xlsx': bookBytes({
    Sheet1: {
      A1: n(5), A2: n(9),
      B1: n(45000, 'TODAY()', 'yyyy-mm-dd'),
      C1: n(0.5, 'RAND()'),
      D1: n(9, 'OFFSET(A1,1,0)'),
    },
  }),
  // [1] points at xl/externalLinks/externalLink1.xml, whose rels target Budget2025.xlsx.
  'external-link.xlsx': injectExternalLink(
    bookBytes({
      Sheet1: {
        B1: n(10),
        C1: n(100, '[1]Sheet1!A1'),
        C2: n(310, 'SUM([1]Sheet1!A1:A3)+B1'),
      },
    }),
    'Budget2025.xlsx',
  ),
}

for (const [name, bytes] of Object.entries(fixtures)) {
  writeFileSync(path.join(outDir, name), bytes)
  console.log(`wrote src/io/fixtures/${name} (${bytes.length} bytes)`)
}
