const assert = require('node:assert/strict')
const fs = require('node:fs')
const { Script } = require('node:vm')

const html = fs.readFileSync('dist/index.html', 'utf8')
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)]
assert.equal(scripts.length, 2, 'Expected the art bundle and game script')
for (const [i, match] of scripts.entries()) {
  new Script(match[1], { filename: 'inline-' + i + '.js' })
}
assert.doesNotMatch(html, /@@\w+@@/, 'Unfilled template placeholder')
const art = JSON.parse(scripts[0][1].replace(/^const art=/, ''))
for (const scene of ['hq', 'walk', 'station', 'hotel', 'cafe', 'desk', 'final', 'vienna', 'venice']) {
  assert.ok(art[scene]?.startsWith('data:image/png;base64,iVBOR'), 'Missing image for ' + scene)
}
assert.ok(art.music?.startsWith('data:audio/mpeg;base64,'), 'Missing soundtrack')
assert.equal(html.split('data:font/woff2;base64,').length - 1, 2, 'Missing fonts')
for (const file of ['NOTICE.md', 'LICENSE', 'licenses/playroom.txt', 'licenses/nunito.txt', 'licenses/jersey.txt']) {
  const notice = fs.readFileSync(file, 'utf8').replaceAll('-->', '-- >')
  assert.ok(html.includes(file + '\n\n' + notice), 'Missing embedded notice for ' + file)
}
console.log('Checked both scripts, embedded artwork, audio, fonts and notices.')
