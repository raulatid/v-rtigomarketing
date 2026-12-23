import fs from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ownUrl, picture } from './board'

describe('pictures for the buildings', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('asks for the CMS pictures through the site, size and all', () => {
    expect(ownUrl('https://cdn.sanity.io/images/azno30x6/production/abc-1800x1200.png?w=1280&fit=max')).toBe('/media/cover/abc-1800x1200.png?w=1280&fit=max')
    const { rewrites } = JSON.parse(fs.readFileSync('vercel.json', 'utf8')) as { rewrites: { source: string; destination: string }[] }
    expect(rewrites).toContainEqual({ source: '/media/cover/:file', destination: 'https://cdn.sanity.io/images/azno30x6/production/:file' })
  })

  it('leaves alone what is already here, and whoever only looks like the CMS', () => {
    for (const url of ['/logos/a-512x512.png', 'https://evil.example/cdn.sanity.io/images/a/b/x.png']) expect(ownUrl(url)).toBe(url)
  })

  it('asks for its own without an Origin, which the CMS answers with a 403', async () => {
    vi.stubGlobal('Image', class { src = ''; crossOrigin: string | null = null; decode = async (): Promise<void> => {} })
    const asked = async (url: string): Promise<string | null | undefined> => (await picture(url))?.crossOrigin
    expect(await asked('https://cdn.sanity.io/images/azno30x6/production/abc-1800x1200.png')).toBeNull()
    expect(await asked('/logos/a-512x512.png')).toBeNull()
    expect(await asked('https://elsewhere.example/x.png')).toBe('anonymous')
  })
})
