export const JSON_TYPES = new Set(['application/json', 'application/ld+json'])

const CSS_MINIFY_CANDIDATE_RE = /[\s/]|;\}|0\.\d/

/**
 * Lightweight CSS minifier in pure JS (no native deps).
 * Strips comments and collapses whitespace while preserving string literals.
 */
export function minifyCSS(code: string): string {
  if (!CSS_MINIFY_CANDIDATE_RE.test(code))
    return code

  let result = ''
  let last = ''
  let i = 0
  let statementEnd = -1
  // Stack of paren contexts: true = selector-function paren (:is/:where/:not/:has),
  // false = value paren (calc/min/max/clamp/var/rgb…). Whitespace rules differ:
  // value parens may strip spaces around * and /, selector parens must not (the
  // space before * is the descendant combinator, e.g. Tailwind v4 group-* variants).
  const parenStack: boolean[] = []
  const len = code.length
  // Reading from the growing result forces V8 to flatten its string rope.
  const append = (value: string) => {
    result += value
    last = value
  }

  while (i < len) {
    const ch = code[i]
    // string literals - preserve as-is
    if (ch === '\'' || ch === '"') {
      const quote = ch
      append(ch)
      i++
      while (i < len && code[i] !== quote) {
        if (code[i] === '\\')
          append(code[i++]!)
        append(code[i++]!)
      }
      if (i < len)
        append(code[i++]!)
    }
    // Escaped punctuation belongs to an identifier, not the parser state.
    else if (ch === '\\') {
      append(code.slice(i, i + 2))
      i += 2
    }
    // comments
    else if (ch === '/' && code[i + 1] === '*') {
      i += 2
      while (i < len && !(code[i] === '*' && code[i + 1] === '/'))
        i++
      i += 2
    }
    // track paren context for calc()/min()/max()/clamp()/var() vs :is()/:where()/…
    else if (ch === '(') {
      parenStack.push(isSelectorFunctionParen(code, i))
      append(ch)
      i++
    }
    else if (ch === ')') {
      parenStack.pop()
      append(ch)
      i++
    }
    // whitespace - collapse to single space, remove around punctuation
    else if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      while (i < len && (code[i] === ' ' || code[i] === '\t' || code[i] === '\n' || code[i] === '\r'))
        i++
      const next = code[i]
      // strip space before ! for !important
      if (next === '!')
        continue
      if (parenStack.length > 0) {
        // selector parens (:is/:where/:not/:has) follow selector whitespace rules so
        // the descendant combinator before * is preserved; value parens (calc/min/…)
        // may additionally strip around * and / (safe per spec), preserving + and -.
        const isPunct = parenStack[parenStack.length - 1] ? isCSSSelectorPunctuation : isCSSCalcPunctuation
        if (last && next && !isPunct(last) && !isPunct(next))
          append(' ')
      }
      else {
        // A rule prelude ends at {; a declaration ends at ; or }.
        // Cache the boundary so selector lists do not require repeated scans.
        if (next === ':' && i > statementEnd)
          statementEnd = findCSSStatementEnd(code, i)
        const isPunct = next === ':' && code[statementEnd] === '{' ? isCSSSelectorPunctuation : isCSSPunctuation
        if (last && next && !isPunct(last) && !isPunct(next))
          append(' ')
      }
    }
    // trailing semicolon before } is optional
    else if (ch === ';') {
      let j = i + 1
      while (j < len && (code[j] === ' ' || code[j] === '\t' || code[j] === '\n' || code[j] === '\r'))
        j++
      if (code[j] === '}') {
        i++ // skip the semicolon
      }
      else {
        append(ch)
        i++
      }
    }
    // leading zero: 0.x → .x
    else if (ch === '0' && code[i + 1] === '.' && (code[i + 2] ?? '') >= '0' && (code[i + 2] ?? '') <= '9') {
      // only strip if prev is not a digit (avoid turning 10.5 into 1.5)
      if (last && last >= '0' && last <= '9') {
        append(ch)
        i++
      }
      else {
        i++ // skip the 0, the . will be picked up next iteration
      }
    }
    else {
      append(ch!)
      i++
    }
  }

  return result.trim()
}

function isCSSBasePunctuation(ch: string): boolean {
  return ch === '{' || ch === '}' || ch === ';' || ch === ':' || ch === ','
}

function isCSSPunctuation(ch: string): boolean {
  return isCSSBasePunctuation(ch) || ch === '>' || ch === '+' || ch === '~'
}

function isCSSSelectorPunctuation(ch: string): boolean {
  return ch !== ':' && isCSSPunctuation(ch)
}

// Ignore delimiters inside strings, comments, escapes, and component values.
function findCSSStatementEnd(code: string, start: number): number {
  let quote = ''
  let depth = 0
  for (let i = start; i < code.length; i++) {
    const ch = code[i]
    if (ch === '\\') {
      i++
    }
    else if (quote) {
      if (ch === quote)
        quote = ''
    }
    else if (ch === '"' || ch === '\'') {
      quote = ch
    }
    else if (ch === '/' && code[i + 1] === '*') {
      i += 2
      while (i < code.length && !(code[i] === '*' && code[i + 1] === '/'))
        i++
      i++
    }
    else if (ch === '(' || ch === '[') {
      depth++
    }
    else if (ch === ')' || ch === ']') {
      depth--
    }
    else if (depth === 0 && (ch === '{' || ch === ';' || ch === '}')) {
      return i
    }
  }
  return code.length
}

function isCSSCalcPunctuation(ch: string): boolean {
  // inside value parens: strip spaces around base punctuation and * /
  // but NOT + and - (CSS spec requires spaces around them in calc)
  return isCSSBasePunctuation(ch) || ch === '*' || ch === '/'
}

function isCSSNameChar(ch: string): boolean {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '-'
}

// A '(' opens a selector-function paren when it directly follows a functional
// pseudo-class/element (:is, :where, :not, :has, …). Inside those, * is the
// universal selector and the leading space is the descendant combinator, so the
// calc-style stripping of * / must not apply (e.g. Tailwind v4 group-* variants).
function isSelectorFunctionParen(code: string, parenIndex: number): boolean {
  let j = parenIndex - 1
  while (j >= 0 && isCSSNameChar(code[j]!))
    j--
  if (code[j] !== ':')
    return false
  const name = code.slice(j + 1, parenIndex).toLowerCase()
  return name === 'is' || name === 'where' || name === 'not' || name === 'has'
    || name === 'matches' || name === 'host' || name === 'host-context' || name === 'slotted'
    || name === 'nth-child' || name === 'nth-last-child'
}

/**
 * Minify JSON by removing the whitespace outside strings.
 * Strings stay as written. A parse/stringify round-trip decodes an escape such as
 * `\u003C`, and the decoded `</script>` would end the inline script that holds the JSON.
 */
export function minifyJSON(code: string): string {
  // Throws on invalid JSON, so the scan below can trust the string boundaries.
  JSON.parse(code)

  let result = ''
  let segmentStart = 0
  let inString = false
  for (let i = 0; i < code.length; i++) {
    const ch = code[i]
    if (inString) {
      if (ch === '\\')
        i++
      else if (ch === '"')
        inString = false
    }
    else if (ch === '"') {
      inString = true
    }
    else if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r') {
      result += code.slice(segmentStart, i)
      segmentStart = i + 1
    }
  }
  return result + code.slice(segmentStart)
}
