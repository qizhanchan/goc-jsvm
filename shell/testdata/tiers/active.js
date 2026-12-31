// .arguments/.caller/this/stack of functions of every kind, hot enough to be inlined
let fails=0; const eq=(a,b,m)=>{a=JSON.stringify(a);b=JSON.stringify(b);if(a!==b){fails++;if(fails<20)print(m+': '+a+' want '+b)}};
function A(f){return f.arguments?Array.prototype.slice.call(f.arguments):null}
function leaf0(a,b){return A(leaf0)}
function leaf1(a,...r){return [A(leaf1),r.length]}
function leaf2(a){return [A(leaf2),arguments.length]}
function leaf3(a){return leaf3.caller===null?null:leaf3.caller.name}
function mid(x){return [leaf0(x),leaf0(x,1),leaf0(x,1,2,3),leaf1(x),leaf1(x,5,6),leaf2(x,7,8),leaf3(x)]}
function deep(a,b){return inner(a+1,b,9)} function inner(p){return [A(deep),A(inner),inner.caller.name]}
function Base(a){this.a=A(Base)} 
class D extends Base{constructor(...r){super(...r);this.n=r.length}}
class E2 extends Base{} class F extends Base{constructor(x){super(x,x+1,3);this.x=x}}
function New(a){this.v=A(New)}
function viaNew(x){return [new New(x).v,new New(x,2,3).v,new D(x,1).a,new D(x,1).n,new E2(x,2,3).a,new F(x).a]}
function cb(v){return A(cb).length} function each(){return [1,2,3].map(cb)}
function cb2(v,i){return cb2.caller} function each2(){return [1,2].map(cb2)}
function rec(n,x){return n?rec(n-1,x+1):A(rec)}
function gets(){return leaf0.arguments}
function thr(a,b){if(a>1e9)return 1;return new Error('x').stack.split('\n').slice(1,4).map(l=>l.trim().split(' (')[0])}
class C{constructor(){this.k=1} m(a){return thr(a,1,2)}} const c=new C; function callM(x){return c.m(x)}
function restDeep(x,...r){return thr(x,...r)}
function mut(a){a=5;return A(mut)}
for(let i=0;i<30000;i++){
 const k=i%5000===0||i>29990, m=mid(i);
 if(k){eq(m,[[i],[i,1],[i,1,2,3],[[i],0],[[i,5,6],2],[[i,7,8],3],'mid'],'mid '+i)}
 const d=deep(i,2); if(k)eq(d,[[i,2],[i+1,2,9],'deep'],'deep '+i);
 const v=viaNew(i); if(k)eq(v,[[i],[i,2,3],[i,1],2,[i,2,3],[i,i+1,3]],'new '+i);
 const e=each(); if(k)eq(e,[3,3,3],'each '+i);
 const e2=each2(); if(k)eq(e2,[null,null],'each2 '+i);
 const r=rec(3,i); if(k)eq(r,[0,i+3],'rec '+i);
 if(k)eq(gets(),null,'idle '+i);
 const t=callM(i); if(k)eq(t.slice(0,3),['at thr','at C.m','at callM'],'stack '+i);
 const t2=restDeep(i,1,2); if(k)eq(t2.slice(0,2),['at thr','at restDeep'],'stack rest '+i);
 mut(i);
}
print('fails '+fails);
