// BigInt arithmetic of all lengths and signs, against identities and a hash of the digits.
var s=12345n; function rnd(bits){ var r=0n; for(var i=0;i<bits;i+=30){ s=(s*1103515245n+12345n)&((1n<<62n)-1n); r=r<<30n|(s>>20n&0x3fffffffn) } return r&((1n<<BigInt(bits))-1n) }
var L=[0,1,31,32,62,63,64,65,127,128,129,255,256,320,700,2700,2900], vs=[]; for(var l of L){ var r=rnd(l); vs.push(r,-r,(1n<<BigInt(l))-1n,-(1n<<BigInt(l)),(1n<<BigInt(l))) }
var h=7n, M=(1n<<127n)-1n, bad=0, n=0; function mix(x){ h=(h*31n+(x<0n?-x*2n+1n:x*2n))%M }
for(var a of vs) for(var b of vs){ n++; var t=a+b, d=a-b, p=a*b; mix(t); mix(d); mix(p); if(t-b!==a||d+b!==a||t!==b+a||p!==b*a) bad++;
 if(b){ var q=a/b, m=a%b; mix(q); mix(m); if(q*b+m!==a||(m<0n?-m:m)>=(b<0n?-b:b)||m&&(m<0n)!==(a<0n)||p/b!==a||p%b) bad++ } else { try{ a/b; bad++ }catch(e){ if(!(e instanceof RangeError)) bad++ } }
 var x=a&b,o=a|b,e=a^b; mix(x); mix(o); mix(e); if(x+o!==t||(e^b)!==a||~(~a|~b)!==x) bad++; if((a<b)===(a>=b)||(a<b)!==(d<0n)) bad++ }
for(a of vs) for(var k of [0n,1n,5n,63n,64n,65n,128n,200n,5000n]){ var u=a<<k; mix(u); mix(a>>k); if(u>>k!==a||u!==a*2n**k||(a>>-k)!==u||(a<<-k)!==a>>k||a-((a>>k)<<k)<0n||(a>>k)*2n**k>a) bad++; if(BigInt(a.toString())!==a||a>=0n&&BigInt("0x"+a.toString(16))!==a) bad++ }
print(n,bad,h); print((-5n)/2n,(-5n)%2n,5n%-2n,(-5n)>>1n,(-1n)>>200n,(-1n)<<64n,-(2n**64n)&-(2n**64n),(2n**64n-1n)+1n,0n*-5n,-0n);
function modp(a,b,P){ var r=a%P; return r>=0n?r:b+r } var P=2n**255n-19n, y=3n; for(var i=0;i<6000;i++) y=modp(y*y-BigInt(i),P,P); print(y); try{ 1n+1 }catch(e){ print(e.message) } try{ 1n>>>0n }catch(e){ print(e.message) } print((1n<<64n)==2**64,2n>1,"3">2n);
