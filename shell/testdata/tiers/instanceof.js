// instanceof with everything that can change its answer, and bit operations on undefined and booleans.
function F(){} function G(){} class A{} class B extends A{} class H{ static [Symbol.hasInstance](x){ return x===1 } } class I extends H{}
var vals=[new F,new G,new A,new B,{},[],null,undefined,1,"s",Object.create(null),Object.create(new F),new Proxy(new F,{}),new Proxy({}, {getPrototypeOf(){return F.prototype}}),()=>1];
var ctors=[F,G,A,B,H,I,Object,Array,Function,F.bind(null),new Proxy(F,{})];
function is(v,c){ return v instanceof c }
function all(){ return ctors.map(c=>vals.map(v=>is(v,c)?1:0).join("")).join(" ") }
for(var i=0;i<20000;i++) is(vals[i%4],ctors[i%4]); print(all());
function hot(){ var n=0; for(var i=0;i<3000;i++){ var v=vals[i%8]; if(v instanceof F)n++; if(v instanceof A)n+=2; if(!(v instanceof B))n+=4 } return n } for(i=0;i<20;i++) hot(); print(hot());
var old=F.prototype; F.prototype=G.prototype; print(hot(),all()); F.prototype=old; print(hot());
Object.setPrototypeOf(G.prototype,F.prototype); print(hot(),all()); Object.setPrototypeOf(G.prototype,Object.prototype);
Object.defineProperty(B,Symbol.hasInstance,{value:()=>true,configurable:true}); print(hot()); delete B[Symbol.hasInstance]; print(hot());
Object.defineProperty(A,Symbol.hasInstance,{value:()=>true,configurable:true}); print(hot(),all()); delete A[Symbol.hasInstance]; print(hot());
F.prototype=3; try{ print(hot()) }catch(e){ print(e.message) } F.prototype=old;
for(var c of [null,{},1,()=>1]) try{ print(is({},c)) }catch(e){ print(e.message) }
function gcs(){ var n=0; for(var i=0;i<4000;i++){ var K=function(){}; var k=new K; if(k instanceof K)n++; if(k instanceof F)n+=1000 } return n } print(gcs(),gcs());
function bits(a,i){ var s=0; s+=a[i]&0xff; s+=a[i]>>1; s^=a[i]|3; s+=a[i]<<2; s+=a[i]>>>1; s+=~a[i]; s+=(i^a[i]); return s }
var arr=[1,2,3.7,-4,1e10,true,false,null,undefined]; for(i=0;i<20000;i++) bits(arr,i%12); print(arr.concat([0,0,0]).map((x,i)=>bits(arr,i)).join());
print(bits(["7",{valueOf(){return 9}},"x"],0),bits([0,{valueOf(){return 9}}],1),bits(["x"],0)); try{ bits([1n],0) }catch(e){ print(e.message) }
// Getters of one function in objects of different shapes.
class P{ #v=1; get g(){ return this.k*2 } get #h(){ return this.#v+this.k } hh(){ return this.#h } r(){ return this.#v } } class Q extends P{ k=1 } class R extends P{ z=0; k=2 } class T extends P{ y=0; w=0; k=3 }
var ps=[new Q,new R,new T]; function gs(){ var s=0; for(var i=0;i<300;i++){ var p=ps[i%3]; s+=p.g+p.hh()+p.r() } return s } for(i=0;i<300;i++) gs(); print(gs()); Object.defineProperty(R.prototype,"g",{get(){return 1000}}); print(gs());
