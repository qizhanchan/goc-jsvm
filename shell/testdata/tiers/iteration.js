function rep(f,n){var r;for(var i=0;i<(n||4000);i++)r=f(i);return r}
function sum(a){var s=0;for(var x of a)s+=x;return s} print(rep(i=>sum([1,2,i])),sum(new Set([1,2])),sum([1,,2]),sum("ab"),rep(i=>sum([])));
function brk(a){for(var x of a)if(x==2)return x;return -1} print(rep(i=>brk([1,2,3])),rep(i=>brk([1])));
function grow(a){var n=0;for(var x of a){if(n++<5)a.push(n)}return n} print(rep(i=>grow([1])));
function thr(a){try{for(var x of a)if(x==3)throw x}catch(e){return "c"+e}return "n"} print(rep(i=>thr([1,2,i&1?3:4])),thr([3]),thr([1]));
function d2(a){var [x,y=5]=a;return x+":"+y} print(rep(i=>d2([i,2])),d2([1]),d2([]),d2("pq"),rep(i=>d2(i&1?[1]:[1,2])),rep(i=>d2([,1])));
function d3(a){var [x,...r]=a;return x+r.length} print(rep(i=>d3([1,2,3])));
function swap(o){[o.a,o.b]=[o.b,o.a];return o.a} var oo={a:1,b:2}; print(rep(i=>swap(oo)));
var closed=0;var it={[Symbol.iterator](){return {next(){return {value:1,done:false}},return(){closed++;return {}}}}}; print(rep(i=>d2(it)),closed);
function f0(a,b,c){return [a,b,c,arguments.length].join()} function spr(a){return f0(...a)} print(rep(i=>spr([1,2])),spr([1,,3]),spr(new Set([7])),spr([]),spr(Array(300).fill(1)).slice(0,20)); try{spr(null)}catch(e){print(e.message)} try{spr(5)}catch(e){print(e.message)}
function spc(f,a){return f(...a)} print(rep(i=>spc(Math.max,[i,2])),rep(i=>spc(String.fromCharCode,[65,66]))); try{spc(3,[1])}catch(e){print(e.message)}
function app(f,t,a){return f.apply(t,a)} print(rep(i=>app(f0,null,[1,2,3,4])),app(f0,null,null),app(f0,null,undefined),app(f0,null,[1,,2])); try{app(3,1,[1])}catch(e){print(e.message)} try{app(f0,1,2)}catch(e){print(e.message)}
function sthis(){return typeof this} print(rep(i=>app(sthis,"s",[1])));
function inn(a,i){return i in a} print(rep(i=>inn([1,,2],i&3)),inn([1,,2],0),inn([1,,2],1),inn({a:1},"a"),inn([1],"length"),inn(new Uint8Array(3),2)); try{inn(3,1)}catch(e){print(e.message)}
function ev(a,f){return a.every(f)} print(rep(i=>ev([1,2],x=>x>0)),rep(i=>ev([1,2],i&1?x=>x>1:x=>true)),rep(i=>ev([1,2],Boolean))); try{ev([1],3)}catch(e){print(e.message)} try{ev([],{})}catch(e){print(e.message)}
function args(){var s=0;for(var i=0;i<arguments.length;i++)s+=arguments[i];return s} print(rep(i=>args(1,2,i)),args());
function am(a,b){arguments[0]=9;b=7;return a+","+arguments[1]} print(rep(i=>am(1,2)),am(),am(1));
Array.prototype[Symbol.iterator]=function*(){yield 42}; print(sum([1,2]),spr([1,2]),d2([1]));
