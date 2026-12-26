// Navigation is a view operation, not a purchase or departure.
// Run landing.mjs --fixtures, then test the genuine first-delivery save.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const berth=readFileSync('build/land-berth.sav')
const charter=[
  [[],16,1],
  [[101],17,16],[[102],18,16],[[103],19,16],[[104],20,16],[[106],22,16],[[108],23,16],
  [[108,290],24,23],[[108,291],25,23],[[108,292],26,23],[[108,294],28,23],
  [[108,294,295],29,28],[[108,294,296],30,28],[[108,294,297],31,28],[[108,294,298],32,28],
  [[108,294,610],33,28],[[108,294,611],34,28],[[108,294,612],35,28],
  [[108,613],36,23],[[108,613,614],37,36],[[108,613,615],38,36],[[108,613,616],39,36],[[108,613,617],40,36],
  [[108,619],41,23],[[108,619,620],42,41],[[108,619,621],43,41],[[108,619,622],44,41],
  [[108,619,623],45,41],[[108,619,624],46,41]
]
function start(touch){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,berth)
  g.hd.value=1;g.touchUI.value=Number(touch)
  return g
}
function act(g,id){
  g.frame(0)
  assert(actionIds(g).includes(id),'unavailable navigation '+id+' on scene '+g.scene.value)
  g.touch_action(g.scene.value,id)
}
function label(g,id){
  const i=actionIds(g).indexOf(id)
  assert(i>=0,'missing return action '+id+' on scene '+g.scene.value)
  const memory=new Uint8Array(g.memory.buffer)
  const p=new DataView(memory.buffer).getUint32(10640+i*4,true)
  return Buffer.from(memory.subarray(p,memory.indexOf(0,p))).toString()
}
for(const [path,scene,parent] of charter){
  for(const touch of [false,true]){
    const g=start(touch)
    act(g,99)
    for(const id of path)act(g,id)
    assert.equal(g.scene.value,scene)
    g.frame(0)
    const title=label(g,100)
    assert.match(title,scene===16?/BACK TO SHIP.*ESC/:/BACK.*ESC/)
    const before=snapshot(g)
    if(touch)act(g,100)
    else g.key(2)
    assert.equal(g.scene.value,parent,'existing return route at scene '+scene)
    assert.deepEqual(snapshot(g),before,'return is read-only at scene '+scene)
  }
}
console.log('PASS',charter.length,'reachable charter/Veil report pages, real visible Back, keyboard Escape and byte-identical exits')

// Check the existing distinct exit routes of these ordinary menus. Do
// not treat a lift-off, a paid action, or a mandatory transit as Back.
for(const [path,scene,parent,id] of [
  [[15],10,1,52],[[80],14,1,52],[[20],8,1,1],[[14],2,1,1],
  [[14,3],3,2,6],[[14,4],4,2,6],
  [[99,106,1050],59,22,1059],[[99,106,1010],55,22,1019],
  [[99,106,1010,1040],58,55,1047],[[99,106,1010,1018],57,55,1029],
  [[99,101,930],48,17,940]
]){
  for(const touch of [false,true]){
    const g=start(touch)
    for(const step of path)act(g,step)
    assert.equal(g.scene.value,scene)
    g.frame(0)
    assert(label(g,id))
    const before=snapshot(g)
    if(touch)act(g,id)
    else g.key(2)
    assert.equal(g.scene.value,parent,'existing menu route '+scene)
    assert.deepEqual(snapshot(g),before)
  }
}
console.log('PASS existing journal, record, map, pause, guide, settings, workshop, registry, contracts and landing-chart exits')
