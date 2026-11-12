// Generates the game's recorded sounds with ElevenLabs (dev tool: the key stays in .env, nothing here ships in the app).
//   node --env-file=.env scripts/sounds.js            make what is missing
//   node --env-file=.env scripts/sounds.js n_r3 d_ice  remake these
//   node scripts/sounds.js --board                     write soundboard.html (listen to every clip); --dry lists what is missing
// Each clip is trimmed, peak-levelled and saved as www/sfx/<name>.ogg (ffmpeg). Costs: speech 1 credit per character,
// effects 40 credits per second. The list below is the whole cast: the narrator (a 19-year-old streamer), the unc (31),
// one sound per way to die, and the stream's own reactions.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { execFileSync, spawnSync } = require('child_process');
const KEY = process.env.ELEVENLABS_API_KEY, OUT = path.join(__dirname, '..', 'www', 'sfx');
const NARR = 'TX3LPaxmHKxFdv7VOQHJ', UNC = 'iP95p4xoKVk53GoZ742B'; // Liam (young, energetic), Chris (casual, older)
const UNC_HI = 'zT03pEAEi0VHKciJODfn'; // Raju: a regular, warm Indian speaker (library voice) for the unc in Hinglish / Hindi
const NARR_UK = '2mltbVQP21Fq8XgIfRQJ', NARR_IN = 'nwj0s2LU9bDWRKND5yzA', NARR_HI = '7b9mYhmnp0y2qSH1FnBL'; // library voices added to the account: Axell (young British), Bunty (Indian English), Bunty - Funny Best Friend (Hindi)
const say = (voice, text) => ({ voice, text }), fx = (sec, text) => ({ sec, text });
const LIST = {
  // narrator: bare reactions
  n_l1: say(NARR, '[laughs] Haha. Wow.'), n_l2: say(NARR, '[laughs hard] Bro...'), n_l3: say(NARR, '[snickers] Nahhh.'), n_l4: say(NARR, '[wheezing laugh] Chat.'), n_l5: say(NARR, '[giggles] Oh my god.'),
  // the unc: 31, tired, did not ask for this
  u_g3: say(UNC, '[groans] Ugh...'), u_g4: say(UNC, '[startled] Whoa!'), u_g5: say(UNC, '[pained] Ow!'), u_g6: say(UNC, '[exasperated sigh] Hahh...'),
  u_1: say(UNC, '[tired] I have work tomorrow.'), u_2: say(UNC, '[groans] My back.'), u_3: say(UNC, '[annoyed] Who designed this?'),
  u_4: say(UNC, '[sighs] I pay taxes. I should not be here.'), u_5: say(UNC, '[confused] Is this... a Fortnite?'), u_6: say(UNC, '[determined] Okay. One more. Then bed.'),
  // one sound per way to die (game.js DEATH_KIND)
  d_slice: fx(0.8, 'Spinning circular saw blade slicing through something soft, sharp metal shing then wet cartoon cut, punchy, no music'),
  d_impale: fx(0.6, 'Sharp metal spikes stabbing, quick metallic thunk with a short cartoon squish, punchy'),
  d_zap: fx(0.8, 'High voltage laser zap, electric crackle then a short sizzle fading out, sci-fi'),
  d_melt: fx(1.2, 'Something dropped into lava, loud hiss and sizzle, thick bubbling fading out'),
  d_ice: fx(0.8, 'Large icicle shattering on impact, glassy ice crack and shards scattering'),
  d_blast: fx(0.9, 'Cannonball direct hit, heavy thump and short explosion with debris, cartoon'),
  d_fall: fx(1.2, 'Cartoon falling whistle descending quickly, then a distant soft thud'),
  d_flat: fx(0.8, 'Massive stone block slamming down, deep heavy thud with a comedic cartoon squash splat'),
  d_glitch: fx(0.7, 'Digital glitch, corrupted video stutter and error buzz, short, harsh'),
  // the stream reacts
  s_airhorn: fx(1.2, 'Triple air horn blast, hype stream celebration, bright and loud'),
  s_scratch: fx(0.7, 'Vinyl record scratch, abrupt comedic stop'),
  s_ooh: fx(1.5, 'Small live crowd reacting "ohhhh" in sympathy and disbelief at a near miss'),
  s_cheer: fx(2.0, 'Small crowd erupting in cheering and applause, excited whoops, short'),
  s_crt: fx(1.0, 'Old CRT television powering off, high-pitched whine collapsing into a soft static pop'),
};
// the narrator's gameplay lines, read from game.js LINES: [bubble, performance] per language -> en_<key>, hi_<key>
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'www', 'game.js'), 'utf8'), i = src.indexOf('const LINES = {'), j = src.indexOf('\n  };', i);
  const LINES = new Function('return ' + src.slice(i + 'const LINES = '.length, j + 4))();
  const i2 = src.indexOf('const PACKS = {'), j2 = src.indexOf('\n  };', i2), PACKS = new Function('return ' + src.slice(i2 + 'const PACKS = '.length, j2 + 4))();
  for (const k in LINES) {
    LIST['en_' + k] = { voice: NARR, text: LINES[k][1], model: 'eleven_v4' }; LIST['hi_' + k] = { voice: NARR_HI, text: PACKS.hi[k] ? PACKS.hi[k][1] : LINES[k][3], model: 'eleven_v4' };
    LIST['uk_' + k] = { voice: NARR_UK, text: (PACKS.uk[k] || LINES[k])[1], model: 'eleven_v4' }; LIST['in_' + k] = { voice: NARR_IN, text: (PACKS.in[k] || LINES[k])[1], model: 'eleven_v4' };
  }
}
// the story scenes, read straight from game.js so the voice always says what the screen says (v_<scene>_<line>)
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'www', 'game.js'), 'utf8'), i = src.indexOf('const SCENES = {'), j = src.indexOf('\n  };', i);
  const SCENES = new Function('return ' + src.slice(i + 'const SCENES = '.length, j + 4))();
  const clean = t => t.replace(/\*tap\*/g, '').replace(/[\u{1F300}-\u{1FAFF}]/gu, '').replace(/narr8r/g, 'narrator').replace(/24\/7/g, 'twenty-four seven').replace(/UNC{2,}!*/g, 'UNC!').replace(/OMG/g, 'Oh my GOD,').replace(/ = /g, ' means ').replace(/…/g, '...').replace(/\s+/g, ' ').trim();
  const MOOD = { laugh: '[laughing] ', shock: '[shocked] ', sus: '[exasperated] ' };
  for (const id in SCENES) SCENES[id].forEach((l, k) => { if (l.who !== 'sys') LIST[`v_${id}_${k}`] = say(l.who === 'narr' ? NARR : UNC, (l.who === 'narr' ? MOOD[l.m] || '' : /\?\?/.test(l.t) ? '[indignant] ' : id === 'gone' ? '[quiet, uneasy] ' : '') + clean(l.t)); });
  { const i3 = src.indexOf('const STORY_HI = {'), j3 = src.indexOf('\n  };', i3), STORY_HI = new Function('return ' + src.slice(i3 + 'const STORY_HI = '.length, j3 + 4))(); // the story in Hindi: both voices
    for (const id in STORY_HI) STORY_HI[id].forEach((r, k) => { const l = SCENES[id][k]; if (r && l.who !== 'sys') LIST[`hi_v_${id}_${k}`] = { voice: l.who === 'narr' ? NARR_HI : UNC_HI, text: r[1], model: 'eleven_v4' }; }); }
  for (const id in SCENES) SCENES[id].forEach((l, k) => { if (l.who === 'narr') { const text = (MOOD[l.m] || '') + clean(l.t); LIST[`uk_v_${id}_${k}`] = { voice: NARR_UK, text, model: 'eleven_v4' }; LIST[`in_v_${id}_${k}`] = { voice: NARR_IN, text, model: 'eleven_v4' }; } });
}
const post = async (url, body) => {
  const r = await fetch(url, { method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
  return Buffer.from(await r.arrayBuffer());
};
(async () => {
  if (!KEY) throw new Error('ELEVENLABS_API_KEY is not set: run with node --env-file=.env');
  if (process.argv[2] === '--json') { console.log(JSON.stringify(Object.fromEntries(Object.entries(LIST).filter(([, it]) => it.voice).map(([n, it]) => [n, it.text])))); return; } // the script, for scripts/hear.js
  if (process.argv[2] === '--dry') { let n = 0, c = 0; for (const [name, it] of Object.entries(LIST)) if (!fs.existsSync(path.join(OUT, name + '.ogg'))) { n++; c += it.voice ? it.text.length : it.sec * 40; if (it.voice) console.log(name.padEnd(12), it.text); } console.log(`${n} to make, about ${Math.round(c)} credits`); return; }
  if (process.argv[2] === '--board') { // soundboard.html: every clip with a play button, for listening checks
    const esc = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;'), rows = Object.entries(LIST).filter(([n]) => fs.existsSync(path.join(OUT, n + '.ogg')))
      .map(([n, it]) => `<div class="r"><code>${n}</code><audio controls preload="none" src="www/sfx/${n}.ogg"></audio><span>${it.voice ? (it.voice === NARR ? 'NARRATOR: ' : 'UNC: ') : 'SOUND: '}${esc(it.text)}</span></div>`);
    fs.writeFileSync(path.join(__dirname, '..', 'soundboard.html'), `<!doctype html><meta charset="utf-8"><title>Trust Issues sounds</title><style>body{font:15px system-ui;background:#14151a;color:#eee;max-width:980px;margin:24px auto;padding:0 16px}div.r{display:grid;grid-template-columns:110px 300px 1fr;gap:12px;align-items:center;padding:4px 0;border-bottom:1px solid #2a2c35}code{color:#9be36b}audio{height:32px;width:300px}</style><h1>Trust Issues: every recorded sound</h1><p>Names starting v_ are story scenes, n_ the narrator, u_ the unc, d_ deaths, s_ stream reactions. Tell me the names that sound wrong and only those get remade.</p>${rows.join('\n')}`);
    console.log(rows.length, 'clips on the board'); return;
  }
  const only = process.argv.slice(2), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ti-snd-')); let spent = 0, made = 0;
  for (const [name, it] of Object.entries(LIST)) {
    const out = path.join(OUT, name + '.ogg');
    if (only.length ? !only.includes(name) : fs.existsSync(out)) continue;
    try {
      const raw = it.voice
        ? await post(`https://api.elevenlabs.io/v1/text-to-speech/${it.voice}?output_format=mp3_44100_128`, { text: it.text, model_id: it.model || 'eleven_v4' })
        : await post('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', { text: it.text, duration_seconds: it.sec, prompt_influence: 0.55, model_id: 'eleven_text_to_sound_v3' });
      spent += it.voice ? it.text.length : Math.round(it.sec * 40);
      const mp3 = path.join(tmp, name + '.mp3'), wav = path.join(tmp, name + '.wav'); fs.writeFileSync(mp3, raw);
      // trim the silence at both ends, then lift the peak to -2 dB so every clip sits at a known level (the game sets the mix)
      const trim = 'silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.01,areverse,silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.04,areverse';
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', mp3, '-af', trim, '-ac', '1', '-ar', '44100', wav]);
      const info = spawnSync('ffmpeg', ['-v', 'info', '-i', wav, '-af', 'volumedetect', '-f', 'null', '-'], { encoding: 'utf8' }).stderr; // ffmpeg reports on stderr
      const m = /max_volume: (-?[\d.]+) dB/.exec(info), gain = m ? Math.min(24, -2 - +m[1]) : 0;
      execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', wav, '-af', `volume=${gain.toFixed(1)}dB,afade=t=in:d=0.004`, '-c:a', 'libvorbis', '-q:a', '3', out]);
      made++; console.log('ok', name.padEnd(10), (fs.statSync(out).size / 1024).toFixed(0).padStart(3) + ' KB', `gain ${gain.toFixed(1)} dB`);
    } catch (e) { console.log('FAIL', name, String(e.message).slice(0, 200)); }
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`made ${made} clips, about ${spent} credits`);
})();
