// Strict code in functions that are not: heritage and computed keys of classes.
const got=[];
const fz=Object.freeze({a:1});
const t=(n,f)=>{let r;for(let i=0;i<3000;i++){try{r=f()}catch(e){r=e.name+': '+e.message}}got.push(n+' '+String(r))};
t(1,()=>{class c{static get [v0=0](){}}return typeof v0});
t(2,()=>{class c{[fz.a=2](){}}return 'ok'});
t(3,()=>{class c{[fz['a']=2](){}}return 'ok'});
t(4,()=>{class c extends (fz.b=2,Object){}return 'ok'});
t(5,()=>{class c{[delete fz.a](){}}return 'ok'});
t(6,()=>{class c extends (delete fz['a'],null){}return 'ok'});
t(7,()=>{fz.a=3;delete fz.a;v1=5;class c{[fz.zz](){}}fz.a=4;return typeof v1});
t(8,()=>{class c extends eval('delete c;Object'){}return 'ok'});
t(9,()=>{class c{[eval('v2=1')](){}}return typeof v2});
t(10,()=>{class c{[(0,eval)('v3=1')](){}}return typeof v3});
t(11,()=>{let f;class c{[(f=function(){return this},1)](){}}return f()===undefined});
t(12,()=>{let f;class c{[(f=()=>{v5=1},1)](){}}f();return typeof v5});
t(13,()=>{class c{static[(()=>{'x'.y=1;return 1})()]=2}return 'ok'});
t(14,()=>{class c{static['x'.y=1]=2}return 'ok'});
t(15,()=>{class c{static[null.y=1]=2}return 'ok'});
t(16,()=>{class c{static['x'.length++]=2}return 'ok'});
t(17,()=>{class c{static[fz.a++]=2}return 'ok'});
t(18,()=>{class c{static[[fz.a]=[3]]=2}return 'ok'});
t(19,()=>{class c{static[v6??=3]=2}return 'ok'});
t(20,()=>{const o={__proto__:{},m(){class c{[super.x=1](){}}return this.x}};Object.freeze(o);return o.m()});
t(21,()=>{const o={__proto__:{},m(){super.x=1;return this.x}};Object.freeze(o);return o.m()});
t(22,()=>{with({q:1}){class c{[q=5](){}}return q}});
t(23,()=>{class c{[class d{[fz.a=1](){}}](){}}return 1});
t(24,()=>{const a=[];Object.freeze(a);class c{[a[0]=1](){}}return 1});
t(25,()=>{var x=1;class c{[eval('var x=2;x')](){}}return x});
const want=[
 "1 ReferenceError: v0 is not defined",
 "2 TypeError: Cannot assign to read only property 'a' of object '#<Object>'",
 "3 TypeError: Cannot assign to read only property 'a' of object '#<Object>'",
 "4 TypeError: Cannot add property b, object is not extensible",
 "5 TypeError: Cannot delete property 'a' of #<Object>",
 "6 TypeError: Cannot delete property 'a' of #<Object>",
 "7 number",
 "8 SyntaxError: Delete of an unqualified identifier in strict mode.",
 "9 ReferenceError: v2 is not defined",
 "10 number",
 "11 true",
 "12 ReferenceError: v5 is not defined",
 "13 TypeError: Cannot create property 'y' on string 'x'",
 "14 TypeError: Cannot create property 'y' on string 'x'",
 "15 TypeError: Cannot set properties of null (setting 'y')",
 "16 TypeError: Cannot assign to read only property 'length' of string 'x'",
 "17 TypeError: Cannot assign to read only property 'a' of object '#<Object>'",
 "18 TypeError: Cannot assign to read only property 'a' of object '#<Object>'",
 "19 ReferenceError: v6 is not defined",
 "20 TypeError: Cannot add property x, object is not extensible",
 "21 undefined",
 "22 5",
 "23 TypeError: Cannot assign to read only property 'a' of object '#<Object>'",
 "24 TypeError: Cannot add property 0, object is not extensible",
 "25 1"
];
let fails=0;
for(let i=0;i<want.length;i++)if(got[i]!==want[i]){fails++;print(got[i]+' want '+want[i])}
print('fails '+fails);
