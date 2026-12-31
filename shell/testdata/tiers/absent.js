// A call that has seen functions, in place where the callee is a constant that is none.
function visit(x,cb){ if(x>0) return cb(x); return x }
class A{constructor(x){this.x=x}} class D extends A{constructor(x){super(x);this.d=1}}
function make(x,C){ if(x>0) return new C(x).x; return x }
function warm(x){ return visit(x,y=>y+1)+make(x,D) }
function none(x){ return visit(x,undefined)+make(x,undefined)+visit(x,null)+visit(x,1.5)+visit(x,"s") }
var s=0; for(var k=0;k<20000;k++) s+=warm(k); for(k=0;k<60000;k++) s+=none(-k); print(s);
for(k=0;k<3;k++) try{ none(1) }catch(e){ print(e.name,e.message) }
for(k=0;k<3;k++) try{ make(1,undefined) }catch(e){ print(e.name,e.message) }
print(warm(3),none(-3));
