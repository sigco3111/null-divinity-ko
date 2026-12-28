import { chromium } from 'playwright-core'
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,
  args:['--headless=new','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
await page.goto('http://127.0.0.1:4173/',{waitUntil:'load',timeout:60000})
await page.waitForTimeout(8000)
await page.mouse.click(720,450)
await page.waitForTimeout(2500)
const seen=new Set()
const push=async()=>{const t=await page.evaluate(()=>document.body.innerText);for(const l of t.split('\n')){const s=l.trim();if(s)seen.add(s)}}
await push()
for(let i=0;i<260;i++){
  await page.evaluate(()=>{const l=window.lab;if(l&&l.tick)l.tick(0.5,true)})
  if(i%8===0)await push()
}
await push()
const all=[...seen]
const english=all.filter(s=>/[A-Za-z]{3,}/.test(s)&&!/^[A-Z0-9 /·:.,+-]+$/.test(s))
console.log('LINES',all.length)
console.log('--- ENGLISH-LOOKING ---')
for(const s of english)console.log(JSON.stringify(s))
await page.screenshot({path:'/tmp/shots/sweep-end.png'})
await browser.close()
