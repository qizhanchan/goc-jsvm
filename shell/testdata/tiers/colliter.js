// for-of over maps and sets while they change, and when somebody changed how they iterate
const log=[]; const say=(...a)=>log.push(a.map(String).join(" "));
const mk=(n)=>{const m=new Map; for(let i=0;i<n;i++)m.set(i%3?i:"k"+i,i*2); return m};
const ms=(n)=>{const m=new Set; for(let i=0;i<n;i++)m.add(i%3?i:"k"+i); return m};
function sumE(m){let c=0,s="";for(const [k,v] of m){c+=v;s+=k} return c+s.length}
function sumA(m){let c=0;for(const e of m){c+=e.length+e[1]} return c}
let kept; function keep(m){for(const e of m){kept=e; e.push(1); if(e.length!==3)say("bad")} return kept.join()}
function vals(m){let c=0;for(const v of m.values())c+=v;return c}
function keys(m){let c="";for(const k of m.keys())c+=k;return c.length}
function ents(m){let c=0;for(const [k,v] of m.entries())c+=v;return c}
function setof(s){let c="";for(const k of s)c+=k;return c.length}
function setvals(s){let c="";for(const k of s.values())c+=k;return c.length}
function setents(s){let c="";for(const [a,b] of s.entries()){if(a!==b)say("bad2");c+=a}return c.length}
function brk(m){for(const [k,v] of m)if(v>4)return k; return "none"}
function del(m){let n=0;for(const [k,v] of m){n++;m.delete(k);if(n<20)m.set("n"+n,n)}return n+":"+m.size}
function clr(m){let n=0;for(const [k] of m){n++;if(n===3){m.clear();m.set("x",1)}}return n}
function grow(s){let n=0;for(const k of s){n++;if(n<200)s.add("g"+n)}return n}
function part(m){let n=0;for(const [k,v=5,w=7] of m)n+=w;return n}
function nest(m){let c=0;for(const [a,b] of m)for(const [x,y] of m)c+=b*y;return c}
function thr(m){let c=0;try{for(const [k,v] of m){c+=v;if(v===6)throw k}}catch(e){return e+c}finally{c=0}}
function* gen(m){for(const [k,v] of m)yield v}
function viaGen(m){let c=0;for(const v of gen(m))c+=v;return c}
function any(x){let c="";for(const v of x)c+=v;return c.length}
function manual(m){const it=m[Symbol.iterator]();it.next();let c=0;for(const [k,v] of it)c+=v;return c}
const fs=[sumE,sumA,keep,vals,keys,ents,brk,part,nest,thr,viaGen,manual], ss=[setof,setvals,setents];
for(let r=0;r<150;r++){for(const f of fs){const x=f(mk(7));if(r%50===49)say(f.name,x)} for(const f of ss){const x=f(ms(7));if(r%50===49)say(f.name,x)}
 for(const f of [del,clr]){const x=f(mk(9));if(r%50===49)say(f.name,x)} const g=grow(ms(5));if(r%50===49)say("grow",g)}
say(sumE(new Map),setof(new Set));
for(let r=0;r<60;r++){any(ms(5));any([1,2]);any("abc");any(mk(4));any(mk(3).keys())} say(any(ms(5)),any([1,2]),any("abc"),any(mk(4)),any(mk(3).keys()));
class M2 extends Map{*[Symbol.iterator](){yield ["z",100]}} class M3 extends Map{}
say(sumE(new M2([["a",1]])),sumE(new M3([["a",1]])));
const own=mk(4); own[Symbol.iterator]=function*(){yield ["q",9]}; say(sumE(own));
const ip=Object.getPrototypeOf(new Map().entries()), on=ip.next;
let calls=0; ip.next=function(){calls++;return on.call(this)}; say(sumE(mk(5)),vals(mk(5)),calls); ip.next=on; say(sumE(mk(5)),calls);
ip.return=function(){calls=1000;return {}}; say(brk(mk(7)),calls); delete ip.return; calls=0; say(brk(mk(7)),calls);
const oi=Map.prototype[Symbol.iterator]; Map.prototype[Symbol.iterator]=Map.prototype.keys; say(any(mk(5))); Map.prototype[Symbol.iterator]=oi; say(sumE(mk(5)));
const si=Set.prototype[Symbol.iterator]; Set.prototype[Symbol.iterator]=function*(){yield "one"}; say(setof(ms(5))); Set.prototype[Symbol.iterator]=si; say(setof(ms(5)));
print(log.join("\n"));
{ // getters on the way are called as often as before
  let n=0; const G=function*(){yield 1;yield 2}, GP=Object.getPrototypeOf(G.prototype), it=x=>{let c=0;for(const v of x)c+=v;return c};
  for(let i=0;i<300;i++) it(G());
  Object.defineProperty(GP,Symbol.iterator,{configurable:true,get(){n++;return function(){return this}}}); for(let i=0;i<300;i++) it(G()); print(n); delete GP[Symbol.iterator];
  n=0; const nx=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(GP),"next")||Object.getOwnPropertyDescriptor(GP,"next"), M=new Map([[1,1]]), MI=Object.getPrototypeOf(M.keys()), mn=MI.next, im=x=>{let c=0;for(const [v] of x)c+=v;return c};
  for(let i=0;i<300;i++) im(M);
  Object.defineProperty(MI,"next",{configurable:true,get(){n++;return mn}}); for(let i=0;i<300;i++) im(M); print(n); Object.defineProperty(MI,"next",{value:mn,configurable:true,writable:true}); print(im(M),n);
  const mi=Map.prototype[Symbol.iterator]; Object.defineProperty(Map.prototype,Symbol.iterator,{configurable:true,get(){n++;return mi}}); for(let i=0;i<300;i++) im(M); print(n); }
