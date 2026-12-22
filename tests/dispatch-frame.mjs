import assert from 'node:assert/strict'

// Rendering the inbound model and its off-screen bearing must not move
// the patrol. A separate instance leaves the caller's trajectory intact.
export function checkPatrolFrame(code,bytes,age,level,origin=''){
  for(const touch of [0,1]){
    const g=new WebAssembly.Instance(code).exports
    const ram=new Uint8Array(g.memory.buffer)
    const snapshot=()=>ram.slice(5440000,5440000+g.pack())
    ram.set(bytes,5440000)
    assert.equal(g.unpack(bytes.length),1)
    g.boot(1)
    g.frame(0)
    g.key(1)
    g.touchUI.value=touch
    g.hd.value=1
    assert.deepEqual(snapshot(),bytes)
    function frames(t,aft){
      const before=snapshot()
      const range=g.dispatch_range()
      assert.ok(range>(level===2?240:160))
      for(const clock of [t,t+1]){
        g.frame(clock)
        assert.equal(g.scene.value,1)
        assert.equal(g.dispatch_age(),t)
        assert.equal(g.dispatch_level(),level)
        assert.equal(g.dispatch_range(),range)
        assert.deepEqual(snapshot(),before)
        const labels=Array.from({length:g.runsDrawn.value},(_,i)=>{
          const p=5308416+i*128
          return new TextDecoder().decode(ram.subarray(p+16,p+16+ram[p+14])).trim()
        })
        const service=origin+(level===2?'NAVY':'POLICE')
        assert.equal(labels.some(l=>l.startsWith(service)),!touch,'only desktop draws range on the glass')
        assert.equal(labels.includes('AFT'),aft&&!touch,'turn puts the patrol behind the pilot')
      }
    }
    frames(age,false)
    for(let i=0;i<120;i++)g.update(1)
    frames(age+120,true)
  }
}
