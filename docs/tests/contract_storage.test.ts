import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { decisionRecords, expectLocalFiles, localLinks, root } from './markdown'

describe('Contract storage and lifecycle ADR (#1822)', () => {
  // Look for all three decisions in the same record. Older storage-only
  // records should not satisfy the lifecycle requirements on their own.
  const records = decisionRecords().filter(
    ({ decision }) =>
      /storage/i.test(decision) &&
      /keys?\b/i.test(decision) &&
      /upgrad/i.test(decision) &&
      /paus/i.test(decision)
  )

  it('explains key placement, upgrade compatibility and pause behavior', () => {
    expect(records.length, 'Document storage keys, upgrades and pausing together').toBeGreaterThan(
      0
    )
    for (const { decision, path } of records) {
      expect(decision, path).toMatch(/\binstance\b/i)
      expect(decision, path).toMatch(/\bpersistent\b/i)
      expect(decision, path).toMatch(/migrat|version|compatib/i)
      expect(decision, path).toMatch(/mutat|writes?|read.only|require_not_paused/i)
    }
  })

  it('links both lifecycle decisions to their Rust test suites', () => {
    const suites = ['test_upgrade.rs', 'test_pause.rs'].map((name) =>
      resolve(root, 'contracts/scavenger/src', name)
    )
    const linked = records.find(({ path }) => {
      const links = localLinks(path)
      return suites.every((suite) => links.includes(suite))
    })
    expect(linked, 'Link test_upgrade.rs and test_pause.rs from the ADR').toBeDefined()
    if (linked) expectLocalFiles(linked.path)
  })
})
