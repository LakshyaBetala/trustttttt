# Landing page for v2.35: the hero is a stream (real gameplay + the narrator's webcam), new screenshots, honest money copy. Run once.
import io, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
def ed(p, pairs):
    t = io.open(p, encoding='utf8', newline='').read()
    for a, b in pairs:
        assert t.count(a) == 1, (p, a[:80], t.count(a)); t = t.replace(a, b)
    io.open(p, 'w', encoding='utf8', newline='').write(t)
ed('site/index.html', [
    ('''        <div class="screen">
          <img src="/img/shot-l9.webp" alt="World 1: the narrator says 'No rush. Take your time. Chill. Relax. Breathe.' above a gap with two thin platforms" width="1280" height="720">
          <span class="live">● LIVE</span>
        </div>''', '''        <figure class="screen stream">
          <video class="feed" autoplay muted loop playsinline preload="metadata" poster="/media/gameplay.jpg" width="960" height="540" aria-label="Gameplay: the hero runs into hidden spikes, the stamp says SPIKED, the narrator calls it a skill issue, the world restarts."><source src="/media/gameplay.mp4" type="video/mp4"></video>
          <div class="cam" aria-hidden="true"><video autoplay muted loop playsinline preload="metadata" width="320" height="240"><source src="/media/narrator.mp4" type="video/mp4"></video><span>lowkey_narr8r</span></div>
          <span class="live">● LIVE</span>
        </figure>'''),
    ('<img src="/img/shot-l9.webp" alt="" width="1280" height="720" loading="lazy">\n            <h3>The narrator</h3>', '<img src="/img/shot-w1.webp" alt="" width="1280" height="720" loading="lazy">\n            <h3>The narrator</h3>'),
    ('<img src="/img/shot-l17.webp" alt="" width="1280" height="720" loading="lazy">', '<img src="/img/shot-w4.webp" alt="" width="1280" height="720" loading="lazy">'),
    ('<img src="/img/shot-l38.webp" alt="" width="1280" height="720" loading="lazy">', '<img src="/img/shot-boss.webp" alt="" width="1280" height="720" loading="lazy">'),
    ('A short, mean platformer hosted by a streamer who is rooting against you.', 'A short, mean platformer hosted by a streamer who is rooting against you, and who becomes the final boss.'),
    ('<details><summary>Is it free?</summary><p>Yes. The browser version has no ads and nothing to buy. The Android app is free too, with optional ads and an optional No Ads purchase.</p></details>',
     '<details><summary>Is it free?</summary><p>Yes, all five worlds. Ads are mostly your choice: watch one for a save or bonus aura. There is a short break between some worlds, never in World 1. Aura packs and No Ads are optional and change nothing about how hard it is.</p></details>'),
])
c = io.open('site/style.css', encoding='utf8', newline='').read()
if '.stream' not in c:
    c += '''
/* v2.35 hero: the stream. Real gameplay, the narrator's webcam in the corner, like the game's own HUD. */
.stream { margin: 0; aspect-ratio: 16 / 9; background: #0b0816; }
.stream .feed { display: block; width: 100%; height: 100%; object-fit: cover; }
.cam { position: absolute; bottom: 12px; right: 12px; width: 22%; aspect-ratio: 4 / 3; border-radius: 10px; overflow: hidden; border: 2px solid var(--red); box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5); background: #1d1726; }
.cam video { display: block; width: 100%; height: 100%; object-fit: cover; }
.cam span { position: absolute; left: 6px; bottom: 6px; font: 700 11px/1 ui-monospace, Consolas, monospace; color: #fff; background: rgba(10, 10, 16, 0.8); padding: 4px 6px; border-radius: 4px; }
@media (prefers-reduced-motion: reduce) { .stream video { animation: none; } }
'''
    io.open('site/style.css', 'w', encoding='utf8', newline='').write(c)
print('ok')
