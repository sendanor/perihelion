// GR01. Exercise the standalone 60 Hz integrator. Pass a WATTLE build
// in GRAVITY_WASM to replay the same black-box checks on the guest output.
import assert from 'node:assert/strict'
import {orbitalModule} from './orbital-module.mjs'
const fresh=await orbitalModule('gravity',process.env.GRAVITY_WASM)

const axes=[0,1,2], zero=[0,0,0]
const delta=(a,b)=>a.map((v,i)=>v-b[i])
const norm=v=>Math.hypot(...v)
const point=s=>s.slice(0,3)
const velocity=s=>s.slice(3,6)
const near=(a,b,tol=1e-12)=>assert.ok(norm(delta(a,b))<=tol,a+' vs '+b)
const sphere=(mu,r,pos)=>[mu,r,...pos,...pos]

function field(...rows){
  const g=fresh()
  const state=new Float64Array(g.memory.buffer,64,6)
  new Float64Array(g.memory.buffer,128).set(rows.flat())
  assert.equal(g.gravity_tick(64,128,rows.length,...zero),1)
  // From rest the first displacement is exactly a(t) dt²/2.
  return Array.from(state.slice(0,3),x=>7200*x)
}
const east=sphere(150000000,10000,[10000,0,0])
const north=sphere(150000000,10000,[0,-20000,0])
near(field(east),[1.5,0,0])
near(field(sphere(300000000,10000,[10000,0,0])),[3,0,0])
near(field(north),[0,-.375,0])
near(field(east,north),[1.5,-.375,0])
near(field(east,sphere(150000000,10000,[-10000,0,0])),zero)
near(field(sphere(125,2,[-3,0,4])),[-3,0,4])
near(field(sphere(8,2,[0,0,1])),[0,0,1])
near(field(sphere(8,2,zero)),zero)
near(field(east,north,sphere(1e12,1,[0,0,1e8])),[1.5,-.375,.0001])

// A source passes from +X at departure to +Y relative to the predicted
// ship. The two perpendicular half-step impulses have equal magnitude.
{
  const g=fresh()
  new Float64Array(g.memory.buffer,128,8).set([100,1,10,0,0,1/7200,10,0])
  assert.equal(g.gravity_tick(64,128,1,...zero),1)
  near(Array.from(new Float64Array(g.memory.buffer,64,6)),[1/7200,0,0,1/120,1/120,0])
}

// The command, table and ship are independent. Check the full page
// before and after each rejected call, even if the last row is bad.
{
  const g=fresh(), bytes=new Uint8Array(g.memory.buffer)
  const end=bytes.length, ship=end-48, table=ship-128
  const body=new Float64Array(bytes.buffer,table,16)
  const state=new Float64Array(bytes.buffer,ship,6)
  bytes.fill(0x5a)
  state.set([0,0,0,60,-120,180])
  body.set([...east,...north])
  function reject(...args){
    const before=bytes.slice()
    assert.equal(g.gravity_tick(...args),0)
    assert.deepEqual(bytes,before)
  }
  for(const [s,b,n] of [[ship+1,table,0],[-1,0,1],[0,end-63,1],[0,-1,0],
                         [ship,table,-1],[ship,table,2**26],[ship,table+1,2],[0,47,1]]){
    reject(s,b,n,...zero)
  }
  for(let i=8;i<16;i++){
    const original=body[i]
    for(const bad of [NaN,Infinity,-Infinity,...(i===8?[-1]:i===9?[0,-1]:[])]){
      body[i]=bad
      reject(ship,table,2,...zero)
    }
    body[i]=original
  }
  reject(ship,table,2,0,NaN,0)
  const stable=bytes.slice(0,ship)
  assert.equal(g.gravity_tick(ship,table,2,...zero),1)
  near(Array.from(state.slice(0,3)),[1+1.5/7200,-2-.375/7200,3])
  assert.deepEqual(bytes.slice(0,ship),stable)
  state.set([0,0,0,60,-120,180])
  assert.equal(g.gravity_tick(ship,end,0,-6,3,9),1)
  near(Array.from(state),[1-6/7200,-2+3/7200,3+9/7200,59.9,-119.95,180.15])
}
console.log('PASS 3D gravity, superposition, centre, thrust, bounds and atomic failure')

// Circular binary in the inertial barycentric frame. Equal bulk density
// gives the moon GM proportional to its volume. Hold the ephemerides
// fixed for the control where only the moon's pull on the ship is zero.
const planet=150000000, radius=10000, moonRadius=800, separation=16000
const moon=planet*(moonRadius/radius)**3
const omega=Math.sqrt((moon+planet)/separation**3)
const offsets=[-separation*moon/(planet+moon),separation*planet/(planet+moon)]
const centre=(id,t)=>[offsets[id]*Math.cos(t*omega),0,offsets[id]*Math.sin(t*omega)]
const planetSpeed=(s,t)=>{
  const [x,,z]=centre(0,t)
  return norm(delta(velocity(s),[-omega*z,0,omega*x]))
}
const initial=(speed,side)=>[offsets[1]-2000,500,1100*side,speed,0,omega*offsets[1]]
const energy=(s,t,mu)=>.5*norm(velocity(s))**2
    -planet/norm(delta(point(s),centre(0,t)))-mu/norm(delta(point(s),centre(1,t)))
// For a rigidly rotating field this combination must be conserved.
const invariant=(s,t,mu)=>energy(s,t,mu)-omega*(s[0]*s[5]-s[2]*s[3])

// Independent fourth-order reference, with centre positions also
// sampled between game ticks. Each reference step spans two game ticks.
function reference(initial,mu,ticks){
  function rates(s,t){
    const a=velocity(s).concat(zero)
    for(const id of [0,1]){
      const dr=delta(centre(id,t),point(s))
      const weight=(id?mu:planet)/norm(dr)**3
      for(const i of axes)a[3+i]+=dr[i]*weight
    }
    return a
  }
  const h=1/30
  let s=initial
  for(let n=0;n<ticks;n+=2){
    const t=n/60
    const step=(rate,f)=>s.map((v,i)=>v+h*f*rate[i])
    const a=rates(s,t), b=rates(step(a,.5),t+h/2)
    const c=rates(step(b,.5),t+h/2), d=rates(step(c,1),t+h)
    s=s.map((v,i)=>v+h*(a[i]+2*b[i]+2*c[i]+d[i])/6)
  }
  return s
}

// Add a constant inertial boost and origin shift to the entire system.
// Undo both before comparing states, with no change of physical energy.
function fly(start,mu,ticks,{batch=1,restore=-1,boost=zero,shift=zero}={}){
  const map=(v,t)=>v.map((x,i)=>x+shift[i]+boost[i]*t)
  const unmap=(s,t)=>delta(Array.from(s),map(zero,t).concat(boost))
  let g=fresh(),ship,rows
  function bind(){
    ship=new Float64Array(g.memory.buffer,64,6)
    rows=new Float64Array(g.memory.buffer,128,16)
  }
  bind()
  ship.set([...map(point(start),0),...velocity(start).map((v,i)=>v+boost[i])])
  const first=invariant(start,0,mu)
  let closest=Infinity,at=-1,error=0
  for(let n=0;n<ticks;){
    const end=Math.min(n+batch,ticks)
    while(n<end){
      if(n===restore){
        // Only the integer epoch and ship state survive a cold restart.
        const saved=Buffer.alloc(52)
        saved.writeUInt32LE(n)
        saved.set(new Uint8Array(g.memory.buffer,64,48),4)
        g=fresh()
        bind()
        n=saved.readUInt32LE()
        new Uint8Array(g.memory.buffer,64,48).set(saved.subarray(4))
      }
      for(const id of [0,1]){
        const position=k=>map(centre(id,k/60),k/60)
        rows.set([id?mu:planet,id?moonRadius:radius,...position(n),...position(n+1)],8*id)
      }
      assert.equal(g.gravity_tick(64,128,2,...zero),1)
      const t=++n/60, s=unmap(ship,t)
      const range=norm(delta(point(s),centre(1,t)))
      if(range<closest){closest=range;at=n}
      assert.ok(norm(delta(point(s),centre(0,t)))>radius)
      error=Math.max(error,Math.abs(invariant(s,t,mu)-first))
    }
  }
  assert.ok(at>0 && at<ticks && closest>moonRadius)
  return {state:unmap(ship,ticks/60),clearance:closest-moonRadius,at,error}
}
for(const speed of [30,40,60]){
  const ticks=60*4000/speed
  assert.equal(energy(initial(speed,-1),0,moon),energy(initial(speed,1),0,moon))
  for(const side of [-1,1]){
    const start=initial(speed,side)
    const pass=fly(start,moon,ticks),off=fly(start,0,ticks)
    const change=planetSpeed(pass.state,ticks/60)-planetSpeed(off.state,ticks/60)
    assert.ok(-side*change>1.5)
    assert.ok(pass.clearance<off.clearance)
    assert.deepEqual(fly(start,moon,ticks,{batch:256,restore:pass.at}),pass)
    const shifted=fly(start,moon,ticks,{boost:[-15,50,123],shift:[12345,67890,-12345]})
    near(shifted.state,pass.state,1e-7)
    for(const [mu,outcome] of [[moon,pass],[0,off]]){
      const truth=reference(start,mu,ticks)
      near(point(outcome.state),point(truth),.001)
      near(velocity(outcome.state),velocity(truth),.00001)
      assert.ok(outcome.error<.0001)
    }
    console.log('PASS radial',speed,side<0?'behind':'ahead','m/s change',change.toFixed(5),
      'clearance m',pass.clearance.toFixed(3),'at tick',pass.at,'invariant error',pass.error)
  }
}
