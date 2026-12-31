// Remainders by numbers just below a power of two, against the definition.
var bad=0, x=88172645463325252n, M=(1n<<64n)-1n; function rnd(n){ var r=0n; for(var i=0;i<n;i++){ x^=(x<<13n)&M; x^=x>>7n; x^=(x<<17n)&M; r=r<<64n|(x%7n==0n?M:x%11n==0n?0n:x) } return r }
var P=[(1n<<255n)-19n,(1n<<256n)-(1n<<32n)-977n,(1n<<256n)-1n,(1n<<256n)-M,(1n<<128n)-1n,(1n<<128n)-M,(1n<<127n)-1n,(1n<<130n)-5n,(1n<<192n)-1n,(1n<<521n)-1n,(1n<<256n)-(1n<<64n),(1n<<129n)-1n,1n<<255n,(1n<<252n)+27742317777372353535851937790883648493n,(1n<<65n)-1n];
function mod(a,p){ return a%p } function chk(a,p){ var r=mod(a,p), q=a/p; if(q*p+r!==a||(a<0n?r>0n||-r>=p:r<0n||r>=p)) bad++ }
for(var k=0;k<P.length;k++){ var p=P[k]; for(var n=1;n<14;n++) for(var j=0;j<12;j++){ var a=rnd(n); chk(a,p); chk(-a,p); chk(a*p,p); chk(a*p-1n,p); chk(a*p+p-1n,p) } chk(p,p); chk(p*p,p); chk(p-1n,p); chk(p+1n,p); chk((p-1n)*(p-1n),p); for(n=60n;n<1100n;n+=31n){ chk((1n<<n)-1n,p); chk(1n<<n,p) } if(mod(p*3n+5n,-p)!==5n) bad++ }
print(bad,mod((1n<<512n)-1n,P[0]),mod(-(1n<<300n),P[1])); var g=9n,e=P[0]-2n,r=1n; while(e){ if(e&1n) r=r*g%P[0]; g=g*g%P[0]; e>>=1n } print(r,r*9n%P[0]);
