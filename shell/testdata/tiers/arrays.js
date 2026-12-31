function nums(a){let r=[];for(let x of a)r.push(x);return r} function two(a){var [x,y]=a;return y}
for(var i=0;i<9000;i++){nums([1,2,3,4]);two([1,2])} function sh(n){var a=[1,2,3,4,5,6,7,8];a.length=1;a.length=n;return a}
print(JSON.stringify(nums(sh(4))),two(sh(3)),[..."ab"].length, JSON.stringify(nums(sh(4).slice())));
var bad=0;for(var i=0;i<20000;i++){var a=new Array(4);a[0]=1;var r=nums(a);if(r[1]!==undefined||r[3]!==undefined||two(a)!==undefined)bad++} print(bad);
{
function f(...a){return a.join()} function g(x,r){return f(x,...r)+f(...[x,x],...r)+f(...r)} for(var i=0;i<5000;i++)g(1,[2,3]); print(g(1,[2,3]),f(...[]))
}
function de(a,b){ if(a===b){if(a===0)return 1/a===1/b;return true} if(typeof a!==typeof b)return false; if(typeof a==='number')return isNaN(a)&&isNaN(b); if(typeof a!=='object')return false; for(var i=0;i<a.length;i++){if((i in a)!==(i in b))return "in"+i; if(de(a[i],b[i])!==true)return "el"+i} return true}
var A=[3,4,5];A[9999]=0;var B=A.slice(); for(var k=0;k<3;k++)print(de(A,B));
function s(a,i){return (i in a)} function d(a,b,i){return (i in a)!==(i in b)} for(var i=0;i<20000;i++){if(d(A,B,i%10000)){print("d",i);break}} for(var i=0;i<20000;i++){if(s(A,i%10000)!==(i%10000<3||i%10000==9999)){print("s",i,s(A,i%10000));break}}
