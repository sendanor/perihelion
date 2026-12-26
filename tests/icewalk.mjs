// Fly a new pilot to Coast and carry one seismometer through the actual
// rover controls. Use --fixtures to make starting points for Chrome.
import {textRuns} from './game-io.mjs'
import {reseal} from './save-envelope.mjs'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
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
function image(){
  draw()
  return Buffer.from(bytes().slice(65536+2560*55,65536+2560*262))
}
function shortcuts(){
  const hd=g.hd.value,touch=g.touchUI.value
  g.hd.value=1
  for(const mobile of [0,1]){
    g.touchUI.value=mobile
    const actions=draw(),labels=textRuns(g).map(s=>s.trim().replace(/ +/g,' '))
    for(const [text,ids] of [['E SURFACE',[1099]],['ENTER USE',[1097,1098]],['F DRILL',[1096]]])
      assert.equal(labels.includes(text),!mobile&&ids.some(id=>actions.includes(id)),text)
  }
  g.touchUI.value=touch
  g.hd.value=hd
}
function passageReady(open,drill,hint){
  const hd=g.hd.value,touch=g.touchUI.value,focus=g.actionFocus.value
  const rect=(id,ids)=>{
    const at=10000+20*ids.indexOf(id)
    return Array.from({length:4},(_,i)=>word(at+i*4))
  }
  g.touchUI.value=0
  g.hd.value=0
  let actions=draw()
  assert.equal(g.ice_open.value,+open)
  assert.equal(actions.includes(1096),drill)
  for(const [id,x,width] of [[1094,8,78],[1092,90,70],[1095,164,78],[1093,246,70]])
    assert.deepEqual(rect(id,actions),[x,328,width,22])
  // Sample a solid plate pixel away from the label. The highlight is
  // passage readiness, not generic action focus or a paid drill offer.
  const pixel=(x,y)=>word(65536+4*(y*640+x))
  for(const id of [1094,1092,...(drill?[1096]:[])]){
    g.actionFocus.value=actions.indexOf(id)
    actions=draw()
    assert.equal(pixel(94,334)===0xff398bff,open,'Advance highlight follows passage, not focus')
    assert.notEqual(pixel(12,334),0xff398bff,'turn is not a selected menu action')
    if(open)assert.equal(pixel(97,347),0xff190c06,'open marker has a distinct dark underline')
    if(drill)assert.notEqual(pixel(324,334),0xff398bff,'paid drill must not be preselected')
  }
  g.actionFocus.value=focus
  g.hd.value=1
  for(const mobile of [0,1]){
    g.touchUI.value=mobile
    actions=draw()
    assert.equal(g.ice_open.value,+open)
    assert.equal(actions.includes(1096),drill)
    if(hint){
      const tagged=Array.from({length:g.runsDrawn.value},(_,i)=>5308416+128*i)
        .filter(p=>bytes()[p+15])
      assert.equal(tagged.length,1,'one proactive guidance notice')
      assert.equal(bytes()[tagged[0]+15],1,'guidance is not a failed-action receipt')
      assert.match(textRuns(g).join(' '),hint)
    }
  }
  g.touchUI.value=touch
  g.hd.value=hd
}
function obstacle(label,open,drill){
  const hd=g.hd.value
  g.hd.value=1
  const actions=draw()
  assert.match(textRuns(g).join(' '),label)
  const tagged=Array.from({length:g.runsDrawn.value},(_,i)=>5308416+128*i)
    .filter(p=>bytes()[p+15])
  assert.equal(tagged.length,1,'one blocked move notice')
  assert.equal(bytes()[tagged[0]+15],3,'a rejected move is distinctly Blocked')
  assert.equal(g.ice_open.value,+open)
  assert.equal(actions.includes(1096),drill)
  g.hd.value=hd
}
function reject(id,reason){
  const before=save()
  draw()
  g.touch_action(g.scene.value,id)
  assert.deepEqual(save(),before,reason)
}
// Keep the outer checksum valid so each malformed interior reaches
// semantic validation. Failure cannot move the player or restore cargo.
function corrupt(reason,edit){
  const before=save(),candidate=before.slice()
  const p=candidate.length-4100+2304
  edit(candidate,p,p+256)
  reseal(candidate)
  bytes().set(candidate,5440000)
  assert.equal(g.unpack(candidate.length),0,reason)
  assert.deepEqual(save(),before,'partial import: '+reason)
}
function invalidByte(offset,...values){
  for(const v of values)corrupt('invalid lander byte '+offset+' = '+v,(b,p)=>{b[p+offset]=v})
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
const firstLanding=save()
invalidByte(168,25)
invalidByte(169,1,3)
invalidByte(170,21)
invalidByte(171,1,2,3,4,5)
invalidByte(172,1)
corrupt('carried data outside cave',(b,p)=>b.set([21,3],p+170))
corrupt('cut under the wrong planet',(b,p,s)=>{b[s+512+475]=1})
corrupt('drilling in a natural void',(b,p,s)=>{b[s+475]=1})
corrupt('isolated bore',(b,p,s)=>{b[s+479]=128})
corrupt('unused tail',(b,p,s)=>{b[s+480]=1})
const balance=g.funds(), other=bytes().slice(cape,cape+512)
const parked=enter(false)
kit(0)
invalidByte(168,1,64,65,255)
invalidByte(169,4,255)
corrupt('parked in motion',(b,p)=>new DataView(b.buffer).setFloat32(p+144,1,true))
corrupt('rover missing from cave entrance',(b,p)=>new DataView(b.buffer).setFloat32(p+132,0,true))
corrupt('rover on the other coast',(b,p)=>new DataView(b.buffer).setFloat64(p+48,1500,true))
act(1100)
scene(2,7)
act(1)
at(24,0)
shortcuts()
passageReady(true,false,/SEISMOMETER ABOARD/)
reject(reverse,'west edge must block travel')
obstacle(/SURVEY EDGE BEHIND/,true,false)
const portal=image()
walk(forward,forward,forward)
const shaft=image()
assert.ok(!shaft.equals(portal))
act(right)
const begin=image()
tick(6)
const halfway=image()
tick(6)
const end=image()
assert.ok(!begin.equals(halfway) && !halfway.equals(end),'heading changes smoothly')
assert.ok(!end.equals(shaft),'a turn changes the actual scene')
reload()
assert.ok(end.equals(image()),'camera settles at the same heading as a cold restore')
at(27,3)
shortcuts()
passageReady(false,true,/ICE WALL AHEAD.*TURN OR DRILL FOR 1 ORE/)
reject(1099,'cannot leave from the shaft')
reject(1097,'cannot stow in a shaft')
assert.equal(g.deep_rock(1,19),1)
reject(reverse,'cannot back into the opposite wall')
obstacle(/WALL BEHIND.*AHEAD/,false,true)
reject(forward,'solid ice blocks the shortcut')
obstacle(/WALL AHEAD.*1 ORE/,false,true)
const pressedAtShaft=g.site_epoch.value
walk(left,right)
at(27,3)
draw()
g.site_touch(62,1096,pressedAtShaft)
assert.equal(g.ore(),17)
assert.equal(bores(),0n)
act(1096)
assert.equal(g.ore(),16)
assert.equal(bores(),1n<<19n)
passageReady(true,false,null)
reject(reverse,'a bore ahead never opens the wall behind')
obstacle(/WALL BEHIND/,true,false)
corrupt('drill payment undone',(b,p)=>{b[p-6980+24]++})
reject(1096,'cannot drill the same bore twice')
reload()
at(27,3)
walk(forward)
at(19,3)
corrupt('lower tile 83 must not reuse the bore at 19',(b,p)=>{b[p+168]=83+1})
assert.equal(g.deep_kind(coast,19),0,'a bore alone supplies no module')
walk(left,forward)
at(20,0)
shortcuts()
passageReady(false,true,/SEISMOMETER ABOARD/)
// Exclude every text row and the minimap. Measure the physical instrument
// against the same cabinets before installation and after retrieval.
function probeImage(){
  const pixels=image()
  const rows=[]
  for(let y=81;y<256;y++) rows.push(pixels.subarray(((y-55)*640+210)*4,((y-55)*640+350)*4))
  return Buffer.concat(rows)
}
function changes(a,b){
  let count=0
  for(let i=0;i<a.length;i+=4){
    if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>72)count++
  }
  return count
}
const emptyMount=probeImage()
walk(left)
const north=image()
walk(right)
act(1097)
kit(1)
const listening=probeImage()
assert.ok(changes(emptyMount,listening)>3000,'instrument visible against the east cabinets')
walk(left)
assert.deepEqual(image(),north,'the instrument stays fixed when turning away')
walk(right)
reject(1097,'one instrument cannot be stored twice')
act(1098)
kit(0)
assert.deepEqual(probeImage(),emptyMount,'packing removes the sensor')
assert.equal(g.funds(),balance,'retrieving before launch earns nothing')
act(1097)
reload()
at(20,0)
kit(1)
assert.deepEqual(probeImage(),listening,'cold restart preserves the instrument')
fixture('stored')
invalidByte(170,0,1,28,29,65)
invalidByte(171,0,5,255)
corrupt('lost access',(b,p,s)=>{b[s+474]=0;b[p+168]=20})
// Replaying a second tap before drawing new controls must be harmless.
act(1098)
const packed=save()
g.touch_action(62,1098)
assert.deepEqual(save(),packed)
act(1097)
reload()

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
act(1181)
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
const recorded=probeImage()
assert.ok(changes(emptyMount,recorded)>3000,'recorded instrument still mounted')
assert.ok(changes(listening,recorded)>500,'different glow after takeoff')
act(1098)
assert.deepEqual(probeImage(),emptyMount,'retrieval clears the mount')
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
passageReady(false,false,/SURVEY EDGE AHEAD.*TURN BACK/)
reject(forward,'east edge must block travel')
obstacle(/SURVEY EDGE AHEAD/,false,false)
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
passageReady(false,false,/ICE WALL AHEAD.*NO ORE.*TURN BACK/)
reject(1096,'no free bore after spending the last ore')
reject(forward,'unpaid cut must stay solid')
obstacle(/WALL AHEAD.*NO ORE/,false,false)
reload()
at(33,0)
assert.equal(bores(),cuts)
assert.equal(g.ore(),0)
console.log('PASS Coast cave, drill and corridor funding, instrument storage, orbital return and single recovery')

// Navigate on the keyboard. The C shortcut selects the cave and Enter
// confirms the route. Space on an empty cell must not spend any ore.
bytes().set(firstLanding,5440000)
assert.equal(g.unpack(firstLanding.length),1)
g.imported(1)
act(970,974)
function key(id){draw();g.key(id);tick(18)}
key(9)
key(1)
tick(1200)
key(8)
key(9)
at(24,0)
key(2)
scene(2,7)
key(1)
key(3)
at(25,0)
key(1)
key(7)
assert.equal(g.ore(),17)
key(6)
key(7)
assert.equal(g.ore(),16)
key(3)
at(17,3)
key(4)
key(5)
key(4)
at(24,0)
key(11)
scene(51,7)
assert.equal(g.ore(),16)
console.log('PASS keyboard route, pause, turns, drill and exit')

// A second press from the same frame can still move or turn. It must
// never drill an unseen cell, including after a keyboard turn.
for(const input of ['touch','keyboard']){
  bytes().set(firstLanding,5440000)
  assert.equal(g.unpack(firstLanding.length),1)
  g.imported(1)
  enter(false)
  walk(forward,forward,forward,forward,right,forward,forward)
  at(12,3)
  assert.ok(draw().includes(1096))
  if(input==='touch')g.touch_action(62,left)
  else g.key(5)
  at(12,0)
  const before=save()
  if(input==='touch')g.touch_action(62,1096)
  else g.key(7)
  assert.deepEqual(save(),before,input+' must not spend ore on an unseen target')
  assert.equal(bores(),0n)
  assert.equal(g.ore(),17)
  act(1096)
  assert.equal(bores(),1n<<13n)
  assert.equal(g.ore(),16)
  draw()
  g.touch_action(62,forward)
  g.touch_action(62,reverse)
  at(12,0)
}
console.log('PASS stale drilling refused, fresh target charged once, rapid movement retained')
