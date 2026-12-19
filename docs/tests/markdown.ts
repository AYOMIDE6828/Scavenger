import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect } from 'vitest'

export const root = fileURLToPath(new URL('../../', import.meta.url))

export function read(path: string) {
  return readFileSync(resolve(root, path), 'utf8')
}

// Keep example Markdown and shell comments out of link and heading checks.
export function prose(markdown: string) {
  return markdown.replace(/^[ \t]*(`{3,}|~{3,})[^\n]*\n[\s\S]*?^[ \t]*\1[ \t]*$/gm, '')
}

export function localLinks(path: string) {
  const directory = dirname(resolve(root, path))
  const links = prose(read(path)).matchAll(
    /\]\(<?([^\s)>?#]+)(?:[?#][^\s)>]*)?>?(?:\s+"[^"]*")?\)/g
  )
  return Array.from(links, ([, target]) => target)
    .filter((target) => !/^(?:[a-z]+:|\/\/)/i.test(target))
    .map((target) =>
      resolve(
        target.startsWith('/') ? root : directory,
        decodeURIComponent(target.replace(/^\//, ''))
      )
    )
}

export function expectLocalFiles(path: string) {
  const missing = localLinks(path).filter((target) => !existsSync(target))
  expect(missing, `Missing local links in ${path}`).toEqual([])
}

export function decisionRecords() {
  return readdirSync(resolve(root, 'docs/adr'))
    .filter((name) => /^\d+.*\.md$/i.test(name))
    .map((name) => {
      const path = `docs/adr/${name}`
      const text = prose(read(path))
      const decision = text.split(/^## Decision\b[^\n]*\n/im)[1]?.split(/^## /m)[0] ?? ''
      return { path, text, decision }
    })
}
