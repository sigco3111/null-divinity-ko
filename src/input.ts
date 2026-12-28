import {Game} from './game'
import {Soundscape} from './audio'
import {byId,HUD,touchDevice} from './hud'
import {actions,IDLE,PAUSED} from './flight'
import {clamp} from './math'
import {ko} from './ko'
import {FlightLog,scoreEntry} from './chapters'
import {GamepadPilot} from './gamepad'
import {Preferences,type Settings} from './settings'

export class Controls{
  held=new Set<string>()
  pad=new GamepadPilot()
  immersive=false
  readonly log:FlightLog
  readonly settings=new Preferences()
  stick={x:0,y:0}
  touchLook=-1
  twist=0
  lockRequested=false
  lockSuppressed=false
  unlockedFallback=false
  drag=false
  constructor(public canvas:HTMLCanvasElement,public game:Game,public hud:HUD,public sound:Soundscape,public reset:()=>void){
    game.aimAssist=touchDevice()
    this.log=new FlightLog(game.journey.itinerary)
    this.bookmarks()
    byId('continue').onclick=()=>this.replay(this.log.resume?.id)
    byId('loadChapter').onclick=()=>this.replay((byId('chapter') as HTMLSelectElement).value)
    byId('enter').onclick=()=>this.start(!touchDevice())
    byId('sound').onclick=()=>this.toggleMusic()
    byId('fullscreen').onclick=()=>this.screen()
    byId('help').onclick=()=>this.guide(true)
    byId('resume').onclick=()=>this.start(!touchDevice())
    byId('close').onclick=()=>this.guide(false)
    byId('mute').onchange=()=>this.toggleMusic()
    const rumble=byId('rumble') as HTMLInputElement
    const preferences=this.settings.values
    this.sound.muted=preferences.muted??false
    this.hud.setSound(this.sound.muted)
    this.pad.rumble=rumble.checked=preferences.rumble??true
    rumble.onchange=()=>{this.pad.rumble=rumble.checked;this.settings.set({rumble:rumble.checked})}
    const detail=byId('detail') as HTMLSelectElement
    detail.value=preferences.detail??'auto'
    detail.addEventListener('change',()=>this.settings.set({detail:detail.value as Settings['detail']}))
    // Some browsers require a key or pointer gesture before starting audio,
    // even when a controller has successfully started the game.
    const wake=(e:Event)=>{
      if(e instanceof KeyboardEvent){
        if(!this.game.active||e.code==='KeyZ'||e.code==='KeyX'||e.code.startsWith('Arrow'))this.hud.setKeyboard(true)
      }else this.hud.setKeyboard(false)
      this.pad.otherInput()
      if(this.game.active&&this.sound.context?.state==='suspended')this.sound.resume()
    }
    window.addEventListener('keydown',wake,true)
    window.addEventListener('pointerdown',wake,true)
    byId('restart').onclick=byId('again').onclick=()=>this.replay()
    const sensitivity=byId('sensitivity') as HTMLInputElement,calm=byId('calm') as HTMLInputElement
    if(preferences.sensitivity)sensitivity.value=String(preferences.sensitivity)
    if(preferences.calm!==undefined)calm.checked=preferences.calm
    const readSettings=()=>{this.game.sensitivity=+sensitivity.value;this.game.motion=calm.checked?0:1}
    readSettings()
    calm.oninput=()=>{readSettings();this.settings.set({calm:calm.checked})}
    sensitivity.oninput=readSettings
    sensitivity.onchange=()=>{readSettings();this.settings.set({sensitivity:+sensitivity.value})}
    matchMedia('(prefers-reduced-motion:reduce)').addEventListener?.('change',e=>{
      if(preferences.calm===undefined){calm.checked=e.matches;readSettings()}
    })
    if(!document.fullscreenEnabled)byId('fullscreen').hidden=true
    document.addEventListener('fullscreenchange',()=>importIcon(document.fullscreenElement!==null))
    document.addEventListener('pointerlockchange',()=>{
      const locked=document.pointerLockElement===canvas
      hud.root.classList.toggle('locked',locked)
      this.lockRequested=false
      if(locked){
        this.unlockedFallback=false
        if(hud.help){document.exitPointerLock();return}
      }else if(this.game.active&&!this.lockSuppressed&&!this.unlockedFallback){
        this.guide(true)
      }
      this.lockSuppressed=false
    })
    document.addEventListener('pointerlockerror',()=>{
      this.unlockedFallback=true;this.lockRequested=false
    })
    window.addEventListener('keydown',e=>this.keyDown(e))
    window.addEventListener('keyup',e=>{this.release(e.code)})
    window.addEventListener('blur',()=>{if(this.immersive)return;this.clear();if(this.game.active)this.guide(true)})
    document.addEventListener('visibilitychange',()=>{
      if(!this.immersive&&document.hidden){this.clear();if(this.game.active)this.guide(true)}
    })
    canvas.addEventListener('pointerdown',e=>{
      e.preventDefault()
      if(hud.help)return
      const touch=e.pointerType==='touch'
      if(!this.game.active){
        // Capture the drag before requesting pointer lock. A browser may
        // grant the lock synchronously and reject a subsequent capture.
        if(!document.pointerLockElement)canvas.setPointerCapture(e.pointerId)
        this.start(!touch)
        if(touch)this.touchLook=e.pointerId
        else this.drag=true
        return
      }
      if(touch){this.touchLook=e.pointerId;canvas.setPointerCapture(e.pointerId);return}
      if(!document.pointerLockElement){
        this.drag=true
        canvas.setPointerCapture(e.pointerId)
        if(!this.unlockedFallback)this.capture()
      }
      this.down('Mouse'+e.button)
    })
    // Pointer Events only deliver pointerdown for the first mouse button
    // and pointerup for the last. Intermediate edges are pointermove events.
    // Treat each button as an independent control, even while captured.
    const buttons=[1,4,2]
    const edge=(e:MouseEvent)=>{
      if(e.button<0||e.button>2||!this.game.active||hud.help)return
      const key='Mouse'+e.button
      if(e.buttons&buttons[e.button]){
        if(!this.held.has(key))this.down(key)
      }else if(this.held.has(key))this.release(key)
    }
    canvas.addEventListener('pointermove',e=>{
      if(e.pointerType==='mouse'&&e.button!==-1)edge(e)
    })
    canvas.addEventListener('mousedown',e=>{
      if((e.buttons&(e.buttons-1))!==0)edge(e)
    })
    window.addEventListener('mouseup',edge)
    window.addEventListener('pointerup',e=>{
      if(e.pointerType==='touch'){if(e.pointerId===this.touchLook)this.touchLook=-1;return}
      this.drag=false
      for(let i=0;i<buttons.length;i++)if(!(e.buttons&buttons[i]))this.release('Mouse'+i)
    })
    canvas.addEventListener('pointercancel',()=>this.clear())
    window.addEventListener('mousemove',e=>{
      if(document.pointerLockElement&&!this.hud.help)
        this.game.look(e.movementX,e.movementY)
    })
    let tx=0,ty=0
    canvas.addEventListener('pointerdown',e=>{tx=e.clientX;ty=e.clientY})
    canvas.addEventListener('pointermove',e=>{
      if(!document.pointerLockElement&&this.drag&&e.buttons&&e.pointerType!=='touch'){
        this.game.look(e.clientX-tx,e.clientY-ty)
        tx=e.clientX;ty=e.clientY
      }
      if(e.pointerId===this.touchLook&&e.pointerType==='touch'){
        const scale=clamp(1700/innerWidth,1.8,4.2)
        this.game.look((e.clientX-tx)*scale,(e.clientY-ty)*scale)
        tx=e.clientX;ty=e.clientY
      }
    })
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
    const dial=byId('timeline')
    dial.onpointerdown=e=>{
      if(!this.game.active||this.immersive||this.hud.help)return
      e.preventDefault()
      dial.setPointerCapture(e.pointerId)
      this.down('KeyI')
    }
    dial.onlostpointercapture=()=>this.release('KeyI')
    // A second finger releases the brakes and rolls without moving the
    // aiming finger. Touch the flight stick with a second finger to coast,
    // slide it along the horizontal axis to rotate, and lift to brake.
    const glide=byId('glide')
    let pilot=-1,coast=-1,neutral=0
    const steer=(e:PointerEvent)=>{
      let r=glide.getBoundingClientRect()
      let x=(e.clientX-r.left-r.width/2)/(r.width*.37),y=(e.clientY-r.top-r.height/2)/(r.height*.37),d=Math.max(1,Math.hypot(x,y))
      this.stick={x:x/d,y:-y/d}
      const handle=glide.firstElementChild as HTMLElement
      handle.style.transform='translate('+this.stick.x*32+'px,'+(-this.stick.y*32)+'px)'
      this.refresh()
    }
    glide.onpointerdown=e=>{
      if(!this.game.active||this.immersive||hud.help)return
      if(pilot<0||!glide.hasPointerCapture(pilot)){
        pilot=e.pointerId;glide.setPointerCapture(pilot);steer(e)
      }else if(coast<0){
        coast=e.pointerId;neutral=e.clientX;glide.setPointerCapture(coast);this.down('Coast')
      }
    }
    glide.onpointermove=e=>{
      if(!glide.hasPointerCapture(e.pointerId))return
      if(e.pointerId===pilot)steer(e)
      if(e.pointerId===coast){
        const delta=neutral-e.clientX
        this.twist=Math.sign(delta)*clamp((Math.abs(delta)-9)/32)
        this.refresh()
      }
    }
    glide.onlostpointercapture=e=>{
      if(e.pointerId===pilot){pilot=-1;this.resetStick();this.refresh()}
      if(e.pointerId===coast){coast=-1;this.twist=0;this.release('Coast')}
    }
    document.querySelectorAll<HTMLButtonElement>('[data-touch]').forEach(b=>{
      const key=b.dataset.touch!
      b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);this.down(key)}
      b.onlostpointercapture=()=>this.release(key)
    })
  }
  bookmarks(){
    const chapters=this.log.unlocked
    const archive=byId('bookmarks')
    archive.hidden=chapters.length<2
    const resume=this.log.resume,button=byId('continue')
    button.hidden=!resume
    if(resume)button.textContent=ko('Continue  ·  '+resume.title)
    const select=byId('chapter') as HTMLSelectElement
    select.replaceChildren(...chapters.map((chapter,i)=>{
      const option=document.createElement('option')
      option.textContent=String(i+1).padStart(2,'0')+'   '+ko(chapter.title)
      option.value=chapter.id
      return option
    }))
    select.value=this.log.cursor
  }
  private replay(id?:string){
    if(this.lost)return
    const prev=this.game
    if(id&&!this.log.unlocked.some(c=>c.id===id))return
    this.reset()
    this.hud.hidden=false
    this.game.aimAssist=prev.aimAssist
    this.game.motion=prev.motion;this.game.sensitivity=prev.sensitivity
    if(id)this.log.restore(this.game,id)
    this.sound.entry=scoreEntry(this.game)
    this.start(!this.immersive&&!this.pad.active&&!touchDevice())
  }
  resetStick(){
    this.stick={x:0,y:0}
    ;(byId('glide').firstElementChild as HTMLElement).style.transform=''
  }
  clear(){
    this.pad.clear()
    this.held.clear();this.drag=false;this.touchLook=-1
    this.twist=0;this.resetStick();Object.assign(this.game.input,actions())
  }
  toggleMusic(){
    this.sound.toggle()
    this.settings.set({muted:this.sound.muted})
    this.hud.setSound(this.sound.muted)
    if(this.game.active&&!this.sound.muted)void this.sound.begin()
  }
  async screen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{byId('fullscreen').hidden=true}
  }
  capture(){
    if(this.immersive||!this.canvas.requestPointerLock||document.pointerLockElement||this.lockRequested)return
    this.lockRequested=true
    try{
      const p=this.canvas.requestPointerLock()
      if(p)p.catch(()=>{this.unlockedFallback=true;this.lockRequested=false})
    }catch{this.unlockedFallback=true;this.lockRequested=false}
  }
  private lost=false
  private returnFocus?:HTMLElement
  recovering(lost:boolean){
    this.lost=lost
    this.hud.root.classList.toggle('recovering',lost)
    for(const id of ['resume','restart','close'])byId(id).toggleAttribute('disabled',lost)
    if(!lost){
      this.hud.displayGuide(this.hud.help,this.game)
      if(this.game.status===IDLE)this.guide(false)
    }else byId('resume').textContent=ko('Restoring graphics…')
  }
  guide(open:boolean){
    if(open===this.hud.help||this.lost)return
    this.clear()
    if(open){
      this.bookmarks()
      this.returnFocus=document.activeElement instanceof HTMLElement?document.activeElement:this.canvas
    }
    this.canvas.inert=open
    this.hud.displayGuide(open,this.game)
    if(open){
      this.hud.hidden=false
      if(this.game.active)this.game.pause()
      if(document.pointerLockElement){this.lockSuppressed=true;document.exitPointerLock()}
      this.sound.suspend()
    }else if(this.game.status===PAUSED){
      this.start(!touchDevice())
    }else{
      this.returnFocus?.focus({preventScroll:true})
    }
  }
  start(lock:boolean){
    if(this.lost)return
    const g=this.game
    this.canvas.inert=false
    this.hud.displayGuide(false,g)
    this.canvas.focus({preventScroll:true})
    if(lock&&!this.immersive)this.capture()
    if(!this.sound.context)void this.sound.begin()
    else this.sound.resume()
    if(g.status===IDLE)g.start()
    else g.resume()
  }
  keyDown(e:KeyboardEvent){
    const key=e.code
    // Native keyboard activation must win over suit input. In particular
    // the click from Space is dispatched on keyup, after this returns.
    if(e.defaultPrevented)return
    if((key==='Enter'||key==='Space'||key==='NumpadEnter')&&e.target instanceof HTMLElement
      &&e.target.closest('button,input,select,a[href]'))return
    if(this.hud.help&&key==='Tab'){
      const items=Array.from(byId('guide').querySelectorAll<HTMLElement>('button,input,select'))
        .filter(item=>item.tabIndex>=0&&!item.matches(':disabled')&&item.getClientRects().length)
      const edge=items[e.shiftKey?0:items.length-1]
      if(edge&&(document.activeElement===edge||!byId('guide').contains(document.activeElement))){
        e.preventDefault()
        items[e.shiftKey?items.length-1:0].focus()
      }
      return
    }
    if(e.metaKey||e.altKey||e.ctrlKey&&key!=='ControlLeft'&&key!=='ControlRight'&&!this.game.active)return
    if(key==='Escape'||key==='KeyH'||key==='KeyP'){
      if(!e.repeat&&!(document.pointerLockElement&&key==='Escape'))this.guide(!this.hud.help)
      return
    }
    if(key==='KeyM'){if(!e.repeat)this.toggleMusic();return}
    if(this.hud.help)return
    if(!this.game.active&&/^(Shift|Control)(Left|Right)$/.test(key)){
      if(!e.repeat)this.held.add(key)
      return
    }
    if(key==='KeyL'){if(!e.repeat)this.screen();return}
    if(key==='KeyV'){if(!e.repeat&&this.game.active)this.hud.hidden=!this.hud.hidden;return}
    if(!/^(Key[WASDCGFRETQZXIBNJ]|Arrow(Left|Up|Right|Down)|Shift(Left|Right)|Control(Left|Right)|Space|Enter|Digit[123])$/.test(key))return
    e.preventDefault()
    if(e.repeat)return
    if(key==='Enter'&&this.game.canReplay){byId('again').click();return}
    if(!this.game.active)this.start(false)
    this.down(key)
  }
  down(code:string){
    if(this.held.has(code))return
    this.held.add(code)
    this.refresh()
    this.game.press(code)
  }
  release(code:string){
    this.held.delete(code)
    this.refresh()
  }
  refresh(){
    const h=(k:string)=>this.held.has(k),a=this.game.input
    a.strafe=clamp(+h('KeyD')-+h('KeyA')+this.stick.x,-1,1)
    a.forward=clamp(+h('KeyW')-+h('KeyS')+this.stick.y,-1,1)
    a.lift=+h('Space')-+(h('KeyC')||h('ControlLeft')||h('ControlRight'))
    a.turn=+h('ArrowRight')-+h('ArrowLeft')
    a.pitch=+h('ArrowUp')-+h('ArrowDown')
    a.boost=h('ShiftLeft')||h('ShiftRight')
    a.focus=h('KeyG')||h('Mouse1')
    a.rewind=h('KeyR')
    a.fast=h('KeyT')
    a.inspect=h('KeyI')
    a.coast=h('KeyB')||h('Coast')
    a.roll=+h('KeyN')-+h('KeyJ')+this.twist
    a.fire=h('Mouse0')||h('KeyZ')
    a.grab=h('Mouse2')||h('KeyX')
    a.absorb=h('KeyE')
    this.pad?.merge(a)
    a.roll=clamp(a.roll,-1,1)
  }
  poll(dt:number){
    const known=this.pad.connected
    const before=this.pad.active
    const pending=this.pad.poll()
    const g=this.game
    byId('gesture').hidden=!(this.pad.active&&g.active&&!this.sound.muted&&this.sound.context?.state==='suspended')
    if(known||this.pad.connected||this.hud.pad!==this.pad.active){
      this.hud.setPad(this.pad.active,this.pad.connected)
      if((before!==this.pad.active||g.aimAssist!==this.pad.active)&&!this.immersive)g.aimAssist=this.pad.active||touchDevice()
      this.refresh()
    }
    if(!this.pad.connected)return
    if(!this.pad.active)return
    if(pending.includes('Start')||!g.active&&pending.includes('Space')){
      if(g.active)this.guide(true)
      else this.start(false)
      this.clear()
      return
    }
    if(this.hud.help||!g.active)return
    if(g.canReplay&&pending.includes('Digit2')){
      byId('again').click();return
    }
    this.pad.look(g,dt)
    for(const code of pending){
      if(code==='KeyV')this.hud.hidden=!this.hud.hidden
      else if(code==='KeyM')this.toggleMusic()
      else if(code==='KeyL')void this.screen()
      else g.press(code)
    }
  }
}
import {icon} from './icons'
function importIcon(full:boolean){byId('fullscreen').innerHTML=icon(full?'minimize':'fullscreen')}
