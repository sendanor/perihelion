// Exercise the library exports independently of their embedded WATT tests.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'

const sibling = '../watt/target/debug/watt'
const watt = process.env.WATT || (existsSync(sibling) ? sibling : 'watt')
for (const name of ['controller', 'flight']) {
  execFileSync(watt, ['test', `tests/${name}-edges.watt`, '--target', `src/${name}.watt`, '--coverage'], {
    stdio: 'inherit', env: { ...process.env, LLVM_PROFILE_FILE: 'build/compiler-%p.profraw' }
  })
}
