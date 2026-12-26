let glassOn = false
const parts = [
  ['phone', 'HUN', 'Something red that rings.', 'Look under the telephone.'],
  ['globe', 'GA', 'Something round that shows the whole world.', 'Check the blue globe.'],
  ['tea', 'RY', 'Something Catherine sips.', 'Check her teacup.'],
]
function searching() {
  return !!state.search && room === 'hq' && !state.travel && state.pieces.length < 3
}
function missing() {
  return rotate(parts, state.round).find(([id]) => !state.pieces.includes(id))
}
function huntText() {
  if (learning())
    return glassOn
      ? 'Tap the phone to collect the first piece.'
      : 'Turn on the lens to find your train ticket.'
  return 'Next piece: ' + missing()[2]
}
function scraps() {
  const f = $('#fragments')
  f.hidden = room !== 'hq' || !state.search || state.travel
  f.innerHTML = parts
    .map(
      ([id, word]) =>
        '<span class="' +
        (state.pieces.includes(id) ? 'got' : '') +
        '">' +
        (state.pieces.includes(id) ? word : '?') +
        '</span>'
    )
    .join('')
}
function beginSearch() {
  if (state.pieces.length === 3) return tickets()
  panel(
    'Headquarters   /   The ticket',
    'Find your train ticket',
    '<p><b>Serena</b> “I put your ticket to Budapest somewhere safe. Three places, actually.”</p><p>Read the clue at the bottom. Tap objects to find all three pieces. Tap Hint if you get stuck.</p>',
    [
      [
        'Start looking',
        () => {
          state.search = true
          go('hq')
          sound('page')
        },
      ],
      ['Close'],
    ]
  )
}
function seekHint() {
  if (dialog.open) closePop()
  if (learning() && !glassOn) {
    say('Serena', 'Tap the magnifying glass beside the map.')
    refreshSpots()
    return
  }
  if (!glassOn) useGlass(true)
  const [id, , , line] = learning() ? parts[0] : missing()
  const r = world.frame().get(id).bounds
  arrow.style.left = r.x + r.width / 2 + '%'
  arrow.style.top = r.y + r.height * 0.28 + '%'
  arrow.hidden = false
  say('Serena', line)
}
function collectPiece(id) {
  const item = parts.find(([name]) => name === id)
  if (!item || state.pieces.includes(id)) return false
  const first = learning()
  state.pieces.push(id)
  save()
  scraps()
  sound({ phone: 'phone', globe: 'page', tea: 'sip' }[id])
  if (practiceSave) {
    sound('found')
    finishPractice()
    return true
  }
  if (state.pieces.length === 3) {
    useGlass(false)
    say('Serena', 'HUN, GA, RY. Hungary! Time to find our train.')
    sound('found')
    panel(
      'Ticket restored',
      'A trip to Hungary',
      '<div class="ticket">HUN &nbsp; GA &nbsp; RY</div><p><b>Serena</b> “I thought that said hungry.”</p><p><b>Catherine</b> “You always do.”</p>',
      [
        ['Find a train', tickets],
        ['Stay here', () => say('Serena', 'Tap the globe to book our train.')],
      ]
    )
  } else {
    sound('found')
    refreshSpots()
    toast((first ? 'First piece!  ' : 'Found!  ') + '“' + item[1] + '”')
    say('', huntText())
  }
  return true
}
function useGlass(active) {
  glassOn = active
  clearReading()
  refreshSpots()
  $('#look').setAttribute('aria-pressed', String(active))
  field.classList.toggle('inspect', active)
  $('#optics').style.backgroundImage = active ? 'url(' + art[room] + ')' : 'none'
}
function zoomHere(e) {
  if (!glassOn || dialog.open || dragging) return clearReading()
  const r = field.getBoundingClientRect()
  const a = (e.clientX - r.left) / r.width,
    b = (e.clientY - r.top) / r.height
  const under = document.elementFromPoint(e.clientX, e.clientY)
  if (a < 0 || a > 1 || b < 0 || b > 1 || under?.closest('#tags')) return clearReading()
  if (under?.closest('#coach')) return clearReading()
  const hit = under?.closest('#hot .dot:not(:disabled)')
  const left = Math.max(0.113, Math.min(0.887, a))
  const top = Math.max(
    0.17,
    Math.min(0.822, b - (e.pointerType === 'touch' ? (b < 0.36 ? -0.2 : 0.2) : 0))
  )
  const el = $('#glass')
  el.hidden = false
  el.style.left = left * 100 + '%'
  el.style.top = top * 100 + '%'
  el.style.setProperty('--label-x', Math.max(-14, Math.min(14, (0.5 - left) * 60)) + 'cqw')
  el.classList.toggle('below', top < 0.32)
  const zoomX = Math.max(0.09, Math.min(1.76 - 0.09, a * 1.76))
  const zoomY = Math.max(0.09, Math.min(1.76 / 1.5 - 0.09, (b * 1.76) / 1.5))
  $('#optics').style.backgroundPosition =
    (0.09 - zoomX) * 100 + 'cqw ' + (0.09 - zoomY) * 100 + 'cqw'
  readSpot(hit)
}
$('#look').onclick = () => {
  hideTip()
  useGlass(!glassOn)
  sound('bell')
  say(
    '',
    searching() ? huntText() : glassOn ? 'Gold stars for clues. Blue dots for fun.' : mission()
  )
}
field.addEventListener('pointermove', zoomHere)
field.addEventListener('pointerdown', zoomHere)
field.addEventListener('pointerleave', clearReading)
field.addEventListener('pointercancel', clearReading)
field.addEventListener('pointerup', clearReading)
let dragging = null,
  suppress = false
document.addEventListener('pointerdown', (e) => {
  if (e.button !== 0 || !e.isPrimary) return
  const item = e.target.closest('[data-person],#drinks button')
  if (item) dragging = { item, x: e.clientX, y: e.clientY, id: e.pointerId }
})
document.addEventListener('pointermove', (e) => {
  const d = dragging
  if (!d || e.pointerId !== d.id) return
  if (!d.ghost && Math.hypot(d.x - e.clientX, d.y - e.clientY) > 7) {
    d.ghost = document.createElement('div')
    d.ghost.className = 'moving'
    d.ghost.textContent = d.item.textContent.replace('✓ ', '')
    ;(dialog.open ? paper : $('main')).append(d.ghost)
  }
  if (!d.ghost) return
  e.preventDefault()
  const rect = d.ghost.parentElement.getBoundingClientRect()
  d.ghost.style.left = e.clientX - rect.left + 'px'
  d.ghost.style.top = e.clientY - rect.top + 'px'
})
function release(e) {
  const d = dragging
  if (!d || e.pointerId !== d.id) return
  dragging = null
  if (!d.ghost) return
  d.ghost.remove()
  if (e.type === 'pointercancel' || !d.item.isConnected) return
  const dest = document.elementFromPoint(e.clientX, e.clientY)
  const tag = d.item.hasAttribute('data-person')
  const match = dest?.closest(tag ? '.bag' : '#guests button')
  suppress = true
  setTimeout(() => (suppress = false), 0)
  if (!match) return
  if (tag) {
    selection = Number(d.item.dataset.person)
    bagTap(+match.dataset.key.slice(-1))
  } else {
    const j = [...$$('#guests button')].indexOf(match)
    d.item.click()
    $$('#guests button')[j].click()
  }
}
document.addEventListener('pointerup', release)
document.addEventListener('pointercancel', release)
document.addEventListener(
  'click',
  (e) => {
    if (suppress && e.isTrusted) {
      e.preventDefault()
      e.stopImmediatePropagation()
    }
  },
  true
)
