// The Chime grant a berth after two contacts. Restore the nursery using
// both methods and compare access, supplies and the paid delivery.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const module = new WebAssembly.Module(readFileSync(process.env.GAME_WASM || 'build/game.wasm'))
const fresh = () => {
  const g = new WebAssembly.Instance(module).exports
  g.init(1)
  g.frontier_init()
  return g
}
let g = fresh()
const base = 7100768
const view = () => new DataView(g.memory.buffer)
const put = (p, value) => view().setUint32(p, value, true)
const read = p => view().getUint32(p, true)
const word = offset => read(base + offset)
const bytes = () => new Uint8Array(g.memory.buffer, base, 256)
const check = () => {
  const before = bytes().slice()
  assert.equal(g.garden_valid(base, g.year()), 1)
  g.garden_draw(1200)
  assert.deepEqual(bytes(), before)
}
const act = id => { g.garden_act(id); check() }
const reject = id => {
  const before = bytes().slice(), funds = g.funds()
  act(id)
  assert.deepEqual(bytes(), before)
  assert.equal(g.funds(), funds)
}
const corrupt = (offset, bad) => {
  const old = word(offset)
  put(base + offset, bad)
  assert.equal(g.garden_valid(base, g.year()), 0)
  put(base + offset, old)
}
const reload = () => {
  const garden = bytes().slice()
  const career = new Uint8Array(g.memory.buffer, 0, 8192).slice()
  g = fresh()
  new Uint8Array(g.memory.buffer).set(career)
  bytes().set(garden)
  check()
}
const arrive = () => {
  put(4096, 1)
  put(44, 1)
  view().setFloat64(64, 1900, true)
  g.contact_tick()
  put(44, 2)
}

check()
reject(720)
for (let offset = 0; offset < 256; offset += 4) corrupt(offset, 0xffffffff)
for (const iris of [0, 1]) {
  for (const option of ['patch', 'suit', 'mantle', 'remove', 'absence']) {
    g = fresh()
    put(2604, iris)
    arrive()
    g.contact_act(360)
    g.advance(2)
    arrive()
    g.contact_act(361)
    g.contact_act(362)
    assert.equal(g.pell_stage(), 5)
    reject(720)
    g.contact_act(366)
    assert.equal(g.pell_stage(), 6)
    const license = new Uint8Array(g.memory.buffer, 5632, 512).slice()
    const balance = g.funds()
    put(4096, 0)
    reject(720)
    put(4096, 1)
    reject(721)
    reject(724)
    act(720)
    corrupt(0, 4)
    reject(730)
    if (option === 'patch') {
      act(722)
      reject(721)
      reject(723)
      corrupt(8, 1)
      assert.equal(g.garden_stock(), 2)
      assert.equal(g.garden_light(), 60)
      assert.equal(g.garden_mass(), 0)
      act(724)
      reject(725)
      corrupt(16, 1)
    } else {
      act(721)
      reject(722)
      reject(724)
      corrupt(8, 1801)
      corrupt(12, 3)
      for (let i = 0; i < 599; i++) g.garden_tick()
      assert.equal(g.garden_mass(), 0)
      reload()
      g.garden_tick()
      assert.equal(g.garden_mass(), 2)
      assert.equal(g.garden_stock(), 14)
      assert.equal(g.garden_light(), 40)
      if (option === 'absence') {
        put(4096, 0)
        g.advance(50)
        reject(724)
        put(4096, 1)
      } else {
        act(723)
        reject(724)
        act(723)
      }
      assert.equal(g.garden_mass(), 6)
      assert.equal(g.garden_stock(), 6)
      assert.equal(g.garden_light(), 0)
      reject(723)
      reject(729)
      reject(730)
      act(724)
      corrupt(8, 1799)
      corrupt(12, g.year() + 2) // Seal dated beyond the current year.
      reject(726)
      act(725)
      reject(730)
      act(727)
      assert.equal(g.garden_stock(), 6)
      if (option === 'mantle' || option === 'remove') {
        act(725)
        act(726)
        reload()
        reject(726)
        reject(729)
        assert.equal(g.garden_stock(), 0)
        if (option === 'remove') {
          act(728)
          reject(725)
          assert.equal(g.garden_stock(), 0)
        }
      }
    }
    reject(724)
    if (iris) reject(729)
    if (option === 'absence') {
      // Separate isolation, certification and payment. Dates store year + 1.
      assert.deepEqual([word(0), word(12)], [3, 53])
      g.advance(1)
    }
    const wet = iris || option === 'suit' || option === 'mantle'
    const route = option === 'mantle' ? 4 : iris ? 3 : wet ? 2 : 1
    act(wet ? 730 : 729)
    assert.equal(word(20), route)
    assert.equal(g.garden_minutes(route), [0, 7, 9, 4, 3][route])
    assert.equal(word(24), g.year() + 1)
    corrupt(24, 0)
    if (option === 'absence') {
      corrupt(24, word(12) - 1) // After isolation, before the pressure seal.
      corrupt(24, g.year() + 2) // One year beyond the saved calendar.
    }
    corrupt(20, 5)
    corrupt(16, 1)
    reload()
    if (option === 'mantle') {
      corrupt(16, 0)
      act(728)
      assert.equal(word(16), 3)
    }
    reject(729)
    reject(730)
    reject(728)
    put(4096, 0) // The dated receipt survives departure from Pell.
    check()
    assert.equal(word(24), g.year() + 1)
    assert.equal(read(2604), iris)
    assert.equal(g.funds(), balance + (route >= 3 ? 3 : 2))
    assert.deepEqual(new Uint8Array(g.memory.buffer, 5632, 512), license)
  }
}
console.log('PASS Pell nursery, lamp cycles, pressure, pilot access, reversible mantle and delivery')
