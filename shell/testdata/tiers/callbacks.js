function t(a){ var s=0; a.forEach((v,i)=>{s+=v*i}); var m=a.map(x=>x*2), f=a.filter(x=>x&1); return s+m.length+f.length+m[3]+a.reduce((p,c)=>p+c,0)+(a.some(x=>x>50)?1:0)+(a.every(x=>x<50)?1:0)+a.find(x=>x==7)+a.findIndex(x=>x==9)+a.reduceRight((p,c)=>p-c,0)}
var a=[]; for(var i=0;i<60;i++)a.push(i); var r; var t0=Date.now(); for(var k=0;k<60000;k++) r=t(a); print(r); var el=Date.now()-t0; if(el>1e9)print(el);
var h=[1,,3,,undefined,6,,]; var o=[]; function g(h,o){h.forEach((v,i)=>o.push(i,v)); var m=h.map(v=>v+1); o.push(m.length,1 in m,m[0]); o.push(h.filter(v=>true).length, h.find(v=>v===undefined), h.findIndex(v=>v===undefined));return m}
for(var k=0;k<9000;k++){o=[];g(h,o)} print(JSON.stringify(o));
class A extends Array{}; var q=A.from([1,2,3]); function sp(x){return x.map(y=>y) instanceof A} for(k=0;k<9000;k++) sp(a); print(sp(q),sp(a));
function th(x){return x.map(y=>{if(y===3)throw new Error("e");return y})} for(k=0;k<9000;k++) try{th([1,2])}catch(e){}; try{th([1,3])}catch(e){print(e.stack.replace(/\(.*\//g,"("))}
