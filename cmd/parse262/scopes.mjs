// Compares the resolution of names with babel's.
//
//	node scopes.mjs <node_modules with @babel/traverse> <parse262 binary> <file.js…>
//
// The files should be ASCII, sloppy eval and with aside.
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'

const [modules, bin, ...files] = process.argv.slice(2)
const require = createRequire(path.resolve(modules, 'x.js'))
const { parse } = require('@babel/parser')
const traverse = require('@babel/traverse').default

for (const f of files) {
  const src = fs.readFileSync(f, 'latin1') // offsets in bytes
  const ast = parse(src, { sourceType: 'script' })
  const want = new Map()
  const captured = new Set()
  const note = p => {
    const n = p.node
    const b = p.scope.getBinding(n.name)
    want.set(n.start, b ? b.identifier.start : -1)
    if (b && b.scope.getFunctionParent() !== p.scope.getFunctionParent()) captured.add(b.identifier.start)
  }
  traverse(ast, { ReferencedIdentifier: note })
  let same = 0, bad = 0
  for (const line of spawnSync(bin, ['-uses', f], { maxBuffer: 1 << 30, encoding: 'latin1' }).stdout.split('\n')) {
    const [pos, name, at, cap] = line.split(' ')
    if (!want.has(+pos)) continue
    const w = want.get(+pos)
    want.delete(+pos)
    if (w === +at && !(captured.has(w) && cap === '0')) { same++; continue }
    if (++bad <= 10) console.log(`${pos} ${name}: got ${at} ${cap}, want ${w}: ${src.slice(+pos - 30, +pos + 20).replace(/\n/g, ' ')}`)
  }
  console.log(`${f}: ${same} uses agree, ${bad} differ, ${want.size} missing`)
}
