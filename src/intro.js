// The title and phone call share the headquarters backdrop. Leave the saved
// scene alone until the player chooses to enter the case.
const opening = $('#opening')
const budapestStarted = () =>
  !!(state.started || state.search || state.travel || state.round || state.secrets.length)
const returning = !!files.active || budapestStarted()
field.inert = $('footer').inert = true
opening.style.backgroundImage = 'url(' + art.hq + ')'

function enterCase(practice = false) {
  if (files.active) return visit(files.active)
  if (dialog.open) closePop()
  state.started = true
  opening.hidden = true
  opening.replaceChildren()
  field.inert = $('footer').inert = false
  if (practice === true && (state.travel || state.pieces.length)) {
    practiceSave = state
    state = fresh()
    state.search = true
    go('hq')
    return
  }
  if (!state.travel && !state.pieces.length) state.search = true
  go(state.room)
  if (state.closed && !state.stamped) ending()
}
function begin() {
  if (dialog.open) closePop()
  if (returning) return enterCase()
  callScene(false)
}
function guide(fromTitle) {
  if (!fromTitle && onAssignment()) return assignmentGuide()
  if (fromTitle && files.active) {
    const j = jobs[files.active]
    return panel(
      'Agent Noodle   /   Field guide',
      j.title,
      '<p>' +
        j.intro +
        '</p><div class="sheet">Follow the gold star. Tap the floor to walk and tap people to talk. Use the lens to see more places to explore.</div><p>Tap Hint for help, the book for clues or the map to change cases.</p>',
      [['Continue', begin], ['Back to title']]
    )
  }
  const tips = [
    [
      'look',
      'Search the room',
      'Turn on the lens. Gold stars lead to clues. Blue dots are just for fun.',
    ],
    [
      'map',
      'Meet three witnesses',
      'Tap the floor to walk. Tap people to talk. Use the map to visit each stop.',
    ],
    [
      'notes',
      'Match the bags',
      'Your book saves every clue. At Lost &amp; Found, tap a name, then its bag.',
    ],
  ]
  const steps = tips
    .map(
      ([icon, heading, text]) =>
        '<div class="guide-step">' +
        $('#' + icon + ' svg').outerHTML +
        '<div><b>' +
        heading +
        '</b>' +
        text +
        '</div></div>'
    )
    .join('')
  panel(
    'Agent Noodle   /   Field guide',
    'How to play',
    steps + '<p class="try-hint"><b>Stuck?</b> Tap Hint. You can always try again.</p>',
    fromTitle
      ? [[returning ? 'Continue' : 'Start game', begin], ['Back to title']]
      : [['Back to game'], ['Field manual', settings]],
    true
  )
}
function titleScreen() {
  opening.className = 'cover'
  opening.innerHTML =
    '<div class="studio">Lady International</div>' +
    '<div class="logo"><h1 id="opening-title">Operation <span>Noodle</span></h1>' +
    '<div class="ribbon">' +
    (files.active ? jobs[files.active].title : 'The Budapest Briefcase') +
    '</div></div><div class="launch"></div>'
  const play = button(returning ? 'Continue' : 'Start game', begin, 'primary')
  $('.launch').append(
    play,
    button('Case files', caseFiles),
    button('How to play', () => guide(true))
  )
  if (returning && !files.active)
    $('.launch').append(button('Replay intro', () => callScene(false)))
  play.focus({ preventScroll: true })
}
function callScene(answered) {
  opening.className = 'call'
  const name = answered ? 'Budapest Station' : 'Lady International HQ'
  const line = answered
    ? '“Agent Noodle! Someone switched three luggage tags. Can you find the clues and match each bag to its owner?”'
    : 'You’re Catherine. Your secret code name is Agent Noodle. Serena, on the right, has only told six people.'
  const instruction = answered
    ? budapestStarted()
      ? 'Tap the yellow file to practice with the lens.'
      : 'Tap the yellow file to take the case.'
    : 'Tap the red phone to answer.'
  opening.innerHTML =
    '<div class="call-strip"><h1 id="opening-title">' +
    name +
    '</h1><p id="call-line">' +
    line +
    '</p><strong>' +
    instruction +
    '</strong></div>'
  const action = button(
    $('#arrow').innerHTML,
    () => {
      if (answered) {
        enterCase(budapestStarted())
      } else callScene(true)
    },
    'call-target ' + (answered ? 'folder' : 'ringing')
  )
  action.setAttribute('aria-label', instruction.slice(0, -1))
  action.setAttribute('aria-describedby', 'opening-title call-line')
  opening.append(
    action,
    button('Skip story', () => enterCase(), 'skip')
  )
  action.focus({ preventScroll: true })
  sound(answered ? 'page' : 'phone')
}
opening.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && opening.classList.contains('call')) {
    e.preventDefault()
    e.stopPropagation()
    enterCase()
  }
})
titleScreen()
