import * as cheerio from 'cheerio'; import fs from 'fs'; import crypto from 'crypto';
const files=process.argv.slice(2); const groups={};
for(const f of files){ const $=cheerio.load(fs.readFileSync(f,'utf8'));
 const norm=s=>(s||'').replace(/ w--current/g,'').replace(/aria-current="page"/g,'').replace(/data-wf-page-id="[^"]*"/g,'').replace(/href="[^"]*"/g,'').replace(/\s+/g,' ');
 for (const [k,sel] of [['nav','.navbar_component'],['footer','footer'],['global','.global-styles'],['float','.floating-demo_component']]){
   const h=$(sel).first(); const key=h.length? crypto.createHash('md5').update(norm($.html(h))).digest('hex').slice(0,6):'none';
   (groups[k+':'+key] ||= []).push(f.replace('.html',''));
 }
 const cls=$('body').attr('class'); }
for (const [k,v] of Object.entries(groups)) console.log(k, v.length, v.slice(0,6).join(' '), v.length>6?'...':'');
