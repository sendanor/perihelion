// Reach both sides of the heat exchanger from a real first delivery.
// The ship reaches the inboard Y face before the front of the casing.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
for(const sign of [-1,1]){
  const g=fresh()
  const v=new DataView(g.memory.buffer)
  const real=p=>v.getFloat64(p,true)
  const tick=(n,m=0)=>{while(n-->0)g.update(m)}
  g.boot(0)
  g.frame(15)
  g.key(1)
  g.frame(15)
  assert.ok(actionIds(g).includes(50))
  g.touch_action(g.scene.value,50)
  g.key(1)
  g.key(1)
  g.key(7)
  for(let n=0;n<6000&&v.getUint32(44,true)!==2;n++)tick(1)
  g.key(1)
  tick(180)
  g.key(23)
  tick(120,4)
  tick(89,sign>0?1:2)
  tick(12)
  tick(450,4)
  const before=snapshot(g)
  if(process.argv.includes('--fixtures'))writeFileSync('build/impact-mill-'+(sign>0?'right':'left')+'.sav',before)
  // A soft rebound need not damage the hull. Observe actual contact
  // and lateral reversal, not just the damage bit or the final position.
  for(const wait of [119,120]){
    const brake=fresh()
    continueSave(brake,before)
    const b=new DataView(brake.memory.buffer)
    let maximum=0,reversed=false
    for(let i=0;i<800;i++){
      brake.update(i<wait?0:8)
      maximum=Math.max(maximum,sign*b.getFloat64(72,true))
      if(sign*b.getFloat64(88,true)<0)reversed=true
    }
    assert.equal(reversed,wait===120)
    if(wait===119)assert.ok(maximum>305.49&&maximum<305.50)
    else assert.equal(maximum,306)
    assert.equal(b.getUint32(7103592,true),0)
  }
  const cold=fresh()
  continueSave(cold,before)
  const remaining=(306-sign*real(72))/(sign*real(88))
  assert.equal(g.impact_port(),1,'Kestrel Mill')
  assert.equal(g.impact_ship(),0)
  assert.equal(g.impact_tenths(),Math.ceil(remaining*10))
  assert.deepEqual(snapshot(g),before)
  const n=Math.ceil(remaining*60)
  tick(n-1)
  assert.ok(sign*real(88)>0)
  assert.equal(g.impact_tenths(),1)
  tick(1)
  assert.ok(Math.abs(sign*real(72)-306)<1e-8)
  assert.ok(sign*real(88)<0)
  for(let i=0;i<n;i++)cold.update(0)
  assert.deepEqual(snapshot(cold),snapshot(g))
  const second=g.impact_tenths()
  const speed=real(80)
  let coast=0
  while(real(80)===speed&&coast<600){tick(1);coast++}
  // The rebound now crosses the wheel. This is a second, distinct hit.
  assert.equal(coast,71)
  assert.equal(second,Math.ceil(coast/6))
  assert.equal(real(64),5692)
  console.log('PASS exchanger',sign,n,real(64),real(72))
}

// Hold other coordinates off the rotating ring. Check rear, top, bottom,
// near-grazing and legacy overlap using the same actual free-flight state.
for(const sign of [-1,1]){
  const idle=readFileSync('build/mayday.sav')
  for(const [x,y,z,vx,vy,vz,axis,limit] of [
    [256,370,0,-60,0,0,0,246],
    [225,418,-113,0,0,60,2,-103],
    [225,418,113,0,0,-60,2,103],
    [220,457,0,0,-60,0,1,447],
    [256,447,0,-5,0,0,null],
    [256,446.999,0,-60,0,0,0,246],
    [230,420,0,60,0,0,null],
  ]){
    const g=fresh()
    continueSave(g,idle)
    const v=new DataView(g.memory.buffer)
    const offsets=[64,72,148,80,88,156]
    const path=[5600+x,sign*y,z,vx,sign*vy,vz]
    path.forEach((value,i)=>v.setFloat64(offsets[i],value,true))
    const key=JSON.stringify(path)
    assert.equal(g.impact_port(),axis===null?0:1,key)
    if(axis!==null)assert.equal(g.impact_tenths(),2,key)
    for(let i=0;i<10;i++)g.update(0)
    if(axis===null){
      assert.equal(v.getFloat64(80,true),vx,key)
      continue
    }
    const contact=axis===0?5600+limit:axis===1?sign*limit:limit
    assert.equal(v.getFloat64(offsets[axis],true),contact,key)
    assert.ok(v.getFloat64(offsets[axis+3],true)*path[axis+3]<0,key)
  }
}

// A legacy pilot starts inside the tall housing. Motion through its own
// skin is free, but the next housing is separated by 47 metres of space.
// The v44 control can also generate the real tilted approach to this gap.
for(const sign of [-1,1]){
  const seed=fresh()
  continueSave(seed,readFileSync('build/mayday.sav'))
  const raw=new DataView(seed.memory.buffer)
  const path=[5720,sign*380,120,0,sign*19.9,0]
  ;[64,72,148,80,88,156].forEach((p,i)=>raw.setFloat64(p,path[i],true))
  const bytes=snapshot(seed)
  const ship=fresh()
  continueSave(ship,bytes)
  assert.equal(ship.impact_port(),1,'separate wall after free exit')
  assert.equal(ship.impact_tenths(),32)
  assert.deepEqual(snapshot(ship),bytes)
  for(let n=0;n<190;n++)ship.update(0)
  assert.equal(new DataView(ship.memory.buffer).getFloat64(72,true),sign*443)
}
