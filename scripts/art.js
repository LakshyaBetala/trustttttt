// Art import: turns images from an image model (art/incoming/<name>.png, object on flat green) into game art.
//   node scripts/art.js            import everything in ../art/incoming that has a known name
//   node scripts/art.js --list     show every name the game can use, with its in-game size
//   node scripts/art.js --clear    remove all imported art (the game goes back to drawing props by code)
// A prop image is keyed (green removed), trimmed to the object and fitted to the prop's own box at 4x, so collision never
// depends on the picture. Tiles and backdrops are only resized. Needs ffmpeg on the PATH (the sounds script needs it too).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const IN = path.join(__dirname, '..', '..', 'art', 'incoming'), TEX = path.join(__dirname, '..', 'www', 'tex'), MANIFEST = path.join(TEX, 'art.json');
// name: [width, height (in-game pixels), kind, what it is]. kind: key = green screen prop, tile = repeating texture, bg = backdrop.
const SPEC = {
  roll: [34, 34, 'key', 'iron rolling ball (kills). A true circle: it spins'],
  roll_rubber: [34, 34, 'key', 'red rubber rolling ball (shoves). A true circle'],
  bar: [44, 26, 'key', 'sweeper bar that shoves the hero along a floor'],
  piston: [44, 26, 'key', 'the plate of a spring piston (the spring is drawn by the game)'],
  sled: [44, 41, 'key', 'spike sled: the bar (bottom 26 px) with three spikes on top (15 px)'],
  button: [32, 14, 'key', 'floor button, not pressed'],
  button_down: [32, 7, 'key', 'the same button pressed flat'],
  tele: [34, 34, 'key', 'teleporter pad, square'],
  door: [38, 56, 'key', 'the exit door with its frame (real and fake doors share it)'],
  spikes: [36, 34, 'key', 'two floor spikes on a base plate (flipped for the ceiling)'],
  saw: [64, 64, 'key', 'circular saw blade, face on, a true circle: it spins'],
  cannon: [84, 39, 'key', 'wall cannon, barrel pointing right'],
  concrete: [512, 256, 'tile', 'every ground and wall block, in all five worlds (the game tints it per world)'], plates: [512, 512, 'tile', 'the grip-wall panels you can wall-jump on'],
  rubber: [512, 512, 'tile', 'conveyor belt surface'], metal: [512, 512, 'tile', 'the brushed metal of the menu buttons'], rust: [512, 512, 'tile', 'the surface of the wrecking ball'],
  bg_w1: [1280, 720, 'bg', 'World 1 backdrop'], bg_w2: [1280, 720, 'bg', 'World 2 backdrop'], bg_w3: [1280, 720, 'bg', 'World 3 backdrop'], bg_w4: [1280, 720, 'bg', 'World 4 backdrop'], bg_w5: [1280, 720, 'bg', 'World 5 backdrop'],
};
const ff = args => spawnSync('ffmpeg', ['-hide_banner', '-y', ...args], { encoding: 'utf8' });
// Key the green out, then shrink the cut-out by two source pixels to drop the green fringe. No despill filter: it takes the green
// out of yellow too, and hazard yellow came out orange.
const KEY = 'chromakey=0x00FF00:0.16:0.03', TRIM = 'split[c][a];[a]alphaextract,erosion,erosion[m];[c][m]alphamerge';
function importOne(file) {
  const name = path.basename(file).replace(/\.\w+$/, '').toLowerCase(), spec = SPEC[name];
  if (!spec) return { name, skip: 'not a name the game uses (see --list)' };
  const [w, h, kind] = spec, src = path.join(IN, file);
  if (kind !== 'key') { // textures and backdrops: cover the target size, no keying
    const out = path.join(TEX, name + '.jpg'), r = ff(['-i', src, '-vf', `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h}`, '-q:v', '3', out]);
    return r.status ? { name, skip: 'ffmpeg failed: ' + (r.stderr || '').split('\n').slice(-3).join(' ') } : { name, file: name + '.jpg', manifest: kind === 'bg' };
  }
  // where is the object? key the green out, then find the box of what is left
  const probe = ff(['-loop', '1', '-t', '0.4', '-r', '10', '-i', src, '-vf', `${KEY},${TRIM},alphaextract,cropdetect=limit=24:round=2:skip=0:reset=1`, '-f', 'null', '-']);
  const m = [...(probe.stderr || '').matchAll(/crop=(\d+):(\d+):(\d+):(\d+)/g)].pop();
  if (!m) return { name, skip: 'no object found on the green background' };
  const [bw, bh] = [+m[1], +m[2]], want = w / h, got = bw / bh, warn = Math.abs(got / want - 1) > 0.2 ? `shape is ${got.toFixed(2)} wide per tall, the game wants ${want.toFixed(2)}: it will look stretched` : '';
  const out = path.join(TEX, name + '.png'), r = ff(['-i', src, '-vf', `${KEY},${TRIM},crop=${m[1]}:${m[2]}:${m[3]}:${m[4]},scale=${w * 4}:${h * 4}:flags=lanczos`, '-frames:v', '1', out]);
  return r.status ? { name, skip: 'ffmpeg failed' } : { name, file: name + '.png', manifest: !['saw', 'cannon'].includes(name), warn };
}
if (require.main === module) {
  const arg = process.argv[2];
  if (arg === '--list') { for (const [n, s] of Object.entries(SPEC)) console.log(`${n.padEnd(12)} ${String(s[0]).padStart(4)} x ${String(s[1]).padEnd(4)} ${s[2].padEnd(4)} ${s[3]}`); process.exit(0); }
  let manifest = []; try { manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8')); } catch (e) { /* first run */ }
  if (arg === '--clear') { for (const f of manifest) fs.rmSync(path.join(TEX, f), { force: true }); fs.writeFileSync(MANIFEST, '[]\n'); console.log('cleared', manifest.length, 'files; tiles, saw and cannon are untouched (restore them with git)'); process.exit(0); }
  if (!fs.existsSync(IN)) { console.error('nothing to import: put images in ' + IN); process.exit(1); }
  for (const f of fs.readdirSync(IN).filter(n => /\.(png|jpe?g|webp)$/i.test(n))) {
    const r = importOne(f);
    if (r.skip) { console.log(`skip  ${f}: ${r.skip}`); continue; }
    if (r.manifest && !manifest.includes(r.file)) manifest.push(r.file);
    console.log(`ok    ${f} -> www/tex/${r.file}${r.warn ? '   WARNING: ' + r.warn : ''}`);
  }
  fs.writeFileSync(MANIFEST, JSON.stringify(manifest) + '\n');
}
module.exports = { SPEC, importOne };
