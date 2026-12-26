// The starting berth and repair manual were earned by flight.
import assert from 'node:assert/strict'
import {actionIds,continueSave,snapshot} from './game-io.mjs'

export function checkWorkshopClicks(code,start){
  function act(g,id){
    g.frame(0)
    assert.ok(actionIds(g).includes(id),'not offered '+id)
    g.touch_action(g.scene.value,id)
  }
  function resume(data){
    const g=new WebAssembly.Instance(code).exports
    continueSave(g,data)
    assert.deepEqual(snapshot(g),Uint8Array.from(data))
    return g
  }
  function bench(){
    const g=resume(start)
    for(const id of [99,106,1050])act(g,id)
    assert.equal(g.scene.value,59)
    return g
  }
  function offer(g,id){
    g.frame(0)
    const i=actionIds(g).indexOf(id)
    assert.ok(i>=0,'missing workshop action '+id)
    const view=new DataView(g.memory.buffer)
    return [0,4,8,12].map(offset=>view.getUint32(10000+20*i+offset,true))
  }
  function point(g,x,y){
    g.pointer(x,y,1)
    g.pointer(x,y,2)
  }
  function read(g){
    const view=new DataView(g.memory.buffer)
    return [g.funds(),g.ore(),...[0,4,8,12].map(o=>view.getUint32(7103900+o,true)),g.refit_thrust()]
  }
  // Credits, ore, training stage, stock, jobs, fabricated patches and thrust.
  const steps=[
    [6,30,1,0,0,0,4200],
    [5,30,2,0,0,0,4200],
    [5,27,3,0,0,0,4200],
    [5,25,3,2,0,2,4200],
    [5,25,3,1,1,2,6000]
  ]
  const direct=bench(),copies=[snapshot(direct)]
  assert.deepEqual(read(direct),steps[0])
  for(let i=0;i<4;i++){
    act(direct,1052+i)
    copies.push(snapshot(direct))
    assert.deepEqual(read(resume(copies.at(-1))),steps[i+1])
  }
  console.log('PASS direct training, jig, fabrication and service, four cold receipts')
  let errors=0
  for(const mode of ['held table','next frame','later']){
    for(let i=0;i<4;i++){
      const g=bench(),id=1052+i
      for(let n=0;n<i;n++)act(g,1052+n)
      const [x,y,w,h]=offer(g,id)
      const center=[x+(w>>1),y+(h>>1)]
      point(g,...center)
      assert.deepEqual(snapshot(g),copies[i+1])
      if(mode!=='held table')g.frame(mode==='later'?500:0)
      point(g,...center)
      if(!Buffer.from(snapshot(g)).equals(copies[i+1])){
        console.error('FAIL',mode,id,'repeat at',center,'changed',steps[i+1],'to',read(g))
        errors++
        continue
      }
      assert.equal(g.scene.value,59,'repeat must not leave the bench')
      if(i<3){
        const [a,b,u,v]=offer(g,id+1)
        if(!(x+w<=a || a+u<=x || y+h<=b || b+v<=y)){
          console.error('FAIL',mode,id,'next offer overlaps the old one')
          errors++
          continue
        }
        point(g,a+(u>>1),b+(v>>1))
        assert.deepEqual(snapshot(g),copies[i+2])
      }
      console.log('PASS workshop repeat',mode,id,center)
    }
  }
  assert.equal(errors,0)
}
