// The same text run again and again: only what was compiled may be shared.
var ge=eval, o=[]; function run(t){ return ge(t) }
for(var i=0;i<50;i++) o.push(run("var c=0; function inc(){ return ++c } inc(); inc()")); print(new Set(o).size,o[49],c);
var f1=run("(function(){ var n=0; return function k(){ return ++n } })()"),f2=run("(function(){ var n=0; return function k(){ return ++n } })()"); print(f1===f2,f1(),f1(),f2(),f1.toString()===f2.toString());
function tag(s){ return s } print(run("tag`a${1}b`")===run("tag`a${1}b`"));
print(run("/a/g")===run("/a/g"),run("({a:1})")===run("({a:1})")); print(run("let zz=1; zz")+run("let zz=1; zz"));
var x=1; print(run("typeof x")); x="s"; print(run("typeof x"));
for(i=0;i<3;i++) try{ run("let c2 = ; ") } catch(e){ print(e.name) } for(i=0;i<3;i++) try{ run("null.q") } catch(e){ print(e.name) }
function mk(a,b){ return new Function(a,b) } var g1=mk("a","return a+1"),g2=mk("a","return a+1"); print(g1===g2,g1(1),g2(2),g1.name,g1.prototype===g2.prototype); g1.p=1; print(g2.p,g1.toString());
print(mk("a,b","return b")(1,2),mk("a","return a")(1,2)); for(var q of [["a","){ return 1"],["a){ ","return 1"],["/*","*/){"]]) for(i=0;i<2;i++) try{ mk(...q); print("ok") } catch(e){ print(e.name) }
var G=Object.getPrototypeOf(function*(){}).constructor; function mg(){ return new G("yield 1") } print([...mg()()].join(),[...mg()()].join(),Object.getPrototypeOf(mk("","yield 1"in{}?"":"return 1"))===Function.prototype);
class F2 extends Function {} function m2(){ return new F2("return 7") } print(m2()()+m2()(),m2() instanceof F2,mk("","return 7") instanceof F2);
function w(){ return ge("new Error('e').stack") } function w2(){ return ge("new Error('e').stack") } print(w()===w2(),w()===w());
"use strict"; print(run("'use strict'; (function(){ return this })()"),run("(function(){ return this })()")===globalThis);
var big="var s=0; for(var i2=0;i2<5000;i2++) s+=i2; s"; var t=0; for(i=0;i<200;i++) t+=run(big); print(t); for(i=0;i<300;i++) t+=run("1+"+i); print(t,run("1+299"));
var ex=run("(class { #p=3; static s=[]; get(){ return this.#p } })"),ey=run("(class { #p=3; static s=[]; get(){ return this.#p } })"); print(ex===ey,ex.s===ey.s,new ex().get()); try{ ex.prototype.get.call(new ey()) } catch(e){ print(e.name) }
