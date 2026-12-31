# incl.py bin test...: inclusive share of phases in the real driver
from sampling import script_thread
import subprocess,sys,re,time,collections
import os,tempfile;H=os.path.dirname(os.path.abspath(__file__));WD=tempfile.mkdtemp();J=os.path.abspath(os.environ.get('JETSTREAM',H+'/../../3rd_party/JetStream'));D=H+'/../../shell/testdata/d8.js'
P=[('parse','syntax__Parse|syntax__parser'),('compile','VM_compile|compileFunc|fnc_|vm__compile'),('jitbase','VM_jitCompile|VM_tierUp'),('jitopt','VM_optCompile|jTierOpt'),('gc','VM_collect|markPiece|sweepPage|allocSlow'),('src','strUTF8|vm__VM_wtf8|appendWTF8|cachedEval|keepEval|LineTable'),('regex','VM_match|regex__')]
for t in sys.argv[2:]:
    open(WD+'/%s.js'%t,'w').write(open(H+'/host.js').read().replace('JSTEST',"'%s'"%t)); p=subprocess.Popen([os.path.abspath(sys.argv[1]),D,WD+'/%s.js'%t],cwd=J,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    o=script_thread(subprocess.run(['sample',str(p.pid),os.environ.get('SECS','8'),'1','-mayDie'],capture_output=True,text=True).stdout); p.kill()
    st=[];C=collections.Counter();tot=0;prev=None
    L=[]
    for l in o.split('\n'):
        m=re.match(r'^([ +!:|]*)(\d+) (.*)$',l)
        if m: L.append((len(m[1]),int(m[2]),m[3]))
    main=False
    for i,(d,n,x) in enumerate(L):
        if x.startswith('Thread'): main='main-thread' in x; st=[]
        if not main: continue
        while st and st[-1][0]>=d: st.pop()
        ch=0;j=i+1
        dd=None
        while j<len(L) and L[j][0]>d:
            if dd is None: dd=L[j][0]
            if L[j][0]==dd: ch+=L[j][1]
            j+=1
        self=n-ch
        st.append((d,x))
        if self>0 and 'dyld_start' not in x:
            tot+=self; k='js+runtime'
            for name,r in P:
                if any(re.search(r,y[1]) for y in st): k=name; break
            if k=='js+runtime' and x.startswith('???'): k='jit code'
            C[k]+=self
    print('%-26s %5d '%(t,tot),' '.join('%s %.0f%%'%(k,100*v/tot) for k,v in C.most_common()))
