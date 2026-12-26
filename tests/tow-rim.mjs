// Optional FL01/FL02 check. TOW_CONTROL points to the original v44 game.
// Generate all four old mid-tow saves by flying. Never edit ship state.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {actionIds, continueSave, snapshot} from './game-io.mjs'

const load = path => new WebAssembly.Module(readFileSync(path))
const game = load(process.env.GAME_WASM || 'build/game.wasm')
const original = readFileSync(process.env.TOW_CONTROL || process.env.GAME_WASM || 'build/game.wasm')
assert.equal(createHash('sha256').update(original).digest('hex'),
  '9b7959b8000d953fc397ed941f8b24ebbde24fd5231ebd8ec8aaefe075b7c565','set TOW_CONTROL to v44')
const control = new WebAssembly.Module(original)
const failures = []

for (const mill of [false,true]) for (const turn of [60,72]) {
  const name = (mill ? 'Kestrel' : 'Haven') + ' ' + turn
  const port = mill ? 1 : 3
  const unsafe = turn === 72
  let g, view
  function start(code, save) {
    g = new WebAssembly.Instance(code).exports
    view = new DataView(g.memory.buffer)
    if (save) {
      continueSave(g,save)
      assert.equal(g.scene.value,1)
      assert.deepEqual(snapshot(g),save)
    } else g.boot(0)
  }
  const word = p => view.getUint32(p,true)
  const f = p => view.getFloat64(p,true)
  // Metres. Both stations face the corridor. Positive x points out of port.
  const pos = () => [mill ? 5600-f(64) : f(64),f(72),f(148)]
  function fly(n,mask=0) { while (n-- > 0) g.update(mask) }
  function press(id) {
    g.frame(15)
    assert.ok(actionIds(g).includes(id),name+' missing action '+id)
    g.touch_action(g.scene.value,id)
  }
  function accept(code) {
    start(code)
    g.frame(15)
    g.key(1)
    press(50)
    g.key(1)
    g.key(1)
    if (mill) {
      g.key(7)
      for (let n=0;n<6000 && word(44)!==2;n++) fly(1)
      assert.equal(word(44),2)
      g.key(1)
      fly(180)
      g.key(23)
    }
    fly(120,4)
    fly(turn,mill ? 1 : 2)
    fly(12)
    fly(450,4)
    g.key(25)
    assert.equal(g.aid_ship(),1)
    press(1142)
    for (let n=0;n<1000 && g.aid_stage()<3;n++) fly(1)
    assert.equal(g.aid_stage(),3)
    g.key(25)
    press(1144)
    assert.equal(g.aid_stage(),4)
  }

  // At the front face the 4 m hull expands the 36..48 m lip to 32..52 m.
  // Intersect each actual displacement, including one ending inside the bore.
  function radius([x,y,z],[u,v,w]) {
    const t = (x-4)/(x-u)
    return Math.hypot(y+t*(v-y),z+t*(w-z))
  }
  accept(control)
  const [x,y,z] = pos()
  const ticks = Math.floor((x-4)*Math.hypot(x,y-24,z)/(4*x))
  fly(ticks)
  const save = snapshot(g)
  const before = pos()
  const clock = word(0)
  fly(1)
  assert.ok(before[0]>4 && pos()[0]<4,'expected v44 approach, set TOW_CONTROL')
  const r = radius(before,pos())
  assert.equal(r>32 && r<52,unsafe)
  const direct = pos()

  start(game,save)
  g.key(25)
  press(1143)
  assert.equal(g.aid_stage(),0)
  assert.deepEqual(pos(),before)
  const power = word(108)
  if (unsafe) {
    assert.equal(g.impact_port(),port)
    assert.equal(g.impact_tenths(),1)
  } else assert.ok(!g.impact_port() || g.impact_tenths()>1)
  fly(1)
  if (unsafe) {
    assert.ok(Math.abs(pos()[0]-4)<1e-8 && (mill ? -f(80) : f(80))>0)
    assert.ok(word(108)<power)
  } else assert.ok(pos().every((a,i)=>Math.abs(a-direct[i])<1e-8))

  function finish(label) {
    let entered = false
    for (let n=0;n<200 && g.aid_stage()===4;n++) {
      const a = pos()
      fly(1)
      const b = pos()
      assert.ok(Math.hypot(...b.map((v,i)=>v-a[i]))<=4+1e-8)
      if (a[0]>=4 && b[0]<4) {
        entered = true
        const hit = radius(a,b)
        if (hit>=32) failures.push({name,label,tick:word(0),radius:hit})
      }
    }
    assert.ok(entered)
    assert.equal(g.aid_stage(),5)
    assert.deepEqual(pos(),[0,24,0])
    assert.ok(g.berth_status()<=0)
    return snapshot(g)
  }
  start(game,save)
  const cold = finish('v44 reload')
  accept(game)
  const live = finish('live')
  if (!unsafe) assert.deepEqual(live,cold)
  console.log(name,'v44 tick',clock,'radius',r.toFixed(3),'m, cancellation verified')
}
assert.deepEqual(failures,[],'Jade must enter through the open bore')
