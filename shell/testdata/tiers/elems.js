// Reads of nothing and stores into holes and behind the end, hot, then with things in the way.
function rd(a,i){ return a[i] } function wr(a,i,v){ a[i]=v; return a.length } function twice(a,i){ return [a[i],a[i]] }
var h=new Array(8); h[2]="x"; for(var i=0;i<30000;i++){ rd(h,i&7); rd([1,2],i&3) }
print([0,1,2,7,8,100,-1,1.5,"2",NaN,undefined].map(k=>rd(h,k)).join("|")); h[-1]="neg"; print(rd(h,-1),rd("abc",1),rd({3:4},3),rd(new Uint8Array(3),1),rd(new Uint8Array(3),5));
function fill(n){ var a=new Array(n); for(var i=0;i<n;i++) a[i]=i; for(i=0;i<5;i++) a[n+i]=-i; var s=0; for(i=0;i<a.length+3;i++){ var v=a[i]; if(v!==undefined) s+=v } return [a.length,s].join() }
for(i=0;i<3000;i++) fill(i%40); print(fill(0),fill(10),fill(5000));
function rev(n){ var a=[]; for(var i=n;i>=0;i--) a[i]={i}; var s=0; for(var o of a) s+=o.i; return s+a.length } for(i=0;i<500;i++) rev(30); print(rev(100));
for(i=0;i<20000;i++){ wr([1,2],i%5,i); wr(new Array(4),i&3,{}) } var f=Object.freeze([1,2]); print(wr(f,0,9),wr(f,2,9),f.join()); var ne=Object.preventExtensions([1,,3]); print(wr(ne,1,9),wr(ne,3,9),wr(ne,0,7),ne.join());
var ro=[1,2]; Object.defineProperty(ro,"length",{writable:false}); print(wr(ro,2,3),wr(ro,1,5),ro.join()); var sp=[]; sp[1e7]=1; print(wr(sp,5,1),rd(sp,5),rd(sp,1e7)); class X extends Array{} var x=new X(3); print(wr(x,3,1),rd(x,0),rd(x,3));
var set=""; var p={__proto__:Array.prototype}; print(wr(p,0,1),p.length); function strict(a,i){ "use strict"; a[i]=1 } for(i=0;i<9000;i++) strict([],0); try{ strict(f,5) }catch(e){ print(e.message) }
print(twice([,1],0).length,rd([,1],0)); Array.prototype[0]="P"; print(rd([,1],0),rd([],0),rd(h,0)); Object.defineProperty(Array.prototype,1,{set(v){ set+=v },get(){ return "G" },configurable:true}); print(wr([],1,"s"),wr([,,],1,"t"),set,rd([],1)); delete Array.prototype[0]; delete Array.prototype[1]; print(rd([],0));
// A function that is hot by its calls, with a loop.
function mix(a,b){ var t=0; for(var i=0;i<16;i++) t=(t<<1^a[i&3]+b)|0; if(t===7) t=1; return t } var z=0; for(i=0;i<60000;i++) z^=mix([i,1,2,3],i); print(z);
// One place for typed and plain arrays, and a property of numbers among objects.
function at4(a,i){ a[i]=a[i]+1|0; return a[i] } var ta=new Uint32Array(8), ia=new Int32Array(8), pa=[1,2,3,4,5,6,7,8], q=0; for(i=0;i<30000;i++) q+=at4(i%900<600?ta:pa,i&7); for(i=0;i<30000;i++) q+=at4([ta,ia,pa,{0:1}][i&3],i&7); print(q,pa.join(),ta.join());
function px(v){ return v.x } var pq=0; for(i=0;i<30000;i++) pq+=px({x:1}); for(i=0;i<30000;i++) pq+=px(i&1?{x:2}:5)===undefined?1:2; Number.prototype.x=9; print(pq,px(4),px("s"),px({x:3})); delete Number.prototype.x; try{ px(null) }catch(e){ print(e.message) }
