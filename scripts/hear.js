// Listening check without ears: transcribes clips with ElevenLabs speech-to-text and compares them with the words they were
// made from. node --env-file=.env scripts/hear.js [prefix]   (prints the clips whose transcript drifts from the script)
'use strict';
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const DIR = path.join(__dirname, '..', 'www', 'sfx'), KEY = process.env.ELEVENLABS_API_KEY, pre = process.argv[2] || '';
const want = JSON.parse(execFileSync('node', [path.join(__dirname, 'sounds.js'), '--json'], { encoding: 'utf8', env: { ...process.env, ELEVENLABS_API_KEY: KEY || 'x' } }));
const words = t => t.toLowerCase().replace(/\[[^\]]*\]/g, ' ').replace(/[^a-z0-9ऀ-ॿ ]+/g, ' ').split(/\s+/).filter(Boolean);
(async () => {
  for (const [name, text] of Object.entries(want)) {
    const f = path.join(DIR, name + '.ogg'); if (!name.startsWith(pre) || !fs.existsSync(f)) continue;
    const fd = new FormData(); fd.append('model_id', 'scribe_v1'); fd.append('file', new Blob([fs.readFileSync(f)]), name + '.ogg');
    const r = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': KEY }, body: fd }), d = await r.json();
    const a = words(text), b = words(d.text || ''), hit = a.filter(w => b.includes(w)).length, score = a.length ? hit / a.length : 1;
    if (score < 0.8 || b.length > a.length + 4) console.log(`${name.padEnd(12)} ${(score * 100).toFixed(0).padStart(3)}%  want: ${text}\n${' '.repeat(18)}heard: ${d.text || JSON.stringify(d).slice(0, 120)}`);
  }
  console.log('checked');
})();
