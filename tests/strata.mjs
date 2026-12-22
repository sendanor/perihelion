// Exercise the same rules in a single page or in the linked game.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const path = process.env.STRATA_WASM || 'build/strata.wasm'
if (!process.env.STRATA_WASM) {
  const sibling = '../watt/target/debug/watt'
  const watt = process.env.WATT || (existsSync(sibling) ? sibling : 'watt')
  const run = (...args) => execFileSync(watt,args,{
    stdio:'inherit',env:{...process.env,LLVM_PROFILE_FILE:'build/compiler-%p.profraw'}
  })
  mkdirSync('build',{recursive:true})
  run('build','src/strata.watt','-o',path)

  // Each WATT case gets fresh memory. Add only fixture data and assertions
  // to a test copy so the game never ships preinstalled bases or test hooks.
  let fixture = readFileSync('src/strata.watt','utf8').trim()
    .replace('(module',';; @coverage lines >= 100%\n(module')
  function cases(name,...rows) {
    const start = fixture.indexOf('(func $deep_'+name+' ')
    assert.ok(start>=0)
    const end = fixture.indexOf('\n',start)
    const tests = rows.map(([id,args,result]) =>
      '    (test $'+id+' (args '+args.join(' ')+') (expect '+result+'))')
    fixture = fixture.slice(0,end)+'\n'+tests.join('\n')+fixture.slice(end)
  }
  cases('kind',['lookup',[0,29],5],['empty',[0,30],0])
  cases('check',['deep_access',[0,92,1],0],['no_access',[0,93,1],3],['full',[512,0,1],5])
  cases('place',['extend',[0,36,2],0],['duplicate',[0,27,1],2])
  cases('spent',['ice_ore',[0,1],6])
  cases('valid',['complete',[0],1],['missing_pad',[512],0],['oversized',[1024],0])
  const data = [
    [27,1],[295,1],[298,27],[388,3],[392,27,1,28,2,29,5],
    [512+388,32],[1024+388,33]
  ].map(([offset,...bytes]) =>
    '  (data (i32.const '+offset+') "'+bytes.map(b=>'\\'+b.toString(16).padStart(2,'0')).join('')+'")')
  writeFileSync('build/strata-check.watt',fixture.slice(0,-1)+data.join('\n')+'\n)\n')
  run('test','build/strata-check.watt','--coverage')
}

const g = new WebAssembly.Instance(new WebAssembly.Module(readFileSync(path))).exports
const mem = new Uint8Array(g.memory.buffer,0,65536)
const p = 65536-512
const site = mem.subarray(p)
const reset = pad => {
  mem.fill(0xa5)
  site.fill(0)
  if (pad!==undefined) {
    site[pad]=1
    site[295]=1
    site[298]=pad
  }
}
function valid(value) {
  const before = mem.slice()
  assert.equal(g.deep_valid(p),value)
  assert.deepEqual(mem,before)
}
function act(cell,kind,status) {
  const next = mem.slice()
  assert.equal(g.deep_check(p,cell,kind),status)
  assert.deepEqual(mem,next)
  assert.equal(g.deep_place(p,cell,kind),status)
  if (!status) next.set([cell,kind],p+392+2*next[p+388]++)
  assert.deepEqual(mem,next)
  valid(1)
}

// The two fractures on each level differ. All solid cells can be cut.
for (const world of [1,2]) {
  const open = []
  for (let cell=0;cell<128;cell++) {
    const rock = g.deep_rock(world,cell)
    if (!rock) open.push(cell)
    else assert.equal(rock,cell<64?1:2)
    for (let kind=1;kind<=5;kind++)
      assert.equal(g.deep_cost(world,cell,kind),[0,2,1,2,2,3][kind]+rock)
  }
  assert.deepEqual(open,world===1
    ? [12,20,24,25,26,27,28,29,30,31,36,44,64,72,73,81,82,90,91,99,100,108,109,117,118,126,127]
    : [2,10,19,27,36,44,53,61,94,95,100,101,106,107,112,113])
}

reset()
valid(1)
act(0,1,3)
reset(27)
site[295]=0
act(27,1,3)
site[295]=1
for (const [cell,kind] of [[-1,1],[128,1],[27,0],[27,6],[27,-1]]) act(cell,kind,1)
act(26,1,3)
act(27,1,0)
act(27,1,2)
act(28,5,4)
act(36,2,4)
act(28,2,0)
act(29,5,0)
assert.equal(g.deep_spent(p,1),6)
assert.equal(g.deep_spent(p,2),8)
act(30,2,4)
act(93,1,3)
act(91,1,0)
act(92,1,0)
act(99,2,0)
act(98,3,0)
act(107,4,0)
assert.equal(g.deep_spent(p,1),21)
assert.equal(g.deep_kind(p,91),1)
assert.equal(g.deep_kind(p,107),4)
assert.equal(g.deep_kind(p,127),0)

// Replaying the final graph alone would admit a lab ordered before its corridor.
const career = site.slice()
site[388]=255
assert.equal(g.deep_kind(p,27),0)
assert.equal(g.deep_spent(p,1),0)
assert.equal(g.deep_place(p,35,2),5)
site.set(career)
for (const [offset,v] of [[27,0],[298,28],[295,0],[388,33],[388,255],[392,128],[393,0],
  [395,6],[396,28],[398,93]]) {
  site[offset]=v
  valid(0)
  site.set(career)
}
site.set([29,5,28,2],394)
valid(0)
site.set(career)
for (let i=389;i<456;i++) {
  if (i>=392 && i<392+2*site[388]) continue
  site[i]=1
  valid(0)
  site[i]=0
}
valid(1)

// Compare all four edges and both floors against a Manhattan-distance oracle.
for (let pad=0;pad<64;pad++) {
  reset(pad)
  act(pad,1,0)
  act(pad+64,1,0)
  for (let cell=0;cell<128;cell++) {
    const distance = Math.abs((cell&7)-(pad&7))+Math.abs(((cell&63)>>3)-(pad>>3))
    assert.equal(g.deep_check(p,cell,2),distance===0?2:distance===1?0:4)
  }
}
reset(63)
act(63,1,0)
act(64,2,4)
act(71,2,4)
act(127,1,0)
act(119,2,0)
act(111,2,0)
act(103,2,0)
act(95,2,0)
act(87,2,0)
act(79,2,0)
act(71,2,0)
act(64,2,4)
for (let i=0;i<23;i++) {
  const row = Math.floor(i/7)
  act(64+row*8+(row%2?i%7:6-i%7),2,0)
}
act(62,2,5)
console.log('PASS strata • both fractures, prefix replay, all edges, exact writes and capacity')
