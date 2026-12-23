// Differential oracle: parses KDL with @bgotink/kdl and renders the same canonical dump as kdl.dump().
// Point KDL_ORACLE at an installed @bgotink/kdl entry when it is not resolvable from here.
const oracle = process.env.KDL_ORACLE ?? '@bgotink/kdl'
const { parse } = await import(oracle)
import { writeFileSync } from 'node:fs'

function hex(v, digits) { return v.toString(16).padStart(digits, '0').slice(-digits) }
function q(s) {
  let out = '"'
  for (const ch of s) {
    const cp = ch.codePointAt(0)
    if (cp === 0x22) out += '\\"'
    else if (cp === 0x5c) out += '\\\\'
    else if (cp === 0x0a) out += '\\n'
    else if (cp === 0x0d) out += '\\r'
    else if (cp === 0x09) out += '\\t'
    else if (cp === 0x08) out += '\\b'
    else if (cp === 0x0c) out += '\\f'
    else if (cp < 0x20 || cp === 0x7f) out += '\\u{' + hex(cp, 2) + '}'
    else if ([0x200e, 0x200f, 0xfeff].includes(cp) || (cp >= 0x202a && cp <= 0x202e) || (cp >= 0x2066 && cp <= 0x2069)) out += '\\u{' + hex(cp, 4) + '}'
    else out += ch
  }
  return out + '"'
}
function isFloat(v) {
  return typeof v.value === 'number' && (/[.eE]/.test(v.representation ?? '') || /^[+-]?0[xob]/i.test(v.representation ?? '') === false && /[.eE]/.test(v.representation ?? ''))
}
function val(v) {
  let out = v.tag ? '(' + ident(v.tag.name) + ')' : ''
  const x = v.value
  if (x === null) return out + '#null'
  if (x === true) return out + '#true'
  if (x === false) return out + '#false'
  if (typeof x === 'number') {
    const rep = v.representation ?? ''
    const numeric = /^[+-]?0[xob]/i.test(rep) || !/[.eE]/.test(rep)
    if (numeric && Number.isInteger(x) && Math.abs(x) <= 9007199254740991) return out + BigInt(x).toString()
    if (Number.isNaN(x)) return out + '#nan'
    if (x === Infinity) return out + '#inf'
    if (x === -Infinity) return out + '#-inf'
    let s = String(x)
    if (!/[.eE]/.test(s)) s += '.0'
    return out + s
  }
  if (typeof x === 'string') return out + q(x)
  throw new Error('unknown value ' + x)
}
function hashed(s) {
  let out = ''
  for (const ch of s) {
    if (/^[A-Za-z_\u00A0-\uFFFF][A-Za-z0-9_\-\u00A0-\uFFFF]*$/.test(ch) || true) out += ch
  }
  return out
}
function ident(s) { return isBare(s) ? s : q(s) }
function isBare(s) {
  if (!s) return false
  if (['true', 'false', 'null', 'inf', '-inf', 'nan'].includes(s)) return false
  if (/^[0-9]/.test(s) || /^[+-][0-9]/.test(s)) return false
  for (const ch of s) {
    const cp = ch.codePointAt(0)
    if (' \t=/\\(\\){};[]"#'.includes(ch)) return false
    if (cp === 0x0a || cp === 0x0d || cp === 0x0b || cp === 0x0c || cp === 0x85 || cp === 0x2028 || cp === 0x2029) return false
  }
  return true
}
function node(n, out) {
  out += 'node'
  if (n.tag) out += '(tag=' + q(n.tag.name) + ')'
  out += '[name=' + q(n.name.name) + ' args=['
  out += n.entries.filter(e => e.name === null).map(e => val(e.value)).join(',')
  out += '] props=['
  out += n.entries.filter(e => e.name !== null).map(e => '(' + q(e.name.name) + '=>' + val(e.value) + ')').join(',')
  out += '] children='
  if (n.children) {
    out += '['
    for (const k of n.children.nodes) out += ' ' + node(k, '')
    out += ' ]'
  } else out += 'none'
  return out + ']'
}
export function dump(doc) {
  return doc.nodes.map(n => node(n, '')).map(l => l + '\n').join('')
}
export { parse }

if (process.argv[1] && process.argv[1].endsWith('oracle.mjs')) {
  const samples = JSON.parse(process.argv[2])
  for (const s of samples) {
    try {
      console.log('OK ' + JSON.stringify(dump(parse(s))))
    } catch (e) {
      console.log('ERR ' + JSON.stringify(String(e.message).split('\n')[0]))
    }
  }
}
