// Run landing.mjs --fixtures and sortie-air.mjs --fixtures first. Return to port with real interceptor
// damage, preview both guided legs, then compare the reading to touchdown.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {snapshot,continueSave,actionIds,textRuns} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
let g
const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
const tick=n=>{while(n-->0)g.update(0)}
const save=()=>snapshot(g)
function cold(bytes=save()){
  g=fresh()
  continueSave(g,bytes)
  assert.deepEqual(save(),bytes)
  g.hd.value=1
}
function act(...ids){
  for(const id of ids){
    g.frame(0)
    assert.ok(actionIds(g).includes(id),id+' missing from '+actionIds(g)+' in '+g.scene.value)
    g.touch_action(g.scene.value,id)
  }
}
function chart(){
  const before=save()
  g.frame(0)
  const rows=textRuns(g).join(' ').replace(/\s+/g,' ')
  assert.deepEqual(save(),before)
  return rows
}
for(const people of [1,3]){
  cold(Uint8Array.from(readFileSync('build/air-climb-'+people+'.sav')))
  tick(2880)
  act(1181,930)
  assert.equal(word(7103592),1)
  assert.equal(g.life_crew(),people)
  assert.equal(g.life_fault(),0,'shore air masks the leak at port')
  const berth=save()
  if(process.argv.includes('--fixtures'))writeFileSync('build/air-port-'+people+'.sav',berth)
  for(const touch of [0,1])for(const east of [false,true]){
    cold(berth)
    g.touchUI.value=touch
    act(99,101,930)
    assert.equal(g.scene.value,48)
    act(995)
    const cape=chart()
    assert.ok(cape.includes(people===3?'CAPE LEAK / AIR 60 S / SUITS BY PAD - TRY COAST':
      'CAPE LEAK / AIR 180 S / AT PAD 111 S'),cape)
    if(!east){
      act(994)
      const coast=chart()
      assert.doesNotMatch(coast,/SUITS BY PAD/)
      assert.ok(coast.includes(people===3?'COAST LEAK / AIR 60 S / AT PAD 4 S':
        'COAST LEAK / AIR 180 S / AT PAD 124 S'),coast)
    }
    assert.deepEqual(save(),berth)
    if(!touch){
      act(940)
      assert.equal(g.scene.value,17)
      assert.equal(g.life_fault(),0)
      act(930,east?995:994)
      assert.match(chart(),east?/CAPE LEAK/:/COAST LEAK/)
    }
    act(east?932:931)
    const duration=east?4157:3368
    tick(Math.min(3599,duration-1))
    cold()
    if(people===3&&east){
      assert.equal(g.life_seconds(),1)
      tick(1)
      assert.equal(g.life_fault(),4)
      tick(duration-3600)
    }else tick(duration-Math.min(3599,duration-1))
    assert.equal(word(7102424),3)
    assert.equal(g.life_seconds(),Math.ceil(Math.max(0,10800-people*duration)/(60*people)))
    assert.equal(g.life_fault(),people===3&&east?4:2)
    if(process.env.OUTPUT_PREFIX)writeFileSync(process.env.OUTPUT_PREFIX+people+'-'+touch+'-'+Number(east)+'.sav',save())
    console.log('PASS',people,touch,east?'Cape':'Coast',g.life_seconds())
  }
}
cold(Uint8Array.from(readFileSync('build/land-berth.sav')))
act(99,101,930)
assert.doesNotMatch(chart(),/LEAK|SUITS BY PAD/)
// The berth supplies the departure wait. Use the actual touchdown tick
// independently of the rounded ETA and check the new weather forecast.
for(const east of [false,true]){
  cold(Uint8Array.from(readFileSync('build/air-climb-3.sav')))
  tick(2880)
  act(1181,930,east?995:994,1182,1182)
  const forecast=chart()
  assert.match(forecast,/AIR 60 S/)
  act(east?932:931)
  let t=0
  while(word(7102424)===1&&t<6000){tick(1);t++}
  assert.equal(word(7102424),3)
  const left=Math.max(0,Math.ceil((3600-t)/60))
  assert.equal(g.life_seconds(),left)
  assert.ok(forecast.includes(left?'AT PAD '+left+' S':'SUITS BY PAD'))
  console.log('PASS delayed departure',t,left)
}
