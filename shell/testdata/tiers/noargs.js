// The arguments object of an inlined call without arguments: it may escape, or have to be made for the interpreter.
var seen = 0;
function same(a, b) { if (a !== b) throw new Error(a + " is not " + b); }
function store(foo) { same(arguments.length, 0); arguments[arguments.length] = 42; same(arguments[0], 42); seen++; }
for (let i = 0; i < 300; i++) store();
for (let i = 0; i < 300; i++) new store();
for (let i = 0; i < 300; i++) store(...[]);
print("stored", seen);

function keep() { return arguments; }
let last;
for (let i = 0; i < 300; i++) { last = keep(); same(last.length, 0); }
print("kept", last.length, Object.prototype.toString.call(last));

// Given up in the middle: the object is made from the state.
function late(o) { return o.x + 1; }
function middle(o) { let a = 1, b = 2, r = inner(); return r + a + b; }
let box = { x: 1 };
function inner() { let n = arguments.length; let v = late(box); return n + arguments.length + v; }
let sum = 0;
for (let i = 0; i < 2000; i++) { if (i == 1500) box = { y: 0, x: 1.5 }; if (i == 1700) box = { x: { valueOf() { return 7; } } }; sum += middle(box); }
print("sum", sum);
