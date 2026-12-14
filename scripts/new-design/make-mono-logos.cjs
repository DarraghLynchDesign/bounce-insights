// Makes matching one-colour versions of client logos for the redesign's testimonial cards.
// Each logo is rendered at high resolution, its empty space trimmed, and every visible pixel turned into
// the ink colour (dark and mid tones become solid ink, white details such as outlines become clear).
// Output: public/assets/new/logos/<name>.png
//
// Usage (with the dev server running on :4321): node scripts/new-design/make-mono-logos.cjs
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:4321';
const OUT = path.join(__dirname, '../../public/assets/new/logos');
const INK = [17, 17, 16];
const SCALE = 3; // 3x the SVG size (~420px wide): sharp at 2x on cards where logos show at ~100-125px

const LOGOS = {
  'coca-cola': '/assets/wf/68b1c7a025b10eb92520324f_coca-cola.svg',
  diageo: '/assets/wf/662781ecf29826246e8b117c_Diageo.svg',
  kerry: '/assets/wf/68b1ccfdefb78f8acd50eda4_kerry_2.svg',
  'pernod-ricard': '/assets/wf/662781ec8b5fbbdf10786f69_Pernod-Ricard.svg',
  'marks-and-spencer': '/assets/wf/66278285f58b07af69729e46_Marks-and-Spencer.svg',
  tropicana: '/assets/wf/68b1cd249509d338b6670e35_tropicana_2.svg',
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(BASE + '/new', { waitUntil: 'load' });

  for (const [name, src] of Object.entries(LOGOS)) {
    const result = await page.evaluate(
      async ({ src, scale, ink }) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const w = Math.round(img.naturalWidth * scale);
        const h = Math.round(img.naturalHeight * scale);
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h);
        const px = data.data;
        let x0 = w, y0 = h, x1 = -1, y1 = -1;
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            const a = px[i + 3] / 255;
            // Relative luminance; anything darker than ~0.8 is solid ink, white fades to clear.
            const lum = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
            const k = Math.min(1, Math.max(0, (0.92 - lum) / 0.12));
            const alpha = Math.round(a * k * 255);
            px[i] = ink[0];
            px[i + 1] = ink[1];
            px[i + 2] = ink[2];
            px[i + 3] = alpha;
            if (alpha > 24) {
              if (x < x0) x0 = x;
              if (x > x1) x1 = x;
              if (y < y0) y0 = y;
              if (y > y1) y1 = y;
            }
          }
        }
        ctx.putImageData(data, 0, 0);
        const pad = 2;
        x0 = Math.max(0, x0 - pad);
        y0 = Math.max(0, y0 - pad);
        x1 = Math.min(w - 1, x1 + pad);
        y1 = Math.min(h - 1, y1 + pad);
        const out = document.createElement('canvas');
        out.width = x1 - x0 + 1;
        out.height = y1 - y0 + 1;
        out.getContext('2d').drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
        return { url: out.toDataURL('image/png'), width: out.width, height: out.height };
      },
      { src, scale: SCALE, ink: INK },
    );
    const file = path.join(OUT, `${name}.png`);
    fs.writeFileSync(file, Buffer.from(result.url.split(',')[1], 'base64'));
    console.log(`${name}.png ${result.width}x${result.height}`);
  }
  await browser.close();
})();
