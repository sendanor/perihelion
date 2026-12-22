// Optional check after tests/weather.mjs --fixtures. Pass the older game's
// build directory to replay its actual saves and compare calm render layers.
import {readFileSync,readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {actionIds,continueSave,snapshot} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'
import {reseal} from './save-envelope.mjs'

const compile=file=>new WebAssembly.Module(readFileSync(file))
const game=compile(process.env.GAME_WASM||'build/game.wasm')
const prior=process.argv.slice(2).find(arg=>arg!=='--bench')
function open(module,bytes){
  const g=new WebAssembly.Instance(module).exports
  continueSave(g,bytes)
  g.hd.value=g.touchUI.value=1
  assert.deepEqual(snapshot(g),Uint8Array.from(bytes))
  return g
}
if(prior){
  const previous=compile(prior+'/game.wasm')
  const files=readdirSync(prior).filter(name=>/^land-.*\.sav$/.test(name))
  assert(files.includes('land-reentry.sav'))
  for(const name of files){
    const data=readFileSync(prior+'/'+name)
    const old=open(previous,data),g=open(game,data)
    assert.equal(g.wx_intensity(),0)
    old.frame(160)
    g.frame(160)
    for(const [offset,len] of [[65536+40*2560,236*2560],[112*65536,g.film_width.value*472*4]]){
      const view=instance=>Buffer.from(instance.memory.buffer,offset,len)
      assert.ok(view(g).equals(view(old)),name+' render layer '+offset)
    }
    assert.deepEqual(snapshot(g),snapshot(old))
  }
  console.log('PASS',files.length,'pre-weather saves with identical calm view and HD layer')
  for(const cape of [0,1]){
    const g=open(game,readFileSync(prior+'/land-reentry.sav'))
    for(const id of [937,930,931+cape]){
      g.frame(200)
      assert(actionIds(g).includes(id))
      g.touch_action(g.scene.value,id)
    }
    for(let i=0;i<42000&&stage(g)===1;i++)g.update(0)
    assert.equal(stage(g),3)
    assert.equal(tick(g),cape?47044:45996)
    assert.equal(g.wx_kind(),0)
    assert.equal(Math.round(flight(g)[12]*1000),cape?112231:109961)
  }
  console.log('PASS both calm return flights with a pre-weather clock')
}
if(process.argv.includes('--bench')){
  for(const name of ['coast-2850','cape-2850','coast-rover','cape-rover']){
    const wet=readFileSync('build/weather-'+name+'.sav')
    // Isolate rendering cost by changing only the prior weather delay.
    const calm=Buffer.from(wet)
    calm.writeUInt32LE(0,calm.length-4100+2484)
    reseal(calm)
    const pair=[open(game,calm),open(game,wet)]
    assert.equal(pair[0].wx_kind(),0)
    assert.notEqual(pair[1].wx_kind(),0)
    const duration=[[],[]]
    for(let i=0;i<120;i++)for(const j of [i&1,1-(i&1)]){
      const g=pair[j]
      const start=performance.now()
      g.frame(160)
      if(i>=40)duration[j].push(performance.now()-start)
    }
    for(const [i,times] of duration.entries()){
      times.sort((a,b)=>a-b)
      console.log(name,i?'front':'calm','median',times[39].toFixed(2),'p95',times[75].toFixed(2),'ms')
      assert.deepEqual(snapshot(pair[i]),Uint8Array.from(i?wet:calm))
    }
  }
}
