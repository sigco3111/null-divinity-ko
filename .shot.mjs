import { chromium } from 'playwright-core'
const url=process.argv[2]||'http://127.0.0.1:4173/'
const tag=process.argv[3]||'a'
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',headless:true,
  args:['--headless=new','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-gpu-sandbox','--no-sandbox','--autoplay-policy=no-user-gesture-required']})
const page=await browser.newPage({viewport:{width:1440,height:900}})
const logs=[]
page.on('console',m=>logs.push(m.type()+': '+m.text()))
page.on('pageerror',e=>logs.push('pageerror: '+e.message))
await page.goto(url,{waitUntil:'load',timeout:60000})
await page.waitForTimeout(7000)
await page.screenshot({path:'/tmp/shots/'+tag+'-1-boot.png'})
console.log('BOOT TEXT:', JSON.stringify(await page.evaluate(()=>document.body.innerText)).slice(0,1200))
await page.mouse.click(720,450)
await page.waitForTimeout(9000)
await page.screenshot({path:'/tmp/shots/'+tag+'-2-awake.png'})
console.log('AWAKE TEXT:', JSON.stringify(await page.evaluate(()=>document.body.innerText)).slice(0,1500))
await page.keyboard.down('KeyG')
await page.waitForTimeout(6000)
await page.screenshot({path:'/tmp/shots/'+tag+'-3-follow.png'})
console.log('FOLLOW TEXT:', JSON.stringify(await page.evaluate(()=>document.body.innerText)).slice(0,1500))
await page.keyboard.up('KeyG')
await page.keyboard.press('KeyH')
await page.waitForTimeout(1500)
await page.screenshot({path:'/tmp/shots/'+tag+'-4-guide.png'})
console.log('GUIDE TEXT:', JSON.stringify(await page.evaluate(()=>document.body.innerText)).slice(0,4000))
console.log('LOGS:', logs.slice(0,20).join(' | '))
await browser.close()
