# mk.py test...: writes q-<test>.js into the current directory, a test of JetStream as one script that runs its iterations for LIMIT ms (default 3000) and prints the average time of the later half.
import re,sys,json
import os;J=os.environ.get('JETSTREAM',os.path.dirname(os.path.abspath(__file__))+'/../../3rd_party/JetStream')+'/'
s=open(J+'JetStreamDriver.js').read()
for t in sys.argv[1:]:
    m=re.search(r'name: "%s",(.*?)\n    }\)'%re.escape(t),s,re.S)
    if t.endswith('-wtb') and not m: # the web tooling tests: a bundle, and the files it works on
        names=dict(re.findall(r'"([^"]+)": "([^"]+)"',re.search(r'const WPT_FILE_NAMES = \{(.*?)\n\};',s,re.S)[1])); w='web-tooling-benchmark/'
        fl={k:J+w+'third_party/'+v for k,v in names.items()}; fl['BUNDLE']=J+w+'dist/%s.bundle.js'%t[:-4]
        class M: # what the pattern gives for the others
            def __getitem__(x,i): return '"./%sdist/%s.bundle.js" "./%sbenchmark.js"'%(w,t[:-4],w)
        m=M(); wtb='globalThis.self=globalThis;Object.assign(JetStream,{preload:%s,getString:async u=>read(u),getBinary:async u=>new Int8Array(readbuffer(u))});'%json.dumps(fl)
    else: wtb=''
    if not m: print('no',t); continue
    b=m[1]; fs=re.findall(r'"\./([^"]+\.js)"',b)
    pre='globalThis.self=globalThis;' if t.startswith('bigint') else ''
    o='globalThis.performance??={now,mark(){return{}},measure(){},timeOrigin:0};{const P_=print;globalThis.OUT_=P_;const l=()=>{};globalThis.console={log:l,error:P_,warn:l,info:l,debug:l,assert(x,m){if(!x)throw Error(m)}}};globalThis.JetStream={isInBrowser:false};\n'
    if 'deterministicRandom: true' in b: o+='(()=>{let s=49734321;Math.random=()=>{s=((s+0x7ed55d16)+(s<<12))&0xffffffff;s=((s^0xc761c23c)^(s>>>19))&0xffffffff;s=((s+0x165667b1)+(s<<5))&0xffffffff;s=((s+0xd3a2646c)^(s<<9))&0xffffffff;s=((s+0xfd7046c5)+(s<<3))&0xffffffff;s=((s^0xb55a4f09)^(s>>>16))&0xffffffff;return(s>>>0)/0x100000000};Math.random.__resetSeed=()=>{s=49734321}})();\n'
    o+=pre+wtb
    for f in fs: o+=open(J+f).read()+'\n;'
    o+='''
;(async()=>{const nw=()=>performance.now();const b=new Benchmark(60);if(b.init)await b.init();const t=[];const end=nw()+(globalThis.LIMIT??3000);for(let i=0;i<60||0;i++){b.prepareForNextIteration?.();const s=nw();await b.runIteration(i);t.push(nw()-s);if(nw()>end)break}
const u=t.slice(t.length>>1);OUT_("avg",(u.reduce((a,b)=>a+b)/u.length).toFixed(2),"first",t[0].toFixed(1),"n",t.length)})().catch(e=>OUT_("ERR",e,e.stack));'''
    open('q-'+t+'.js','w').write(o)
