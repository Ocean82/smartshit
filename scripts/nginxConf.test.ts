/**
 * Guards for landing/smartsht.nginx.conf. nginx rejects a duplicate
 * `location =` and the deploy stops before reloading, so catch it here.
 */
import { describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'

const LANDING = path.join(__dirname, '..', 'landing')
const conf = fs.readFileSync(path.join(LANDING, 'smartsht.nginx.conf'), 'utf8')

describe('smartsht.nginx.conf', () => {
  it('has no duplicate exact-match locations', () => {
    const names = [...conf.matchAll(/^\s*location = (\S+) \{/gm)].map((m) => m[1])
    const dupes = names.filter((n, i) => names.indexOf(n) !== i)
    expect(dupes).toEqual([])
  })

  it('has balanced braces', () => {
    const code = conf.replace(/#.*$/gm, '').replace(/"[^"]*"/g, '')
    expect(code.split('{').length).toBe(code.split('}').length)
  })

  it('routes every landing page and its markdown twin', () => {
    const slugs = fs
      .readdirSync(LANDING)
      .filter((f) => f.endsWith('.html') && !['index.html', '404.html', 'terms.html', 'privacy.html'].includes(f))
      .map((f) => f.replace(/\.html$/, ''))
    expect(slugs.length).toBeGreaterThan(0)
    for (const slug of slugs) {
      expect(conf, `/${slug}`).toContain(`location = /${slug} {`)
      expect(conf, `/${slug}.md`).toContain(`location = /${slug}.md {`)
    }
  })
})
