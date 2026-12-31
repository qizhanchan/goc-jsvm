// i++ as a value, + and ~ on every kind.
function post(a,i){ var s=0; while(i<a.length) s+=a[i++]; return [s,i,i--,i++,-i,+i,~i].join() }
var a=[1,2,3]; for(var i=0;i<20000;i++) post(a,i&3); print(post(a,0),post(a,0.5),post(a,"0"),post(a,{valueOf(){return 1}}),post(a,true),post(a,null),post(a,undefined),post([],2147483647),post([],-0.5),post([],-0));
function un(x){ return [+x,~x,~~x,-x,x++,++x].join() } var vs=[1,-1,1.5,-2.7,1e10,NaN,Infinity,-0,true,false,null,undefined,"5","x",[7],{}];
for(i=0;i<20000;i++) un(vs[i%7]); print(vs.map(un).join(";")); for(i=0;i<20000;i++) un(vs[i%12]); print(vs.map(un).join(";"));
function big(x){ x++; return ~x } for(i=0;i<9000;i++) big(i); print(big(5n)); try{ un(1n) }catch(e){ print(e.message) } try{ un(Symbol()) }catch(e){ print(e.message) }
function flags(a,b){ return (a<<2)|(a>b)|((a===b)<<1)^(a<b) } var fs=0; for(i=0;i<20000;i++) fs+=flags(i&7,3); print(fs,flags(3,3),flags(9,3),flags(1.5,"2"));
