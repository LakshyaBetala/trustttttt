// Every recorded clip in one table, for placing lines by hand: what is on screen, how it is acted, how long it runs, when it plays.
//   node scripts/catalog.js   ->  memes/catalog.csv (opens in Excel; the last column is yours) and catalog.html (play each clip)
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync, spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..'), SFX = path.join(ROOT, 'www', 'sfx');
const LIST = JSON.parse(execFileSync(process.execPath, [path.join(__dirname, 'sounds.js'), '--list'], { encoding: 'utf8', maxBuffer: 1 << 26 }));
const src = fs.readFileSync(path.join(ROOT, 'www', 'game.js'), 'utf8');
const grab = n => { const i = src.indexOf('const ' + n + ' = {'), j = src.indexOf('\n  };', i); return new Function('return ' + src.slice(i + n.length + 9, j + 4))(); };
const LINES = grab('LINES'), PACKS = grab('PACKS');
const VOICE = { TX3LPaxmHKxFdv7VOQHJ: 'Narrator US (Liam)', '2mltbVQP21Fq8XgIfRQJ': 'Narrator UK (Axell)', nwj0s2LU9bDWRKND5yzA: 'Narrator India English (Bunty)', '7b9mYhmnp0y2qSH1FnBL': 'Narrator India Hindi (Bunty Funny)', iP95p4xoKVk53GoZ742B: 'Unc US (Chris)', zT03pEAEi0VHKciJODfn: 'Unc Hindi (Raju)' };
const HU = { hu1: '3rd death on a level', hu2: '3rd or 5th death on a level', hu3: '3rd or 5th death on a level', hu4: '10th death in a world', hu5: '41st death in a world: RANK J JOKER card + clown sting', hu6: '40th death in a world', hu7: '60th and 100th death in a world', hu8: '6th, 11th or 14th death on a level', hu9: '6th, 11th or 14th death on a level', hu10: '8th, 6th, 11th or 14th death on a level', hu11: '18th death in a world wearing a bought skin', hu12: 'a death right after a crash-out (many deaths fast)', hu13: '5th death on a level', hu14: '8th death on a level', hu15: '2nd death on a level', hu16: '4th death on a level', hu17: '7th death on a level' };
const ADV = { adv1: 'fake-door level: "take LEFT" (truth or lie, fixed per player), 1.6 s after start, 1st try then every 3rd death', adv2: 'fake-door level: "take RIGHT" (same rule)', adv3: 'you died at the fake door after he LIED', adv4: 'you died at the fake door after he told the TRUTH', adv5: 'within 3 tiles of a button, every 3rd death on the level', adv6: 'within 3 tiles of a button, every 3rd death on the level', adv7: 'standing still on a level with 4+ deaths: "the game has a bug"' };
function where(name) {
  const k = name.replace(/^(en|uk|hi|in)_/, '');
  let m;
  if ((m = /^g_(hu\d+)$/.exec(k))) return 'PERSONAL ROAST: ' + HU[m[1]] + ' (once per world, only after 9 s of quiet)';
  if ((m = /^g_(adv\d+)$/.exec(k))) return 'TRUST ADVICE: ' + ADV[m[1]];
  if (/^g_tilt/.test(k)) return 'TILT (about to quit): 6 deaths in 90 s / dying within 2 s / dying earlier than your best / stuck. Also: frozen after a death, 5 s on the restart screen. Max one per 75 s, each once per world';
  if (/^g_out/.test(k)) return 'COMPARISON: deaths 9, 12, 16, then every 3rd from 18 on one level, and world deaths 25 and 33. Once per world, order shuffled per player';
  if (/^g_afk/.test(k)) return 'AFK: standing still 20 s or more (so ja bhai first), one per world';
  if (/^g_jump/.test(k)) return 'JUMP GASLIGHT: walking toward a spot you died before (70-200 px ahead), 2+ deaths on the level';
  if (/^g_win/.test(k)) return 'WIN DENIAL: clearing a level after 4+ deaths on it, once per world';
  if (/^g_quit/.test(k)) return 'QUIT DARE: pressing MAIN MENU after 8+ deaths this session';
  if (/^ri_t\d/.test(k)) return 'TRENDING MEME (India): 1st of every 4 voiced deaths (order t, m, m, roast); never twice per world';
  if (/^ri_m\d/.test(k)) return 'CLASSIC MEME (India): 2nd and 3rd of every 4 voiced deaths; never twice per world';
  if (/^ri_idle/.test(k)) return 'IDLE (India): standing still at 6 s, 20 s, then every 30 s';
  if (/^ri_gap/.test(k)) return 'GAP (India): playing with 25 s of silence, once per attempt';
  if (/^ri_rep/.test(k)) return 'SAME TRAP 3+ times in a row (India)';
  if ((m = /^ri_([a-z]+)\d/.exec(k))) return 'TRAP ROAST (India): 4th of every 4 voiced deaths, a death by ' + m[1];
  if (/^c_/.test(k)) return 'FIRST KILL by this trap kind (once per session)';
  if (/^k_/.test(k)) return 'THE CLIMB (towers): ' + k.slice(2).replace(/\d+$/, '');
  if (/^v_|^hi_v_|^uk_v_/.test(name)) return 'STORY scene: ' + name.replace(/^(hi_|uk_)?v_/, '').replace(/_(\d+)$/, ', line $1');
  if (/^n_l/.test(k)) return 'narrator laugh, under reactions';
  if (/^u_/.test(k)) return 'the unc (player character) grunts and complaints';
  if (/^d_/.test(k)) return 'DEATH SOUND: ' + k.slice(2);
  if (/^p_/.test(k)) return 'PROP / TRAP SOUND: ' + k.slice(2);
  if (/^s_/.test(k)) return 'STREAM REACTION sound: ' + k.slice(2);
  if (/^mu_/.test(k)) return 'TROLL MUSIC sting (a few seconds under a death line): ' + k.slice(3);
  return 'line pool "' + k.replace(/\d+$/, '') + '"';
}
function bubble(name) {
  const lang = name.slice(0, 2), k = name.slice(3);
  if (lang === 'en') return LINES[k] && LINES[k][0];
  if (lang === 'uk') return ((PACKS.uk[k] || LINES[k]) || [])[0];
  if (lang === 'hi') return (PACKS.hi[k] || (LINES[k] && [LINES[k][2]]) || [])[0];
  if (lang === 'in') return (PACKS.in[k] || LINES[k] || [])[0];
}
const dur = f => { const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }); return (+r.stdout || 0).toFixed(1); };
const rows = [];
for (const [name, it] of Object.entries(LIST)) {
  const file = path.join(SFX, name + '.ogg'); if (!fs.existsSync(file)) continue;
  const tags = it.voice ? (it.text.match(/\[[^\]]*\]/g) || []).join(' ') : '', words = it.voice ? it.text.replace(/\[[^\]]*\]\s*/g, '').trim() : it.text;
  rows.push({ clip: name, lang: { en: 'US', uk: 'UK', hi: 'India (Hindi)', in: 'India (English)' }[name.slice(0, 2)] || 'all', who: it.voice ? VOICE[it.voice] || it.voice : 'sound effect', where: where(name), screen: (it.voice && bubble(name)) || '', tone: tags, words, sec: dur(file) });
}
const ORDER = ['PERSONAL', 'COMPARISON', 'AFK', 'TILT', 'TRUST', 'JUMP', 'WIN', 'QUIT', 'TRENDING', 'CLASSIC', 'TRAP ROAST', 'SAME', 'IDLE', 'GAP', 'FIRST', 'THE CLIMB', 'line pool', 'STORY', 'TROLL', 'DEATH', 'PROP', 'STREAM'];
const rank = r => { const i = ORDER.findIndex(o => r.where.startsWith(o)); return i < 0 ? 99 : i; };
rows.sort((a, b) => rank(a) - rank(b) || a.clip.slice(3).localeCompare(b.clip.slice(3), 'en', { numeric: true }) || a.clip.localeCompare(b.clip));
const COLS = ['clip', 'lang', 'who', 'where', 'screen', 'tone', 'words', 'sec'], HEAD = ['Clip file (www/sfx/…ogg)', 'Language', 'Voice', 'When it plays now', 'On screen', 'Voice direction (tone)', 'Spoken words', 'Length (s)', 'Your placement'];
const csv = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
fs.writeFileSync(path.join(ROOT, 'memes', 'catalog.csv'), '﻿' + [HEAD.map(csv).join(','), ...rows.map(r => [...COLS.map(c => csv(r[c])), '""'].join(','))].join('\r\n'));
const esc = t => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const RULES = `<h2>Timing rules (game.js)</h2><ul>
<li>A voiced death line needs 9 s of quiet since he last spoke; otherwise that death gets his face and bubble only. Exceptions: tilt, Joker, the fake-door reply, and death 15 in a world.</li>
<li>India death order repeats: trending meme, classic, classic, trap roast. US/UK: trap roast pool. A meme never repeats inside one world.</li>
<li>Standing still: lines at 6 s and 20 s, then every 30 s (elevator music under the 20 s one). AFK lines from 20 s.</li>
<li>Playing in silence: one gap line after 25 s, once per attempt.</li>
<li>Tilt lines: at most one per 75 s. Personal lines and comparisons: each once per world.</li>
<li>World grade: S up to 10 deaths, A 20, B 30, C 40, J (Joker) above 40.</li></ul>`;
fs.writeFileSync(path.join(ROOT, 'catalog.html'), `<!doctype html><meta charset="utf-8"><title>Trust Issues: every line and sound</title><style>body{font:14px system-ui;background:#14151a;color:#eee;margin:20px}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #2a2c35;padding:5px;vertical-align:top;text-align:left}th{position:sticky;top:0;background:#1d1f27}code{color:#9be36b}.t{color:#f0b86e}audio{height:28px;width:200px}input{width:100%;padding:6px;font-size:15px;margin:8px 0}</style>
<h1>Trust Issues: every line and sound (${rows.length} clips)</h1>${RULES}<input id=q placeholder="filter: type a clip name, a word, US, India, TRENDING, COMPARISON…" oninput="for(const r of document.querySelectorAll('tbody tr'))r.hidden=!r.textContent.toLowerCase().includes(this.value.toLowerCase())">
<table><thead><tr><th>Clip</th><th>Play</th><th>Lang</th><th>When it plays now</th><th>On screen</th><th>Tone</th><th>Spoken</th><th>s</th></tr></thead><tbody>
${rows.map(r => `<tr><td><code>${r.clip}</code></td><td><audio controls preload=none src="www/sfx/${r.clip}.ogg"></audio></td><td>${r.lang}</td><td>${esc(r.where)}</td><td>${esc(r.screen)}</td><td class=t>${esc(r.tone)}</td><td>${esc(r.words)}</td><td>${r.sec}</td></tr>`).join('\n')}</tbody></table>`);
console.log(rows.length, 'clips -> memes/catalog.csv, catalog.html');
