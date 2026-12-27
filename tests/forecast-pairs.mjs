// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Return fuel, from actual lunar entries and the two direct Wisp descents.
// FORECAST_BUILD is the directory produced by system-route, waypoint and
// wisp --fixtures. FORECAST_QA holds the three archived flight snapshots
// listed below. No station transfer replay or flight record edits here.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {actionIds,continueSave,importSave,snapshot,textRuns} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'

const dir=process.env.FORECAST_BUILD||'build'
const qa=process.env.FORECAST_QA||join(dir,'forecast')
const hash=b=>createHash('sha256').update(b).digest('hex')
const wasm=readFileSync(process.env.GAME_WASM||join(dir,'game.wasm'))
const code=new WebAssembly.Module(wasm)
console.log('Wasm',hash(wasm))
const now=g=>Number(g.timeline_now())
const fuel=g=>flight(g)[12]
function read(root,name){
  const b=readFileSync(join(root,name+'.sav'))
  console.log('Input',name,b.length,hash(b))
  return b
}
function cold(b){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,b)
  g.hd.value=1
  assert.ok(Buffer.from(snapshot(g)).equals(b),'Continue changed the saved flight')
  return g
}
function draw(g){
  const before=snapshot(g)
  g.frame(0)
  assert.ok(Buffer.from(snapshot(g)).equals(before),'drawing changed the saved flight')
  return textRuns(g).join(' ').replace(/\s+/g,' ')
}
function act(g,...ids){
  for(const id of ids){
    const text=draw(g)
    assert.ok(actionIds(g).includes(id),'Missing '+id+' in '+text)
    g.touch_action(g.scene.value,id)
  }
}
function step(g,n){
  for(let i=0;i<n;i++)g.update(0)
}
function finish(g){
  const s=stage(g)
  let peak=flight(g)[13]
  for(let i=0;i<6000&&stage(g)===s;i++){
    g.update(0)
    peak=Math.max(peak,flight(g)[13])
  }
  assert.notEqual(stage(g),s,'Unfinished stage '+s)
  return peak
}


const lift=/AUTO LIFT|LIFT PEAK|PEAK UNKNOWN|PEAK HIGH|PEAK >2000/
const ok='FUEL OK LIFT PEAK '
const low='NOT ENOUGH FUEL PEAK UNKNOWN'
function advice(g){
  const text=draw(g)
  assert.equal((text.match(/AUTO LIFT/g)||[]).length,1,text)
  const report=text.match(/AUTO LIFT \/ (FUEL OK LIFT PEAK \d+|NOT ENOUGH FUEL PEAK UNKNOWN)/)
  assert.ok(report,text)
  return report[1]
}
function parked(g){
  assert.equal(stage(g),3)
  const report=advice(g)
  const b=snapshot(g)
  assert.equal(advice(cold(b)),report,'cold parked forecast')
  return {report,b}
}
function manual(b){
  const g=cold(b),f=tick(g),v=fuel(g)
  act(g,998)
  assert.deepEqual([stage(g),fuel(g),tick(g)],[2,v,f])
  assert.doesNotMatch(draw(g),lift)
  g.update(128)
  assert.deepEqual([stage(g),tick(g)],[2,f+1])
  assert.ok(fuel(g)<v)
  assert.doesNotMatch(draw(g),lift)
  assert.doesNotMatch(draw(cold(snapshot(g))),lift)
}
function guided(g,enough){
  const initial=fuel(g)
  act(g,936)
  assert.equal(stage(g),2)
  assert.doesNotMatch(draw(g),lift)
  const peak=finish(g)
  assert.equal(stage(g),enough?4:5)
  assert.ok(initial>fuel(g))
  assert.equal(fuel(g)>0,enough)
  return enough?ok+Math.ceil(peak):low
}

// From the player-visible holding orbit, price both rows independently.
// The estimate is categorical. Log the actual m/s consumed by each leg.
function pair(seed,epoch){
  const abort=cold(seed)
  act(abort,936)
  abort.update(0)
  assert.deepEqual([stage(abort),now(abort)],[4,epoch+1])
  const held=snapshot(abort)
  for(const [id,site] of [[931,'COAST'],[932,'CAPE']]){
    const g=cold(held)
    act(g,937,930)
    const chart=draw(g)
    const rows=[...chart.matchAll(/(COAST|CAPE) \/ BURN IN SEC \d+ LAND OK \/ AUTO LIFT \/ (FUEL OK LIFT PEAK \d+)/g)]
    assert.deepEqual(rows.map(m=>m[1]),['COAST','CAPE'],chart)
    const quote=rows.find(m=>m[1]===site)[2]
    assert.deepEqual(snapshot(g),held)
    const start=fuel(g)
    act(g,id)
    assert.equal(stage(g),1)
    finish(g)
    const {report,b}=parked(g),landed=fuel(g),h=cold(b)
    assert.ok(start>landed)
    const result=guided(h,true)
    assert.equal(quote,result,'wrong orbital row')
    assert.equal(report,result,'wrong touchdown forecast')
    console.log('PASS pair',epoch,site,result,'descent/lift/left m/s',start-landed,landed-fuel(h),fuel(h))
  }
}

// Use the opposed input technique from dated-surface. No reserve patch.
// Each crew has its own phase relative to the front, even at the same E.
function boundary(seed,pulses,kinds){
  const g=cold(seed)
  for(let i=0;i<pulses;i++)g.update(i%2?128:64)
  act(g,934)
  finish(g)
  const first=parked(g),contact=now(g),v=fuel(g),pose=flight(g).slice(0,6)
  assert.equal(g.wx_kind(),kinds[0])
  step(g,72000)
  const later=parked(g)
  assert.deepEqual([now(g),tick(g),g.wx_kind(),fuel(g),flight(g).slice(0,6)],
    [contact+72000,tick(cold(first.b)),kinds[1],v,pose])
  assert.notEqual(first.report,later.report,'stale immediate forecast after delay')
  const good=kinds[0]===0?later:first
  for(const offer of [first,later]){
    const h=cold(offer.b),enough=offer===good,e=now(h),wind=h.wx_ground()
    manual(offer.b)
    const actual=guided(h,enough)
    assert.equal(offer.report,actual,'stale or wrong parked advisory')
    assert.notEqual((offer===first?later:first).report,actual,'accepted the opposite weather forecast')
    console.log('PASS launch',e,'wind',wind,actual,'manual takeover','reserve/left m/s',v,fuel(h))
    if(enough){
      assert.ok(fuel(h)<0.2)
      continue
    }
    // A dated impact cannot use the older instant tug. Resume a real
    // checkpoint through pause/import and fly it to a stable orbit.
    assert.equal(fuel(h),0)
    assert.match(draw(h),/PAUSE TO IMPORT A CHECKPOINT/)
    assert.ok(!actionIds(h).includes(937))
    act(h,939)
    assert.equal(h.scene.value,2)
    assert.equal(importSave(h,good.b),1)
    h.imported(1)
    assert.deepEqual(snapshot(h),good.b)
    assert.equal(advice(h),good.report)
    assert.equal(guided(h,true),good.report)
    console.log('PASS checkpoint recovery',now(h),hash(snapshot(h)))
  }
}

// Real archived inputs, including two hulls from Haven. q334 precedes
// the optional citation. The damaged Cape journey remains in system-route.
for(const [root,name,epoch,pulses,kinds] of [
  [dir,'system-views/cape-entry',287196,1316,[0,3]],
  [qa,'q337/from-haven/lunar',289212,1280,[0,2]],
  [qa,'q336/petrel/lunar',289212,1280,[0,2]],
  [qa,'q334/run/lunar',394601,1362,[4,0]]
]){
  const seed=read(root,name)
  const g=cold(seed)
  assert.deepEqual([stage(g),now(g)],[1,epoch])
  pair(seed,epoch)
  boundary(seed,pulses,kinds)
}

// Older, undated free-pin recovery is a separate rule.
{
  const seed=read(dir,'return-pin-0'),g=cold(seed)
  assert.equal(parked(g).report,low)
  manual(seed)
  assert.equal(guided(g,false),low)
  const h=cold(snapshot(g))
  act(h,937)
  assert.equal(stage(h),0)
  assert.equal(stage(cold(snapshot(h))),0)
  console.log('PASS legacy free-pin recovery',hash(snapshot(h)))
}

// Wisp 299 and 625. Inspect the final approach right through the last
// airborne tick. A rounded altitude of 0 m is still not a landing.
for(const pole of ['south','north']){
  const g=cold(read(dir,'wisp-'+pole+'-flare'))
  assert.deepEqual([stage(g),tick(g)],[1,11371])
  let final
  for(let i=11371;i<=11497;i++){
    assert.deepEqual([stage(g),tick(g)],[1,i])
    final=draw(g)
    assert.doesNotMatch(final,lift)
    if(i<11497)g.update(0)
  }
  assert.match(final,/ALT M 0/)
  const h=cold(snapshot(g))
  assert.doesNotMatch(draw(h),lift)
  const expected=read(dir,'wisp-'+pole)
  for(const ship of [g,h]){
    ship.update(0)
    assert.deepEqual([stage(ship),tick(ship)],[3,11498])
    assert.ok(expected.equals(snapshot(ship)))
    assert.equal(advice(ship),ok+144)
  }
  assert.equal(advice(cold(expected)),ok+144)
  manual(expected)
  assert.equal(guided(h,true),ok+144)
  console.log('PASS polar',pole,'hidden F11371..11497, first F11498',ok+144,'lift m/s',fuel(g)-fuel(h))
}
