// LS01. Fly the first delivery, hire crew if requested, then fly a real
// return to Haven before transferring to the lander with a depleted bus.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
let g
const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
const tick=n=>{while(n-->0)g.update(0)}
function act(...ids){
  for(const id of ids){
    g.frame(0)
    assert.ok(actionIds(g).includes(id),id+' missing from '+actionIds(g)+' scene '+g.scene.value)
    g.touch_action(g.scene.value,id)
  }
}
function cold(){
  const bytes=snapshot(g)
  g=fresh()
  continueSave(g,bytes)
  assert.deepEqual(snapshot(g),bytes)
}
for(const crew of [1,3]){
  g=fresh()
  g.boot(0)
  for(const k of [1,1,1,1,7]){g.frame(0);g.key(k)}
  for(let n=0;n<8000&&word(44)!==2;n++)tick(1)
  g.key(1)
  tick(180)
  if(crew===3)act(99,108,291,330,100,100,100)
  assert.equal(g.life_crew(),crew)
  act(1120)
  g.key(22)
  g.key(7)
  for(let n=0;n<16000&&!g.dock_ready();n++)tick(1)
  assert.ok(g.dock_ready())
  g.key(24)
  act(1126)
  tick(90)
  assert.equal(word(44),0)
  g.key(19)
  act(101,930)
  const start=word(108)
  tick(90)
  assert.equal(word(108),start,'survey map is paused')
  act(931)
  assert.equal(word(108),start,'launch does not refill the ship')
  assert.ok(start<1000)
  const gain=crew===1?2:1
  const charge=()=>assert.equal(word(108),Math.min(10000,start+gain*word(7102428)))
  tick(60)
  assert.equal(word(7102428),60)
  charge()
  cold()
  if(process.argv.includes('--fixtures'))writeFileSync('build/bus-'+crew+'.sav',snapshot(g))
  act(1131)
  g.hd.value=1
  g.frame(0)
  assert.match(textRuns(g).join(' '),new RegExp('POWER % '+Math.floor((start+gain*60)/100)+' CREW '+crew))
  const frozen=snapshot(g)
  tick(120)
  assert.deepEqual(snapshot(g),frozen)
  act(1132)
  act(1180)
  tick(1)
  assert.equal(word(7102428),62)
  charge()
  for(let n=0;n<5000&&word(7102424)===1;n++){tick(1);charge()}
  assert.equal(word(7102424),3)
  assert.equal(word(7102428),3368)
  const parked=word(108)
  tick(90)
  assert.equal(word(108),parked)
  cold()
  act(936)
  tick(630)
  cold()
  charge()
  for(let n=0;n<5000&&word(7102424)===2;n++){tick(1);charge()}
  assert.equal(word(7102424),4)
  assert.equal(word(7102428),6348)
  const held=word(108)
  tick(240)
  assert.equal(word(108),held,'orbit hold is paused')
  cold()
  charge()
  console.log('PASS occupants',crew,'descent',start,'parked',parked,'orbit',word(108))
}
