// Independent numerical verification of a read-only hierarchical frame query.
// Node 24, built-in modules only. There are no game world parameters here.
// node tests/frame-chain-oracle.mjs [module.wasm expectedSHA256]
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const hash=b=>createHash('sha256').update(b).digest('hex')
const seed=0x270DEC26
let rng=seed
const rand=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/2**32-.5)*2
const trip=s=>[rand()*s,rand()*s,rand()*s]
const add=(a,b)=>a.map((x,i)=>x+b[i])
const sub=(a,b)=>a.map((x,i)=>x-b[i])
const mul=(a,s)=>a.map(x=>x*s)
const norm=x=>Math.hypot(...x)
const unit=q=>mul(q,1/norm(q))
const zero=[0,0,0]
const identity=[1,0,0,0]
const inverse=([a,b,c,d])=>[a,-b,-c,-d]
const compose=([a,b,c,d],[x,y,z,w])=>[
 a*x-b*y-c*z-d*w,a*y+b*x+c*w-d*z,a*z-b*w+c*x+d*y,a*w+b*z-c*y+d*x]
const turn=(q,p)=>compose(compose(q,[0,...p]),inverse(q)).slice(1)
const spin=(w,t)=>{
 const r=norm(w)
 return r?[Math.cos(r*t/2),...mul(w,Math.sin(r*t/2)/r)]:identity
}
// Only the encoder uses matrices. The oracle operates on time-dependent
// orientations with quaternion products and computes positions only.
const matrix=q=>{
 const axes=[[1,0,0],[0,1,0],[0,0,1]].map(v=>turn(q,v))
 return axes.flatMap((_,i)=>axes.map(a=>a[i]))
}
function position(s,t,sign=1) {
 const world=new Map([[s.root,{p:zero,q:identity}]])
 for(const row of s.rows) {
   const parent=world.get(row.parent)
   const local=compose(spin(row.w,t*sign),row.q)
   const p=add(parent.p,turn(parent.q,add(row.p,mul(row.v,t))))
   world.set(row.id,{p,q:compose(parent.q,local)})
 }
 const origin=world.get(s.frame),target=world.get(s.selected)
 const actual=add(origin.p,turn(origin.q,add(s.p,mul(s.v,t))))
 return turn(inverse(target.q),sub(actual,target.p))
}
function derivative(fn,h) {
 // Symmetric sixth-order difference. Inputs are positions at nearby
 // physical times in seconds, unrelated to discrete epoch storage.
 const d=i=>sub(fn(h*i),fn(-h*i))
 return mul(add(sub(mul(d(1),45),mul(d(2),9)),d(3)),1/(60*h))
}
function oracle(s,sign=1,h=1/256){
 const point=t=>position(s,t,sign)
 return [...point(0),...derivative(point,h)]
}
const X=9223372036854775807n
const epochs=[0n,1n,2147483648n,4294967296n,9007199254740993n,X-1n,X]
const patterns=['root','own','ascent','descent','sibling','cousin','unequal','long','split','deep-common']
const rowId=i=>401+i*7
function sample(type,i) {
 const root=13,active=23,now=epochs[(i+patterns.indexOf(type))%epochs.length]
 const count=({root:1,own:3,ascent:5,descent:5,sibling:3,cousin:7,unequal:8,long:16,split:16,'deep-common':16})[type]
 const rows=[]
 for(let j=0;j<count;j++){
   let parent=j-1
   if(type==='sibling'&&j===2)parent=0
   if(type==='cousin')parent=Math.floor((j-1)/2)
   if(type==='unequal'&&j===7)parent=2
   if(type==='split'&&j===8)parent=-1
   if(type==='deep-common'&&j===15)parent=13
   rows.push({id:rowId(j),parent:parent<0?root:rowId(parent),q:unit([...trip(1),rand()]),p:trip(60),v:trip(9),w:trip(.4)})
 }
 const index=({root:[-1,0],own:[2,2],ascent:[4,0],descent:[0,4],sibling:[1,2],cousin:[3,6],unequal:[6,7],long:[-1,15],split:[7,15],'deep-common':[14,15]})[type]
 const [frame,selected]=index.map(j=>j<0?root:rowId(j))
 return {root,active,now,rows,frame,selected,p:trip(30),v:trip(5)}
}
function reverse(s){
 // Valid, alternate sibling insertion order. Highest id is not required
 // to come last. This preserves all parent dependencies.
 const z=structuredClone(s),a=z.rows
 if(a.length===3)[a[1],a[2]]=[a[2],a[1]]
 else if(a.length===7)z.rows=[a[0],a[2],a[6],a[5],a[1],a[4],a[3]]
 else if(a[8].parent===z.root)z.rows=[...a.slice(8),...a.slice(0,8)]
 else [a[14],a[15]]=[a[15],a[14]]
 return z
}
function simple(){
 return {root:1,active:31,now:X,frame:2,selected:3,
  p:[5,9,13],v:[-2,4,10],rows:[
   {id:2,parent:1,p:[11,20,7],v:[1,2,-1],q:identity,w:zero},
   {id:3,parent:1,p:[12,22,10],v:[0,1,2],q:identity,w:zero}
  ]}
}
const simpleKnown=[4,7,10,-1,5,7]
const suite=[]
for(const type of patterns){
 for(let trial=0;trial<12;trial++){
  const s=sample(type,trial)
  suite.push([type+'/'+trial,s])
  if(['sibling','cousin','split','deep-common'].includes(type))suite.push([type+'/reverse/'+trial,reverse(s)])
 }
}
// Body-relative translation and no spin. Epoch exactly on signed max.
suite.push(['translation',simple()])
const known= simple()
known.rows[1].w=[0,0,2]
suite.push(['uniform-turn',known])
const staticRot= simple()
staticRot.rows[1].q=unit([1,0,0,1])
suite.push(['quarter-turn',staticRot])
const frozen=sample('split',0)
frozen.rows.forEach(v=>v.w=zero)
suite.push(['zero-spin',frozen])
const high=sample('cousin',1)
for(const v of high.rows){v.id|=0x80000000;v.parent|=0x80000000}
for(const k of ['active','root','frame','selected'])high[k]|=0x80000000
suite.push(['high-bit-ids',high])
function stats(){
 return {count:0,posMax:0,velocityMax:0,derivativeSpread:0,wrongDirection:0}
}
const [source='build/frame-chain.wasm',expectedSHA='94827f71d53b12fbdaa2aa26476300dc16c10cdef10386b67cfb5dbae68d89e0']=process.argv.slice(2)
const selfTest=source==='--oracle'
const report={node:process.version,seed,oracle:stats(),positive:0,negative:0,untouched:0,failed:[],totalFailures:0}
let memory,measure
if(!selfTest){
 const bytes=readFileSync(source)
 report.wasm=hash(bytes)
 assert.equal(report.wasm,expectedSHA)
 const mod=new WebAssembly.Module(bytes)
 const e=new WebAssembly.Instance(mod).exports
 memory=Buffer.from(e.memory.buffer);measure=e.measure
 assert.equal(memory.length,65536);assert.equal(typeof measure,'function')
 assert.equal(measure.length,7)
}
const tick=(p,n)=>memory.writeBigInt64LE(n,p)
const id=(p,n)=>memory.writeUInt32LE(n>>>0,p)
const field=(p,n)=>memory.writeDoubleLE(n,p)
function put(p,values){values.forEach((v,i)=>field(p+8*i,v))}
function stamp(s,a,b){
 memory.fill(0x5a)
 id(a,s.active);id(a+4,s.frame);tick(a+8,s.now);put(a+16,[...s.p,...s.v])
 let n=b
 for(const row of s.rows){
  id(n,row.id);id(n+4,row.parent);tick(n+8,s.now)
  put(n+16,[...row.p,...row.v,...matrix(row.q),...row.w])
  n+=160
 }
 return [a,b,s.rows.length,s.root,s.active,s.selected,s.now]
}
function err(name,message){
 report.totalFailures++
 if(report.failed.length<20)report.failed.push({name,message})
}
function invoke(name,args,ref){
 const before=Buffer.from(memory)
 let result
 try {result=measure(...args)}catch(e){err(name,'trap '+e.message)}
 if(memory.equals(before))report.untouched++
 else err(name,'memory mutation')
 if(!result)return
 if(!Array.isArray(result)||result.length!==6)return err(name,'bad ABI')
 if(!ref){
  if(result.every(Number.isNaN))report.negative++
  else err(name,'bad refusal '+JSON.stringify(result))
  return
 }
 const diff=sub(result,ref)
 const p=norm(diff.slice(0,3)),v=norm(diff.slice(3))
 report.oracle.posMax=Math.max(p,report.oracle.posMax)
 report.oracle.velocityMax=Math.max(v,report.oracle.velocityMax)
 if(!(p<2e-10&&v<2e-8))err(name,'position '+p+' velocity '+v)
 else report.positive++
}
for(const [name,s] of suite){
 const ref=oracle(s),other=oracle(s,1,1/512),wrong=oracle(s,-1)
 const d=norm(sub(ref,other))
 assert(d<1e-8,name+' estimated error '+d)
 if(name==='translation')assert(norm(sub(ref,simpleKnown))<1e-11)
 if(name==='uniform-turn')assert(norm(sub(ref,[4,7,10,13,-3,7]))<1e-10)
 if(name==='quarter-turn')assert(norm(sub(ref,[7,-4,10,5,1,7]))<1e-10)
 const lengths=s.rows.length*160
 const options=[[0,64],[65536-64,65536-lengths-64],[123,314],[65536-lengths-64,65536-lengths],[513+lengths,512]]
 const [a,b]=options[report.oracle.count%options.length]
 report.oracle.derivativeSpread=Math.max(d,report.oracle.derivativeSpread)
 if(norm(sub(ref,wrong))>1e-5)report.oracle.wrongDirection++
 report.oracle.count++
 if(!selfTest)invoke(name,stamp(s,a,b),ref)
}
if(selfTest){console.log(report);process.exit(0)}


// Malformed samples must fail atomically with exactly six NaNs.
const A=512,B=2048,S=sample('cousin',4)
S.now=X
const last=B+(S.rows.length-1)*160
function bad(name,change){
 const args=stamp(S,A,B)
 change(args)
 invoke(name,args,null)
}
for(const [name,index,k] of [
 ['ship outside',0,-1],['ship crosses end',0,65536-63],
 ['table outside',1,-1],['table crosses end',1,65536-160*S.rows.length+1],
 ['empty table',2,0],['count 17',2,17],['negative count',2,-1],['wrap count',2,0x10000001],
 ['unknown root',3,0],['different root',3,17],['root equals active',3,S.active],
 ['unknown active',4,0],['other ship',4,S.active+1],['active equals root',4,S.root],
 ['unknown target',5,0],['target root',5,S.root],['target self',5,S.active],
 ['absent target',5,9999],['both stale',6,X-1n],['time invalid',6,-1n]
])bad(name,args=>args[index]=k)
for(const [name,off,x] of [
 ['missing ship',A,0],['different ship',A,77],
 ['unknown ship frame',A+4,0],['absent ship frame',A+4,1234567],['ship frame self',A+4,S.active],
 ['zero row',B,0],['duplicate row',B+320,S.rows[1].id],['root shadow',B+320,S.root],['self parent',B+4,S.rows[0].id],
 ['future parent',B+4,S.rows.at(-1).id],['missing parent',B+4,999999],['zero parent',B+4,0],
 ['parent is ship',B+4,S.active],['duplicate wrong branch',B+320,S.rows[0].id],
 ['ship ID as frame ID',B+160*4,S.active]
])bad(name,()=>id(off,x))
bad('negative unanimous',args=>{
 args[6]=-1n
 for(const p of [A,...S.rows.map((_,i)=>B+160*i)])tick(p+8,-1n)
})
bad('active equals root consistent',args=>{args[4]=S.root;id(A,S.root)})
bad('active equals selected consistent',args=>{args[4]=S.selected;id(A,S.selected)})
bad('active duplicates other frame',args=>{args[4]=S.rows[5].id;id(A,S.rows[5].id)})
for(const p of [A,...S.rows.map((_,i)=>B+160*i)]){
 for(const off of [1n,123456789n])bad('stale at '+p+' minus '+off,()=>tick(p+8,X-off))
 for(let i=16;i<(p===A?64:160);i+=8){
  for(const x of [NaN,Infinity,-Infinity])bad('nonfinite '+(p+i)+' '+x,()=>field(p+i,x))
 }
}
// Include an otherwise unreferenced branch, not just the two target chains.
for(const p of [B,B+4*160,last]){
 for(const [name,mat] of [
  ['reflection',[-1,0,0,0,1,0,0,0,1]],
  ['shear',[1,0,1,0,1,0,0,0,1]],
  ['scale',[1,0,0,0,2,0,0,0,1]],
  ['singular',[1,0,0,1,0,0,0,0,1]],
  ['zero',new Array(9).fill(0)]
 ])bad(name+' '+p,()=>put(p+64,mat))
}
// Both overlap directions leave metadata valid and doubles finite.
for(const p of [B-48,B-63,last+144,last+159]){
 const args=stamp(S,A,B)
 if(p<B)memory.copy(memory,p,A,A+B-p)
 else memory.copy(memory,p,A,A+64)
 args[0]=p
 invoke('partial overlap '+p,args,null)
}
const other=structuredClone(S)
other.selected=other.rows[4].id
invoke('new explicit target',stamp(other,A,B),oracle(other))
const wrap= simple()
wrap.p[0]=Number.MAX_VALUE;wrap.rows[1].p[0]=-Number.MAX_VALUE
invoke('position overflow',stamp(wrap,A,B),null)
const dv= simple()
dv.v[2]=Number.MAX_VALUE;dv.rows[1].v[2]=-Number.MAX_VALUE
invoke('velocity overflow',stamp(dv,A,B),null)
console.log(JSON.stringify(report,null,2))
assert.equal(report.totalFailures,0)
assert.deepEqual([report.positive,report.negative,report.untouched],[174,472,646])
