/**
 * The shaders of the city are template strings, which the minifier may not touch: they would reach whoever visits with
 * their comments and their margins. What is said here applies to those marked `glsl`, and to nothing that a card could tell.
 */
const OPENING = /\/\*\s*glsl\s*\*\/\s*`/g

/** Where a `${` ends, counting the braces and the strings that it has inside. */
function pastHole(code: string, from: number): number {
  for (let i = from, depth = 1; i < code.length; i += 1) {
    const c = code[i]
    if (c === '{') depth += 1
    else if (c === '}') { depth -= 1; if (depth === 0) return i + 1 }
    else if (c === "'" || c === '"') { for (i += 1; code[i] !== c; i += 1) if (code[i] === '\\') i += 1 }
    else if (c === '`') i = pastTemplate(code, i + 1) - 1
  }
  throw new Error('[inline shaders] a ${ never closes')
}
/** Where a template string ends, past its closing tick. */
function pastTemplate(code: string, from: number): number {
  for (let i = from; i < code.length; i += 1) {
    if (code[i] === '\\') i += 1
    else if (code[i] === '`') return i + 1
    else if (code[i] === '$' && code[i + 1] === '{') i = pastHole(code, i + 2) - 1
  }
  throw new Error('[inline shaders] a template never closes')
}

/** A shader as written, without comments, margins or blank lines. What goes inside a `${}` is code, and stays as it is. */
function bare(text: string): string {
  let out = '', i = 0
  while (i < text.length) {
    const two = text.slice(i, i + 2)
    if (two === '//') { while (i < text.length && text[i] !== '\n') i = text.startsWith('${', i) ? pastHole(text, i + 2) : i + 1 }
    else if (two === '/*') { const end = text.indexOf('*/', i + 2); if (end < 0) throw new Error('[inline shaders] a comment never closes'); out += ' '; i = end + 2 }
    else if (two === '${') { const end = pastHole(text, i + 2); out += text.slice(i, end); i = end }
    else if (text[i] === '\n') { out = out.replace(/[ \t]+$/, ''); while (i < text.length && /\s/.test(text[i]!)) i += 1; out += '\n' }
    else { out += text[i]; i += 1 }
  }
  return out
}

export function bareShaders(code: string): string {
  let out = '', at = 0
  OPENING.lastIndex = 0
  for (let found = OPENING.exec(code); found; found = OPENING.exec(code)) {
    const start = found.index + found[0].length, end = pastTemplate(code, start) - 1
    out += code.slice(at, start) + bare(code.slice(start, end))
    at = OPENING.lastIndex = end
  }
  return out + code.slice(at)
}
