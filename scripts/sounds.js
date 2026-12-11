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
// How each story line is acted, in every language (the scene's own mood tag is the fallback).
const DIR = {"intro": {"0": "annoyed", "1": "tired, groaning", "2": "pleasantly surprised", "4": "hyped, shouting", "5": "amused", "6": "game-show announcer", "7": "indignant", "8": "laughing", "9": "confused", "10": "casual", "11": "sheepish", "12": "panicking", "13": "smug", "14": "bitter", "15": "laughing", "16": "smooth", "17": "confused", "18": "shocked", "19": "exasperated", "20": "proud", "21": "amused", "22": "serious", "23": "casual", "24": "confused", "25": "matter-of-fact", "26": "laughing", "27": "realising", "28": "exasperated"}, "gone": {"0": "hesitant", "1": "quiet, uneasy", "2": "quiet, uneasy", "3": "quiet, uneasy"}, "enter": {"0": "quiet, relieved", "2": "sinister", "3": "flat", "4": "defensive", "5": "annoyed", "6": "firm", "7": "menacing"}, "end": {"0": "panicking", "1": "defeated", "2": "firm", "4": "relieved", "5": "confused", "7": "laughing, ecstatic", "8": "calm", "9": "smug", "10": "panicking", "11": "smug", "12": "nervous", "14": "unsure", "15": "desperate", "16": "deadpan"}};
// English words inside Hindi lines, spelled the way they sound, so the Hindi voices never misread one ("saw" came out as सौ, a hundred;
// "speedrunner" as Spider-Man). Longer phrases first. The bubbles on screen keep the usual spelling.
const HI_SAY = [["candy crash", "कैंडी क्रैश"], ["subway surfurs", "सबवे सर्फ़र्स"], ["temple rum", "टेंपल रम"], ["talking tim", "टॉकिंग टिम"], ["flappy bard", "फ़्लैपी बार्ड"], ["angry birbs", "एंग्री बर्ब्स"], ["ludo kang", "लूडो कैंग"], ["second hand embarrassment", "सेकंड हैंड एम्बैरेसमेंट"], ["must game", "मस्ट गेम"], ["suggestion", "सजेशन"], ["cartoon", "कार्टून"], ["calculator", "कैलकुलेटर"], ["cousin", "कज़िन"], ["gadget", "गैजेट"], ["smart move", "स्मार्ट मूव"], ["doremon", "डोरेमॉन"], ["candy crush", "कैंडी क्रश"], ["baby shark", "बेबी शार्क"], ["pay grade", "पे ग्रेड"], ["subway surfers", "सबवे सर्फ़र्स"], ["temple run", "टेंपल रन"], ["pogo", "पोगो"], ["ludo", "लूडो"], ["dice", "डाइस"], ["train", "ट्रेन"], ["delete", "डिलीट"], ["app", "ऐप"], ["bro", "ब्रो"], ["welcome to my game", "वेलकम टू माय गेम"], ["welcome to your game", "वेलकम टू योर गेम"], ["welcome to the climb", "वेलकम टू द क्लाइम्ब"], ["we are so back", "वी आर सो बैक"], ["all-time high", "ऑल-टाइम हाई"], ["skincare routine", "स्किनकेयर रूटीन"], ["energy drink", "एनर्जी ड्रिंक"], ["flash games", "फ़्लैश गेम्स"], ["insta live", "इंस्टा लाइव"], ["ring light", "रिंग लाइट"], ["trust me", "ट्रस्ट मी"], ["last words", "लास्ट वर्ड्स"], ["viewer count", "व्यूअर काउंट"], ["skill issue", "स्किल इश्यू"], ["say less", "से लेस"], ["no cap", "नो कैप"], ["canon event", "कैनन इवेंट"], ["crash out", "क्रैश आउट"], ["aura farming", "ऑरा फ़ार्मिंग"], ["first try", "फ़र्स्ट ट्राई"], ["well done", "वेल डन"], ["double rinse", "डबल रिंस"], ["so beautiful", "सो ब्यूटीफ़ुल"], ["so elegant", "सो एलिगेंट"], ["floor is lava", "फ़्लोर इज़ लावा"], ["six, seven", "सिक्स, सेवन"], ["landlord", "लैंडलॉर्ड"], ["wi-fi", "वाई-फ़ाई"], ["password", "पासवर्ड"], ["change", "चेंज"], ["rent", "रेंट"], ["free", "फ़्री"], ["games", "गेम्स"], ["game", "गेम"], ["click", "क्लिक"], ["hoodie", "हुडी"], ["minimum", "मिनिमम"], ["proper", "प्रॉपर"], ["uncle", "अंकल"], ["phone", "फ़ोन"], ["stream", "स्ट्रीम"], ["bot", "बॉट"], ["viral", "वायरल"], ["advance", "एडवांस"], ["sorry", "सॉरी"], ["tiles", "टाइल्स"], ["tile", "टाइल"], ["world", "वर्ल्ड"], ["checkpoint", "चेकपॉइंट"], ["tips", "टिप्स"], ["trust", "ट्रस्ट"], ["crypto", "क्रिप्टो"], ["move", "मूव"], ["aura", "ऑरा"], ["iconic", "आइकॉनिक"], ["full", "फ़ुल"], ["behaviour", "बिहेवियर"], ["tension", "टेंशन"], ["fair", "फ़ेयर"], ["scene", "सीन"], ["clip", "क्लिप"], ["last", "लास्ट"], ["deal", "डील"], ["clear", "क्लियर"], ["number", "नंबर"], ["start", "स्टार्ट"], ["vibe", "वाइब"], ["marks", "मार्क्स"], ["death", "डेथ"], ["level", "लेवल"], ["skins", "स्किन्स"], ["zero", "ज़ीरो"], ["shop", "शॉप"], ["score", "स्कोर"], ["miss", "मिस"], ["regroup", "रीग्रुप"], ["player", "प्लेयर"], ["side", "साइड"], ["touch", "टच"], ["trap", "ट्रैप"], ["concrete", "कंक्रीट"], ["narrator", "नैरेटर"], ["exit", "एग्ज़िट"], ["second", "सेकंड"], ["use", "यूज़"], ["hello", "हैलो"], ["hi", "हाय"], ["ad", "ऐड"], ["saw", "सॉ"], ["ball", "बॉल"], ["bonk", "बोंक"], ["spikes", "स्पाइक्स"], ["beam", "बीम"], ["safe", "सेफ़"], ["lava", "लावा"], ["out", "आउट"], ["sniped", "स्नाइप्ड"], ["gravity", "ग्रैविटी"], ["check", "चेक"], ["ratio", "रेशियो"], ["pattern", "पैटर्न"], ["farm", "फ़ार्म"], ["hint", "हिंट"], ["screen", "स्क्रीन"], ["easy", "ईज़ी"], ["uninstall", "अनइंस्टॉल"], ["strategy", "स्ट्रैटेजी"], ["same", "सेम"], ["respawn", "रीस्पॉन"], ["speedrun", "स्पीडरन"], ["respect", "रिस्पेक्ट"], ["load", "लोड"], ["clean", "क्लीन"], ["coaching", "कोचिंग"], ["finally", "फ़ाइनली"], ["tutorial", "ट्यूटोरियल"], ["jump", "जंप"], ["chopped", "चॉप्ड"], ["cooked", "कुक्ड"], ["delulu", "डेलुलु"], ["glaze", "ग्लेज़"], ["best", "बेस्ट"], ["negative", "नेगेटिव"], ["tower", "टावर"], ["lobby", "लॉबी"], ["idea", "आइडिया"], ["ledge", "लेज"], ["control", "कंट्रोल"], ["late", "लेट"], ["permanently", "पर्मानेंटली"], ["line", "लाइन"], ["hang", "हैंग"], ["words", "वर्ड्स"], ["hit", "हिट"], ["simple", "सिंपल"], ["climb", "क्लाइम्ब"], ["wow", "वाओ"], ["one", "वन"], ["two", "टू"], ["three", "थ्री"], ["four", "फ़ोर"], ["five", "फ़ाइव"], ["icicle", "आइसिकल"], ["exit", "एग्ज़िट"], ["seven", "सेवन"], ["six", "सिक्स"]];
const hiSay = text => text.split(/(\[[^\]]*\])/).map(part => (part[0] === '[' ? part : HI_SAY.reduce((s, [en, hi]) => s.replace(new RegExp('(^|[^A-Za-z])' + en.replace(/[-]/g, '[- ]') + '(?![A-Za-z])', 'gi'), '$1' + hi), part))).join('');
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
  // props, 2026-11-28: every new trap has its own voice
  p_fakedeath: fx(1.4, 'Video game death sting: a heavy cartoon fail thud and a sad trombone note that is suddenly cut off by a quick vinyl record scratch'),
  p_charge: fx(0.8, 'A short low mechanical servo turning, then a soft deep electric hum swelling briefly, warm, no high whine, no beeps'),
  p_flutter: fx(1.0, 'A small flock of city pigeons taking off at once, frantic wing flaps and a couple of startled coos, close up, no music'),
  p_bonk: fx(0.7, 'Cartoon garden rake handle smacking someone in the face, a wooden whoosh then a loud hollow BONK with a short comedic wobble'),
  p_boing: fx(0.5, 'A football bouncing hard on concrete, one punchy rubbery thump with a slight boing, close'),
  p_ding: fx(0.6, 'A soft muted marimba notification note, single, warm and low-pitched, short decay, not bright'),
  p_sizzle: fx(0.6, 'Hot metal grill sizzle, a short burst of searing hiss like a steak hitting the grill'),
  p_fanfare: fx(1.6, 'Short triumphant video game level complete fanfare with confetti pops, then a sudden vinyl record scratch cutting it off'),
  p_spray: fx(0.9, 'Lawn sprinkler starting up, a sputter then a strong pressurised water spray hiss, outdoors'),
  p_ignite: fx(0.8, 'Gas flame jet igniting from a floor vent, a sharp whoomp then a roaring burner flame, punchy'),
  p_msgpop: fx(0.5, 'A very soft, warm, low bubble blip, like a gentle water droplet, quiet and round, no high frequencies, very short'),
  p_unsend: fx(0.5, 'A soft airy whoosh that fades out quickly, gentle and low, like a page sliding away, no hiss, short'),
  p_meow: fx(0.8, 'A single short annoyed cat meow, close, no music'), p_moo: fx(1.2, 'A single loud cow moo, short, outdoors, no music'), p_beep: fx(0.8, 'A robot vacuum cleaner chirping a cheerful beep boop, short, no music'), p_squeak: fx(0.7, 'A small squirrel chittering squeak, short, no music'),
  p_shadow: fx(1.0, 'Dark shadow clone appearing, a reversed reverb swell into a low distorted whisper hit, eerie and short'),
  p_lagspike: fx(0.8, 'Internet lag glitch, digital stutter with buffer skipping and a harsh bitcrushed freeze, video game'),
  d_flat: fx(0.8, 'Massive stone block slamming down, deep heavy thud with a comedic cartoon squash splat'),
  d_glitch: fx(0.7, 'Digital glitch, corrupted video stutter and error buzz, short, harsh'),
  // the stream reacts
  s_airhorn: fx(1.2, 'Triple air horn blast, hype stream celebration, bright and loud'),
  s_scratch: fx(0.7, 'Vinyl record scratch, abrupt comedic stop'),
  s_ooh: fx(1.5, 'Small live crowd reacting "ohhhh" in sympathy and disbelief at a near miss'),
  s_cheer: fx(2.0, 'Small crowd erupting in cheering and applause, excited whoops, short'),
  // v2.64: India roast stings (one in two India deaths)
  s_tabla: fx(0.9, 'Comedic tabla rimshot, two quick tabla hits then a bright cymbal splash, like a joke punchline, dry studio, no music after'),
  s_boom: fx(1.2, 'One deep cinematic bass boom hit with a short reverb tail, dramatic comedy reaction sound, nothing else'),
  s_shankh: fx(1.4, 'A single dramatic conch shell horn blast, short and loud, overly serious comedic reaction, outdoors'),
  s_sadtune: fx(1.6, 'A short sad descending shehnai phrase of three notes, comically mournful, like a failure sting, solo instrument'),
  // troll music: a few seconds under a death line (trollMusic in game.js); mu_wait when he stands still
  mu_soap: fx(3, 'Indian TV serial drama sting: three loud dramatic orchestral hits with a whoosh zoom, over the top, comedic, instrumental, ends clean'),
  mu_brass: fx(2.5, 'Sad trombone wah wah wah waaah, comedic failure, solo brass, ends clean'),
  mu_shehnai: fx(3, 'Comically mournful solo shehnai phrase, slow and weepy, over the top, Indian wedding instrument, ends clean'),
  mu_edm: fx(3, 'EDM build up that drops into a single sad deflated synth fart note, comedic fail, ends clean'),
  mu_violin: fx(3, 'Tiny sarcastic violin playing a short sad weepy melody, comedic, solo, ends clean'),
  mu_villain: fx(3, 'Old Bollywood villain entry music: dramatic brass stab and evil organ sting, comedic, instrumental, ends clean'),
  mu_phonk: fx(3, 'Short phonk drop: hard cowbell melody and distorted 808 bass, meme edit style, instrumental, ends clean'),
  mu_piano: fx(3, 'Dramatic sad piano chord then a slow comedic descending run, soap opera tragedy, ends clean'),
  mu_joker: fx(3, 'Circus clown fanfare: honking clown horn, kazoo and a cymbal crash, mocking, comedic, short, ends clean'),
  mu_wait: fx(3, 'Elevator waiting music, cheesy bossa nova jingle, short loop phrase, comedic, ends clean'),
  s_crt: fx(1.0, 'Old CRT television powering off, high-pitched whine collapsing into a soft static pop'),
};
// the narrator's gameplay lines, read from game.js LINES: [bubble, performance] per language -> en_<key>, hi_<key>
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'www', 'game.js'), 'utf8'), i = src.indexOf('const LINES = {'), j = src.indexOf('\n  };', i);
  const LINES = new Function('return ' + src.slice(i + 'const LINES = '.length, j + 4))();
  const i2 = src.indexOf('const PACKS = {'), j2 = src.indexOf('\n  };', i2), PACKS = new Function('return ' + src.slice(i2 + 'const PACKS = '.length, j2 + 4))();
  // India plays each line in one of his two tongues (game.js hiKey: the same rule), so only that clip is made
  const hiKey = k => (PACKS.hi[k] && !PACKS.in[k]) || (!(PACKS.in[k] && !PACKS.hi[k]) && (k.length * 7 + k.charCodeAt(0) + k.charCodeAt(k.length - 1)) % 5 < 3);
  for (const k in LINES) {
    LIST['en_' + k] = { voice: NARR, text: LINES[k][1], model: 'eleven_v4' }; LIST['uk_' + k] = { voice: NARR_UK, text: (PACKS.uk[k] || LINES[k])[1], model: 'eleven_v4' };
    if (hiKey(k)) LIST['hi_' + k] = { voice: NARR_HI, text: hiSay(PACKS.hi[k] ? PACKS.hi[k][1] : LINES[k][3]), model: 'eleven_v4', lively: true }; else LIST['in_' + k] = { voice: NARR_IN, text: (PACKS.in[k] || LINES[k])[1], model: 'eleven_v4' };
  }
  // India's own lines (not in LINES: the v2.60 death roasts and memes), voiced only in India's voices
  for (const k in PACKS.in) if (!LINES[k]) LIST['in_' + k] = { voice: NARR_IN, text: PACKS.in[k][1], model: 'eleven_v4' };
  for (const k in PACKS.hi) if (!LINES[k] && !PACKS.in[k]) LIST['hi_' + k] = { voice: NARR_HI, text: hiSay(PACKS.hi[k][1]), model: 'eleven_v4', lively: true };
}
// the story scenes, read straight from game.js so the voice always says what the screen says (v_<scene>_<line>)
{
  const src = fs.readFileSync(path.join(__dirname, '..', 'www', 'game.js'), 'utf8'), i = src.indexOf('const SCENES = {'), j = src.indexOf('\n  };', i);
  const SCENES = new Function('return ' + src.slice(i + 'const SCENES = '.length, j + 4))();
  const clean = t => t.replace(/\*tap\*/g, '').replace(/[\u{1F300}-\u{1FAFF}]/gu, '').replace(/narr8r/g, 'narrator').replace(/24\/7/g, 'twenty-four seven').replace(/UNC{2,}!*/g, 'UNC!').replace(/OMG/g, 'Oh my GOD,').replace(/ = /g, ' means ').replace(/\birl\b/g, 'I-R-L').replace(/…/g, '...').replace(/\s+/g, ' ').trim();
  const MOOD = { laugh: '[laughing] ', shock: '[shocked] ', sus: '[exasperated] ' };
  const dirOf = (id, k, l) => (DIR[id] && DIR[id][k] ? '[' + DIR[id][k] + '] ' : MOOD[l.m] || '');
  for (const id in SCENES) SCENES[id].forEach((l, k) => { if (l.who !== 'sys') LIST[`v_${id}_${k}`] = { voice: l.who === 'narr' ? NARR : UNC, text: dirOf(id, k, l) + clean(l.t), model: 'eleven_v4', lively: true }; });
  { const i3 = src.indexOf('const STORY_HI = {'), j3 = src.indexOf('\n  };', i3), STORY_HI = new Function('return ' + src.slice(i3 + 'const STORY_HI = '.length, j3 + 4))(); // the story in Hindi: both voices
    for (const id in STORY_HI) STORY_HI[id].forEach((r, k) => { const l = SCENES[id][k]; if (r && l.who !== 'sys') LIST[`hi_v_${id}_${k}`] = { voice: l.who === 'narr' ? NARR_HI : UNC_HI, text: (DIR[id] && DIR[id][k] ? '[' + DIR[id][k] + '] ' : '') + hiSay(r[1].replace(/^\[[^\]]*\]\s*/, '')), model: 'eleven_v4', lively: true }; }); }
  const i4 = src.indexOf('const STORY_UK = {'), j4 = src.indexOf('\n  };', i4), STORY_UK = new Function('return ' + src.slice(i4 + 'const STORY_UK = '.length, j4 + 4))();
  for (const id in SCENES) SCENES[id].forEach((l, k) => { if (l.who === 'narr') { const text = dirOf(id, k, l) + clean((STORY_UK[id] || {})[k] || l.t); LIST[`uk_v_${id}_${k}`] = { voice: NARR_UK, text, model: 'eleven_v4', lively: true }; } });
}
const post = async (url, body) => {
  const r = await fetch(url, { method: 'POST', headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 200)}`);
  return Buffer.from(await r.arrayBuffer());
};
(async () => {
  const inI = process.argv.indexOf('--in'), IN = inI > 0 ? process.argv.splice(inI, 2)[1] : ''; // --in <folder>: finish takes recorded elsewhere (the ElevenLabs connector), named <clip>.mp3; nothing is bought
  if (!KEY && !IN && process.argv[2] !== '--dry' && process.argv[2] !== '--todo' && process.argv[2] !== '--list') throw new Error('ELEVENLABS_API_KEY is not set: run with node --env-file=.env');
  if (process.argv[2] === '--list') { console.log(JSON.stringify(LIST)); return; } // everything, for scripts/catalog.js
  if (process.argv[2] === '--json') { console.log(JSON.stringify(Object.fromEntries(Object.entries(LIST).filter(([, it]) => it.voice).map(([n, it]) => [n, it.text])))); return; } // the script, for scripts/hear.js
  if (process.argv[2] === '--todo') { console.log(JSON.stringify(Object.entries(LIST).filter(([n]) => !fs.existsSync(path.join(OUT, n + '.ogg'))).map(([clip, it]) => ({ clip, ...it })), null, 1)); return; } // the missing clips, with voice id, model and words, for the connector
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
    if (IN && !fs.existsSync(path.join(IN, name + '.mp3'))) continue;
    try {
      const raw = IN ? fs.readFileSync(path.join(IN, name + '.mp3')) : it.voice
        ? await post(`https://api.elevenlabs.io/v1/text-to-speech/${it.voice}?output_format=mp3_44100_128`, { text: it.text, model_id: it.model || 'eleven_v4', ...(it.lively ? { voice_settings: { stability: 0.4 } } : {}) }) // lively: a looser, more acted read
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
