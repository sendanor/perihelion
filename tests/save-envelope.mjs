// Recompute the trailing FNV-1a word on a *test copy* after a field edit.
// This JS oracle is independent of the WATT packer. It lets a deliberately
// inconsistent record reach semantic validation instead of failing at the envelope.
export function reseal(bytes) {
  if(!(bytes instanceof Uint8Array) || bytes.length < 4)throw new RangeError('Missing save checksum')
  let sum=0x811c9dc5
  for(const byte of bytes.subarray(0,-4))sum=Math.imul(sum^byte,16777619)
  new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).setUint32(bytes.length-4,sum,true)
}
