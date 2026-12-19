import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { REPO_ROOT } from '../support/repo'

const root = REPO_ROOT
const archive = join(root, 'docs', 'archive')
const reports = [
  'PR_MESSAGE_1540-1543.md',
  'PR_MESSAGE_1544-1545-1546.md',
  'ANALYTICS_CONSOLIDATION_COMPLETION_REPORT.md'
]

describe('archived project reports', () => {
  it.each(reports)('keeps %s in the archive and out of the root', (report) => {
    expect(existsSync(join(root, report))).toBe(false)
    expect(readFileSync(join(archive, report), 'utf8')).toMatch(/^#\s+\S/m)
  })

  it('resolves local Markdown links to the archived copies', () => {
    const files = execFileSync('git', ['ls-files', '-z', '*.md'], {
      cwd: root,
      encoding: 'utf8'
    })
    const staleLinks: string[] = []
    for (const file of files.split('\0').filter(Boolean)) {
      const markdown = readFileSync(join(root, file), 'utf8')
      for (const [, target] of markdown.matchAll(/\]\(<?([^\s)>?#]+)/g)) {
        const report = basename(target)
        if (!reports.includes(report) || /^(?:\w+:|\/\/)/.test(target)) continue
        const source = target.startsWith('/') ? root : join(root, dirname(file))
        if (resolve(source, target.replace(/^\//, '')) !== join(archive, report)) {
          staleLinks.push(file + ' -> ' + target)
        }
      }
    }
    expect(staleLinks).toEqual([])
  })
})
