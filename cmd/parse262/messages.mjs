// Compares the messages of syntax errors with those of the V8 in node.
//
//	node --experimental-vm-modules messages.mjs <parse262 binary> <dir or file…>
//
// A file ending in .txt has one script a line.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import vm from 'node:vm'
import { spawnSync } from 'node:child_process'

const [bin, ...roots] = process.argv.slice(2)
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'parse262-'))
const files = []
const walk = p => {
  if (fs.statSync(p).isDirectory()) for (const e of fs.readdirSync(p)) walk(path.join(p, e))
  else if (p.endsWith('.txt')) {
    fs.readFileSync(p, 'utf8').split('\n').forEach((l, i) => {
      if (!l) return
      const f = path.join(tmp, i + '.js')
      fs.writeFileSync(f, l)
      files.push(f)
    })
  } else if (p.endsWith('.js') && /phase: parse/.test(fs.readFileSync(p, 'utf8'))) files.push(p)
}
roots.forEach(walk)
const kinds = files.map(f => /flags:.*module/.test(fs.readFileSync(f, 'utf8')) ? 'module' : 'script')
const list = path.join(tmp, 'list')
fs.writeFileSync(list, files.map((f, i) => kinds[i] + ' ' + f).join('\n') + '\n')
const got = spawnSync(bin, ['-errors', list], { maxBuffer: 1 << 30, encoding: 'utf8' }).stdout.split('\n')
const groups = new Map()
let same = 0, total = 0
files.forEach((f, i) => {
  const src = fs.readFileSync(f, 'utf8')
  let want = '', line = 0
  try {
    if (kinds[i] === 'module') new vm.SourceTextModule(src)
    else new vm.Script(src, { filename: 'F' })
  } catch (e) {
    want = e.message
    line = +(/^F:(\d+)/.exec(e.stack) ?? [])[1]
  }
  if (!want) return // node is older than this
  total++
  const [, l, msg] = /^(\d+) (.*)$/.exec(got[i])
  if (msg === want && (!line || +l === line)) { same++; return }
  const k = `got  ${msg}${msg === want ? ' at line ' + l : ''}\n  V8   ${want}${msg === want ? ' at line ' + line : ''}`
  if (!groups.has(k)) groups.set(k, [])
  groups.get(k).push(f.startsWith(tmp) ? src : f)
})
for (const [k, l] of [...groups].sort((a, b) => b[1].length - a[1].length)) console.log(`${l.length} × ${k}\n  ${l[0]}`)
console.log(`${total} errors, ${same} with the same message`)
fs.rmSync(tmp, { recursive: true })
