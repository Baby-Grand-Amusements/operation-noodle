zones.vienna = [
  [
    'fox',
    'Talk to the stage manager',
    70,
    19,
    18,
    37,
    actionAt(0, () =>
      interview(
        'Fritzi',
        'Our conductor was at the piano. Copy the flashing keys to find his next cue. I can’t conduct and sell ice cream.',
        'Find the piano'
      )
    ),
  ],
  [
    'piano',
    'Piano cue lights',
    3,
    35,
    32,
    33,
    actionAt(1, cueBoard, 'A piano with buttons. Fritzi will know why.'),
  ],
  [
    'light',
    'Aim the spotlight',
    13,
    9,
    16,
    20,
    actionAt(2, spotlight, 'The spotlight needs a cue.'),
  ],
  [
    'soloist',
    'The pigeon in a bow tie',
    45,
    39,
    11,
    19,
    actionAt(
      3,
      () => {
        sound('coo')
        panel(
          'Vienna   /   Center stage',
          'Maestro Piccolo!',
          '<p>The pigeon raises one wing. The entire orchestra sits up straight.</p><p><b>Fritzi</b> “He’s been waiting for his spotlight this whole time!”</p>',
          [['Take a bow', advance], ['Close']]
        )
      },
      'A pigeon dressed better than most of the audience.'
    ),
  ],
  [
    'bell',
    'Ring the stage bell',
    88,
    43,
    9,
    16,
    () =>
      chatter(
        'Fritzi',
        'five',
        [
          'Five minutes to curtain!',
          'Four minutes and fifty-nine seconds!',
          'Please give me that bell.',
        ],
        'bell'
      ),
  ],
  [
    'curtain',
    'Rustle the curtains',
    32,
    2,
    36,
    35,
    () =>
      chatter(
        'Catherine',
        'curtain',
        ['Heavy velvet. Excellent for climbing.', 'That was a private thought.'],
        'page'
      ),
  ],
  [
    'box',
    'Peek into the royal box',
    0,
    22,
    11,
    20,
    () =>
      chatter(
        'Serena',
        'box',
        ['We have a full house.', 'One of them is two mice in a coat.'],
        'coo'
      ),
  ],
]
const cues = ['Circle', 'Triangle', 'Square', 'Star']
function cueBoard() {
  const v = files.vienna
  const pattern = (v.cue === 0 ? [0, 2, 1] : [3, 1, 0, 3]).map((i) => (i + v.round) % 4)
  panel(
    'Vienna   /   Piano • ' + (v.cue + 1) + ' of 2',
    'Copy the lights',
    '<p>Watch the keys flash. Then tap the shapes in the same order.</p><div class="cue-board"><div class="cue-line"></div><div class="cue-keys"></div></div>' +
      reply,
    [['Watch again', play], ['Hint', help], ['Close']],
    true
  )
  const buttons = [],
    slots = []
  let index = 0,
    version = 0,
    showing = false
  const live = () => dialog.open && buttons[0]?.isConnected
  function light(i) {
    const key = buttons[i]
    key.classList.remove('flash')
    void key.offsetWidth
    key.classList.add('flash')
    rustle(0.105, 0.19, 650 + 480 * i)
  }
  function play() {
    const serial = ++version
    showing = true
    index = 0
    slots.forEach((s) => {
      s.textContent = '?'
      s.className = ''
    })
    buttons.forEach((b) => {
      b.disabled = true
      b.classList.remove('flash')
    })
    echo('Watch…')
    let step = 0
    function tick() {
      if (serial !== version || !live()) return
      if (step === pattern.length) {
        showing = false
        buttons.forEach((b) => {
          b.disabled = false
          b.classList.remove('flash')
        })
        slots.forEach((s, i) => {
          if (i || v.cue) s.textContent = '?'
        })
        echo('Your turn! Tap the first shape.')
        return
      }
      buttons.forEach((b) => b.classList.remove('flash'))
      const id = pattern[step]
      slots[step].textContent = cues[id]
      light(id)
      step++
      setTimeout(tick, 850)
    }
    setTimeout(tick, 360)
  }
  function help() {
    if (showing) return echo('Watch the order above the keys.')
    slots[index].textContent = cues[pattern[index]]
    echo('Tap ' + cues[pattern[index]] + ' next.')
    light(pattern[index])
  }
  function tap(i) {
    if (showing) return
    if (i !== pattern[index]) {
      echo('Oops! Look at the next shape and try it again.', true)
      slots[index].textContent = cues[pattern[index]]
      return
    }
    light(i)
    slots[index].textContent = cues[i]
    slots[index].className = 'ok'
    index++
    if (index < pattern.length) return echo('Yes! What comes next?')
    if (!v.cue) {
      v.cue = 1
      save()
      sound('found')
      return cueBoard()
    }
    advance()
    panel(
      'Vienna   /   The last cue',
      'A note under the keys',
      '<div class="sheet">Lights up! Find the musician in a black bow tie.</div><p><b>Catherine</b> “I do hope he’s wearing something else.”</p>',
      [['Find the spotlight', assignmentHint]]
    )
  }
  pattern.forEach(() => {
    const s = document.createElement('span')
    slots.push(s)
    $('.cue-line').append(s)
  })
  cues.forEach((name, i) => {
    const b = button('<i></i>' + name, () => tap(i), 'key-' + i)
    buttons.push(b)
    $('.cue-keys').append(b)
  })
  play()
}
function spotlight() {
  const v = files.vienna
  const objects = [
    [21, 59, 'the piano', 'Light up the instrument with keys.'],
    [92, 54, 'the bell', 'Light up the brass bell.'],
    [51, 48, 'the pigeon', 'Find the musician in a black bow tie.'],
  ]
  const targets = v.round % 2 ? [1, 0, 2] : [0, 1, 2]
  const current = targets[v.lights]
  let a = 50,
    b = 21
  panel(
    'Vienna   /   Lighting desk • ' + (v.lights + 1) + ' of 3',
    'Aim the spotlight',
    '<p>' +
      objects[current][3] +
      ' Tap the picture to aim.</p><button class="aim" aria-label="Aim the light with the arrow keys"><i></i></button>' +
      reply,
    [['Shine!', check], ['Hint', help], ['Close']],
    true
  )
  const stage = $('.aim')
  stage.style.backgroundImage = 'url(' + art.vienna + ')'
  function draw() {
    stage.style.setProperty('--x', a + '%')
    stage.style.setProperty('--y', b + '%')
  }
  function help() {
    const [x, y, n] = objects[current]
    a = x
    b = y
    draw()
    echo('There’s ' + n + '. Tap Shine!')
  }
  function check() {
    const [x, y] = objects[current]
    if (Math.hypot(x - a, (y - b) * 0.67) > 10) {
      const toward = Math.abs(x - a) > 10 ? (a < x ? 'right' : 'left') : b < y ? 'down' : 'up'
      return echo('Move the light a little ' + toward + '.', true)
    }
    v.lights++
    if (v.lights === 3) return advance()
    save()
    sound('found')
    spotlight()
  }
  stage.onclick = (e) => {
    if (!e.detail) return check()
    const r = stage.getBoundingClientRect()
    a = ((e.clientX - r.left) * 100) / r.width
    b = ((e.clientY - r.top) * 100) / r.height
    sound('tap')
    draw()
    echo('Tap Shine! to test the light.')
  }
  stage.onkeydown = (e) => {
    const delta = { ArrowUp: [0, -7], ArrowDown: [0, 7], ArrowRight: [6, 0], ArrowLeft: [-6, 0] }[
      e.key
    ]
    if (!delta) return
    e.preventDefault()
    a = Math.max(0, Math.min(100, a + delta[0]))
    b = Math.max(0, Math.min(100, b + delta[1]))
    draw()
  }
  draw()
  echo('Tap a spot, then tap Shine!')
}
