// Fly a new pilot to Coast and carry one seismometer through the actual
// rover controls. Use --fixtures to make starting points for Chrome.
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'dist/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const ship=7102304, coast=ship+256, cape=coast+512
const forward=1092, reverse=1093, left=1094, right=1095
let g=fresh()
const bytes=()=>new Uint8Array(g.memory.buffer)
const view=()=>new DataView(g.memory.buffer)
const word=p=>view().getUint32(p,true)
const save=()=>bytes().slice(5440000,5440000+g.pack())
const bores=()=>view().getBigUint64(coast+472,true)
const rover=()=>bytes().slice(ship+132,ship+164)
const trace=()=>[...bytes().slice(ship+164,ship+168)]
const maps=()=>[...bytes().slice(coast+456,coast+462)]
const kit=(state)=>assert.deepEqual([...bytes().slice(ship+170,ship+172)],[state?21:0,state])
function scene(id,stage){
  assert.equal(g.scene.value,id)
  assert.equal(word(ship+120),stage)
}
function at(tile,facing){
  scene(62,7)
  assert.deepEqual([...bytes().slice(ship+168,ship+170)],[tile+1,facing])
}
function draw(){
  const before=save()
  g.frame(160)
  assert.deepEqual(save(),before,'drawing must preserve the expedition')
  return Array.from({length:g.actionCount.value},(_,i)=>word(10016+i*20))
}
function act(...ids){
  for(const id of ids){
    const choices=draw()
    assert.ok(choices.includes(id),'action '+id+' missing in '+g.scene.value+' with '+choices)
    g.touch_action(g.scene.value,id)
  }
}
function tick(n){while(n-->0)g.update(0)}
function walk(...ids){
  for(const id of ids){
    act(id)
    tick(6)
    draw() // easing must leave the committed position alone
    tick(24)
  }
}
function reject(id,reason){
  const before=save()
  draw()
  g.touch_action(g.scene.value,id)
  assert.deepEqual(save(),before,reason)
}
function reload(){
  const before=save()
  g=fresh()
  bytes().set(before,5440000)
  assert.equal(g.unpack(before.length),1)
  g.boot(1)
  g.frame(0)
  g.key(1)
  draw()
  assert.deepEqual(save(),before,'fresh instance must resume the same flight')
}
function fixture(name){
  if(!process.argv.includes('--fixtures'))return
  mkdirSync('build',{recursive:true})
  writeFileSync('build/ice-'+name+'.sav',save())
}
function enter(fromMap){
  scene(49,3)
  act(970,974)
  scene(52,8)
  act(1090)
  assert.equal(word(ship+152),895)
  act(975)
  tick(1200)
  scene(51,7)
  assert.equal(word(ship+148),0,'rover stopped at the entrance')
  assert.ok(Math.abs(view().getFloat32(ship+132,true)-14)<0.03)
  assert.ok(Math.abs(view().getFloat32(ship+136,true)+6)<0.03)
  const parked=rover()
  if(fromMap)act(974,1091)
  else act(971)
  at(24,0)
  return parked
}
function exit(parked){
  act(1099)
  scene(51,7)
  assert.equal(word(ship+168)&65535,0)
  assert.deepEqual(rover(),parked,'cave trip leaves the rover parked')
}
function board(){
  act(974,977,975)
  tick(1200)
  act(971)
  scene(49,3)
}

// Earn the first delivery, extract twice and construct the upper store.
g.boot(0)
for(const key of [1,1,1,1,7]){g.frame(0);g.key(key)}
tick(7500)
assert.equal(word(44),2)
g.key(1)
tick(180)
g.key(19)
act(101,111,114,115,115,930,931)
tick(4500)
act(938,950,957)
tick(600)
act(949)
scene(49,3)
assert.equal(bytes()[coast+298],27)
assert.equal(g.ore(),22)
act(980,1060,1068,1071,1062,1068,1073,1064,1068,1069,949)
scene(49,3)
for(const [tile,kind] of [[27,1],[28,2],[20,4]])assert.equal(g.deep_kind(coast,tile),kind)
assert.equal(g.ore(),17)
reload()
fixture('parked')
const balance=g.funds(), other=bytes().slice(cape,cape+512)
const parked=enter(false)
kit(0)
act(1100)
scene(2,7)
act(1)
at(24,0)
reject(reverse,'west edge must block travel')
walk(forward,forward,forward,right)
at(27,3)
reject(1099,'cannot leave from the shaft')
reject(1097,'cannot stow in a shaft')
assert.equal(g.deep_rock(1,19),1)
reject(forward,'solid ice blocks the shortcut')
assert.equal(bores(),0n)
act(1096)
assert.equal(g.ore(),16)
assert.equal(bores(),1n<<19n)
reject(1096,'cannot drill the same bore twice')
reload()
at(27,3)
walk(forward)
at(19,3)
assert.equal(g.deep_kind(coast,19),0,'a bore alone supplies no module')
walk(left,forward)
at(20,0)
act(1097)
kit(1)
reject(1097,'one instrument cannot be stored twice')
act(1098)
kit(0)
assert.equal(g.funds(),balance,'retrieving before launch earns nothing')
act(1097)
reload()
at(20,0)
kit(1)
fixture('stored')

// Reverse through the new passage, leave the instrument and fly to orbit.
walk(reverse,left,forward,left,forward,forward,forward)
at(24,2)
reject(1098,'cannot retrieve from the entrance')
exit(parked)
kit(1)
board()
act(936)
tick(4200)
scene(49,4)
reload()
scene(49,4)
act(937)
assert.deepEqual(trace(),[2,0,0,0],'Rook observes venting')
act(930,931)
tick(4500)
scene(49,3)
reload()
kit(2)
assert.equal(bores(),1n<<19n)
assert.equal(g.funds(),balance)
assert.equal(g.ore(),16)
fixture('return')

// Convert the bore to a supported passage. Ore paid on the first trip
// already covers the rock surcharge. The corridor itself still costs one.
assert.equal(g.deep_cost(1,19,2),2)
act(980,1060,1073,1062,1068,1069,949)
assert.equal(g.deep_kind(coast,19),2)
assert.equal(g.ore(),15)
reload()
assert.equal(g.ore(),15)
kit(2)
const returned=enter(true)
walk(forward,forward,forward,right,forward)
at(19,3)
reject(1098,'cannot collect from a corridor next to the store')
walk(left,forward)
at(20,0)
act(1098)
reload()
at(20,0)
kit(3)
reject(1098,'the second collection has no equipment')
assert.equal(g.funds(),balance,'credits only on exit')

// Use the original route through 28 to bring the instrument outside.
walk(left,forward)
at(28,1)
walk(left,forward,forward,forward,forward)
at(24,2)
exit(returned)
kit(4)
reload()
assert.equal(g.funds(),balance+6)
g.touch_action(62,1099)
board()
const third=enter(false)
walk(forward,forward,forward,forward,right,forward)
at(20,3)
reject(1098,'revisiting cannot repeat a collection')
walk(reverse,right,forward,forward,forward,forward)
at(24,2)
exit(third)
board()
reload()
kit(4)
assert.equal(g.funds(),balance+6,'one payment after two visits and a cold restart')
assert.equal(g.ore(),15)
assert.deepEqual(trace(),[2,0,0,0])
assert.deepEqual(maps(),[0,0,0,0,0,0],'no survey given to Lark')
assert.deepEqual(bytes().slice(cape,cape+512),other)
// Make a second loop from the east wall to the west wall. Tile 63
// exercises the high bit of the excavation map. End one ore short of
// tile 34. A rejected cut cannot grant passage or wrap the cargo count.
enter(false)
for(let i=0;i<7;i++)walk(forward)
at(31,0)
reject(forward,'east edge must block travel')
walk(left)
let cuts=1n<<19n
function cut(tile){
  const stock=g.ore()
  act(1096)
  cuts|=1n<<BigInt(tile)
  assert.equal(bores(),cuts)
  assert.equal(g.ore(),stock-1)
  walk(forward)
  assert.equal(bytes()[ship+168],tile+1)
}
for(const tile of [39,47,55,63])cut(tile)
walk(left)
for(let tile=62;tile>=56;tile--)cut(tile)
walk(left)
for(const tile of [48,40,32])cut(tile)
walk(left)
cut(33)
at(33,0)
assert.equal(g.ore(),0)
reject(1096,'no free bore after spending the last ore')
reject(forward,'unpaid cut must stay solid')
reload()
at(33,0)
assert.equal(bores(),cuts)
assert.equal(g.ore(),0)
console.log('PASS Coast cave, drill and corridor funding, instrument storage, orbital return and single recovery')
