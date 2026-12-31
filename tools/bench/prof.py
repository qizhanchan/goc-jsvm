# prof.py bin script [secs]: samples by innermost function, machine code by its name (macOS). W is the time to warm up, N
# the number of lines.
from sampling import script_thread
import subprocess,sys,re,time,bisect,os,tempfile,collections
b=sys.argv.pop(1)
LOG=os.path.join(tempfile.mkdtemp(),'log')
p=subprocess.Popen([b,sys.argv[1]],stderr=open(LOG,'w'),stdout=subprocess.DEVNULL,env=dict(os.environ,GOCJS_PERFMAP='1'))
time.sleep(float(os.environ.get('W','0.3')))
o=script_thread(subprocess.run(['sample',str(p.pid),sys.argv[2] if len(sys.argv)>2 else '2','1','-mayDie'],capture_output=True,text=True).stdout)
p.kill();p.wait()
M=[]
for l in open(LOG,errors='replace'):
    f=l.rstrip('\n').split(' ',4)
    if f[0]=='code': M.append((int(f[2]),int(f[3]),f[1]+':'+(f[4] if len(f)>4 else '')))
M.sort();S=[m[0] for m in M]
def name(a):
    i=bisect.bisect(S,a)-1
    if i>=0 and a<M[i][0]+M[i][1]: return M[i][2]+'@%x'%(M[i][0]&0xfffff)
    return 'jit?%x'%(a>>8)
# self = count - sum(children) from the call graph
g=o
st=[];self_=collections.Counter()
for l in g.split('\n'):
    m=re.match(r'^([ +!:|]*)(\d+) (.*)$',l)
    if not m: continue
    d=len(m[1]);n=int(m[2]);t=m[3]
    if t.startswith('???'):
        a=re.search(r'\[(0x[0-9a-f]+)',t);t=name(int(a[1],16)) if a else t
    else: t=re.sub(r'\s+\(in .*','',t).replace('github.com/qizhanchan/goc-jsvm/','')
    while st and st[-1][0]>=d: st.pop()
    if st: self_[st[-1][1]]-=n
    self_[t]+=n; st.append((d,t))
tot=sum(v for v in self_.values() if v>0)
for k,v in self_.most_common(int(os.environ.get("N","22"))): print('%5.1f%% %s'%(100*v/tot,k[:90]))
