// Budapest keeps its original save slot. Each later file has a separate
// checkpoint, so changing destinations never abandons another puzzle.
const jobs = {
  budapest: {
    city: 'Budapest',
    title: 'The Budapest Briefcase',
    image: 'station',
    activity: 'Investigate three bags',
  },
  vienna: {
    city: 'Vienna',
    title: 'The Missing Maestro',
    image: 'vienna',
    activity: 'Run the opera stage',
    country: 'Austria',
    intro:
      'The conductor has vanished. The curtain goes up in five minutes. The audience has already started clapping.',
    tasks: [
      'Tap the gold star to talk to the fox.',
      'Tap the piano to copy the stage cues.',
      'Tap the spotlight to light up the stage.',
      'Tap the pigeon in the bow tie.',
    ],
    clues: [
      'The stage manager heard the conductor at the piano.',
      'The last cue says to look for a black bow tie.',
      'The spotlight caught a pigeon wearing one.',
    ],
    targets: ['fox', 'piano', 'light', 'soloist'],
    ending:
      '“He conducts with his wings?” asks Serena.<br><br>“Mostly with his eyebrows,” says Catherine. “Watch the left one.”',
  },
  venice: {
    city: 'Venice',
    title: 'The Midnight Post',
    image: 'venice',
    activity: 'Navigate the canals',
    country: 'Italy',
    intro:
      'A letter arrived with no address. Six torn pieces of a postcard are tucked inside. The last mail boat leaves tonight.',
    tasks: [
      'Tap the gold star to talk to the otter.',
      'Tap the letter to mend the postcard.',
      'Tap the gondola to plan your route.',
      'Tap the red mailbox to send the letter.',
    ],
    clues: [
      'The picture on the postcard shows where to go.',
      'The red mailbox by the bridge is our destination.',
      'Two stamps collected. The letter is ready.',
    ],
    targets: ['otter', 'letter', 'gondola', 'postbox'],
    ending:
      'A reply drops straight back out.<br><br><b>Dear Catherine,</b> if this gets to you, please mail me two more stamps. Love, Serena.<br><br>“We need to discuss expenses.”',
  },
}
const onAssignment = () => room === 'vienna' || room === 'venice'
function newFile(round = 0) {
  return { stage: 0, round, cue: 0, turns: rotate([0, 3, 2, 1, 0, 3], round), path: [], lights: 0 }
}
function caseFiles() {
  const count = Object.keys(files.stamps).length
  panel(
    'Lady International   /   Passport',
    count === 3 ? 'All three cases solved!' : 'Choose a case',
    '<div class="file-list"></div><p class="fine">' +
      count +
      ' of 3 stamps · Each case saves its own progress.</p>',
    [[opening.hidden ? 'Back to game' : 'Back to title']],
    true
  )
  Object.entries(jobs).forEach(([id, j], i) => {
    const started = i === 0 ? budapestStarted() : !!files[id]
    const complete = i === 0 ? state.stamped : files[id]?.stage === 4
    const status = complete ? 'Case closed' : started ? 'Continue' : 'Start case'
    const b = button(
      '<span class="postmark">' +
        (files.stamps[id] ? '✓' : '00' + (i + 1)) +
        '</span><span><strong>' +
        j.city +
        '</strong>' +
        j.title +
        '<small>' +
        j.activity +
        '</small></span><em>' +
        status +
        '</em>',
      () => visit(id),
      'case-row'
    )
    b.setAttribute('aria-label', j.city + ' — ' + status)
    b.dataset.city = id
    b.style.setProperty('--view', 'url(' + art[j.image] + ')')
    $('.file-list').append(b)
  })
}
function visit(id) {
  closePop()
  if (id === 'budapest') {
    files.active = null
    if (!budapestStarted()) {
      field.inert = $('footer').inert = true
      opening.hidden = false
      callScene(false)
    } else enterCase()
    return
  }
  opening.hidden = true
  opening.replaceChildren()
  field.inert = $('footer').inert = false
  files[id] ??= newFile()
  go(id)
  if (files[id].stage === 4) return fileAward()
  if (!files[id].stage) assignmentGuide()
}
function assignmentGuide() {
  const j = jobs[room]
  panel(
    'Lady International   /   ' + j.city,
    j.title,
    '<p>' +
      j.intro +
      '</p><div class="sheet">' +
      assignmentTask() +
      '</div><p class="fine">Tap the floor to walk. Follow the gold star. Use Hint for help and the map to change cases.</p>',
    [
      [
        'Let’s go',
        () => {
          closePop()
          assignmentHint()
        },
      ],
      ['Case files', caseFiles],
    ]
  )
}
function assignmentTask() {
  return jobs[room].tasks[files[room].stage] || 'Case closed! Open the map for more cases.'
}
function assignmentSpot(id) {
  const n = jobs[room].targets.indexOf(id)
  if (n < 0) return 'extra'
  return n === files[room].stage ? 'clue' : n < files[room].stage ? 'found' : 'extra'
}
function assignmentHud() {
  const n = files[room].stage
  $('#track').hidden = false
  $('#track').innerHTML =
    (n === 4 ? 'Case closed' : 'Clues') +
    [1, 2, 3]
      .map((i) => '<i class="' + (n >= i ? 'on' : '') + '">' + (n >= i ? '✓' : '') + '</i>')
      .join('')
  $('#notes').classList.toggle('done', n === 4)
  $('#notes').classList.remove('teach')
  $('#map').classList.toggle('lit', n === 4)
  $('#map').setAttribute('aria-label', 'Open case map')
  $('#prev').setAttribute('aria-label', 'Back to cases')
  $('#prev').title = 'Case files'
  $('#map').title = 'Case files (M)'
  field.classList.toggle('bravo', room === 'vienna' && n >= 3)
}
function assignmentHint() {
  if (dialog.open) closePop()
  const id = jobs[room].targets[files[room].stage]
  if (!id) return caseFiles()
  const b = world.frame().get(id).bounds
  arrow.style.left = b.x + b.width / 2 + '%'
  arrow.style.top = Math.max(12, b.y + 4) + '%'
  arrow.hidden = false
  say('Serena', assignmentTask())
}
function caseNotes() {
  const j = jobs[room],
    n = files[room].stage
  panel(
    'Field notebook   /   ' + j.city,
    j.title,
    (n
      ? '<div class="sheet">' +
        j.clues
          .slice(0, n)
          .map((c) => '<p>✓ ' + c + '</p>')
          .join('') +
        '</div>'
      : '<p>' + j.intro + '</p>') +
      '<p>' +
      assignmentTask() +
      '</p>',
    [
      n === 4 ? ['See stamp', fileAward] : ['Show me', assignmentHint],
      ['Case files', caseFiles],
      ['Close'],
    ]
  )
}
function resetAssignment() {
  panel(
    jobs[room].city,
    'Restart this case?',
    '<p>You’ll get a new puzzle. You keep your stamps and your other cases.</p>',
    [['Keep playing'], ['Restart', replayAssignment]]
  )
}
function replayAssignment() {
  files[room] = newFile(files[room].round + 1)
  visit(room)
}
function advance() {
  const slot = files[room]
  slot.stage++
  if (slot.stage === 4) files.stamps[room] = true
  save()
  closePop()
  useGlass(false)
  assignmentHud()
  sound('found')
  if (slot.stage === 4) {
    say('', assignmentTask())
    return fileAward()
  }
  assignmentHint()
}
function fileAward() {
  const j = jobs[room]
  panel(
    'Lady International   /   Passport',
    'Case closed!',
    '<div class="seal">' +
      j.city.toUpperCase() +
      ' &nbsp; ✓ &nbsp; ' +
      j.country.toUpperCase() +
      '</div><p>' +
      j.ending +
      '</p><b>' +
      Object.keys(files.stamps).length +
      ' of 3 stamps</b>',
    [['Case files', caseFiles], ['Play again', replayAssignment], ['Explore']]
  )
  sound('stamp')
}
// Let curious players inspect props early, without skipping the lesson.
function actionAt(step, run, aside) {
  return () => {
    const n = files[room].stage
    if (n === step) return run()
    if (n > step) return n === 4 ? fileAward() : caseNotes()
    say('Catherine', aside)
  }
}
function interview(name, line, cta) {
  panel(
    jobs[room].city + '   /   ' + name,
    'A new lead',
    '<p>“' + line + '”</p><div class="sheet">' + jobs[room].tasks[1] + '</div>',
    [[cta, advance], ['Close']]
  )
}
