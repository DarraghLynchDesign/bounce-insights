// Extracts the site chrome (navbar, footer, global-styles embed) from the live homepage
// into src/components/global/*.raw.astro snapshots. The hand-maintained Nav/Footer components
// were built from these snapshots; re-run to diff against Webflow if the live chrome changes.
//
// Usage: node scripts/port/port-chrome.mjs <raw-html-dir>
import fs from 'node:fs';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { ROOT, downloadAll } from './lib.mjs';
import { cleanFragment, serialize } from './transform.mjs';

const RAW = path.resolve(process.argv[2]);
const $ = cheerio.load(fs.readFileSync(path.join(RAW, 'index.html'), 'utf8'));
const out = path.join(ROOT, 'scripts/port/snapshots');
fs.mkdirSync(out, { recursive: true });

const assets = new Set();
for (const [name, sel] of [
  ['Nav', '.navbar_component'],
  ['Footer', 'footer.footer_component'],
  ['GlobalStyles', '.global-styles'],
]) {
  const $el = $(sel).first();
  cleanFragment($, $el).forEach((u) => assets.add(u));
  fs.writeFileSync(path.join(out, `${name}.html`), serialize($, $el).replace(/></g, '>\n<'));
  console.log(name, $el.length);
}
await downloadAll([...assets]);
