// Recompute the trailing FNV-1a word on a *test copy* after a field edit.
// This JS oracle is independent of the WATT packer. It lets a deliberately
// inconsistent record reach semantic validation instead of failing at the envelope.
export function reseal(bytes) {
  if(!(bytes instanceof Uint8Array) || bytes.length < 4)throw new RangeError('Missing save checksum')
  let sum=0x811c9dc5
  for(const byte of bytes.subarray(0,-4))sum=Math.imul(sum^byte,16777619)
  new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).setUint32(bytes.length-4,sum,true)
}

// Locate the 4096-byte excursion extension of a v6 campaign. This
// test reader follows optional wrappers only. Wasm owns validation.
export function excursionOffset(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  let version=view.getUint32(28,true),end=bytes.length
  for(const [outer,size] of [[9,1032],[8,12],[7,72]]){
    if(version!==outer)continue
    if(end<9252+size)throw new RangeError('Short campaign wrapper')
    version=view.getUint32(end-8,true)
    if(version>=outer)throw new RangeError('Invalid wrapper order')
    end-=size
  }
  if(version!==6||end<9252||end>9612||(end-9252)%36)throw new RangeError('Expected v6 campaign')
  return end-4100
}
