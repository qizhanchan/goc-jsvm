# score.py [-n rounds] [-j jobs] bin...: JetStream 3 scores of builds of ./cmd/gocd8 ("v8" is d8 from the PATH) as
# geometric means relative to the first, more is better. JETSTREAM is the suite's directory, T a list of tests, ALL=1
# prints every test. Runs side by side disturb each other: compare builds within one call, with -j 2 at most for numbers
# that are to be quoted. With V8BEST=file, v8 is not run: its times are the best ones kept in that file; V8UPDATE=1 runs
# it and keeps the smaller of each time there.
# BEST=1 takes the best of the rounds of every build instead of the median.
import sys,re,os,tempfile,subprocess,math,statistics as st,concurrent.futures as cf
H=os.path.dirname(os.path.abspath(__file__)); D=H+'/../../shell/testdata/d8.js'; J=os.path.abspath(os.environ.get('JETSTREAM',H+'/../../3rd_party/JetStream')); W=tempfile.mkdtemp()
a=sys.argv[1:]; n=1; j=3
while a[0][0]=='-':
    if a[0]=='-n': n=int(a[1])
    if a[0]=='-j': j=int(a[1])
    a=a[2:]
T=os.environ.get('T','').split() or open(H+'/tests.txt').read().split()
def run(e,t):
    p=f'{W}/{"v8" if e=="v8" else "goc"}-{t}.js'
    if e=='v8':
        open(p,'w').write(f"globalThis.JetStreamParamsSource=new Map([['test','{t}'],['dumpJSONResults','true']]);load('./cli.js');")
        c=['d8',p]
    else:
        open(p,'w').write(open(H+'/host.js').read().replace('JSTEST',f"'{t}'"))
        c=[os.path.abspath(e),D,p]
    try: o=subprocess.run(c,cwd=J,capture_output=True,text=True,timeout=90,errors='replace').stdout
    except subprocess.TimeoutExpired: return None
    r={}
    for k in('Score','First','Worst','Average'):
        m=re.findall(r'"%s":\{"metrics":\{"[A-Za-z]*":\{"current":\[([^\]]*)\]'%k,o)
        if m:
            v=[float(x) for x in m[-1].split(',') if x]
            if v: r[k]=st.mean(v)
    return r or None
import json
R={}; BF=os.environ.get('V8BEST'); UP=os.environ.get('V8UPDATE'); B=json.load(open(BF)) if BF and os.path.exists(BF) else {}
if BF and not UP:
    for t in T:
        if t in B: R[('v8',t)]=[B[t]]
with cf.ThreadPoolExecutor(j) as ex:
    F={(e,t,i):ex.submit(run,e,t) for i in range(n) for t in T for e in a if not (e=='v8' and BF and not UP)}
    for k,f in F.items():
        r=f.result()
        if r: R.setdefault(k[:2],[]).append(r)
if BF and UP:
    for t in T:
        for r in R.get(('v8',t),[]):
            for k,v in r.items():
                if k!='Score': d=B.setdefault(t,{}); d[k]=min(v,d.get(k,v))
    json.dump(B,open(BF,'w'),indent=0,sort_keys=True)
    for t in T:
        if t in B: R[('v8',t)]=[B[t]]
def med(e,t,k):
    if k=='Score':
        v=[med(e,t,q) for q in('First','Worst','Average')]; v=[x for x in v if x]
        return math.exp(-sum(math.log(x) for x in v)/len(v)) if v else None
    v=[r[k] for r in R.get((e,t),[]) if k in r]; return (min(v) if os.environ.get('BEST') else st.median(v)) if v else None
for e in a[1:]:
    for k in('Score','First','Worst','Average'):
        l=[]
        for t in T:
            x,y=med(a[0],t,k),med(e,t,k)
            if x and y: l.append((y/x if k=='Score' else x/y,t))
        if l:
            g=math.exp(sum(math.log(v) for v,_ in l)/len(l)); l.sort()
            print(f'{e} {k:8} {g:.4f} n={len(l)}  low '+' '.join(f'{t}:{v:.2f}' for v,t in l[:9])+(('\n    ALL '+' '.join(f'{t}:{v:.2f}' for v,t in l)) if os.environ.get('ALL') and k=='Score' else '')+'  high '+' '.join(f'{t}:{v:.2f}' for v,t in l[-6:]))
