function rep(f,n){var r;for(var i=0;i<(n||4000);i++)r=f(i);return r}
class A{constructor(x,y){this.x=x;this.y=y}} class B extends A{} class C extends B{constructor(...a){super(...a);this.n=a.length}} class D extends C{constructor(x){super(x,2,3);this.d=new.target===D}}
function show(o){return Object.getPrototypeOf(o).constructor.name+JSON.stringify(o)}
print(show(rep(i=>new B(i,1))),show(rep(i=>new C(i,1,2))),show(rep(i=>new D(i))),show(rep(i=>new B)));
function mk(T){return new T(1,2,3)} print(rep(i=>mk([A,B,C,D][i&3])) instanceof C, show(mk(D)));
class E extends Error{constructor(m){super(m);this.k=1}} print(rep(i=>new E("q"+i)).message, rep(i=>new E("a")) instanceof E);
class F extends A{constructor(x){if(x<0)return {z:1};super(x);}} print(show(rep(i=>new F(i))),rep(i=>new F(-1)).z);
class G extends A{constructor(x){if(x!==5000)super(x,x)}} rep(i=>new G(i)); try{new G(5000)}catch(e){print(e.message)}
class H extends A{constructor(){super(1);try{super(2)}catch(e){this.e=e.message}}} print(rep(i=>new H()).e);
class I{f=1;g=this.f+1;#p=3;p(){return this.#p}} class J extends I{h=this.g+1} print(JSON.stringify(rep(i=>new J)),rep(i=>(new J).p()));
function P(a){this.a=a} P.prototype.q=function(){return this.a}; function mp(i){return new P(i)} rep(mp); P.prototype={q(){return "new"}}; print(mp(3).q()); function Q(){P.call(this,2)} Q.prototype=Object.create(P.prototype); print(rep(i=>new Q()).q());
function factory(){return class extends A{constructor(){super(7,8)}}} print(rep(i=>new (factory())()).x);
Object.setPrototypeOf(B,class Z{constructor(){this.zz=1}}); print(show(new B(1)),show(new C(3,4)));
function r1(...a){return a} function r2(x,...a){return a.length?a[0]:x} print(JSON.stringify(rep(i=>r1(i,2,3))),rep(i=>r2(i)),rep(i=>r2(i,"k",3)));
function r3(a=q9(),...r){return r.length+a} var q9=()=>10; print(rep(i=>r3(undefined,1,2)),rep(i=>r3(1)));
function r4(x,...r){ var s=0; for(var i=0;i<r.length;i++) s+=r[i]; return s+x} var bad=false; print(rep(i=>r4(1,2,bad?"s":3))); bad=true; print(r4(1,2,"s"),rep(i=>r4(1,2,bad?"s":3)));
function sp(f,a){return f(...a)} print(rep(i=>sp(r4,[1,2,3])),sp(r4,new Set([1,5])),sp(Math.max,[1,9,3])); function ap(f,t,a){return f.apply(t,a)} print(rep(i=>ap(r4,null,[1,2,3])),ap(r4,null,{length:2,0:1,1:4}),ap(Math.max,null,[,1])); try{ap(r4,null,3)}catch(e){print(e.message)}
class K extends Array{constructor(n){super(n);this.t=1}} print(rep(i=>new K(3)).length);
class L extends Object{constructor(){super()}} print(rep(i=>new L()) instanceof L);
class M extends null{constructor(){return Object.create(M.prototype)}} print(rep(i=>new M()) instanceof M);
class N1 extends A{constructor(){super();this.f=()=>this;}} print(rep(i=>new N1()).f().f!==undefined); class N2 extends A{constructor(){let f=()=>super(4);f();}} print(rep(i=>new N2()).x);
