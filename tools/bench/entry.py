# entry.py bin test...: time in the runtime by the entry from machine code it was reached by (natives by name), mean share
from sampling import script_thread
import subprocess,sys,re,collections,concurrent.futures as cf
import os,tempfile;H=os.path.dirname(os.path.abspath(__file__));WD=tempfile.mkdtemp();J=os.path.abspath(os.environ.get('JETSTREAM',H+'/../../3rd_party/JetStream'));D=H+'/../../shell/testdata/d8.js'
def run(t):
    open(WD+'/%s.js'%t,'w').write(open(H+'/host.js').read().replace('JSTEST',"'%s'"%t)); p=subprocess.Popen([os.path.abspath(sys.argv[1]),D,WD+'/%s.js'%t],cwd=J,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    o=script_thread(subprocess.run(['sample',str(p.pid),os.environ.get('SECS','8'),'1','-mayDie'],capture_output=True,text=True).stdout); p.kill()
    L=[(len(m[1]),int(m[2]),re.sub(r'\s+\(in .*','',m[3]).split('goc_jsvm_')[-1]) for l in o.split('\n') if (m:=re.match(r'^([ +!:|]*)(\d+) (.*)$',l))]
    C=collections.Counter();T=0;st=[];main=False
    for i,(d,n,x) in enumerate(L):
        if x.startswith('Thread'): main=(i==0); st=[]
        while st and st[-1][0]>=d: st.pop()
        s=n;j=i+1;dd=L[j][0] if j<len(L) and L[j][0]>d else None
        while dd and j<len(L) and L[j][0]>d:
            if L[j][0]==dd: s-=L[j][1]
            j+=1
        st.append((d,x))
        if not main or s<=0 or 'dyld' in x: continue
        T+=s; q=[y for _,y in st]
        if x.startswith('???'): continue
        k=None
        for a in range(len(q)-1,-1,-1):
            if q[a] in('vm__VM_callNative','vm__callRaw') : k='native '+(q[a+1] if a+1<len(q) else 'call'); break
            if q[a].startswith('???'): k=(q[a+1] if a+1<len(q) else '?'); 
            if k:
                r=[y for y in q[a+1:] if 'rareOp' in y or 'slowOp' in y]
                if r and len(q)>a+3:
                    z=[y for y in q[a+1:] if y not in('vm__jSlowOpt','vm__jSlow','vm__VM_slowOp','vm__VM_rareOp')]
                    k+=' > '+(z[0] if z else 'self')
                break
        if any(re.search('collectAuto|sweepPage|allocSlow',y) for y in q): k='(gc)'
        if any('syntax__' in y or 'compileFunc' in y or 'optCompile' in y or 'jitCompile' in y for y in q): k='(compile)'
        C[k or 'other']+=s
    return t,T,C
A=collections.Counter();W=collections.defaultdict(list);n=0
with cf.ThreadPoolExecutor(3) as ex:
    for t,T,C in ex.map(run,sys.argv[2:]):
        n+=1
        for k,v in C.items(): A[k]+=100*v/T; W[k].append((100*v/T,t))
for k,v in A.most_common(60): print('%5.2f%% %-52s %s'%(v/n,k[:52],' '.join('%s:%.0f'%(t[:14],x) for x,t in sorted(W[k],reverse=True)[:4])))
