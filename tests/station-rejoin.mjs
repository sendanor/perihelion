// Run after shipyard.mjs --fixtures and landing.mjs --fixtures.
// All trajectories come from public controls, including the two adjacent
// cold captures of the old autopilot in the tapered Kestrel tunnel.
import assert from 'node:assert/strict'
import {readFileSync as file} from 'node:fs'
import {createHash} from 'node:crypto'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'

const code=new WebAssembly.Module(file(process.env.GAME_WASM||'build/game.wasm'))
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
const navy=file('build/ship-pre-navy.sav')
const kestrel=file('build/land-berth.sav')
let g,view
const word=p=>view.getUint32(p,true)
const real=p=>view.getFloat64(p,true)
const pos=()=>[real(64),real(72),real(148)]
const vel=()=>[real(80),real(88),real(156)]
const tick=(n,mask=0)=>{for(let i=0;i<n;i++)g.update(mask)}
function cold(bytes=snapshot(g)){
  g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  view=new DataView(g.memory.buffer)
  assert.deepEqual(snapshot(g),new Uint8Array(bytes))
  assert.equal(g.scene.value,1)
}
function depart(){
  cold(navy)
  for(let n=0;n<12000&&!g.dispatch_level();n++)g.update(0)
  assert.equal(g.dispatch_level(),2)
  assert.equal(word(0),10451)
  return snapshot(g)
}
function maneuver(lead,turn,burn,delay){
  tick(lead)
  tick(turn,16)
  tick(5)
  tick(burn,4)
  tick(delay)
  const here=pos(),v=vel(),fuel=word(100)
  assert.equal(word(48),0)
  g.key(7)
  assert.equal(word(48),2)
  assert.deepEqual(pos(),here)
  assert.deepEqual(vel(),v)
  assert.equal(word(100),fuel)
}
function approach({reload=0,physics=false}={}){
  const limit=word(0)+4500
  const [thrust,mass]=word(44)===3?[6000,1000]:[7600,1460]
  assert.deepEqual([g.refit_thrust(),g.refit_mass(),word(52)],[thrust,mass,0])
  let resumed=false
  g.sound()
  while(word(0)<limit&&word(48)===2&&g.scene.value===1){
    if(reload===word(0)){
      assert.equal(resumed,false)
      cold()
      resumed=true
    }
    const t=word(0),x=physics&&pos(),v=physics&&vel(),spent=word(144)
    g.request()
    g.update(0)
    assert.equal(word(0),t+1)
    if(g.sound()===6){
      assert.ok(word(44)&1,'contact cannot dock')
      assert.equal(word(48),0,'contact releases guidance')
      assert.equal(g.request(),1,'contact checkpoint')
      assert.equal(g.warp.value,1)
      return 'impact'
    }
    if(physics){
      assert.equal(word(100)+word(140)+word(144),100000)
      const pulses=word(144)-spent
      assert.ok(pulses===0||pulses===1)
      if(word(44)&1){
        // Each unladen hull gets at most one vector impulse per tick.
        const u=vel(),p=pos()
        assert.ok(Math.hypot(...u.map((a,i)=>a-v[i]))<=pulses*thrust/mass/60+1e-10)
        for(let i=0;i<3;i++)assert.ok(Math.abs((p[i]-x[i])-(v[i]+u[i])/120)<1e-9)
      }
    }
  }
  assert.equal(resumed,Boolean(reload),'requested reload tick reached')
  assert.equal(g.scene.value,1)
  assert.equal(word(48),0)
  return word(44)===2?'Kestrel':word(44)===0?'Haven':'interrupted'
}

const launch=depart()
const cases=process.argv.includes('--sweep')
  ? [45,48,50,51,52,53,55,57,60,62].flatMap(turn=>[8,20,32].flatMap(lead=>
    [390,425,480,490,492,500,510].map(burn=>[lead,turn,burn,8])))
  : [[20,52,490,8],[20,50,490,8],[32,50,490,8],[20,53,490,8],[20,55,490,8],[8,60,390,5]]
const failures=[]
for(const controls of cases){
  cold(launch)
  maneuver(...controls)
  const state=approach({physics:!process.argv.includes('--sweep')})
  if(state!=='Kestrel'){failures.push([controls.join('/'),word(0),state]);continue}
  assert.equal(word(7103616),2,'warrant persists')
  assert.equal(word(7103936),0,'pursuit is over')
}
console.log('Kestrel arrivals',cases.length-failures.length,'of',cases.length,'first failures',failures.slice(0,3))
assert.equal(failures.length,0,'missed Kestrel return')
cold(launch)
maneuver(20,52,490,8)
const start=snapshot(g)
assert.equal(approach(),'Kestrel')
const arrival=snapshot(g)
for(const reload of [11027,12251,12814]){
  cold(start)
  assert.equal(approach({reload,physics:true}),'Kestrel')
  assert.deepEqual(snapshot(g),arrival)
}
cold(arrival)
console.log('PASS warm and three cold returns agree',hash(arrival))

for(const burn of [101,102]){
  cold(kestrel)
  g.key(1)
  for(const id of [53,84]){
    g.frame(0)
    assert.ok(actionIds(g).includes(id))
    g.touch_action(g.scene.value,id)
  }
  g.key(7)
  tick(7952-word(0))
  maneuver(0,52,burn,8)
  const result=approach({physics:true})
  assert.equal(result,burn===101?'Haven':'impact')
  assert.equal(word(44),burn===101?0:3)
  if(burn===102){
    assert.equal(word(0),8760)
    assert.ok(Math.abs(real(64)+144)<1e-8,'rear face in the Haven frame')
    assert.ok(real(80)>0,'bounced out of the wall')
  }
  assert.equal(word(48),0)
}
console.log('PASS mirrored Haven approach and one-tick longer collision')

for(const t of [13026,13027]){
  const original=file('tests/fixtures/kestrel-rejoin-'+t+'.sav')
  cold(original)
  assert.equal(word(0),t)
  assert.equal(word(48),2)
  const outcome=approach({physics:true})
  assert.equal(outcome,t===13026?'Kestrel':'impact')
  if(t===13027){
    assert.equal(word(48),0)
    assert.equal(word(44),1)
    assert.equal(word(0),13041)
    const radius=32-(real(64)-5600+4)*6/148
    assert.ok(Math.abs(Math.hypot(real(72),real(148))-radius)<1e-8,'Kestrel bore wall')
  }
  cold(original)
  const speed=g.speed()
  g.update(2)
  assert.equal(word(48),0,'manual override')
  assert.equal(g.speed(),speed,'steering alone cannot brake')
  g.hd.value=1
  g.frame(0)
  assert.ok(textRuns(g).some(line=>line.trim()==='BRAKE / TURN+THRUST'))
}
console.log('PASS original last recoverable tick, contact on late recovery, manual takeover and advice')
