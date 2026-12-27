// Invalid local saves are not continued or silently replaced. The native
// warning must be legible above the unchanged offline status in both modes.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {actionIds,importSave,snapshot,textRuns} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const previous=process.env.INVALID_TITLE_CONTROL&&new WebAssembly.Module(readFileSync(process.env.INVALID_TITLE_CONTROL))
const warning='OLD/INVALID SAVE. START A NEW FLIGHT.'
function title(module,valid,hd,offline){const g=new WebAssembly.Instance(module).exports;g.hd.value=hd;g.boot(valid);g.offline(offline);const before=snapshot(g);g.frame(1000);assert.deepEqual(snapshot(g),before);assert.equal(g.request(),0);return g}
function pixels(g){return new Uint32Array(g.memory.buffer,65536,640*360).slice()}
function runs(g){const d=new DataView(g.memory.buffer);return textRuns(g).map((text,i)=>({text,x:d.getInt32(5308416+i*128,true),y:d.getInt32(5308420+i*128,true),scale:d.getUint8(5308428+i*128)}))}
const evidence=process.env.INVALID_TITLE_EVIDENCE;if(evidence)mkdirSync(evidence,{recursive:true})
for(const offline of [0,1]){
  const invalid=title(code,-1,1,offline),valid=title(code,0,1,offline),r=runs(invalid)
  // The phone hides the title canvas. Use the same immutable label in
  // the accessible status row, independently of worker readiness.
  const address=invalid.save_notice(0,0)
  const bytes=new Uint8Array(invalid.memory.buffer)
  assert.equal(new TextDecoder().decode(bytes.subarray(address,bytes.indexOf(0,address))),warning)
  assert.equal(invalid.save_notice(0,5),0)
  assert.equal(valid.save_notice(0,0),0)
  const notice=r.find(x=>x.text===warning),status=r.find(x=>x.text===(offline?'OFFLINE READY':'ONLINE ONLY')),nav=r.find(x=>x.text==='NAVIGATE')
  assert.ok(notice&&status&&nav);assert.ok(notice.y-nav.y>=11&&status.y-notice.y>=11,'title text rows overlap at 2x font size');assert.equal(notice.x,status.x);assert.equal(notice.scale,1)
  assert.ok(!runs(valid).some(x=>x.text===warning));assert.deepEqual(actionIds(invalid),actionIds(valid));assert.ok(!actionIds(invalid).includes(1),'invalid save exposed Continue')
  const classic=title(code,-1,0,offline),clean=title(code,0,0,offline),a=pixels(classic),b=pixels(clean);let changes=0
  for(let i=0;i<a.length;i++)if(a[i]!==b[i]){const y=Math.floor(i/640);assert.ok(y>=319&&y<329,'warning pixels outside its dedicated row');changes++}
  assert.ok(changes>100,'warning missing from classic framebuffer')
  if(previous){
    const oldInvalid=title(previous,-1,0,offline),oldClean=title(previous,0,0,offline),c=pixels(oldInvalid)
    assert.deepEqual(pixels(oldClean),b,'ordinary title changed');assert.deepEqual(snapshot(oldInvalid),snapshot(classic));assert.deepEqual(actionIds(oldInvalid),actionIds(classic));
    for(let i=0;i<a.length;i++)if(a[i]!==c[i]){const y=Math.floor(i/640);assert.ok(y>=319&&y<333,'unrelated title pixel changed')}
    if(evidence)writeFileSync(`${evidence}/before-${offline}.rgba`,Buffer.from(c.buffer));
  }
  if(evidence)writeFileSync(`${evidence}/after-${offline}.rgba`,Buffer.from(a.buffer));
  console.log('PASS invalid title',offline?'offline':'online','warning row',notice.y,'status row',status.y,'native pixels',changes)
}

if(process.env.INVALID_TITLE_SAVE){
  const bytes=new Uint8Array(readFileSync(process.env.INVALID_TITLE_SAVE));
  function continuedTitle(module){const g=new WebAssembly.Instance(module).exports;assert.equal(importSave(g,bytes),1);g.boot(1);g.frame(1000);assert.deepEqual(snapshot(g),bytes);assert.equal(g.request(),0);assert.ok(actionIds(g).includes(1));return g}
  const current=continuedTitle(code);
  if(previous){const before=continuedTitle(previous);assert.deepEqual(pixels(current),pixels(before));assert.deepEqual(actionIds(current),actionIds(before));}
  current.key(1);assert.deepEqual(snapshot(current),bytes,'valid Continue changed save');
  console.log('PASS real valid save title/Continue unchanged');
}
