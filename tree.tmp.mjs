import * as cheerio from 'cheerio'; import fs from 'fs';
const [f,depth=4]=process.argv.slice(2);
const $=cheerio.load(fs.readFileSync(f,'utf8'));
function walk(el,d){ if(d>depth) return; $(el).children().each((i,c)=>{ if(['script','style','svg','path','meta','link'].includes(c.tagName)) return; const cls=$(c).attr('class')||''; const id=$(c).attr('id'); const t=$(c).children().length?'':$(c).text().replace(/\s+/g,' ').trim().slice(0,50); console.log('  '.repeat(d)+c.tagName+(cls?'.'+cls.split(' ').join('.'):'')+(id?'#'+id:'')+(t?'  "'+t+'"':'')); walk(c,d+1);}); }
walk($('body')[0],0);
