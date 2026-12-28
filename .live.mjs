import { chromium } from 'playwright-core'
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,
  args:['--headless=new','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
const errs=[]
page.on('pageerror',e=>errs.push(e.message))
await page.goto('https://sigco3111.github.io/null-divinity-ko/',{waitUntil:'load',timeout:60000})
await page.waitForTimeout(9000)
await page.screenshot({path:'/tmp/shots/live-1.png'})
console.log('BOOT:',JSON.stringify(await page.evaluate(()=>document.body.innerText)).slice(0,300))
await page.mouse.click(720,450)
await page.waitForTimeout(10000)
await page.screenshot({path:'/tmp/shots/live-2.png'})
console.log('AWAKE:',JSON.stringify(await page.evaluate(()=>document.body.innerText)).slice(0,400))
console.log('ERRS:',errs.slice(0,3).join(' | '))
await browser.close()
