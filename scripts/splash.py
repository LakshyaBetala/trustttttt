# assets/splash.png -> every Android splash size, the logo whole on each, its glow fading into a flat dark
from PIL import Image; import glob, numpy as np
s = Image.open('assets/splash.png').convert('RGB'); N = s.width; y, x = np.mgrid[0:N, 0:N]; d = np.hypot(x - N / 2, y - N / 2) / (N / 2)
m = Image.fromarray((np.clip((0.99 - d) / 0.3, 0, 1) ** 1.4 * 255).astype('uint8')); base = s.getpixel((4, 4))
for f in glob.glob('android/app/src/main/res/drawable*/splash.png'):
    w, h = Image.open(f).size; n = round(min(w, h) * 1.35); o = Image.new('RGB', (w, h), base); o.paste(s.resize((n, n), Image.LANCZOS), ((w - n) // 2, (h - n) // 2), m.resize((n, n))); o.quantize(256, Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(f, optimize=True)
