// Compare a candidate in build/ with the immutable round 191 build directory.
// Both hosts use the older saves. Newly opened workshops can use newer terrain.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'

import {charged} from './pad-charge.mjs'
const charging=process.argv.includes('--charging')
const [directory,output]=process.argv.slice(2).filter(arg=>arg!=='--charging')
assert(!charging||!output,'Charging comparisons cannot write historical captures')
assert(directory,'Supply the round 191 build directory')
if(output)mkdirSync(output)
function capture(name,bytes){
  if(output)writeFileSync(join(output,name+'.sav'),bytes,{flag:'wx'})
}
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
function control(name,hash){
  const bytes=new Uint8Array(readFileSync(join(directory,name)))
  assert.equal(digest(bytes),hash,'Wrong round 191 input: '+name)
  return bytes
}
const original=control('game.wasm','70e3a7819a66ee6ba3839b1614248eab300b7aa16035e9231523b2f193cb8fcb')
const port=control('camp-port.sav','41d70569a747c914ab52badfa7d004051d00e4b78d4c2d636e178642b2402b59')
const start=control('camp-start.sav','bd155fe5490fdbf15b6845ea6d2e3f133c87a2647b69ed55362e5f9597ec131c')
const modules=[original,readFileSync('build/game.wasm')].map(bytes=>new WebAssembly.Module(bytes))

function open(module,bytes){
  const g=new WebAssembly.Instance(module).exports
  continueSave(g,bytes)
  g.hd.value=1
  assert.deepEqual(snapshot(g),bytes,'Cold restore changed the save')
  return g
}
function act(g,...ids){
  for(const id of ids){
    g.frame(100)
    assert(actionIds(g).includes(id),'Unavailable action '+id)
    g.touch_action(g.scene.value,id)
  }
}

// Capture the original paid order before any work tick or return trip.
const builder=open(modules[0],start)
act(builder,938)
builder.key(6)
act(builder,950)
builder.key(5)
act(builder,950,958)
builder.key(6)
act(builder,950,957)
const paid=snapshot(builder)
assert.equal(digest(paid),'11c9971eb9c5d11009d902148391583f0d74c62ae063dac280bcb2f9746b2e51')
capture('paid-B',paid)
const builders=modules.map(m=>open(m,paid))
for(let elapsed=0;elapsed<=180;elapsed++){
  if(elapsed)for(const g of builders)g.update(0)
  if(![0,119,120,180].includes(elapsed))continue
  const bytes=snapshot(builders[0])
  assert.deepEqual(snapshot(builders[1]),bytes)
  const b=bytes.length-520
  assert.deepEqual([...bytes.slice(b+293,b+296)],[2,2,elapsed<120?0:elapsed<180?1:2])
  assert.equal(bytes[b+296],elapsed<120?120-elapsed:180-elapsed)
  for(const g of builders)assert.equal(g.ore(),9)
}
console.log('PASS original paid B order at 0, 119, 120 and 180 ticks')

// Take off immediately after payment. Flying must not advance parked work.
function unfinishedPort(module){
  const g=open(module,paid)
  act(g,949,936)
  for(let n=0;n<6000&&stage(g)===2;n++)g.update(0)
  assert.equal(stage(g),4)
  act(g,1181)
  assert.equal(stage(g),0)
  return snapshot(g)
}
const prepaidPort=unfinishedPort(modules[0])
assert.deepEqual(unfinishedPort(modules[1]),charging?new Uint8Array(charged(prepaidPort,10000)):prepaidPort)

for(const [name,slot,expected,departure] of [
  ['0',0,22158,port],['1',1,22145,port],['unfinished',1,22145,prepaidPort]
]){
  let pair=modules.map(m=>{
    const g=open(m,departure)
    g.key(19)
    act(g,101,930,1200,1206+slot,1201)
    assert.equal(g.tower_wait(),90)
    return g
  })
  let last=0
  const heights=[200,30,7,0]
  for(let n=0;n<=expected;n++){
    const [base,candidate]=pair
    const state=flight(base)
    assert.deepEqual(flight(candidate),state)
    assert.equal(tick(candidate),tick(base))
    assert.equal(stage(candidate),stage(base))
    const height=heights[0]
    if(height?Math.hypot(...state.slice(0,3))<=10000+height:stage(base)===3){
      assert.equal(stage(base),height?1:3)
      const bytes=snapshot(base)
      const power=Math.min(10000,4752+2*(n-last))
      assert.deepEqual(snapshot(candidate),charging?new Uint8Array(charged(bytes,power)):bytes)
      last=n
      capture('return-'+name+'-'+height,bytes)
      pair=modules.map(m=>open(m,bytes))
      console.log(name,height,'m',tick(base),digest(bytes))
      heights.shift()
    }
    if(stage(base)!==1)break
    for(const g of pair)g.update(0)
  }
  assert.deepEqual(heights,[])
  for(const g of pair){
    assert.equal(stage(g),3)
    assert.equal(tick(g),expected)
    assert.equal(g.tower_strikes(),0)
    if(departure===prepaidPort){
      const bytes=snapshot(g),b=bytes.length-520
      assert.deepEqual([...bytes.slice(b+293,b+298)],[2,2,0,120,0])
      assert.equal(g.ore(),9)
    }
  }
}
