// Check the input window between restoring a passage and its first update.
// Derive each checkpoint from a live route. No timer or port edits.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {actionIds,continueSave,importSave,snapshot} from './game-io.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const tick=(g,n)=>{while(n-->0)g.update(0)}
const word=(g,p)=>new DataView(g.memory.buffer).getUint32(p,true)
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const key=(g,k)=>{g.frame(0);g.key(k)}
const prior=process.argv.includes('--expect-unsafe')
const output=process.argv.includes('--fixtures')
function actions(g,...ids){
  for(const id of ids){
    g.frame(0)
    assert.ok(actionIds(g).includes(id),'Missing action '+id)
    g.touch_action(g.scene.value,id)
  }
}
function arrive(g,port){
  for(let i=0;i<8000 && word(g,44)!==port;i++)g.update(0)
  assert.equal(word(g,44),port)
}
function berth(){
  const g=fresh()
  g.boot(0)
  for(const k of [1,1,1,1,7])key(g,k)
  arrive(g,2)
  g.key(1)
  tick(g,180)
  return snapshot(g)
}
const dock=berth()
assert.equal(sha(dock),'97d5fdce09a3e886f3005f363ed139e7d7fbe180e3d363fc36b9b28b4d47a8d8')
function start(scene){
  const g=fresh()
  continueSave(g,dock)
  if(scene===27)actions(g,99,108,282,285,288)
  else{
    actions(g,15,54,84)
    key(g,7)
    arrive(g,0)
    actions(g,15,55)
    for(let i=0;i<17;i++)g.key(6)
    key(g,1)
    actions(g,56,57,59,61)
    key(g,7)
    arrive(g,2)
    actions(g,15,65,67)
  }
  assert.equal(g.scene.value,scene)
  return g
}
function restore(bytes,mode){
  const g=fresh()
  if(mode==='continue')continueSave(g,bytes)
  else{
    continueSave(g,dock)
    g.frame(0)
    assert(actionIds(g).includes(1120))
    assert.equal(importSave(g,bytes),1)
    g.imported(1)
  }
  g.request()
  return g
}

const docked=restore(dock,'continue')
docked.key(23)
assert.equal(word(docked,44),3)
assert.equal(docked.request(),1)
assert.equal(importSave(fresh(),snapshot(docked)),1)
const journal=restore(dock,'continue')
journal.key(1)
assert.equal(journal.scene.value,10)

for(const [scene,offset,limit,mid,digest] of [
  [27,4108,240,121,'d7d28077ba83755c179794bea59cf4cc6c7e45f6ae83467a0a60b5dcab8341d6'],
  [11,2644,420,209,'6a583867307dc6a8095a91e4af6906c134d662079f7f3f98e0382e66a06ab8c5']
]){
  const live=start(scene)
  const checks=new Map()
  for(let t=1;t<=limit;t++){
    assert.equal(word(live,offset),t)
    if([1,2,60,61,mid,limit-1,limit].includes(t))checks.set(t,snapshot(live))
    live.update(0)
  }
  const end=snapshot(live)
  assert.equal(word(live,offset),0)
  assert.equal(live.scene.value,1)
  assert.equal(importSave(fresh(),end),1)
  assert.equal(sha(checks.get(mid)),digest)
  if(output)writeFileSync('build/cross-'+scene+'.sav',checks.get(mid))
  if(!prior){
    // Exercise the underlying departure guard separately from scene routing.
    // The production host always pairs unpack with imported before any input.
    const raw=restore(dock,'continue')
    const bytes=checks.get(mid)
    assert.equal(importSave(raw,bytes),1)
    raw.key(23)
    assert.equal(raw.request(),0)
    assert.deepEqual(snapshot(raw),bytes)
    raw.update(0)
    assert.equal(raw.scene.value,scene)
    assert.deepEqual(snapshot(raw),bytes)
    raw.update(0)
    assert.equal(word(raw,offset),mid+1)
  }
  for(const mode of ['continue','import']){
    for(const [t,bytes] of checks){
      const g=restore(bytes,mode)
      if(prior){
        assert.equal(g.scene.value,1)
        if(scene===27){
          g.key(23)
          assert.equal(word(g,44),3)
          assert.equal(g.request(),1)
          assert.equal(importSave(fresh(),snapshot(g)),0)
        }else{
          g.key(1)
          tick(g,limit+1)
          assert.equal(g.scene.value,10)
          assert.equal(word(g,offset),t)
        }
        continue
      }
      // Reject a key before any paint, an old cockpit tap and a fresh hit
      // at the departing vessel's button. Neither a redraw nor suspension
      // may consume a tick or unlock the old command table.
      assert.equal(g.scene.value,scene)
      g.key(23)
      g.touch_action(1,1120)
      for(const clock of [0,500,1300]){
        g.frame(clock)
        assert.deepEqual(actionIds(g),[])
        for(const k of [23,1,1,19,12,2])g.key(k)
        g.pointer(274,231,1)
        g.pointer(274,231,2)
        g.suspend()
        assert.equal(g.scene.value,scene)
        assert.equal(g.request(),0)
        assert.deepEqual(snapshot(g),bytes)
      }
      g.update(0)
      assert.equal(g.scene.value,scene)
      assert.equal(g.request(),0)
      assert.deepEqual(snapshot(g),bytes)
      tick(g,limit-t)
      assert.equal(g.scene.value,scene)
      assert.equal(word(g,offset),limit)
      assert.deepEqual(snapshot(g),checks.get(limit))
      g.request()
      g.update(0)
      assert.equal(g.scene.value,1)
      assert.equal(g.request(),1)
      assert.deepEqual(snapshot(g),end)
      const cold=restore(end,'continue')
      assert.equal(cold.scene.value,1)
      g.update(0)
      cold.update(0)
      assert.deepEqual(snapshot(g),snapshot(cold))
    }
    console.log(prior?'Observed unsafe predecessor':'PASS passage',scene,mode,checks.size,'checkpoints',sha(end))
  }
}
