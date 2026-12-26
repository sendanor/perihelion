// Build a local fault control from the linked game. Only the private
// ascent forecast's 4800-step cap becomes one step. Never use as production.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
const [source,dest]=process.argv.slice(2)
assert(source&&dest&&resolve(source)!==resolve(dest),'usage: node tests/return-heat-cap-control.mjs GAME_WASM CONTROL_WASM')
const bytes=readFileSync(source)
assert(WebAssembly.validate(bytes))
let p=8
function read(){
  let n=0
  for(let shift=0;shift<=28;shift+=7){
    const b=bytes[p++];n|=(b&127)<<shift
    if(b<128)return n>>>0
  }
  throw Error('Bad unsigned LEB')
}
function leb(n,width=1){
  const a=[]
  do{const v=n&127;n>>>=7;a.push(v|(n||a.length+1<width?128:0))}while(n||a.length<width)
  return Buffer.from(a)
}
const exports=new Map(),bodies=[]
let start,end
while(p<bytes.length){
  const tagAt=p,tag=bytes[p++],size=read(),stop=p+size
  if(tag===7){
    const count=read()
    for(let i=0;i<count;i++){
      const len=read(),name=bytes.subarray(p,p+len).toString();p+=len
      const kind=bytes[p++],index=read()
      if(kind===0)exports.set(name,index)
    }
    assert.equal(p,stop)
  }
  if(tag===10){
    start=tagAt;end=stop
    const count=read()
    for(let i=0;i<count;i++){
      const len=read();bodies.push(bytes.subarray(p,p+len));p+=len
    }
    assert.equal(p,stop)
  }
  p=stop
}
assert.ok(start&&end&&exports.has('ascend')&&exports.has('climb'))
// ascend, climb and the exact loop-bound branch uniquely identify the
// private return trial in the linked candidate; refuse another shape.
const call=name=>Buffer.concat([Buffer.from([16]),leb(exports.get(name))])
const cap=Buffer.from([65,192,37,73,13,0]),short=Buffer.from([65,1,73,13,0])
const matches=bodies.map((body,i)=>({body,i})).filter(({body})=>body.includes(call('ascend'))&&body.includes(call('climb'))&&body.includes(cap))
assert.equal(matches.length,1,'private trial must be unambiguous')
const {body,i}=matches[0],at=body.indexOf(cap)
assert.equal(at,body.lastIndexOf(cap))
bodies[i]=Buffer.concat([body.subarray(0,at),short,body.subarray(at+cap.length)])
const payload=Buffer.concat([leb(bodies.length),...bodies.flatMap(b=>[leb(b.length,5),b])])
const result=Buffer.concat([bytes.subarray(0,start),Buffer.from([10]),leb(payload.length,5),payload,bytes.subarray(end)])
assert(WebAssembly.validate(result))
writeFileSync(dest,result,{flag:'wx'})
console.log('PASS isolated capped ascent forecast control at function',i)
