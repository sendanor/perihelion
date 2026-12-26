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

// Edit a surface test record beneath the optional air suffix. Both checksums
// must pass before deliberately invalid tower or pursuit data is rejected.
export function editSurface(bytes,fields){
  const copy=bytes.slice()
  const inner=copy[28]===8?copy.subarray(0,-12):copy
  const p=excursionOffset(copy)
  if(inner!==copy)inner[28]=copy[copy.length-8]
  if(inner[28]!==6)throw Error('Expected only an optional air suffix')
  const view=new DataView(copy.buffer,copy.byteOffset,copy.byteLength)
  for(const [offset,value] of fields)view.setUint32(p+offset,value,true)
  if(inner!==copy){reseal(inner);copy[28]=8}
  reseal(copy)
  return copy
}

// Test-only edits to a flight field shared by v2 through v6 need each
// nested checksum. The caller handles any suffix around the v6 record.
export function resealFlight6(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  const base=180+36*view.getUint32(128,true)
  if(bytes.length!==base+876+8192+4)throw new RangeError('Unexpected flight length')
  for(const [version,length] of [[2,base],[3,base+232],[4,base+876],[6,bytes.length]]){
    view.setUint32(28,version,true)
    reseal(bytes.subarray(0,length))
  }
}
