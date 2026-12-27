// Start with the first real berth from landing.mjs --fixtures. No injected
// balances, offer stages, changed checksums or shipping test interfaces.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {actionIds,continueSave,snapshot} from './game-io.mjs'

const code=new WebAssembly.Module(readFileSync(process.env.GAME_WASM||'build/game.wasm'))
const berth=readFileSync('build/land-berth.sav')
const hash=bytes=>createHash('sha256').update(bytes).digest('hex')
assert.equal(hash(berth),'97d5fdce09a3e886f3005f363ed139e7d7fbe180e3d363fc36b9b28b4d47a8d8')
export const open=bytes=>{
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,bytes,'read offer checkpoint')
  g.hd.value=1
  return g
}
export const word=(g,p)=>new DataView(g.memory.buffer).getUint32(p,true)
export const save=g=>Buffer.from(snapshot(g))
export function act(g,...ids){
  for(const id of ids){
    g.frame(0)
    assert.ok(actionIds(g).includes(id),'unavailable row '+id+' on '+g.scene.value)
    g.site_touch(g.scene.value,id,g.site_epoch.value)
  }
}
function departure(name){
  const g=open(berth)
  const go=(...ids)=>act(g,...ids)
  function key(k){g.frame(0);g.key(k)}
  function wait(n){for(let i=0;i<n;i++)g.update(0)}
  function fly(port){
    key(7)
    for(let i=0;i<8500 && word(g,44)!==port;i++)g.update(0)
    assert.equal(word(g,44),port)
  }
  function tune(n){
    go(15,55)
    for(let i=0;i<n;i++)g.key(6)
    key(1)
  }
  if(name==='mill'){
    go(99,101,111,114,115)
    key(2);key(2)
    go(15,53,84);fly(0)
    go(15,60,84);fly(2)
  }else if(name==='tide'){
    go(15,54,84);fly(0)
    tune(17);go(56,57,59,61);fly(2)
    go(15,65,67);wait(420)
    go(15,68,84);fly(2)
    tune(22);go(70,72);wait(420)
  }else if(['record','chair','prior'].includes(name)){
    go(99,108,291,330);key(2)
    if(name!=='record'){
      key(2);go(104,212,216)
      if(name==='chair')go(212,216)
      else for(let i=0;i<4;i++)go(211,216)
      key(2);go(108)
    }
    go(282,285,288);wait(241);fly(2)
    go(99,291)
    if(name!=='record')go(333)
  }else{
    assert.equal(name,'tern')
    go(99,108,281,285,288);wait(241);fly(2)
    go(99,294,297,461)
  }
  return save(g)
}

// Each hash was measured on the unchanged earlier release candidate.
export const paths=[
  ['mill',[99],105,105,[6,12],[6,8],'2ee3fc630830c1c5be5b09ccbb33b5b35b662f3febc9bca67585c9c47b409d34'],
  ['tide',[99,108,294,611],550,551,[6,0],[5,0],'dbff5915c54928cd758ad1a6abbf9c48dd94a599cf8d91ada5b158d7f91e0280'],
  ['tern',[99,294,297],463,465,[2,0],[1,0],'8dfb39dac34c37fdddff9568fb24a4bc414aa9d13d351a7a8132a2169559bd76']
].map(([name,menu,first,next,before,after,sha])=>{
  const seed=departure(name)
  assert.equal(hash(seed),sha,name+' checkpoint')
  return {name,menu,first,next,before,after,seed}
})

// Keep the clock shop, the note and the dust measurement on the same
// first berth. The archive requires one report and one complete journey
// through its library, all selected through the visible action table.
export function followUps(){
  const seam=[99,108,613,614],archive=[99,108,613,615]
  const g=open(berth)
  act(g,...archive,661,663,664,665,100,614,630,631,633,100,615,666)
  const measured=save(g)
  assert.equal(hash(measured),'e44ca95d4e44719145fe931c7c14a596eec7a5ffdee53277582c9b8fc04fc034')
  // Open the field selector cold. The previous tuning command has
  // already committed, and no contact from that document is pending.
  const tuned=open(berth)
  act(tuned,...seam,630)
  const field=save(tuned)
  assert.equal(hash(field),'987aa86432b4eb3af82e18d4c7830da1562218320c48b5af02c6623876cdd0eb')
  const labels={
    432:'+4 CR',433:'5 CR',667:'EXPECT 0.40',668:'EXPECT 0.60',
    669:'FIT SENSOR FOR 1 CR',630:'RING THE GLASS',631:'1 CR',632:'2 CR',
    636:'TRY 10 M',633:'WAIT UNTIL THE REPORT'
  }
  return [
    ['linnet',berth,[99,108,294,296,431],432,433,6,1],
    ['line',measured,archive,668,669,1,0],
    ['curve',measured,archive,667,669,1,0],
    ['shortcut',berth,seam,630,632,2,0],
    ['radius',berth,seam,630,636,2,2],
    ['report',field,seam,632,633,0,0],
    ['probe',field,seam,631,633,1,1]
  ].map(([name,seed,menu,first,next,before,after])=>
    ({name,seed,menu,first,next,before:[before,0],after:[after,0],
      labels:[labels[first],labels[next]]}))
}

// A trial team and an expedition crew are separate commitments. Use
// actual departures so the release and command dates survive replay.
export function beforeHandover(){
  const seed=departure('prior')
  assert.equal(hash(seed),'f6b6901a66a422a30d84955c08596b546027c217de03351e7a1c6b66c7b7fb71')
  return seed
}
export function teamPaths(){
  const lab=[99,102],crew=[99,291]
  function bench(action,sha){
    const g=open(paths.find(p=>p.name==='mill').seed)
    act(g,...lab,140)
    if(action)act(g,action)
    const seed=save(g)
    assert.equal(hash(seed),sha)
    return seed
  }
  const idle=bench(0,'9edda6fcdb0e7b99d7767ebaf12b49b753bd5109ea23bafa1cd073507c825e12')
  const amber=bench(146,'137f966aa5c8ea8ba82f0878fde7f2ae3d17b78d3f646763f6688052307ebbfa')
  const blue=bench(147,'3130986e16e82c0595cf400fd674c98932627e1b8b2d9c2fceaa5d535626600c')
  const plates=bench(149,'81a41fdebeda638143769e97e84802d84404cfa540bcd8d3f2b2c4c9edf1c3a1')
  const record=departure('record'),chair=departure('chair')
  assert.equal(hash(record),'a9eb17be67c33b89063d88cf8872fa54a8b41243b4c760872a4447e3f7018bce')
  assert.equal(hash(chair),'9b70b907d27a407604e0917c3e7bddbb5e3774afdce9fe49fc4f83b350fbbf22')
  const labels={
    146:'TEST AMBER ECHO',147:'TEST BLUE ECHO',148:'CANCEL AND REFUND TRIAL',
    149:'RESERVE 8 PLATES',150:'RELEASE 8 RESERVED PLATES',
    333:'KEEP THE RECORD PRIVATE',334:'SEND BOTH READINGS',335:'REVIEW TERMS',
    336:'GIVE NIA EXPEDITION COMMAND',337:'RELEASE THE TEAM'
  }
  return [
    ['blue',amber,lab,148,147,6,4],
    ['amber',blue,lab,148,146,6,4],
    ['reserve',plates,lab,150,149,6,5],
    ['release',idle,lab,149,150,5,6],
    ['private',record,crew,333,337,1,1],
    ['publish',record,crew,334,337,5,5],
    ['review',chair,crew,335,336,1,1]
  ].map(([name,seed,menu,first,next,before,after])=>{
    const ore=menu===lab?12:0
    return {name,seed,menu,first,next,before:[before,ore],after:[after,ore],labels:[labels[first],labels[next]]}
  })
}
