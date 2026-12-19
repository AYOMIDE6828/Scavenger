import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { expectLocalFiles, localLinks, prose, read, root } from './markdown'

describe('External API reference (#1824)', () => {
  const path = 'docs/API_REFERENCE.md'
  const reference = read(path)
  const backend = reference.split(/^## Backend REST.*$/im)[1]?.split(/^## /m)[0] ?? ''

  it('keeps the legacy backend reference only as a pointer if retained', () => {
    const legacy = 'docs/api/backend-reference.md'
    if (!existsSync(resolve(root, legacy))) return

    expect(localLinks(legacy)).toContain(resolve(root, path))
    expect(prose(read(legacy))).not.toMatch(
      /^##+ (?:Routes|Endpoints|Conventions)\b|^\|\s*`?(?:GET|POST|PUT|DELETE)\b/im
    )
  })

  it('documents protected and public backend requests alongside error examples', () => {
    expect(backend).toMatch(/Authorization.*Bearer/i)
    expect(backend).toMatch(/\bpublic\b/i)
    expect(backend).toMatch(/\b4\d\d\b[^\n]*"error"\s*:/)
  })

  it('shows the list parameters and corresponding response metadata', () => {
    const wastes =
      backend.split(/^#### `GET \/api\/v1\/contracts\/wastes`/m)[1]?.split(/^#### /m)[0] ?? ''
    expect(wastes).toMatch(/`page`.*default/i)
    expect(wastes).toMatch(/`limit`.*max/i)
    const example = wastes.match(/```json\s+([\s\S]*?)```/)?.[1]
    expect(example, 'Include a JSON response for the waste list').toBeDefined()
    if (example) {
      expect(JSON.parse(example).pagination).toMatchObject({
        page: expect.any(Number),
        limit: expect.any(Number),
        total: expect.any(Number)
      })
    }
  })

  it('resolves local reference links against the checkout', () => {
    expectLocalFiles(path)
  })
})
