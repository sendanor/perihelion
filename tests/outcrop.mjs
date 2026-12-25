// Independent double-precision survey. Enumerate neighbourhood nodes in
// planet XYZ instead of selecting the closest lattice point of each plot.
import assert from 'node:assert/strict'
import {reseal} from './save-envelope.mjs'

const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0)
const scale=(a,k)=>a.map(x=>x*k)
function sample(key){
  let x=Math.imul(key,0x7feb352d)
  return (Math.imul(x^(x>>>15),0x846ca68b)>>>24)/255
}
function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y)
  const row=n=>sample(i+307*n)*(1-x+i)+sample(i+307*n+1)*(x-i)
  return row(j)*(1-y+j)+row(j+1)*(y-j)
}
function inspect(record){
  const view=new DataView(record.buffer,record.byteOffset)
  assert.equal(record[400],2)
  const pin=[0,1,2].map(i=>view.getFloat64(376+8*i,true))
  const [x,y,z]=pin,k=Math.hypot(x,z)
  const east=[z/k,0,-x/k],north=scale([-x*y/k,k,-z*y/k],.0001)
  for(let i=0;i<81;i++){
    const u=i%9*16-56,v=Math.floor(i/9)*16-56
    const [a,b,c]=pin.map((p,j)=>p*Math.sqrt(1-(u*u+v*v)/1e8)+u*east[j]+v*north[j])
    const h=Math.round(1+6*(noise(a*.012,b*.010)+noise(c*.008,b*.009)))
    assert.equal(view.getInt16(128+2*i,true),h,'decimetres at survey corner '+i)
  }
  const stones=new Map()
  for(let a=13+64*Math.floor((x-140)/64);a<x+140;a+=64)
    for(let b=28+64*Math.floor((y-140)/64);b<y+140;b+=64)
      for(let c=64*Math.floor((z-140)/64);c<z+140;c+=64){
        const r=Math.hypot(a,b,c)
        if(Math.abs(r-10000)>16)continue
        const world=scale([a,b,c],10000/r)
        const col=Math.floor((dot(world,east)+56)/16),row=Math.floor((dot(world,north)+56)/16)
        const tile=row*8+col
        if(col>=0&&col<8&&row>=0&&row<8&&tile!==27)stones.set([a,b,c].join(','),tile)
      }
  assert.deepEqual([...record.slice(64,128)].flatMap((b,i)=>b?[i]:[]),[...stones.values()].sort((a,b)=>a-b))
  return stones
}
export function checkOutcrops(a,b){
  const left=inspect(a),right=inspect(b)
  assert.notDeepEqual(a.slice(128,290),b.slice(128,290))
  const pairs=[...left].filter(([key])=>right.has(key)).map(([key,i])=>[i,right.get(key)])
  assert.deepEqual(pairs,[[10,12],[42,44]])
  console.log('PASS 162 elevations and two common world outcrops in different plots')
}

// Both sample workshops used the original Cape template before edition 2.
export function legacyGrades(bytes){
  const old=bytes.slice()
  for(const p of [old.length-1032,old.length-520]){
    old[p+400]=0
    old.fill(0,p+64,p+128)
    old[p+64+8]=old[p+64+47]=1
    for(let i=0;i<81;i++)old[p+128+i*2]=i%9
  }
  reseal(old)
  return old
}
