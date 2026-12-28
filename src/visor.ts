import * as T from 'three'
import { IDLE,PAUSED } from './flight'
import type { Game } from './game'
import { PAD_GUIDE,PAD_HINTS } from './gamepad'
import { AGES,V,clamp,ease,smooth } from './math'
import type { Hotkey } from './voyage/types'
import {ko} from './ko'

export type VisorInput='xr'|'pad'|'keys'
const ink='#f0f7ff',gold='#ffcd78',hot='#ff917d',mint='#73ffe4'
const colors=['#ffc280','#82e9ff','#d3adff']
const tasks=[
  'Absorb the stellar seed','Divert the city’s power','Break the exposed heart',
  'Fly through the iris','Silence the wardens','Absorb the pocket universe',
  'Destroy your future self','Cross the event horizon','Approach the last universe',''
]
const xr:Record<Hotkey,string>={
  E:'A',Fire:'R trigger',Grip:'L trigger',G:'R squeeze',Boost:'L squeeze',
  F:'X',R:'L stick click',T:'R stick click',Q:'B',1:'B',2:'B',3:'B',
  Move:'L stick',Look:'Right hand',Ascend:'R stick up',Descend:'R stick down'
}
const keys:Record<Hotkey,string>={
  E:'E',Fire:'LMB',Grip:'RMB',G:'G',Boost:'Shift',F:'F',R:'R',T:'T',Q:'Q',1:'1',2:'2',3:'3',
  Move:'WASD',Look:'Mouse',Ascend:'Space',Descend:'C'
}
const guides:Record<VisorInput,[string,string][]>={
  xr:[
    ['L stick','Fly and strafe'],['R stick ↑ / ↓','Rise and descend'],
    ['R stick sideways','Snap turn'],['Right hand','Aim'],['R squeeze','Follow target'],['L squeeze','Boost'],
    ['R trigger','Fire'],['L trigger','Grip and release'],['A','Absorb'],['B','Shift age'],
    ['X','Stasis and resume'],['Stick click L/R','Reverse / accelerate']
  ],
  pad:PAD_GUIDE,
  keys:[
    ['WASD','Fly and strafe'],['Space / C','Rise and descend'],['Mouse / arrows','Aim'],
    ['G','Follow target'],['Shift','Boost'],['P','Pause and resume'],
    ['LMB / Z','Fire'],['RMB / X','Grip and release'],['E','Absorb'],
    ['Q / 1 2 3','Shift age'],['F','Stasis and resume'],['R / T','Reverse / accelerate']
  ]
}

const pauseKey=(input:VisorInput)=>input==='xr'?'Y':input==='pad'?'Start':'P'
export function visorHint(text:string,input:VisorInput,age:number,mark=false){
  const binding:Record<string,string>=input==='pad'?PAD_HINTS:input==='keys'?keys:xr
  return text.replace(/\[(\w+)\]/g,(_,action:string)=>{
    const twice=input==='xr'&&/^[123]$/.test(action)&&(+action+2-age)%3===2
    const key=action==='Pause'?pauseKey(input):twice?'B ×2':binding[action]??action
    return mark?'['+key+']':key
  }).replace(/\s+/g,' ').trim()
}

const shot=V()
function instruction(g:Game,d:number){
  if(g.stage===9||g.journey.crossing)return ''
  if(g.mission)return g.mission.hint
  if(g.mode===1&&!g.earlyStasis&&g.readyShots&&(!g.reflecting||g.readyShots>=5))return '[F]  ·  Release volley'
  if(g.held>=0)return 'Release [Grip] to throw'
  if(g.mode===1&&!g.earlyStasis&&g.inBattle)return 'Hold [Fire] to store a volley'
  if(g.wrong)return '['+(g.desiredAge!+1)+']  ·  Shift to the '+AGES[g.desiredAge!]
  if((g.stage<2||g.stage===5)&&d<=27)return '[E]  ·  Absorb'
  if(g.stage===8&&d<28)return g.input.absorb?'Release [E]':g.input.grab||g.input.fire?'Release [Grip] and [Fire]':'Let it be'
  if(g.stage===2&&d<180)return '[Fire]  ·  Fire     [Grip]  ·  Throw wreckage'
  if(g.inBattle&&d<205){
    for(const s of g.shots){
      if(s.returned||s.delay>0||s.life<=0||s.age!==g.age)continue
      shot.subVectors(s.p,g.pos)
      if(shot.lengthSq()<38*38&&shot.normalize().dot(g.forward)>.69&&s.v.dot(shot)<0){
        return '[Grip]  ·  Reflect incoming fire'
      }
    }
    if(g.now<g.shieldUntil)return 'Shield reforming'
    if(g.reflecting)return g.freezeCharge>=.3?'[F] Freeze, then hold [Fire]':'[Grip] Reflect a bolt at the mirror'
    if(g.stage===6&&!g.armor&&g.learned&&g.boss.charge>.04&&g.palms.every(p=>p.down<0))
      return '[Fire] Hit a palm to silence it'
    if(g.copying&&g.boss.charge>.12)return '[Move] · It copies your shots'
    if(g.hp<54)return '[F]  ·  Freeze incoming fire'
    return '[Fire]  ·  Fire     [Move]  ·  Strafe'
  }
  if(g.stage===3&&d<57){
    if(g.mode===1)return g.gateWidth>1.05?'Fly through':'[F]  ·  Resume time'
    return g.gateWidth<3?'Wait for the iris':'[F]  ·  Freeze the open iris'
  }
  if(g.input.focus)return ''
  if(g.stage===0)return '[Move] Fly   ·   Hold [G] to follow   ·   [Pause] Controls'
  if(d>30)return 'Hold [G] to follow'
  return ''
}

// The same summary feeds the headset strips and the control tests. It does
// not require the flat HUD, pointer lock or a DOM overlay in an XR session.
export function visorCues(g:Game,input:VisorInput='xr'){
  const d=g.distance
  const close=g.stage===8&&d<28
  const waiting=close?g.patience/6.6:null
  const progress=g.mission?.progress??waiting
  const task=g.journey.crossing?'':g.mission?.task??(close?'Stay close':g.reflecting?'Pierce the mirror':tasks[g.stage])
  const age=g.beyond?'':AGES[g.age]
  const bank=g.volleyBank.length
  const time=g.mode===-1?(g.reverseSeconds<=.01?'Limit':'Reversing'):
    g.mode===1?'Stasis':g.mode===2?'Accelerated':''
  const stored=bank?bank+' stored'+(g.readyShots?'':' in '+AGES[g.volleyBank[0].age]):''
  const charge=g.mode===2?-1:g.mode===-1?g.reverseSeconds/5.8:
    g.mode===1?g.stopped/4.57:g.freezeCharge<.999?g.freezeCharge:-1
  const wing=g.inBattle&&g.stage===4?g.activeWing.length:0
  const enemy=g.journey.crossing||g.mission?'':g.stage===6?
    'Custodian  /  '+(g.now<g.shieldUntil?'Reforming':g.wrong?'Shielded':g.reflecting?'Mirror':g.copying&&g.boss.charge>.12?'Returning fire':'Exposed'):
    wing?wing+(wing===1?' warden':' wardens'):''
  const shell=enemy&&g.stage===6?(3-g.armor-1+g.boss.hp/g.boss.max)/3:-1
  const caption=g.voiceLine||g.banner
  const isSpeech=!!g.voiceLine
  const prompt=visorHint(instruction(g,d),input,g.age,true)
  const hint=prompt.replace(/[\[\]]/g,'')
  const rescued=g.stage===9?g.journey.rescued:0
  const families=rescued>0?rescued.toLocaleString('en-US')+(rescued===1?' family':' families'):''
  const end=g.canReplay
  const again=input==='keys'?'Enter':input==='pad'?'View + A':'A'
  return {task,age,title:g.title,caption,isSpeech,prompt,hint,enemy,families,end,again,resume:pauseKey(input),
    progress:progress===null?-1:Math.round(clamp(progress)*100),
    hp:Math.ceil(clamp(g.hp,0,100)),charge:charge<0?-1:Math.round(clamp(charge)*48),
    shell:shell<0?-1:Math.round(clamp(shell)*90),time,stored,color:colors[g.age]}
}

type Cues=ReturnType<typeof visorCues>
type Ctx=CanvasRenderingContext2D
const radius=1.68

// In the central region a target keeps its world depth for binocular
// fusion. Outside it the arrow rides on the visor's elliptical boundary.
// Directions are in the unprojected central camera frame, looking down -Z.
export function visorBearing(direction:T.Vector3,out:T.Vector3){
  const {x,y,z}=direction
  const extent=Math.hypot(x/.42,y/.189)
  if(-z>0&&extent< -z){
    out.copy(direction).multiplyScalar(clamp(-z,1.75,840)/(-z))
    return true
  }
  if(extent>1e-7)out.set(x/extent,y/extent,-1)
  else out.set(.42,0,-1)
  // Ease disparity, rather than physical depth, on the way from marker to
  // arrow. A distant point crossing the margin should never jump to 1.68 m.
  const blend=z<0?smooth(1,1.35,extent/-z):1
  const range=out.length()*clamp(-z,1.75,840)
  out.setLength(1/((1-blend)/range+blend/radius))
  return false
}

export function visorMotion(g:Game,previous:number,dt:number){
  // Head tracking alone never closes the aperture. Damp the response to
  // forward motion and ease out more slowly when the pilot comes to rest.
  const target=!g.active?0:clamp(.55*smooth(10,102,g.speed)+.21*g.boost+
    .19*Math.abs(g.strafe)+.37*g.journey.warp+.33*g.fall,0,.79)
  return previous+(target-previous)*ease(target>previous?7:3.3,clamp(dt,0,.12))
}

function label(c:Ctx,source:string,x:number,y:number,px:number,color=ink,
  align:CanvasTextAlign='left',face='Space',width=1400){
  if(!source)return
  const text=ko(source)
  c.textAlign=align
  c.font='500 '+px+'px '+face+(face==='Mono'?', KR, monospace':', KR, sans-serif')
  c.fillStyle=color
  c.lineJoin='round'
  c.lineWidth=2.52
  c.strokeStyle='rgba(0,6,14,.79)'
  c.strokeText(text,x,y,width)
  c.shadowColor='rgba(0,6,14,.97)'
  c.shadowBlur=6
  c.shadowOffsetY=2
  c.fillText(text,x,y,width)
  c.shadowBlur=c.shadowOffsetY=0
}

function shade(c:Ctx,x:number,y:number,w:number,h:number,amount=.68){
  for(const side of [-1,1]){
    c.save()
    c.translate(x,y)
    c.scale(side*Math.min(w*.5,side<0?x:c.canvas.width-x),h*.5)
    const f=c.createRadialGradient(0,0,0,0,0,1)
    f.addColorStop(0,'rgba(1,6,15,'+amount+')')
    f.addColorStop(.67,'rgba(1,6,15,'+amount*.85+')')
    f.addColorStop(1,'rgba(2,6,16,0)')
    c.fillStyle=f;c.fillRect(0,-1,1,2)
    c.restore()
  }
}

function bar(c:Ctx,x:number,y:number,w:number,h:number,p:number,segments:number,color:string){
  const unit=w/segments,gap=segments===1?0:Math.min(4,unit*.17)
  for(let n=0;n<segments;n++){
    c.fillStyle='rgba(108,146,170,.43)'
    c.fillRect(x+n*unit,y,unit-gap,h)
    c.fillStyle=color
    c.fillRect(x+n*unit,y,(unit-gap)*clamp(p*segments-n),h)
  }
}

function heading(c:Ctx,s:Cues){
  if(s.task){
    shade(c,344,97,1030,199)
    c.fillStyle=s.color
    c.fillRect(64,55,4,79)
    label(c,s.title.toUpperCase(),89,68,29,s.color,'left','Mono',615)
    label(c,s.task,89,114,39,ink,'left','Space',637)
    if(s.enemy){
      label(c,s.enemy.toUpperCase(),89,161,24,hot,'left','Mono',419)
      if(s.shell>=0)bar(c,417,154,210,6,s.shell/90,3,hot)
    }
  }
  if(!s.age)return
  shade(c,1177,96,638,191)
  const tint=s.hp<36?hot:s.color
  label(c,s.age.toUpperCase(),1343,69,30,s.color,'right','Mono')
  bar(c,1145,100,201,8,s.hp/100,10,tint)
  if(s.time)label(c,s.time,1118,71,28,ink,'right','Ox',291)
  if(s.stored)label(c,s.stored,1344,149,27,ink,'right','Ox',430)
  if(s.charge>=0)bar(c,936,102,180,4,s.charge/48,1,s.color)
}

function prompt(c:Ctx,s:Cues){
  const parts=s.prompt.split(/(\[[^\]]+\])/g).filter(Boolean).map(part=>{
    const key=part.startsWith('[')
    const text=key?part.slice(1,-1).toUpperCase():part
    c.font=key?'500 30px Mono, monospace':'500 35px Space, sans-serif'
    const width=c.measureText(text).width+(key?27:0)
    return {key,text,width}
  })
  const span=parts.reduce((sum,p)=>sum+p.width,0)
  c.save()
  c.translate(c.canvas.width/2,149)
  c.scale(Math.min(1,1228/span),1)
  let x=-span/2
  for(const {key,text,width} of parts){
    if(key){
      c.beginPath();c.roundRect(x,-23,width,46,7)
      c.fillStyle='rgba(2,9,20,.92)';c.fill()
      c.lineWidth=2.5;c.strokeStyle=s.color;c.stroke()
      label(c,text,x+width/2,1,30,s.color,'center','Mono')
    }else label(c,text,x,0,35)
    x+=width
  }
  c.restore()
}

function lower(c:Ctx,s:Cues){
  const x=c.canvas.width/2
  if(s.caption){
    shade(c,x,70,Math.min(1700,460+s.caption.length*23),117,.79)
    label(c,s.caption,x,69,s.isSpeech?37:33,s.isSpeech?ink:gold,'center','Space',1251)
  }
  if(s.hint){
    shade(c,x,149,Math.min(1604,296+s.hint.length*24),97,.8)
    prompt(c,s)
  }
  if(s.progress>=0){
    c.fillStyle='rgba(2,8,17,.76)';c.fillRect(x-173,189,346,13)
    bar(c,x-170,193,340,5,s.progress*.01,1,s.color)
  }
}

function pause(c:Ctx,input:VisorInput,resume:string){
  c.fillStyle='rgba(3,9,18,.887)'
  c.beginPath();c.roundRect(13,13,1174,784,23);c.fill()
  const light=colors[1]
  label(c,'FLIGHT PAUSED',600,94,43,ink,'center','Ox')
  label(c,input==='xr'?'HEADSET CONTROLS':input==='keys'?'KEYBOARD AND MOUSE':'GAMEPAD',
    600,148,25,light,'center','Mono')
  for(const [j,[binding,action]] of guides[input].entries()){
    const x=j<6?53:630,y=232+72*(j%6)
    label(c,binding,x,y,26,light,'left','Mono',222)
    label(c,action,x+246,y,30,ink,'left','Space',261)
    c.fillStyle='rgba(134,213,255,.164)';c.fillRect(x,y+32,501,2)
  }
  label(c,resume+'   ·   Resume flight',600,712,32,ink,'center','Space')
}

function target(c:Ctx,inSight:boolean,color:string,d:number,health:number){
  if(inSight){
    c.save();c.translate(104,91)
    c.beginPath()
    for(let i=0;i<4;i++){
      c.moveTo(-15,-11);c.lineTo(0,-26);c.lineTo(15,-11)
      c.rotate(Math.PI*.5)
    }
    c.lineJoin='round'
    c.lineWidth=6;c.strokeStyle='rgba(0,6,15,.77)';c.stroke()
    c.lineWidth=2.65;c.strokeStyle=color;c.stroke();c.restore()
    if(health>=0){
      c.fillStyle='rgba(1,3,7,.89)';c.fillRect(43,37,122,11)
      bar(c,46,40,116,5,health/100,1,hot)
    }
  }
  shade(c,104,151,192,53,.82)
  label(c,Math.round(d)+' m',104,151,32,color,'center','Mono',180)
}
function reticle(c:Ctx){
  c.translate(64,64)
  c.beginPath()
  c.moveTo(-39,0);c.lineTo(-19,0);c.moveTo(19,0);c.lineTo(39,0)
  c.lineWidth=9;c.strokeStyle='rgba(0,4,9,.76)';c.stroke()
  c.lineWidth=4.8;c.strokeStyle='#fff';c.stroke()
  c.beginPath();c.arc(0,0,5.4,0,Math.PI*2)
  c.strokeStyle='rgba(0,4,9,.75)';c.lineWidth=6;c.stroke()
  c.fillStyle='#fff';c.fill()
}
function bearing(c:Ctx){
  c.translate(48,48)
  c.beginPath();c.moveTo(0,-31);c.lineTo(24,22);c.lineTo(0,12);c.lineTo(-24,22)
  c.closePath();c.lineJoin='round'
  c.strokeStyle='rgba(0,7,15,.82)';c.lineWidth=5;c.stroke()
  c.fillStyle='#fff';c.fill()
}

// The strips have constant projected texel density, even at the ends.
// Only a change of content uploads a new texture. Tracking uses matrices.
class Layer{
  readonly mesh
  private c
  private map
  private cache=''
  constructor(name:string,width:number,height:number,order:number,span?:number,y=0){
    const canvas=document.createElement('canvas')
    canvas.width=width;canvas.height=height
    this.c=canvas.getContext('2d',{alpha:true})!
    this.map=new T.CanvasTexture(canvas)
    this.map.colorSpace=T.SRGBColorSpace
    this.map.generateMipmaps=true
    this.map.minFilter=T.LinearMipmapLinearFilter
    const material=new T.MeshBasicMaterial({map:this.map,transparent:true,toneMapped:false,
      fog:false,depthWrite:false,depthTest:false})
    const geo=new T.PlaneGeometry(1,1,span?36:1,span?14:1)
    if(span){
      const p=geo.attributes.position,v=V()
      for(let i=0;i<p.count;i++){
        v.set(p.getX(i)*span,p.getY(i)*span*height/width+y,-1).setLength(radius)
        p.setXYZ(i,v.x,v.y,v.z)
      }
    }
    this.mesh=new T.Mesh(geo,material)
    this.mesh.name='Visor • '+name
    this.mesh.renderOrder=order
    this.mesh.frustumCulled=false
    this.mesh.visible=false
  }
  paint(key:string,draw:(c:Ctx)=>void){
    if(this.cache===key)return
    this.cache=key
    const c=this.c
    c.save()
    c.clearRect(0,0,c.canvas.width,c.canvas.height)
    c.textBaseline='middle'
    draw(c)
    c.restore()
    this.map.needsUpdate=true
  }
  place(at:T.Vector3,tangent:number){
    const w=-at.z*tangent
    this.mesh.position.copy(at)
    this.mesh.scale.set(w,w*this.c.canvas.height/this.c.canvas.width,1)
  }
  dispose(){
    this.map.dispose()
    this.mesh.material.dispose()
    this.mesh.geometry.dispose()
  }
}

function comfort(){
  const matte=new T.ShaderMaterial({
    uniforms:{motion:{value:0},damage:{value:0},shade:{value:0}},
    transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:`
      varying vec2 plane;
      void main(){
        plane=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float motion,damage,shade;
      varying vec2 plane;
      void main(){
        float r=length(plane*vec2(1.,1.113));
        float aperture=smoothstep(.71-motion*.33,1.22-motion*.17,r);
        float wound=smoothstep(.51,1.17,r)*damage;
        vec3 c=mix(vec3(.0008,.0018,.0041),vec3(.19,.012,.006),wound);
        gl_FragColor=vec4(c,min(.84,shade+motion*aperture+wound*.47));
        #include <colorspace_fragment>
      }`
  })
  const mask=new T.Mesh(new T.PlaneGeometry(5.6,5.6),matte)
  mask.name='Visor • comfort aperture'
  mask.frustumCulled=false
  mask.position.z=-1
  return mask
}

export class Visor{
  readonly root=new T.Group()
  private readonly header=new Layer('navigation',1408,216,5,1.014,.321)
  private readonly footer=new Layer('transmission',1408,252,5,1.034,-.302)
  private readonly modal=new Layer('flight guide',1200,810,7,1.015)
  private readonly marker=new Layer('range',208,182,2)
  private readonly arrow=new Layer('bearing',96,96,3)
  private readonly aim=new Layer('pointer',128,128,4)
  private readonly layers=[this.header,this.footer,this.marker,this.arrow,this.aim,this.modal]
  private readonly mask=comfort()
  private readonly inverse=new T.Quaternion()
  private readonly local=V()
  private readonly at=V()
  private readonly ray=V()
  private closing=0
  private rangeAt=-1
  private range=-1
  constructor(){
    this.root.name='Visor'
    this.root.add(this.mask,...this.layers.map(x=>x.mesh))
    this.arrow.paint('bearing',bearing)
    this.aim.paint('reticle',reticle)
  }
  update(g:Game,head:T.Camera,dt:number,input:VisorInput='xr'){
    head.getWorldPosition(this.root.position)
    head.getWorldQuaternion(this.root.quaternion)
    this.inverse.copy(this.root.quaternion).invert()
    const paused=g.status===PAUSED
    const opening=g.elapsed<6.33
    const dim=clamp(1.36-g.journey.warp*1.91)
    const hud=!paused&&g.status!==IDLE&&!opening&&g.stage!==9
    this.header.mesh.visible=hud&&!g.journey.crossing
    this.header.mesh.material.opacity=dim
    this.footer.mesh.visible=!paused&&!opening&&g.status!==IDLE
    this.footer.mesh.material.opacity=g.journey.crossing?1:dim
    this.closing=visorMotion(g,this.closing,dt)
    const u=this.mask.material.uniforms
    u.motion.value=this.closing
    u.shade.value=paused?.47:0
    u.damage.value=clamp(g.hurt)
    this.mask.visible=paused||this.closing>.003||g.hurt>.003
    this.text(g,input,opening)
    this.sights(g,hud&&!g.journey.crossing&&!g.spatial?.reading,dim)
  }
  private text(g:Game,input:VisorInput,opening:boolean){
    const s=visorCues(g,input)
    if(this.header.mesh.visible){
      const key=[s.age,s.title,s.task,s.time,s.stored,s.enemy,s.hp,s.charge,s.shell].join('|')
      this.header.paint(key,c=>heading(c,s))
    }
    if(g.quietCoda&&!g.spatial?.reading){
      s.hint=s.again+'   ·   Begin again'
      s.prompt='['+s.again+']  ·  Begin again'
    }
    if(!s.caption&&!s.hint&&s.progress<0)this.footer.mesh.visible=false
    if(this.footer.mesh.visible){
      const key=[s.prompt,s.caption,s.isSpeech,s.progress,s.color].join('|')
      this.footer.paint(key,c=>lower(c,s))
    }
    const panel=this.modal
    panel.mesh.visible=true
    if(g.status===PAUSED){
      panel.paint('paused'+input,c=>pause(c,input,s.resume))
    }else if(s.end&&!g.quietCoda){
      panel.paint('end'+s.families+s.again,c=>{
        shade(c,600,399,1080,471,.74)
        label(c,s.families.toUpperCase(),600,315,28,gold,'center','Mono')
        label(c,'The next second',600,391,68,ink,'center','Ox')
        label(c,s.again+'   ·   Begin again',600,491,31,ink,'center')
      })
    }else if(g.status!==IDLE&&opening&&g.elapsed>.24){
      const count=g.elapsed>2.65
      panel.paint('opening'+count,c=>{
        shade(c,600,402,1260,351,.72)
        label(c,'You have already destroyed this universe',600,366,43,ink,'center')
        if(count)label(c,'7,429 times.',600,451,61,gold,'center','Ox')
      })
    }else panel.mesh.visible=false
  }
  private sights(g:Game,visible:boolean,opacity:number){
    const active=visible&&!(g.stage===8&&g.distance<28)
    const aim=this.aim,arrow=this.arrow,mark=this.marker
    aim.mesh.visible=visible&&!g.beyond
    arrow.mesh.visible=false;mark.mesh.visible=active&&!g.mission?.hideBearing
    if(!active)return
    const d=g.distance
    this.local.subVectors(g.objective,this.root.position).applyQuaternion(this.inverse)
    const inside=visorBearing(this.local,this.at)
    const hostile=g.mission?g.mission.hostile:g.inBattle||g.stage===2
    const color=hostile?hot:gold
    const enemy=g.inBattle?g.nextFoe:null
    const health=enemy?Math.round(enemy.hp/enemy.max*100):
      g.stage===2&&!g.mission?Math.round(g.sealHP/85*100):-1
    mark.place(this.at,.15)
    mark.mesh.material.opacity=opacity
    // Keep the pointer at headset frequency. Upload just the range digits
    // at 20 Hz while cruising. Close work gets a fresh reading every frame.
    if(d<64||g.now<this.rangeAt||g.now-this.rangeAt>=.05||Math.abs(this.range-d)>8){
      this.range=Math.round(d)
      this.rangeAt=g.now
    }
    mark.paint([inside,color,this.range,health].join('|'),c=>target(c,inside,color,this.range,health))
    if(!inside&&!g.mission?.hideBearing){
      arrow.mesh.visible=true
      arrow.place(this.at,.046)
      arrow.mesh.rotation.z=Math.atan2(-this.at.x,this.at.y)
      arrow.mesh.material.color.set(color)
      arrow.mesh.material.opacity=opacity
    }
    if(!aim.mesh.visible)return
    // The controller ray can be independent of the headset. Project a
    // physical point along it at the range where aim and target should fuse.
    this.ray.copy(g.pos).addScaledVector(g.forward,clamp(d,2.7,140))
      .sub(this.root.position).applyQuaternion(this.inverse)
    if(this.ray.z>=-.01){aim.mesh.visible=false;return}
    aim.place(this.ray,.039)
    aim.mesh.material.opacity=opacity*smooth(1.21,.82,Math.hypot(this.ray.x,this.ray.y)/-this.ray.z)
    aim.mesh.material.color.set(g.now-g.markAt<.18?mint:'#ffffff')
  }
  dispose(){
    for(const layer of this.layers)layer.dispose()
    this.mask.geometry.dispose()
    this.mask.material.dispose()
    this.root.clear()
  }
}
