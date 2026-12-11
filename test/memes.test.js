// The meme gate. A release does not pass unless its India memes are new, fit their trap, are voiced and are short enough to land.
// How to refresh them: ../.claude/skills/meme-refresh/SKILL.md (kept outside this public repo).   --no-voice: skip the clip checks while writing.
'use strict';
const fs = require('fs'), path = require('path'), assert = require('assert'), root = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(root, f), 'utf8');
const src = read('www/game.js'), version = read('android/app/build.gradle').match(/versionName "([^"]+)"/)[1];
const obj = name => { const i = src.indexOf(`const ${name} = {`), j = src.indexOf('\n  };', i); return new Function('return ' + src.slice(i + `const ${name} = `.length, j + 4))(); };
const P = obj('PACKS'), KIND = new Function('return ' + src.match(/const DEATH_KIND = (\{[^}]*\})/)[1])(), log = JSON.parse(read('memes/releases.json'));
const all = Object.assign({}, P.hi, P.in), keys = Object.keys(all).filter(k => k.startsWith('ri_')), deck = x => keys.filter(k => k.replace(/\d+$/, '') === 'ri_' + x).sort((a, b) => a.match(/\d+$/)[0] - b.match(/\d+$/)[0]);

// 1. fresh every release
assert.strictEqual(src.match(/const MEME_RELEASE = '([^']+)'/)[1], version, `v${version} has no new memes yet: refresh the ri_t lines, set MEME_RELEASE, log them in memes/releases.json`);
assert.ok(log[version], `memes/releases.json has no entry for ${version}`);
const same = log[version].sameAs; // a patch within 7 days keeps the trending lines of the release it patches
assert.ok(!same || (new Date(log[version].date) - new Date(log[same].date)) / 864e5 <= 7, 'only a patch within 7 days may keep the trending lines');
assert.deepStrictEqual(deck('t').map(k => all[k][0]), (same ? log[same] : log[version]).trending, 'the trending lines in the game are not the ones logged');
const norm = t => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const old = new Set(Object.entries(log).filter(([v]) => v !== version && v !== same).flatMap(([, e]) => (e.trending || []).map(norm)));
for (const k of deck('t')) assert.ok(!old.has(norm(all[k][0])), k + ' was already used as a trending meme');
const rank = (same ? log[same] : log[version]).ranked; assert.strictEqual(rank.length, deck('t').length, 'score every trending meme'); for (const r of rank) { assert.ok(r.spread >= 2, r.meme + ' is not famous across India (spread under 2)'); assert.ok(r.fit >= 2, r.meme + ' is forced (fit under 2)'); assert.ok(r.score === r.spread + r.fresh + r.catchy + r.fit && r.score >= 9, r.meme + ' scores ' + r.score + ', needs 9 of 12'); }
const usuk = log[version].usuk || [], said = new Set(Object.values(obj('LINES')).map(l => l[0])), before = new Set(Object.entries(log).filter(([v]) => v !== version).flatMap(([, e]) => (e.usuk || []).map(norm)));
assert.ok(same || usuk.length >= 3, 'the US and UK need at least 3 new lines a release: log them as usuk'); for (const x of usuk) { assert.ok(said.has(x), 'usuk line is not in LINES: ' + x); assert.ok(!before.has(norm(x)), 'usuk line already used: ' + x); }
const days = Object.values(log).map(e => Date.parse(e.date)).sort((a, b) => a - b); assert.ok(days.every(Number.isFinite), 'every release needs a date');

// 2. enough of each, no repeats, every death has something of its own
assert.ok(deck('t').length >= 10 && deck('t').length <= 20, '10 to 20 trending memes, about 15: only the best'); assert.ok(deck('m').length >= 20, 'at least 20 classics'); assert.ok(deck('rep').length >= 6);
assert.strictEqual(new Set(keys.map(k => norm(all[k][0]))).size, keys.length, 'two lines say the same thing');
for (const k of Object.keys(P.hi)) assert.ok(!(k.startsWith('ri_') && P.in[k]), k + ' is in both packs: it has one voice');
for (const r of Object.keys(KIND)) assert.ok(deck(r).length + deck(KIND[r]).length >= 4, 'too few roasts for ' + r);
for (const k of keys) { const x = k.slice(3).replace(/\d+$/, ''); assert.ok(['t', 'm', 'rep', 'idle', 'gap'].includes(x) || KIND[x] || Object.values(KIND).includes(x), k + ' belongs to no trap: it would never play'); }

const hiN = deck('t').filter(k => P.hi[k]).length; assert.ok(hiN >= 6 && deck('t').length - hiN >= 5, 'trending memes must mix Hindi/Hinglish and English');

// 3. timing: short enough to read and hear before the next death; a bubble and a performance for each
for (const k of keys) { assert.strictEqual(all[k].length, 2, k); const max = 50; assert.ok(all[k][0].length <= max, `${k} is too long to land (${all[k][0].length} > ${max})`); }
if (!process.argv.includes('--no-voice')) for (const k of keys) {
  const f = `www/sfx/${P.hi[k] ? 'hi' : 'in'}_${k}.ogg`; assert.ok(fs.existsSync(path.join(root, f)), k + ' has no voice: node --env-file=.env scripts/sounds.js');
  const b = fs.readFileSync(path.join(root, f)), o = b.lastIndexOf('OggS'), vi = b.indexOf('\x01vorbis', 0, 'latin1'), rate = vi >= 0 ? b.readUInt32LE(vi + 12) : 48000, sec = Number(b.readBigInt64LE(o + 6)) / rate;
  assert.ok(sec > 0.5 && sec <= 5, `${k} runs ${sec.toFixed(1)} s`);
}

// 4. the schedule is fixed: the real memeLine(), run twice, says the same lines in the same order, plays every deck through and never repeats back to back
const body = src.slice(src.indexOf('  const MEME_FIT = {'), src.indexOf('  const firstTime = (id, k, when, must) =>')), FIT = new Function('return ' + body.match(/MEME_FIT = (\{[^}]*\})/)[1])();
const play = (n, deaths, talking = () => false, disk = {}) => {
  const said = [], store = { get: (k, d) => (k in disk ? JSON.parse(disk[k]) : d), set: (k, v) => { disk[k] = JSON.stringify(v); } };
  const f = new Function('store', 'PACKS', 'MEME_RELEASE', 'comment', 'sample', 'trollMusic', body + '\nreturn memeLine;')(store, P, version, k => (talking(said.length) ? false : (said.push(k), true)), () => {}, () => {});
  for (let i = 0; i < n; i++) f(...deaths(i)); return said;
};
assert.ok(!/Math\.random/.test(body), 'memeLine must not roll dice');
for (const k in FIT) { assert.ok(all[k], k + ' in MEME_FIT does not exist'); for (const x of FIT[k]) assert.ok(Object.values(KIND).includes(x), k + ': no death kind ' + x); }
const R = Object.keys(KIND), mix = i => [R[i % R.length], KIND[R[i % R.length]], 1], one = play(2000, mix);
assert.deepStrictEqual(one, play(2000, mix)); one.forEach((k, i) => assert.ok(!i || k !== one[i - 1], k + ' twice running'));
for (const k of deck('t').concat(deck('m'))) assert.ok(one.includes(k), k + ' never comes up');
one.forEach((k, i) => { const r = R[i % R.length], x = k.slice(3).replace(/\d+$/, ''); if (FIT[k]) assert.ok(FIT[k].includes(KIND[r]), k + ' said on a ' + r + ' death'); if (i % 4 === 3) assert.ok(x === r || x === KIND[r], k + ' is not about ' + r); else assert.strictEqual(x, i % 4 ? 'm' : 't'); });
const general = deck('t').filter(k => !FIT[k]), firstT = one.filter(k => general.includes(k)); assert.strictEqual(new Set(firstT.slice(0, general.length)).size, general.length, 'a trending meme repeated before the others had their turn');
assert.deepStrictEqual(play(5, () => ['lava', 'melt', 3]), deck('rep').slice(0, 5)); // the same trap again and again
let mute = 0; assert.deepStrictEqual(play(80, () => ['saw', 'slice', 1], () => ++mute % 2 === 0).slice(0, 8), play(8, () => ['saw', 'slice', 1])); // a death while he is talking skips no line
const disk = {}, p1 = play(10, mix, undefined, disk), p2 = play(10, i => mix(i + 10), undefined, disk); assert.deepStrictEqual(p1.concat(p2), one.slice(0, 20), 'closing the game must not restart the order');
assert.ok(deck('idle').length >= 8 && deck('gap').length >= 10, 'standing still and quiet gaps need their own memes');
console.log(`ok: v${version} memes: ${deck('t').length} trending, ${deck('m').length} classics, ${keys.length - deck('t').length - deck('m').length - deck('idle').length - deck('gap').length} trap roasts, ${deck('idle').length} idle, ${deck('gap').length} gap, fixed order`);
