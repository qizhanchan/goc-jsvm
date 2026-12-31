// Compares the trees of parse262 with acorn's.
//
//	node compare.mjs <acorn package dir> <parse262 binary> <dir or file…>
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'

const [acornDir, bin, ...roots] = process.argv.slice(2)
const acorn = createRequire(import.meta.url)(path.resolve(acornDir))

const files = []
const walk = p => {
  if (fs.statSync(p).isDirectory()) for (const e of fs.readdirSync(p)) walk(path.join(p, e))
  else if (p.endsWith('.js')) files.push(p)
}
roots.forEach(walk)

const F = { computed: 1, static: 2, prefix: 4, optional: 8, delegate: 16, await: 32, directive: 64 }
const ops = {
  '!': 'Not', '~': 'Tilde', '+': 'Plus', '-': 'Minus', typeof: 'Typeof', void: 'Void', delete: 'Delete', '++': 'Inc', '--': 'Dec',
  '??': 'QuestQuest', '||': 'OrOr', '&&': 'AndAnd', '|': 'Or', '^': 'Xor', '&': 'And', '==': 'Eq', '!=': 'Ne', '===': 'EqStrict', '!==': 'NeStrict',
  '<': 'Lt', '>': 'Gt', '<=': 'Le', '>=': 'Ge', instanceof: 'Instanceof', in: 'In', '<<': 'Shl', '>>': 'Sar', '>>>': 'Shr', '*': 'Star', '/': 'Slash',
  '%': 'Percent', '**': 'StarStar', var: 'Var', let: 'Let', const: 'Const', using: 'Using', 'await using': 'Using',
}
function wtf8(s) {
  const out = []
  for (let i = 0; i < s.length; i++) {
    const c = s.codePointAt(i)
    if (c > 0xffff) i++
    if (c < 0x80) out.push(c)
    else if (c < 0x800) out.push(0xc0 | c >> 6, 0x80 | c & 63)
    else if (c < 0x10000) out.push(0xe0 | c >> 12, 0x80 | c >> 6 & 63, 0x80 | c & 63)
    else out.push(0xf0 | c >> 18, 0x80 | c >> 12 & 63, 0x80 | c >> 6 & 63, 0x80 | c & 63)
  }
  return out
}
const hex = s => s == null ? 'bad' : /^[A-Za-z0-9_$]+$/.test(s) ? s : '%' + wtf8(s).map(b => b.toString(16).padStart(2, '0')).join('')
const f64 = new DataView(new ArrayBuffer(8))
const bits = n => (f64.setFloat64(0, n), f64.getBigUint64(0).toString(16))

function shape(src, sourceType) {
  let ast
  try {
    ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType, allowHashBang: true })
  } catch (e) { return null }
  let off = p => p
  if (/[^\0-\x7f]/.test(src)) {
    const t = new Uint32Array(src.length + 1)
    let n = 0
    for (let i = 0; i < src.length; i++) {
      t[i] = n
      const c = src.charCodeAt(i)
      n += c < 0x80 ? 1 : c < 0x800 ? 2 : c >= 0xd800 && c < 0xe000 ? 2 : 3
    }
    t[src.length] = n
    off = p => t[p]
  }
  const list = l => '[' + l.map(node).join('') + ']'
  const gen = (kind, { op = '', fl = 0, str = null, a, b, c, d, l = [] }) =>
    `${kind}(${op}${fl ? '!' + fl : ''}${str ? '.' + hex(str) : ''}${node(a)}${node(b)}${node(c)}${node(d)}${list(l)})`
  const fn = (f, start = f.start, end = f.end) => {
    let len = f.params.findIndex(p => p.type === 'AssignmentPattern' || p.type === 'RestElement')
    if (len < 0) len = f.params.length
    const body = f.expression ? '[' + gen('Return', { a: f.body }) + ']' : list(f.body.body)
    return `fn${f.async ? 'a' : ''}${f.generator ? 'g' : ''}${f.type[0] === 'A' ? '>' : ''}${f.expression ? 'e' : ''}${len}@${off(start)}-${off(end)}` +
      (f.type === 'FunctionExpression' && f.id ? ':' + hex(f.id.name) : '') + list(f.params) + body
  }
  const key = (k, computed) => !computed && k.type === 'Identifier' ? `String(${hex(k.name)})` : node(k)
  const prop = (kind, op, fl, k, computed, value) =>
    `${kind}(${op}${fl ? '!' + fl : ''}${key(k, computed)}${value}-;-;[])`
  const word = src2 => src2
  const wrapIf = n => n && n.type === 'FunctionDeclaration' ? `Block(-;-;-;-;[${node(n)}])` : node(n)
  const init = e => `fne0@[][${gen('Return', { a: e })}];`
  function node(n) {
    if (n == null) return '-;'
    if (typeof n === 'string') return n
    switch (n.type) {
      case 'Identifier': return `Ident(${hex(n.name)}@${off(n.start)})`
      case 'PrivateIdentifier': return `PrivateName(${hex(n.name)})`
      case 'Literal':
        if (n.regex) return `RegExp(${hex(n.regex.pattern)},${hex(n.regex.flags)})`
        if (n.bigint != null) return `BigInt(${BigInt(n.bigint)})`
        if (n.value === null) return gen('Null', {})
        if (typeof n.value === 'boolean') return gen(n.value ? 'True' : 'False', {})
        if (typeof n.value === 'number') return `Number(${bits(n.value)})`
        return `String(${hex(n.value)})`
      case 'TemplateElement': return `TemplateStr(${hex(n.value.cooked)},${hex(n.value.raw)})`
      case 'TemplateLiteral': return gen('Template', { l: n.quasis.flatMap((q, i) => i < n.expressions.length ? [q, n.expressions[i]] : [q]) })
      case 'TaggedTemplateExpression': return gen('Tagged', { a: n.tag, b: n.quasi })
      case 'ThisExpression': return gen('This', {})
      case 'Super': return 'Super()'
      case 'MetaProperty': return gen(n.meta.name === 'new' ? 'NewTarget' : 'ImportMeta', {})
      case 'ArrayExpression': return gen('Array', { l: n.elements })
      case 'ArrayPattern': return gen('ArrayPattern', { l: n.elements })
      case 'ObjectExpression': return gen('Object', { l: n.properties })
      case 'ObjectPattern':
        return gen('ObjectPattern', { l: n.properties.map(p => p.type === 'Property' ? prop('PropPattern', '', p.computed ? 1 : 0, p.key, p.computed, node(p.value)) : p) })
      case 'Property': {
        const isProto = !p2(n) && !n.computed && (n.key.name ?? n.key.value) === '__proto__'
        const op = n.kind !== 'init' ? n.kind : n.method ? 'method' : n.shorthand ? 'shorthand' : isProto ? 'proto' : 'init'
        const v = n.method || n.kind !== 'init' ? fn(n.value, n.start) + ';' : node(n.value)
        return prop('Property', op, n.computed ? 1 : 0, n.key, n.computed, v)
      }
      case 'SpreadElement': return gen('Spread', { a: n.argument })
      case 'RestElement': return gen('Rest', { a: n.argument })
      case 'AssignmentPattern': return gen('Default', { a: n.left, b: n.right })
      case 'FunctionExpression': case 'ArrowFunctionExpression': return fn(n) + ';'
      case 'FunctionDeclaration': return `FuncDecl(${fn(n)})`
      case 'ClassExpression': case 'ClassDeclaration': {
        const members = n.body.body
        const isCtor = m => m.kind === 'constructor'
        const ctor = members.find(isCtor)
        return `Class(${n.id ? hex(n.id.name) : ''}${node(n.superClass)}${ctor ? fn(ctor.value, n.start, n.end) : ''}${list(members.filter(m => !isCtor(m)).map(m => {
          const fl = (m.computed ? 1 : 0) | (m.static ? 2 : 0)
          if (m.type === 'StaticBlock') {
            let open = m.start + 6
            open = src.indexOf('{', open)
            const sb = /^static\s*\{/.test(src.slice(m.start, m.start + 100)) ? open : -1
            return `ClassMember(block!2-;fn0@${off(sb)}-${off(m.end)}[]${list(m.body)};-;-;[])`
          }
          if (m.type === 'PropertyDefinition') return prop('ClassMember', 'field', fl, m.key, m.computed, m.value ? init(m.value) : '-;')
          let start = m.start
          if (m.static) start = m.start + src.slice(m.start).match(/^static(?:\s|\/\*[^]*?\*\/|\/\/.*)*/)[0].length
          return prop('ClassMember', m.kind, fl, m.key, m.computed, fn(m.value, start) + ';')
        }))})`
      }
      case 'UnaryExpression': return gen('Unary', { op: ops[n.operator], a: n.argument })
      case 'UpdateExpression': return gen('Update', { op: ops[n.operator], fl: n.prefix ? 4 : 0, a: n.argument })
      case 'BinaryExpression':
        if (n.left.type === 'PrivateIdentifier') return gen('PrivateIn', { a: n.left, b: n.right })
        return gen('Binary', { op: ops[n.operator], a: n.left, b: n.right })
      case 'LogicalExpression': return gen('Logical', { op: ops[n.operator], a: n.left, b: n.right })
      case 'AssignmentExpression': return gen('Assign', { op: n.operator === '=' ? 'Assign' : ops[n.operator.slice(0, -1)], a: n.left, b: n.right })
      case 'ConditionalExpression': return gen('Cond', { a: n.test, b: n.consequent, c: n.alternate })
      case 'CallExpression': return gen('Call', { fl: n.optional ? 8 : 0, a: n.callee, l: n.arguments })
      case 'NewExpression': return gen('New', { a: n.callee, l: n.arguments })
      case 'MemberExpression': {
        const fl = n.optional ? 8 : 0
        if (n.computed) return gen('Index', { fl, a: n.object, b: n.property })
        if (n.property.type === 'PrivateIdentifier') return gen('PrivateMember', { fl, a: n.object, b: n.property })
        return gen('Member', { fl, str: n.property.name, a: n.object })
      }
      case 'ChainExpression': return gen('OptChain', { a: n.expression })
      case 'SequenceExpression': return gen('Seq', { l: n.expressions })
      case 'YieldExpression': return gen('Yield', { fl: n.delegate ? 16 : 0, a: n.argument })
      case 'AwaitExpression': return gen('Await', { a: n.argument })
      case 'ImportExpression': return gen('ImportCall', { a: n.source, b: n.options })
      case 'VariableDeclaration': return gen('Var', { op: ops[n.kind], fl: n.kind === 'await using' ? 32 : 0, l: n.declarations })
      case 'VariableDeclarator': return gen('Declarator', { a: n.id, b: n.init })
      case 'ExpressionStatement': return gen('ExprStmt', { fl: n.directive != null ? 64 : 0, a: n.expression })
      case 'BlockStatement': return gen('Block', { l: n.body })
      case 'EmptyStatement': case 'ImportDeclaration': case 'ExportAllDeclaration': return gen('Empty', {})
      case 'ExportNamedDeclaration': return n.declaration ? node(n.declaration) : gen('Empty', {})
      case 'ExportDefaultDeclaration': return gen('ExportDefault', { a: n.declaration })
      case 'IfStatement': return gen('If', { a: n.test, b: wrapIf(n.consequent), c: n.alternate && wrapIf(n.alternate) })
      case 'ForStatement': return gen('For', { a: n.init, b: n.test, c: n.update, d: n.body })
      case 'ForInStatement': return gen('ForIn', { a: n.left, b: n.right, d: n.body })
      case 'ForOfStatement': return gen('ForOf', { fl: n.await ? 32 : 0, a: n.left, b: n.right, d: n.body })
      case 'WhileStatement': return gen('While', { a: n.test, d: n.body })
      case 'DoWhileStatement': return gen('DoWhile', { a: n.test, d: n.body })
      case 'ReturnStatement': return gen('Return', { a: n.argument })
      case 'BreakStatement': return `Break(${hex(n.label ? n.label.name : '')})`
      case 'ContinueStatement': return `Continue(${hex(n.label ? n.label.name : '')})`
      case 'ThrowStatement': return gen('Throw', { a: n.argument })
      case 'TryStatement': return gen('Try', { a: n.block, b: n.handler, c: n.finalizer })
      case 'CatchClause': return gen('Catch', { a: n.param, b: n.body })
      case 'SwitchStatement': return gen('Switch', { a: n.discriminant, l: n.cases })
      case 'SwitchCase': return gen('Case', { a: n.test, l: n.consequent })
      case 'LabeledStatement': return gen('Labeled', { str: n.label.name, a: n.body })
      case 'WithStatement': return gen('With', { a: n.object, d: n.body })
      case 'DebuggerStatement': return gen('Debugger', {})
    }
    throw new Error('no shape for ' + n.type)
  }
  return list(ast.body)
}
const p2 = n => n.method || n.shorthand || n.kind !== 'init'

const want = [], names = []
let rejected = 0
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8')
  if (/phase: parse/.test(src)) continue // parse262 itself checks these
  const kind = /flags:.*module/.test(src) || f.endsWith('_FIXTURE.js') ? 'module' : 'script'
  const s = shape(src, kind)
  if (s == null) { rejected++; continue }
  want.push(s)
  names.push(kind + ' ' + f)
}
const listFile = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'parse262-')), 'list')
fs.writeFileSync(listFile, names.join('\n') + '\n')
const r = spawnSync(bin, ['-shapes', listFile], { maxBuffer: 1 << 30, encoding: 'utf8' })
// Acorn leaves the parentheses out of the range of a field initializer.
const got = r.stdout.split('\n').map(s => s.replace(/fne0@\d+-\d+\[\]\[Return/g, 'fne0@[][Return'))
let bad = 0
for (let i = 0; i < want.length; i++) {
  if (got[i] === want[i]) continue
  if (++bad > 30) continue
  let k = 0
  while (got[i] && got[i][k] === want[i][k]) k++
  console.log(names[i] + '\n   got ' + (got[i] ?? '').slice(Math.max(0, k - 60), k + 60) + '\n  want ' + want[i].slice(Math.max(0, k - 60), k + 60))
}
console.log(`${want.length} trees compared, ${bad} differ; acorn rejects ${rejected}`)
fs.rmSync(path.dirname(listFile), { recursive: true })
