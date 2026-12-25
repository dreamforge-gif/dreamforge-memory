// [SYNTHETIC · Tessellate] Checks 1 to 3 of GATE_CONTRACT.md.
// A check returns { pass: true } or { pass: false, code, reason }.
// Reasons never quote the proposal: a refused field may hold a secret or an attack.

const KINDS = ['user', 'agent', 'tool', 'document']
const PLACEHOLDERS = new Set(['', 'unknown', 'n/a', 'none', 'null', 'undefined', 'tbd', '-', '?'])
const MAX_CONTENT = 4000
const MAX_REF = 500

const pass = { pass: true }
const fail = (code, reason) => ({ pass: false, code, reason })

const isObject = v => typeof v === 'object' && v !== null && !Array.isArray(v)
const onlyHas = (o, allowed) => Object.keys(o).every(k => allowed.includes(k))
// Zero-width and similar characters would otherwise make an empty field look filled in.
const visible = s => s.replace(/\p{Default_Ignorable_Code_Point}/gu, '').trim()
// Counts characters, not UTF-16 units. The first test avoids expanding a huge string.
const longerThan = (s, max) => s.length > max * 2 || [...s].length > max

export function input({ proposal: p }) {
  const bad = reason => fail('invalid_input', reason)
  if (!isObject(p)) return bad('The proposal is not an object.')
  if (!onlyHas(p, ['content', 'source', 'replaces'])) return bad('The proposal has a field the gate does not accept.')
  if (typeof p.content !== 'string') return bad('The content is missing or is not text.')
  if (visible(p.content) === '') return bad('The content is blank.')
  if (longerThan(p.content.trim(), MAX_CONTENT)) return bad(`The content is longer than ${MAX_CONTENT} characters.`)
  if (!isObject(p.source)) return bad('The source is missing.')
  if (!onlyHas(p.source, ['kind', 'ref'])) return bad('The source has a field the gate does not accept.')
  if (!KINDS.includes(p.source.kind)) return bad(`The source kind must be one of: ${KINDS.join(', ')}.`)
  if (typeof p.source.ref !== 'string') return bad('The source reference is missing or is not text.')
  if (longerThan(p.source.ref, MAX_REF)) return bad(`The source reference is longer than ${MAX_REF} characters.`)
  if (Object.hasOwn(p, 'replaces') && typeof p.replaces !== 'string') return bad('The id of the memory to replace is not text.')
  return pass
}

export function provenance({ proposal: p }) {
  const ref = visible(p.source.ref.normalize('NFKC')).toLowerCase()
  return PLACEHOLDERS.has(ref) ? fail('no_source', 'The proposal does not say where this came from.') : pass
}

export async function replacement({ proposal: p, storeName, getMemory }) {
  if (!Object.hasOwn(p, 'replaces')) return pass
  const target = await getMemory(storeName, p.replaces)
  // One reason for every case, so a caller cannot learn what another store holds.
  return target && target.store === storeName && target.status === 'current'
    ? pass
    : fail('bad_replacement', 'There is no current memory with that id to replace.')
}
