import { existsSync, readdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { expectLocalFiles, read, root } from './markdown'

function commands(markdown: string) {
  return Array.from(
    markdown.matchAll(/^```(?:bash|sh|shell|console)?[ \t]*\r?\n([\s\S]*?)^```/gm),
    (match) => match[1]
  )
    .join('\n')
    .replace(/^\s*\$ /gm, '')
}

describe('Developer quickstart (#1823)', () => {
  const sections = read('README.md')
    .split(/^## /m)
    .slice(1)
    .filter((section) => /^(?:developer setup|quick[ -]?start|getting started)\b/i.test(section))
  const setup = sections[0] ?? ''
  const shell = commands(setup)

  it('keeps one README quickstart covering the required tools', () => {
    expect(sections).toHaveLength(1)
    for (const tool of ['Rust', 'pnpm', 'Soroban', 'Docker']) {
      expect(setup).toMatch(new RegExp(`\\b${tool}\\b`, 'i'))
    }
  })

  it('shows a usable clone URL, stack startup and verification step', () => {
    expect(shell).toMatch(
      /git clone (?:https:\/\/github\.com\/|git@github\.com:)Xoulomon\/Scavenger(?:\.git)?(?:\s|$)/i
    )
    expect(shell).toMatch(/docker compose\b.*\bup\b/)
    expect(shell).toMatch(/verify-setup\.sh|docker compose ps|curl .*health|cargo test/)
  })

  it('references checked-in setup files and local documentation', () => {
    expectLocalFiles('README.md')
    for (const [, file] of shell.matchAll(/(?:^cp +|^docker compose .*?-f +|^\.\/)([\w./-]+)/gm)) {
      expect(existsSync(resolve(root, file)), file).toBe(true)
    }
  })

  it('does not repeat the full clone-to-start sequence in other setup guides', () => {
    const guides = readdirSync(resolve(root, 'docs')).filter((name) =>
      /(?:setup|onboarding|getting-started).*\.md$/i.test(name)
    )
    const duplicates = guides.filter((name) => {
      const examples = commands(read(`docs/${name}`))
      return /^git clone\b/m.test(examples) && /^docker compose\b.*\bup\b/m.test(examples)
    })
    expect(duplicates).toEqual([])
  })
})
