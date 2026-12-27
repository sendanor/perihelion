// MAP02: replan from the actual held orbital position after a physical ascent.
// Existing Wisp touchdown fixtures were produced by actual guided flights.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
import {flight,stage,tick,automatic} from './lander-state.mjs'
const module=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const fixtures=process.env.FLIGHT_FIXTURES||'build'
let g
const pin=()=>[...new Float64Array(g.memory.buffer,7338960,3)]
const pose=()=>[...flight(g).slice(0,6)]
const reserve=()=>flight(g)[12]
const target=()=>[...flight(g).slice(6,9)]
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))
const subship=()=>{const p=pose().slice(0,3),r=Math.hypot(...p);return p.map(x=>10000*x/r)}
function restore(bytes,touch=0){g=new WebAssembly.Instance(module).exports;g.hd.value=1;g.touchUI.value=touch;continueSave(g,bytes);assert.deepEqual(snapshot(g),new Uint8Array(bytes))}
function frame(){const before=snapshot(g);g.frame(1000);assert.deepEqual(snapshot(g),before,'render changed save');return textRuns(g).join(' ')}
function act(id){frame();assert.ok(actionIds(g).includes(id),`missing ${id}: scene ${g.scene.value} ${actionIds(g)}`);g.touch_action(g.scene.value,id)}
function until(done,max){let n=0;while(!done()&&n++<max)g.update(0);assert.ok(done(),`flight failed: ${stage(g)},${tick(g)},${reserve()} ${frame()}`)}
function noAuthority(){assert.deepEqual([g.tower_target(),g.tower_below(),g.tower_permit(),g.tower_wait(),g.tower_breach(),g.wing_zone()],[0,0,0,0,0,0]);assert.equal(g.system_id(),3)}
function newChart(expected){act(937);assert.equal(g.scene.value,48);assert.equal(stage(g),4);assert.match(frame(),/FREE PIN/);assert.match(frame(),/BODY XYZ M/);assert.match(frame(),/BACK TO ORBIT/);assert.deepEqual(snapshot(g),expected);assert.ok(distance(pin(),subship())<1e-8,'pin is not actual radial point');assert.ok(Math.abs(Math.hypot(...pin())-10000)<1e-8);const b=new Float64Array(g.memory.buffer,7339000,9),p=pin();const depth=b[6]*p[0]-b[7]*p[1]+b[8]*p[2];assert.ok(Math.abs(depth-10000)<1e-8,'chart does not face actual ship nadir');assert.ok([7,8,9,10,11].every(n=>new Uint32Array(g.memory.buffer,65536,640*360)[170*640+154+n]===0xffb7f972),'nadir mark not visible at map center');assert.ok(![931,932,933,994,995,1203,1206,1207,1182].some(x=>actionIds(g).includes(x)),'Wisp chart inherited home permissions/targets');noAuthority()}
let autoCompleted=0
for(const [name,touch] of [['wisp-north',0],['wisp-south',1],['wisp-far',0],['wisp-plus-x',1]]){
  restore(readFileSync(`${fixtures}/${name}.sav`),touch);assert.equal(stage(g),3);const contact=pose().slice(0,3),beforeReserve=reserve();act(936);assert.equal(stage(g),2);until(()=>stage(g)!==2,10000);assert.equal(stage(g),4);assert.ok(reserve()<beforeReserve);assert.ok(distance(pose().slice(0,3),contact)>1000,'no physical ascent');
  const held=snapshot(g),heldPose=pose(),heldReserve=reserve(),heldTick=tick(g),heldTarget=target();
  assert.match(frame(),/ORBIT HELD/);assert.match(frame(),/LANDING MAP/);newChart(held);const below=pin();const hasAuto=actionIds(g).includes(1201)
  if(name==='wisp-north'||name==='wisp-south'){
    assert.equal(hasAuto,false)
    assert.match(frame(),/NOT ENOUGH FUEL FOR AUTO LAND/)
    assert.equal(reserve(),heldReserve)
  }
  console.log(`${name}: reserve ${heldReserve.toFixed(2)}, nadir ${below.map(x=>x.toFixed(2))}, ${hasAuto?'guided descent offered':'guided descent unavailable'}`);
  for(let n=0;n<120;n++)g.update(0);assert.deepEqual(snapshot(g),held,'preview consumes time/fuel');
  // Drag / rotate and pick a genuinely different body point. The map is
  // not a landing transaction. Reject a held touch from the previous quote.
  const old=g.site_epoch.value;g.key(27);frame();g.pointer(154,170,1);g.pointer(154,170,2);frame();assert.ok(distance(pin(),below)>1000);assert.deepEqual(snapshot(g),held);g.site_touch(48,1201,old);assert.equal(g.scene.value,48);assert.deepEqual(snapshot(g),held);
  if(touch)act(1204);else g.key(2);assert.equal(g.scene.value,49);assert.equal(stage(g),4);assert.deepEqual(snapshot(g),held,'cancel did not return to exact held orbit');
  // Cold restore has no transient chart and no new fuel. Reopen to exact
  // same physical point, then explicitly commit only the target/control.
  restore(held,touch);newChart(held);assert.deepEqual(pin(),below);
  const guided=actionIds(g).includes(1201);if(guided&&name==='wisp-far'){
    // A real neighbouring surface point, chosen from the centered chart.
    g.pointer(164,170,1);g.pointer(164,170,2);const report=frame(),chosen=pin();
    assert.ok(distance(chosen,below)>250);assert.ok(actionIds(g).includes(1201));assert.match(report,/AUTO LIFT \/ NOT ENOUGH FUEL/);assert.deepEqual(snapshot(g),held);
    act(1201);assert.equal(stage(g),1);assert.equal(g.scene.value,49);assert.deepEqual(pose(),heldPose);assert.equal(reserve(),heldReserve);assert.equal(tick(g),heldTick);assert.deepEqual(target(),chosen);noAuthority();
    const departure=snapshot(g);g.update(0);assert.ok(tick(g)>heldTick);assert.notDeepEqual(pose(),heldPose);restore(departure,touch);
    until(()=>stage(g)!==1,80000);assert.equal(stage(g),3,'guided second physical descent did not complete');assert.ok(distance(pose().slice(0,3),chosen)<16);assert.ok(reserve()<heldReserve);noAuthority();autoCompleted++;
    console.log(`PASS second real Wisp landing after orbit: tick ${tick(g)}, selected ${distance(chosen,below).toFixed(2)}m from nadir, target error ${distance(pose().slice(0,3),chosen).toFixed(3)}m, reserve ${reserve().toFixed(2)}`);
  }else{
    act(1202);assert.equal(stage(g),1);assert.equal(g.scene.value,49);assert.equal(automatic(g),0);assert.deepEqual(pose(),heldPose);assert.equal(reserve(),heldReserve);assert.equal(tick(g),heldTick);assert.deepEqual(target(),below);assert.notDeepEqual(target(),heldTarget);noAuthority();
    g.update(0);assert.ok(tick(g)>heldTick);assert.notDeepEqual(pose(),heldPose);act(936);assert.deepEqual(target(),below); // explicit abort does not change target
  }
}
assert.equal(autoCompleted,1,'expected one real completed second guided landing');
console.log('PASS both hemispheres, actual nadir, rotated alternate point, stale touch, cancellation, cold restore, manual/assisted no reset and same physical Wisp orbit');
