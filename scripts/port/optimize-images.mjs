// Converts raster images referenced from ported markup/CSS/seed data into responsive WebP variants.
//
// Webflow shipped multi-MB PNG headshots plus a "-p-NNN" resize per breakpoint. This replaces them with
// <name>-<w>w.webp files (400/800/1600 capped at the source width), rewrites <img src/srcset>,
// CSS url()s and JSON references, then deletes any file in public/assets/wf nothing references.
//
// Usage: node scripts/port/optimize-images.mjs
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ROOT, PUBLIC_ASSET_DIR, PUBLIC_ASSET_URL } from './lib.mjs';

const OUT_DIR = path.join(ROOT, 'public/assets/img');
const OUT_URL = '/assets/img';
const WIDTHS = [400, 800, 1600];
const RASTER = /\.(png|jpe?g|webp|avif)$/i;
fs.mkdirSync(OUT_DIR, { recursive: true });

function walk(dir, exts) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    const p = path.join(dir, d.name);
    return d.isDirectory() ? walk(p, exts) : exts.some((e) => d.name.endsWith(e)) ? [p] : [];
  });
}

/** "/assets/wf/abc_Name-p-800.png" -> local original file path (falls back to the variant itself). */
function originalFile(url) {
  const name = decodeURIComponent(url.slice(PUBLIC_ASSET_URL.length + 1));
  const orig = name.replace(/-p-\d+(?=\.[a-z]+$)/i, '');
  for (const n of [orig, name]) {
    const p = path.join(PUBLIC_ASSET_DIR, n);
    if (fs.existsSync(p)) return p;
  }
  return null;
}

const cache = new Map();
async function variants(url) {
  if (cache.has(url)) return cache.get(url);
  const file = originalFile(url);
  // Open Graph images stay as JPG/PNG: several social platforms ignore WebP previews
  if (!file || !RASTER.test(file) || /opengraph/i.test(file)) {
    cache.set(url, null);
    return null;
  }
  const base = path.basename(file).replace(RASTER, '');
  let meta;
  try {
    meta = await sharp(file).metadata();
  } catch {
    cache.set(url, null);
    return null;
  }
  const widths = WIDTHS.filter((w) => w < meta.width);
  widths.push(Math.min(meta.width, 2000));
  const uniq = [...new Set(widths)].sort((a, b) => a - b);
  const out = [];
  for (const w of uniq) {
    const fname = `${base}-${w}w.webp`;
    const dest = path.join(OUT_DIR, fname);
    if (!fs.existsSync(dest)) {
      await sharp(file).resize({ width: w, withoutEnlargement: true }).webp({ quality: 80 }).toFile(dest);
    }
    out.push({ w, url: `${OUT_URL}/${fname}` });
  }
  const result = {
    src: out.find((o) => o.w >= 1600)?.url || out.at(-1).url,
    srcset: out.map((o) => `${o.url} ${o.w}w`).join(', '),
    width: meta.width,
    height: meta.height,
  };
  cache.set(url, result);
  return result;
}

const URL_RE = /\/assets\/wf\/[^\s"'()<>,]+?\.(?:png|jpe?g|webp|avif)/gi;

async function rewriteImgTags(text) {
  const tags = [...text.matchAll(/<img\b[^>]*>/g)];
  for (const [tag] of tags) {
    const src = tag.match(/\ssrc="([^"]+)"/)?.[1];
    if (!src || !src.startsWith(PUBLIC_ASSET_URL)) continue;
    const v = await variants(src);
    if (!v) continue;
    let t = tag.replace(/\s(srcset|sizes)="[^"]*"/g, '');
    const sizes = tag.match(/\ssizes="([^"]*)"/)?.[1];
    t = t.replace(/\ssrc="[^"]+"/, ` src="${v.src}"`);
    if (sizes && v.srcset.includes(',')) t = t.replace(/^<img/, `<img srcset="${v.srcset}" sizes="${sizes}"`);
    text = text.replace(tag, t);
  }
  return text;
}

async function rewriteBareUrls(text) {
  const urls = [...new Set(text.match(URL_RE) || [])];
  for (const u of urls) {
    const v = await variants(u);
    if (v) text = text.split(u).join(v.src);
  }
  return text;
}

const files = [
  ...walk(path.join(ROOT, 'src'), ['.astro', '.css', '.json', '.md', '.mdx', '.ts']),
  // Template samples feed bind_seo.py / extract-heineken.mjs, so they need optimised URLs too
  ...walk(path.join(ROOT, 'scripts/port/samples'), ['.astro']),
];
let changed = 0;
for (const f of files) {
  const before = fs.readFileSync(f, 'utf8');
  if (!before.includes(PUBLIC_ASSET_URL)) continue;
  let after = await rewriteImgTags(before);
  after = await rewriteBareUrls(after);
  if (after !== before) {
    fs.writeFileSync(f, after);
    changed++;
  }
}

// Remove files nothing references any more
const corpus = files.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
let removed = 0;
for (const name of fs.readdirSync(PUBLIC_ASSET_DIR)) {
  if (!corpus.includes(`${PUBLIC_ASSET_URL}/${name}`) && !corpus.includes(`${PUBLIC_ASSET_URL}/${encodeURIComponent(name)}`)) {
    fs.rmSync(path.join(PUBLIC_ASSET_DIR, name));
    removed++;
  }
}
console.log(`rewrote ${changed} files, generated ${cache.size} image sets, removed ${removed} unused originals`);
