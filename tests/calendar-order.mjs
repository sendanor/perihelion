// Copyright Sendanor <info@sendanor.fi>
// SPDX-License-Identifier: FSL-1.1-MIT

// Run after landing.mjs --fixtures. Identical final balances can conceal a
// later crew refund posted ahead of an earlier signed freight receipt.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Session} from 'node:inspector'
import {actionIds,continueSave,snapshot} from './game-io.mjs'

const bytes=readFileSync(process.env.GAME_WASM || 'build/game.wasm')
const berth=readFileSync('build/land-berth.sav')
const session=new Session()
session.connect()
const debug=(method,params={})=>new Promise((resolve,reject)=>{
  session.post('Debugger.'+method,params,(err,result)=>err?reject(err):resolve(result))
})
let scriptId
session.on('Debugger.scriptParsed',({params:p})=>{
  if(p.scriptLanguage==='WebAssembly' && p.length===bytes.length) scriptId=p.scriptId
})
await debug('enable')
const code=new WebAssembly.Module(bytes)
function cold(save){
  const g=new WebAssembly.Instance(code).exports
  continueSave(g,save)
  assert.deepEqual(snapshot(g),new Uint8Array(save))
  return g
}

// Read the charter at each publication in the unmodified game. The linked
// compiler emits i32.const 3204, local.get <year>, i32.store align=4.
// Locate that unique write afresh and require an exact instruction boundary.
const stores=[...bytes.toString('latin1').matchAll(/\x41\x84\x19\x20[\x00-\x7f]\x36\x02\x00/g)]
assert.equal(stores.length,1,'expected one charter year store')
const location={scriptId,lineNumber:0,columnNumber:stores[0].index+stores[0][0].length}
const breakpoint=await debug('setBreakpoint',{location})
assert.deepEqual(breakpoint.actualLocation,location)
let history,memory
session.on('Debugger.paused',()=>{
  try {
    // Year, district grant, signed receipts, Kio result, net credits.
    if(history) history.push([3204,3720,3608,5164,3208].map(p=>memory.getInt32(p,true)))
  } finally { session.post('Debugger.resume') }
})
function wait(save,periods,reload=false){
  let g=cold(save)
  history=[]
  for(const years of periods){
    memory=new DataView(g.memory.buffer)
    g.advance(years)
    if(reload && g.year()===20) g=cold(snapshot(g))
  }
  const result={history,save:snapshot(g)}
  history=null
  return result
}

const charter=cold(berth)
charter.advance(999)
assert.deepEqual(snapshot(charter),new Uint8Array(berth))
charter.frontier_init()
charter.advance(18)
charter.convoy_act(180)
const dispatch=snapshot(charter)
try {
  for(const year of [21,18,20]){
    const g=cold(dispatch)
    g.advance(year-18)
    // Open the Veil before booking to retain the crew record on disk.
    for(const id of [99,108,291,338,341]){
      g.frame(0)
      assert.ok(actionIds(g).includes(id),'unavailable action '+id)
      g.touch_action(g.scene.value,id)
    }
    const booked=snapshot(g)
    const annual=wait(booked,Array(10).fill(1))
    const jump=wait(booked,[10])
    assert.deepEqual(jump.save,annual.save)
    const expected=Array.from({length:10},(_,i)=>{
      const y=year+i+1,paid=Number(y>=23),refund=Number(y>=year+3)
      return [y,y>=20?20:0,paid,refund,-2+4*paid+refund]
    })
    assert.deepEqual(annual.history,expected)
    assert.deepEqual(jump.history,expected,'ten-year order with Kio dispatched in Y'+year)
    if(year===18) assert.deepEqual(wait(booked,[2,8],true),annual)
  }
} finally { session.disconnect() }

const capped=cold(dispatch)
for(const delta of [0,-1,-2147483648]) capped.advance(delta)
assert.deepEqual(snapshot(capped),dispatch)
capped.advance(2147483647)
assert.equal(capped.year(),999)
const end=snapshot(capped)
const restored=cold(end)
restored.advance(1)
assert.deepEqual(snapshot(restored),end)
console.log('PASS annual, jumped and cold charter postings, invalid waits and year 999')
