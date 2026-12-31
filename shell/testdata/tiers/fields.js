// Instance fields and private names, hot.
var n=0, log=[];
class A{ a=1; b="s"; c; #p=2; #q=()=>this.a; static s=5; static #sp=6; ["x"+1]=n++; 7=8; f=function(){}; g=class{}; neg=-1.5;
 constructor(k){ this.a=k; this.#p+=k }
 #m(x){ return this.#p+x } get #g(){ return this.#p*2 } set #g(v){ this.#p=v } get #ro(){ return 1 } set #wo(v){ this.a=v }
 run(x){ this.#g=this.#m(x); this.#g+=1; this.#p++; this.#wo=3; return this.#g+this.#q()+A.#sp }
 static has(o){ return #p in o } static peek(o){ return o.#p } static poke(o,v){ o.#p=v } static badm(o){ o.#m=1 } static badg(o){ o.#ro=1 } static badw(o){ return o.#wo } }
class B extends A{ a=10; d=this.b+"d"; #p="own"; constructor(k){ super(k); this.e=this.#p } own(){ return this.#p } }
class C extends B{ z=[1]; } class D extends A{}
function go(k){ var o=[new A(k),new B(k),new C(k),new D(k)], s=0; for(var i=0;i<4;i++) s+=o[i].run(k); return s+o[1].own().length+o[2].z[0] }
var s=0; for(var i=0;i<20000;i++) s+=go(i&7); print(s,n);
print(JSON.stringify(new C(3)),Object.keys(new B(1)).join(),new A(1).f.name,new A(1).g.name,A.s);
print(Object.getOwnPropertyNames(new C(1)).join());
function t(f){ try{ return f() }catch(e){ return e.name+": "+e.message } }
for(i=0;i<3000;i++){ A.peek(new B(1)); A.poke(new D(1),i) }
print(t(()=>A.peek({})),t(()=>A.poke({},1)),t(()=>A.peek(null)),t(()=>A.badm(new A(1))),t(()=>A.badg(new A(1))),t(()=>A.badw(new A(1))),A.has(new C(1)),A.has({}));
// The same code with other names: each evaluation has its own.
function mk(v){ return class{ #x=v; y=v; get(){ return this.#x } static of(o){ return o.#x } static in(o){ return #x in o } } }
var ks=[]; for(i=0;i<20;i++) ks.push(mk(i)); s=0;
for(var r=0;r<2000;r++) for(i=0;i<20;i++){ var o=new ks[i]; s+=o.get()+o.y; if(ks[(i+1)%20].in(o)) print("bad") } print(s,t(()=>ks[1].of(new ks[2])));
var K=mk(9); for(r=0;r<9000;r++) s+=new K().get(); print(s,t(()=>K.of(new ks[0])));
// Initializers that throw, return overrides, frozen objects, setters that must not run.
class E1{ x=1; y=boom(); } function boom(){ if(i==5000) throw new Error("boom"); return 1 }
for(i=0;i<=5000;i++) try{ new E1 }catch(e){ print(e.message,e.stack.split("\n").slice(1,4).map(l=>l.trim().split(" (")[0]).join("|")) }
class R{ constructor(o){ return o } } class S extends R{ x=1; #y=2; static y(o){ return o.#y } }
var plain={x:5}; new S(plain); print(plain.x,S.y(plain),t(()=>new S(plain)));
print(t(()=>new S(Object.freeze({}))),t(()=>new S(Object.freeze({x:1}))),S.y(new S([1])),new S(new Proxy({},{})).x);
class T{ set v(x){ print("setter") } } class U extends T{ v=1 } for(i=0;i<5000;i++) new U; print(new U().v);
class V{ x=this.constructor.name; h=()=>this.x; [Symbol.iterator]=1; "a b"=2; async=3; static=4; } print(JSON.stringify(new V),new V().h());
class W extends Array{ w=1; length2=this.length } print(new W(3).length2,new W().w);
var many="class M{"+Array.from({length:60},(_,i)=>`f${i}=${i};#p${i}=${i};`).join("")+"sum(){return "+Array.from({length:60},(_,i)=>`this.f${i}+this.#p${i}`).join("+")+"}} (()=>{var s=0;for(var i=0;i<3000;i++)s+=new M().sum();return s})()"; print((0,eval)(many));
