// A renderer-independent, in-memory activity ledger. No timers, DOM or saved data.
// Each open returns the same frozen ticket until a transition changes it.
function createSession(catalog) {
  const entries = new Map()
  for (const { id, total, init } of catalog) {
    if (typeof id !== 'string' || !id.trim() || entries.has(id))
      throw new Error('Invalid or duplicate id: ' + id)
    if (!Number.isSafeInteger(total) || total < 1 || typeof init !== 'function')
      throw new Error('Invalid job: ' + id)
    const ticket = Object.freeze({ id, total, level: 0, round: 0, phase: 'ready' })
    entries.set(id, { ticket, init })
  }
  function entry(id) {
    const item = entries.get(id)
    if (!item) throw new Error('Unknown job: ' + id)
    return item
  }
  function read(id) {
    return entry(id).ticket
  }
  function score(id) {
    const { level, total } = read(id)
    return [level, total]
  }
  function change(item, updates) {
    item.ticket = Object.freeze({ ...item.ticket, ...updates })
    return item.ticket
  }
  function open(id) {
    const item = entry(id)
    const t = item.ticket
    if (t.phase !== 'ready') return t
    // init is synchronous. A failed setup leaves this job ready to try again.
    item.init(t.level, t.round)
    return change(item, { phase: 'playing' })
  }
  function complete(ticket) {
    const item = entry(ticket.id)
    if (item.ticket !== ticket || ticket.phase !== 'playing') return null
    const level = ticket.level + 1
    return change(item, { level, phase: level === ticket.total ? 'finished' : 'passed' })
  }
  function advance(ticket) {
    const item = entry(ticket.id)
    if (item.ticket !== ticket || ticket.phase !== 'passed') return null
    change(item, { phase: 'ready' })
    return open(ticket.id)
  }
  function replay(ticket) {
    const item = entry(ticket.id)
    if (item.ticket !== ticket || ticket.phase !== 'finished') return null
    change(item, { level: 0, round: ticket.round + 1, phase: 'ready' })
    return open(ticket.id)
  }
  return Object.freeze({ open, read, score, complete, advance, replay })
}
if (typeof module !== 'undefined' && module.exports) module.exports = { createSession }
