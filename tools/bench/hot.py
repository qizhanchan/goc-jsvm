# hot.py bin script fn [secs]: the hottest stretch of machine code of fn, in order
from sampling import script_thread
import subprocess,sys,re,time,os,collections
b,sc,fn=sys.argv[1:4]
p=subprocess.Popen([b,sc],stderr=open('jp3.txt','w'),stdout=subprocess.DEVNULL,env=dict(os.environ,GOCJS_PERFMAP='2')); time.sleep(float(os.environ.get("W","1.2")))
o=script_thread(subprocess.run(['sample',str(p.pid),sys.argv[4] if len(sys.argv)>4 else '4','1','-mayDie'],capture_output=True,text=True).stdout); p.kill()
c=collections.Counter();st=[]
for l in o.split('\n'):
    m=re.match(r'^([ +!:|]*)(\d+) (.*)$',l)
    if not m: continue
    d=len(m[1]);n=int(m[2]);x=re.search(r'\?\?\?.*\[(0x[0-9a-f]+)',m[3]);k=int(x[1],16) if x else 0
    while st and st[-1][0]>=d: st.pop()
    if st: c[st[-1][1]]-=n
    c[k]+=n;st.append((d,k))
buf=[];best=(0,[])
for l in open('jp3.txt',errors='replace'):
    if l.startswith(('asm ','node')): buf.append(l.rstrip())
    elif l.startswith('code opt '):
        f=l.rstrip('\n').split(' ',4)
        if (f[4] if len(f)>4 else '')==fn:
            s=sum(max(0,c[int(x.split(' ',2)[1])]) for x in buf if x.startswith('asm '))
            if s>best[0]: best=(s,buf)
        buf=[]
    else: buf=[]
s,buf=best; w=[max(0,c[int(x.split(' ',2)[1])]) if x.startswith('asm ') else 0 for x in buf]
nodes=[];cur=None
for x,v in zip(buf,w):
    if x.startswith('node'): cur=[x,0,0]; nodes.append(cur)
    elif cur: cur[1]+=v; cur[2]+=1
print('samples',s,'nodes',len(nodes))
# print nodes in stretches where the running density is high
K=6;hot=[any(nodes[j][1] for j in range(max(0,i-K),min(len(nodes),i+K+1))) and sum(nodes[j][1] for j in range(max(0,i-K),min(len(nodes),i+K+1)))>=s*0.02 for i in range(len(nodes))]
last=-1
for i,h in enumerate(hot):
    if h:
        if last!=i-1: print('...')
        last=i; n=nodes[i]; f=n[0].split(); print('%4d %3di %s'%(n[1],n[2],' '.join(f[1:7])+' x '+f[8 if f[7]=='x' else 7]))
