'use strict'
const $ = (q) => document.querySelector(q),
  $$ = (q) => [...document.querySelectorAll(q)]
const field = $('#art'),
  dialog = $('dialog'),
  paper = $('#paper'),
  agent = $('#agent'),
  shadow = $('#shadow'),
  msg = $('#msg'),
  tip = $('#tip'),
  arrow = $('#arrow'),
  music = $('#music')
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
const saveSlot = 'lady-noodle-budapest-1'
function fresh(round = 0) {
  return {
    pieces: [],
    search: false,
    round,
    room: 'hq',
    travel: false,
    clues: [],
    birds: [],
    secrets: [],
    minutes: 0,
    cups: [null, null, null],
    miss: [],
    labels: [null, null, null],
    closed: false,
  }
}
let files = { active: null, stamps: {} }
let state = fresh(),
  volume = { music: 35, sfx: 70 }
try {
  let data = JSON.parse(localStorage.getItem(saveSlot))
  if (data) {
    files = data.files || files
    state = data.state
    if (state.stamped) files.stamps.budapest = true
    volume = data.volume
  }
} catch {}
state.pieces ??= []
let persist = true
let practiceSave = null
function save() {
  try {
    localStorage.setItem(saveSlot, JSON.stringify({ state: practiceSave || state, volume, files }))
  } catch {
    persist = false
  }
}
const rooms = {
  vienna: 'Vienna Opera House',
  venice: 'Venice Post Office',
  hq: 'Lady International',
  station: 'Budapest Station',
  cafe: 'Riverside Café',
  hotel: 'Grand Hotel',
  desk: 'Lost & Found',
}
const alt = {
  vienna: 'A fox, a piano and a pigeon on a red velvet stage.',
  venice: 'A postmaster by a canal with a gondola and a red mailbox.',
  hq: 'Catherine watches Serena take a yellow file.',
  station: 'A porter beside a luggage cart at the station.',
  hotel: 'A concierge stands behind the desk by the key rack.',
  cafe: 'A waiter beside a café table overlooking the river.',
  desk: 'Three leather cases on the counter.',
}
const people = ['Violinist', 'Courier', 'Professor']
const names = ['station', 'cafe', 'hotel']
const fieldRooms = [...names, 'vienna', 'venice']
let room = state.room,
  slot = -1,
  selection = -1,
  selectedCup = -1,
  hints = 0,
  walk = null,
  beat = 0,
  blip = 0,
  ctx,
  fx,
  lastBanner,
  lastTone = 0,
  flight = 0
const has = (s) => state.clues.includes(s),
  all = () => names.every(has)
const person = (i) => people[(i + state.round) % 3]
const target = (i) => [0, 1, 2].map(person).indexOf(people[i])
const count = {},
  cycle = (id, items) => items[((count[id] = (count[id] || 0) + 1) - 1) % items.length]
const labels = ['red ribbon', 'coffee ring', 'blue notebook']
const findings = () => [
  'The ' + person(0).toLowerCase() + ' tied a red bow to the handle.',
  'The ' + person(1).toLowerCase() + ' put a coffee cup on the case.',
  'The ' + person(2).toLowerCase() + ' left a blue notebook sticking out.',
]
const mark = (key, s) => {
  if (!state[key].includes(s)) {
    state[key].push(s)
    save()
    sound('found')
    toast(
      key === 'birds'
        ? 'Pigeon sighting  ' + state.birds.length + ' / 3'
        : 'Office secret  ' + state.secrets.length + ' / 3'
    )
  }
}
music.src = art.music
function levels() {
  music.volume = volume.music / 100
  if (fx) fx.gain.setTargetAtTime(volume.sfx / 100, ctx.currentTime, 0.018)
  $('#opts').classList.toggle('off', !volume.music && !volume.sfx)
  if (!volume.music) music.pause()
}
function unlock() {
  if (!ctx)
    try {
      ctx = new AudioContext()
      fx = ctx.createGain()
      fx.connect(ctx.destination)
      levels()
    } catch {}
  if (ctx?.state === 'suspended') ctx.resume().catch(() => {})
  if (volume.music && music.paused && !document.hidden) music.play().catch(() => {})
}
levels()
addEventListener('pointerdown', unlock, { capture: true })
addEventListener('keydown', unlock, { capture: true })
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    music.pause()
    ctx?.suspend()
  } else if (ctx) unlock()
})
function tone(f, end, d = 0.11, amp = 0.09, delay = 0, wave = 'sine') {
  if (!ctx || !fx || !volume.sfx) return
  let t = ctx.currentTime + delay,
    o = ctx.createOscillator(),
    g = ctx.createGain()
  o.type = wave
  o.frequency.setValueAtTime(f, t)
  o.frequency.exponentialRampToValueAtTime(end, t + d)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(amp, t + 0.006)
  g.gain.exponentialRampToValueAtTime(0.0001, t + d)
  o.connect(g)
  g.connect(fx)
  o.start(t)
  o.stop(t + d + 0.01)
}
function rustle(d = 0.18, level = 0.08, hz = 2200) {
  if (!ctx || !fx || !volume.sfx) return
  const n = ctx.createBuffer(1, Math.floor(ctx.sampleRate * d), ctx.sampleRate),
    a = n.getChannelData(0)
  for (let i = 0; i < a.length; i++) a[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / a.length, 2)
  const b = ctx.createBufferSource(),
    f = ctx.createBiquadFilter(),
    g = ctx.createGain()
  b.buffer = n
  f.type = 'bandpass'
  f.frequency.value = hz
  g.gain.value = level
  b.connect(f)
  f.connect(g)
  g.connect(fx)
  b.start()
}
function sound(k) {
  switch (k) {
    case 'page':
      rustle(0.32, 0.16, 2800)
      tone(324, 138, 0.12, 0.05)
      break
    case 'stamp':
      rustle(0.27, 0.38, 850)
      tone(162, 48, 0.25, 0.27)
      tone(500, 80, 0.1, 0.09, 0.09)
      break
    case 'bell':
      tone(1350, 1350, 0.8, 0.123)
      tone(2808, 2808, 0.32, 0.039)
      tone(1000, 1000, 0.65, 0.04)
      break
    case 'phone':
      for (let i = 0; i < 9; i++)
        tone(890 + (i % 2) * 350, 800, 0.095, 0.073, i * 0.054, 'triangle')
      break
    case 'found':
      tone(600, 980, 0.18, 0.115)
      tone(1090, 1460, 0.28, 0.12, 0.1)
      break
    case 'miss':
      tone(340, 213, 0.16, 0.14, 0, 'triangle')
      tone(249, 138, 0.27, 0.14, 0.105, 'triangle')
      break
    case 'coo':
      tone(396, 560, 0.22, 0.11)
      tone(528, 315, 0.39, 0.12, 0.13)
      tone(285, 390, 0.12, 0.079, 0.4)
      break
    case 'boat':
      tone(270, 250, 0.53, 0.08, 0, 'triangle')
      tone(380, 363, 0.55, 0.07, 0.02, 'triangle')
      break
    case 'train':
      tone(529, 606, 0.52, 0.075)
      tone(710, 780, 0.5, 0.04)
      rustle(0.68, 0.14, 4800)
      break
    case 'sip':
      tone(900, 301, 0.32, 0.075)
      tone(560, 941, 0.15, 0.045, 0.2)
      break
    case 'step':
      rustle(0.08, 0.1, 1250)
      tone(177, 63, 0.074, 0.055)
      break
    default:
      tone(768, 407, 0.08, 0.077, 0, 'triangle')
  }
}
function say(who, line) {
  msg.replaceChildren()
  if (who) {
    let el = document.createElement('b')
    el.textContent = who
    msg.append(el)
  }
  msg.append(document.createTextNode(line))
  msg.classList.toggle('long', line.length > 46)
}
function toast(s) {
  const b = $('#banner')
  b.textContent = s
  b.hidden = false
  clearTimeout(lastBanner)
  lastBanner = setTimeout(() => (b.hidden = true), 1700)
}
function hideTip() {
  tip.hidden = arrow.hidden = true
  clearReading()
}
function button(label, f, cls = '', id = '') {
  const b = document.createElement('button')
  b.innerHTML = label
  b.className = cls
  if (id) b.id = id
  b.onclick = () => {
    sound('tap')
    f(b)
  }
  return b
}
function closePop() {
  dialog.close()
  hideTip()
}
function panel(tag, title, content, actions = [], wide = false) {
  stop()
  hideTip()
  $('#banner').hidden = true
  paper.className = 'paper' + (wide ? ' wide' : '')
  paper.innerHTML =
    '<small>' +
    tag +
    '</small><h1 id="title">' +
    title +
    '</h1>' +
    content +
    '<div class="actions"></div>'
  const dismiss = button('×', closePop, 'x')
  dismiss.setAttribute('aria-label', 'Close window')
  paper.prepend(dismiss)
  for (const [label, f, cls] of actions)
    paper.querySelector('.actions').append(button(label, f || closePop, cls || ''))
  if (!dialog.open) dialog.showModal()
  dismiss.focus({ preventScroll: true })
  sound('page')
}
dialog.addEventListener('click', (e) => {
  if (e.target === dialog || e.target.classList.contains('inside')) closePop()
})
function echo(s, miss = false) {
  const b = $('#reply')
  if (!b) return
  b.textContent = s
  if (miss) {
    sound('miss')
    b.classList.remove('feedback')
    void b.offsetWidth
    b.classList.add('feedback')
  }
}
const reply = '<div class="reply" id="reply" role="status"></div>'
function settings() {
  panel(
    'Operation Noodle',
    'Field manual',
    '<p>Gold stars lead to clues. The lens also shows blue dots on things you can try for fun. Tap Hint for help.</p><p class="fine">Map (M) to travel. Book (N) for clues. Hint (H) for help. Lens (L) to zoom. Tab and Enter work too. Esc goes back.</p>' +
      ['music', 'sfx']
        .map(
          (v, i) =>
            '<label class="settings">' +
            (i ? 'Effects' : 'Music') +
            '<input id="' +
            v +
            'Level" type="range" min="0" max="100" value="' +
            volume[v] +
            '"><output>' +
            volume[v] +
            '</output></label>'
        )
        .join('') +
      '<p class="fine">' +
      (persist
        ? 'Progress saves on this device when storage is available.'
        : 'Storage is unavailable. Keep this window open to save your place.') +
      '</p>',
    [
      ['Back to game'],
      ['How to play', () => guide(false)],
      practiceSave ? ['End practice', finishPractice] : ['Case files', caseFiles],
      ...(!practiceSave ? [['Restart case', askRestart]] : []),
    ]
  )
  for (const v of ['music', 'sfx']) {
    const r = $('#' + v + 'Level')
    r.oninput = () => {
      volume[v] = +r.value
      r.nextElementSibling.value = r.value
      levels()
      save()
      unlock()
    }
    r.onchange = () => sound('bell')
  }
}
function askRestart() {
  if (onAssignment()) return resetAssignment()
  panel(
    'File 001',
    'Restart the case?',
    '<p>Clear the clues and start at headquarters with a fresh set of puzzles?</p>',
    [['Keep playing'], ['Restart', restart]]
  )
}
function restart() {
  state = fresh(state.round + 1)
  state.started = true
  selectedCup = selection = -1
  go('hq')
}
function nextPlace() {
  return names.find((s) => !has(s)) || 'desk'
}
function mission() {
  if (onAssignment()) return assignmentTask()
  if (searching()) return huntText()
  if (state.unread) return 'You found a clue! Tap the red book to read it.'
  if (state.closed && !state.stamped) return 'Open the notebook to stamp the file.'
  if (state.closed) return 'Case closed! Open the notebook to play again.'
  if (room === 'hq')
    return state.travel ? 'Open the map to return to Budapest.' : 'Open the yellow file. Quietly.'
  if (room === 'desk')
    return selection < 0
      ? 'Check your book. Tap a name, then a case.'
      : people[selection] + ' tag in hand. Tap a case.'
  if (has(room))
    return all() ? 'Take your clues to Lost & Found.' : 'Map time! Try ' + rooms[nextPlace()] + '.'
  return {
    station: 'Tap the floor to walk. Tap the star to talk.',
    cafe: 'Talk to the waiter about the coffee.',
    hotel: 'Ask the concierge about the mystery guest.',
  }[room]
}
function updateHud() {
  if (onAssignment()) return assignmentHud()
  $('#map').setAttribute('aria-label', 'Travel')
  $('#map').title = 'Travel (M)'
  $('#prev').setAttribute('aria-label', 'Back')
  $('#track').hidden = room === 'hq' && !state.travel
  $('#track').innerHTML =
    (state.closed ? 'Case closed' : 'Clues') +
    names
      .map((n) => '<i class="' + (has(n) ? 'on' : '') + '">' + (has(n) ? '✓' : '') + '</i>')
      .join('')
  $('#notes').classList.toggle('done', state.closed)
  $('#notes').classList.toggle('teach', !!state.unread)
  $('#map').classList.toggle('lit', !!state.travel && has(room) && !state.closed)
  $('#prev').title = room === 'hq' ? 'Field manual' : 'Go back'
}
function go(newRoom) {
  stop()
  closePop()
  room = newRoom
  if (!practiceSave) files.active = onAssignment() ? room : null
  if (!onAssignment()) state.room = room
  save()
  hints = 0
  selection = -1
  field.className = (fieldRooms.includes(room) ? 'field ' : '') + room
  $('#bg').src = art[room]
  $('#bg').alt = alt[room]
  $('#hud').textContent = rooms[room]
  $('#banner').hidden = true
  const pos = {
    hq: [
      [87, 54],
      [11, 72],
      [34, 55, 'steam'],
    ],
    station: [
      [92, 49],
      [58, 55],
      [60, 10],
    ],
    cafe: [
      [37, 49, 'steam'],
      [79, 40],
      [94, 39],
    ],
    hotel: [
      [92, 18],
      [94, 51],
      [73, 56],
    ],
    vienna: [
      [92, 54],
      [51, 50],
      [27, 59],
    ],
    venice: [
      [74, 46],
      [58, 15],
      [35, 48],
    ],
    desk: [],
  }
  $('#ambient').innerHTML = pos[room]
    .map(
      ([x, y, k], i) =>
        '<i class="' +
        (k || '') +
        '" style="left:' +
        x +
        '%;top:' +
        y +
        '%;animation-delay:' +
        -i * 1.25 +
        's">' +
        (k ? '∫' : '') +
        '</i>'
    )
    .join('')
  agent.hidden = shadow.hidden = !fieldRooms.includes(room)
  if (!agent.hidden) {
    x = onAssignment() ? (room === 'vienna' ? 38 : 53) : room === 'hotel' ? 24 : 19
    y = 94
    face = 1
    pose(0)
  }
  updateHud()
  scraps()
  const f = world.open(room)
  $('#hot').replaceChildren(
    ...f.list().map((c) => {
      const b = document.createElement('button'),
        r = c.bounds
      b.className = 'dot'
      b.dataset.key = c.id
      b.setAttribute('aria-label', c.label)
      Object.assign(b.style, {
        left: r.x + '%',
        top: r.y + '%',
        width: r.width + '%',
        height: r.height + '%',
      })
      const light = () => {
        if (b.disabled) return
        showSpot(b)
        tip.hidden = false
        tip.textContent = spotText(b)
      }
      b.onpointerenter = (e) => {
        if (e.pointerType === 'mouse' && !glassOn) light()
      }
      b.onfocus = () => {
        if (b.matches(':focus-visible')) light()
      }
      b.onpointerleave = b.onblur = () => {
        tip.hidden = true
        b.classList.remove('lit-spot')
      }
      b.onclick = () => activate(c.id)
      return b
    })
  )
  drawTags()
  useGlass(searching() && state.pieces.length > 0)
  say('', mission())
}
let x = 19,
  y = 94,
  face = 1
agent.style.backgroundImage = 'url(' + art.walk + ')'
function pose(k) {
  const size = 26 + (y - 66) * 0.83
  agent.style.width = size / 1.5 + '%'
  agent.style.height = size + '%'
  agent.style.left = x - size / 3 + '%'
  agent.style.top = y - size * 0.96 + '%'
  agent.style.backgroundPosition = (k % 2 ? '100%' : '0%') + ' ' + (k > 1 ? '100%' : '0%')
  agent.style.transform = face < 0 ? 'scaleX(-1)' : 'none'
  shadow.style.width = size * 0.29 + '%'
  shadow.style.left = x + '%'
  shadow.style.top = y + '%'
}
let raf = 0
function stop() {
  cancelAnimationFrame(raf)
  walk = null
  $('#foot').hidden = true
  if (!agent.hidden) pose(0)
}
function move(tx, ty, done) {
  stop()
  const dx = tx - x,
    dy = ty - y,
    dist = Math.hypot(dx, dy * 0.666)
  if (Math.abs(dx) > 1) face = dx < 0 ? -1 : 1
  if (dist < 1 || reduced) {
    x = tx
    y = ty
    pose(0)
    done?.()
    return
  }
  walk = { tx, ty, done, dx, dy, d: dist / 39, start: performance.now(), step: -1 }
  const foot = $('#foot')
  foot.hidden = false
  foot.style.left = tx + '%'
  foot.style.top = ty + '%'
  raf = requestAnimationFrame(step)
}
function step(t) {
  if (!walk) return
  const w = walk,
    elapsed = Math.max(0, (t - w.start) / 1000),
    p = Math.min(1, elapsed / w.d)
  x = w.tx - w.dx * (1 - p)
  y = w.ty - w.dy * (1 - p)
  const k = Math.floor(elapsed * 8)
  if (k !== w.step) {
    w.step = k
    if (k % 2 === 0) sound('step')
  }
  pose([1, 2, 3, 0][k % 4])
  if (p === 1) {
    stop()
    w.done?.()
  } else raf = requestAnimationFrame(step)
}
field.onclick = (e) => {
  if (e.target !== field) return
  if (glassOn) {
    clearReading()
    say('', searching() ? huntText() : 'Tap a gold star for a clue or a blue dot for fun.')
    return
  }
  if (!fieldRooms.includes(room)) return
  let r = field.getBoundingClientRect(),
    u = (100 * (e.clientX - r.left)) / r.width,
    v = (100 * (e.clientY - r.top)) / r.height
  move(
    Math.min(room === 'station' ? 55 : 53, Math.max(12, u)),
    Math.max(room === 'station' && u < 44 ? 67 : 81, Math.min(97, v))
  )
}
function activate(id) {
  const f = world.frame(),
    c = f.get(id)
  if (!c) return
  hideTip()
  stop()
  if (searching()) {
    if (learning() && (!glassOn || id !== 'phone')) return seekHint()
    if (collectPiece(id)) return
  }
  let done
  const n = f.activate(id)
  if (n) done = pending
  pending = null
  if (!done) return
  const call = () => {
    if (!n.active()) return
    hideTip()
    sound('tap')
    done()
  }
  if (
    fieldRooms.includes(room) &&
    ![
      'bell',
      'pigeon',
      'lantern',
      'curtain',
      'moon',
      'whistle',
      'boat',
      'clock',
      'stairs',
      'lift',
      'city',
      'steam',
      'tray',
      'flower',
      'notebook',
    ].includes(id)
  ) {
    const a = c.bounds.x + c.bounds.width / 2
    move(Math.min(a, room === 'station' ? 44 : 51), room === 'station' ? 84 : 90, call)
  } else call()
}
let pending = null
function placeDefs() {
  return zones[room].map(([id, label, x, y, width, height, act]) => ({
    id,
    label,
    bounds: () => ({ x, y, width, height }),
    run: () => (pending = act),
  }))
}
const world = PlayroomArcade.createArcade(
  Object.keys(rooms).map((id) => ({ id, total: 1, init() {}, controls: placeDefs }))
)
function hint() {
  stop()
  hideTip()
  if (onAssignment()) return assignmentHint()
  if (searching()) return seekHint()
  if (state.closed || state.unread) return notebook()
  if (room === 'desk') return evidence()
  if (has(room) || (room === 'hq' && state.travel)) return travel()
  const [id, s] = {
    hq: ['file', 'That yellow folder has Catherine’s paw print on it.'],
    station: ['porter', 'Ask the porter in blue when the train leaves.'],
    hotel: ['owl', 'The concierge can help you find the right key.'],
    cafe: ['waiter', 'The waiter remembers the customers’ orders.'],
  }[room]
  const { bounds: b } = world.frame().get(id)
  arrow.style.left = b.x + b.width * 0.5 + '%'
  arrow.style.top = b.y + 3 + '%'
  arrow.hidden = false
  say('Serena', s)
}
function back() {
  if (dialog.open) closePop()
  else if (onAssignment()) caseFiles()
  else if (room === 'hq') settings()
  else go(room === 'station' ? 'hq' : 'station')
}
$('#prev').onclick = back
$('#hint').onclick = hint
$('#notes').onclick = () => notebook()
$('#opts').onclick = settings
$('#map').onclick = () => travel()
document.addEventListener('keydown', (e) => {
  if (!opening.hidden || dialog.open || e.metaKey || e.altKey || e.ctrlKey || e.repeat) return
  const key = e.key.toLowerCase()
  if (
    ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key) &&
    fieldRooms.includes(room)
  ) {
    e.preventDefault()
    move(
      Math.min(53, Math.max(12, x + ({ arrowleft: -10, arrowright: 10 }[key] || 0))),
      Math.max(81, Math.min(97, y + ({ arrowup: -7, arrowdown: 7 }[key] || 0)))
    )
    return
  }
  const cmd = {
    escape: back,
    h: hint,
    l: () => $('#look').click(),
    n: () => notebook(),
    m: () => travel(),
    '?': settings,
  }[key]
  if (cmd) {
    if (learning() && (key === 'n' || key === 'm')) {
      e.preventDefault()
      hint()
      return
    }
    e.preventDefault()
    cmd()
  }
})
