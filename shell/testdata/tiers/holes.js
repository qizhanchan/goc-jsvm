function f(x){return [x,1,,3,,5,,]} for(var i=0;i<20000;i++){var a=f(i);if(a.length!==7||a[3]!==3||a[5]!==5||2 in a||a[0]!==i)throw i} print("ok")
