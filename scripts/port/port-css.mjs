// Pulls the compiled Webflow stylesheets referenced by the raw pages into src/styles/webflow/,
// rewriting font/image url()s to self-hosted copies in public/assets/wf.
//
// Usage: node scripts/port/port-css.mjs <raw-html-dir>
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, downloadAll, localUrlFor } from './lib.mjs';

const RAW = path.resolve(process.argv[2] || '');
const OUT = path.join(ROOT, 'src/styles/webflow');
fs.mkdirSync(path.join(OUT, 'pages'), { recursive: true });

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? walk(path.join(dir, d.name)) : d.name.endsWith('.html') ? [path.join(dir, d.name)] : [],
  );
}

const cssUrls = new Set();
for (const f of walk(RAW)) {
  const html = fs.readFileSync(f, 'utf8');
  for (const m of html.matchAll(/<link href="(https:\/\/cdn\.prod\.website-files\.com\/[^"]+\.css)"/g)) cssUrls.add(m[1]);
}

const assets = new Set();
for (const url of cssUrls) {
  let css = await (await fetch(url)).text();
  const base = new URL('.', url);
  css = css.replace(/url\((["']?)([^)"']+)\1\)/g, (all, q, ref) => {
    if (ref.startsWith('data:') || ref.startsWith('#')) return all;
    const abs = new URL(ref, base).href;
    assets.add(abs);
    return `url("${localUrlFor(abs)}")`;
  });
  const name = path.basename(new URL(url).pathname);
  const isShared = name.includes('.shared.');
  const dest = isShared ? path.join(OUT, 'shared.css') : path.join(OUT, 'pages', name.replace(/^bounce-insights-5e8ffb\./, '').replace(/\.opt\.min\.css$/, '.css'));
  fs.writeFileSync(dest, `/* Ported verbatim from Webflow: ${name} */\n${css}\n`);
  console.log('wrote', path.relative(ROOT, dest), css.length);
}
await downloadAll([...assets]);
