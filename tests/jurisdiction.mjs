// Compare the linked campaign with an isolated AT03 decision table.
// Feed the independent module the resulting position after the last physics step.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {orbitalModule} from './orbital-module.mjs'
import {actionIds,continueSave,snapshot} from './game-io.mjs'

const rules=await orbitalModule('jurisdiction',process.env.JURISDICTION_WASM)
const {district,landing_breach}=rules()
for(const [x,y,height,place] of [[1500,-1200,2000,2],[1740,-1200,100,2],[1240,-1200,100,3],
    [1756,-1200,0,2],[1756.00001,-1200,0,3],[56,56,3200,1]]){
  const k=1+height/10000,z=Math.sqrt(1e8-x*x-y*y)
  assert.equal(rules().under(k*x,k*y,k*z),place)
  assert.equal(rules().under(k*x,k*y,-k*z),3)
}
for(const [x,y,tower] of [[56,56,1],[1500,-1200,2]]){
  for(const [a,b] of [[0,0],[256,0],[-256,0],[0,256],[0,-256],[256.001,0],[0,256.001],[182,182]]){
    const east=x+a,north=y+b,z=Math.sqrt(1e8-east**2-north**2)
    assert.equal(district(1,east,north,z),Math.hypot(a,b)<=256?tower:3)
    assert.equal(district(1,east,north,-z),3)
    assert.equal(district(0,east,north,z),0)
  }
}
for(let prior=0;prior<=9;prior++)for(let final=0;final<=9;final++){
  for(const zone of [0,1,2,3])for(const grant of [0,1,2,3])for(const rescue of [0,1]){
    const arrived=[1,2].includes(prior)&&final===3
    assert.equal(landing_breach(prior,final,zone,grant,rescue),
      arrived&&!rescue&&zone!==grant?zone:0)
  }
}
console.log('PASS polar projection, both field edges and 3200 landing transitions')

const game=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(game).exports
const ship=7102304
let g=fresh()
const stage=()=>new DataView(g.memory.buffer).getUint32(ship+120,true)
function choose(id){
  g.frame(0)
  assert.ok(actionIds(g).includes(id),'missing control '+id)
  g.touch_action(g.scene.value,id)
}
g.boot(0)
for(const k of [1,1,1,1,7]){g.frame(0);g.key(k)}
for(let i=0;i<7500 && new Uint8Array(g.memory.buffer)[44]!==2;i++)g.update(0)
g.key(1)
for(let i=0;i<180;i++)g.update(0)
g.key(19)
for(const id of [101,111,114,115,930,931])choose(id)
const orbit=snapshot(g)
for(const [permit,x,y,expected,final] of [
  [1,56,56,1,3],[2,1500,-1200,2,3],[1,1500,-1200,2,3],
  [2,56,56,1,3],[1,700,-900,3,3],[1,-300,-500,3,5]
]){
  g=fresh()
  continueSave(g,orbit)
  if(permit===2)choose(935)
  for(let i=0;i<90;i++)g.update(0)
  assert.equal(g.tower_permit(),permit)
  assert.equal(g.tower_wait(),0)
  const data=new Float64Array(g.memory.buffer,ship,14)
  assert.equal(data[6],permit===1?56:1500)
  // Place the manual craft one step above ground. The lander resolves
  // impact, sea and rescue before the district gets to see the result.
  g.manual()
  data.set([x,y,Math.sqrt(10000.001**2-x*x-y*y),0,0,-0.8])
  const prior=stage()
  g.update(0)
  assert.equal(stage(),final)
  const zone=district(1,...data.slice(0,3))
  assert.equal(zone,expected)
  const saved=snapshot(g)
  const expectedBreach=final===3&&zone!==permit?zone:0
  assert.equal(landing_breach(prior,stage(),zone,permit,0),expectedBreach)
  assert.equal(g.tower_breach(),expectedBreach)
  assert.equal(landing_breach(prior,stage(),zone,0,1),0)
  assert.deepEqual(snapshot(g),saved)
  g=fresh()
  continueSave(g,saved)
  assert.equal(stage(),final)
  assert.equal(rules().landing_breach(stage(),stage(),zone,0,0),0)
}
console.log('PASS real lander final step, both diversions, remote ground, splashdown and cold return')
