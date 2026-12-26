zones.venice = [
  [
    'otter',
    'Talk to the postmaster',
    79,
    15,
    17,
    25,
    actionAt(0, () =>
      interview(
        'Postmaster Pip',
        'A parcel of confetti! Oh. I see. It used to be a postcard. Can you put the picture back together?',
        'Check the letter'
      )
    ),
  ],
  [
    'letter',
    'Open the letter',
    67,
    40,
    13,
    12,
    actionAt(1, postcard, 'That seal looks familiar. Ask the postmaster.'),
  ],
  [
    'gondola',
    'Sail the gondola',
    18,
    48,
    26,
    17,
    actionAt(2, canals, 'I need an address before I board.'),
  ],
  [
    'postbox',
    'Inspect the red mailbox',
    1,
    28,
    16,
    45,
    actionAt(
      3,
      () => {
        panel(
          'Venice   /   Last collection',
          'Just in time!',
          '<div class="mail-drop"><i></i></div><p>Something inside the mailbox is purring. A little brass flap opens.</p><p><b>Catherine</b> “I certainly hope we paid enough postage.”</p>',
          [['Post the letter', advance], ['Close']]
        )
      },
      'There’s a paw print on this mailbox.'
    ),
  ],
  [
    'pigeon',
    'Interview the mail pigeon',
    19,
    22,
    8,
    13,
    () =>
      chatter(
        'Catherine',
        'airmail',
        ['Air mail is on his break.', 'Apparently he takes payment in bread.'],
        'coo'
      ),
  ],
  [
    'lantern',
    'Check the lantern',
    54,
    2,
    8,
    21,
    () =>
      chatter(
        'Pip',
        'lamp',
        ['One blink means the mail has arrived.', 'Two blinks means I need a new bulb.'],
        'bell'
      ),
  ],
  [
    'bridge',
    'Inspect the bridge',
    29,
    27,
    35,
    14,
    () =>
      chatter(
        'Catherine',
        'arch',
        ['A bridge. An excellent way to avoid a boat.', 'Nobody asked me, of course.'],
        'boat'
      ),
  ],
  [
    'moon',
    'Look at the moon',
    30,
    1,
    9,
    14,
    () => say('Serena', 'Somebody took a bite out of the moon!'),
  ],
  [
    'parcel',
    'Shake the parcel',
    73,
    17,
    6,
    10,
    () => chatter('Catherine', 'parcel', ['It rattles.', 'It rattled back.'], 'page'),
  ],
]
function postcard() {
  const v = files.venice
  panel(
    'Venice   /   A torn postcard',
    'Turn the pieces',
    '<p>Tap a piece to turn it. Make one picture with the sky at the top.</p><div class="postcard"></div>' +
      reply,
    [['Check picture', check], ['Hint', help], ['Close']],
    true
  )
  const tiles = []
  const names = [
    'Top left',
    'Top middle',
    'Top right',
    'Bottom left',
    'Bottom middle',
    'Bottom right',
  ]
  function draw() {
    tiles.forEach((b, i) => {
      b.firstChild.style.transform = 'rotate(' + v.turns[i] * 90 + 'deg)'
      b.setAttribute(
        'aria-label',
        names[i] + ', ' + (v.turns[i] % 4 === 0 ? 'upright' : (v.turns[i] % 4) * 90 + ' degrees')
      )
      b.classList.remove('guide-turn')
    })
    const n = v.turns.filter((t) => t % 4 === 0).length
    echo(n === 6 ? 'All lined up! Tap Check picture.' : n + ' of 6 pieces upright')
  }
  function check() {
    if (v.turns.some((t) => t % 4)) {
      echo('Almost! Turn the piece with the gold frame.', true)
      markTurn()
      return
    }
    advance()
    panel(
      'Venice   /   Address found',
      'The red mailbox!',
      '<p><b>Pip</b> “The one beside the bridge! Take my gondola and collect two stamps on your way.”</p><p><b>Catherine</b> “I had hoped for a dry assignment.”</p>',
      [['Find the gondola', assignmentHint]]
    )
  }
  function markTurn() {
    const i = v.turns.findIndex((t) => t % 4)
    if (i >= 0) tiles[i].classList.add('guide-turn')
    return i
  }
  function help() {
    const i = markTurn()
    if (i < 0) return check()
    const left = 4 - (v.turns[i] % 4)
    echo('Turn the marked piece ' + left + (left === 1 ? ' time.' : ' times.'))
  }
  v.turns.forEach((t, i) => {
    const b = button(
      '<span></span>',
      () => {
        v.turns[i]++
        save()
        sound('page')
        draw()
      },
      'tile'
    )
    b.firstChild.style.backgroundImage = 'url(' + art.venice + ')'
    b.firstChild.style.backgroundPosition = (i % 3) * 50 + '% ' + Math.floor(i / 3) * 100 + '%'
    tiles.push(b)
    $('.postcard').append(b)
  })
  draw()
  help()
}
// A trip can double back. Reach the mailbox only after visiting both stamp stops.
const canalMaps = [
  { start: 18, end: 5, land: [1, 3, 8, 10, 16, 20], stamps: [0, 23] },
  { start: 23, end: 0, land: [2, 4, 7, 9, 16, 19], stamps: [5, 18] },
]
const neighbors = (i) =>
  [i - 6, i + 6, i - 1, i + 1].filter(
    (j) => j >= 0 && j < 24 && (Math.abs(i - j) === 6 || Math.floor(i / 6) === Math.floor(j / 6))
  )
function nextDock(map, here, stamps) {
  const queue = [[here]],
    seen = new Set([here])
  while (queue.length) {
    const route = queue.shift(),
      last = route[route.length - 1]
    if (stamps.length ? stamps.includes(last) : last === map.end) return route[1]
    for (const j of neighbors(last)) {
      if (seen.has(j) || map.land.includes(j) || (j === map.end && stamps.length)) continue
      seen.add(j)
      queue.push(route.concat(j))
    }
  }
}
const boatIcon =
  '<svg viewBox="0 0 70 60" aria-hidden="true"><path d="M7 35Q31 46 61 32L62 21L65 23L66 36Q55 58 21 53Q7 49 4 28Z" fill="#302335" stroke="#ffe69b" stroke-width="3"/><path d="M29 37V20L23 10L26 3L36 12L47 3L49 16L45 23V37" fill="#c6b9ad" stroke="#291629" stroke-width="3"/><path d="M25 37V26H48V37" fill="#ffaf3f" stroke="#291629" stroke-width="2"/><path d="M48 31L63 56" stroke="#743e2c" stroke-width="5"/></svg>'
function canals() {
  const v = files.venice,
    map = canalMaps[v.round % 2],
    route = v.path
  let here, needed
  panel(
    'Venice   /   The mail boat',
    'Through the canals',
    '<p>Tap a square beside the boat. Get both stamps, then reach the red mailbox.</p><div class="canals"></div>' +
      reply,
    [
      ['Hint', help],
      [
        'Undo',
        () => {
          route.pop()
          save()
          draw()
        },
      ],
      [
        'Start over',
        () => {
          route.length = 0
          save()
          draw()
        },
      ],
      ['Close'],
    ],
    true
  )
  const tiles = Array.from({ length: 24 }, (_, i) => {
    const b = button('', () => sail(i))
    $('.canals').append(b)
    return b
  })
  function sail(i) {
    if (!neighbors(here).includes(i)) return help()
    if (map.land.includes(i)) return echo('That’s a house! Tap a wave next to the boat.', true)
    if (i === map.end && needed.length) return echo('Collect both stamps before docking.', true)
    if (i === map.end) {
      advance()
      panel(
        'Venice   /   Both stamps aboard',
        'Ready to post!',
        '<p>The gondola bumps gently against the dock. Two stamps, one letter, and only one wet paw.</p>',
        [['Find the mailbox', assignmentHint]]
      )
      return
    }
    const got = needed.includes(i)
    route.push(i)
    save()
    draw()
    sound(got ? 'found' : 'page')
    tiles[i].focus({ preventScroll: true })
    if (got)
      echo(
        needed.length
          ? 'One stamp aboard. Find the other one!'
          : 'Two stamps! Sail to the red mailbox.'
      )
  }
  function help() {
    const target = nextDock(map, here, needed)
    tiles[target].classList.add('guide-turn')
    echo(
      'Tap the gold square to move ' +
        { 1: 'right', '-1': 'left', 6: 'down', '-6': 'up' }[target - here] +
        '.'
    )
  }
  function draw() {
    here = route.at(-1) ?? map.start
    needed = map.stamps.filter((i) => !route.includes(i))
    const adjacent = neighbors(here)
    tiles.forEach((b, i) => {
      const kind =
        i === here
          ? 'boat'
          : map.land.includes(i)
          ? 'house'
          : needed.includes(i)
          ? 'stamp'
          : map.end === i
          ? 'mailbox'
          : 'water'
      b.className = 'canal ' + kind
      if (adjacent.includes(i) && kind !== 'house') b.classList.add('nearby')
      b.innerHTML = {
        house: '<i></i>',
        stamp: '<i>★</i>',
        mailbox: '<i></i>',
        boat: boatIcon,
        water: '≈',
      }[kind]
      b.setAttribute(
        'aria-label',
        kind + ' row ' + (1 + Math.floor(i / 6)) + ' column ' + (1 + (i % 6))
      )
    })
    echo(2 - needed.length + ' of 2 stamps. Tap a neighboring square.')
  }
  draw()
  if (!route.length) help()
}
