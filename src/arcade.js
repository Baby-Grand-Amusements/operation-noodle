// Playroom Arcade 0.2.0 • MIT • see LICENSE
;(function (root, factory) {
  if (typeof module !== 'undefined' && module.exports)
    module.exports = factory(require('./session.js').createSession)
  else root.PlayroomArcade = factory(root.createSession)
})(globalThis, function (createSession) {
  'use strict'

  function createArcade(catalog, { measure } = {}) {
    const jobs = new Map()
    const session = createSession(
      Array.from(catalog, (job) => {
        if (typeof job.controls !== 'function') throw Error('Missing controls for ' + job.id)
        jobs.set(job.id, job)
        return { id: job.id, total: job.total, init: job.init.bind(job) }
      }),
    )
    let current = null
    let busy = false

    // A ticket lasts across visits and tours. Frames are intentionally shorter lived.
    const schedules = new WeakMap()
    let invoke, driver
    function pending() {
      return current && !current.tour && schedules.get(current.ticket)?.size > 0
    }

    // Split at deadlines so a timer can chain another inside the same manual tick.
    function tick(ms) {
      if (!Number.isFinite(ms) || ms < 0) throw RangeError('Invalid elapsed time')
      if (busy || !pending()) return current
      const ticket = current.ticket
      const tasks = schedules.get(ticket)
      let turns = 0
      while (tasks.size && current.ticket === ticket && !current.tour) {
        const deadline = Math.min(...Array.from(tasks.values(), (t) => t.left))
        if (!ms && deadline > 0) break
        const delta = Math.min(ms, deadline)
        if (++turns > 10000) throw RangeError('Too many timer callbacks in one tick')
        ms -= delta
        const due = []
        busy = true
        try {
          for (const task of tasks.values()) {
            task.left -= delta
            if (delta && task.sample) {
              const result = task.sample(1 - task.left / task.duration)
              if (result && typeof result.then === 'function')
                throw Error('Animations must be synchronous')
            }
            if (task.left === 0) due.push(task)
          }
        } catch (error) {
          tasks.clear()
          current = null
          throw error
        } finally {
          busy = false
        }
        for (const task of due) {
          if (current.ticket !== ticket || current.tour) break
          if (tasks.get(task.key) !== task) continue
          tasks.delete(task.key)
          if (task.done) invoke(task.done)
        }
      }
      return current
    }

    // Optional browser driver. Sleep when idle, hidden or reading help.
    function start({ draw = () => {}, update = draw } = {}) {
      if (driver) throw Error('Clock already started')
      let request = null,
        previous = null
      function reset() {
        if (request !== null) cancelAnimationFrame(request)
        request = previous = null
      }
      function wake() {
        if (driver !== wake || document.hidden || !pending()) return reset()
        if (request === null) request = requestAnimationFrame(step)
      }
      function step(time) {
        if (driver !== wake) return
        request = null
        if (document.hidden || !pending()) return reset()
        const elapsed = previous === null ? 0 : Math.max(0, Math.min(100, time - previous))
        previous = time
        const before = current
        const after = tick(elapsed)
        if (after !== before) update(after)
        else if (elapsed) draw(after)
        wake()
      }
      function visibility() {
        reset()
        wake()
      }
      driver = wake
      document.addEventListener('visibilitychange', visibility)
      wake()
      return function stop() {
        if (driver !== wake) return
        driver = null
        reset()
        document.removeEventListener('visibilitychange', visibility)
      }
    }

    function open(id) {
      if (busy) throw Error('Cannot switch jobs inside an action')
      session.read(id) // Reject unknown IDs without interrupting a valid visit.
      current = null
      driver?.()
      busy = true
      try {
        return publish(session.open(id))
      } finally {
        busy = false
      }
    }

    function publish(ticket, tour = null) {
      if (!schedules.has(ticket)) schedules.set(ticket, new Map())
      const tasks = schedules.get(ticket)
      const active = () => current === frame && !busy

      // Re-read the job, including legality and callbacks, at the point of use.
      function definitions() {
        const map = new Map()
        for (const control of jobs.get(ticket.id).controls(ticket)) {
          const { id, label, run } = control
          if (typeof id !== 'string' || !id.trim() || map.has(id))
            throw Error('Invalid or duplicate control id: ' + id)
          if (typeof label !== 'string' || !label.trim() || typeof run !== 'function')
            throw Error('Invalid control: ' + id)
          if (control.enabled !== undefined && typeof control.enabled !== 'boolean')
            throw Error('Expected boolean enabled: ' + id)
          map.set(id, control)
        }
        return map
      }

      function describe(control) {
        const { id, label } = control
        const rect = control.bounds ? control.bounds() : measure?.(id, ticket)
        let bounds = null
        if (rect) {
          const { x, y, width, height } = rect
          if ([x, y, width, height].every(Number.isFinite) && width > 0 && height > 0)
            bounds = { x, y, width, height }
        }
        return {
          id,
          label,
          bounds,
          enabled: !tour && control.enabled !== false,
          highlighted: tour?.id === id,
        }
      }

      function list() {
        return active() ? Array.from(definitions().values(), describe) : []
      }
      function get(id) {
        const control = active() && definitions().get(id)
        return control ? describe(control) : null
      }
      function hit(x, y) {
        if (!Number.isFinite(x) || !Number.isFinite(y)) return null
        for (const { id, enabled, bounds: b } of list().reverse()) {
          if (enabled && b && x >= b.x && y >= b.y && x < b.x + b.width && y < b.y + b.height)
            return id
        }
        return null
      }

      function activate(id) {
        if (!active() || tour) return null
        const control = definitions().get(id)
        if (!control || control.enabled === false) return null
        return run(control.run.bind(control))
      }

      function run(action) {
        busy = true
        let next = ticket
        let guidance = null
        let running = true
        // Only one transition can commit. Escaped action helpers expire on return.
        function transition(kind) {
          if (!running || next !== ticket || guidance) return null
          const result = session[kind](ticket)
          if (result) {
            tasks.clear()
            next = result
          }
          return result
        }
        function show(target, text) {
          if (!running || next !== ticket || guidance) return null
          const item = definitions().get(target)
          if (!item || item.enabled === false || typeof text !== 'string' || !text.trim())
            return null
          guidance = Object.freeze({ id: target, text })
          return guidance
        }
        function schedule(key, ms, sample, done) {
          if (!running || next !== ticket || guidance || ticket.phase !== 'playing') return false
          if (typeof key !== 'string' || !key.trim() || !Number.isFinite(ms) || ms < 1)
            throw Error('Expected a task name and duration of at least 1 ms')
          if (
            (sample !== null && typeof sample !== 'function') ||
            (done !== undefined && typeof done !== 'function') ||
            (!sample && !done)
          )
            throw Error('Expected a synchronous callback')
          tasks.set(key, { key, duration: ms, left: ms, sample, done })
          return true
        }
        try {
          const result = action({
            after: (key, ms, done) => schedule(key, ms, null, done),
            animate: (key, ms, sample, done) => schedule(key, ms, sample, done),
            cancel: (key) => running && next === ticket && !guidance && tasks.delete(key),
            show,
            complete: () => transition('complete'),
            advance: () => transition('advance'),
            replay: () => transition('replay'),
          })
          if (result && typeof result.then === 'function')
            throw Error('Actions must be synchronous')
          return publish(next, guidance)
        } catch (error) {
          tasks.clear()
          current = null // Recover with open(), even after a failed initializer.
          throw error
        } finally {
          running = false
          busy = false
        }
      }

      const frame = Object.freeze({
        ticket,
        tour,
        remaining: (key) => (active() ? (tasks.get(key)?.left ?? null) : null),
        list,
        get,
        hit,
        activate,
        active,
        at: (x, y) => activate(hit(x, y)),
        close: () => (active() && tour ? publish(ticket) : null),
      })
      current = frame
      invoke = run
      driver?.()
      return frame
    }

    return Object.freeze({
      open,
      tick,
      start,
      read: session.read,
      score: session.score,
      frame: () => current,
    })
  }

  return Object.freeze({ version: '0.2.0', createSession, createArcade })
})
