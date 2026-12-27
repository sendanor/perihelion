// Real campaign inputs only. Verify each ordinary story departure previews
// the route without leaving the berth, then launches through a fresh action.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {snapshot,continueSave,actionIds,textRuns} from './game-io.mjs'
const wasm=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const instance=()=>new WebAssembly.Instance(wasm).exports
let g=instance()
const v=()=>new DataView(g.memory.buffer), word=p=>v().getUint32(p,true), real=p=>v().getFloat64(p,true)
const pos=()=>[64,72,148].map(real), motion=()=>[64,72,148,80,88,156].map(real)
const attitude=()=>[96,164,168].map(word), economy=()=>[word(52),word(56),word(60),g.funds(),word(3468),word(2664),word(2700)]
const save=()=>snapshot(g), tick=(n,mask=0)=>{while(n-->0)g.update(mask)}
function frame(){const before=save();g.frame(1000);assert.deepEqual(save(),before,'presentation modified save')}
function act(id){frame();assert.ok(actionIds(g).includes(id),`missing ${id}: ${actionIds(g)}, scene ${g.scene.value}`);g.touch_action(g.scene.value,id)}
function view(){frame();return [...new Float64Array(g.memory.buffer,20000,12)]}
function pilotView(){const pose=view();assert.deepEqual(pose.slice(9),pos(),'camera is not at actual ship position');return pose}
function cold(bytes){const touch=g.touchUI.value;g=instance();g.hd.value=1;g.touchUI.value=touch;continueSave(g,bytes);assert.deepEqual(save(),bytes,'cold Continue changed packed state')}
function settleFirstCargo(founder){g=instance();g.hd.value=1;g.touchUI.value=founder;g.boot(0);act(2);act(50+founder);act(15);act(15);flyGuided(2);act(15);tick(180);assert.equal(word(40),4);assert.deepEqual(pos(),[5600,0,0])}
function flyGuided(port){const start=word(0), from=pos()[0];g.key(7);assert.equal(word(48),2);let midway=false
  for(let n=0;n<8500&&word(44)!==port;n++){
    const [x,y,z,vx,vy,vz]=motion();g.update(0)
    if(word(44)===port){assert.ok(Math.hypot(x-(port?5600:0),y,z)<=12.1&&Math.hypot(vx,vy,vz)<=2.11);break}
    assert.ok(Math.abs(pos()[0]-x-(vx+motion()[3])/120)<1e-8,'guide advanced nonphysically')
    if(n===2000){assert.notEqual(pos()[0],from);pilotView();midway=true}
  }
  assert.ok(midway);assert.equal(word(44),port);assert.deepEqual(pos(),[port?5600:0,0,0]);assert.ok(word(0)>start+3000);pilotView()
}
function pointerAt(id){frame();const index=actionIds(g).indexOf(id);assert.ok(index>=0);const p=10000+20*index;return [word(p)+Math.floor(word(p+8)/2),word(p+4)+Math.floor(word(p+12)/2)]}
function click(x,y){g.pointer(x,y,1);g.pointer(x,y,2);frame()}
function preview(id,origin,destination,newSector){
  const parked=save(), pose=pilotView(), oldMotion=motion(), oldYaw=attitude(), oldTime=word(0), money=economy(), oldSector=word(2600), oldPort=word(44)
  if(process.argv.includes('--fixtures'))writeFileSync('build/corridor-'+id+'-'+oldSector+'.sav',parked)
  // Photo is explicitly outside the same stationary ship, including Echo and Lyra.
  g.key(20);assert.equal(g.scene.value,47);assert.notDeepEqual(view().slice(9),pos());assert.deepEqual(save(),parked);g.key(2);assert.equal(g.scene.value,1);assert.deepEqual(pilotView(),pose)
  act(15);assert.equal(g.scene.value,10)
  const at=pointerAt(id)
  click(...at);assert.equal(g.scene.value,10);assert.deepEqual(save(),parked);assert.deepEqual(actionIds(g),[64,84]);assert.ok(textRuns(g).includes(origin))
  // Repeating the old row may cancel, but must never trigger the fourth-row confirmation.
  click(...at);assert.equal(g.scene.value,10);assert.deepEqual(save(),parked);assert.equal(word(44),oldPort)
  if(!actionIds(g).includes(84))act(id)
  frame();assert.deepEqual(actionIds(g),[64,84]);g.key(1);frame();assert.ok(actionIds(g).includes(id),'default Enter did not cancel');assert.deepEqual(save(),parked)
  act(id);g.touch_action(10,84);assert.deepEqual(save(),parked,'stale confirm before redraw');frame();assert.deepEqual(actionIds(g),[64,84]);tick(120,255);assert.deepEqual(save(),parked,'preview advanced clock or ship')
  g.key(2);assert.equal(g.scene.value,1);assert.deepEqual(pilotView(),pose);assert.deepEqual(save(),parked)
  act(15);act(id);cold(save());assert.equal(g.scene.value,1);assert.deepEqual(pilotView(),pose);assert.deepEqual(save(),parked)
  act(15);act(id);act(84);assert.equal(g.scene.value,1);assert.equal(word(44),oldPort+1);assert.equal(word(2600),newSector)
  assert.deepEqual(motion(),oldMotion);assert.equal(word(0),oldTime);assert.deepEqual(attitude(),oldYaw);assert.deepEqual(pilotView(),pose,'local pilot camera cut on launch');assert.equal(g.speed(),0);assert.equal(g.range(),5600);assert.equal(word(48),0)
  assert.deepEqual(economy(),money,'ordinary unpaid route changed freight or credits');assert.ok(textRuns(g).includes(destination));assert.ok(actionIds(g).includes(16));assert.ok(textRuns(g).includes('PORT AFT') || oldYaw[0]===(oldPort?180:0),'behind target not indicated')
  // No implicit movement even after returning through the browser-facing save contract.
  cold(save());assert.equal(word(2600),newSector);assert.deepEqual(pilotView(),pose);tick(60);assert.deepEqual(motion(),oldMotion);assert.deepEqual(attitude(),oldYaw);assert.deepEqual(pilotView(),pose)
  console.log('PASS route',id,origin,'→',destination,`sector ${oldSector}→${newSector}`,oldPort,'preview/cancel/stale pointer/cold, local pose and explicit launch')
}
// Manual full travel uses the real steering and acceleration inputs. Read
// instrument/residual to finish the turn accurately, never edit ship state.
function flyManual(port){
  const origin=pos(), heading=port?0:180, start=word(0), bearing=()=>word(96)*1024+v().getInt32(3000,true)
  const error=()=>((heading*1024-bearing()+552960)%368640)-184320
  const pose=pilotView();tick(1,1);assert.notDeepEqual(pilotView().slice(0,9),pose.slice(0,9));assert.deepEqual(pos(),origin)
  for(let n=0;n<640;n++){
    const delta=error(), rate=v().getInt32(3004,true)
    if(Math.abs(delta)<=4&&rate===0)break
    const target=Math.min(1536,Math.max(1,Math.floor(Math.abs(delta)/8)))
    const dx=Math.abs(delta)<=4?0:Math.sign(delta)*Math.max(6,4+Math.round(56*Math.sqrt(target/1536)))
    g.touch_stick(dx,0);tick(1)
  }
  g.touch_stick(0,0);tick(12);assert.ok(Math.abs(error())<=6);assert.deepEqual(pos(),origin);assert.equal(g.speed(),0)
  const dir=port?1:-1;let last=pos()[0], passed=0
  for(let n=0;n<12000&&!g.dock_ready();n++){
    const desired=Math.min(100,Math.sqrt(4*Math.max(0,g.range()-8))), mask=g.speed()>desired+.04?8:g.speed()<desired-.1?4:0
    g.update(mask);assert.ok(dir*(pos()[0]-last)>=-1e-6,'manual pilot passed or reversed target');last=pos()[0]
    if(n%360===0){pilotView();passed++}
  }
  assert.ok(passed>5);assert.equal(g.dock_ready(),1,`manual docking not ready: ${g.range()}m, ${g.speed()}m/s`);assert.equal(word(48),0);assert.ok(word(0)>start+3000)
  act(15);assert.equal(word(44),port);assert.deepEqual(pos(),[port?5600:0,0,0]);pilotView()
}
settleFirstCargo(1)
preview(54,'DOCKED AT KESTREL MILL.','ECHO RELAY',1);flyGuided(0)
preview(60,'DOCKED AT ECHO RELAY.','KESTREL MILL',1);flyManual(2)
// Selecting Echo when Kestrel was reached from Echo stays in the same lane.
preview(54,'DOCKED AT KESTREL MILL.','ECHO RELAY',1);flyGuided(0)
// Reach Lyra via actual story, not forged state. Lark deployment and gate
// crossing retain their pre-existing separate authorized transactions.
act(15);act(55);for(let n=0;n<17;n++)g.key(6);frame();g.key(1)
for(const id of [56,57,59,61])act(id)
flyGuided(2);assert.equal(word(2620),3);act(15);act(65);act(67);tick(422)
assert.equal(word(2600),2);assert.equal(word(2640),12);assert.equal(word(44),0)
preview(68,'DOCKED AT LYRA GATE.','MERIDIAN',2);flyGuided(2);assert.equal(word(2640),12);assert.equal(word(2700),0)
console.log('PASS real Echo story, manual return, Lark and gate crossing, Meridian arrival without new freight')
settleFirstCargo(0);act(15);act(53);act(84);flyGuided(0);assert.equal(word(2700),1)
preview(60,'DOCKED AT HAVEN STATION.','KESTREL MILL',0);flyGuided(2);assert.equal(word(2700),1);console.log('PASS existing home freight then ordinary return, one original receipt')
