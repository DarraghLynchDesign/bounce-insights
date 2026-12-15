// Exports the pencil icons (src/components/new/ui/BrandMark.astro) as standalone files in
// public/assets/new/icons/, for slides, documents and design tools:
//
//   <name>.svg, <name>.png               graphite lines and pink, for light backgrounds
//   <name>-light.svg, <name>-light.png   light lines and pink, for dark backgrounds
//
// PNGs are 960 x 960 with a transparent background, palette-compressed with sharp (installed with
// Astro) when it is available. The icons are read from the built icon library page, so run
// `npm run build` first, then `node scripts/new-design/export-icons.cjs`.
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

let sharp = null;
try {
  sharp = require('sharp');
} catch {
  console.warn('sharp not found: PNGs will be written uncompressed');
}

const root = path.resolve(__dirname, '../..');
const outDir = path.join(root, 'public/assets/new/icons');
const built = ['new/icons/index.html', 'new/icons.html']
  .map((p) => path.join(root, '.vercel/output/static', p))
  .find((p) => fs.existsSync(p));
if (!built) throw new Error('Built icon library page not found. Run `npm run build` first.');

const SIZE = 240; // the icons' viewBox
const SCALE = 4;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + built);
  const icons = await page.$$eval('[data-icon]', (els) =>
    els.map((el) => ({ name: el.dataset.icon, variant: el.dataset.variant, svg: el.querySelector('svg').outerHTML })),
  );

  const shot = await browser.newPage({ viewport: { width: SIZE, height: SIZE }, deviceScaleFactor: SCALE });
  fs.mkdirSync(outDir, { recursive: true });
  for (const { name, variant, svg } of icons) {
    const id = `pencil-${name}${variant}`;
    const file = svg
      .replace(/\s(class|aria-hidden|aria-label|role|data-[\w-]+)="[^"]*"/g, '')
      .replace(/id="pencil-[^"]+"/, `id="${id}"`)
      .replace(/url\(#pencil-[^)]+\)/g, `url(#${id})`)
      .replace('<svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}"`);
    fs.writeFileSync(path.join(outDir, `${name}${variant}.svg`), file + '\n');

    await shot.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${file}</body></html>`);
    const png = await shot.screenshot({ omitBackground: true });
    const small = sharp ? await sharp(png).png({ palette: true, quality: 90, effort: 10, compressionLevel: 9 }).toBuffer() : png;
    fs.writeFileSync(path.join(outDir, `${name}${variant}.png`), small);
  }
  await browser.close();
  console.log(`Exported ${icons.length} icons to ${path.relative(root, outDir)}`);
})();
