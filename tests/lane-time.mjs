// Real delivery, including the first signal, braking and capture. Compare
// complete saves to a twin that always advances one tick per update.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'

export function laneTime(fresh){
  const start=()=>{
    const g=fresh()
    g.boot(0)
    for(const k of [1,1,1,1,7]){g.frame(0);g.key(k)}
    return g
  }
  const clock=g=>new DataView(g.memory.buffer).getUint32(0,true)
  const key=g=>g.key(10)
  const touch=g=>{
    g.frame(0)
    assert.ok(actionIds(g).includes(19))
    g.touch_action(1,19)
  }
  const boost=g=>{
    key(g)
    assert.equal(g.warp.value,2)
    touch(g)
    assert.equal(g.warp.value,4)
  }
  const ref=start(),fast=start()
  function segment(to){
    boost(fast)
    fast.hd.value=1
    fast.frame(0)
    assert.ok(textRuns(fast).includes('X4 T'))
    while(clock(fast)<to){
      const before=clock(fast)
      fast.update(0)
      const n=Math.min(4,to-before)
      assert.equal(clock(fast)-before,n)
      for(let j=0;j<n;j++)ref.update(0)
    }
    assert.equal(fast.warp.value,1)
    assert.deepEqual(snapshot(fast),snapshot(ref))
  }
  segment(1771)
  segment(2621)
  while(clock(fast)<4371){
    fast.update(0)
    ref.update(0)
  }
  assert.equal(new DataView(fast.memory.buffer).getUint32(44,true),2)
  assert.deepEqual(snapshot(fast),snapshot(ref))
  // Continue the delivered career from the same berth as tests/landing.mjs.
  ref.key(1)
  for(let i=0;i<180;i++)ref.update(0)
  assert.equal(clock(ref),4551)
  const berth=snapshot(ref)
  function draw(g,id){
    g.frame(0)
    assert.ok(actionIds(g).includes(id),'missing action '+id+' at '+clock(g))
    return g.site_epoch.value
  }
  function press(g,id){
    const epoch=draw(g,id)
    g.site_touch(g.scene.value,id,epoch)
  }
  function depart(){
    const g=fresh()
    continueSave(g,berth)
    g.touchUI.value=1
    press(g,1120)
    press(g,1121)
    g.key(7)
    press(g,1124)
    press(g,1126)
    assert.equal(g.berth_status(),1)
    return g
  }
  // Hold TIME through the permit reply and the start of braking. The
  // same action remains visible after each stop but the old press expired.
  const normal=depart()
  for(const at of [4641,7202]){
    const expected=[]
    for(let i=clock(normal);i<at+3;i++){
      normal.update(0)
      if(clock(normal)>=at)expected[clock(normal)-at]=snapshot(normal)
    }
    for(const rate of [4,2,1]){
      const g=depart(),label=rate+'x at '+at
      for(let i=clock(g);i<at-2;i++)g.update(0)
      if(rate>1)press(g,19)
      if(rate===4)press(g,19)
      assert.equal(g.warp.value,rate,label)
      const down=draw(g,19)
      if(rate===1)g.update(0)
      g.update(0)
      assert.equal(clock(g),at,label)
      assert.equal(g.warp.value,1,label+' automatic slowdown')
      assert.equal(g.berth_status(),2,label)
      assert.deepEqual(snapshot(g),expected[0],label)
      const after=draw(g,19)
      g.site_touch(1,19,down)
      assert.equal(g.warp.value,1,label+' stale release')
      assert.notEqual(after,down,label+' retired press')
      g.update(0)
      assert.equal(clock(g),at+1,label)
      assert.deepEqual(snapshot(g),expected[1],label)
      press(g,19)
      assert.equal(g.warp.value,2,label+' fresh press')
      g.update(0)
      assert.equal(clock(g),at+3,label)
      assert.deepEqual(snapshot(g),expected[3],label)
    }
  }
  console.log('PASS 1x, 2x and 4x retire held TIME at permit 4641 and braking 7202, fresh 2x matches 1x')
  for(const control of ['steer','stick','coast','pause','cold','button']){
    const g=start()
    boost(g)
    if(control==='pause'){g.suspend();g.key(2)}
    if(control==='coast')g.key(9)
    if(control==='stick')g.touch_stick(55,0)
    if(control==='button')touch(g)
    const active=control==='cold'?fresh():g
    if(active!==g)continueSave(active,snapshot(g))
    const t=clock(active)
    active.update(control==='steer'?16:0)
    assert.equal(clock(active),t+1,control)
    assert.equal(active.warp.value,1,control)
  }
  console.log('PASS 4x delivery matches 1x at signal 1771, braking 2621, capture 4371 and six returns to 1x')
}

if(import.meta.main){
  const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
  laneTime(()=>new WebAssembly.Instance(code).exports)
}
