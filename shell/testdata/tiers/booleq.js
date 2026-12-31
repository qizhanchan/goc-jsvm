// == and != with booleans, null, undefined and numbers among each other; parseInt of an integer
const vals=[true,false,null,undefined,0,1,-0,2,NaN,1.5,"","1","true",{},[],[1],Symbol.iterator,1n,0n];
function eq(a,b){return a==b} function ne(a,b){return a!=b}
function bools(a,b){return a==b} function boolsN(a,b){return a!=b}
function isF(a){return a==false} function isT(a){return true==a} function notF(a){return a!=false}
function cmpF(a,b){return (a<b)==false} function cmpT(a,b){return (a<b)===true} function cmpN(a,b){return (a===b)!=true}
function onlyB(a){return a==false} function bn(a,b){return a==b}
function pi(a){return parseInt(a)}
let out=[];
for(let k=0;k<4000;k++){ const a=(k&1)===0,b=(k&2)===0;
  if(bools(a,b)!==(a===b)||boolsN(a,b)!==(a!==b)) out.push("bools"+k);
  if(onlyB(a)!==!a) out.push("onlyB"); if(cmpF(k,7)!==!(k<7)||cmpT(k,7)!==(k<7)||cmpN(k,7)!==(k!==7)) out.push("cmp"+k);
  if(bn(a,null)||bn(undefined,b)||!bn(a,a)) out.push("bn"+k);
  if(pi(k-9)!==k-9) out.push("pi"+k); }
out.push(onlyB(0),onlyB(""),onlyB(null),onlyB("0"),bools(1,true),bools(null,undefined),bn(null,undefined),bn(0,false),bools({},true));
out.push(pi("12px"),pi(1.9),pi(-0.5),Object.is(pi(-0),0),pi(true),pi(1e21),pi());
for(let r=0;r<300;r++) for(const a of vals){ isF(a); isT(a); notF(a); for(const b of vals){ eq(a,b); ne(a,b); } }
for(const a of vals) out.push([isF(a),isT(a),notF(a),...vals.map(b=>+eq(a,b)+(ne(a,b)?"n":"e"))].join(""));
print(out.join("\n"));
