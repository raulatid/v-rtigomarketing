import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { bareShaders } from './inlineShaders'

const tick = '`'
describe('shaders written inside the code', () => {
  it('lose their comments and their margins, and keep a line for each directive', () => {
    const code = `const A = /* glsl */ ${tick}\n  #ifdef NEAR // close by\n    float a = 1.0; /* one */\n\n  #endif\n${tick}`
    expect(bareShaders(code)).toBe(`const A = /* glsl */ ${tick}\n#ifdef NEAR\nfloat a = 1.0;\n#endif\n${tick}`)
  })
  it('keep what is worked out by the code, with templates of its own', () => {
    const hole = '${list.map((n) => `  f(${n}); // no\\n`).join(\'}\')}'
    expect(bareShaders(`x(/* glsl */ ${tick}  a;\n  ${hole}\n  b;${tick})`)).toBe(`x(/* glsl */ ${tick}  a;\n${hole}\nb;${tick})`)
  })
  it('leave everything else alone', () => {
    const code = `// a note\nconst path = ${tick}https://example.com // not a shader${tick}`
    expect(bareShaders(code)).toBe(code)
  })
  it('leave the real ones with the same code', () => {
    const code = readFileSync('src/city/glsl.ts', 'utf8'), bared = bareShaders(code)
    expect(bared.length).toBeLessThan(code.length * 0.85)
    const tokens = (text: string): string => text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/\/\/[^\n]*/g, '').replace(/\s+/g, '')
    expect(tokens(bared)).toBe(tokens(code))
  })
})
