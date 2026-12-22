// Optional v32 comparison. Generate tests/defence.mjs --fixtures first.
// Alternate render order and use identical manual flight, camera and clock.
// This compares whole builds. Do not treat the timing delta as a GPU budget.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inventory} from '../scripts/assets.mjs'
import {continueSave,snapshot} from './game-io.mjs'
import {reseal} from './save-envelope.mjs'

const prior=process.argv[2]
assert.ok(prior,'Pass the v32 release directory')
const compile=dir=>new WebAssembly.Module(readFileSync(dir+'/'+inventory(dir)['game.wasm']))
const current=compile('dist'),previous=compile(prior)
const active=Uint8Array.from(readFileSync('build/wing-cape.sav'))
assert.equal(active[28],6)
// v32 requires zero padding where v33 stores the patrol. Keep all ship data.
const legacy=active.slice()
legacy.fill(0,legacy.length-4100+4044,legacy.length-4100+4056)
reseal(legacy)

function load(code,bytes,touch){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes,'Cape encounter')
  g.touchUI.value=touch
  g.hd.value=1
  assert.deepEqual(snapshot(g),bytes)
  return g
}
function stats(values){
  values.sort((a,b)=>a-b)
  const percentile=p=>+values[Math.ceil(values.length*p)-1].toFixed(2)
  return {frames:values.length,median:percentile(.5),p95:percentile(.95)}
}
for(const touch of [1,0]){
  const games=[load(current,active,touch),load(previous,legacy,touch)]
  const ship=games.map(g=>new Float64Array(g.memory.buffer,7102304,14))
  const times=[[],[]]
  for(let i=0;i<240;i++){
    for(const j of [i%2,(i+1)%2]){
      const g=games[j]
      const state=snapshot(g)
      const start=performance.now()
      g.frame(i)
      const elapsed=performance.now()-start
      assert.deepEqual(snapshot(g),state,'drawing advanced the campaign')
      if(i>=30)times[j].push(elapsed)
      g.update(0)
    }
    assert.deepEqual(ship[0],ship[1],'divergent lander at tick '+i)
  }
  assert.equal(games[0].wing_age(),240)
  assert.equal(games[1].wing_age,undefined,'expected a pre-interception baseline')
  console.log('Cape frame ms',touch?'touch':'desktop',{current:stats(times[0]),v32:stats(times[1])})
}
