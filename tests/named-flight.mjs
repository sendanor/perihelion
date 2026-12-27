// Nonshipping physical comparison. Drive the real game with stick events.
// Track ID and comparison time are explicit test inputs only. There is no
// new navigation command, station socket, clearance, or persistent field.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync as file} from 'node:fs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
import {automatic,flight,stage,tick} from './lander-state.mjs'

const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
function pinned(name,hash) {
  const b=file('build/'+name)
  assert.equal(sha(b),hash,name)
  return new Uint8Array(b)
}
const motion=process.argv.includes('--relative-motion')?await import('./relative-motion.mjs'):null
const core=new WebAssembly.Module(pinned('game.wasm',motion
  ?'86deeff0744c2bb71ff5d96badc8d78c851be9feeec646d5edf7856edd33816c'
  :'4cfe0081497429179dbf7758619874096b14a937dbc20ea4975e054de4ed55e5'))
const tracks=new WebAssembly.Instance(new WebAssembly.Module(pinned('ephemeris.wasm',
  '7432a06825d7b7dace037343c358a2426fe39d615ade3fc6a798764b516fdaf8'))).exports
const scripts=JSON.parse(file(new URL('./named-pilot.json',import.meta.url)))
const sites=[
  {name:'Coast',input:pinned('land-berth.sav','97d5fdce09a3e886f3005f363ed139e7d7fbe180e3d363fc36b9b28b4d47a8d8'),
    plan:[],launch:931,down:3368,phase:10899,history:0},
  {name:'Cape',input:pinned('air-port-3.sav','55e59ed568b6da233816a642d8c4a3676b9f1a1fdc4a8c4b990a802ff30009f1'),
    plan:[995,1182,1182],launch:932,down:4157,phase:90196,history:78508}
]
const destinations=[{name:'Nacre',id:1,period:48000},{name:'Vesper',id:2,period:60000}]
let loads=0
function cold(bytes) {
  const g=new WebAssembly.Instance(core).exports
  continueSave(g,bytes)
  assert.deepEqual(snapshot(g),bytes,'resume changed packed state')
  loads++
  return g
}
function act(g,...ids) {
  for(const id of ids) {
    g.frame(0)
    assert(actionIds(g).includes(id),'unavailable action '+id)
    g.touch_action(g.scene.value,id)
  }
}
function step(g,n) {
  for(let i=0;i<n;i++)g.update(0)
}
const word=(g,p)=>new DataView(g.memory.buffer).getUint32(p,true)
const pose=g=>[tick(g),...flight(g).slice(0,6),...flight(g).slice(12)]
const accounts=g=>[word(g,0),word(g,44),word(g,100),word(g,140),word(g,144),g.funds(),word(g,7103592)]
const air=g=>[g.life_seconds(),g.life_fault()]
const gap=(p,q)=>[0,3].map(i=>Math.hypot(p[i]-q[i],p[i+1]-q[i+1],p[i+2]-q[i+2]))
function reference(id,t) {
  const axis=k=>tracks.state(id,BigInt(t),k)
  return [axis(0),0,axis(1),axis(2),0,axis(3)]
}
function depart(site) {
  const g=cold(site.input)
  const before=accounts(g)
  act(g,99,101,930,...site.plan)
  if(site.name==='Cape')assert.deepEqual(snapshot(g),site.input)
  act(g,site.launch)
  step(g,site.down-1)
  assert.equal(stage(g),1)
  g.update(0)
  assert.equal(stage(g),3)
  assert.equal(word(g,7102420),1)
  act(g,936)
  const start=tick(g)
  step(g,2979)
  assert.equal(stage(g),2)
  const fork=snapshot(g)
  const old=flight(g)
  g.update(0)
  assert.equal(stage(g),4)
  assert.equal(tick(g),start+2980)
  assert.equal(tick(g),site.down+2980)
  const drift=gap(old,flight(g))
  assert(drift[0]>1.86&&drift[0]<1.87)
  assert.equal(flight(g)[13],old[13]*.999)
  assert.equal(flight(g)[12],old[12])
  const manual=cold(fork)
  const prior=pose(manual)
  act(manual,934)
  assert.deepEqual(pose(manual),prior)
  manual.update(0)
  assert.equal(stage(manual),4)
  assert.deepEqual(pose(manual),pose(g))
  const hold=snapshot(g)
  step(g,60)
  assert.deepEqual(snapshot(g),hold)
  assert.equal(word(g,7102484),site.history)
  assert.deepEqual(accounts(g),before)
  assert.equal(g.wx_time(),site.phase)
  if(site.name==='Cape')assert.deepEqual(air(g),[0,4])
  const checkpoint=pose(g)
  act(g,998)
  assert.deepEqual(pose(g),checkpoint)
  act(manual,998)
  const initial=snapshot(g)
  step(manual,1)
  step(g,1)
  assert.deepEqual(snapshot(g),snapshot(manual),'first free tick after two takeover paths')
  console.log(JSON.stringify({site:site.name,down:start,hold:sha(hold),F:checkpoint[0],C:before[0],
    history:site.history,drift,air:air(g),entry:sha(initial)}))
  return {hold,initial}
}
function events({match,stick}) {
  const map=new Map()
  let end=0
  for(const [t,...runs] of stick) {
    assert(t>end)
    end=t
    for(const [n,x,y] of runs) {
      assert([n,x,y].every(Number.isInteger)&&n>0&&Math.hypot(x,y)<=60)
      map.set(end,[x,y])
      end+=n
    }
    map.set(end,[0,0])
  }
  assert.equal(end,match)
  return map
}
function follow(site,initial,destination,resume) {
  let g=cold(initial)
  const first=tick(g),account=accounts(g),life=air(g)
  const {name,id,period}=destination
  assert.equal(tracks.period(id),period)
  const plan=scripts[site.name][name],{match,stick}=plan
  const command=events(plan)
  const trim=stick.at(-1)[0]
  const stops=new Set([...stick.map(b=>b[0]),match,match+period/2,match+period])
  const trace=createHash('sha256')
  const frozen=reference(id,account[0])
  let start,arrival,wrong,slip,closest=Infinity,speed=0,peakStep=0,peakRange=0
  let beforeTrim,braking,changedClock,missed,nearFast
  const saves=[]
  let p=flight(g)
  for(let t=0;t<=match+period;t++) {
    assert.equal(stage(g),1)
    assert.equal(tick(g),first+t)
    assert.equal(automatic(g),0)
    assert.equal(word(g,7102420),0)
    assert.equal(word(g,0),account[0])
    assert.equal(g.wx_time(),(site.phase+t)%144000)
    assert.equal(word(g,7102484),site.history)
    const r=Math.hypot(p[0],p[1],p[2])
    assert(r>11200&&r<22000&&p[12]>0)
    trace.update(new Uint8Array(g.memory.buffer,7102304,128))
    if(stops.has(t)) {
      const save=snapshot(g)
      saves.push(sha(save))
      if(t===trim)beforeTrim=save
      if(resume)g=cold(save)
      assert.deepEqual(flight(g),p)
      assert.deepEqual(accounts(g),account)
      assert.deepEqual(air(g),life)
      for(let k=0;k<4;k++)assert.equal(g.nav_component(id,k),frozen[[0,2,3,5][k]])
    }
    if(motion && (t===0||t===match-20||t===match||t===match+period/2||t===match+period)){
      const epoch=site.phase+t
      motion.localOrbit(g,epoch,id,p,reference(id,epoch),period)
    }
    if(t===0)start=p[12]
    if(t===trim)braking=gap(p,reference(id,site.phase+t))
    if(t===match-20) {
      nearFast=gap(p,reference(id,site.phase+t))
      assert(nearFast[0]<1.6&&nearFast[1]>.02,'passing close without matching velocity')
    }
    if(t>=match) {
      // Only the test ephemeris advances from this explicitly supplied
      // initial phase. The actual campaign navigation query stays frozen.
      const epoch=site.phase+t
      const err=gap(p,reference(id,epoch))
      if(t===match) {
        arrival=err
        wrong=gap(p,reference(3-id,epoch))
        slip=gap(p,reference(id,epoch+2))
        changedClock=gap(p,frozen)
        assert(wrong[0]>2000&&slip[0]>1.6&&changedClock[0]>100)
        // 144000 is three Nacre periods but only 2.4 Vesper periods.
        // Do not mistake a matching weather phase for a persistent epoch.
        const weatherGap=gap(p,reference(id,g.wx_time()))
        if(site.name==='Cape'&&name==='Vesper')assert(weatherGap[0]>29000&&weatherGap[1]>180)
        else assert.deepEqual(weatherGap,err)
        const guard=snapshot(g)
        g.frame(0)
        for(const cmd of [1181,1115,753]) {
          assert(!actionIds(g).includes(cmd))
          g.touch_action(g.scene.value,cmd)
          assert.deepEqual(snapshot(g),guard)
        }
      }
      closest=Math.min(closest,err[0])
      speed=Math.max(speed,err[1])
      peakRange=Math.max(peakRange,err[0])
      assert(err[0]<.2&&err[1]<.002,'outside experimental matching bounds')
    }
    if(t===match+period)break
    if(command.has(t))g.touch_stick(...command.get(t))
    const last=p
    g.update(0)
    p=flight(g)
    const [dx,dv]=gap(last,p)
    assert(dx>1&&dx<2.1&&dv<.16)
    peakStep=Math.max(peakStep,dx)
    assert(p[12]<=last[12]&&last[12]-p[12]<=8/60+1e-10)
    if(t>=match)assert.equal(p[12],last[12])
  }
  const abort=cold(beforeTrim)
  step(abort,match-trim)
  missed=gap(flight(abort),reference(id,site.phase+match))
  assert(missed[0]>1.6&&missed[1]>2)
  assert(flight(abort)[12]>p[12])
  assert.equal(tick(abort),first+match)
  assert.equal(stage(abort),1)
  assert.deepEqual(accounts(abort),account)
  assert.deepEqual(air(abort),life)
  return {site:site.name,name,match,period,start,remaining:p[12],peakStep,braking,
    nearFast,arrival,closest,peakRange,speed,wrong,slip,changedClock,missed,abort:sha(snapshot(abort)),
    trace:trace.digest('hex'),saves}
}
const failures=[]
for(const site of sites) {
  const {hold,initial}=depart(site)
  for(const destination of destinations) {
    const direct=follow(site,initial,destination,false)
    const restored=follow(site,initial,destination,true)
    assert.deepEqual(restored,direct,'restored trajectory')
    console.log(JSON.stringify(direct))
  }
  const exit=cold(hold)
  const before=pose(exit),life=air(exit)
  act(exit,1181)
  const result=cold(snapshot(exit))
  const unchanged=(a,b)=>a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]))
  if(![1,4].includes(stage(result))||!unchanged(pose(result),before)||!unchanged(air(result),life))
    failures.push(site.name)
  console.log(JSON.stringify({site:site.name,exitStage:stage(result),air:air(result),F:tick(result)}))
}
if(motion)motion.localBerths(core,sites[0].input)
console.log(JSON.stringify({loads,missingCapture:failures}))
if(process.argv.includes('--require-capture'))assert.deepEqual(failures,[],'End Sortie bypassed a physical capture')
