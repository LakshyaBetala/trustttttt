# Every icon from assets/icon-painted.png (1024): the favicon, the phone icons, the site's icons and the Android launcher. python scripts/icons.py
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
src = Image.open('assets/icon-painted.png').convert('RGB'); N = src.width; A = np.array(src).astype(float); r, g, b = A[..., 0], A[..., 1], A[..., 2]
yy, xx = np.mgrid[0:N, 0:N]; rad = np.hypot(xx - 502, yy - 512)                                    # the ring's centre
ring = (r > 150) & (g > 110) & (b < 110) & (rad > 415)                                              # its yellow (the eyes are nearer the middle)
maroon = (g < 16) & (r > 14) & (r < 130) & (b > 2) & (r - b > 8) & (r < 120)                        # the dark wine behind him
bg = ring | (rad > 499) | maroon
# only background that touches the outside or the ring counts, so shading on him is never punched out
m = Image.fromarray((bg * 255).astype('uint8')).filter(ImageFilter.MaxFilter(3)); lab = Image.new('L', (N, N), 0); px = m.copy(); seeds = [(0, 0), (N - 1, 0), (0, N - 1), (N - 1, N - 1), (512, 110), (512, 40), (140, 300), (880, 300), (200, 850), (800, 870), (512, 990), (502, 200)]
arr = np.array(px)
for s in seeds:
    if arr[s[1], s[0]] == 255: ImageDraw.floodfill(px, s, 128); arr = np.array(px)
al = Image.fromarray(((arr != 128) * 255).astype('uint8'))
al = al.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(1.2))
head = src.copy(); head.putalpha(al); x0, y0, x1, y1 = al.point(lambda v: 255 if v > 40 else 0).getbbox(); HEAD = head.crop((x0, y0, x1, y1)); print('head', HEAD.size)
def fit(size, frac, base=None, hd0=None): # the head (or hd0), frac of the tile wide
    head = hd0 or HEAD
    S = size * 4 if size < 256 else size * 2; t = base.resize((S, S), Image.LANCZOS) if base else Image.new('RGBA', (S, S), (0, 0, 0, 0)); w = round(S * frac); h = round(w * head.height / head.width); hd = head.resize((w, h), Image.LANCZOS)
    L = Image.new('RGBA', (S, S), (0, 0, 0, 0)); L.paste(hd, ((S - w) // 2, (S - h) // 2)); t = Image.alpha_composite(t.convert('RGBA'), L); return t.resize((size, size), Image.LANCZOS)
G = np.zeros((512, 512, 3)); d = np.clip(np.hypot(*(np.mgrid[0:512, 0:512] - 256)) / 340, 0, 1)[..., None]; G = (np.array([122, 6, 62]) * (1 - d) + np.array([26, 2, 16]) * d).astype('uint8'); wine = Image.fromarray(G)
disc = src.convert('RGBA'); dm = Image.new('L', (N * 2, N * 2), 0); ImageDraw.Draw(dm).ellipse([(502 - 499) * 2, (512 - 501) * 2, (502 + 499) * 2, (512 + 501) * 2], fill=255); dm = dm.resize((N, N), Image.LANCZOS); hp = Image.fromarray(np.maximum(np.array(dm), np.array(al))); disc.putalpha(hp); disc = disc.crop((2, 9, 1002, 1014))  # the ring logo without its dark corners
# the browser tab: the head alone, as tall as the tab allows (the headset's outer edges run off the sides), no square behind it
TAB = HEAD.width / HEAD.height
fit(96, TAB).save('www/favicon.png', optimize=True); fit(32, TAB).save('site/img/favicon-32.png', optimize=True)
# the site on a phone's home screen: a full tile, the head as large as a rounded corner allows
for p, s in [('www/icon.png', 192), ('site/img/apple-touch-icon.png', 180)]: fit(s, 0.95, wine).convert('RGB').save(p, optimize=True)
# Android: adaptive (108 dp, a 72 dp circle always shows) + the older square and round icons
R = 'android/app/src/main/res/'
for d_, px_ in [('ldpi', 36), ('mdpi', 48), ('hdpi', 72), ('xhdpi', 96), ('xxhdpi', 144), ('xxxhdpi', 192)]:
    o = R + 'mipmap-' + d_ + '/'; full = round(px_ * 108 / 48)
    fit(full, 0.655, None, disc).save(o + 'ic_launcher_foreground.png', optimize=True); wine.resize((full, full), Image.LANCZOS).save(o + 'ic_launcher_background.png', optimize=True)
    t = fit(px_, 0.97, wine, disc); S = px_ * 4; mk = Image.new('L', (S, S), 0); ImageDraw.Draw(mk).rounded_rectangle([0, 0, S - 1, S - 1], S * 0.22, fill=255); t.putalpha(mk.resize((px_, px_), Image.LANCZOS)); t.save(o + 'ic_launcher.png', optimize=True)
    t = fit(px_, 0.97, wine, disc); mk = Image.new('L', (S, S), 0); ImageDraw.Draw(mk).ellipse([0, 0, S - 1, S - 1], fill=255); t.putalpha(mk.resize((px_, px_), Image.LANCZOS)); t.save(o + 'ic_launcher_round.png', optimize=True)
for p, s in [('assets/icon.png', 1024), ('site/img/icon-512.png', 512)]: fit(s, 0.97, wine, disc).convert('RGB').save(p, optimize=True) # the store and press icon
# a look at all of it
import sys
if len(sys.argv) > 1:
    P = Image.new('RGB', (1180, 620), (60, 60, 66)); pd = ImageDraw.Draw(P)
    P.paste(fit(512, TAB), (20, 20), fit(512, TAB)); P.paste(Image.open('assets/icon.png').resize((280, 280)), (560, 20))
    f = Image.open(R + 'mipmap-xxxhdpi/ic_launcher_foreground.png'); bk = Image.open(R + 'mipmap-xxxhdpi/ic_launcher_background.png').convert('RGBA'); c = Image.alpha_composite(bk, f); c0 = round(432 / 6); c = c.crop((c0, c0, 432 - c0, 432 - c0)); mk = Image.new('L', c.size, 0); ImageDraw.Draw(mk).ellipse([0, 0, c.width - 1, c.height - 1], fill=255); P.paste(c, (870, 20), mk)
    x = 560
    for s in (16, 20, 32, 48, 64): P.paste(fit(s, TAB), (x, 340), fit(s, TAB)); x += s + 16
    P.paste(fit(16, TAB).resize((160, 160), Image.NEAREST), (560, 430), fit(16, TAB).resize((160, 160), Image.NEAREST)); P.paste((240, 240, 240), (760, 430, 940, 600)); P.paste(fit(32, TAB).resize((160, 160), Image.NEAREST), (770, 435), fit(32, TAB).resize((160, 160), Image.NEAREST)); P.save(sys.argv[1])
