function p(f){return f.prototype} print(p(()=>1),typeof p(function(){}),p({m(){}}.m),typeof p(function(){"use strict"}),typeof p(function*(){}),p(async()=>1),typeof p(class{}),typeof p(function(){}));
function q(f){return f.caller} try{print(q(()=>1))}catch(e){print(e.message)} print(q(function(){}));
function r(f){return f.arguments} for(var i=0;i<3;i++)try{print(r(i&1?function(){}:()=>1))}catch(e){print(e.message)}
