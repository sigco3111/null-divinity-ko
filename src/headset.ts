import * as T from 'three'
import {TrackedPilot,TrackingSpace,type Extremities} from './rig'
import type {View} from './view'
import type {Controls} from './input'
import type {Game} from './game'
import {Visor} from './visor'
import {ko} from './ko'
import {byId} from './hud'
import {PAUSED} from './flight'

// The compositor owns this framebuffer. We borrow it during XR animation
// callbacks for the last optical pass and the binocular, world-space visor.
// Rendering one view at a time preserves each eye's asymmetric projection
// through the geodesic sky, temporal seam, refraction and bloom passes.
type LayerRenderer=T.WebGLRenderer&{
  setRenderTargetFramebuffer(target:T.WebGLRenderTarget,framebuffer:WebGLFramebuffer|null):void
}
export class Headset{
  readonly pilot=new TrackedPilot()
  readonly space=new TrackingSpace()
  private overlay=new T.Scene()
  private visor?:Visor
  private reference?:XRReferenceSpace
  private layer?:XRWebGLLayer
  private output?:T.WebGLRenderTarget
  private session?:XRSession
  private opening=false
  private started=false
  private epoch=0
  private last=0
  private original={motion:1,aim:false}
  private eye=new T.Matrix4()
  private head=new T.Matrix4()
  private arms=[0,1].map(()=>({wrist:new T.Matrix4(),ray:new T.Matrix4()}))
  private hands:Extremities=[null,null]
  private prevGame?:Game
  private prevRegion=''
  get presenting(){return this.opening||!!this.session}
  constructor(private controls:Controls,private view:View,private dispatch:()=>void,private resetClock:()=>void){
    if(!isSecureContext||!navigator.xr||typeof XRWebGLLayer==='undefined')return
    const check=async()=>{
      const ready=await navigator.xr?.isSessionSupported('immersive-vr').catch(()=>false)
      for(const id of ['guideXR','enterXR']){
        const el=byId(id)
        el.hidden=!ready
        el.onclick=()=>void this.enter()
      }
    }
    navigator.xr.addEventListener?.('devicechange',check)
    void check()
  }
  cue(kind:string){
    if(this.started)this.pilot.cue(kind,this.controls.pad.rumble)
  }
  private notice(message=''){
    byId('xrNotice').textContent=ko(message)
    byId('xrNotice').hidden=!message
  }
  private async enter(){
    if(this.presenting||this.view.renderer.getContext().isContextLost())return
    this.opening=true;this.controls.immersive=true;this.notice()
    const ticket=++this.epoch
    const {renderer}=this.view
    const gl=renderer.getContext()
    try{
      const request=navigator.xr!.requestSession('immersive-vr')
      this.controls.sound.prime()
      const session=await request
      if(ticket!==this.epoch){void session.end().catch(()=>{});return}
      this.session=session
      session.addEventListener('end',()=>{if(this.session===session)this.leave()},{once:true})
      session.addEventListener('visibilitychange',()=>{
        if(this.session!==session)return
        this.last=0
        if(session.visibilityState!=='visible')this.pause()
        this.space.reset()
      })
      await gl.makeXRCompatible()
      if(this.session!==session)return
      const layer=new XRWebGLLayer(session,gl,{antialias:false,alpha:false,depth:true,
        ignoreDepthValues:true,framebufferScaleFactor:.85})
      session.updateRenderState({baseLayer:layer,depthNear:.035,depthFar:11000})
      const reference=await session.requestReferenceSpace('local')
      if(this.session!==session)return
      reference.addEventListener('reset',()=>{if(session===this.session)this.space.reset()})
      this.reference=reference
      this.layer=layer
      this.output=Object.assign(new T.WebGLRenderTarget(layer.framebufferWidth,layer.framebufferHeight,
        {colorSpace:T.SRGBColorSpace,depthBuffer:true}),{isXRRenderTarget:true})
      this.output.scissorTest=true
      this.visor=new Visor()
      this.overlay.add(this.visor.root)
      this.view.enterHeadset()
      this.space.reset();this.pilot.clear();this.last=0
      this.opening=false
      session.requestAnimationFrame(this.frame)
    }catch{
      if(ticket===this.epoch)this.leave('Headset unavailable. Check its connection and browser permissions, or continue on screen.')
    }
  }
  private pause(){
    if(this.started)this.controls.guide(true)
    this.pilot.clear()
    this.last=0
  }
  leave(message=''){
    if(!this.presenting)return
    ++this.epoch
    const {controls,view}=this,session=this.session
    this.session=undefined
    this.opening=false
    this.pilot.clear()
    controls.immersive=false
    const g=controls.game
    if(this.started){
      g.motion=this.original.motion;g.aimAssist=this.original.aim
      g.spatial=undefined
      this.started=false
    }
    controls.clear()
    this.prevGame=undefined
    this.prevRegion=''
    if(this.visor){
      this.overlay.remove(this.visor.root)
      this.visor.dispose()
      this.visor=undefined
    }
    if(this.output)view.renderer.properties.remove(this.output)
    this.output=undefined;this.layer=undefined;this.reference=undefined
    if(view.linked)view.leaveHeadset()
    if(session)void session.end().catch(()=>{})
    this.resetClock()
    if(g.active||message)controls.guide(true)
    this.notice(message)
  }
  private frame:XRFrameRequestCallback=(ms,frame)=>{
    if(frame.session!==this.session||!this.reference)return
    this.session.requestAnimationFrame(this.frame)
    if(this.session.visibilityState!=='visible')return
    try{
      const pose=frame.getViewerPose(this.reference)
      if(!pose?.views.length){this.pause();this.space.reset();return}
      const dt=this.last?Math.min(.08,Math.max(0,(ms-this.last)*.001)):0
      this.last=ms
      this.step(dt,pose,frame)
      this.paint(dt,pose)
    }catch(error){
      console.warn('Interrupted headset frame',error)
      this.leave('Headset display interrupted. Your flight is paused.')
    }
  }
  private step(dt:number,pose:XRViewerPose,frame:XRFrame){
    const {controls,space,pilot}=this
    if(!this.started){
      this.started=true
      this.original.motion=controls.game.motion;this.original.aim=controls.game.aimAssist
      controls.clear();controls.game.resetAttitude();controls.start(false)
    }
    controls.poll(dt)
    this.hands[0]=this.hands[1]=null
    let left:Gamepad|undefined,right:Gamepad|undefined
    for(const source of frame.session.inputSources){
      if(source.handedness==='none')continue
      const k=source.handedness==='left'?0:1
      const ray=frame.getPose(source.targetRaySpace,this.reference!)
      if(!ray)continue
      const wrist=source.gripSpace?frame.getPose(source.gripSpace,this.reference!):null
      const hand=this.arms[k]
      hand.wrist.fromArray((wrist??ray).transform.matrix)
      hand.ray.fromArray(ray.transform.matrix)
      this.hands[k]=hand
      if(k===1)right=source.gamepad??undefined
      else left=source.gamepad??undefined
    }
    const edges=pilot.update(left,right)
    if(edges.includes('Pause')){
      if(controls.game.active)this.pause()
      else {controls.start(false);pilot.clear()}
    }else if(controls.game.active&&controls.game.canReplay&&edges.includes('KeyE')){
      byId('again').click();pilot.clear()
    }
    const g=controls.game
    g.motion=0;g.aimAssist=true
    controls.refresh()
    if(g.active)pilot.merge(g.input)
    const region=g.mission?.id??(g.beyond?'interval':'home')
    if(g!==this.prevGame||region!==this.prevRegion)space.reset()
    this.prevGame=g;this.prevRegion=region
    space.update(g,this.head.fromArray(pose.transform.matrix),this.hands,pilot.step)
    if(g.status!==PAUSED){
      for(const edge of edges)if(edge!=='Pause')g.press(edge)
      g.advance(dt)
    }
    space.center(g)
    this.dispatch()
    this.visor!.update(g,space.head,dt,pilot.active?'xr':controls.pad.active?'pad':'keys')
  }
  private paint(dt:number,pose:XRViewerPose){
    const {view,space,controls}=this
    const renderer=view.renderer as LayerRenderer
    const output=this.output!,layer=this.layer!
    renderer.setRenderTargetFramebuffer(output,layer.framebuffer)
    let first=true
    for(const v of pose.views){
      const viewport=layer.getViewport(v)
      if(!viewport)continue
      const {x,y,width,height}=viewport
      if(first){view.adaptHeadset(width,height,dt);first=false}
      output.viewport.set(x,y,width,height)
      output.scissor.copy(output.viewport)
      const camera=space.view(controls.game,this.eye.fromArray(v.transform.matrix),v.projectionMatrix)
      const offset=camera.position.clone().sub(space.head.position).dot(space.side)
      view.frame(controls.game,{camera,output,hands:space.output,overlay:this.overlay,offset})
    }
    renderer.setRenderTarget(null)
  }
}
