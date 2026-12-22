// Run node tests/landing.mjs --fixtures first for a real Kestrel berth.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {actionIds,continueSave,importSave,snapshot} from './game-io.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const berth=readFileSync('build/land-berth.sav')
const charts=[[17,124,239],[23,151,157],[48,203,209]]
for(const touch of [0,1])for(const [scene,sx,sy] of charts){
  let g,mem
  const bytes=(p,n)=>Buffer.from(new Uint8Array(mem,p,n))
  const word=p=>new DataView(mem).getUint32(p,true)
  const frame=(tick=160)=>g.frame(tick)
  const text=(chart=false)=>Array.from({length:g.runsDrawn.value},(_,i)=>{
    const p=5308416+128*i
    if(chart&&(word(p)>=305||word(p+4)>=285))return ""
    return bytes(p+16,new Uint8Array(mem)[p+14]).toString()
  }).join(' ')
  const act=id=>{
    frame()
    assert(actionIds(g).includes(id),'Missing action '+id)
    g.touch_action(g.scene.value,id)
  }
  function open(){
    g=new WebAssembly.Instance(code).exports
    mem=g.memory.buffer
    continueSave(g,berth)
    g.hd.value=1
    g.touchUI.value=touch
    g.key(19)
    act(scene===23?108:101)
    if(scene===48)act(930)
    assert.equal(g.scene.value,scene)
    frame()
  }
  const image=()=>Buffer.concat(Array.from({length:124},(_,i)=>bytes(65536+4*(640*(100+i)+93),124*4)))
  const camera=()=>bytes(20000,96)
  const point=(x,y,state)=>g.pointer(x,y,state)
  const tap=(x,y)=>{point(x,y,1);point(x,y,2);frame()}
  const turn=(key,n=1)=>{while(n-->0)g.key(key);frame()}
  open()
  if(scene===48)assert.match(text(true),/COAST.*CAPE/)
  const front=image(),before=snapshot(g),eye=camera()
  function unchanged(){
    assert.equal(g.scene.value,scene)
    assert.deepEqual(snapshot(g),before)
    assert.deepEqual(camera(),eye)
    if(scene===48)assert.match(text(),/MANUAL.*COAST/)
  }
  if(!touch)assert.match(text(),/DRAG OR ARROWS/)
  point(sx,sy,1)
  frame()
  unchanged()
  point(95,124,0)
  frame()
  assert(!image().equals(front),'diagonal drag')
  unchanged()
  // Secondary touches must not activate a launch or a purchase.
  g.touch_action(scene,scene===17?114:scene===23?285:931)
  point(95,124,2)
  frame()
  unchanged()
  turn(17)
  assert(front.equals(image()),'reset')
  point(sx,sy,1)
  point(sx+3,sy-2,0)
  point(sx,sy,3)
  point(sx,sy,2)
  frame()
  unchanged()
  point(sx,sy,1)
  point(sx+36,sy,0)
  point(sx,sy,2)
  frame()
  unchanged()
  // A large displacement delivered only on release cannot become a tap.
  point(sx,sy,1)
  point(227,328,2)
  frame()
  unchanged()
  turn(17)
  turn(27,4)
  const back=image()
  assert(!front.equals(back),'rear hemisphere')
  if(scene===17)assert.deepEqual(actionIds(g).filter(x=>x>=111&&x<=113),[])
  if(scene===48)assert.doesNotMatch(text(true),/CAPE|COAST/)
  tap(sx,sy)
  unchanged()
  turn(27,4)
  assert(front.equals(image()),'full turn')
  turn(28,2)
  const pole=image()
  turn(29,4)
  assert(!image().equals(pole)&&!pole.equals(back)&&!pole.equals(front),'both poles')
  turn(28,2)
  assert(front.equals(image()),'pole round trip')
  unchanged()
  // Save promotion while a gesture is held must drop the old hit list.
  point(sx,sy,1)
  assert.equal(importSave(g,before),1)
  point(sx,sy,2)
  frame()
  unchanged()
  turn(26,3)
  open()
  assert(front.equals(image()),'restore returns to default camera')
  if(scene===17){
    // Coast is (0,45,sqrt(116²-45²)) relative to the centre.
    turn(27)
    const x=164+Math.round(Math.sqrt((116**2-45**2)/2))
    tap(x,217)
    assert.equal(word(3264),1)
    turn(17)
    tap(191,63)
    assert.equal(word(3264),2)
    tap(124,239)
    assert.equal(word(3264),1)
    turn(27)
    act(930)
    act(940)
    frame()
    assert.equal(g.scene.value,17)
    tap(191,63)
    assert.equal(word(3264),2,'chart switch invalidates shared texture and picks')
  }else if(scene===48){
    // At -15° around screen down both sites are still in the visible cap.
    point(154,170,1)
    point(139,170,0)
    point(139,170,2)
    frame()
    const a=-15*Math.PI/180,z=Math.sqrt(10000**2-1500**2-1200**2)
    const f=87/(12500-(z*Math.cos(a)-1500*Math.sin(a)))
    tap(154+Math.round(f*(1500*Math.cos(a)+z*Math.sin(a))),170+Math.round(f*1200))
    assert.match(text(),/MANUAL.*CAPE/)
    assert.deepEqual(snapshot(g),before)
    // A rotated-out Cape stays hidden while the preview remains selected.
    turn(17)
    turn(27,4)
    tap(156,168)
    assert.match(text(),/MANUAL.*CAPE/)
    turn(17)
    tap(90,168)
    unchanged()
  }else{
    turn(26)
    act(281)
    frame()
    const tern=image()
    turn(17)
    assert(tern.equals(image())&&!front.equals(tern),'new world resets orientation')
    act(280)
    turn(27)
    const pell=image()
    frame(90160)
    assert(!pell.equals(image()),'weather still advances')
  }
}
console.log('PASS three survey cameras, pole crossings, projected taps, drag cancellation, occlusion and cold restore')
