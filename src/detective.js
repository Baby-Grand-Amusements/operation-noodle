// Mark the same buttons that receive clicks. Coordinates only place the pins
// within their objects, so a star and the artwork under it are one target.
const pinPosition = {
  vienna: { fox: [14, 38], piano: [67, 71], light: [85, 62], soloist: [20, 31] },
  venice: { otter: [77, 52], letter: [27, 28], gondola: [66, 58], postbox: [52, 36] },
  hq: {
    phone: [80, 20],
    globe: [79, 31],
    tea: [20, 53],
    file: [80, 25],
    intern: [75, 80],
    boss: [16, 39],
    city: [53, 74],
  },
  station: { porter: [13, 28], clock: [83, 79], cart: [70, 33] },
  cafe: { waiter: [11, 40], table: [68, 28] },
  hotel: { owl: [9, 34], keyrack: [17, 58], notebook: [20, 50] },
  desk: { bag0: [50, 39], bag1: [50, 39], bag2: [50, 39] },
}
const leads = {
  station: ['porter', 'clock'],
  cafe: ['waiter', 'table'],
  hotel: ['owl', 'keyrack', 'notebook'],
}
function learning() {
  return searching() && !state.pieces.length
}
function finishPractice() {
  state = practiceSave
  practiceSave = null
  go(state.room)
  if (state.closed && !state.stamped) ending()
  else toast('Back to your case')
}
function spotKind(id) {
  if (onAssignment()) return assignmentSpot(id)
  if (room === 'hq') {
    if (searching() && parts.some(([key]) => id === key)) {
      if (state.pieces.includes(id)) return 'found'
      return 'clue'
    }
    if (!state.travel && !searching() && (state.pieces.length === 3 ? 'globe' : 'file') === id)
      return 'clue'
  }
  if (leads[room]?.includes(id)) return has(room) ? 'found' : 'clue'
  if (room === 'station' && id === 'cart' && all() && !state.closed) return 'clue'
  if (room === 'desk' && id.startsWith('bag')) return 'detail'
  return 'extra'
}
function spotText(b) {
  const name = b.getAttribute('aria-label')
  switch (b.dataset.kind) {
    case 'clue':
      if (searching()) return 'Ticket piece!'
      return (leads[room]?.includes(b.dataset.key) ? 'Clue!  ' : '') + name
    case 'found':
      return 'Already found'
    default:
      return name
  }
}
function refreshSpots() {
  const training = learning()
  const needTool = training && !glassOn
  const coach = $('#coach')
  coach.hidden = !searching()
  if (!coach.hidden) {
    const [title, copy] = needTool
      ? ['Find 3 ticket pieces', 'Tap the magnifying glass below.']
      : training
      ? ['A gold star means a clue!', 'Tap the star on the red phone.']
      : [
          state.pieces.length + ' of 3 pieces found',
          glassOn
            ? 'Gold stars for clues. Blue dots for fun.'
            : 'Tap the lens to see the stars again.',
        ]
    coach.innerHTML = '<strong>' + title + '</strong>' + copy
  }
  field.classList.toggle('training', training)
  $('#look').classList.toggle('teach', needTool)
  for (const id of ['#notes', '#map']) $(id).disabled = training
  for (const b of $$('#hot .dot')) {
    const id = b.dataset.key
    const kind = spotKind(id)
    b.dataset.kind = kind
    b.disabled = training && (!glassOn || id !== 'phone')
    const [x, y] = pinPosition[room]?.[id] || [63, 40]
    b.style.setProperty('--pin-x', x + '%')
    b.style.setProperty('--pin-y', y + '%')
    // Keep pin placement inside the playable area, including on touch.
    const primary = !leads[room] || id === leads[room][0] || id === 'cart'
    const mark = !b.disabled && (glassOn || (kind === 'clue' && !searching() && primary))
    b.classList.toggle('pin', mark && kind !== 'detail')
    b.classList.toggle('lesson', training && !b.disabled)
    b.setAttribute(
      'aria-description',
      kind === 'clue' ? 'Clue' : kind === 'found' ? 'Clue found' : ''
    )
  }
  if (training) {
    const focus = needTool ? $('#look') : $('[data-key=phone]')
    focus.focus({ preventScroll: true })
  }
}
let currentSpot = null
function showSpot(b) {
  if (b === currentSpot && b?.classList.contains('lit-spot')) return
  currentSpot?.classList.remove('lit-spot')
  currentSpot = b
  if (!b) return
  b.classList.add('lit-spot')
  if (glassOn && b.dataset.kind === 'clue') tone(1100, 1480, 0.105, 0.047)
}
function clearReading() {
  showSpot(null)
  $('#glass').hidden = true
  $('#reading').hidden = $('#shred').hidden = true
}
function readSpot(b) {
  showSpot(b)
  const el = $('#glass'),
    text = $('#reading'),
    scrap = $('#shred')
  const kind = b?.dataset.kind
  el.dataset.kind = kind || ''
  text.hidden = !b
  if (b) text.textContent = spotText(b)
  scrap.hidden = !(kind === 'clue' && searching())
  if (!scrap.hidden) scrap.textContent = parts.find(([id]) => id === b.dataset.key)[1]
}
