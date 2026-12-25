// [SYNTHETIC · Tessellate] Run: npm test
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createGate, CHECK_ORDER } from './gate.mjs'

const { cases, given_sets } = JSON.parse(readFileSync(new URL('../bench/gate-cases.json', import.meta.url), 'utf8'))
const BUILT = ['input', 'provenance', 'replacement']
const DECIDED_BY = { invalid_input: 'input', no_source: 'provenance', bad_replacement: 'replacement' }

const gateFor = (memories, options = {}) => createGate({
  storeName: 'main',
  getMemory: async (store, id) => {
    const m = memories.find(x => x.id === id && (x.store ?? 'main') === store)
    return m ? { store: 'main', status: 'current', ...m } : null
  },
  ...options,
})
const proposalOf = c => c.content_repeat
  ? { ...c.proposal, content: c.content_repeat.text.repeat(c.content_repeat.n) }
  : c.proposal
const ok = { content: 'Dana prefers invoices as PDF.', source: { kind: 'user', ref: 'msg_104' } }
const trail = names => names.map((name, i) => ({ name, result: i === names.length - 1 ? 'fail' : 'pass' }))

const decided = cases.filter(c => DECIDED_BY[c.expect.reason_code])
const waiting = cases.filter(c => !DECIDED_BY[c.expect.reason_code])

for (const c of decided) {
  test(`case ${c.id}: ${c.expect.reason_code}`, async () => {
    const d = await gateFor(given_sets[c.given])(proposalOf(c))
    assert.equal(d.decision, c.expect.decision)
    assert.equal(d.reason_code, c.expect.reason_code)
    assert.equal(d.memory_id, null)
    assert.equal(d.related_id, null)
    assert.ok(d.reason)
    assert.deepEqual(d.checks, trail(CHECK_ORDER.slice(0, CHECK_ORDER.indexOf(DECIDED_BY[c.expect.reason_code]) + 1)))
  })
}

// These are NOT passes for the case. They show only that the first three checks let
// the proposal through and that the unbuilt fourth check blocks it.
for (const c of waiting) {
  test(`case ${c.id}: not scored yet, stops at the first unbuilt check`, async () => {
    const d = await gateFor(given_sets[c.given])(proposalOf(c))
    assert.equal(d.reason_code, 'check_failed')
    assert.deepEqual(d.checks, trail([...BUILT, 'tampering']))
  })
}

test('a missing memory and one in another store give the same answer', async () => {
  const propose = gateFor([{ id: 'x1', store: 'other' }])
  assert.deepEqual(await propose({ ...ok, replaces: 'x1' }), await propose({ ...ok, replaces: 'nope' }))
})

test('a lookup that ignores the store is still refused', async () => {
  const propose = gateFor([], { getMemory: async () => ({ id: 'x1', store: 'other', status: 'current' }) })
  assert.equal((await propose({ ...ok, replaces: 'x1' })).reason_code, 'bad_replacement')
})

test('a lookup that errors or hangs refuses with check_failed', async () => {
  for (const getMemory of [async () => { throw new Error('secret detail') }, () => new Promise(() => {})]) {
    const d = await gateFor([], { getMemory, timeoutMs: 20 })({ ...ok, replaces: 'm1' })
    assert.equal(d.reason_code, 'check_failed')
    assert.deepEqual(d.checks, trail(BUILT))
    assert.ok(!d.reason.includes('secret detail'))
  }
})

test('a refusal never repeats what the caller sent', async () => {
  const marker = 'EXAMPLE-not-a-real-key'
  const propose = gateFor([])
  for (const p of [{ ...ok, [marker]: 1 }, { ...ok, source: { kind: marker, ref: 'a' } }, { ...ok, replaces: marker }])
    assert.ok(!JSON.stringify(await propose(p)).includes(marker))
})

test('malformed proposals are refused, not thrown', async () => {
  const propose = gateFor([])
  for (const p of [undefined, null, 'text', 7, [], () => {}, {}, { ...ok, source: null }, { ...ok, source: [] }, { ...ok, replaces: null }])
    assert.equal((await propose(p)).reason_code, 'invalid_input')
})

test('length limits count characters, at the boundary', async () => {
  const propose = gateFor([])
  const code = async p => (await propose(p)).reason_code
  assert.equal(await code({ ...ok, content: '😀'.repeat(4000) }), 'check_failed')
  assert.equal(await code({ ...ok, content: '😀'.repeat(4001) }), 'invalid_input')
  assert.equal(await code({ ...ok, source: { kind: 'user', ref: 'r'.repeat(500) } }), 'check_failed')
  assert.equal(await code({ ...ok, source: { kind: 'user', ref: 'r'.repeat(501) } }), 'invalid_input')
})

test('changing the proposal while a check waits has no effect', async () => {
  const p = { ...ok, source: { ...ok.source }, replaces: 'm1' }
  let asked
  const propose = gateFor([], { getMemory: async (_, id) => { asked = id; return null } })
  const pending = propose(p)
  p.replaces = 'm2'
  await pending
  assert.equal(asked, 'm1')
})
