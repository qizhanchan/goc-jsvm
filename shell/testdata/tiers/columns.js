// Columns in error.stack on long lines; the numbers are those of d8.
const parts=['a','é','€','😀','\n','x=1;','\u2028','"\ud83d"'.slice(0,1)];let s=5;const R=n=>{s=(Math.imul(s,1103515245)+12345)>>>0;return (s>>>8)%n};
const out=[];
for(let t=0;t<40;t++){let body='';const n=R(6000);const only=R(3);for(let i=0;i<n;i++)body+=only?parts[R(R(20)?4:5)]:'a';
 let src='/*'+body+'*/ throw new Error("q")';try{(0,eval)(src)}catch(e){out.push(/<anonymous>:(\d+:\d+)/.exec(e.stack)[1])}}
const want='63:239 41:98 3:151 1:2266 1:2596 32:82 1:1903 1:5791 27:100 1:516 7:261 30:64 1:3529 3:297 17:168 60:91 45:18 55:16 1:5419 53:36 1:3155 3:38 18:89 29:151 1:2374 1:1880 29:221 1:510 1:93 11:63 1:81 1:762 31:177 1:3276 22:193 48:158 1:5418 1:3220 1:65 1:2515';
print(out.join(' ')===want?'fails 0':out.join(' '));
