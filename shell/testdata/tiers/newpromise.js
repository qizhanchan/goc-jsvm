// new Promise in every way it can go
const log=[]; const say=(...a)=>log.push(a.join(" "));
function ex(r,j){ r(1); }
function thr(r,j){ throw new RangeError("t"); }
function both(r,j){ j("no"); r("yes"); throw 1; }
function none(){ }
function three(a,b,c){ a([typeof a,typeof b,typeof c,arguments===undefined]); }
function many(a,b,c,d,e){ var x=[a,b,c,d,e]; b(x.length+":"+x.map(y=>typeof y)); }
class Sub extends Promise {}
const lat=[];
async function run(n){
  for(let i=0;i<n;i++){
    await new Promise(ex);
    try{ await new Promise(thr) }catch(e){ if(!(e instanceof RangeError)) say("bad") }
    try{ await new Promise(both) }catch(e){ if(e!=="no") say("bad2",e) }
    new Promise(none);
    const q=await new Promise((a,b,c)=>a(typeof c)); if(q!=="undefined") say("bad3",q);
    try{ await new Promise(many) }catch(e){ if(e!=="5:function,function,undefined,undefined,undefined") say("bad4",e) }
    let f; const p=new Promise(r=>{f=r}); f(p===p&&i); if(await p!==i) say("bad5");
    const s=new Sub(ex); if(!(s instanceof Sub)) say("bad6");
    const nest=await new Promise(r=>r(new Promise(q=>q(i)))); if(nest!==i) say("bad7",nest);
    const o={then(r){r(7)}}; if(await new Promise(r=>r(o))!==7) say("bad8");
    const z=new Promise(r=>r(z0())); function z0(){ return i } if(await z!==i) say("bad9");
    const ar=new Promise(function(){ this===undefined; arguments[0](arguments.length) }); if(await ar!==2) say("bad10",await ar);
    if((i&63)===0) await new Promise(r=>Promise.resolve().then(r));
  }
}
function deep(k){ return new Promise(r=>{ if(k>0) deep(k-1).then(r); else r("deep"); }); }
function inf(){ const p=new Promise(()=>{ inf(); }); p.catch(()=>{}); return p; }
let names; new Promise((r,j)=>{ names=[r.name,r.length,j.name,j.length,Object.getPrototypeOf(r)===Function.prototype,"prototype" in r,String(r)]; });
try{ Promise(ex) }catch(e){ say(e.message) }
try{ new Promise(3) }catch(e){ say(e.message) }
function st(){ return new Promise(r=>{ r(new Error("s").stack.split("\n").slice(0,5).map(l=>l.replace(/\(.*[\/]/,"(")).join("|")) }) }
(async()=>{ await run(3000); say(await deep(300)); for(let i=0;i<500;i++) await st(); say(await st()); say(names.join());
 const p=inf(); p.catch(()=>{}); say(typeof p); for(let i=0;i<5;i++){let c=0;const big=[];for(let k=0;k<20000;k++)big.push(new Promise(r=>r(k)));for(const v of await Promise.all(big))c+=v;say(c)}
 say("end"); })().catch(e=>say("ERR",e.stack)).then(()=>print(log.join("\n")));
