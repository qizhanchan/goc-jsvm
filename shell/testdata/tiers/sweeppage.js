// Old objects that are alone in their page, written to while a large heap is
// being marked, and moved from where the marking has not been to where it has:
// it first hears of them at its end. Their pages must not count as dead.
function mk(i){ return {id:i,a:null,b:i+1} }
function sparse(){ var k=[],junk=[]; for(var i=0;i<30000;i++){ var o=mk(i); if(i%3000==0) k.push(o); else junk.push(o) } return k }
function huge(n){ var l=null; for(var i=0;i<n;i++) l={next:l,v:[i]}; return l }
var bad=0, n=0, N=12;
function check(k,r){ if(k.length!==10) bad++; for(var j=0;j<k.length;j++) if(k[j].id!==j*3000||k[j].b!==j*3000+1||k[j].a.r!==r||k[j].a.j!==j) bad++ }
function touch(k,r){ for(var j=0;j<k.length;j++) k[j].a={r:r,j:j} }
// The mark stack is last in, first out: one end comes before the list, the other after.
var H={a:{b:{c:[]}},l:null,z:{b:{c:[]}}};
for(var i=0;i<N;i++){ H.a.b.c.push(sparse()); H.z.b.c.push(null) }
H.l=huge(200000);
for(var r=0;r<3;r++){
  var old=null;
  for(i=0;i<1500;i++){
    for(var q=0;q<1000;q++) old={next:old,v:[q]};
    n++;
    var x=H.a.b.c, y=H.z.b.c;
    for(var j=0;j<N;j++){ if(n%(3+j)==0){ var t=x[j]; x[j]=y[j]; y[j]=t } touch(x[j]||y[j],n) }
  }
  for(j=0;j<N;j++) check(H.a.b.c[j]||H.z.b.c[j],n);
}
print(n,bad);
// The same with hidden classes: old ones that only new objects have, and that
// get another property while the marking goes on.
var P=[], drop=[]; for(i=0;i<20000;i++){ var p={i:i}, c=Object.create(p); c.f=1; if(i%2000==0) P.push(p); else drop.push(p,c) } drop=c=p=null;
var last=[]; bad=0;
for(r=0;r<3;r++){
  old=null;
  for(i=0;i<1500;i++){
    for(q=0;q<1000;q++) old={next:old,v:[q]};
    if(i%5==0) for(j=0;j<P.length;j++){ c=Object.create(P[j]); c.f=i; c["p"+r+"_"+i%50]=j; last[j]=c }
  }
  for(j=0;j<P.length;j++) if(last[j].f!==1495||last[j].i!==j*2000||Object.keys(last[j]).join()!=="f,p"+r+"_45") bad++;
}
print(P.length,bad);
