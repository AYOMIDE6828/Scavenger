import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { decisionRecords, expectLocalFiles, localLinks, root } from './markdown'

describe('Backend layering ADR (#1821)', () => {
  const records = decisionRecords().filter(
    ({ decision }) =>
      /\bapi\b/i.test(decision) &&
      /\bservices?\b/i.test(decision) &&
      /\brepositor(?:y|ies)\b/i.test(decision)
  )

  it('records the responsibilities of all three layers and their consequences', () => {
    expect(
      records.length,
      'Describe API, service and repository boundaries under Decision'
    ).toBeGreaterThan(0)
    for (const { path, text, decision } of records) {
      expect(text, path).toMatch(/^## Consequences\b/im)
      expect(decision, path).toMatch(/\b(http|handlers?|requests?|routing)\b/i)
      expect(decision, path).toMatch(/business|domain|orchestrat/i)
      expect(decision, path).toMatch(/database|persist|data access|sql/i)
    }
  })

  it('links directly from the architecture guide to a layering decision', () => {
    const links = localLinks('docs/ARCHITECTURE.md')
    const linked = records.find(({ path }) => links.includes(resolve(root, path)))
    expect(linked, 'Link the layering ADR from docs/ARCHITECTURE.md').toBeDefined()
    if (linked) expectLocalFiles(linked.path)
  })
})
