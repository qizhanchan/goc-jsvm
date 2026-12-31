var C=[Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,Int32Array,Uint32Array,Float16Array,Float32Array,Float64Array];
var vals=[0,1,-1,127.5,128.5,254.5,255.5,-0.5,300,-300,65536.7,2147483648,4294967295,1e20,-1e20,NaN,Infinity,-Infinity,0.1,1.5,-0];
var out=[];
for (var c of C) { var set=new Function("a","v","for(var i=0;i<a.length;i++)a[i]=v[i]"), get=new Function("a","var r=[];for(var i=0;i<a.length;i++)r[i]=a[i];return r"), sum=new Function("a","var s=0;for(var i=0;i<a.length;i++)s+=a[i];return s");
 var a=new c(vals.length); for(var k=0;k<3000;k++){set(a,vals);var r=get(a);sum(a)} out.push(c.name+": "+r.map(x=>Object.is(x,-0)?"-0":x)+" "+sum(a)); }
print(out.join("\n"));
var f=new Float64Array(new BigUint64Array([0xffffffffffffffffn,0x7ff0000000000001n]).buffer); function nn(a,i){return a[i]} for(var k=0;k<5000;k++)nn(f,k&1); print(nn(f,0),nn(f,1),typeof nn(f,0), nn(f,2), nn(f,-1));
var q=new Uint8Array(4); function oob(a,i,v){a[i]=v;return a[i]} for(var k=0;k<5000;k++)oob(q,k&3,k); print(oob(q,9,1),oob(q,-1,1),oob(q,"1",{valueOf(){return 7}}),q);
var rb=new ArrayBuffer(8,{maxByteLength:16}),ra=new Uint8Array(rb); function ln(a){return a.length} for(k=0;k<5000;k++)ln(ra); rb.resize(16); print(ln(ra)); var d=new Uint8Array(8); for(k=0;k<5000;k++){ln(d);nn(d,3)} d.buffer.transfer(); print(ln(d),nn(d,3));
function ap(n){var r=[];for(var i=0;i<n;i++)r[i]=i*2;return r} for(k=0;k<3000;k++)ap(20); var z=ap(500); print(z.length,z[499]); Object.defineProperty(Array.prototype,"5",{set(v){print("setter",v)},configurable:true}); print(ap(7).length); delete Array.prototype[5];
