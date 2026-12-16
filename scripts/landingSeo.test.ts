/**
 * Guards for the public landing pages: search metadata stays well formed, the
 * FAQ structured data matches the visible FAQ (search engines compare them),
 * dateModified agrees with the sitemap, and no target phrase is overused.
 */
import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = path.join(__dirname, '..')
const LANDING = path.join(ROOT, 'landing')
const SITEMAP = fs.readFileSync(path.join(ROOT, 'public', 'sitemap.xml'), 'utf8')
const ROBOTS = fs.readFileSync(path.join(ROOT, 'public', 'robots.txt'), 'utf8')

interface Page {
  file: string
  url: string
  /** Phrases the page should plainly contain (a search engine reads the visible text). */
  phrases: string[]
}

const PAGES: Page[] = [
  { file: 'index.html', url: 'https://smartsht.com/', phrases: ['formula checker', 'spreadsheet auditor', 'formula auditor', 'google sheets', 'audit report', 'possible issue'] },
  { file: 'works-with-excel-and-sheets.html', url: 'https://smartsht.com/works-with-excel-and-sheets', phrases: ['alongside', 'formula auditor', 'second check'] },
  { file: 'formula-auditor.html', url: 'https://smartsht.com/formula-auditor', phrases: ['formula auditor', 'formula checker', 'error checker', 'excel'] },
  { file: 'bank-csv-categorizer.html', url: 'https://smartsht.com/bank-csv-categorizer', phrases: ['bank csv', 'categorize', 'bank statement'] },
  { file: 'spreadsheet-templates.html', url: 'https://smartsht.com/spreadsheet-templates', phrases: ['spreadsheet templates', 'budget', 'invoice'] },
  { file: 'excel-sum-not-adding-up.html', url: 'https://smartsht.com/excel-sum-not-adding-up', phrases: ['sum', 'not adding up', 'stored as text'] },
  { file: 'excel-numbers-stored-as-text.html', url: 'https://smartsht.com/excel-numbers-stored-as-text', phrases: ['numbers stored as text', 'sum', 'average'] },
  { file: 'excel-sum-missing-rows.html', url: 'https://smartsht.com/excel-sum-missing-rows', phrases: ['sum', 'rows', 'stops short'] },
  { file: 'excel-inconsistent-formula.html', url: 'https://smartsht.com/excel-inconsistent-formula', phrases: ['inconsistent formula', 'excel', 'column'] },
  { file: 'vlookup-returns-wrong-value.html', url: 'https://smartsht.com/vlookup-returns-wrong-value', phrases: ['vlookup', 'wrong value', 'approximate match'] },
  { file: 'excel-circular-reference-warning.html', url: 'https://smartsht.com/excel-circular-reference-warning', phrases: ['circular reference', 'warning', 'excel'] },
]

/** A single phrase above this share of the words reads as stuffing. */
const MAX_PHRASE_DENSITY = 0.025

function decode(s: string): string {
  return s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
}

function visibleText(html: string): string {
  const body = html.slice(html.indexOf('<body'))
  return decode(body.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
}

function meta(html: string, re: RegExp): string {
  const m = re.exec(html)
  if (!m) throw new Error(`missing ${re}`)
  return decode(m[1])
}

function jsonLd(html: string): Array<Record<string, unknown>> {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
  return blocks.flatMap((b) => {
    const data = JSON.parse(b[1]) as { '@graph'?: Array<Record<string, unknown>> }
    return data['@graph'] ?? [data as Record<string, unknown>]
  })
}

function pageTitle(html: string): string {
  return meta(html, /<title>([^<]*)<\/title>/)
}

function pageH1(html: string): string {
  const m = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)
  if (!m) throw new Error('missing h1')
  return decode(m[1].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim()
}

function visibleFaq(html: string): Array<{ question: string; answer: string }> {
  const start = html.indexOf('<section class="faq" id="faq"')
  if (start === -1) throw new Error('missing visible FAQ section')
  const section = html.slice(start, html.indexOf('</section>', start))
  return [...section.matchAll(/<div class="faq-item"[^>]*>\s*<h3>([\s\S]*?)<\/h3>\s*<p>([\s\S]*?)<\/p>\s*<\/div>/g)].map((m) => ({
    question: decode(m[1].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim(),
    answer: decode(m[2].replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim(),
  }))
}

interface SoftwareApplicationNode {
  '@type': string | string[]
  name?: string
  applicationCategory?: string
  operatingSystem?: string
  offers?: { price?: string | number }
  featureList?: string[]
}

const REQUIRED_FEATURES = [
  'Excel formula auditing',
  'SUM range gap detection',
  'Bank CSV categorization',
  'Local browser execution',
]

function softwareApplications(html: string): SoftwareApplicationNode[] {
  return jsonLd(html).filter((node) => {
    const type = node['@type']
    return type === 'SoftwareApplication' || (Array.isArray(type) && type.includes('SoftwareApplication'))
  }) as unknown as SoftwareApplicationNode[]
}

function expectSoftwareApplication(html: string): void {
  const apps = softwareApplications(html)
  expect(apps).toHaveLength(1)
  const app = apps[0]
  expect(app.name).toBe('smartsht')
  expect(app.applicationCategory).toBe('BusinessApplication')
  expect(app.operatingSystem).toBe('Web')
  expect(app.offers?.price).toBe('0')
  expect(app.featureList).toEqual(expect.arrayContaining(REQUIRED_FEATURES))
}

describe.each(PAGES)('$file', ({ file, url, phrases }) => {
  const html = fs.readFileSync(path.join(LANDING, file), 'utf8')
  const text = visibleText(html)
  const lower = text.toLowerCase()
  const graph = jsonLd(html)

  it('has a title, description and canonical of sensible length that match the social tags', () => {
    const title = meta(html, /<title>([^<]*)<\/title>/)
    const description = meta(html, /<meta name="description" content="([^"]*)"/)
    expect(title.length).toBeLessThanOrEqual(70)
    expect(description.length).toBeGreaterThanOrEqual(70)
    expect(description.length).toBeLessThanOrEqual(165)
    expect(meta(html, /<meta property="og:title" content="([^"]*)"/)).toBe(title)
    expect(meta(html, /<meta property="og:description" content="([^"]*)"/)).toBe(description)
    expect(meta(html, /<link rel="canonical" href="([^"]*)"/)).toBe(url)
  })

  it('has exactly one h1', () => {
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1)
  })

  it('FAQ structured data matches the visible FAQ', () => {
    const faq = graph.find((n) => n['@type'] === 'FAQPage') as { mainEntity: Array<{ name: string; acceptedAnswer: { text: string } }> } | undefined
    expect(faq).toBeDefined()
    expect(faq!.mainEntity.length).toBeGreaterThan(0)
    for (const q of faq!.mainEntity) {
      expect(text, `question: ${q.name}`).toContain(q.name)
      expect(text, `answer to: ${q.name}`).toContain(q.acceptedAnswer.text)
    }
  })

  it('dateModified agrees with the sitemap', () => {
    const modified = (graph.find((n) => n['@type'] === 'WebPage') as { dateModified: string }).dateModified
    const entry = SITEMAP.slice(SITEMAP.indexOf(`<loc>${url}</loc>`))
    const lastmod = /<lastmod>([^<]*)<\/lastmod>/.exec(entry)?.[1]
    expect(modified).toBe(lastmod)
  })

  it('uses its target phrases in the visible text, none of them excessively', () => {
    const words = lower.split(' ').length
    for (const phrase of phrases) {
      const count = lower.split(phrase).length - 1
      expect(count, `"${phrase}" should appear`).toBeGreaterThan(0)
      const density = (count * phrase.split(' ').length) / words
      expect(density, `"${phrase}" density`).toBeLessThanOrEqual(MAX_PHRASE_DENSITY)
    }
  })
})

const GUIDE_ROUTES = [
  {
    file: 'excel-sum-not-adding-up.html',
    url: 'https://smartsht.com/excel-sum-not-adding-up',
    titleTerms: ['excel sum not adding up'],
    h1Terms: ['excel sum not adding up'],
  },
  {
    file: 'excel-numbers-stored-as-text.html',
    url: 'https://smartsht.com/excel-numbers-stored-as-text',
    titleTerms: ['numbers stored as text', 'excel'],
    h1Terms: ['numbers stored as text', 'excel'],
  },
  {
    file: 'excel-sum-missing-rows.html',
    url: 'https://smartsht.com/excel-sum-missing-rows',
    titleTerms: ['excel sum skipping rows'],
    h1Terms: ['excel sum not including all rows'],
  },
  {
    file: 'excel-inconsistent-formula.html',
    url: 'https://smartsht.com/excel-inconsistent-formula',
    titleTerms: ['excel inconsistent formula'],
    h1Terms: ['excel inconsistent formula'],
  },
  {
    file: 'vlookup-returns-wrong-value.html',
    url: 'https://smartsht.com/vlookup-returns-wrong-value',
    titleTerms: ['vlookup wrong value'],
    h1Terms: ['vlookup returning the wrong value'],
  },
  {
    file: 'excel-circular-reference-warning.html',
    url: 'https://smartsht.com/excel-circular-reference-warning',
    titleTerms: ['excel circular reference warning'],
    h1Terms: ['excel circular reference warning'],
  },
]

describe.each(GUIDE_ROUTES)('$file guide metadata', ({ file, url, titleTerms, h1Terms }) => {
  const html = fs.readFileSync(path.join(LANDING, file), 'utf8')

  it('targets its specific spreadsheet error in the title and H1', () => {
    const title = pageTitle(html).toLowerCase()
    const h1 = pageH1(html).toLowerCase()
    expect(meta(html, /<link rel="canonical" href="([^"]*)"/)).toBe(url)
    for (const term of titleTerms) expect(title, `title should contain "${term}"`).toContain(term)
    for (const term of h1Terms) expect(h1, `h1 should contain "${term}"`).toContain(term)
  })
})

describe('Guide route metadata uniqueness', () => {
  const guidePages = GUIDE_ROUTES.map(({ file }) => {
    const html = fs.readFileSync(path.join(LANDING, file), 'utf8')
    return { file, title: pageTitle(html), h1: pageH1(html) }
  })

  it('gives every Excel error guide a distinct title and H1', () => {
    expect(new Set(guidePages.map((p) => p.title)).size).toBe(guidePages.length)
    expect(new Set(guidePages.map((p) => p.h1)).size).toBe(guidePages.length)
  })

  it('keeps titles and H1s unique across all landing pages', () => {
    const pages = fs
      .readdirSync(LANDING)
      .filter((f) => f.endsWith('.html'))
      .map((file) => {
        const html = fs.readFileSync(path.join(LANDING, file), 'utf8')
        return { file, title: pageTitle(html), h1: pageH1(html) }
      })
    expect(new Set(pages.map((p) => p.title)).size).toBe(pages.length)
    expect(new Set(pages.map((p) => p.h1)).size).toBe(pages.length)
  })
})

describe('Structured data', () => {
  const homeHtml = fs.readFileSync(path.join(LANDING, 'index.html'), 'utf8')
  const appHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')

  it('declares smartsht as a free web SoftwareApplication on the landing page and /app shell', () => {
    expectSoftwareApplication(homeHtml)
    expectSoftwareApplication(appHtml)
  })

  it('makes the homepage FAQPage exactly match the visible FAQ', () => {
    const faq = jsonLd(homeHtml).find((n) => n['@type'] === 'FAQPage') as
      | { mainEntity: Array<{ name: string; acceptedAnswer: { text: string } }> }
      | undefined
    expect(faq).toBeDefined()
    const schemaFaq = faq!.mainEntity.map((q) => ({
      question: q.name,
      answer: q.acceptedAnswer.text,
    }))
    const domFaq = visibleFaq(homeHtml)
    expect(domFaq.length).toBeGreaterThan(0)
    expect(schemaFaq).toEqual(domFaq)
  })

  it('makes /app indexable with a self-referencing canonical', () => {
    expect(meta(appHtml, /<meta name="robots" content="([^"]*)"/)).not.toContain('noindex')
    expect(meta(appHtml, /<link rel="canonical" href="([^"]*)"/)).toBe('https://smartsht.com/app')
  })
})

describe('Landing page image alt text', () => {
  const files = fs.readdirSync(LANDING).filter((f) => f.endsWith('.html'))

  it('gives every landing image descriptive, keyword-relevant alt text', () => {
    for (const file of files) {
      const html = fs.readFileSync(path.join(LANDING, file), 'utf8')
      const tags = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0])
      for (const tag of tags) {
        const alt = /alt="([^"]*)"/.exec(tag)?.[1]?.trim() ?? ''
        expect(alt.length, `${file}: ${tag}`).toBeGreaterThanOrEqual(12)
        expect(alt.toLowerCase(), `${file}: ${tag}`).toContain('smartsht')
        expect(alt.toLowerCase(), `${file}: ${tag}`).toMatch(/excel|spreadsheet|formula auditor/)
      }
    }
  })

  it('describes homepage and formula auditor screenshots with health score and range gap wording', () => {
    const homeHtml = fs.readFileSync(path.join(LANDING, 'index.html'), 'utf8')
    const auditorHtml = fs.readFileSync(path.join(LANDING, 'formula-auditor.html'), 'utf8')
    const homeShot = /<img[^>]+src="\/screenshot\.png"[^>]*>/.exec(homeHtml)?.[0] ?? ''
    const auditorShot = /<img[^>]+src="\/auditor-panel\.png"[^>]*>/.exec(auditorHtml)?.[0] ?? ''
    expect(homeShot).toMatch(/alt="[^"]*Excel formula auditor[^"]*health score[^"]*range gap/i)
    expect(auditorShot).toMatch(/alt="[^"]*Excel formula auditor[^"]*health score[^"]*range gap/i)
  })

  it('gives social preview images descriptive keyword-relevant alt text', () => {
    let checked = 0
    for (const file of files) {
      const html = fs.readFileSync(path.join(LANDING, file), 'utf8')
      for (const m of html.matchAll(/<meta (?:property="og:image:alt"|name="twitter:image:alt") content="([^"]*)"/g)) {
        const alt = decode(m[1]).trim()
        expect(alt.length, file).toBeGreaterThanOrEqual(12)
        expect(alt.toLowerCase(), file).toContain('smartsht')
        expect(alt.toLowerCase(), file).toMatch(/excel|spreadsheet|formula auditor/)
        checked++
      }
    }
    expect(checked).toBeGreaterThan(0)
  })
})

describe('Sitemap and robots.txt', () => {
  const entries = [...SITEMAP.matchAll(/<url>([\s\S]*?)<\/url>/g)].map((m) => ({
    loc: /<loc>([^<]*)<\/loc>/.exec(m[1])?.[1] ?? '',
    lastmod: /<lastmod>([^<]*)<\/lastmod>/.exec(m[1])?.[1] ?? '',
    changefreq: /<changefreq>([^<]*)<\/changefreq>/.exec(m[1])?.[1] ?? '',
    priority: /<priority>([^<]*)<\/priority>/.exec(m[1])?.[1] ?? '',
  }))

  it('lists every public route once with valid sitemap metadata', () => {
    const locs = entries.map((e) => e.loc)
    expect(new Set(locs).size).toBe(locs.length)
    const required = [
      'https://smartsht.com/',
      'https://smartsht.com/app',
      'https://smartsht.com/formula-auditor',
      'https://smartsht.com/bank-csv-categorizer',
      ...GUIDE_ROUTES.map((g) => g.url),
      ...PAGES.map((p) => p.url),
    ]
    for (const url of required) expect(locs, `sitemap missing ${url}`).toContain(url)
    const frequencies = ['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never']
    for (const entry of entries) {
      expect(entry.lastmod, entry.loc).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(frequencies, entry.loc).toContain(entry.changefreq)
      const priority = Number(entry.priority)
      expect(Number.isFinite(priority), entry.loc).toBe(true)
      expect(priority, entry.loc).toBeGreaterThanOrEqual(0)
      expect(priority, entry.loc).toBeLessThanOrEqual(1)
    }
  })

  it('allows /app to be crawled and points to the sitemap', () => {
    const lines = ROBOTS.split(/\r?\n/).map((line) => line.trim())
    expect(lines).not.toContain('Disallow: /app')
    expect(lines).not.toContain('Disallow: /app/')
    expect(lines).toContain('Allow: /')
    expect(lines).toContain('Sitemap: https://smartsht.com/sitemap.xml')
  })
})

describe('Pro footer perk', () => {
  it('is stated on the pricing page and in llms.txt', () => {
    const index = visibleText(fs.readFileSync(path.join(LANDING, 'index.html'), 'utf8'))
    expect(index).toContain('Audit reports without the smartsht footer')
    const llms = fs.readFileSync(path.join(__dirname, '..', 'public', 'llms.txt'), 'utf8')
    expect(llms).toContain('audit reports without the smartsht footer')
  })
})

describe('Homepage positioning and brand consistency', () => {
  const html = fs.readFileSync(path.join(LANDING, 'index.html'), 'utf8')
  const text = visibleText(html)

  it('has the requested title and ~150-character description for formula auditing and zero-upload privacy', () => {
    const title = meta(html, /<title>([^<]*)<\/title>/)
    const description = meta(html, /<meta name="description" content="([^"]*)"/)
    expect(title).toBe('Free Excel Formula Checker & Spreadsheet Auditor | smartsht')
    expect(description.length).toBeGreaterThanOrEqual(145)
    expect(description.length).toBeLessThanOrEqual(160)
    expect(description.toLowerCase()).toContain('excel formula audit')
    expect(description.toLowerCase()).toContain('zero uploads')
    expect(description.toLowerCase()).toContain('in your browser')
  })

  it('keeps the required H1, subheadline, file/sample CTAs and trust badges above the fold', () => {
    const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)
    expect(h1).not.toBeNull()
    expect(decode(h1![1].replace(/<[^>]+>/g, '')).trim()).toBe('Free Excel Formula Checker & Spreadsheet Auditor')
    expect(text).toContain('Find broken formulas, skipped SUM rows, and silent spreadsheet errors before you hit send—100% locally in your browser.')
    expect(text).toContain('No account required • Files stay in your browser • .xlsx, .xls, and CSV')

    const heroStart = html.indexOf('<section class="hero">')
    expect(heroStart).toBeGreaterThan(-1)
    const hero = html.slice(heroStart, html.indexOf('</section>', heroStart))
    expect(hero).toContain('href="/app?audit=1"')
    expect(hero).toContain('href="/app?audit=1&amp;sample=1"')
    expect(hero).toContain('Try a sample file')
  })

  it('places secondary editor features below the Formula Auditor workflow', () => {
    const auditorWorkflow = html.indexOf('The Auditor flags possible formula errors')
    const editorHeading = html.indexOf('Need to fix an error right away? Use our built-in editor')
    expect(auditorWorkflow).toBeGreaterThan(-1)
    expect(editorHeading).toBeGreaterThan(auditorWorkflow)

    const editorSection = html.slice(editorHeading, html.indexOf('</section>', editorHeading))
    expect(editorSection).toContain('119 Templates')
    expect(editorSection).toContain('Charts &amp; Graphs')
    expect(editorSection).toContain('Pivot Tables')

    const valuesSection = html.slice(html.indexOf('id="features"'), html.indexOf('id="editor-features"'))
    expect(valuesSection).not.toContain('119 ready-made templates')
  })

  it('uses only the smartsht brand spelling in public landing and crawler copy', () => {
    const publicFiles = [
      ...fs.readdirSync(LANDING)
        .filter((f) => f.endsWith('.html') || f.endsWith('.md'))
        .map((f) => path.join(LANDING, f)),
      path.join(__dirname, '..', 'public', 'llms.txt'),
      path.join(__dirname, '..', 'public', 'manifest.json'),
      path.join(__dirname, '..', 'index.html'),
    ]
    for (const file of publicFiles) {
      const contents = fs.readFileSync(file, 'utf8')
      expect(contents, path.basename(file)).not.toContain('smartsh!t')
    }
  })
})
