// Flight measurements from two real holds after the workshop rover trip.
// The final unpowered ascent tick moved the second ship forward 1.86 m.
// These expectations are test inputs, never a migration or a flight rule.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'

export const integratedHold = {
  sha:'4720db9a73ddd957748c8c84cb6129462f1cd6f78bc451b5c561582c76c27864',
  coast:{steps:4846,contact:45995,reserveMilli:110023},
  cape:{steps:4694,contact:47043,reserveMilli:112206},
  farCost:461.0233600204351
}
const earlierHold = {
  sha:'4ebed4a8a03ff62fb14b56706b44f7737bd5ca6ea5b435cb4b79f95903f56114',
  coast:{steps:4847,contact:45996,reserveMilli:109961},
  cape:{steps:4695,contact:47044,reserveMilli:112152},
  farCost:461.00779264090636
}

// Fail closed on an unreviewed route. Inspect actual contact and reserve
// before adding a replacement, including an independently flown ascent.
export function orbitFixture(bytes) {
  const sha=createHash('sha256').update(bytes).digest('hex')
  const known=[integratedHold,earlierHold].find(entry=>entry.sha===sha)
  assert(known,'unreviewed return fixture '+sha)
  return known
}
