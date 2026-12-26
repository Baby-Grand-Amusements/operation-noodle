const chatter = (who, id, lines, k = 'tap') => {
  sound(k)
  say(who, cycle(id, lines))
}
function phone() {
  mark('secrets', 'phone')
  chatter(
    'Cynthia',
    'phone',
    [
      'What if people could rent luggage tags?',
      'You keep the string. We keep the tag.',
      'Catherine? The line is making a sighing noise.',
    ],
    'phone'
  )
}
function bird() {
  mark('birds', room)
  chatter(
    'Catherine',
    'bird' + room,
    {
      station: [
        'That pigeon has asked for a lawyer.',
        'He has a first-class ticket. I have a bench.',
      ],
      cafe: ['I see our witness has a table by the river.', 'He has ordered a single crumb.'],
      hotel: ['Room service. Fourteen croissants. Of course.', 'His room is nicer than mine.'],
    }[room],
    'coo'
  )
}
function bell() {
  let station = room === 'station'
  chatter(
    station ? 'Porter' : 'Concierge',
    room + 'bell',
    station
      ? ['Yes, madam?', 'Still here.', 'A virtuoso performance. Bravo.']
      : ['Front desk.', 'Front desk. Again.', 'A wake-up call for the entire hotel, then.'],
    'bell'
  )
}
function file() {
  if (state.stamped) return award()
  if (state.closed) return ending()
  if (state.travel) return travel()
  if (searching()) return seekHint()
  panel(
    'Lady International   /   File 001',
    'The Budapest Briefcase',
    '<p><b>Serena</b> found a file marked Agent Noodle. “Catherine, this photo looks just like you.”</p><p><b>Catherine</b> sighed. “A remarkable coincidence.”</p><div class="sheet">Play as Catherine. Someone switched three luggage tags in Budapest. Find the courier’s case before lunch!</div>',
    [[state.pieces.length === 3 ? 'Find a train' : 'Find the ticket', beginSearch], ['Look around']]
  )
}
function tickets() {
  if (state.travel) return travel()
  if (state.pieces.length < 3) return beginSearch()
  panel(
    'HQ   /   Train tickets',
    'Which train do we need?',
    '<p>The ticket says <b>HUNGARY</b>. Check the atlas and pick the train to its capital.</p><div class="sheet"><b>Austria</b> &nbsp; Vienna<br><b>Hungary</b> &nbsp; Budapest<br><b>Czechia</b> &nbsp; Prague</div><div class="tiles" id="cities"></div>' +
      reply,
    [['Back to file', file]],
    true
  )
  for (let city of rotate(['Vienna', 'Budapest', 'Prague'], state.round)) {
    $('#cities').append(
      button(
        city,
        () => {
          if (city === 'Budapest') {
            state.travel = true
            go('station')
            sound('train')
            toast('Budapest, Hungary')
          } else
            echo(
              city +
                ' is in ' +
                (city === 'Vienna' ? 'Austria' : 'Czechia') +
                '. Check the row for Hungary.',
              true
            )
        },
        'destination'
      )
    )
  }
}
function travel() {
  if (onAssignment()) return caseFiles()
  if (!state.travel) return searching() ? seekHint() : file()
  const options = ['station', 'cafe', 'hotel', 'desk', 'hq']
  panel(
    'Budapest   /   Travel',
    'Where to, Agent Noodle?',
    '<div class="stops" id="stops"></div><p class="fine">Visit each witness, then take all three clues to Lost &amp; Found.</p>',
    [['Stay here'], ['Notebook', notebook], ['Case files', caseFiles]],
    true
  )
  for (const s of options) {
    let note = has(s)
      ? '✓ Clue collected'
      : {
          station: 'Ask the porter',
          hotel: 'Find the guest',
          cafe: 'Check the orders',
          desk: state.closed
            ? '✓ Case closed'
            : all()
            ? 'Ready to tag'
            : state.clues.length + ' of 3 clues',
          hq: 'Office and case file',
        }[s]
    $('#stops').append(
      button(
        rooms[s] + '<small>' + note + '</small>',
        () => {
          if (s === 'desk') return counter()
          go(s)
        },
        (has(s) ? 'visited ' : '') + (s === room ? 'selected' : '')
      )
    )
  }
}
function notebook() {
  if (onAssignment()) return caseNotes()
  const newNote = state.unread
  if (newNote) {
    state.unread = false
    save()
    updateHud()
    say('', mission())
  }
  const more = newNote
    ? ['Go to ' + rooms[nextPlace()], () => go(nextPlace())]
    : state.stamped
    ? ['Play again', askRestart]
    : state.closed
    ? ['See ending', ending]
    : !state.travel
    ? ['Open file', file]
    : all()
    ? ['Tag the bags', counter]
    : ['Travel', travel]
  panel(
    'Field notebook   /   File 001',
    newNote ? 'Your first clue!' : state.closed ? 'Case closed' : 'The Budapest Briefcase',
    '<div class="sheet">' +
      names
        .map(
          (s, i) =>
            '<div class="evidence' +
            (newNote && has(s) ? ' new-note' : '') +
            '"><b>' +
            rooms[s] +
            '</b><br>' +
            (has(s)
              ? findings()[i]
              : [
                  'Ask the porter about the late train.',
                  'Ask the waiter who ordered coffee.',
                  'Check the key rack with the concierge.',
                ][i]) +
            '</div>'
        )
        .join('') +
      '</div>' +
      (newNote
        ? '<p>Tap the red book to see your clues again. Find two more to match all three bags.</p>'
        : '<p class="fine">Office secrets ' +
          state.secrets.length +
          '/3 &nbsp; &nbsp; Pigeon sightings ' +
          state.birds.length +
          '/3</p>' +
          (state.birds.length === 3 && state.secrets.length === 3
            ? '<strong>Honorary Pigeon Inspector!</strong>'
            : '')),
    [more, ['Close'], newNote ? ['Map', travel] : ['Help', settings]],
    true
  )
}
function counter() {
  if (!all()) {
    const missing = nextPlace()
    return panel(
      'Station   /   Luggage cart',
      'Whose bag is whose?',
      '<p>The labels got mixed up. We need three witnesses to put them back.</p><p><b>' +
        state.clues.length +
        ' of 3 clues</b> in your notebook.</p>',
      [['Visit ' + rooms[missing], () => go(missing)], ['Notebook', notebook], ['Close']]
    )
  }
  if (state.closed) return file()
  go('desk')
}
function earn(s) {
  if (state.closed) return notebook()
  if (!has(s)) {
    state.clues.push(s)
    state.unread = state.clues.length === 1
    save()
  }
  updateHud()
  refreshSpots()
  say('', mission())
  if (state.unread) {
    closePop()
    if (glassOn) useGlass(false)
    sound('found')
    $('#notes').focus({ preventScroll: true })
    return
  }
  const next = nextPlace()
  panel(
    'Evidence   /   ' + rooms[s],
    'Clue in the notebook',
    '<div class="sheet">' +
      findings()[names.indexOf(s)] +
      '</div><p>' +
      {
        station: '“I watched the whole thing,” says the porter. “Double bow.”',
        cafe: '“No saucer. Right on the leather!” The waiter shudders.',
        hotel: '“I tried to return it. They said it was a bookmark.”',
      }[s] +
      '</p><b>' +
      state.clues.length +
      ' of 3 clues</b>',
    [
      [all() ? 'Match the cases' : 'Go to ' + rooms[next], () => go(next)],
      ['Stay here'],
      ['Notes', notebook],
    ]
  )
  sound('found')
}
function clockPuzzle() {
  if (has('station')) return earn('station')
  const delta = [20, 15, 25][state.round % 3]
  panel(
    'The porter   /   Station clock',
    'When does the train leave?',
    '<p>“The train leaves <b>' +
      delta +
      ' minutes</b> after ten past ten. Set my watch and I’ll find the claim slip.”</p><div class="split"><div><svg viewBox="0 0 180 180" id="clock" aria-label="Adjustable watch"><circle cx="90" cy="90" r="86" fill="#eeb750" stroke="#362334" stroke-width="5"/><circle cx="90" cy="90" r="76" fill="#fffae4" stroke="#382624" stroke-width="3"/>' +
      Array.from(
        { length: 12 },
        (_, i) =>
          '<text x="' +
          (90 + 60 * Math.sin((i * Math.PI) / 6)) +
          '" y="' +
          (96 - 60 * Math.cos((i * Math.PI) / 6)) +
          '" text-anchor="middle" font-family="Story" font-weight="900" font-size="19">' +
          (i || 12) +
          '</text>'
      ).join('') +
      '<path id="hour" d="M90 90V56" stroke="#152b36" stroke-width="9" stroke-linecap="round"/><path id="minute" d="M90 90V39" stroke="#922a31" stroke-width="6" stroke-linecap="round"/><circle cx="90" cy="90" r="6" fill="#201724"/></svg></div><div><div class="watch"><output id="dial"></output><div class="row"><button id="less">−5 min</button><button id="more">+5 min</button></div></div><p class="fine" id="elapsed"></p></div></div>' +
      reply,
    [
      [
        'Check time',
        () => {
          if (state.minutes === delta) earn('station')
          else
            echo(
              state.minutes > delta
                ? 'A little late. Go back five minutes.'
                : 'Still early. Try adding five minutes.',
              true
            )
        },
      ],
      ['Hint', () => echo('Start at 10:10. Count ' + delta / 5 + ' jumps of five minutes.')],
      ['Reset', () => set(0)],
    ],
    true
  )
  function set(n) {
    state.minutes = Math.max(0, Math.min(45, n))
    save()
    sound('tap')
    const m = 10 + state.minutes
    $('#dial').textContent = '10:' + m
    $('#elapsed').textContent = 'From 10:10, you added ' + state.minutes + ' minutes.'
    $('#minute').setAttribute('transform', 'rotate(' + m * 6 + ' 90 90)')
    $('#hour').setAttribute('transform', 'rotate(' + (300 + m / 2) + ' 90 90)')
    $('#less').disabled = !state.minutes
    $('#more').disabled = m === 55
    echo('')
  }
  $('#less').onclick = () => set(state.minutes - 5)
  $('#more').onclick = () => set(state.minutes + 5)
  set(state.minutes)
}
function rotate(list, n) {
  let k = n % list.length
  return list.slice(k).concat(list.slice(0, k))
}
const orders = ['Tea', 'Coffee', 'Juice']
const drinks = [
  '<path d="M24 25Q22 7 33 15L49 34M62 21Q92 7 78 38L67 41" fill="none" stroke-width="7"/><path fill="#77cbbb" d="M26 21H66C86 37 71 55 45 55S9 37 26 21ZM23 19Q43 2 68 19Z"/><circle cx="45" cy="9" r="5" fill="#f5b344"/>',
  '<ellipse cx="44" cy="51" rx="37" ry="6" fill="#bbdae8"/><path d="M64 22Q88 14 80 32Q73 41 61 38" stroke-width="6" fill="none"/><path d="M15 18H69Q69 51 43 51Q15 51 15 18" fill="#fff4ce"/><ellipse cx="42" cy="18" rx="27" ry="7" fill="#764327"/>',
  '<path d="M27 11H67L62 55H33Z" fill="#ffd15e"/><path stroke="#b94234" stroke-width="4" d="M45 30L56 6H77" fill="none"/><circle cx="27" cy="15" r="12" fill="#fd9733"/><path stroke="#fff8ce" d="M38 22L40 46"/>',
].map(
  (x) =>
    '<svg aria-hidden="true" viewBox="0 0 90 60" stroke="#302026" stroke-linejoin="round" stroke-width="3">' +
    x +
    '</svg>'
)
function cafePuzzle() {
  if (has('cafe')) return earn('cafe')
  const recipe = rotate([0, 1, 2], state.round),
    cups = state.cups
  const a = orders[recipe[0]],
    b = orders[recipe[1]],
    c = orders[recipe[2]]
  const guests = rotate([person(0), person(1), person(2)], state.round)
  selectedCup = -1
  panel(
    'The waiter   /   Orders',
    'Who ordered coffee?',
    '<p>“' +
      a +
      ' came first. ' +
      c +
      ' came after ' +
      b.toLowerCase() +
      '. Put the drinks back in order.”</p><div class="tiles trays" id="drinks"></div><div class="tiles trays" id="guests"></div>' +
      reply,
    [
      ['Check orders', verify],
      ['Hint', helpOrder],
      [
        'Clear',
        () => {
          cups.fill(null)
          selectedCup = -1
          save()
          paint()
          echo('Pick a drink, then a guest.')
        },
      ],
    ],
    true
  )
  function paint() {
    const ds = $('#drinks'),
      gs = $('#guests')
    ds.replaceChildren()
    gs.replaceChildren()
    for (const i of [2, 0, 1]) {
      const el = button(
        drinks[i] + orders[i],
        () => {
          selectedCup = i
          paint()
          echo('Now pick the guest who ordered ' + orders[i].toLowerCase() + '.')
          $('#guests button').focus({ preventScroll: true })
        },
        selectedCup === i ? 'selected' : 'alt'
      )
      el.setAttribute('aria-pressed', i === selectedCup)
      ds.append(el)
    }
    guests.forEach((g, i) => {
      const card = button(
        i +
          1 +
          '. ' +
          g +
          '<small>' +
          (cups[i] === null ? 'Place here' : orders[cups[i]]) +
          '</small>',
        () => {
          if (selectedCup < 0) {
            if (cups[i] === null) {
              echo('Choose a drink from the top row first.')
              return
            }
            selectedCup = cups[i]
            cups[i] = null
          } else {
            const from = cups.indexOf(selectedCup)
            if (from >= 0) cups[from] = cups[i]
            cups[i] = selectedCup
            selectedCup = -1
          }
          save()
          paint()
          echo(
            cups.every((v) => v !== null)
              ? 'Ready? Check the orders.'
              : 'Tap a drink, then a guest.'
          )
          ;(selectedCup < 0 ? $('#drinks button') : $('#guests button')).focus({
            preventScroll: true,
          })
        },
        'slot'
      )
      gs.append(card)
    })
  }
  function verify() {
    if (cups.includes(null)) return echo('Every guest needs one drink.', true)
    if (cups[0] !== recipe[0]) return echo(a + ' came first. Who was first in line?', true)
    if (cups[1] !== recipe[1])
      return echo(b + ' came before ' + c.toLowerCase() + '. Swap those two.', true)
    earn('cafe')
  }
  function helpOrder() {
    const i = cups.findIndex((v, i) => recipe[i] !== v)
    echo(
      i < 0
        ? 'Check the orders!'
        : i === 0
        ? a + ' goes to the first guest.'
        : b + ' goes in the middle. ' + c + ' comes last.'
    )
  }
  paint()
  echo('Tap a drink, then a guest.')
}
const keyArt =
  '<svg class="key" aria-hidden="true" viewBox="0 0 44 34" stroke="#382525" stroke-width="3" fill="#ffd45f"><path d="M19 13H42V28H35V21H30V26H24V20H19A10 10 0 1 1 19 13Z"/><circle cx="10" cy="16" r="3.5" fill="#714127"/></svg>'
function hotelPuzzle() {
  if (has('hotel')) return earn('hotel')
  const i = state.round % 4,
    floor = [2, 3, 1, 2][i],
    door = [3, 2, 4, 1][i]
  const floorClue = [
    'one floor above 1',
    'one floor above 2',
    'one floor below 2',
    'one floor below 3',
  ][i]
  const doorClue = [
    'one door left of 4',
    'one door right of 1',
    'two doors right of 2',
    'two doors left of 3',
  ][i]
  panel(
    'The concierge   /   Grand Hotel',
    'Find the guest’s key',
    '<p>“The guest with the blue notebook stayed <b>' +
      floorClue +
      '</b>, <b>' +
      doorClue +
      '</b>.”</p><div class="rack"></div>' +
      reply,
    [
      ['Hint', () => echo('Use floor ' + floor + '. The last digit tells you the door number.')],
      ['Try another lead', travel],
    ],
    true
  )
  for (let f = 3; f >= 1; f--) {
    const row = document.createElement('div')
    row.className = 'floor'
    row.textContent = 'Floor ' + f
    for (let d = 1; d <= 4; d++) {
      const n = 100 * f + d
      const k = button(
        keyArt + n,
        (el) => {
          if (f === floor && d === door) return earn('hotel')
          if (!state.miss.includes(n)) state.miss.push(n)
          el.classList.add('miss')
          save()
          echo(
            f < floor
              ? 'Look one floor higher.'
              : f > floor
              ? 'Try a lower floor.'
              : d < door
              ? 'Right floor! Try farther right.'
              : 'Right floor! Try farther left.',
            true
          )
        },
        state.miss.includes(n) ? 'miss' : ''
      )
      k.setAttribute('aria-label', 'Room ' + n)
      row.append(k)
    }
    $('.rack').append(row)
  }
  echo('Each row has doors 1, 2, 3 and 4, from left to right.')
}

function evidence() {
  panel(
    'Field notebook   /   Luggage',
    'Three witnesses',
    findings()
      .map((c, i) => '<p class="sheet"><b>' + rooms[names[i]] + '</b><br>' + c + '</p>')
      .join(''),
    [
      ['Back to the cases'],
      [
        'Show me',
        () => {
          closePop()
          let i = state.labels.findIndex((v, j) => people[v] !== person(j))
          if (i < 0) return say('Serena', 'Check the tags!')
          selection = people.indexOf(person(i))
          drawTags()
          arrow.style.left = 17 + 33 * i + '%'
          arrow.style.top = '59%'
          arrow.hidden = false
          say('Serena', 'Try the ' + labels[i] + ' for the ' + person(i).toLowerCase() + '.')
        },
      ],
    ]
  )
}
function drawTags() {
  const t = $('#tags')
  t.hidden = room !== 'desk'
  t.replaceChildren()
  if (t.hidden) return
  people.forEach((p, i) => {
    const b = button(
      (state.labels.includes(i) ? '✓ ' : '') + p,
      () => {
        hideTip()
        selection = i === selection ? -1 : i
        drawTags()
        say('', mission())
        $('#tags button:nth-child(' + (i + 1) + ')').focus({ preventScroll: true })
      },
      i === selection ? 'chosen' : ''
    )
    b.setAttribute('aria-label', p)
    b.setAttribute('aria-pressed', i === selection)
    b.dataset.person = i
    t.append(b)
  })
  t.append(button('Check', checkTags, 'check'))
  state.labels.forEach((n, i) => {
    const bag = $('[data-key=bag' + i + ']')
    if (!bag) return
    bag.className = 'dot bag' + (selection !== -1 ? ' mark' : '')
    bag.innerHTML = n !== null ? '<span class="tag">' + people[n] + '</span>' : ''
    bag.setAttribute(
      'aria-label',
      'Case with ' + labels[i] + (n !== null ? ', tagged ' + people[n] : '')
    )
  })
}
function bagTap(i) {
  if (selection === -1) {
    if (state.labels[i] !== null) {
      selection = state.labels[i]
      say('Catherine', 'Pick another bag to move the ' + people[selection].toLowerCase() + ' tag.')
    } else say('Serena', 'A ' + labels[i] + '. Tap a name below, then tap this case.')
  } else {
    const old = state.labels.indexOf(selection)
    if (old >= 0) state.labels[old] = state.labels[i]
    state.labels[i] = selection
    selection = -1
    save()
    sound('stamp')
    say(
      '',
      state.labels.includes(null)
        ? 'Pick the next name and tap its case.'
        : 'All three tags are on. Tap Check!'
    )
  }
  drawTags()
}
function checkTags() {
  const wrong = state.labels.findIndex((n, i) => people[n] !== person(i))
  if (state.labels.includes(null)) {
    sound('miss')
    say('Catherine', 'We still have an unclaimed case.')
    return
  }
  if (wrong !== -1) {
    sound('miss')
    selection = -1
    drawTags()
    state.labels.forEach((n, i) => {
      if (people[n] === person(i)) $('[data-key=bag' + i + ']').classList.add('correct')
    })
    say('Serena', findings()[wrong] + ' Try switching tags.')
    return
  }
  panel(
    'Lady International   /   File 001',
    'All three match!',
    '<p>The ' +
      labels[target(1)] +
      ' belongs to the courier’s case. Shall we see what all the fuss was about?</p>',
    [
      [
        'Open the case',
        () => {
          state.closed = true
          save()
          go('hq')
          ending()
        },
      ],
    ]
  )
  sound('found')
}
function ending() {
  const meals = ['cheese', 'cucumber', 'tomato']
  panel(
    'Operation Noodle   /   File 001',
    'Top secret lunch',
    '<div class="split"><div class="picture" role="img" aria-label="Catherine lifts the lid on a sandwich."></div><div><p><b>Serena</b><br>“We crossed Europe for a ' +
      meals[state.round % 3] +
      ' sandwich?”</p><p><b>Catherine</b><br>“Half of it was for you.”</p></div></div><p class="fine">You followed the witnesses’ clues to put every tag back. One last job, Agent.</p>',
    [['Stamp the file', award]],
    true
  )
  $('.picture').style.backgroundImage = 'url(' + art.final + ')'
  sound('found')
}
function award() {
  files.stamps.budapest = true
  state.stamped = true
  save()
  panel(
    'Lady International   /   Passport',
    'Case closed!',
    '<div class="seal">BUDAPEST &nbsp; ✓ &nbsp; HUNGARY</div><p>You earned the Budapest stamp. Catherine has classified the crumbs.</p><p>Office secrets &nbsp; ' +
      state.secrets.length +
      ' / 3<br>Pigeon sightings &nbsp; ' +
      state.birds.length +
      ' / 3</p><p class="fine">Replay for new clues, different owners and a fresh lunch.</p>',
    [
      ['Explore HQ', () => go('hq')],
      ['Play again', restart],
      ['Case files', caseFiles],
    ]
  )
  sound('stamp')
}
const zones = {
  hq: [
    ['file', 'Open the yellow file', 80, 50, 17, 18, file],
    [
      'boss',
      'Catherine',
      18,
      18,
      22,
      33,
      () =>
        chatter('Catherine', 'boss', [
          'I can see you in the reflection of my teacup.',
          'The file is under N. For none of your business.',
        ]),
    ],
    [
      'intern',
      'Serena',
      66,
      32,
      14,
      48,
      () =>
        chatter('Serena', 'intern', [
          'I was filing it. In the other direction.',
          'Who’s Agent Noodle? Her handwriting looks familiar.',
        ]),
    ],
    ['phone', 'Red telephone', 0, 65, 18.5, 21, phone],
    [
      'globe',
      'Globe',
      0,
      22,
      16,
      31,
      () => (state.travel ? travel() : state.pieces.length === 3 ? tickets() : file()),
    ],
    [
      'tea',
      'Teacup',
      33,
      50,
      12,
      14,
      () => {
        mark('secrets', 'tea')
        chatter(
          'Catherine',
          'tea',
          [
            'Evidence of a perfectly good afternoon. Until now.',
            'Two sugars. That information stays here.',
          ],
          'sip'
        )
      },
    ],
    [
      'plant',
      'Suspicious plant',
      83,
      2,
      17,
      25,
      () => {
        mark('secrets', 'plant')
        say('Catherine', 'That plant has clearance. You do not.')
      },
    ],
    [
      'books',
      'Reference books',
      0,
      7.5,
      17,
      14,
      () => say('Catherine', 'How to Lose a Tail. I have yet to finish it.'),
    ],
    ['drawer', 'Filing cabinet', 78, 69, 18, 25, file],
    [
      'city',
      'Window',
      41,
      6,
      24,
      35,
      () => say('Serena', 'I can see the river from here. And a very small boat.'),
    ],
  ],
  station: [
    ['porter', 'Ask the porter', 74, 24, 20, 24, clockPuzzle],
    ['cart', 'Luggage cart', 52, 37, 18, 36, counter],
    ['bell', 'Ring the bell', 89, 47, 8, 10, bell],
    ['pigeon', 'Question the pigeon', 42, 74, 12, 17, bird],
    ['clock', 'Station clock', 54, 8, 10, 16, clockPuzzle],
    [
      'whistle',
      'Train whistle',
      0,
      22,
      32,
      30,
      () =>
        chatter(
          'Catherine',
          'train',
          ['The train can wait. My lunch cannot.', 'I was trying to be discreet.'],
          'train'
        ),
    ],
    [
      'city',
      'Bridge',
      34,
      22,
      18,
      20,
      () => say('Catherine', 'That bridge crosses the Danube. So does our friend the pigeon.'),
    ],
  ],
  cafe: [
    ['waiter', 'Ask the waiter', 68, 9, 17, 45, cafePuzzle],
    ['table', 'Examine the table', 31, 47, 17, 18, cafePuzzle],
    ['pigeon', 'Watch the pigeon', 46, 35, 8, 12, bird],
    [
      'boat',
      'Sound the steam whistle',
      4,
      32,
      17,
      13,
      () =>
        chatter(
          'Serena',
          'boat',
          ['I called a boat. Is that expenses?', 'The captain waved back!'],
          'boat'
        ),
    ],
    [
      'tray',
      'Pastry inspection',
      87,
      45,
      13,
      14,
      () =>
        chatter(
          'Catherine',
          'tray',
          [
            'Three pastries. I shall count them again.',
            'Two pastries. Interesting.',
            'One. We appear to have a leak.',
          ],
          'sip'
        ),
    ],
    [
      'steam',
      'Espresso machine',
      85,
      33,
      14,
      12,
      () => {
        rustle(0.8, 0.35, 7000)
        say('Serena', 'Decaf. I’m already very alert.')
      },
    ],
    [
      'city',
      'Across the Danube',
      21,
      17,
      29,
      17,
      () => say('Catherine', 'The Parliament building is on the Pest side of the river.'),
    ],
  ],
  hotel: [
    ['owl', 'Ask the concierge', 74, 30, 16, 23, hotelPuzzle],
    ['keyrack', 'Hotel keys', 80, 15, 20, 15, hotelPuzzle],
    ['notebook', 'Guest book', 63, 53, 26, 9, hotelPuzzle],
    ['pigeon', 'A very small guest', 2, 33, 9, 11, bird],
    ['bell', 'Ring the hotel bell', 90, 49, 10, 14, bell],
    [
      'lift',
      'Call the lift',
      43,
      7,
      20,
      50,
      () => {
        sound('bell')
        say('Concierge', 'That lift takes you to the second floor. Eventually.')
      },
    ],
    [
      'stairs',
      'Red carpet',
      5,
      45,
      17,
      18,
      () => say('Serena', 'How many stairs? Depends which leg you start on.'),
    ],
    [
      'flower',
      'Flowers',
      62,
      36,
      11,
      16,
      () => say('Catherine', 'A bouquet for a Mr. P. Geon. Naturally.'),
    ],
  ],
  desk: [
    ['boss', 'Catherine', 19, 2, 30, 48, evidence],
    ['intern', 'Serena', 57, 15, 22, 37, () => say('Serena', 'I checked for crumbs. Thoroughly.')],
    ...labels.map((s, i) => [
      'bag' + i,
      'Case with ' + s,
      2 + 32.5 * i,
      55,
      31,
      31,
      () => bagTap(i),
    ]),
  ],
}
