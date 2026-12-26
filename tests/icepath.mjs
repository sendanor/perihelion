// Run the standalone strata suite first. Reuse its validated geology,
// construction tests and coverage floor on a new test-only copy.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync, readFileSync, writeFileSync} from 'node:fs'

assert.ok(!process.env.STRATA_WASM, 'Run the standalone suite without STRATA_WASM')
await import('./strata.mjs')
const watt=process.env.WATT || (existsSync('../watt/target/debug/watt')?'../watt/target/debug/watt':'watt')
const run=(...args)=>execFileSync(watt,args,{
  stdio:'inherit',env:{...process.env,LLVM_PROFILE_FILE:'build/compiler-%p.profraw'}
})
const read=path=>readFileSync(path,'utf8').trimEnd()
const base=read('build/strata-check.watt')
const path=read('src/icepath.watt').split('(module')[1]
assert.match(base,/^;; @coverage lines >= 100%$/m)
let source=base.slice(0,-1)+path.slice(0,-1)
function expose(name, ...cases){
  const fn='(func $ice_'+name+' '
  assert.ok(source.includes(fn))
  source=source.replace(fn,fn+'(export "ice_'+name+'") ')
  const at=source.indexOf('\n',source.indexOf(fn))
  const tests=cases.map(([id,args,result])=>'    (test $'+id+' (args '+args.join(' ')+') (expect '+result+'))')
  source=source.slice(0,at)+'\n'+tests.join('\n')+source.slice(at)
}
expose('tile',['outside',[1536,64],0],['store',[1536,11],4],
  ['cut',[1536,18],7],['wall',[1536,17],0],['gallery',[1536,24],6])
expose('bored',['drilled',[1536,18],1],['other_deck',[1536,82],0])
expose('extra',['open_cut',[1536],1])
expose('reach')
expose('cut')
expose('valid',['old_save',[0,0,0],1],['connected',[1536,19,12],1],
  ['upper_19',[1536,20,0],1],['lower_83',[1536,84,0],0],
  ['isolated',[2048,0,0],0],['natural',[2560,0,0],0],
  ['in_wall',[1536,18,0],0],['outside_store',[1536,0,65],0],['wrong_kind',[1536,0,20],0])
// Site 1536 has a shaft at 27, a corridor at 19, store at 11 and bore at 18.
// The other two sites contain an isolated hole and a drilling claim in open ice.
const boreMaskOffset=472
const data=[
  [1536+27,1],[1536+295,1],[1536+298,27],[1536+388,3],
  [1536+392,27,1,19,2,11,4],
  [1536+boreMaskOffset+2,4],[2048+boreMaskOffset,1],[2560+boreMaskOffset+3,1]
]
for(const [offset,...bytes] of data)
  source+='  (data (i32.const '+offset+') "'+bytes.map(b=>'\\'+b.toString(16).padStart(2,'0')).join('')+'")\n'
source+=`  (func (export "bore_at_far_corner") (result i32)
    (test $last_bit (args) (expect 1))
    (call $ice_cut (i32.const 0) (i32.const 63))
    (call $ice_bored (i32.const 0) (i32.const 63)))
  ;; Check the save layout separately from the reader and writer that share it.
  (func (export "coast_size") (result i32)
    (test $site_bytes (args) (expect 512))
    (sizeof $Coast))
  (func (export "coast_alignment") (result i32)
    (test $natural_alignment (args) (expect 8))
    (alignof $Coast))
  (func (export "coast_bore_offset") (result i32)
    (test $saved_mask (args) (expect 472))
    (offsetof $Coast $bores))
)
`
writeFileSync('build/icepath-check.watt',source)
run('build','build/icepath-check.watt','-o','build/icepath.wasm')
run('test','build/icepath-check.watt','--coverage')

// Compare WATT's flood fill with a coordinate walk that never uses bit shifts
// for neighbour discovery. Test near the end of the page and check sentinels.
const binary=process.env.ICEPATH_WASM || 'build/icepath.wasm'
const g=new WebAssembly.Instance(new WebAssembly.Module(readFileSync(binary))).exports
const mem=new Uint8Array(g.memory.buffer)
const siteBytes=512
const p=mem.length-siteBytes-1
const site=mem.subarray(p,p+siteBytes)
const mask=new DataView(mem.buffer,p+boreMaskOffset,8)
const natural=new Set([12,20,24,25,26,27,28,29,30,31,36,44])
const bit=i=>1n<<BigInt(i)
function reset(pad=27){
  mem.fill(0xa5)
  site.fill(0)
  site[pad]=1
  site[295]=1
  site[298]=pad
}
function cut(i){
  const before=mem.slice()
  if(i>=0 && i<64)before[p+boreMaskOffset+Math.floor(i/8)]|=2**(i%8)
  g.ice_cut(p,i)
  assert.deepEqual(mem,before)
}
function check(){
  const before=mem.slice()
  assert.equal(g.deep_valid(p),1)
  const open=new Set(natural)
  const holes=[], built=new Map()
  for(let n=0;n<site[388];n++){
    const cell=site[392+2*n]
    if(cell<64)built.set(cell,site[393+2*n])
  }
  for(let i=0;i<64;i++){
    const bored=Boolean(mask.getBigUint64(0,true)&bit(i))
    assert.equal(g.ice_bored(p,i),Number(bored))
    if(bored)holes.push(i)
    if(bored || built.has(i))open.add(i)
    assert.equal(g.ice_tile(p,i),built.get(i) ?? (bored?7:natural.has(i)?6:0))
  }
  const seen=new Set([24])
  for(const i of seen){
    for(const [x,y] of [[i%8-1,i>>3],[i%8+1,i>>3],[i%8,(i>>3)-1],[i%8,(i>>3)+1]]){
      const j=8*y+x
      if(x>=0 && x<8 && y>=0 && y<8 && open.has(j))seen.add(j)
    }
  }
  assert.equal(BigInt.asUintN(64,g.ice_reach(p)),[...seen].reduce((n,i)=>n+bit(i),0n))
  assert.equal(g.ice_extra(p),holes.filter(i=>!built.has(i)).length)
  const valid=holes.every(i=>!natural.has(i) && seen.has(i))
  assert.equal(g.ice_valid(p,0,0),Number(valid))
  for(let i=0;i<64;i++){
    assert.equal(g.ice_valid(p,i+1,0),Number(valid && seen.has(i)))
    assert.equal(g.ice_valid(p,0,i+1),Number(valid && seen.has(i) && built.get(i)===4))
  }
  assert.deepEqual(mem,before)
}

reset()
check()
for(const i of [-1,64,83,127,128]){
  cut(i)
  assert.equal(g.ice_bored(p,i),0)
  assert.equal(g.ice_tile(p,i),0)
}
for(const biased of [-1,65,128,255]){
  assert.equal(g.ice_valid(p,biased,0),0)
  assert.equal(g.ice_valid(p,0,biased),0)
}
for(let i=0;i<64;i++){
  reset()
  cut(i)
  cut(i)
  check()
  reset()
  for(let j=0;j<64;j++)if(j!==i && !natural.has(j))cut(j)
  check()
}
reset()
cut(15)
cut(16)
assert.equal(g.ice_valid(p,0,0),0,'15 and 16 are on opposite edges')
check()
reset()
for(const i of [39,47,55,63])cut(i)
assert.equal(g.ice_valid(p,64,0),1)
check()

// Connect bits 0 and 19 as well as 63. A lower tile must stay invalid
// even when its upper counterpart is drilled and reachable.
for(const i of [16,8,0,19])cut(i)
for(const upper of [0,19,63]){
  const lower=upper+64
  assert.equal(g.ice_bored(p,upper),1)
  assert.equal(g.ice_bored(p,lower),0)
  assert.equal(g.ice_valid(p,upper+1,0),1)
  assert.equal(g.ice_valid(p,lower+1,0),0,`lower tile ${lower} aliases ${upper} in save`)
}
check()

// Slot 19 is already paid for as a bore. The shaft, corridor and store
// replace raw rock costs exactly once. Lower 83 must not alias upper 19.
reset(19)
cut(19)
assert.equal(g.ice_extra(p),1)
for(const [cell,kind] of [[19,1],[83,1],[11,2],[10,4]]){
  assert.equal(g.deep_place(p,cell,kind),0)
  check()
}
assert.equal(g.ice_valid(p,11,11),1)
assert.equal(g.ice_extra(p),0)
assert.equal(g.deep_spent(p,1),12)
reset(27)
cut(19)
for(const [cell,kind] of [[27,1],[91,1],[83,2]])assert.equal(g.deep_place(p,cell,kind),0)
assert.equal(g.ice_extra(p),1)
check()
assert.equal(g.deep_place(p,19,2),0)
assert.equal(g.ice_extra(p),0)
check()

// A store can connect to a surface shaft and remain isolated from the cave.
reset(0)
for(const [cell,kind] of [[0,1],[1,2],[2,4]])assert.equal(g.deep_place(p,cell,kind),0)
assert.equal(g.ice_valid(p,0,3),0)
check()
cut(16)
cut(8)
assert.equal(g.ice_valid(p,0,3),1)
check()
console.log('PASS Coast galleries, all single bores and walls, reachable stores, upper and lower charges')
