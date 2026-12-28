// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Actual WATT game, synthetic tracked controllers and compositor. The
// window and session schedulers deliberately retain cancelled callbacks.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {xrRelative,xrEye,xrViews,xrControls,headsetClock} from '../web/touch.js'
import {actionIds,snapshot,continueSave} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const hash=b=>createHash('sha256').update(b).digest('hex')
const bytes=(g,p,n)=>new Uint8Array(g.memory.buffer,p,n)
const word=(g,p)=>new DataView(g.memory.buffer).getUint32(p,true)
const matrix=(x=0,y=0,z=0)=>[1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1]
const identity=matrix()
const tracked=handedness=>({handedness,targetRaySpace:{matrix:identity},targetRayMode:'tracked-pointer',
  gamepad:{mapping:'xr-standard',axes:[0,0,0,0],buttons:[{pressed:false}]}})
const views=['left','right'].map((eye,i)=>({
  eye,transform:{matrix:matrix(i?.032:-.032)},
  projectionMatrix:[1,0,0,0,0,1,0,0,i?.1:-.1,0,-1,-1,0,0,0,0]
}))
const layer={getViewport:v=>({x:v.eye==='left'?0:512,y:0,width:512,height:512})}
const pose={transform:{matrix:identity},views}
const frame=session=>({session,getViewerPose:()=>pose,getPose:ray=>({transform:ray})})
const turn=[0,0,-1,0,0,1,0,0,1,0,0,0,1,2,3,1]
assert.deepEqual(xrRelative(turn,turn),xrRelative(identity,identity))
assert.throws(()=>xrRelative(identity,matrix(2.001)),/seated/)
assert.throws(()=>xrRelative(identity,matrix(NaN)),/pose/)
assert.throws(()=>xrRelative(identity,identity.with(0,-1)),/transform/)
assert.throws(()=>xrViews({...pose,views:[views[0],views[0]]},layer,identity),/pair/)
assert.throws(()=>xrViews({...pose,views:[views[0],{...views[1],transform:views[0].transform}]},layer,identity),/separation/)
assert.equal(xrViews(pose,layer,identity).length,2)
const left=tracked('left'),right=tracked('right')
const hand={...tracked('left'),hand:{}}
const handProfile={...tracked('right'),profiles:['generic-hand-select']}
const session={inputSources:[left,right,hand,handProfile]}
const f=frame(session)
const aim=(source,x,y)=>{source.targetRaySpace.matrix=matrix((x-320)/250,(220-y)/250)}
function center(g,id){
  const n=actionIds(g).indexOf(id)
  assert(n>=0,'visible command '+id)
  const [x,y,w,h]=new Uint32Array(g.memory.buffer,10000+n*20,4)
  assert.equal(g.action_at(x+w/2,y+h/2),id)
  return [x+w/2,y+h/2]
}
function room(g) {
  let stamp=0
  const inputs=xrControls(g,()=>{})
  const sample=()=>inputs.sample(f,{},identity)
  const trigger=(type,inputSource)=>inputs.trigger({inputSource,type,frame:f,timeStamp:stamp+=(type==='selectstart'?400:5)})
  function press(source,point){
    sample()
    aim(source,...point)
    trigger('selectstart',source)
    trigger('selectend',source)
    trigger('select',source)
    return sample()
  }
  return {sample,press,trigger,inputs}
}
function checkEyes(g,reference) {
  const pointer=g.xr_pilot()
  assert.equal(pointer,20000)
  const pilot=new Float64Array(g.memory.buffer,pointer,12).slice()
  if(word(g,44)===2)assert.equal(pilot[9],g.lane_span())
  const state=()=>[hash(snapshot(g)),hash(bytes(g,10000,768)),hash(bytes(g,20000,96)),
    hash(bytes(g,7126800,96)),word(g,0),g.actionFocus.value,g.site_epoch.value]
  const before=state()
  for(const [index,value] of [[0,NaN],[1,1],[4,Infinity],[8,-1],[9,pilot[9]+2.001]]){
    const args=pilot.slice()
    args[index]=value
    const memory=hash(bytes(g,0,g.memory.buffer.byteLength))
    assert.equal(g.xr_eye(...args),0)
    assert.equal(hash(bytes(g,0,g.memory.buffer.byteLength)),memory)
  }
  const images=[-.032,.032,.032,-.032].map(offset=>{
    const ptr=g.xr_eye(...xrEye(pilot,xrRelative(identity,matrix(offset))))
    assert.equal(ptr,167936)
    assert.deepEqual(state(),before)
    return hash(bytes(g,ptr,640*236*4))
  })
  assert.notEqual(images[0],images[1])
  assert.equal(images[0],images[3])
  assert.equal(images[1],images[2])
  // A recentered and rotated viewer changes the camera only.
  const leaned=turn.slice()
  leaned.splice(12,3,.12,.02,0)
  assert.equal(g.xr_eye(...xrEye(pilot,xrRelative(identity,leaned))),167936)
  assert.deepEqual(state(),before)
  // The host drains the cue once and draws 4096 mono samples per
  // block. Compare both following blocks with the ordinary pilot.
  assert.equal(g.sound(),reference.sound(),'reordered eyes changed the pending cue')
  const audio=x=>hash(bytes(x,x.music(x.scene.value,x.progress(),word(x,136)),4096*4))
  const blocks=[audio(g),audio(g)]
  assert.deepEqual(blocks,[audio(reference),audio(reference)])
  assert.notEqual(blocks[0],blocks[1],'the mixer must advance')
  assert.deepEqual(state(),before)
  for(const x of [g,reference])x.frame(0)
  assert.equal(hash(bytes(g,65536,921600)),hash(bytes(reference,65536,921600)))
  assert.equal(g.runsDrawn.value,reference.runsDrawn.value)
  const labels=x=>hash(bytes(x,81*65536,x.runsDrawn.value*128))
  assert.equal(labels(g),labels(reference),'next ordinary instruments')
  assert.deepEqual(snapshot(g),snapshot(reference))
}

for(const dated of [false,true]){
  const g=fresh(),reference=fresh()
  const {sample,press,trigger,inputs}=room(g)
  const both=[g,reference]
  const agree=()=>{
    assert.deepEqual(snapshot(g),snapshot(reference))
    assert.equal(g.scene.value,reference.scene.value)
    assert.equal(word(g,0),word(reference,0))
  }
  function select(id,source=right){
    both.forEach(x=>x.frame(0))
    press(source,center(g,id))
    reference.site_touch(reference.scene.value,id,reference.site_epoch.value)
    agree()
  }
  function ticks(n){
    for(let i=0;i<n;i++){g.update(inputs.mask());reference.update(0)}
    agree()
  }
  for(const x of both){
    x.hd.value=Number(dated)
    x.boot(0)
    if(dated)x.timeline_seed(0xfedcba9876543210n)
    x.frame(0)
  }
  assert.equal(g.xr_pilot(),0)
  const start=center(g,2)
  assert.equal(sample().dots.length,2)
  for(const s of [hand,handProfile])press(s,start)
  aim(right,...start)
  trigger('selectstart',right)
  trigger('selectend',right)
  sample()
  trigger('select',right)
  sample()
  assert.equal(g.scene.value,0,'cancelled selection')
  select(2)
  select(50,left)
  both.forEach(x=>x.frame(0))
  assert.equal(press(left,[220,420]).stereo,true)
  press(right,center(g,15))
  agree()
  assert.equal(press(right,[220,420]).stereo,false)
  checkEyes(g,reference)
  select(15)
  both.forEach(x=>x.frame(0))
  for(const order of [[left,right],[right,left]]){
    const c=room(g)
    c.sample()
    aim(left,...center(g,15))
    aim(right,560,420)
    for(const source of order){
      c.trigger('selectstart',source)
      c.trigger('select',source)
      c.trigger('selectend',source)
    }
    assert.equal(c.sample(),undefined,'Exit VR beats simultaneous Undock')
    agree()
  }
  select(15,left)
  both.forEach(x=>x.frame(0))
  assert.equal(g.xr_pilot(),0,'unberthed')
  const launch=snapshot(g)
  select(16)
  ticks(2150)
  select(21,left)
  select(22)
  select(1,left)
  for(let i=0;i<8500 && word(g,44)!==2;i++){g.update(inputs.mask());reference.update(0)}
  assert.equal(word(g,44),2)
  agree()
  both.forEach(x=>x.frame(0))
  checkEyes(g,reference)
  select(15)
  ticks(180)
  assert.deepEqual([40,52,56,60].map(p=>word(g,p)),[4,0,0,5])
  const reload=fresh()
  continueSave(reload,snapshot(g))
  assert.deepEqual(snapshot(reload),snapshot(g))
  console.log('PASS tracked controller delivery, scan, two berths, stereo, cue, audio blocks and cold save',dated,word(g,0))

  const moving=fresh()
  continueSave(moving,launch)
  moving.frame(0)
  const ctrl=room(moving)
  right.gamepad.buttons[0].pressed=true
  ctrl.press(right,center(moving,32))
  assert.equal(ctrl.inputs.mask(),0,'held before neutral')
  right.gamepad.buttons[0].pressed=false
  ctrl.sample()
  left.gamepad.axes=[0,0,.7,-.5]
  ctrl.trigger('selectstart',right)
  for(let i=0;i<20;i++){ctrl.sample();assert.equal(ctrl.inputs.mask(),4);moving.update(4)}
  assert(moving.speed()>0 && word(moving,96)!==0)
  left.gamepad.axes=[0,0,0,0]
  ctrl.trigger('selectend',right)
  assert.equal(ctrl.inputs.mask(),0)
  ctrl.sample()
  aim(right,...center(moving,16))
  ctrl.trigger('selectstart',right)
  moving.key(2)
  moving.frame(0)
  const stopped=snapshot(moving)
  ctrl.trigger('select',right)
  ctrl.sample()
  assert.equal(moving.scene.value,2)
  assert.deepEqual(snapshot(moving),stopped)
}

class Session extends EventTarget {
  visibilityState='visible'
  inputSources=[left,right]
  space=new EventTarget()
  endings=0
  requestAnimationFrame(fn){this.next=fn}
  async requestReferenceSpace(kind){assert.equal(kind,'local');return this.space}
  async end(){this.endings++;this.dispatchEvent(new Event('end'))}
  fire(ms,extra={}){this.next(ms,Object.assign(frame(this),extra))}
}
function clockTest(){
  const g=fresh()
  g.boot(0)
  for(const id of [2,50,15,15]){g.frame(0);g.touch_action(g.scene.value,id)}
  g.frame(0)
  g.request()
  const session=new Session()
  const c={session,g,calls:[],suspended:0,drawn:0,reasons:[],windows:[],commits:0}
  const pump=(now,mask)=>{
    let n=0
    if(c.last!=null)for(n=0;n<Math.floor((now-c.last)/(1000/60));n++)g.update(mask())
    c.calls.push(n)
    c.last=now
  }
  c.grant=()=>session
  c.driver=headsetClock({
    game:g,xr:{requestSession:async kind=>{assert.equal(kind,'immersive-vr');return c.grant()}},
    visible:()=>true,clock:()=>c.budgetClock?.()??0,
    request:cb=>c.windows.push(cb),cancel:id=>{c.cancelled=id},
    room:()=>({layer,surface:{draw(layer,pair){
      assert.equal(pair.length,2)
      c.drawn++
    },dispose(){c.disposed=true}}}),
    ordinary:ms=>pump(ms,()=>0),advance:pump,
    outputs(){if(g.request()===1)c.commits++},paint:ms=>g.frame(ms),
    reset(){c.last=undefined;g.touch_stick(0,0)},
    change:(mode,reason)=>c.reasons.push([mode,reason]),
    suspend(){
      c.suspended++
      g.suspend()
      if(g.request()===1)c.commits++
    }
  })
  c.driver.queue()
  c.driver.queue()
  assert.equal(c.windows.length,1)
  return c
}

{
  const c=clockTest()
  const before=snapshot(c.g)
  c.grant=()=>{throw Error('Permission denied')}
  assert.equal(await c.driver.enter(),false)
  assert.equal(c.suspended,0)
  assert.equal(c.windows.length,2)
  c.windows[0](400)
  c.windows[1](500)
  assert.deepEqual(c.calls,[0])
  assert.deepEqual(snapshot(c.g),before)
  let grant
  c.grant=()=>new Promise(resolve=>{grant=resolve})
  const first=c.driver.enter()
  assert.equal(await c.driver.enter(),false)
  c.driver.leave()
  c.grant=()=>c.session
  assert(await c.driver.enter())
  const late=new Session()
  grant(late)
  assert.equal(await first,false)
  assert.equal(late.endings,1)
  assert(c.driver.busy)
  c.session.fire(5000)
  c.session.fire(5017)
  assert.deepEqual(c.calls,[0,0,1])
  assert.equal(c.drawn,2)
  assert.equal(c.suspended,0)
  c.driver.leave()
  assert.equal(c.session.endings,1)
}

// Changing controllers does not bypass the ordinary changed-target
// guard. A fresh press after the quiet interval still selects the seat.
{
  const g=fresh()
  g.boot(0)
  for(const id of [2,50]){g.frame(0);g.touch_action(g.scene.value,id)}
  g.frame(0)
  const c=room(g)
  function pick(inputSource,x,at){
    c.sample()
    aim(inputSource,x,420)
    for(const type of ['selectstart','selectend','select'])
      c.inputs.trigger({type,inputSource,frame:f,timeStamp:at++})
    return c.sample().stereo
  }
  assert.equal(pick(left,158,0),false)
  assert.equal(pick(right,162,100),false)
  assert.equal(pick(right,162,452),true)
}

// Pause and Exit share a border. Even with the previous pick just four
// pixels away, a completed Exit must beat Resume before the next tick.
for(const order of ['exit-first','resume-first','exit-only']){
  const c=clockTest(),s=c.session,g=c.g
  const exit=order==='resume-first'?left:right,other=exit===left?right:left
  const send=(source,type,at)=>{
    source.gamepad.buttons[0].pressed=type==='selectstart'
    const event=Object.assign(new Event(type),{inputSource:source,frame:frame(s)})
    Object.defineProperty(event,'timeStamp',{value:at})
    s.dispatchEvent(event)
  }
  assert(await c.driver.enter())
  s.fire(0)
  aim(other,478,420)
  send(other,'selectstart',1)
  send(other,'selectend',14)
  send(other,'select',15)
  s.fire(17)
  assert.deepEqual([g.scene.value,c.commits],[2,1])
  const paused=snapshot(g)
  aim(exit,482,420)
  // A held trigger cannot rearm on the new menu. A release alone
  // after rearming must not end the session either.
  exit.gamepad.buttons[0].pressed=true
  s.fire(34)
  send(exit,'selectstart',35)
  send(exit,'select',36)
  send(exit,'selectend',37)
  s.fire(51)
  send(exit,'selectstart',52)
  send(exit,'selectend',63)
  s.fire(68)
  assert(c.driver.busy)
  aim(other,...center(g,1))
  const picks=order==='exit-only'?[exit]:order==='exit-first'?[exit,other]:[other,exit]
  for(const source of picks)send(source,'selectstart',70)
  for(const ms of [85,102,119,136])s.fire(ms)
  assert(c.driver.busy)
  const calls=c.calls.length
  for(const source of picks){
    send(source,order==='resume-first'?'select':'selectend',140)
    send(source,order==='resume-first'?'selectend':'select',141)
  }
  s.fire(153)
  assert.deepEqual(c.reasons.at(-1),['ordinary','Exit VR'],order)
  assert.deepEqual([g.scene.value,s.endings,c.suspended,c.commits,c.windows.length],[2,1,1,1,2])
  s.fire(170)
  c.windows[0](4000)
  assert.equal(c.calls.length,calls,'no tick on exit or a retired callback')
  assert.deepEqual(snapshot(g),paused)
  c.windows[1](5000)
  assert.equal(c.calls.at(-1),0)
  g.key(1)
  c.windows[2](5017)
  assert.deepEqual([g.scene.value,c.calls.at(-1),word(g,0)],[1,1,1])
}
console.log('PASS Exit VR after nearby Pause, both orders, neutral rearm, one checkpoint and ordinary clock')

// Keep CPU cost distinct from the interval between callbacks.
for(const cost of [100,100.001]){
  const c=clockTest()
  assert(await c.driver.enter())
  let t=0
  c.budgetClock=()=>t+=cost
  c.session.fire(0)
  assert.equal(c.driver.busy,cost===100)
  if(cost>100)assert.equal(c.reasons.at(-1)[1],'Headset frame too slow')
  c.driver.leave()
}

for(const [reason,loss] of Object.entries({
  pose:s=>s.fire(34,{getViewerPose:()=>null}),
  pair:s=>s.fire(34,{getViewerPose:()=>({...pose,views:[views[0]]})}),
  stale:s=>s.fire(117.1),
  missing:s=>s.fire(34,{getPose:()=>null}),
  unplug:s=>{s.inputSources=[left];s.fire(34)},
  hidden:s=>{s.visibilityState='hidden';s.dispatchEvent(new Event('visibilitychange'))},
  reset:s=>s.space.dispatchEvent(new Event('reset')),
  end:s=>s.end(),
  exit:(s,c)=>c.driver.leave(),
})){
  const c=clockTest(),s=c.session
  assert(await c.driver.enter())
  s.fire(0)
  aim(right,...center(c.g,32))
  s.dispatchEvent(Object.assign(new Event('selectstart'),{inputSource:right,frame:frame(s)}))
  s.fire(17)
  assert(c.g.speed()>0)
  const expected=snapshot(c.g)
  loss(s,c)
  assert.equal(c.driver.busy,false,reason)
  assert.equal(c.disposed,true)
  assert.equal(c.g.scene.value,2)
  assert.deepEqual(snapshot(c.g),expected)
  const total=c.windows.length
  s.fire(3000)
  c.windows[0](5000)
  assert.equal(c.windows.length,total)
  assert.equal(c.driver.leave(),false)
  assert.equal(c.suspended,1)
  assert.equal(c.commits,1)
  assert.equal(s.endings,1)
  c.windows[1](8000)
  c.windows[2](8017)
  assert.deepEqual(c.calls,[0,1,0,1],reason)
  assert.equal(c.drawn,2)
  assert.equal(c.g.scene.value,2)
  assert.deepEqual(snapshot(c.g),expected)
}
console.log('PASS denied, pending cancellation, stale grant, one simulation pump and nine exits during thrust')

// The four auxiliary controls follow the current helm, including cases
// where the picker, the drive and an exhausted reserve share scene 49.
{
  const load=seed=>{
    const g=fresh()
    continueSave(g,seed)
    g.frame(0)
    return g
  }
  const transfer=readFileSync('tests/fixtures/return-max.sav')
  const dry=load(transfer)
  for(let n=0;n<1600;n++)dry.update(128)
  const local=load(readFileSync('tests/fixtures/timeline-contact.sav'))
  local.touch_action(49,936)
  for(let n=0;n<60;n++)local.update(0)
  for(const [seed,masks] of [[transfer,[4,8,64,128]],[snapshot(dry),[4,8,0,0]],
      [snapshot(local),[0,0,64,128]]]){
    for(const [i,expected] of masks.entries()){
      const g=load(seed),ref=load(seed),c=room(g)
      c.sample()
      aim(right,80+i*160,380)
      c.trigger('selectstart',right)
      for(let j=0;j<3;j++){
        c.sample()
        const mask=c.inputs.mask()
        assert.equal(mask,expected,JSON.stringify({seed:seed.length,i,j,scene:g.scene.value,domain:g.helm_domain(),actions:actionIds(g)}))
        g.update(mask);ref.update(expected)
        assert.deepEqual(snapshot(g),snapshot(ref))
        g.frame(0)
      }
      if(seed===transfer){
        c.press(left,center(g,1213))
        g.frame(0)
        assert.equal(g.helm_domain(),3)
        assert.equal(c.inputs.mask(),0)
        c.press(left,center(g,1218))
        g.frame(0)
        assert.equal(g.helm_domain(),2)
        assert.equal(c.inputs.mask(),0)
      }
    }
  }
  console.log('PASS tracked controls, 12 transfer, coast and lift masks plus target picker')
}
