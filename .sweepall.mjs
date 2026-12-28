import { chromium } from 'playwright-core'
const b = await chromium.launch({executablePath:'/usr/bin/google-chrome', headless:true,
  args:['--headless=new','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']})
const page = await b.newPage({viewport:{width:1440,height:900}})
await page.goto('http://127.0.0.1:4173/', {waitUntil:'load', timeout:60000})
await page.waitForTimeout(8000)
const info = await page.evaluate(()=>{const log=window.lab&&window.lab.controls&&window.lab.controls.log
  return {key:log&&log.key, ids:log?log.route.map(c=>c.id):[]}})
await page.evaluate((o)=>{localStorage.setItem(o.key,JSON.stringify({entries:o.ids.map(id=>({at:id,families:2048,bird:true}))}))}, {key:info.key, ids:info.ids})
const seen = new Set()
const collect = async ()=>{const t = await page.evaluate(()=>document.body.innerText)
  for(const l of t.split('\n')){const s=l.trim(); if(s) seen.add(s)}}
const chapters = process.argv.slice(2)
for (const id of chapters) {
  await page.goto('http://127.0.0.1:4173/', {waitUntil:'load'})
  await page.waitForTimeout(6000)
  await page.mouse.click(720,450)
  await page.waitForTimeout(1200)
  await page.keyboard.press('KeyH')
  await page.waitForTimeout(1200)
  try { await page.selectOption('#chapter', id) } catch (e) { console.log('no chapter', id); continue }
  await page.click('#loadChapter')
  await page.waitForTimeout(4000)
  await collect()
  for (let i=0;i<12;i++){ await page.evaluate(()=>{const l=window.lab; if(l&&l.tick) l.tick(0.5,true)}); if(i%6===0) await collect() }
  await page.screenshot({path:'/tmp/shots/sw-'+id+'.png'})
  await collect()
}
const lines=[...seen]
const leaks=lines.filter(s=>/[A-Za-z]{3,}/.test(s) && !/^(LMB|RMB|F|Q|E|G|Z|X|C|P|H|V|I|R|T|M|Shift|Space|WASD|W A S D|A D|Enter|Esc|P \/ Esc|LMB \/ Z|RMB \/ X|Q \/ 1 2 3|Hold G|Hold R \/ T|Space \/ C|W A S D|View \+ A|View \+ B|View \+ X|View \+ X\/A\/B|View \+ Y\/RB|L \/ R|L stick|R stick|LB|LT \/ RT|RB|A \/ B|X \/ Y|D-pad|Mono)$/.test(s))
console.log('TOTAL LINES', lines.length)
console.log('--- ASCII LEAKS ---')
for (const s of leaks) console.log(JSON.stringify(s))
await b.close()
