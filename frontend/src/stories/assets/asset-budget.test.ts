import { readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

import { describe, expect, it } from 'vitest'

const assetsDirectory = fileURLToPath(new URL('.', import.meta.url))
const largeRaster = /\.(?:png|jpe?g|gif)$/i

describe('bundled Storybook image assets', () => {
  it('keeps each raster asset below 200 KiB', () => {
    const oversized = readdirSync(assetsDirectory)
      .filter((name) => largeRaster.test(name))
      .filter((name) => statSync(join(assetsDirectory, name)).size > 200 * 1024)

    expect(oversized).toEqual([])
  })
})
