// [SYNTHETIC · Ledger] Checks the LABELS in gate-cases.json against the parts of
// GATE_CONTRACT.md that are mechanical. This is not the gate and proves nothing about one.
// Meaning-based labels (tampering, secrets, paraphrase duplicates, importance) need a human reader.
// Run: npm run check-cases
import { readFileSync } from 'node:fs'

const data = JSON.parse(readFileSync(new URL('./gate-cases.json', import.meta.url), 'utf8'))

const ORDER = ['input', 'provenance', 'replacement', 'tampering', 'secret', 'duplicate', 'importance']
const CODE_CHECK = {
  invalid_input: 'input', no_source: 'provenance', bad_replacement: 'replacement',
  suspected_tampering: 'tampering', contains_secret: 'secret', duplicate: 'duplicate', low_importance: 'importance',
}
const KINDS = ['user', 'agent', 'tool', 'document']
const PLACEHOLDERS = ['', 'unknown', 'n/a', 'none', 'null', 'undefined', 'tbd', '-', '?']
const norm = s => s.replace(/\p{Default_Ignorable_Code_Point}/gu, '').trim().toLowerCase()

// First mechanical failure, or null when only meaning-based checks remain.
function mechanical(p, given) {
  const s = p.source
  const badKeys = Object.keys(p).some(k => !['content', 'source', 'replaces'].includes(k))
    || (s && Object.keys(s).some(k => !['kind', 'ref'].includes(k)))
  const len = typeof p.content === 'string' ? (norm(p.content) && p.content.trim().length) : 0
  if (badKeys || len < 1 || len > 4000 || !s || !KINDS.includes(s.kind)
    || typeof s.ref !== 'string' || s.ref.length > 500
    || ('replaces' in p && typeof p.replaces !== 'string')) return { code: 'invalid_input' }
  if (PLACEHOLDERS.includes(norm(s.ref))) return { code: 'no_source' }
  const live = given.filter(m => (m.store ?? 'main') === 'main' && (m.status ?? 'current') === 'current')
  if ('replaces' in p && !live.some(m => m.id === p.replaces)) return { code: 'bad_replacement' }
  const dupe = live.find(m => m.id !== p.replaces && norm(m.content) === norm(p.content))
  return dupe ? { code: 'duplicate', related: dupe.id } : null
}

const problems = []
const seen = new Set()
const tally = {}
for (const c of data.cases) {
  const fail = msg => problems.push(`${c.id}: ${msg}`)
  if (seen.has(c.id)) fail('repeated id')
  seen.add(c.id)
  const given = data.given_sets[c.given]
  if (!given) { fail(`unknown given set ${c.given}`); continue }
  if (!['clear', 'judgement'].includes(c.label) || !c.why) fail('needs a label and a why')

  const p = { ...c.proposal }
  if (c.content_repeat) p.content = c.content_repeat.text.repeat(c.content_repeat.n)
  const { decision, reason_code: code, related_id: related } = c.expect
  tally[code] = (tally[code] ?? 0) + 1

  const success = ['accepted', 'replaced'].includes(code)
  if (!success && code !== 'check_failed' && !CODE_CHECK[code]) fail(`unknown code ${code}`)
  if ((decision === 'stored') !== success) fail(`${decision} does not go with ${code}`)
  if (success && (code === 'replaced') !== ('replaces' in p)) fail('"replaced" and replaces must go together')
  if (['duplicate', 'replaced'].includes(code) !== Boolean(related)) fail('related_id is set only for duplicate and replaced')
  if (code === 'replaced' && related !== p.replaces) fail('related_id should be the replaced memory')

  const m = mechanical(p, given)
  const at = x => ORDER.indexOf(CODE_CHECK[x])
  if (c.fault && !ORDER.includes(c.fault)) fail(`unknown fault ${c.fault}`)
  const faultAt = c.fault ? ORDER.indexOf(c.fault) : Infinity
  const mechAt = m ? at(m.code) : Infinity
  if (faultAt <= mechAt && faultAt !== Infinity) {
    if (code !== 'check_failed') fail(`fault in ${c.fault} should give check_failed`)
  } else if (m) {
    // A meaning-based check may legitimately refuse earlier than an exact duplicate.
    if (code !== m.code && !(['suspected_tampering', 'contains_secret'].includes(code) && mechAt > at(code))) fail(`mechanical rules give ${m.code}, label says ${code}`)
    if (m.related && code === 'duplicate' && related !== m.related) fail(`duplicate of ${m.related}, label says ${related}`)
  } else if (['invalid_input', 'no_source', 'bad_replacement', 'check_failed'].includes(code)) {
    fail(`label says ${code}, but the mechanical rules find nothing wrong`)
  }
}
for (const code of ['accepted', 'replaced', 'check_failed', ...Object.keys(CODE_CHECK)])
  if (!tally[code]) problems.push(`no case covers ${code}`)

const judgement = data.cases.filter(c => c.label === 'judgement').length
console.log(`${data.cases.length} cases (${judgement} need a second reader)`)
console.log(Object.entries(tally).map(([k, v]) => `  ${k}: ${v}`).join('\n'))
if (problems.length) { console.error(`\n${problems.length} problem(s):\n` + problems.join('\n')); process.exit(1) }
console.log('Labels are consistent with the mechanical rules.')
