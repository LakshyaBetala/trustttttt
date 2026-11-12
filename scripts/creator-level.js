// A level with a creator's name on it, for outreach: node scripts/creator-level.js "Name" ["his opening line, 80 characters at most"] [host]
// Prints the share code (paste it under FRIEND'S CODE in the game) and, when a host is given, a link that opens the web build
// straight into the level (https://<host>/?c=<code>). The layout is always the same one, proven beatable (test/climb.test.js):
// a door right at the start that is fake, hidden spikes, a crumbling bridge, and an exit that sends the real door back to spawn.
'use strict';
const C = require('../www/custom.js');
function creatorLevel(name, say) {
  const g = C.blank().map(r => r.split('')), put = (x, y, c) => { g[y][x] = c; };
  put(2, 12, 'P'); put(4, 12, 'R'); put(7, 12, 'o'); put(16, 12, '!'); put(17, 12, '!');
  for (const x of [21, 22, 23]) { for (let y = 13; y < C.ROWS; y++) put(x, y, '.'); put(x, 13, 'C'); }
  put(28, 12, 'r');
  const custom = { v: 1, title: String(name).slice(0, 24), say: (say || `made for ${name}. the first door is real. trust me bro.`).slice(0, 80), rows: g.map(r => r.join('')) };
  const v = C.validate(custom.rows); if (!v.ok) throw new Error(v.errors.join(' '));
  return custom;
}
module.exports = creatorLevel;
if (require.main === module) {
  const [name, say, host] = process.argv.slice(2);
  if (!name) { console.error('usage: node scripts/creator-level.js "Name" ["opening line"] [host]'); process.exit(1); }
  const code = C.encode(creatorLevel(name, say));
  console.log(code); if (host) console.log(`https://${host.replace(/^https?:\/\//, '').replace(/\/$/, '')}/?c=${encodeURIComponent(code)}`);
}
