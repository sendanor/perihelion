// Private test inputs only. Never put reports, fixtures or user data here.
// A Linux flock belongs to the open file description, even after the short
// utility exits. A child inheriting fd can keep its parent's workspace alive.
import {spawnSync} from 'node:child_process'
import {closeSync, constants, fstatSync, lstatSync, mkdirSync, mkdtempSync, openSync,
  readFileSync, readdirSync, realpathSync, rmdirSync, rmSync, unlinkSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {basename, join, relative} from 'node:path'

const uid = process.getuid?.()
const current = new Set()
const signals = ['SIGHUP', 'SIGINT', 'SIGTERM']
const stat = path => lstatSync(path, {bigint:true, throwIfNoEntry:false})
const privateDir = s => s?.isDirectory() && (uid === undefined ||
  (s.uid === BigInt(uid) && (s.mode & 0o077n) === 0n))
const same = (s,t) => s && t && s.dev === t.dev && s.ino === t.ino
const ownerPrefix = (path,s,device) =>
  ['Sunwake test v1',basename(path),s.dev,s.ino,device,''].join('\n')
const signature = (path,s,work) => ownerPrefix(path,s,work.dev) + work.ino + '\n'
const openDir = path => openSync(path, constants.O_RDONLY | constants.O_DIRECTORY | constants.O_NOFOLLOW)
const lock = fd => process.platform === 'linux' &&
  spawnSync('flock', ['-n', '3'], {stdio:['ignore','ignore','pipe',fd]}).status === 0

function dispose(path, original, locked) {
  const dir = stat(path)
  if (!privateDir(dir) || !same(dir,original)) return
  let fd
  try { fd = openDir(path) } catch (error) {
    if (error.code === 'ENOENT') return // Concurrent recovery finished first.
    throw error
  }
  try {
    if (!same(dir,fstatSync(fd,{bigint:true})) || (locked && !lock(fd))) return
    const filename = locked ? '.owner' : '.local'
    const marker = join(path,filename)
    const stamp = stat(marker)
    const work = join(path,'work')
    const data = stat(work)
    if (!stamp?.isFile() || stamp.nlink !== 1n || stamp.uid !== dir.uid ||
        !same(dir,stat(path))) return
    const names = readdirSync(path)
    if (data) {
      if (!privateDir(data) || names.some(name => name !== 'work' && name !== filename)) return
      const expected = signature(path,dir,data)
      if (stamp.size !== BigInt(expected.length) || readFileSync(marker,'utf8') !== expected ||
          !same(data,stat(work))) return
      rmSync(work,{recursive:true})
    } else {
      // A hard kill after removing work can leave just the marker. Verify
      // the original run identity and device. Never recurse in this case.
      if (names.length !== 1 || names[0] !== filename) return
      const maxInode = (1n << 64n) - 1n
      const prefix = ownerPrefix(path,dir,dir.dev)
      if (stamp.size > BigInt(prefix.length + String(maxInode).length + 1)) return
      const text = readFileSync(marker,'utf8')
      const tail = text.slice(prefix.length)
      if (!text.startsWith(prefix) || !/^[1-9][0-9]*\n$/.test(tail) || BigInt(tail)>maxInode) return
    }
    if (!same(dir,stat(path)) || !same(stamp,stat(marker))) return
    unlinkSync(marker)
    rmdirSync(path)
  } finally { closeSync(fd) }
}

function recover(root) {
  for (const name of readdirSync(root)) {
    if (!/^run-[a-z0-9-]+-[A-Za-z0-9]{6}$/.test(name)) continue
    const path = join(root,name)
    try {
      const dir = stat(path)
      if (privateDir(dir) && stat(join(path,'.owner'))?.isFile()) dispose(path,dir,true)
    } catch (error) {
      // A concurrent closer may win. Never take a damaged lease by force.
      if (error.code !== 'ENOENT') console.warn('Skipped test scratch', name, error.code)
    }
  }
}

function finish() {
  for (const close of current) close()
}
function interrupted(signal) {
  // A test with a child may need to await child exit in its own handler.
  if (process.listenerCount(signal) > 1) return
  finish()
  process.kill(process.pid, signal)
}
function hooks(action) {
  process[action]('exit',finish)
  for (const signal of signals) process[action](signal,interrupted)
}

export function createScratch(label, parent=tmpdir()) {
  if (!/^[a-z0-9-]+$/.test(label)) throw Error('Invalid test scratch label')
  const root = join(realpathSync(parent),'sunwake-test-runs-' + (uid ?? 'local'))
  mkdirSync(root,{recursive:true, mode:0o700})
  if (!privateDir(stat(root))) throw Error('Expected private Sunwake test root')
  recover(root)
  const path = mkdtempSync(join(root,'run-' + label + '-'))
  const identity = stat(path)
  const fd = openDir(path)
  const locked = lock(fd)
  const dir = join(path,'work')
  function close() {
    if (!current.delete(close)) return
    if (!current.size) hooks('off')
    closeSync(fd)
    dispose(path,identity,locked)
  }
  if (!current.size) hooks('on')
  current.add(close)
  try {
    // When flock is unavailable, rely on this process only. Other runs
    // cannot recover an unlocked directory from its name alone.
    mkdirSync(dir,{mode:0o700})
    writeFileSync(join(path,locked ? '.owner' : '.local'),signature(path,identity,stat(dir)),
      {flag:'wx',mode:0o600})
    return {dir,fd,close}
  } catch (error) {
    close()
    throw error
  }
}

// WATT resolves entry points inside the workspace and redacts absolute
// names in diagnostics. Cleanup always uses the captured absolute path.
export function createBuildScratch(label) {
  mkdirSync('build',{recursive:true})
  const scratch = createScratch(label,'build')
  return {...scratch,dir:relative(process.cwd(),scratch.dir)}
}
