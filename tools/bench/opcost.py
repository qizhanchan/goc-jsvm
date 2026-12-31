# opcost.py bin,bin file: instructions and cycles of one turn of small loops for builds of ./cmd/gocd8 and for d8, by the
# difference of two lengths. A line of the file is "name: body of an async function f(n)", or # and code for before them.
import subprocess,sys,re,os,tempfile,concurrent.futures as cf
S=tempfile.mkdtemp()+'/';D=os.path.dirname(os.path.abspath(__file__))+'/../../shell/testdata/d8.js'
bs=sys.argv[1].split(',');cs=[l.rstrip('\n').split(': ',1) for l in open(sys.argv[2]) if ': ' in l and l[0]!='#'];pre=''.join(l[1:] for l in open(sys.argv[2]) if l[0]=='#')
def run(a):
    (n,c),b=a;v=[]
    for k in(400000,1200000):
        p=S+f'mi-{n}-{os.path.basename(b)}-{k}.js';open(p,'w').write(pre+'\nasync function f(n){'+c+'}\nf('+str(k)+').then(()=>print("ok"),e=>print("ERR",e));\n')
        e=subprocess.run(['/usr/bin/time','-l']+(['d8'] if b=='d8' else [os.path.abspath(b),D])+[p],capture_output=True,text=True);os.unlink(p)
        if 'ok' not in e.stdout: return a,(0,0,e.stdout[:80]+e.stderr[:80])
        v.append([int(re.search(r'(\d+)\s+'+q,e.stderr)[1]) for q in('instructions r','cycles e')])
    return a,[(y-x)/800000 for x,y in zip(*v)]
r={}
with cf.ThreadPoolExecutor(2) as ex:
    for (c,b),v in ex.map(run,[(c,b) for c in cs for b in bs+['d8']]): r[c[0],b]=v
for c in cs: print(f'{c[0]:14}',' | '.join(f'{os.path.basename(b)} {r[c[0],b][0]:.0f} ins {r[c[0],b][1]:.0f} cyc' if len(r[c[0],b])==2 else str(r[c[0],b]) for b in bs+['d8']))
