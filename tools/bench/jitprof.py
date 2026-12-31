# jitprof.py bin script fn [secs]: where the time goes within the optimized function fn, by node of its graph (macOS).
# bin is a build of ./cmd/gocjs, the script must go on for W+secs seconds. FULL=file writes the listing with samples.
from sampling import script_thread
import subprocess,sys,re,time,os,tempfile,collections
b,sc,fn=sys.argv[1:4]
LOG=os.path.join(tempfile.mkdtemp(),'log')
p=subprocess.Popen([b,sc],stderr=open(LOG,'w'),stdout=subprocess.DEVNULL,env=dict(os.environ,GOCJS_PERFMAP='2'))
time.sleep(float(os.environ.get('W','1')))
o=script_thread(subprocess.run(['sample',str(p.pid),sys.argv[4] if len(sys.argv)>4 else '1','1','-mayDie'],capture_output=True,text=True).stdout)
p.kill()
c=collections.Counter();st=[]
for l in o.split('\n'):
    m=re.match(r'^([ +!:|]*)(\d+) (.*)$',l)
    if not m: continue
    d=len(m[1]);n=int(m[2]);x=re.search(r'\?\?\?.*\[(0x[0-9a-f]+)',m[3]);k=int(x[1],16) if x else 0
    while st and st[-1][0]>=d: st.pop()
    if st: c[st[-1][1]]-=n
    c[k]+=n;st.append((d,k))
buf=[];best=None
for l in open(LOG,errors='replace'):
    l=l.rstrip('\n')
    if l.startswith(('asm ','node')): buf.append(l)
    elif l.startswith('code opt '):
        f=l.split(' ',4)
        if (f[4] if len(f)>4 else '')==fn:
            s=sum(c[int(x.split(' ',2)[1])] for x in buf if x.startswith('asm '))
            if best is None or s>best[0]: best=(s,buf)
        buf=[]
    else: buf=[]
if not best: sys.exit('no optimized code of that name')
s,buf=best;print('samples',s)
# by node
cur='entry';by=collections.Counter()
for l in buf:
    if l.startswith('node'): cur=l
    else: by[cur]+=c[int(l.split(' ',2)[1])]
for k,v in by.most_common(int(os.environ.get('N','25'))):
    if v: print('%5.1f%% %s'%(100*v/s,k))
if os.environ.get('FULL'):
    with open(os.environ['FULL'],'w') as f:
        for l in buf:
            if l.startswith('node'): f.write(l+'\n')
            else:
                _,a,t=l.split(' ',2);n=c[int(a)];f.write('%6s  %s\n'%(n or '',t))
