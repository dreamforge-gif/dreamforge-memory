// [SYNTHETIC · Tessellate] Runs the checks in GATE_CONTRACT.md, in order.
// Checks 4 to 7, storing and logging are not built. A missing check counts as a
// failed one, so this version refuses every proposal.
import { input, provenance, replacement } from './checks.mjs'

export const GATE_VERSION = '0.3-draft'
export const CHECK_ORDER = ['input', 'provenance', 'replacement', 'tampering', 'secret', 'duplicate', 'importance']

const BUILT = { input, provenance, replacement }

const withTimeout = (work, ms) => {
  let timer
  const limit = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timed out')), ms) })
  return Promise.race([work, limit]).finally(() => clearTimeout(timer))
}

/**
 * storeName: the only store this gate may read, set by the connection and never by the caller.
 * getMemory(storeName, id): returns { id, store, status, content } or null.
 */
export function createGate({ storeName, getMemory, timeoutMs = 5000 }) {
  if (typeof storeName !== 'string' || !storeName) throw new TypeError('storeName is required')
  if (typeof getMemory !== 'function') throw new TypeError('getMemory is required')

  return async function propose(raw) {
    const checks = []
    const refuse = (reason_code, reason) => ({
      decision: 'refused', reason_code, reason, memory_id: null, related_id: null, checks, gate_version: GATE_VERSION,
    })

    // Copy first, so the caller cannot change the proposal between checks.
    let proposal
    try { proposal = structuredClone(raw) } catch { proposal = null }

    for (const name of CHECK_ORDER) {
      let result
      try {
        result = await withTimeout(BUILT[name]({ proposal, storeName, getMemory }), timeoutMs)
      } catch {
        result = null
      }
      const passed = result?.pass === true
      checks.push({ name, result: passed ? 'pass' : 'fail' })
      if (passed) continue
      if (result?.pass === false) return refuse(result.code, result.reason)
      return refuse('check_failed', 'A check could not be completed, so nothing was stored.')
    }
    return refuse('check_failed', 'Storing is not built yet, so nothing was stored.')
  }
}
