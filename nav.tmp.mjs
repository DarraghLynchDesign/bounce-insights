import * as cheerio from 'cheerio'; import fs from 'fs';
const [f,sel]=process.argv.slice(2); const $=cheerio.load(fs.readFileSync(f,'utf8'));
let h=$.html($(sel).first()); h=h.replace(/></g,'>\n<'); console.log(h);
