// D4. The ship log owns one dated manifest for both ports. Every read
// of stock must agree with the physical route, even in reverse order.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const module = new WebAssembly.Module(readFileSync(process.argv[2] ?? 'build/game.wasm'))
const fresh = () => {
  const g = new WebAssembly.Instance(module).exports
  g.init(1)
  g.frontier_init()
  return g
}
const base = 3584
const ledger = g => new Uint8Array(g.memory.buffer, base, 128)
const valid = g => g.convoy_valid(base, g.year())
const stock = (g, expected) => {
  assert.equal(valid(g), 1)
  const before = ledger(g).slice()
  assert.deepEqual([2,1,0].map(g.convoy_stock).reverse(), expected)
  assert.deepEqual([0,1,2].map(g.convoy_stock), expected)
  assert.equal(expected.reduce((a,b) => a+b), 110)
  assert.deepEqual(ledger(g), before)
}
const refuse = g => {
  const before = ledger(g).slice()
  const balance = g.funds()
  g.convoy_act(180)
  assert.deepEqual(ledger(g), before)
  assert.equal(g.funds(), balance)
}
const late = fresh()
late.advance(3)
refuse(late)
late.advance(992)
refuse(late)
const g = fresh()
// Enumerate departures independently of the bit mask in convoy_window.
// The next scheduled year can exceed the charter's last playable year.
let departure = 2
for (let year=0;year<=999;year++) {
  if (year>departure) departure+=8
  assert.equal(g.convoy_window(year),departure,'next departure in year '+year)
}
stock(g, [100,0,10])
const pixels = new Uint32Array(g.memory.buffer,65536,640*360)
// Crop the seven glyph rows under the remote balance label.
const report = () => {
  const before = ledger(g).slice()
  g.convoy_draw(0)
  assert.deepEqual(before, ledger(g))
  return Array.from({length:7},(_,i) => pixels.slice(640*(54+i)+584,640*(54+i)+602))
}
const prior = report()
const initial = g.funds()
g.advance(1)
refuse(g)
g.advance(1)
g.convoy_act(180)
assert.equal(g.funds(),initial-1)
refuse(g)
g.advance(2)
stock(g,[80,20,10])

// Load the checkpoint into a second instance with the same calendar and
// compare its long jump to the incremental run. The whole-game save path
// is independent of this isolated route checkpoint.
const fast = fresh()
fast.advance(g.year())
ledger(fast).set(ledger(g))
const balance = fast.funds()
fast.advance(5)
assert.equal(fast.funds(), balance+4)
g.advance(1)
stock(g,[80,20,10]) // radio notice only
g.advance(1)
stock(g,[80,0,30])
assert.equal(g.funds(), initial-1, 'no payment before a return receipt')
assert.deepEqual(report(),prior,'the physical arrival cannot update the distant report')
g.advance(1)
assert.notDeepEqual(report(),prior,'the remote stock label changes on receipt')
assert.equal(g.funds(),initial+3)
g.advance(2)
assert.deepEqual(ledger(g),ledger(fast))
for(let trip=2;trip<=5;trip++) {
  g.advance(2+8*(trip-1)-g.year())
  g.convoy_act(180)
  refuse(g)
  g.advance(5)
  stock(g,[100-20*trip,0,10+20*trip])
  assert.equal(g.funds(), initial+3*trip)
}
g.advance(3)
refuse(g)
for(const [offset,bad] of [[0,6],[4,3],[8,2],[20,42],[24,4],[28,1]]) {
  const old = ledger(g)[offset]
  ledger(g)[offset] = bad
  assert.equal(valid(g),0,'reject invalid manifest offset '+offset)
  ledger(g)[offset] = old
}
assert.equal(valid(g),1)
// At the final legal departure, the payment can still reach the pilot.
const last = fresh()
last.advance(994)
last.convoy_act(180)
last.advance(5)
assert.equal(last.funds(),initial+3)
stock(last,[80,0,30])
console.log('PASS convoy windows, market conservation, dated reports, repeat dispatch and settlement')
