# opmix.py bin script [secs]: samples in optimized code by node kind and by function
from sampling import script_thread
import subprocess,sys,re,time,os,collections
b,sc=sys.argv[1:3]
p=subprocess.Popen([b,sc],stderr=open('jp2.txt','w'),stdout=subprocess.DEVNULL,env=dict(os.environ,GOCJS_PERFMAP='2'))
time.sleep(float(os.environ.get("W","1.2")))
o=script_thread(subprocess.run(['sample',str(p.pid),sys.argv[3] if len(sys.argv)>3 else '3','1','-mayDie'],capture_output=True,text=True).stdout)
p.kill()
c=collections.Counter();st=[];T=0
for l in o.split('\n'):
    m=re.match(r'^([ +!:|]*)(\d+) (.*)$',l)
    if not m: continue
    d=len(m[1]);n=int(m[2]);x=re.search(r'\?\?\?.*\[(0x[0-9a-f]+)',m[3]);k=int(x[1],16) if x else 0
    while st and st[-1][0]>=d: st.pop()
    if st: c[st[-1][1]]-=n
    c[k]+=n;st.append((d,k))
T=sum(v for v in c.values() if v>0)
op=collections.Counter();fn=collections.Counter();buf=[]
for l in open('jp2.txt',errors='replace'):
    if l.startswith(('asm ','node')): buf.append(l)
    elif l.startswith('code '):
        name=' '.join(l.split(' ')[1:2]+l.split(' ')[4:]).strip()
        cur='entry';s=0
        for x in buf:
            if x.startswith('node'):
                f=x.split(); cur=f[2] if f[1]!='slow' and f[1]!='exits' else f[1]
            else:
                a=int(x.split(' ',2)[1]); v=c.get(a,0)
                if v>0: s+=v; op[cur]+=v
        fn[name]+=s; buf=[]
    else: buf=[] if not l.startswith('node') else buf
print('total',T,'in opt %.0f%%'%(100*sum(op.values())/T))
print(' '.join('%s:%.1f%%'%(k,100*v/T) for k,v in op.most_common(28)))
print(' | '.join('%s:%.1f%%'%(k,100*v/T) for k,v in fn.most_common(14)))
