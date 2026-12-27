// Fly to Coast and excavate a two-level base through the shipping controls.
// --fixtures writes Base Ops saves for the browser checks.
import {reseal} from './save-envelope.mjs'
import {textRuns} from './game-io.mjs'
import assert from 'node:assert/strict'
import {readFileSync, writeFileSync} from 'node:fs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh=()=>new WebAssembly.Instance(code).exports
const coast=7102560, cape=coast+512
let g
const bytes=()=>new Uint8Array(g.memory.buffer)
const word=p=>new DataView(g.memory.buffer).getUint32(p,true)
const save=()=>bytes().slice(5440000,5440000+g.pack())
function load(data){
  bytes().set(data,5440000)
  return g.unpack(data.length)
}
function atBase(){
  assert.equal(g.scene.value,53)
  assert.equal(word(7102304+120),9)
}
function reload(data=save()){
  g=fresh()
  assert.equal(load(data),1)
  g.boot(1)
  g.frame(0)
  g.key(1)
  atBase()
  assert.deepEqual(save(),data)
}
function fixture(name){
  atBase()
  if(process.argv.includes('--fixtures'))writeFileSync('build/deep-'+name+'.sav',save())
}
function draw(){
  const previous=save()
  g.frame(160)
  assert.deepEqual(save(),previous,'rendering must preserve campaign state')
}
function act(...actions){
  for(const id of actions){
    draw()
    const ids=Array.from({length:g.actionCount.value},(_,i)=>word(10016+20*i))
    assert.ok(ids.includes(id),'action '+id+' absent in scene '+g.scene.value+' with '+ids)
    g.touch_action(g.scene.value,id)
  }
}
function tick(n){while(n-->0)g.update(0)}
function start(fullSurfaceLab=false,atCape=false,corner=false,extra=false){
  g=fresh()
  g.boot(0)
  for(const key of [1,1,1,1,7]){g.frame(0);if(atCape && g.scene.value===9)act(51);else g.key(key)}
  tick(7500)
  assert.equal(word(44),2)
  g.key(1)
  tick(180)
  g.key(19)
  act(101,111,114,115)
  if(!fullSurfaceLab || extra)act(115)
  act(930,atCape?932:931)
  tick(4500)
  act(938)
  if(corner)for(const key of [5,5,5,4,4,4])g.key(key)
  act(950) // D4 or A1 pad
  if(fullSurfaceLab){
    g.key(6)
    act(950)
    g.key(3)
    act(953,950)
    g.key(4)
    g.key(6)
    act(954,950)
    g.key(5)
    g.key(4)
    act(955,950)
  }
  act(957)
  tick(600)
  act(949,980)
  atBase()
  assert.equal(g.ore(),fullSurfaceLab?(extra?14:2):22)
  assert.equal(bytes()[(atCape?cape:coast)+295],fullSurfaceLab?5:1)
  if(corner)assert.equal(bytes()[cape],1)
  reload()
}
function forged(reason,change){
  const before=save(), broken=before.slice()
  const site=broken.length-4100+2304+256
  change(broken,site)
  reseal(broken)
  assert.equal(load(broken),0,reason)
  assert.deepEqual(save(),before,'reject atomically: '+reason)
}
function open(){
  atBase()
  act(1060)
  assert.equal(g.scene.value,60)
}
function reject(reason){
  const before=save()
  act(1068)
  assert.deepEqual(save(),before,reason)
}
function build(cell,kind){
  const used=bytes()[coast+388], stock=g.ore()
  const rock=cell<64?0:2 // Upper gallery and lower bedrock on this route.
  const cost=[0,2,1,2,2,3][kind]+rock
  assert.equal(g.deep_rock(1,cell),rock)
  assert.equal(g.deep_cost(1,cell,kind),cost)
  assert.ok(cost<=stock)
  assert.equal(g.deep_kind(coast,cell),0)
  act(1068)
  assert.equal(g.ore(),stock-cost,'pay for cell '+cell)
  assert.equal(bytes()[coast+388],used+1)
  const record=coast+392+2*used
  assert.deepEqual([...bytes().slice(record,record+2)],[cell,kind])
  assert.equal(g.deep_kind(coast,cell),kind)
  assert.equal(g.deep_kind(cape,cell),0)
}
function view(){
  draw()
  return bytes().slice(65536+2560*50,65536+2560*260)
}

start()
fixture('pad')
const pad=save()

// Move from the one-ore offer to a two-ore seam. All three input paths
// must wait for the next price, even after a round trip to the old tool.
for(const input of ['key','pointer','deck']){
  reload(pad)
  act(1060,1068,1062,1072,1068,1073,1070)
  draw()
  const buy=()=>{
    if(input==='key')g.key(7)
    if(input==='pointer'){g.pointer(570,114,1);g.pointer(570,114,2)}
    if(input==='deck')g.touch_action(60,1068)
  }
  assert.equal(g.ore(),18)
  for(const change of [()=>g.key(3),()=>{g.key(4);g.key(3)},
      ()=>{g.touch_action(60,1067);g.touch_action(60,1067)},
      ()=>{g.touch_action(60,1061);g.touch_action(60,1062)}]){
    change()
    const before=save()
    buy()
    assert.equal(g.ore(),18,input+' stale price')
    assert.deepEqual(save(),before)
    draw()
  }
  buy()
  buy()
  assert.equal(g.ore(),16)
  assert.equal(g.deep_kind(coast,34),2)
}
console.log('PASS underground waits for drawn price after motion, depth and tool changes')

// Exactly two ore buys the shaft. An otherwise legal extension cannot be paid.
start(true)
open()
build(27,1)
assert.equal(g.ore(),0)
act(1071,1062)
reject('corridor without ore')
reload()
forged('unpaid corridor',(b,p)=>{
  b[p+388]=2
  b.set([28,2],p+394)
})

// The same origin with only a landing pad and two loads of ore.
reload(pad)
const surface=bytes().slice(coast,coast+388)
const other=bytes().slice(cape,cape+512)
open()
assert.equal(g.deep_cost(2,28,2),2,'same corridor costs more at Cape')
act(1067)
reject('no upper shaft')
act(1067,1071)
reject('no surface pad')
act(1070)
build(27,1)
reject('already sunk')
act(1062)
draw()
assert.equal(g.deep_ready.value,0)
const pressedAtShaft=g.site_epoch.value
for(const commands of [[1071],[1070,1071],[1067,1067],[1061,1062]]){
  const held=commands.length===1?pressedAtShaft:g.site_epoch.value
  act(...commands)
  draw()
  assert.equal(g.deep_ready.value,1)
  const before=save()
  g.site_touch(60,1068,held)
  assert.deepEqual(save(),before,'held build must not follow tile, deck or tool changes')
}
g.site_touch(60,1070,g.site_epoch.value)
draw()
assert.equal(g.deep_ready.value,0)
act(1071,1063)
reject('a shaft alone does not service a room')
act(1071,1062)
reject('disconnected corridor')
act(1070)
build(28,2)
act(1071,1063)
build(29,3)

const beforeView=save()
const first=view()
act(1066)
assert.ok(!Buffer.from(view()).equals(first),'plan and 3D views differ')
assert.deepEqual(save(),beforeView)
act(1070,1073,1064)
build(20,4)
act(1072,1072,1065)
build(36,5)
act(1069)
atBase()
reload()
fixture('lab')
const lab=save()
assert.equal(g.ore(),12)

// Replaying the same cells out of order must fail even with a valid checksum.
forged('count beyond capacity',(b,p)=>{b[p+388]=33})
forged('nonzero padding',(b,p)=>{b[p+391]=1})
forged('invalid level',(b,p)=>{b[p+392]=128})
forged('unknown module',(b,p)=>{b[p+393]=6})
forged('duplicate cell',(b,p)=>{b[p+400]=20})
forged('generator before link',(b,p)=>b.set([29,3,28,2],p+394))
forged('disconnected lab',(b,p)=>{b[p+400]=0})
forged('unrecorded tail',(b,p)=>{b[p+455]=1})
forged('ore spent twice',(b,p)=>{
  const ore=p-256-6980+24
  assert.equal(b[ore],g.ore())
  b[ore]++
})

open()
act(1071,1071,1067,1061)
reject('no shaft under the generator')
act(1070)
build(92,1)
act(1071,1062)
build(93,2)
reload()
assert.equal(g.ore(),5)
assert.equal(bytes()[coast+388],7)
for(const [cell,kind] of [[27,1],[28,2],[29,3],[20,4],[36,5],[92,1],[93,2]]){
  assert.equal(g.deep_kind(coast,cell),kind)
}
assert.deepEqual(bytes().slice(coast,coast+388),surface)
assert.deepEqual(bytes().slice(cape,cape+512),other)
reload(lab)
assert.equal(g.deep_kind(coast,92),0)
assert.equal(g.deep_kind(coast,93),0)
assert.equal(g.deep_kind(coast,36),5)
console.log('PASS Coast pad, two-level shaft and lab, ore funding, ordered replay, forged saves and cold resume')

// From Lark's point of view two different bases with no received
// packets must look identical, including the selected tile and pad.
function observer(){
  draw()
  return Buffer.from(bytes().slice(65536,65536+640*360*4))
}
reload(pad)
open()
act(1074,1075,1076)
const empty=observer()
assert.equal(bytes()[coast+456],0)
reload(lab)
open()
assert.equal(g.deep_lab(coast,0),1)
assert.equal(g.deep_lab(coast,1),0)
act(1075,1076)
assert.ok(empty.equals(observer()))
const silent=save()
g.key(7)
assert.deepEqual(save(),silent)
act(1075,1074,1075)
assert.equal(bytes()[coast+456],5)
assert.equal(bytes()[coast+458],0)
act(1076)
assert.equal(bytes()[coast+458],5)
act(1077,1077) // clear transient receipt
const firstChart=observer()
assert.ok(!empty.equals(firstChart))
reload()
open()
act(1075)
assert.ok(firstChart.equals(observer()))
act(1075,1067,1061,1068) // shaft 91
assert.equal(g.deep_kind(coast,91),1)
act(1074)
assert.equal(bytes()[coast+457],0)
act(1067,1071,1072,1072,1062,1068) // tile 44 is adjacent to a lab, not a corridor
assert.equal(bytes()[coast+388],6)
act(1073,1073,1070,1070,1062,1068) // tile 26 extends the original shaft
assert.equal(g.deep_kind(coast,26),2)
act(1071,1075)
assert.ok(firstChart.equals(observer()),'an unsent extension stays hidden')
act(1075,1074,1075,1076)
const next=save()
assert.deepEqual([...bytes().slice(coast+456,coast+462)],[7,0,7,0,5,0])
act(1076)
assert.deepEqual(save(),next,'repeated reception cannot destroy the prior map')
reload()
open()
act(1075,1077)
const previous=observer()
act(1077)
assert.ok(!previous.equals(observer()))
assert.equal(g.deep_kind(7058500,26),2)
assert.equal(g.deep_kind(7058500,91),0)
act(1077)
draw()
assert.equal(g.deep_kind(7058500,26),0)
assert.equal(g.deep_kind(7058500,36),5)
forged('packet before generator',(b,p)=>{b[p+460]=2})
forged('packet beyond site',(b,p)=>{b[p+456]=8})
forged('other deck packet',(b,p)=>{b[p+460]=6})
forged('prior equals newest',(b,p)=>{b[p+460]=7})
forged('receiver before sender',(b,p)=>{b[p+456]=5})
forged('lower packet without power',(b,p)=>{b[p+457]=6})
forged('unused byte',(b,p)=>{b[p+462]=1})
reload(pad)
open()
act(1068,1067,1068,1072,1062,1068) // lower corridor 99
act(1071,1063,1068,1074) // generator 100
assert.equal(bytes()[coast+457],0)
act(1070,1072,1068,1074) // second generator 107
assert.equal(bytes()[coast+457],5)
act(1075,1076)
draw()
assert.equal(g.deep_kind(7058500,27),0)
assert.equal(g.deep_kind(7058500,107),3)
reload()
assert.deepEqual([...bytes().slice(coast+456,coast+462)],[0,5,0,5,0,0])
// At 32 m the fifth placement supplied the second generator. The older
// survey must have had power at its own position in the construction log.
open()
act(1067,1072,1070,1062,1068) // extend the lower corridor to cell 98
act(1074,1075,1076)
reload()
assert.deepEqual([...bytes().slice(coast+456,coast+462)],[0,6,0,6,0,5])
forged('lower survey cannot be its own predecessor',(b,p)=>{b[p+461]=6})
forged('lower survey before the second generator',(b,p)=>{b[p+461]=4})

// An underground lab alone supports local work and the shared recorder.
reload(lab)
act(981,983,985)
assert.equal(word(coast+376),1)
assert.equal(word(coast+372),1)
assert.equal(word(7102048+52),1)
reload()
act(986,982)
assert.equal(word(coast+372),0)
assert.equal(g.ore(),12)
console.log('PASS Lark old and new charts, separate grids, shielded depth and staffed lab recorder')

// Clicking the same plot in either projection agrees with keyboard input.
reload(pad)
open()
const click=(x,y)=>{g.pointer(x,y,1);g.pointer(x,y,2);draw()}
click(640,360)
g.key(7)
assert.equal(g.deep_kind(coast,27),1)
act(1062)
click(212,164)
g.key(7)
assert.equal(g.deep_kind(coast,28),2)
g.key(8)
act(1063)
click(238,155)
g.key(7)
assert.equal(g.deep_kind(coast,29),3)
g.key(5)
g.key(3)
act(1065)
draw()
g.key(7)
assert.equal(g.deep_kind(coast,36),5)
g.key(4)
g.key(6)
act(1067)
draw()
g.key(2)
atBase()
forged('unregistered underground rooms',(b,p)=>{b.fill(0,p+364,p+388)})

// Repeat the Coast layout on Cape with Iris. Three cells cut solid rock.
start(false,true)
assert.equal(word(cape+364),2)
assert.equal(bytes()[cape+298],27)
open()
act(1068,1071,1062,1068,1071,1063,1068,1070,1073,1064,1068,1072,1072,1065,1068)
assert.equal(g.deep_lab(cape,0),1)
assert.equal(g.deep_spent(cape,2),13)
assert.equal(g.deep_spent(cape,1),10)
assert.equal(g.ore(),9)
assert.equal(bytes()[coast+388],0)
act(1074,1075,1076,1069,981,983,985)
reload()
assert.equal(word(cape+376),2)
assert.equal(word(7102048+52),2)
assert.equal(bytes()[cape+458],5)
fixture('cape')
console.log('PASS matching projections and keyboard, Iris at Cape, +3 ore vs Coast and separate observer')

// Fly out of the system, restore cold while away, then recover the same
// underground installation. No live instance or generated map is reused.
reload(next)
act(949)
const credits=g.funds()
act(970,973)
tick(4500)
assert.equal(bytes()[coast+362],3,'the buried laboratory processes the core')
assert.equal(g.funds(),credits+3)
act(971,980,981,983)
const savedSite=bytes().slice(coast,coast+512)
const cargo=g.ore()
act(949,936)
tick(4200)
act(1181)
g.key(2)
g.key(2)
assert.equal(g.scene.value,1)
g.key(19)
act(108,285,288)
tick(241)
assert.equal(g.system_id(),1)
g.key(7)
for(let t=0;t<8000 && word(44)!==2;t++)tick(1)
assert.equal(word(44),2)
const far=save()
g=fresh()
assert.equal(load(far),1)
g.boot(1)
g.frame(0)
g.key(1)
assert.deepEqual(save(),far)
assert.equal(g.system_id(),1)
g.key(1)
act(293)
tick(241)
assert.equal(g.system_id(),0)
act(100,101,930,931)
tick(4500)
act(980)
reload()
assert.deepEqual(bytes().slice(coast,coast+512),savedSite)
assert.equal(g.ore(),cargo)
open()
act(1075,1077)
assert.ok(previous.equals(observer()),'preserve the earlier chart across the Veil')
act(1077)
draw()
assert.equal(g.deep_kind(7058500,26),2)
act(1069,949)
const beforeReturnTrip=g.funds()
act(970,973)
tick(4500)
assert.equal(bytes()[coast+362],3)
assert.equal(g.funds(),beforeReturnTrip,'no second crystal payment after the round trip and hiring')
console.log('PASS buried crystal lab and prior survey through cold reload beyond the Veil')

// Use the original staff and stored ore again after the return. There is
// only a pad above ground, so the recorder depends on the paid shaft lab.
act(971,980)
assert.equal(bytes()[coast+295],1)
assert.equal(g.deep_lab(coast,0),1)
assert.equal(g.deep_spent(coast,1),13) // 10 for the lab chain, 2 for shaft 91, 1 for corridor 26
assert.deepEqual([word(coast+372),word(coast+376)],[1,1])
act(985)
reload()
assert.equal(word(7102048+52),1)
const reserved=save()
act(982)
assert.deepEqual(save(),reserved,'the recorder still holds the only stored ore')

// Both tunnels cost one ore. Tile 44 touches only lab 36. Tile 25
// reaches corridor 26 on the latest chart, absent from the older one.
open()
act(1071,1072,1072,1062)
g.hd.value=1
draw()
const unlinked=textRuns(g).join(' ').replace(/\s+/g,' ')
assert.match(unlinked,/CORRIDOR COST 1 .*TILE 44 EMPTY/)
assert.match(unlinked,/EXTEND FROM A SHAFT OR CORRIDOR/)
assert.ok(g.ore()>=1)
reject('funded corridor cannot extend through the lab')
assert.equal(g.ore(),cargo)
act(1073,1073,1070,1070,1070)
build(25,2)
reload()
assert.equal(g.deep_kind(coast,44),0)
assert.equal(g.deep_kind(coast,25),2)
assert.equal(g.deep_spent(coast,1),14)
assert.equal(g.ore(),cargo-1)
open()
act(1075)
draw()
assert.equal(g.deep_kind(7058500,25),0,'an unsent paid tunnel stays private')
assert.equal(g.deep_kind(7058500,26),2)
act(1077)
assert.ok(previous.equals(observer()),'preserve the earlier chart after construction')
act(1069,986,982)
assert.equal(g.ore(),cargo,'only the released recorder ore returns')
assert.equal(g.funds(),beforeReturnTrip)
console.log('PASS cold Coast return, staffed shaft lab, reserved ore, disconnected 44 vs paid 25 and both charts')

// The 50 bytes after Coast's last chart end just before Cape's A1 pad.
// No alignment assumption may let the Coast check read across the seam.
start(false,true,true)
open()
act(1068)
assert.equal(g.deep_kind(cape,0),1)
reload()
assert.equal(bytes()[cape],1)
forged('last byte before Cape',(b,p)=>{b[p+511]=1})
forged('last byte of Cape',(b,p)=>{b[p+1023]=1})
console.log('PASS Cape A1 pad and shaft across the Coast record boundary')

// Same storm dose at the same landing site. The three detector housings
// need 3, 1 or 0 ore to recover the data after a successful ascent.
const detectors=()=>[...bytes().slice(coast+464,coast+467)]
function roundTrip(){
  act(949,936)
  tick(4200)
  assert.equal(word(7102304+120),4)
  act(1181,930,931)
  tick(4500)
  act(980)
  reload()
}
function expose(level,cost,trace,short=false){
  const stock=g.ore(), credits=g.funds()
  act(1080,1081+level,1084)
  assert.equal(g.scene.value,61)
  assert.equal(detectors()[level],1)
  g.touch_action(61,1084)
  assert.equal(detectors()[level],1,'stale tap cannot close the detector')
  act(1085)
  assert.deepEqual(detectors(),[0,0,0])
  act(1084,1089)
  reload()
  assert.equal(detectors()[level],1)
  roundTrip()
  assert.equal(detectors()[level],2)
  assert.equal(bytes()[7102304+164],trace)
  assert.equal(g.ore(),stock)
  assert.equal(g.funds(),credits)
  assert.equal(word(coast+456),0,'no map sent or received')
  fixture('flare-'+level+(short?'-short':''))
  act(1080,1081+level,1086)
  g.touch_action(61,1086)
  draw()
  assert.equal(detectors()[level],short?2:3)
  assert.equal(g.ore(),stock-(short?0:cost))
  assert.equal(g.funds(),credits+(short?0:5))
  assert.equal(Array.from({length:g.actionCount.value},(_,i)=>word(10016+20*i)).includes(1086),short)
  g.key(2)
  reload()
  if(!short){
    forged('cannot reclaim detector repair ore',(b,p)=>{b[p-256-6980+24]++})
    roundTrip()
    assert.equal(detectors()[level],3)
    assert.equal(g.funds(),credits+5)
  }
}
reload(pad)
act(1080,1082,1083,1089)
forged('missing laboratory',(b,p)=>{b[p+464]=1})
forged('invalid detector state',(b,p)=>{b[p+464]=4})
forged('reserved bytes after detector',(b,p)=>{b[p+467]=1})
start(true)
expose(0,3,1,true)
start(true,false,false,true)
expose(0,3,1)
reload(lab)
expose(1,1,3)
reload(pad)
open()
act(1068,1067,1068,1072,1062,1068) // common shaft to 91, then corridor 99
act(1071,1063,1068,1070,1072,1064,1068,1073,1070,1065,1068,1069)
assert.equal(g.deep_lab(coast,1),1)
assert.equal(g.deep_spent(coast,1),16)
expose(2,0,2)
assert.equal(g.ore(),6)
console.log('PASS flare shielding, ascent and recovery, failed repair, single payout and private lower lab')

// Open two detectors for the same ascent. Lark keeps both snapshots
// while Rook moves from a warm pad to independent grid evidence.
start(true,false,false,true)
roundTrip()
assert.equal(bytes()[7102304+164],1)
open()
act(1068,1071,1062,1068,1071,1063,1068,1074,1075,1076,1075)
act(1070,1073,1064,1068,1072,1072,1065,1068,1074,1075,1076,1069)
const charts=[5,0,5,0,3,0]
assert.deepEqual([...bytes().slice(coast+456,coast+462)],charts)
assert.equal(g.ore(),4)
act(1080,1084,1082,1084,1089)
assert.deepEqual(detectors(),[1,1,0])
roundTrip()
assert.deepEqual(detectors(),[2,2,0])
assert.deepEqual([...bytes().slice(7102304+164,7102304+168)],[3,1,0,0])
const balance=g.funds()
act(1080,1082,1086,1081,1086,1089)
assert.equal(g.funds(),balance+10)
assert.equal(g.ore(),0)
reload()
assert.deepEqual(detectors(),[3,3,0])
assert.deepEqual([...bytes().slice(coast+456,coast+462)],charts)
forged('reusing a unit of repair ore',(b,p)=>{b[p-256-6980+24]=1})
console.log('PASS simultaneous detectors, separate observers, both histories and exact combined repair bill')
