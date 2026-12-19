import fs from 'fs'
import path from 'path'

/**
 * Absolute path to the repository root. Cleanup tests inspect repository files
 * (configs, docs, source trees); they all resolve paths from here.
 */
export const REPO_ROOT = path.resolve(__dirname, '../..')

/** Reads a UTF-8 file relative to the repository root. */
export function readRepoFile(relativePath: string): string {
  return fs.readFileSync(path.join(REPO_ROOT, relativePath), 'utf-8')
}
