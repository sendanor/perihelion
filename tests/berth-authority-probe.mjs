// Standalone FL06 diagnostic. Compare displayed controls with six internal
// service entry points on one real campaign. No file or flight field edits.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {actionIds,continueSave,importSave,snapshot} from './game-io.mjs'
import {stage} from './lander-state.mjs'

const sha=b=>createHash('sha256').update(b).digest('hex')
const wasm=readFileSync(process.env.GAME_WASM||'build/game.wasm')
const berth=Uint8Array.from(readFileSync('build/land-berth.sav'))
const baseline='c13771bb8cf7f698b0b051e150e7837c79c1ac1d6bc819e06106e1cccb8e6897'
assert.equal(sha(berth),'97d5fdce09a3e886f3005f363ed139e7d7fbe180e3d363fc36b9b28b4d47a8d8')
const strict=process.argv[2]==='--require-mooring'
// Keep the forensic control pinned. Run the same service checks against
// the current game when explicitly requiring the corrected behavior.
if(!strict)assert.equal(sha(wasm),baseline)
assert.equal(process.argv.length,strict?3:2)
const code=new WebAssembly.Module(wasm)
const fresh=()=>new WebAssembly.Instance(code).exports
let g,view
const word=p=>view.getUint32(p,true)
const save=()=>snapshot(g)
function cold(bytes){
  g=fresh()
  view=new DataView(g.memory.buffer)
  continueSave(g,bytes)
  assert.deepEqual(save(),bytes)
}
function act(...ids){
  for(const id of ids){
    g.frame(0)
    assert.ok(actionIds(g).includes(id),'unavailable '+id+' on '+g.scene.value)
    g.site_touch(g.scene.value,id,g.site_epoch.value)
  }
}
function tick(n){while(n-->0)g.update(0)}
function fly(port){
  g.key(7)
  for(let n=0;n<8000&&word(44)!==port;n++)g.update(0)
  assert.equal(word(44),port)
}
function channel(steps){
  act(15,55)
  for(let i=0;i<steps;i++){g.frame(0);g.key(6)}
  g.frame(0)
  g.key(1)
}

// Finish the Lyra round trip so the relay has its required homecoming.
// Open both service directories to persist their records before forking.
cold(berth)
act(15,54,84)
fly(0)
channel(17)
act(56,57,59,61)
fly(2)
act(15,65,67)
tick(420)
act(15,68,84)
fly(2)
channel(22)
act(70,72)
tick(420)
assert.deepEqual([word(0),word(2640),word(2608)],[16878,24,3])
act(99,108,294,611)
cold(save())
act(99,108,619,622)
const dock=save()
assert.equal(dock.length,9540)

const stock=[6,1000,0,100,0,0,0,3]
const facts=()=>[g.funds(),g.refit_mass(),word(3460),g.passage_cash(),g.tides_cargo(),
  word(7101792),word(4160),word(2612)]
// Operation, visible command, page, route and expected effects in facts().
const rules=[
  ['refit_act',260,22,[99,106],{0:4,1:900,2:1}],
  ['passage_act',752,42,[99,108,619,620],{3:80}],
  ['tides_act',811,44,[99,108,619,622],{4:1}],
  ['guild_act',840,45,[99,108,619,623],{5:1}],
  ['sight_act',520,33,[99,108,294,610],{6:1}],
  ['relay_act',550,34,[99,108,294,611],{7:1}]
]
const menu=new Map()
for(const [name,id,page,route,changes] of rules){
  cold(dock)
  assert.deepEqual(facts(),stock)
  act(...route)
  assert.equal(g.scene.value,page)
  assert.deepEqual(save(),dock)
  act(id)
  const expected=Object.assign([...stock],changes)
  assert.deepEqual(facts(),expected,name)
  menu.set(name,save())
  cold(menu.get(name))
  assert.deepEqual(facts(),expected)
}

function windowAtNacre(bytes){
  cold(bytes)
  act(99,101,930,1100,1103)
  if(word(7103968)===1){
    act(1104)
    for(let i=0;i<400&&word(7103968)===1;i++)tick(1)
  }
  assert.deepEqual([word(7103956),word(7103960),word(7103964),word(7103968),word(0)],
    [1,0,0,2,21956])
  return save()
}
function startTransfer(bytes){
  windowAtNacre(bytes)
  act(1105)
  assert.equal(word(7103968),4)
  tick(1)
  assert.deepEqual([word(0),word(7103976)],[21957,10000])
  return save()
}
function descend(bytes){
  cold(bytes)
  act(99,101,930,931)
  tick(1)
  assert.equal(stage(g),1)
  return save()
}
const states=new Map([['docked',dock]])
cold(dock)
act(1120)
tick(1)
assert.equal(word(44),3)
states.set('lane',save())
cold(dock)
act(99,108,282,287,286,289)
tick(1)
assert.equal(g.scene.value,27)
states.set('passage',save())
states.set('descent',descend(dock))
states.set('transfer',startTransfer(dock))

// A legitimate workshop visit before the same burn gives a lighter hull
// its own lower charge. Do not repair a mismatch by weakening the reader.
const price=mass=>Math.ceil(3136*60*mass/(6000*1000))
function receipt(bytes,mass){
  cold(bytes)
  assert.deepEqual([g.refit_mass(),g.refit_thrust(),word(100),word(144)],
    [mass,6000,10000-price(mass),13144+price(mass)])
}
// The legal order matters. Apply each visible service at Kestrel before
// flying. Keep every legitimate result as a positive restore control.
const legal=new Map()
for(const [name,id] of rules){
  const before=menu.get(name)
  for(const [state,route] of [['descent',descend],['transfer',startTransfer]]){
    const bytes=route(before)
    cold(bytes)
    if(id===550)assert.equal(word(2684),16878)
    legal.set(state+'/'+id,bytes)
  }
}
receipt(legal.get('transfer/260'),900)
receipt(states.get('transfer'),1000)
assert.deepEqual([price(900),price(1000)],[29,32])

// Separate timing witness on the frozen engine. Both direct-rule calls
// are intentionally outside the UI. Fork the same C21956 window without
// a single update between the order and injection in either direction.
if(!strict){
  const window=windowAtNacre(dock)
  assert.deepEqual([word(100),word(144)],[10000,13144])
  const witness=[]
  for(const early of [true,false]){
    cold(window)
    if(early)g.refit_act(260)
    act(1105)
    if(!early)g.refit_act(260)
    const bytes=save()
    assert.equal(bytes.length,9540)
    assert.deepEqual([word(0),word(7103968),g.funds(),g.refit_mass()],[21956,4,4,900])
    assert.deepEqual([word(100),word(144)],early?[9971,13173]:[9968,13176])
    assert.equal(importSave(fresh(),bytes),Number(early))
    witness.push(bytes)
  }
  const [first,second]=witness
  const offsets=Array.from(first.keys()).filter(i=>first[i]!==second[i])
  assert.deepEqual(offsets,[100,144,464,465,466,467,696,697,698,699,1340,1341,1342,1343,9536,9537,9538,9539])
  console.log(JSON.stringify({C:21956,window:sha(window),early:sha(first),late:sha(second),offsets}))
}

const unauthorized=[],unreadable=[],identical=[]
let hidden=0
for(const [state,start] of states){
  cold(start)
  const scene=g.scene.value
  assert.equal(scene,{docked:1,lane:1,passage:27,descent:49,transfer:63}[state])
  for(const [name,id,page,,changes] of rules){
    cold(start)
    g.frame(0)
    assert.ok(!actionIds(g).includes(id))
    const epoch=g.site_epoch.value
    for(const attempt of [
      ()=>g.site_touch(page,id,epoch),
      ()=>g.site_touch(scene,id,epoch),
      ()=>g.touch_action(scene,id)
    ]){
      attempt()
      assert.equal(g.scene.value,scene)
      assert.deepEqual(save(),start)
      hidden++
    }

    // Isolate the exported rule from the normal scene dispatcher.
    cold(start)
    const before=facts()
    g[name](id)
    const after=facts(),end=save()
    const changed=sha(start)!==sha(end)
    const readable=importSave(fresh(),end)
    const earlier=legal.get(state+'/'+id)
    const original=earlier?sha(earlier):null
    if(earlier&&sha(end)===original){
      assert.deepEqual(end,earlier)
      identical.push([state,id])
    }
    if(state==='docked')assert.deepEqual(end,menu.get(name))
    if(changed){
      assert.deepEqual(after,Object.assign([...before],changes))
      if(state!=='docked')unauthorized.push([state,id])
      if(id===550)assert.equal(word(2684),word(0))
    }else assert.deepEqual(after,before)
    const tank=word(100)
    if(readable){
      cold(end)
      assert.deepEqual(facts(),after)
      if(changed&&id===550)assert.equal(word(2684),word(0))
    }else{
      unreadable.push([state,id])
      assert.deepEqual([state,id,tank],['transfer',260,9968])
      // A refused candidate must not replace the live flight.
      cold(start)
      const offered=end.slice()
      assert.equal(importSave(g,offered),0)
      assert.deepEqual(new Uint8Array(g.memory.buffer,5440000,end.length),end)
      assert.deepEqual(save(),start)
      // Independent, discarded control. Restore the original mass via
      // the matching sale, keeping the lost credit and the original burn.
      g.refit_act(260)
      assert.deepEqual(save(),end)
      g.refit_act(262)
      receipt(save(),1000)
      assert.equal(g.funds(),5)
    }
    console.log(JSON.stringify({state,scene,id,changed,readable,tank,before,after,start:sha(start),end:sha(end),original}))
  }
}
assert.equal(hidden,90)
console.log(JSON.stringify({hidden,unauthorized,unreadable,identical}))
if(strict){
  assert.deepEqual(unauthorized,[],'SERVICE OUTSIDE BERTH: a rule accepted the stored lane berth')
}else{
  assert.deepEqual(unauthorized,['descent','transfer'].flatMap(state=>rules.map(([,id])=>[state,id])))
  assert.deepEqual(unreadable,[['transfer',260]])
  assert.deepEqual(identical,unauthorized.filter(([state,id])=>
    state!=='transfer'||(id!==260&&id!==550)))
}

// Preserve each control's legitimate ordering. A planner must first be
// closed before a station service may change the quoted mass.
if(strict){
  assert.deepEqual(unreadable,[])
  let checks=0
  function guard(label){
    const bytes=save(),scene=g.scene.value,record=facts()
    g.request() // consume the preceding legitimate transition's request
    for(const [name,id] of [...rules,['passage_act',757],['passage_act',758]]){
      const what=label+'/'+id
      g[name](id)
      assert.equal(g.request(),0,what+' save request')
      assert.equal(g.scene.value,scene,what+' scene')
      assert.deepEqual(facts(),record,what+' payment')
      assert.deepEqual(save(),bytes,what+' bytes')
      checks++
    }
  }
  for(const [state,start] of states){
    if(state==='docked')continue
    cold(start)
    guard(state)
  }

  const window=windowAtNacre(dock)
  cold(window)
  guard('pre-burn')
  act(1105)
  guard('committed')
  tick(1)
  assert.deepEqual(save(),states.get('transfer'))
  receipt(save(),1000)
  function warp(){
    act(1104)
    for(let i=0;i<400&&word(7103968)===4;i++)tick(1)
  }
  warp()
  if(word(7103968)===5){
    guard('correction')
    act(1108)
    warp()
  }
  assert.equal(word(7103968),6)
  guard('unmatched')
  act(1109)
  assert.equal(word(7103968),7)
  cold(save())
  guard('matched remote')
  cold(window)
  act(1111)
  assert.equal(word(7103956),0)
  cold(save())
  act(99,106,260)
  assert.deepEqual(facts(),Object.assign([...stock],{0:4,1:900,2:1}))
  cold(save())
  assert.equal(g.refit_mass(),900)

  cold(states.get('descent'))
  for(let i=0;i<6000&&stage(g)===1;i++)tick(1)
  assert.equal(stage(g),3)
  guard('touchdown')
  act(936)
  assert.equal(stage(g),2)
  guard('ascent')
  for(let i=0;i<6000&&stage(g)===2;i++)tick(1)
  assert.equal(stage(g),4)
  cold(save())
  guard('local orbit')
  act(998)
  tick(1)
  guard('free orbit')
  console.log(JSON.stringify({checks,legal:legal.size,closedPlannerMass:900}))
}

// Phase-four context and the four local charter panels also expose
// low-level operations. Open a real convoy window, then fork at the
// departure berth. No scene IDs or fields are patched in these tests.
if(strict){
  cold(dock)
  act(99,104,211,216)
  const open=save()
  assert.deepEqual([g.year(),g.funds(),g.convoy_window(g.year())],[2,6,2])
  const routes=new Map()
  cold(open)
  act(1120)
  tick(1)
  routes.set('corridor',save())
  cold(open)
  act(99,108,282,287,286,289)
  tick(1)
  routes.set('crossing',save())
  routes.set('descent',descend(open))
  routes.set('pre-burn',windowAtNacre(open))
  routes.set('transfer',startTransfer(open))
  const operations=[
    ['quarry_act',[111,114],()=>assert.equal(g.funds(),5)],
    ['foundry_act',[140],()=>assert.equal(word(3392),1)],
    ['convoy_act',[180],()=>assert.equal(g.funds(),5)],
    ['calendar_act',[212,216],()=>assert.equal(g.year(),12)],
    // The local and Veil directories share these same contracts. Recheck
    // both the dated entries and the financial consequence after reload.
    ['crew_act',[330],()=>assert.deepEqual([word(5120),word(5124),g.funds()],[1,3,5])],
    ['crew_act',[342],()=>assert.deepEqual([word(5152),word(5156),g.funds()],[2,3,4])],
    ['flotilla_act',[781],()=>assert.deepEqual([word(7101280),word(7101284),g.funds()],[3,1,5])],
    ['watch_act',[880],()=>assert.deepEqual([word(7102048),g.funds()],[1,4])],
    ['beacon_act',[432],()=>assert.deepEqual([word(6688),g.funds()],[3,10])],
    ['signals_act',[690],()=>assert.deepEqual([word(7100512),g.funds()],[1,6])],
    ['habitat_act',[400],()=>assert.deepEqual([word(6144),word(6148),g.funds()],[1,2,6])],
    ['command',[1],()=>assert.equal(word(44),3)]
  ]
  const errors=[]
  let denied=0
  for(const [name,ids,positive] of operations){
    cold(open)
    for(const id of ids)g[name](id)
    assert.notEqual(sha(save()),sha(open),name)
    positive()
    cold(save())
    positive()
    for(const [route,bytes] of routes){
      // A flying corridor ship still owns its approach and dock command.
      if(route==='corridor'&&name==='command')continue
      cold(bytes)
      g.frame(0)
      const scene=g.scene.value,options=actionIds(g)
      g.request()
      for(const id of ids)g[name](id)
      const result=save(),io=g.request()
      if(sha(result)!==sha(bytes)||g.scene.value!==scene||io!==0){
        errors.push({route,name,io,readable:importSave(fresh(),result)})
        continue
      }
      assert.deepEqual(result,bytes)
      assert.deepEqual(actionIds(g),options)
      denied++
    }
  }
  console.log(JSON.stringify({orders:operations.length,denied,errors}))
  assert.deepEqual(errors,[],'A second command path reused the stored berth')
  assert.equal(denied,59)
}
