// Check library exports against separately authored WATT suites.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'

const sibling = '../watt/target/debug/watt'
const watt = process.env.WATT || (existsSync(sibling) ? sibling : 'watt')
const options = {
  stdio: 'inherit', env: { ...process.env, LLVM_PROFILE_FILE: 'build/compiler-%p.profraw' }
}
for (const name of ['controller', 'flight']) {
  execFileSync(watt, ['test', `tests/${name}-edges.watt`, '--target', `src/${name}.watt`, '--coverage'], options)
}

// The pulse suite covers one export. Keep the 100% threshold across all life support rules.
execFileSync(watt, ['test', 'src/lifesupport.watt', '--suite', 'tests/pulse-edges.watt', '--coverage'], options)
