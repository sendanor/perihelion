// Set the physical clock and the camera on the X axis of the corridor.
// direction is +1 toward the mill or −1 toward Haven. x is in metres.
// The returned view belongs to this instance. Copy before the next render.
export function trafficCamera(memory,direction,x,sector,tick){
  const words=new DataView(memory.buffer)
  words.setUint32(0,tick,true)
  words.setUint32(2600,sector,true)
  const camera=new Float64Array(memory.buffer,20000,12)
  camera.set([direction,0,0, 0,direction,0, 0,0,1, x,0,0])
  return new Uint8Array(memory.buffer,65536,640*360*4).fill(0)
}
