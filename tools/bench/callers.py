# callers.py bin script secs name...: who calls into these (chain of 4), machine code by name
import subprocess,sys,re,time,bisect,os,collections
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from sampling import script_thread
import tempfile;LOG=os.path.join(tempfile.mkdtemp(),'log');b,sc,sec=sys.argv[1:4]
p=subprocess.Popen([b,sc],stderr=open(LOG,'w'),stdout=subprocess.DEVNULL,env=dict(os.environ,GOCJS_PERFMAP='1'));time.sleep(1.5)
o=script_thread(subprocess.run(['sample',str(p.pid),sec,'1','-mayDie'],capture_output=True,text=True).stdout);p.kill();p.wait()
M=[]
for l in open(LOG,errors='replace'):
    f=l.rstrip('\n').split(' ',4)
    if f[0]=='code': M.append((int(f[2]),int(f[3]),f[1]+':'+(f[4] if len(f)>4 else '')))
M.sort();S=[m[0] for m in M]
def name(a):
    i=bisect.bisect(S,a)-1
    return M[i][2] if i>=0 and a<M[i][0]+M[i][1] else 'jit?'
st=[];C={n:collections.Counter() for n in sys.argv[4:]};T=0
for l in o.split('\n'):
    m=re.match(r'^([ +!:|]*)(\d+) (.*)$',l)
    if not m: continue
    d=len(m[1]);n=int(m[2]);t=m[3]
    if t.startswith('???'):
        a=re.search(r'\[(0x[0-9a-f]+)',t);t=name(int(a[1],16)) if a else t
    else: t=re.sub(r'\s+\(in .*','',t).split('goc_jsvm_')[-1]
    while st and st[-1][0]>=d: st.pop()
    st.append((d,t));T=max(T,n)
    for k in C:
        if t.endswith(k) and not any(x[1].endswith(k) for x in st[:-1]): C[k][' < '.join(x[1] for x in st[-2:-6:-1])]+=n
for k in C:
    print('==',k,'%.1f%%'%(100*sum(C[k].values())/T))
    for q,v in C[k].most_common(7): print('  %.1f%% %s'%(100*v/T,q[:170]))
