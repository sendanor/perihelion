// F05a reference orbit. Run directly or pass an independently compiled
// file in EPHEMERIS_WASM. Only the public period, state and light API is used.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync} from 'node:fs'

const output=process.env.EPHEMERIS_WASM || 'build/ephemeris.wasm'
if(!process.env.EPHEMERIS_WASM){
  const sibling='../watt/target/debug/watt'
  const cli=process.env.WATT || (existsSync(sibling)?sibling:'watt')
  const run=(...args)=>execFileSync(cli,args,{stdio:'inherit',
    env:{...process.env,LLVM_PROFILE_FILE:'build/compiler-%p.profraw'}})
  mkdirSync('build',{recursive:true})
  const src='src/ephemeris.watt'
  run('lint','--style','--strict',src)
  run('test',src,'--coverage')
  run('build',src,'-o',output)
}
const m=await WebAssembly.compile(readFileSync(output))
const fresh=()=>new WebAssembly.Instance(m).exports
const g=fresh()
const tau=2*Math.PI, mu=150000000
const sunlight=[.8532,-.459,-.246]
const [sx,sy,sz]=sunlight.map(v=>v/Math.hypot(...sunlight))
function reference(period,offset,tick){
  const t=Number(tick%BigInt(period))
  const angle=tau*(offset+t/period),omega=tau*60/period
  const r=Math.cbrt(mu/omega**2)
  const x=r*Math.sin(angle),z=r*Math.cos(angle)
  // Closest point to the planet centre on the forward ray to the sun.
  const d=Math.max(0,-x*sx-z*sz)
  const lit=Number(Math.hypot(x+d*sx,d*sy,z+d*sz)>=10000)
  return [x,z,z*omega,-x*omega,lit]
}
const read=(api,id,t)=>[0,1,2,3].map(i=>api.state(id,t,i)).concat(api.lit(id,t))
let maxPosition=0,maxSpeed=0
for(const [id,p,offset] of [[1,48000,0],[2,60000,.25],[3,72000,.75]]){
  assert.equal(g.period(id),p)
  const check=t=>{
    const ref=reference(p,offset,t)
    const actual=read(g,id,t)
    maxPosition=Math.max(maxPosition,Math.hypot(actual[0]-ref[0],actual[1]-ref[1]))
    maxSpeed=Math.max(maxSpeed,Math.hypot(actual[2]-ref[2],actual[3]-ref[3]))
    assert.equal(actual[4],ref[4],'shadow at track '+id+' tick '+t)
    return actual
  }
  let previous=g.lit(id,BigInt(p-1))
  const edges=[]
  for(let i=0;i<p;i++){
    const t=BigInt(i)
    const current=check(t)[4]
    if(current!==previous)edges.push(i)
    previous=current
  }
  assert.equal(edges.length,2)
  for(const edge of edges){
    const t=BigInt(edge)
    assert.notEqual(g.lit(id,t-1n),g.lit(id,t))
    assert.deepEqual(read(g,id,t),read(fresh(),id,t+BigInt(p)))
  }
  for(const t of [0n,1n,4294967296n,9007199254740993n,18446744073709551615n]){
    const record=Buffer.alloc(8)
    record.writeBigUInt64LE(t)
    const actual=check(t)
    assert.deepEqual(actual,read(fresh(),id,record.readBigUInt64LE()))
    assert.deepEqual(actual,read(g,id,t%BigInt(p)))
  }
  console.log('PASS track',id,'ticks',p,'shadow transitions',edges)
}
for(const id of [0,-1,4,0x7fffffff]){
  assert.equal(g.period(id),0)
  assert.deepEqual(read(g,id,2n),[0,0,0,0,-1])
}
assert.ok(maxPosition<1e-8 && maxSpeed<1e-10)
console.log('PASS peak error in m and m/s',maxPosition,maxSpeed)
