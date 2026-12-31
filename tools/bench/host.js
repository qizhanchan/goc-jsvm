// Runs one JetStream test in the shell's main realm: worlds of their own are not what is measured.
{const i=Realm.create(),D=Realm.global(i),rd=read,ev=evalAs,P=print,lg=(...a)=>P(...a);
globalThis.read=(p,m)=>m==='binary'?new Uint8Array(readbuffer(p)):rd(p);
D.read=globalThis.read;D.print=D.printErr=lg;D.console={log:lg,warn:lg,error:lg,debug:lg,info:lg,assert(x,m){if(!x)throw Error('assert '+m)}};globalThis.console.log=lg;D.readbuffer=readbuffer;D.load=p=>Realm.eval(i,rd(p));
D.Realm={createAllowCrossRealmAccess:()=>1,global:()=>globalThis,eval:(j,s)=>ev(s,''),dispose(){}};
D.JetStreamParamsSource=new Map([['test',JSTEST],['dumpJSONResults','true']]);D.load('./cli.js');}
