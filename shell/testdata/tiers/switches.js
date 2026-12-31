// switch statements: tables of int32 labels, and chains of comparisons.
var odd=[0,-0,1,2,3,3.0,3.5,4,5,6,7,9,10,11,-1,-2,-3,-7,-8,100,1e9,-1e9,2147483647,-2147483648,2147483648,4294967297,NaN,Infinity,-Infinity,
 "3","a","",true,false,null,undefined,{},[3],{valueOf(){return 3}},Symbol.iterator,3n,0.1+0.2];
function show(v){ return typeof v=="symbol"?"sym":typeof v=="bigint"?v+"n":typeof v=="object"&&v?"obj":1/v==-Infinity?"-0":String(v) }
function dense(x){ switch(x){ case 0: return "a"; case 1: return "b"; case 2: return "c"; case 3: return "d"; case 4: return "e"; case 5: return "f"; case 6: return "g"; case 7: return "h" } return "none" }
function ref(x){ return x===0?"a":x===1?"b":x===2?"c":x===3?"d":x===4?"e":x===5?"f":x===6?"g":x===7?"h":"none" }
function neg(x){ switch(x){ case -3: return 1; case -1: return 2; case 0: return 3; case 2: return 4; case -2: return 5; case 5: return 6; default: return 0; case -7: return 7 } }
function gaps(x){ var r=""; switch(x){ case 10: r+="t"; case 3: r+="3"; break; case 100: r+="h"; default: r+="d"; case 7: r+="7"; break; case 3: r+="again"; break; case 11: case 9: r+="n" } return r }
function chars(s){ var n=0; for(var i=0;i<s.length;i++){ switch(s.charCodeAt(i)){ case 32: case 9: case 10: continue; case 40: case 41: n+=1; break; case 48: case 49: case 50: case 51: case 52: case 53: case 54: case 55: case 56: case 57: n+=10; break; case 97: n+=100; default: n+=1000; break; case 123: n+=1e4 } n+=1e5 } return n }
function nested(a,b){ var r=0; out: for(var i=0;i<4;i++){ switch(a){ case 1: switch(b){ case 1: r+=1; break; case 2: r+=2; continue out; case 3: r+=3; break out; case 4: r+=4; default: r+=100 } r+=1000; break;
   case 2: r+=2e4; continue; case 3: switch(i){ case 0: case 1: case 2: r+=i; break; case 3: return -r; case 4: r=0 } break; case 4: break out; default: r+=1e6 } r+=1e5 } return r }
function* gen(x){ for(var i=0;i<3;i++){ switch(x+i){ case 1: yield "one"; case 2: yield "two"; break; case 3: try{ yield "three" }finally{ yield "fin" } break; case 4: x=yield "four"; break; default: yield "d"+x } } }
function fin(x){ var r=""; try{ switch(x){ case 1: r+="1"; return r; case 2: throw new Error("two"); case 3: r+="3"; break; case 4: try{ return r+"4" }finally{ r+="f" } case 5: r+="5" } r+="e" }catch(e){ r+=e.message }finally{ r+="F" } return r }
function lex(x){ switch(x){ case 0: let a=1; return ()=>a; case 1: return ()=>typeof b; case 2: let b=2; case 3: try{ a=x; return ()=>a }catch(e){ return ()=>e.name } case 4: class K{ } return ()=>K.name } }
function big(x){ switch(x){ case 0: return 0; case 70000: return 1; case 140000: return 2; case -70000: return 3; case 2147483647: return 4; case -2147483648: return 5 } return -1 }
function mixed(x){ switch(x){ case 1: return "i"; case "1": return "s"; case 2: return "j"; case 3: return "k"; case 1.5: return "h"; case 4: return "l"; case -0: return "z"; case null: return "n" } return "?" }
var calls=""; function f(v){ calls+=v; return v }
function order(x){ switch(x){ case f(1): return "a"; case 2: return "b"; case f(3): return "c"; case 4: return "d"; case 5: return "e" } return "-" }
function wide(x){ switch(x){ case 0x7ffffff0: return 1; case 0x7ffffff1: return 2; case 0x7ffffff2: return 3; case 0x7ffffff3: return 4; case 0x7fffffff: return 5 } return 0 }
function low(x){ switch(x){ case -2147483648: return 1; case -2147483647: return 2; case -2147483646: return 3; case -2147483645: return 4; case -2147483640: return 5 } return 0 }
var bigSrc="switch(x){"; for(var i=0;i<300;i++) bigSrc+="case "+(i*3-50)+": return "+i+";"; var many=new Function("x",bigSrc+"} return -1");
var hugeSrc="switch(x){"; for(i=0;i<70000;i++) hugeSrc+="case "+i+": "+(i%1000==0?"return "+i+";":""); var huge=new Function("x",hugeSrc+"} return -1");
function all(){ var out=[];
 for(var i=0;i<odd.length;i++){ var v=odd[i]; if(dense(v)!==ref(v)) out.push("dense differs for "+show(v));
  out.push(show(v)+": "+[dense(v),neg(v),gaps(v),nested(v,3),fin(v),big(v),mixed(v),wide(v),low(v),many(v)].join(" ")) }
 var s=0; for(i=-60;i<900;i++) s+=many(i)*i+gaps(i).length+neg(i%9-4)+big(i*70000)+wide(0x7ffffff0+i%17)+low(-2147483648+i%11); out.push(s);
 out.push(chars("a (b) 12\t{9}\n zz"), [1,2,3,4,5].map(a=>[0,1,2,3,4,5].map(b=>nested(a,b)).join()).join(" "));
 for(i=0;i<6;i++){ var g=gen(i), r=[], t; while(!(t=g.next(1)).done) r.push(t.value); var h=gen(i); h.next(); r.push(h.return(7).value, h.next().value); out.push(r.join()) }
 for(i=0;i<5;i++){ try{ out.push(lex(i)()) }catch(e){ out.push(e.name) } }
 calls=""; out.push([1,2,3,4,5,6,"1"].map(order).join("")+calls);
 return out.join("\n") }
var first=all(); print(first); print([0,1000,1000.5,-1,69000,69999,70000,"1000",NaN].map(huge).join());
for(var k=0;k<300;k++) if(all()!==first) print("changed in round",k);
// First only int32, then the rest.
function later(x){ switch(x){ case 1: return 1; case 2: return 2; case 3: return 3; case 4: return 4; case 6: return 6 } return 0 }
var t=0; for(i=0;i<50000;i++) t+=later(i&7); print(t); t=0; for(i=0;i<50000;i++) t+=later((i&7)+(i&8)/16); print(t); print(odd.map(later).join(""));
for(i=0;i<50000;i++) t+=later(i&1?"3":i&7); print(t, later(3.0), later(-0), later({}));
// Labels that are no literals.
const A=Symbol("a"), B=Symbol("b"), C={}, D="dd", E=5;
function consts(x){ switch(x){ case A: return 1; case B: return 2; case C: return 3; case D: return 4; case E: return 5; case late: return 6; default: return 0 } }
try{ consts(A); print(consts(B)); consts(0) }catch(e){ print(e.name) } let late=1.5; t=0; var cs=[A,B,C,D,E,late,"d"+"d",{},5.0,Symbol("a")];
for(i=0;i<60000;i++) t+=consts(cs[i%cs.length]); print(t, cs.map(consts).join(""));
function strs(x){ switch(x){ case "if": return 1; case "else": return 2; case "for": return 3; case "while": return 4; case "": return 5 } return 0 }
var words=["if","else","for","while","","i"+"f","whil","fo"+"r",1,null,"é"]; t=0; for(i=0;i<60000;i++) t+=strs(words[i%words.length])*(i%7); print(t, words.map(strs).join(""));
function ident(x,a,b){ switch(x){ case a: return 1; case b: return 2 } return 0 } var o1={}, o2={}; t=0; for(i=0;i<60000;i++) t+=ident(i%3?o1:o2,o1,o2)+ident(o1,NaN,o1)+ident(NaN,NaN,0); print(t);
// Many constants of the script: found by their bits where the order cannot be told.
const S0=Symbol(), S1=Symbol(), S2={}, S3=function(){}, S4=Symbol.for("s4"), S5=[], S6=Symbol(), S7=S1; let L8=Symbol(), n9=0;
function byBits(x){ switch(x){ case S0: return 0; case S1: return 1; case null: return "null"; case S2: return 2; case S3: return 3; case undefined: return "undef"; case S4: return 4; case true: return "t";
  case S5: return 5; case S7: return 7; case false: return "f"; case S6: return 6; case L8: return 8; case S9: return 9; case (n9++,S0): return 10; default: return -1 } }
var bs=[S0,S1,S2,S3,S4,S5,S6,L8,null,undefined,true,false,0,"",NaN,{},Symbol(),Symbol.for("s4")], r9=[];
for(i=0;i<40000;i++){ try{ r9[i%bs.length]=byBits(bs[i%bs.length]) }catch(e){ r9[i%bs.length]=e.name } if(i==20000) L8=bs[13]=Symbol() } print(r9.join(), n9);
const S9=Symbol(); bs.push(S9); for(i=0;i<40000;i++) r9[i%bs.length]=byBits(bs[i%bs.length]); print(r9.join(), n9);
function tail(x){ var r=0; switch(x){ case S0: r+=1; case S1: r+=2; break; case S2: case S3: r+=4; case S4: r+=8; default: r+=16; case S5: r+=32; break; case S6: r+=64 } return r }
t=0; for(i=0;i<40000;i++) t+=tail(bs[i%bs.length])*(i%3); print(t, bs.map(tail).join());
// Strings that are no atoms, of the labels' lengths and others.
var parts="if else for while iff els whil".split(" "), built=[]; for(i=0;i<64;i++){ var w=""; for(var c of parts[i%7]) w+=c; built.push(i%3?w:w+(i%5?"":"x")) }
t=0; for(i=0;i<60000;i++) t+=strs(built[i&63])*(i%5); print(t, built.map(strs).join(""));
function eq2(x){ return (x==="while"?1:0)+(x==="for"?2:0)+(x!=="if"?4:0) } t=0; for(i=0;i<60000;i++) t+=eq2(built[i&63]); print(t, eq2("for"), eq2(1), eq2(built[2]), eq2(built[3]));
// A table of the labels' values, once all are constants that have them.
const N5=5, STR="x"+1, NAN=NaN, OBJ={};
function table(x){ var r=""; switch(x){ case S0: r+="0"; case S1: r+="1"; break; case N5: r+="n"; break; case S2: return "2"; case null: r+="null"; case STR: r+="s"; break; case true: r+="t"; break;
  case S3: r+="3"; break; default: r+="d"; case S4: r+="4"; break; case NAN: r+="nan"; break; case S1: r+="again"; break; case false: r+="f"; break; case OBJ: r+="o"; case S6: r+="6" } return r }
function early(x){ switch(x){ case S0: return 0; case S1: return 1; case S2: return 2; case S3: return 3; case S4: return 4; case S5: return 5; case S6: return 6; case LATE: return 7; case OBJ: return 8 } return -1 }
function vars(x){ switch(x){ case S0: return 0; case S1: return 1; case S2: return 2; case S3: return 3; case L8: return 8; case undefined: return "u"; case gv: return "g"; case S6: return 6; case null: return "n" } return -1 }
var gv=OBJ, tv=[S0,S1,S2,S3,S4,S5,S6,OBJ,null,true,false,undefined,5,5.5,"x1","x"+(n9?1:2),NaN,{},Symbol(),L8,-0,0n];
function each(f){ return tv.map(v=>{ try{ return f(v) }catch(e){ return e.name } }).join() }
print(each(table)); print(each(early)); print(each(vars)); for(i=0;i<3000;i++){ each(table); each(early); each(vars) }
const LATE=Symbol(); tv.push(LATE); gv=S5; L8=LATE; print(each(table)); print(each(early)); print(each(vars)); for(i=0;i<3000;i++){ each(table); each(early); each(vars) }
gv=undefined; L8=S0; print(each(table)); print(each(early)); print(each(vars));
function* tg(x){ switch(x){ case S0: yield 0; case S1: yield 1; break; case S2: yield 2; case S3: case S4: case S5: case S6: try{ yield 3 }finally{ yield "f" } case OBJ: yield 8; default: yield "d" } }
for(i=0;i<2000;i++) t=tv.map(v=>[...tg(v)].join("")).join(); print(t);
