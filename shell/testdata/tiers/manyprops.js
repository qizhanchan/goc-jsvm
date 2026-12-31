// Objects with many named properties share a shape; sites with many shapes; adding into slots.
var body=""; for(var i=0;i<400;i++) body+="this.p"+i+"="+i+";"; var Big=new Function(body), s=0; function sum(o){ return o.p0+o.p150+o.p399 } function bump(o){ o.p300++; o.p5+=2; return o.p300+o.p5 }
for(i=0;i<300;i++){ var b=new Big(); for(var j=0;j<50;j++) s+=sum(b)+bump(b) } print(s,Object.keys(b).length); delete b.p7; print(sum(b),bump(b),"p7" in b);
function shapes(n){ var o={}; for(var i=0;i<n;i++) o["k"+i]=i; o.x=n; return o } var os=[]; for(i=0;i<40;i++) os.push(shapes(i)); os.push({get x(){ return -1 },set x(v){ this.y=v }},Object.freeze({x:5}),Object.create({x:77}),[],function(){},5,"str",new Proxy({x:3},{}));
function gx(o){ return o.x } function sx(o,v){ o.x=v; return o.x } var t=0; for(i=0;i<60000;i++){ var o=os[i%os.length], r=gx(o); if(r!==undefined) t+=r; sx(o,i%97) } print(t,os.map(gx).join());
function P(n){ for(var i=0;i<n;i++) this["q"+i]=i; this.a1=1; this.a2=2; this.a3=3; this.a4=4; this.a5=5; this.a6=6 } t=0; for(i=0;i<20000;i++){ var p=new P(i%12); t+=p.a1+p.a6+Object.keys(p).length } print(t);
var m={}; for(i=0;i<2000;i++) m["z"+(i*7%2000)]=i; t=0; for(var k in m) t+=m[k]; print(t,Object.keys(m).slice(0,3).join());
