// Values an earlier call left in the frame of optimized code must not keep dead objects alive: a chain of all that was ever removed would grow without end.
function N(k){ this.k=k; this.next=null; this.p=[k,k,k,k,k,k,k,k] } var head=new N(0), tail=head; function add(k){ var n=new N(k); tail.next=n; tail=n; return n } function drop(){ var h=head; head=h.next; return h }
function step(k){ var a=drop(), b=add(k), c=a.k+b.k; if(k<200) c+=String(a&&b).length; return c } function many(from,n){ var s=0; for(var i=0;i<n;i++) s+=step(from+i); return s } for(var i=1;i<50;i++) add(i);
var refs=[], s=0; for(var r=0;r<60;r++){ s+=many(50+r*2000,2000); if(r%10==5) refs.push(new WeakRef(head)) } print(s,head.k,tail.k,refs.length); var n=0; for(var x=head;x;x=x.next) n++; print(n);
