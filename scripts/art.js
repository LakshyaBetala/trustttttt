// Art import: turns images from an image model (art/incoming/<name>.png, object on flat green) into game art.
//   node scripts/art.js            import everything in ../art/incoming that has a known name
//   node scripts/art.js --list     show every name the game can use, with its in-game size
//   node scripts/art.js --clear    remove all imported art (the game goes back to drawing props by code)
//   node scripts/art.js --keep-corner   do not paint out the bottom-right corner (for images that carry no Gemini mark)
// A prop image is keyed (green removed), trimmed to the object and fitted to the prop's own box at 4x, so collision never
// depends on the picture. Tiles and backdrops are only resized. Needs ffmpeg on the PATH (the sounds script needs it too).
// The Gemini app stamps a small sparkle in the bottom-right corner of every image. Left alone it survives the keying as a stray blob
// and drags the object's box out to the corner, so that corner is painted green first (props, layers) or cropped off (tiles, backdrops).
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const IN = path.join(__dirname, '..', '..', 'art', 'incoming'), TEX = path.join(__dirname, '..', 'www', 'tex'), MANIFEST = path.join(TEX, 'art.json');
// name: [width, height (in-game pixels), kind, what it is]. kind: key = green screen prop, tile = repeating texture, bg = backdrop,
// layer = a full-frame strip on green that slides in front of the backdrop.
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
  spring: [34, 16, 'key', 'spring pad at rest: base plate, coil, red pad (the game squashes and stretches it)'],
  ball: [62, 62, 'key', 'wrecking ball, a true circle (the game draws the chain and swings it)'],
  icicle: [18, 34, 'key', 'icicle, wide end up, point down'],
  camera: [32, 22, 'key', 'security camera body, lens pointing right (the game turns it with its beam)'],
  mover: [120, 14, 'key', 'moving platform: the two ends keep their shape, the middle stretches to the platform length'],
  crusher: [90, 70, 'key', 'crusher block with five teeth along its bottom edge'],
  bullet: [20, 20, 'key', 'cannonball, a true circle: it spins as it flies'],
  concrete: [512, 256, 'tile', 'every ground and wall block, in all five worlds (the game tints it per world)'], plates: [512, 512, 'tile', 'the grip-wall panels you can wall-jump on'],
  rubber: [512, 512, 'tile', 'conveyor belt surface'], metal: [512, 512, 'tile', 'the brushed metal of the menu buttons'], rust: [512, 512, 'tile', 'the surface of the wrecking ball'],
  mid_w1: [1280, 720, 'layer', 'World 1 near skyline on green'], mid_w2: [1280, 720, 'layer', 'World 2 near skyline'], mid_w3: [1280, 720, 'layer', 'World 3 near skyline'], mid_w4: [1280, 720, 'layer', 'World 4 near skyline'], mid_w5: [1280, 720, 'layer', 'World 5 near skyline'],
  bg_w1: [1280, 720, 'bg', 'World 1 backdrop'], bg_w2: [1280, 720, 'bg', 'World 2 backdrop'], bg_w3: [1280, 720, 'bg', 'World 3 backdrop'], bg_w4: [1280, 720, 'bg', 'World 4 backdrop'], bg_w5: [1280, 720, 'bg', 'World 5 backdrop'],
};
const ff = args => spawnSync('ffmpeg', ['-hide_banner', '-y', ...args], { encoding: 'utf8' });
// Key the green out, then shrink the cut-out by two source pixels to drop the green fringe. No despill filter: it takes the green
// out of yellow too, and hazard yellow came out orange.
const KEY = 'chromakey=0x00FF00:0.16:0.03', TRIM = 'split[c][a];[a]alphaextract,erosion,erosion[m];[c][m]alphamerge';
const KEEP = process.argv.includes('--keep-corner'); const E = 6, HAZE = 0.22;
const BUILTIN = ['saw', 'cannon'], ORIG = path.join(__dirname, 'orig'); // these two replace pictures the game ships with: the originals are kept so --clear can put them back
// The mark is 48 px with a 32 px margin, or 96 px with 64 px when both sides are over 1024 (sizes as reported for the app, not measured here; 10% spare).
const markSize = (iw, ih) => (KEEP ? 0 : iw > 1024 && ih > 1024 ? 176 : 88);
function importOne(file) {
  const name = path.basename(file).replace(/\.\w+$/, '').toLowerCase(), spec = SPEC[name];
  if (!spec) return { name, skip: 'not a name the game uses (see --list)' };
  const [w, h, kind] = spec, src = path.join(IN, file), dim = /Stream.*Video.*?, (\d{2,5})x(\d{2,5})/.exec(ff(['-i', src]).stderr || '');
  if (!dim) return { name, skip: 'not an image ffmpeg can read' };
  const iw = +dim[1], ih = +dim[2], S = markSize(iw, ih), MASK = S ? `drawbox=x=${iw - S}:y=${ih - S}:w=${S}:h=${S}:color=0x00FF00:t=fill,` : '';
  if (kind === 'layer') { // key the green out and keep the whole frame
    const out = path.join(TEX, name + '.png'), r = ff(['-i', src, '-vf', `${MASK}${KEY},${TRIM},scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h}`, '-frames:v', '1', out]);
    return r.status ? { name, skip: 'ffmpeg failed' } : { name, file: name + '.png', manifest: true };
  }
  if (kind !== 'key') { // textures and backdrops: cover the target size, no keying
    const out = path.join(TEX, name + '.jpg'), marked = S && (ih + Math.min(ih, iw * h / w)) / 2 > ih - S, cut = marked ? `crop=${2 * Math.floor(iw * (ih - S) / ih / 2)}:${ih - S}:0:0,` : '', // a square picture cut to 16:9 loses its bottom, and the mark with it
      haze = kind === 'bg' ? `,split[a][b];[b]scale=1:1:flags=area,scale=${w}:${h}:flags=neighbor[c];[a][c]blend=all_mode=normal:all_opacity=${1 - HAZE}` : '', // a backdrop is pulled a little toward its own average colour, so dark props and the black hero stand out in front of dark buildings
      r = ff(['-i', src, '-vf', `${cut}scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h}${haze}`, '-q:v', '3', out]); // the corner with the mark is cut off, keeping the shape
    return r.status ? { name, skip: 'ffmpeg failed: ' + (r.stderr || '').split('\n').slice(-3).join(' ') } : { name, file: name + '.jpg', manifest: kind === 'bg' };
  }
  // where is the object? key the green out, then find the box of what is left
  const probe = ff(['-loop', '1', '-t', '0.4', '-r', '10', '-i', src, '-vf', `${MASK}${KEY},${TRIM},alphaextract,${'erosion,'.repeat(E)}bbox=min_val=24`, '-f', 'null', '-']); // eroded first so stray specks do not stretch the box; the box is grown back below
  const m = [...(probe.stderr || '').matchAll(/crop=(\d+):(\d+):(\d+):(\d+)/g)].pop();
  if (!m) return { name, skip: 'no object found on the green background' };
  m[3] = Math.max(0, +m[3] - E); m[4] = Math.max(0, +m[4] - E); m[1] = Math.min(iw - m[3], +m[1] + 2 * E); m[2] = Math.min(ih - m[4], +m[2] + 2 * E);
  const [bw, bh] = [+m[1], +m[2]], want = w / h, got = bw / bh, warn = [Math.abs(got / want - 1) > 0.2 ? `shape is ${got.toFixed(2)} wide per tall, the game wants ${want.toFixed(2)}: it will look stretched` : '',
    S && +m[3] + bw > iw - S && +m[4] + bh > ih - S ? 'the object reaches the bottom-right corner, which is painted out to remove the Gemini mark: part of it may be cut. Leave more green round it, or run with --keep-corner if the image has no mark' : ''].filter(Boolean).join('; ');
  const out = path.join(TEX, name + '.png');
  if (BUILTIN.includes(name) && !fs.existsSync(path.join(ORIG, name + '.png'))) { fs.mkdirSync(ORIG, { recursive: true }); fs.copyFileSync(out, path.join(ORIG, name + '.png')); }
  const r = ff(['-i', src, '-vf', `${MASK}${KEY},${TRIM},crop=${m[1]}:${m[2]}:${m[3]}:${m[4]},scale=${w * 4}:${h * 4}:flags=lanczos`, '-frames:v', '1', out]);
  return r.status ? { name, skip: 'ffmpeg failed' } : { name, file: name + '.png', manifest: !['saw', 'cannon'].includes(name), warn };
}
if (require.main === module) {
  const arg = process.argv.slice(2).find(a => a !== '--keep-corner');
  if (arg === '--list') { for (const [n, s] of Object.entries(SPEC)) console.log(`${n.padEnd(12)} ${String(s[0]).padStart(4)} x ${String(s[1]).padEnd(4)} ${s[2].padEnd(4)} ${s[3]}`); process.exit(0); }
  let manifest = []; try { manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8')); } catch (e) { /* first run */ }
  if (arg === '--clear') { for (const f of manifest) fs.rmSync(path.join(TEX, f), { force: true }); fs.writeFileSync(MANIFEST, '[]\n'); for (const n of BUILTIN) if (fs.existsSync(path.join(ORIG, n + '.png'))) fs.renameSync(path.join(ORIG, n + '.png'), path.join(TEX, n + '.png'));
    console.log('cleared', manifest.length, 'files and put the saw and cannon back; imported tiles stay (restore those with git)'); process.exit(0); }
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
