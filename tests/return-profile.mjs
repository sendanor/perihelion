// Run beside the candidate with the unmodified 6968709 Wasm as argument.
// Compare a continuous control to a candidate repeatedly restored from packed saves.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'

const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const control=readFileSync(process.argv[2])
const port=readFileSync('build/camp-port.sav')
assert.equal(sha(control),'e75603a038f3a6987b49e4fdd3bebb0f2db24692eb77ef8629a28c7d4282fe0b')
assert.equal(sha(port),'f33d68dc74d464c52460fc6a9ad51c8f2dfc367ecf1400bab9ba61b0f932cd2d')
const candidate=readFileSync(process.env.GAME_WASM||'build/game.wasm')
const modules=[control,candidate].map(b=>new WebAssembly.Module(b))
const fresh=i=>new WebAssembly.Instance(modules[i]).exports
console.log('Candidate',sha(candidate))

// Compare the entire original contract stream, including the event records,
// after each simulation step and after each command, including retries.
for(const [variant,choices,result] of [[0,[],0],[1,[],1],[1,[6,5],2],[1,[5],3],[1,[5,7],4]]){
  const pair=[fresh(0),fresh(1)]
  const trace=createHash('sha256')
  const view=new DataView(pair[1].memory.buffer)
  const word=p=>view.getUint32(p,true)
  const ledger=()=>[52,56,60].map(word)
  function run(method,value){
    const records=pair.map(g=>{
      g[method](value)
      const n=g.save()
      assert(n>0&&n<=1024)
      return new Uint8Array(g.memory.buffer,1024,n)
    })
    assert.deepEqual(records[1],records[0])
    trace.update(records[1])
  }
  run('init',variant)
  run('command',1)
  assert.deepEqual(ledger(),[5,0,0])
  run('command',1) // Release the ship after accepting the freight.
  run('command',2)
  for(let n=0;n<6000;n++){
    if(n===3000)for(const id of choices)run('command',id)
    run('step',0)
  }
  assert.equal(word(116),result)
  assert.equal(word(44),2)
  run('command',1)
  run('command',1)
  for(let n=0;n<180;n++){
    assert.deepEqual(ledger(),[0,5,0])
    run('step',0)
  }
  run('command',1)
  assert.deepEqual(ledger(),[0,0,5])
  assert.equal(word(40),4)
  const events=Array.from({length:word(128)},(_,i)=>word(204+36*i))
  assert.deepEqual(events.filter(id=>id<=7),[1,2,3,4,5,6,7])
  console.log('Delivery',result,trace.digest('hex'))
}

function open(i,bytes){
  const g=fresh(i)
  continueSave(g,bytes)
  g.hd.value=1
  if(i)g.touchUI.value=g.tall_landing.value=1
  assert.deepEqual(snapshot(g),Uint8Array.from(bytes))
  return g
}
for(const [slot,arrival] of [[0,22158],[1,22145]]){
  const control=open(0,port)
  let current=open(1,port)
  for(const g of [control,current]){
    g.key(19)
    for(const id of [101,930,1200,1206+slot,1201]){
      g.frame(0)
      assert(actionIds(g).includes(id))
      g.touch_action(g.scene.value,id)
    }
  }
  const at=[200,30,7]
  const trace=createHash('sha256')
  let steps=0
  while(stage(control)===1){
    assert(++steps<=arrival)
    control.update(0)
    current.update(0)
    const height=Math.hypot(...flight(control).slice(0,3))-10000
    const landed=stage(control)!==1
    const restore=height<=at[0]||landed
    if(restore||steps%600===0){
      control.frame(100)
      current.frame(100)
    }
    const bytes=snapshot(current)
    assert.equal(bytes.length,port.length)
    assert.deepEqual(bytes,snapshot(control),'return '+slot+' step '+steps)
    trace.update(bytes)
    if(restore){
      if(landed)assert.equal(at.length,0)
      else at.shift()
      current=open(1,bytes)
      current.frame(100)
      assert.deepEqual(snapshot(current),bytes)
    }
  }
  assert.equal(at.length,0)
  assert.equal(stage(current),3)
  assert.equal(tick(current),arrival)
  assert.equal(steps,arrival)
  assert.equal(current.tower_strikes(),0)
  assert(actionIds(current).includes(938))
  console.log('Return',slot,steps,arrival,trace.digest('hex'))
}
