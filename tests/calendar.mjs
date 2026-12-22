// The same district and supplies must survive every partition of a journey.
// The frontier integration test handles full save promotion.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const wasm = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => {
  const g = new WebAssembly.Instance(wasm).exports
  g.init(1)
  g.frontier_init()
  return g
}
const base = 3712
const ledger = g => new Uint32Array(g.memory.buffer, base, 32)
const check = (g, stock, pledge, grant, freight, stop) => {
  assert.deepEqual([...ledger(g).slice(0, 5)], [stock, pledge, grant, freight, stop])
  assert.equal(g.calendar_valid(base, g.year()), 1)
  assert.equal(g.service(), Number(stock > 0))
}
const act = (g, id) => {
  g.calendar_act(id)
  g.calendar_act(216)
}

const first = fresh()
check(first, 30, 0, 0, 0, 0)
const cash = first.funds()
first.calendar_act(214)
first.calendar_act(215)
first.calendar_act(216)
assert.equal(first.funds(), cash)
first.calendar_act(213)
first.calendar_act(215)
first.calendar_act(216)
assert.equal(first.year(), 0)
for (const [id, delta] of [[210,1], [211,2], [212,10], [213,50]]) {
  const g = fresh()
  g.calendar_act(id)
  assert.equal(g.year(), 0)
  g.calendar_act(216)
  g.calendar_act(216)
  assert.equal(g.year(), delta)
}

for (const funded of [false, true]) {
  const run = fresh()
  const stepped = fresh()
  const direct = fresh()
  const pledge = Number(funded)
  for (const g of [run, stepped, direct]) {
    if (funded) {
      act(g, 214)
      act(g, 214)
      assert.equal(g.funds(), cash - 2)
    }
  }
  run.advance(19)
  check(run, 11, pledge, 0, 0, 0)
  run.advance(1)
  check(run, 30, pledge, 20, 0, 0)
  run.advance(20)
  check(run, funded ? 70 : 10, pledge, 20, funded ? 40 : 0, 0)
  const balance = run.funds()
  act(run, 214)
  assert.equal(run.funds(), balance, 'supply window closed')
  run.advance(10)
  check(run, funded ? 60 : 0, pledge, 20, funded ? 40 : 0, funded ? 0 : 50)
  run.advance(50)
  check(run, funded ? 10 : 0, pledge, 20, funded ? 40 : 0, funded ? 0 : 50)
  run.advance(10)
  check(run, 0, pledge, 20, funded ? 40 : 0, funded ? 110 : 50)
  const history = ledger(run).slice()
  run.advance(30)
  direct.advance(140)
  for (let i=0; i<140; i++) stepped.advance(1)
  for (const g of [run, stepped, direct]) assert.deepEqual(ledger(g), history)
  for (const i of [0, 1, 2, 3, 4, 31]) {
    ledger(run)[i] ^= 128
    assert.equal(run.calendar_valid(base, run.year()), 0)
    ledger(run)[i] ^= 128
  }
}

const late = fresh()
late.advance(39)
act(late, 214)
late.advance(1)
check(late, 70, 40, 20, 40, 0)
console.log('PASS stasis confirmation, pledge, annual and jumped supply, permanent shutdown and event validation')
