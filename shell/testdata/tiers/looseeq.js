// == with every pair of kinds, first in a function that has seen only one pair.
var o={}, vals=[0,-0,1,1.5,NaN,"","0","1","a",true,false,null,undefined,o,{},[1],[],function(){},Symbol.iterator,1n,0n,{valueOf(){return 1}},{toString(){return "a"}},new String("a"),Math.max];
var src="a==b?1:0", out=[];
for(var i=0;i<vals.length;i++){ var row="";
 for(var j=0;j<vals.length;j++){ var f=new Function("a","b","n","var s=0;for(var k=0;k<n;k++){if(a==b)s++;if(a!=b)s+=2;s+=(a==b)}return s/n");
  var g=new Function("a","b","n","var s=0;for(var k=0;k<n;k++){if(a==b)s++}return s/n");
  row+=f(vals[i],vals[j],i%5==0?400:3)+","; g(o,o,300); g(vals[i],vals[j],1); }
 out.push(row); } print(out.join("\n"));
function warm(a,b){ return a==b } for(i=0;i<30000;i++) warm(o,vals); print(vals.map((x,i)=>vals.map(y=>warm(x,y)?1:0).join("")).join("\n"));
try{ warm({valueOf(){throw new Error("v")}},1) }catch(e){ print(e.message) }
// Polymorphic calls.
class S{ area(){ return 1 } name(p){ return p+this.constructor.name } } class A extends S{ constructor(x){super();this.x=x} area(){ return this.x } } class B extends A{ area(){ return super.area()*2 } }
class C extends S{ area(){ if(this.t) throw new Error("t"+this.t); return this.q||5 } } class D extends S{ area(...r){ return r.length+arguments.length } }
var list=[new S,new A(3),new B(4),new C,new D]; function sum(l,a){ var s=0; for(var i=0;i<l.length;i++){ var r=l[i].area(a,s); s+=r } return s }
var t=0; for(i=0;i<20000;i++) t+=sum(list,i); print(t); list[3].t=1; try{ sum(list,1) }catch(e){ print(e.message,e.stack.split("\n")[1].trim().split(" (")[0]) }
list[3].t=0; A.prototype.area=function(){ return 100 }; print(sum(list,1)); delete B.prototype.area; print(sum(list,1)); list.push({area(){return .5}}); for(i=0;i<9000;i++) t+=sum(list,i); print(t,list[1].name("-")+list[4].name("+"));
var log=0; class E1 extends S{ area(){ log++; return undefined } } var two=[new E1,new A(1)]; function u(l){ var r; for(var i=0;i<2;i++){ var v=l[i].area(); if(v!=null) r=v } return r } for(i=0;i<20000;i++) u(two); print(u(two),log);
