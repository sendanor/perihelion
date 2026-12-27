import {snapshot} from './game-io.mjs'

// A synthetic control for disposable test instances only. Keep the
// propellant ledger balanced and release guidance. Callers must validate
// the result through the regular loader before checking instructions.
export function emptyTankSave(g){
  const v=new DataView(g.memory.buffer)
  v.setUint32(144,v.getUint32(144,true)+v.getUint32(100,true),true)
  v.setUint32(100,0,true)
  v.setUint32(48,0,true)
  return Buffer.from(snapshot(g))
}
