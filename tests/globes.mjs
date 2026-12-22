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
  // Read only labels actually drawn. Every centre must resolve to its own
  // preview, even when two projected sites nearly coincide at the limb.
  function labels(){
    const boxes=[]
    if(scene===17){
      for(const [i,id] of actionIds(g).entries()){
        if(id<110||id>113)continue
        const p=10000+20*i
        boxes.push([word(p),word(p+4),word(p+8),word(p+12),id])
      }
    }else{
      for(let i=0;i<g.runsDrawn.value;i++){
        const p=5308416+128*i
        const label=bytes(p+16,new Uint8Array(mem)[p+14]).toString()
        if(word(p)<305 && word(p+4)<294 && ['CAPE','COAST'].includes(label))
          boxes.push([word(p)-13,word(p+4)-6,56,19,label==='CAPE'?995:994])
      }
    }
    for(const [i,[x,y,w,h,id]] of boxes.entries()){
      for(const [u,v,a,b] of boxes.slice(0,i)){
        assert(x+w<=u||u+a<=x||y+h<=v||v+b<=y,'overlapping labels '+JSON.stringify(boxes))
      }
      // The centre of every rendered pin must stay clear of all the labels.
      for(let j=0;j<boxes.length;j++){
        const p=7339144+j*20
        const mx=word(p+4),my=word(p+8)
        const r=scene===17?11:16
        assert(mx+r<x||mx-r>=x+w||my+r<y||my-r>=y+h,'covered pin '+word(p))
        if(scene===17)assert(my-r>=42&&my+r<=303,'survey cross inside map')
        assert(x>=0&&x+w<=305&&y>=40&&y+h<=294,'clipped label '+id)
      }
      const cx=x+(w>>1),cy=y+(h>>1)
      point(cx,cy,1)
      point(cx,cy,2)
      frame()
      const chosen=snapshot(g)
      const samePreview=()=>{
        assert.equal(g.scene.value,scene)
        if(scene===17)assert.equal(g.site(),id-110,'label '+id+' at '+cx+','+cy)
        else assert.match(text(),id===994?/MANUAL.*COAST/:/MANUAL.*CAPE/)
      }
      samePreview()
      // The focused action follows the visible slot. Sites on the far
      // hemisphere have no slot and must not shift Enter onto a purchase.
      g.key(1)
      frame()
      samePreview()
      assert.deepEqual(snapshot(g),chosen,'Enter changed the selected site or spent resources')
    }
    return boxes.length
  }
  if(scene!==23){
    g.key(17);g.key(27);g.key(29);g.key(29);frame()
    labels()
    const pose=(dx,dy)=>{
      g.key(17)
      point(155,160,1)
      point(155+dx,160+dy,0)
      point(155+dx,160+dy,2)
      frame()
      return labels()
    }
    pose(70,90)
    pose(15,9)
    pose(-12,7)
    if(process.argv.includes('--sweep')){
      let clicks=0
      for(let dx=-90;dx<=90;dx+=10)for(let dy=-90;dy<=90;dy+=10)clicks+=pose(dx,dy)
      console.log('PASS 361 chart orientations',scene,'touch',touch,clicks,'label centres')
    }
    open()
  }
  if(scene===17){
    // With Coast hidden, the third visible action is a paid lift.
    // Focus on Ridge must not advance into it, even with ample funds.
    for(const id of [111,114,115,115])act(id)
    assert.deepEqual([g.funds(),g.ore()],[5,24])
    turn(17);turn(27);turn(29,2)
    tap(271,219)
    assert.equal(g.site(),3)
    const ridge=snapshot(g)
    g.key(1);frame()
    assert.equal(g.funds(),5)
    assert.deepEqual(snapshot(g),ridge)
    act(114)
    assert.equal(g.funds(),1,'only Build Lift buys the lift')
    open()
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
    // The lower edge must not hit a partly overlapping path or silent launch.
    point(touch?210:154,touch?295:285,1)
    point(122,156,0)
    point(122,156,2)
    frame()
    unchanged()
    turn(17)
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
    tap(417,59) // Tern is an ordinary menu control outside the chart.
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

// Force opposite readings on a small patch and the rest of the tile. The
// intended face must win both on the visible map and at actual ground contact.
// The first four directions would all stretch an XY-only texture at the limb.
// The last two sample unchanged polar caps at equal x,y on the two sides.
const q=Math.SQRT1_2
for(const [x,y,z,axis,steps,tx,ty] of [
  [1,0,0,26,2,91,0],[-1,0,0,27,2,-37,0],
  [0,1,0,29,2,0,45],[0,-1,0,28,2,0,-83],
  [q,0,q,26,1,442,0],[q,0,-q,26,3,442,0]
])for(const dry of [true,false]){
  const g=new WebAssembly.Instance(code).exports
  const mem=g.memory.buffer
  continueSave(g,berth)
  g.key(19)
  for(const id of [101,930]){g.frame(0);g.touch_action(g.scene.value,id)}
  g.frame(0)
  const tile=new Uint8Array(mem,7160000,65536)
  tile.fill(dry?50:210)
  for(let i=tx-2;i<=tx+2;i++)for(let j=ty-2;j<=ty+2;j++){
    tile[(i&255)+256*(j&255)]=dry?210:50
  }
  for(let i=0;i<steps;i++)g.key(axis)
  g.frame(0)
  const [red,,blue]=new Uint8Array(mem,4980736+4*(260*129+130),4)
  assert.equal(red>blue,dry,'chart centre at '+[x,y,z])
  g.touch_action(g.scene.value,933)
  assert.equal(g.scene.value,49)
  g.manual()
  new Float64Array(mem,7102304,6).set([10000.001*x,10000.001*y,10000.001*z,-.8*x,-.8*y,-.8*z])
  g.update(0)
  assert.equal(new Uint8Array(mem)[7102420],1,'soft contact')
  assert.equal(new Uint8Array(mem)[7102424],dry?3:5,'landing gear at '+[x,y,z])
}
console.log('PASS matching map and contact on four equatorial faces and two polar caps, wet and dry')
