const fs = require('node:fs')
const text = (p) => fs.readFileSync(p, 'utf8')
const asset = (p, type) =>
  'data:' + type + ';base64,' + fs.readFileSync('assets/' + p).toString('base64')
const images = {
  vienna: 'vienna',
  venice: 'venice',
  hq: '0',
  station: 'depot',
  cafe: 'cafe',
  hotel: 'hotel',
  desk: '2',
  walk: 'walk',
  final: 'ending',
}
const art = Object.fromEntries(
  Object.entries(images).map(([k, v]) => [k, asset(v + '.png', 'image/png')])
)
art.music = asset('curious.mp3', 'audio/mpeg')
const data = {
  css: ['base', 'style', 'intro', 'detective', 'assignments']
    .map((n) => text('src/' + n + '.css'))
    .join('\n')
    .replace(/@@(text|pixel)@@/g, (_, s) => asset(s + '.woff2', 'font/woff2')),
  assets: JSON.stringify(art),
  script: [
    'session',
    'arcade',
    'game',
    'cases',
    'lens',
    'detective',
    'assignments',
    'theater',
    'post',
    'intro',
  ]
    .map((n) => text('src/' + n + '.js'))
    .join('\n;\n'),
  lic: ['NOTICE.md', 'LICENSE', 'licenses/playroom.txt', 'licenses/nunito.txt', 'licenses/jersey.txt']
    .map((file) => file + '\n\n' + text(file))
    .join('\n\n')
    .replaceAll('-->', '-- >'),
}
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync(
  'dist/index.html',
  text('src/scene.html').replace(/@@(\w+)@@/g, (_, k) => data[k])
)
