// The browser's campaign buffer. Copy only the length returned by pack.
// Tests own the instance, format expectations and any field edits.
import assert from 'node:assert/strict'
const bufferStart=5440000

export function snapshot(g){
  const length=g.pack()
  return new Uint8Array(g.memory.buffer,bufferStart,length).slice()
}

export function importSave(g,bytes){
  new Uint8Array(g.memory.buffer,bufferStart,bytes.length).set(bytes)
  return g.unpack(bytes.length)
}

// Pass exports from a new instance. Continue from the title exactly once.
export function continueSave(g,bytes,label){
  assert.equal(importSave(g,bytes),1,label)
  g.boot(1)
  g.frame(0)
  g.key(1)
}

// Read only controls from the last frame. Do not trigger a redraw here.
export function actionIds(g){
  const view=new DataView(g.memory.buffer)
  return Array.from({length:g.actionCount.value},(_,i)=>view.getUint32(10016+20*i,true))
}
