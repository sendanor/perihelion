// Fly to each pad. Isolate geometry by changing only the completed
// prefix in a disposable rendering copy of the exact same approach.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {actionIds,continueSave,snapshot,textRuns} from './game-io.mjs'
import {flight,stage,tick} from './lander-state.mjs'
const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
function open(bytes){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes)
  g.hd.value=1
  return g
}
function draw(g){
  g.frame(100)
  return new Uint32Array(g.memory.buffer,65536+64*2560,640*224).slice()
}
const diff=(a,b)=>a.reduce((n,c,i)=>n+(c!==b[i]),0)
for(const slot of [0,1]){
  const g=open(readFileSync('build/camp-port.sav'))
  g.key(19)
  for(const id of [101,930,1200,1206+slot,1201]){
    draw(g)
    assert(actionIds(g).includes(id))
    g.touch_action(g.scene.value,id)
  }
  for(const height of process.argv.includes('--fixtures')?[200,30,7,0]:[200,30,0]){
    while(stage(g)===1 && (!height||Math.hypot(...flight(g).slice(0,3))>10000+height)){
      assert(tick(g)<30000)
      g.update(0)
    }
    assert.equal(stage(g),height?1:3)
    const bytes=snapshot(g),copy=open(bytes)
    if(process.argv.includes('--fixtures'))writeFileSync('build/return-'+slot+'-'+height+'.sav',bytes)
    const actual=draw(g)
    const label=slot?'PAD B BUILT 2 OF 2':'PAD A BUILT 1 OF 1'
    const report=textRuns(g).join(' ')
    assert(report.includes(label),report)
    if(height){
      const run=textRuns(g).indexOf('RANGE M')
      assert(run>=0)
      const left=new DataView(g.memory.buffer).getInt32(5308416+128*run,true)-6
      const marker=g.padX.value
      assert(left>=5&&left+88<=635)
      if(height<=30)assert(left>=marker+60||left+88<=marker-60,'range obscures approach')
      else assert.equal(left+44,marker)
      const phone=open(bytes)
      phone.touchUI.value=1
      draw(phone)
      assert(!textRuns(phone).includes('RANGE M'))
      assert.equal(phone.padX.value,marker)
      assert.equal(phone.padMetres.value,g.padMetres.value)
    }
    assert.equal(report.includes('LANDED / SITE WORKS'),!height)
    assert.deepEqual(snapshot(g),bytes)
    assert.deepEqual(draw(copy),actual)
    const mem=new Uint8Array(copy.memory.buffer),done=5460000+slot*512+295
    assert.equal(mem[done],slot+1)
    if(height===30 && process.argv.includes('--flare'))checkFlare(bytes,slot)
    if(height===30 && process.argv.includes('--tall'))checkFlare(bytes,slot,true)
    if(height===30 && process.argv.includes('--tall-cost')){
      const probe=open(bytes),samples=[[],[]]
      probe.touchUI.value=1
      for(let i=-16;i<100;i++)for(const wide of [i&1,1-(i&1)]){
        probe.tall_landing.value=wide
        const start=process.cpuUsage()
        probe.frame(100)
        if(i>=0)samples[wide].push(process.cpuUsage(start).user/1000)
      }
      console.log('Site',slot+1,'standard / tall user CPU p95 ms',samples.map(s=>s.sort((a,b)=>a-b)[94]))
    }
    if(!slot && height===30){
      checkFormations(bytes)
      // Synthetic heights on the same radial line straddle the display threshold.
      const probe=open(bytes),p=new Float64Array(probe.memory.buffer,7102304,3)
      const unit=p.map(v=>v/Math.hypot(...p))
      for(const h of [60.01,59.99,60.01]){
        p.set(unit.map(v=>v*(10000+h)))
        draw(probe)
        const i=textRuns(probe).indexOf('RANGE M')
        assert(i>=0)
        const centre=new DataView(probe.memory.buffer).getInt32(5308416+128*i,true)+38
        assert.equal(Math.abs(centre-probe.padX.value),h<60?104:0)
      }
    }
    if(height===30)checkDiversion(bytes,1-slot)
    if(!slot && !height){
      // Recreate B's old completed F4 lab 3.22 m from A. Only this
      // disposable drawing copy changes. The view must stay unobstructed.
      const legacy=open(bytes),b=new Uint8Array(legacy.memory.buffer,5460512,512)
      b[29]=5
      b[300]=29
      b.fill(3,293,296)
      assert.equal(diff(draw(legacy),actual),0)
      assert.equal(b[295],3)
    }
    mem[done]=1
    const pad=draw(copy)
    mem[done]=0
    const prepaid=draw(copy)
    mem[done-1]=0
    assert.deepEqual(draw(copy),prepaid)
    const visible=diff(pad,prepaid)
    console.log('Site',slot+1,'height',height,'pad pixels',visible,'corridor',diff(actual,pad))
    if(process.argv.includes('--bench')&&slot){
      mem[done-1]=2
      const samples=[[],[]]
      for(let i=0;i<140;i++)for(const built of [i&1,1-(i&1)]){
        mem[done]=2*built
        const start=process.cpuUsage()
        copy.frame(100)
        const ms=process.cpuUsage(start).user/1000
        if(i>=20)samples[built].push(ms)
      }
      console.log(height,'B only toggled, user CPU p95 ms',samples.map(s=>s.sort((a,b)=>a-b)[113]))
    }
    assert(visible>(height===200?100:1000))
    if(slot)assert(diff(actual,pad)>20)
  }
}

// Synthetic final 20 cm after a manual diversion. Position and velocity
// change in the probe, while the actual saved destination stays untouched.
function checkDiversion(bytes,other){
  const source=open(bytes)
  source.manual()
  const pin=new Float64Array(source.memory.buffer,7102512+24*other,3)
  const pose=new Float64Array(source.memory.buffer,7102304,6)
  pose.set(pin.map(v=>v*1.00002))
  pose.set(pin.map(v=>v*(-.6/10000)),3)
  const start=snapshot(source)
  for(const touch of [0,1]){
    const g=open(start)
    g.touchUI.value=touch
    for(let i=0;i<60&&stage(g)===1;i++)g.update(0)
    assert.equal(stage(g),3)
    const landed=snapshot(g),copy=open(landed)
    copy.touchUI.value=touch
    draw(copy)
    const report=textRuns(copy).join(' ')
    const site=other?'PAD B':'PAD A'
    assert(report.includes(site+' BUILT '+(other+1)+' OF '+(other+1)),report)
    assert.match(report,/PIN M 29/)
    assert.deepEqual(snapshot(copy),landed)
    assert(actionIds(copy).includes(938))
    copy.touch_action(49,938)
    draw(copy)
    assert.equal(copy.scene.value,50)
    assert(textRuns(copy).includes(site))
    assert.deepEqual(snapshot(copy).slice(-1032,-8),bytes.slice(-1032,-8))
  }
  console.log('PASS diverted to',other?'B':'A','with original range and correct workshop')
}

// Fly every tick below 30 m. Toggle only the destination's finished
// prefix in a disposable copy. The neighbour stays visible throughout.
// The central 160 rows lie inside both horizontal phone crops.
function checkFlare(bytes,slot,tall=false){
  const g=open(bytes),done=new Uint8Array(g.memory.buffer,5460295+slot*512,1)
  let frames=0,minPad=Infinity,minCorridor=Infinity,previous,minDot=1
  const control=tall?open(bytes):null
  if(tall){
    g.touchUI.value=1
    g.tall_landing.value=1
  }
  const crop=()=>{
    const pixels=draw(g).subarray(32*640,192*640)
    if(!tall)return pixels
    return pixels.filter((_,i)=>i%640>=120&&i%640<520)
  }
  for(;;){
    const full=crop(),dir=new Float64Array(g.memory.buffer,20000,3).slice()
    if(previous)minDot=Math.min(minDot,dir.reduce((s,v,i)=>s+v*previous[i],0))
    previous=dir
    done[0]=1
    const pad=slot?crop():full
    done[0]=0
    const empty=crop()
    done[0]=slot+1
    minPad=Math.min(minPad,diff(pad,empty))
    if(slot)minCorridor=Math.min(minCorridor,diff(full,pad))
    if(tall){
      assert.deepEqual(snapshot(g),snapshot(control))
      const basis=new Float64Array(g.memory.buffer,20000,9)
      for(const i of [3,6])assert(Math.abs(Math.hypot(...basis.slice(i,i+3))-.875*.625)<1e-5)
      if(frames===0){
        g.tall_landing.value=0
        control.touchUI.value=1
        assert.deepEqual(draw(g),draw(control))
        g.tall_landing.value=1
      }
    }
    frames++
    if(stage(g)!==1)break
    if(tall)control.update(0)
    assert(frames<600)
    g.update(0)
  }
  console.log('Flare',slot,frames,minPad,slot?minCorridor:'n/a',minDot)
  assert.equal(stage(g),3)
  assert.equal(tick(g),slot?22145:22158)
  assert(minPad>1000,'destination pad disappeared')
  if(slot)assert(minCorridor>1000,'attached corridor disappeared')
  assert(minDot>0.999,'abrupt camera tilt')
}

// These are renderer probes only. Keep the parked camera and target
// fixed while the plot origin moves between hemispheres.
const parked=open(readFileSync('build/patch-south.sav'))
const record=readFileSync('build/camp-both.sav').subarray(-1032,-520)
const memory=parked.memory.buffer
new Uint8Array(memory,5460000,512).set(record)
const anchor=new Float64Array(memory,5460376,3)
const eye=new Float64Array(memory,7102304,3)
const prefix=new Uint8Array(memory,5460295,1)
for(const axis of [[0,0,1],[0,0,-1],[0,1,0],[0,-1,0],[.48,.8,-.36]]){
  eye.set(axis.map(x=>10030*x))
  prefix[0]=0
  const bare=draw(parked)
  const axes=new Float64Array(memory,20000,9).slice()
  anchor.set(axis.map(x=>-10000*x))
  prefix[0]=1
  assert.deepEqual(draw(parked),bare,'hidden beyond the horizon')
  anchor.set(axis.map(x=>10000*x))
  assert(diff(draw(parked),bare)>5000,'near pad at '+axis)
  assert.deepEqual(new Float64Array(memory,20000,9),axes)
}
console.log('PASS signed survey frames, both poles, horizon and camera restoration')

// Probe the four planet lattice points independently of the tile lookup.
// Start each descent from the same real flight and import again at 30 m.
function checkFormations(bytes){
  for(const [x,y,t] of [[1997,-36,12],[1997,28,44],[2061,-36,8],[2061,28,40]]){
    const normal=[x,y,-9792].map(v=>v/Math.hypot(x,y,-9792))
    const g=open(bytes)
    g.manual()
    const pose=new Float64Array(g.memory.buffer,7102304,6)
    pose.set(normal.map(v=>v*10030))
    pose.set(normal.map(v=>-v),3)
    const start=snapshot(g)
    const withRocks=draw(g),mem=new Uint8Array(g.memory.buffer)
    assert.equal(mem[5460512+64+t],1)
    if(x===1997){
      // These two are shared. Removing B's copy cannot change the image.
      mem[5460512+64+t]=0
      assert.equal(diff(withRocks,draw(g)),0)
      // Simulate an older reserved D4 under A's rock and an antipodal D4.
      // Moving the reservation away must restore the original model.
      const other=new Float64Array(g.memory.buffer,7102536,3)
      other.set(normal.map(v=>v*10000))
      assert(diff(withRocks,draw(g))>3000)
      other.set(normal.map(v=>-v*10000))
      assert.equal(diff(withRocks,draw(g)),0)
    }
    mem.fill(0,5460000+64,5460000+128)
    mem.fill(0,5460512+64,5460512+128)
    const changed=diff(withRocks,draw(g))
    assert(changed>3000,changed)
    for(const offset of [0,12]){
      const ship=open(start),v=new Float64Array(ship.memory.buffer,7102304,6)
      const length=Math.hypot(x+offset,y,-9792)
      v.set([x+offset,y,-9792].map(a=>a*10003.91/length))
      const restored=open(snapshot(ship))
      restored.update(0)
      assert.equal(stage(restored),offset?1:5)
      if(!offset){
        draw(restored)
        assert(textRuns(restored).some(s=>s.includes('BASALT STRIKE')))
        assert.equal(stage(open(snapshot(restored))),5)
      }
    }
    console.log('PASS outcrop',x,y,'pixels',changed,'contact and 12 m miss')
  }
}
