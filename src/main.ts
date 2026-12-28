import * as THREE from 'three'
import './game.css'
import {textures} from './sky'
import {Game} from './game'
import {itinerary} from './voyage/route'
import {Headset} from './headset'
import {View} from './view'
import {HUD} from './hud'
import {Controls} from './input'
import {Soundscape} from './audio'
import {PAUSED } from './flight'
import {ko} from './ko'

async function launch(){
  const canvas=document.querySelector('canvas')!
  const boot=document.querySelector<HTMLElement>('#boot')!
  const stamp=(label:string)=>{if(__TEST__)performance.mark('null-'+label)}
  stamp('entry')
  const sound=new Soundscape(),hud=new HUD()
  // Keep controls unreachable until their handlers are bound.
  hud.root.inert=true
  let intent=false,byKey=false
  const earlyHeld=new Set<string>()
  const prepare=()=>{intent=true;sound.prime()}
  const earlyKey=(e:KeyboardEvent)=>{
    if(e.repeat||e.altKey||e.ctrlKey||e.metaKey)return
    if(['Space','Enter','KeyW','KeyG','ShiftLeft','ShiftRight'].includes(e.code)){
      if(!e.code.startsWith('Shift')){byKey=true;prepare()}
      earlyHeld.add(e.code)
    }
  }
  const earlyUp=(e:KeyboardEvent)=>earlyHeld.delete(e.code)
  const cancelEarly=()=>{intent=false;earlyHeld.clear()}
  boot.addEventListener('pointerdown',()=>{byKey=false;prepare()})
  window.addEventListener('keydown',earlyKey)
  window.addEventListener('keyup',earlyUp)
  window.addEventListener('blur',cancelEarly)
  const fullRoute=!new URLSearchParams(location.search).has('core')
  const createGame=()=>new Game(fullRoute?itinerary:{})
  let game=createGame()
  stamp('suit')
  // Let the opening image paint before texture synthesis and program compilation
  // can occupy the graphics queue. Still initialize in a hidden tab.
  const sky=textures()
  if(!document.hidden)await new Promise<void>(resolve=>{
    const ready=()=>resolve()
    requestAnimationFrame(()=>requestAnimationFrame(ready))
    setTimeout(ready,125)
  })
  const shared=await sky
  stamp('sky')
  const view=new View(canvas,shared)
  stamp('world')
  game.field=view.cosmos.field
  const controls=new Controls(canvas,game,hud,sound,()=>{
    sound.stop()
    view.fx.clear(true)
    view.cachedFracture=-1
    game=createGame()
    game.field=view.cosmos.field
    controls.game=game
    controls.clear()
    last=0
  })
  const {renderer,camera,scene}=view
  const fixed=__TEST__&&(location.search.includes('fixed')||!!(window as any).__FIXED__)
  let last=0,dirty=true,stopped=false
  const headset=new Headset(controls,view,dispatch,()=>{last=0;dirty=true})
  const quality=document.querySelector<HTMLSelectElement>('#detail')!
  if(quality.value!=='auto')view.setQuality(quality.value)
  if(intent&&!fixed)view.adapt(0,true)
  quality.onchange=()=>{view.setQuality(quality.value);dirty=true;if(fixed&&!stopped)draw()}
  function dispatch(){
    controls.log.visit(game)
    for(const cue of game.cues){
      if(cue.kind==='awaken')continue
      const pan=cue.pan??0
      controls.pad.cue(cue.kind)
      headset.cue(cue.kind)
      sound.signal(cue,pan)
      view.fx.cue(cue,game)
    }
    game.cues.length=0
  }
  function draw(){
    dispatch()
    view.frame(game)
    hud.update(game,view.camera)
    dirty=false
  }
  function frame(ms:number){
    if(stopped||document.hidden||headset.presenting)return
    const real=last?(ms-last)/1000:0
    last=ms
    controls.poll(real)
    if(game.status!==PAUSED){
      const dt=Math.min(game.active?.48:.31,Math.max(0,real))
      game.advance(dt)
      view.adapt(dt,game.active)
      draw()
    }else if(dirty)draw()
  }
  window.addEventListener('resize',()=>{if(headset.presenting)return;view.resize();dirty=true;if(fixed&&!stopped)draw()})
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    stopped=true
    headset.leave()
    controls.guide(true)
    view.loseContext()
    controls.recovering(true)
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    stopped=false;dirty=true;last=0
    view.resize()
    controls.recovering(false)
  })
  window.addEventListener('visibilitychange',()=>{last=0})
  draw()
  stamp('first')
  window.removeEventListener('keydown',earlyKey)
  window.removeEventListener('keyup',earlyUp)
  window.removeEventListener('blur',cancelEarly)
  boot.remove()
  hud.root.inert=false
  if(intent&&!document.hidden){
    hud.setKeyboard(byKey)
    controls.start(false)
    for(const key of earlyHeld)controls.down(key)
    hud.update(game,view.camera)
  }
  if(__TEST__){
    ;(window as any).lab={
      get game(){return game},view,controls,sound,hud,shared,renderer,camera,scene,headset,
      render:draw,dispatch,
      tick(dt:number,show=true){game.advance(dt);if(show)draw()},
      pick(x:number,y:number){const r=new THREE.Raycaster();r.setFromCamera(new THREE.Vector2(x*2-1,1-y*2),camera);console.log(JSON.stringify(r.intersectObjects(scene.children,true).filter(a=>a.object.name).slice(0,5).map(h=>[h.point,h.object.name,h.instanceId])))}
    }
  }
  if(!fixed)renderer.setAnimationLoop(frame)
}
launch().catch(e=>{
  console.error(e)
  const el=document.querySelector('#boot')
  if(el)el.classList.add('failure')
  if(el)el.textContent=ko("Unable to start the renderer. Enable WebGL 2 and hardware acceleration, then reload.")
})
