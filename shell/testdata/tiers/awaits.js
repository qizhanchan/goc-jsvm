// What a job resumes gives back its part of the stack: these take far more than all of it.
var big=new Array(5000).fill(1), n=0;
async function f(){ await null; n++; await null; return arguments.length }
async function* g(){ yield* [1,2,3] }
(async()=>{ var s=0; for(var r=0;r<20;r++) s+=(await Promise.all(Array.from({length:100},()=>f(...big)))).reduce((a,b)=>a+b,0);
 for await(var x of g(...big)) s+=x;
 function depth(k){ try{ return depth(k+1) }catch(e){ return k } }
 print(n,s,depth(0)>1000) })();
