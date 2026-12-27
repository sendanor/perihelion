// A real home cargo route through its entry UI. No fixture or editable ship
// state: travel from first Haven berth to Kestrel, cancel a freight offer,
// explicitly undock, turn the ship under player input, then fly to Haven.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {snapshot,continueSave,actionIds,textRuns} from './game-io.mjs'
const wasm=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const instance=()=>new WebAssembly.Instance(wasm).exports
let g=instance(), v=()=>new DataView(g.memory.buffer)
const word=p=>v().getUint32(p,true), real=p=>v().getFloat64(p,true)
const pos=()=>[64,72,148].map(real), motion=()=>[64,72,148,80,88,156].map(real)
const attitude=()=>[96,164,168].map(word), economy=()=>[word(52),word(56),word(60),g.funds(),word(3468)]
const save=()=>snapshot(g), tick=(n,mask=0)=>{while(n-->0)g.update(mask)}
function frame(){const before=save();g.frame(1000);assert.deepEqual(save(),before,'presentation modified save')}
function act(id){frame();assert.ok(actionIds(g).includes(id),`missing ${id}: ${actionIds(g)}`);g.touch_action(g.scene.value,id)}
function view(){frame();return [...new Float64Array(g.memory.buffer,20000,12)]}
function pilotView(){assert.deepEqual(view().slice(9),pos(),'camera is not at actual ship position');return view()}
function restored(bytes){const touch=g.touchUI.value;g=instance();g.hd.value=1;g.touchUI.value=touch;continueSave(g,bytes);assert.deepEqual(save(),bytes,'cold Continue changed packed state')}
function flyGuided(port){g.key(7);for(let n=0;n<8500 && word(44)!==port;n++)g.update(0);assert.equal(word(44),port)}
for(const founder of [0,1]){
  g=instance();g.hd.value=1;g.touchUI.value=founder;g.boot(0);act(2);act(50+founder)
  const firstView=pilotView(), firstPos=motion(), firstTick=word(0)
  act(15);assert.equal(word(40),1);assert.deepEqual(economy().slice(0,3),[5,0,0]);assert.deepEqual(motion(),firstPos);assert.equal(word(0),firstTick);assert.deepEqual(pilotView(),firstView)
  act(15);assert.equal(word(44),1);assert.equal(word(40),2);assert.equal(word(0),firstTick);assert.deepEqual(motion(),firstPos);assert.deepEqual(pilotView(),firstView)
  flyGuided(2);assert.equal(word(40),2);assert.deepEqual(pos(),[5600,0,0]);pilotView()
  act(15);tick(180);assert.equal(word(40),4);assert.deepEqual(economy().slice(0,3),[0,0,5]);const parked=save(), pose=pilotView(), money=economy(), departureTick=word(0), yaw=attitude()
  // Exterior camera is only an explicit Photo view and never moves the ship.
  g.key(20);assert.equal(g.scene.value,47);assert.notDeepEqual(view().slice(9),pos());assert.deepEqual(save(),parked);g.key(2);assert.equal(g.scene.value,1);assert.deepEqual(pilotView(),pose)
  act(15);assert.equal(g.scene.value,10);act(53);assert.equal(g.scene.value,10);assert.deepEqual(save(),parked,'route selection modified save');g.touch_action(10,84);assert.deepEqual(save(),parked,'stale launch before confirmation frame');frame();assert.deepEqual(actionIds(g),[64,84]);assert.ok(textRuns(g).includes('DOCKED AT KESTREL MILL.'));tick(120,255);assert.deepEqual(save(),parked,'selection consumed flight time or motion')
  g.key(1);assert.equal(g.scene.value,10);frame();assert.ok(actionIds(g).includes(53),'default confirmation action must cancel');assert.deepEqual(save(),parked)
  act(53);g.key(2);assert.equal(g.scene.value,1);assert.deepEqual(pilotView(),pose);assert.deepEqual(save(),parked,'Escape confirmation changed berth')
  act(15);act(53);restored(parked);assert.equal(g.scene.value,1);assert.deepEqual(pilotView(),pose);act(15);act(53);act(84)
  assert.equal(g.scene.value,1);assert.equal(word(44),3);assert.equal(g.course_port(),3);assert.equal(word(0),departureTick);assert.deepEqual(motion().slice(0,3),[5600,0,0]);assert.equal(g.speed(),0);assert.equal(g.range(),5600);assert.deepEqual(attitude(),yaw,'launch turned ship instantly');assert.deepEqual(pilotView(),pose,'launch cut camera');assert.deepEqual(economy(),money)
  const launchLabels=textRuns(g);assert.ok(launchLabels.includes('HAVEN STATION')&&launchLabels.includes('PORT AFT'),'selected station and behind direction are visible');assert.ok(actionIds(g).includes(16),'explicit guidance remains available')
  restored(save());assert.equal(word(44),3);assert.equal(g.course_port(),3);assert.deepEqual(pilotView(),pose)
  tick(60);assert.equal(g.speed(),0);assert.deepEqual(pos(),[5600,0,0]);assert.deepEqual(attitude(),yaw);assert.equal(g.range(),5600);assert.deepEqual(pilotView(),pose)
  // First explicit turn is physical, at constant position. The held control
  // rotates the ship a little on each tick, not on selecting the route.
  tick(1,1);assert.notDeepEqual(pilotView().slice(0,9),pose.slice(0,9));assert.deepEqual(pos(),[5600,0,0])
  // Use the ordinary analog steering control for the fine final bearing.
  // Read only the saved yaw instrument/residual; do not write ship memory.
  const bearing=()=>word(96)*1024+v().getInt32(3000,true)
  const error=()=>((180*1024-bearing()+552960)%368640)-184320
  for(let n=0;n<640;n++){
    const delta=error(), rate=v().getInt32(3004,true)
    if(Math.abs(delta)<=4&&rate===0)break
    const target=Math.min(1536,Math.max(1,Math.floor(Math.abs(delta)/8)))
    const dx=Math.abs(delta)<=4?0:Math.sign(delta)*Math.max(6,4+Math.round(56*Math.sqrt(target/1536)))
    g.touch_stick(dx,0);tick(1)
  }
  g.touch_stick(0,0);tick(12)
  assert.ok(Math.abs(error())<=6,`manual turn ended at ${bearing()/1024}`);assert.equal(g.speed(),0);assert.deepEqual(pos(),[5600,0,0]);const aft=pilotView();assert.notDeepEqual(aft,pose)
  tick(60,4);assert.ok(g.speed()>0&&pos()[0]<5600);assert.equal(word(48),0,'manual launch enabled guidance');const open=pos()[0];assert.notDeepEqual(pilotView(),aft)
  // Complete one return with explicit guidance after a self-flown departure;
  // the other run coasts and brakes manually into the physical dock envelope.
  if(founder===0){flyGuided(0)}else{
    let last=pos()[0], passed=0
    for(let n=0;n<12000&&!g.dock_ready();n++){
      const target=Math.min(100,Math.sqrt(4*Math.max(0,g.range()-8)))
      const mask=g.speed()>target+.04?8:g.speed()<target-.1?4:0
      g.update(mask);assert.ok(pos()[0]<=last+1e-6,'manual pilot passed or reversed target');last=pos()[0]
      if(n%360===0){pilotView();passed++}
    }
    assert.ok(passed>5);assert.equal(g.dock_ready(),1,`manual docking not ready: ${g.range()}m, ${g.speed()}m/s`);assert.equal(word(48),0)
    assert.equal(g.berth_status(),4,'ordinary confirmed freight has its scheduled berth');act(15);assert.equal(word(44),0)
  }
  assert.ok(open<5600);assert.deepEqual(pos(),[0,0,0]);assert.equal(g.speed(),0);pilotView();assert.equal(word(40),4);assert.deepEqual(economy().slice(0,3),[0,0,5]);assert.ok(g.funds()>money[3],'no freight payment at Haven');const home=save();restored(home);assert.deepEqual(pos(),[0,0,0]);assert.deepEqual(save(),home)
  console.log(`PASS founder ${founder}: cargo, route/cancel, pilot pose, ${founder?'manual cruise/brake and dock':'manual turn/launch then explicit guidance'}, freight paid at Haven`)
}

// The journal can also offer freight after returning from Echo. Keep that
// existing route eligible; the sector-to-sector world transform remains open.
g=instance();g.hd.value=1;g.boot(0);act(2);act(50);act(15);act(15);flyGuided(2);act(15);tick(180)
act(15);act(54);act(84);assert.equal(word(2600),1);flyGuided(0);act(15);act(60);act(84);flyGuided(2)
assert.equal(word(2600),1);const echoReturn=save(), echoPose=motion(), echoYaw=attitude(), echoTick=word(0)
act(15);act(53);assert.deepEqual(save(),echoReturn);assert.equal(word(2600),1)
act(64);assert.deepEqual(save(),echoReturn);act(53);act(84)
assert.equal(word(2600),0);assert.deepEqual(motion(),echoPose);assert.deepEqual(attitude(),echoYaw);assert.equal(word(0),echoTick);assert.equal(g.course_port(),3)
flyGuided(0);assert.equal(word(44),0);console.log('PASS existing Kestrel freight offer after Echo remains selectable and separately launchable (world transform still open)')

// Prove that a single click at either old list row never confirms a
// departure. Confirm by pointer, reload under guidance and check each
// flight tick until a real, scheduled capture. No clock or pose injection.
for(const founder of [0,1]){
  g=instance();g.hd.value=1;g.boot(0)
  act(2);act(50+founder);act(15);act(15);flyGuided(2);act(15);tick(180)
  const berth=save(), cash=g.funds()
  act(15)
  const click=y=>{frame();g.pointer(442,y,1);g.pointer(442,y,2);frame()}
  click(220)
  for(const y of [220,248]){
    click(y)
    assert.deepEqual(actionIds(g),[64,84])
    assert.deepEqual(save(),berth)
  }
  click(276)
  assert.equal(word(44),3)
  assert.equal(word(2664),1)
  assert.equal(g.berth_status(),4)
  assert.equal(word(48),0)
  assert.ok(textRuns(g).some(line=>line.startsWith('AT KESTREL')))
  const launch=save()
  g.key(1) // Dock is still 5600 m away.
  assert.deepEqual(save(),launch)
  const start=word(0)
  g.key(7)
  assert.equal(word(48),2)
  let coast,arrival
  for(let n=1;n<6500;n++){
    const [x,y,z,vx]=motion()
    assert.equal(word(44),3)
    assert.equal(word(2700),0)
    assert.equal(g.funds(),cash)
    g.update(0)
    assert.equal(word(0),start+n)
    if(word(44)===0){
      assert.ok(Math.hypot(x,y,z)<=12.1 && Math.abs(vx)<=2.11)
      arrival=save()
      break
    }
    const [nextX,nextY,nextZ,nextV]=motion()
    assert.ok(nextX<=x && Math.abs(nextX-x-(vx+nextV)/120)<1e-8)
    assert.equal(Math.hypot(nextY,nextZ),0)
    if(n===1){
      assert.ok(word(96)===0 || word(96)===359,'guidance must turn over time')
      assert.notEqual(v().getInt32(3000,true),0)
    }
    if(n===2048){
      assert.ok(nextX>1500 && nextX<4000)
      pilotView()
      coast=save()
    }
  }
  assert.ok(arrival && coast)
  assert.equal(g.funds(),cash+3)
  assert.equal(word(2700),1)
  const end=word(0)
  restored(coast)
  tick(end-word(0))
  assert.deepEqual(save(),arrival)
  restored(arrival)
  const atHome=pilotView()
  act(15);act(60);act(84)
  assert.deepEqual(pilotView(),atHome)
  assert.equal(word(48),0)
  assert.deepEqual(pos(),[0,0,0])
  assert.equal(g.funds(),cash+3)
  console.log('PASS founder',founder,'scheduled return in',end-start,'ticks, cold mid-flight, one receipt and continuous next launch')
}
