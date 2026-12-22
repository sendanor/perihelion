// Read the current lander records from the caller's Wasm instance.
// Copy FlightState's 14 f64 values so later ticks cannot change an observation.
const ship=7102304
const read=(g,offset)=>new DataView(g.memory.buffer).getUint32(ship+offset,true)
export const flight=g=>new Float64Array(g.memory.buffer,ship,14).slice()
export const automatic=g=>read(g,112)
export const stage=g=>read(g,120)
export const tick=g=>read(g,124)
