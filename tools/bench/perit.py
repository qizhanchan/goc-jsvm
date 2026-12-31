# perit.py bin,bin… test,test…: instructions and cycles (millions) of one iteration once everything is compiled, for each
# build of ./cmd/gocd8 and for d8, and how many times d8's that is. It takes the difference of a long and a short run of a
# script of mk.py, which has to be in the current directory (q-<test>.js): totals would count V8's compiler threads and
# the start as well, and make V8 look slower than it is.
import subprocess,sys,re,os,tempfile
H=os.path.dirname(os.path.abspath(__file__));D=H+'/../../shell/testdata/d8.js';W=tempfile.mkdtemp()
def run(b,t,n):
    s=open(f'q-{t}.js').read().replace('new Benchmark(60)',f'new Benchmark({n})').replace('i<60||0',f'i<{n}').replace('??3000','??1e9')
    p=f'{W}/{t}.js';open(p,'w').write(s)
    e=subprocess.run(['/usr/bin/time','-l']+(['d8'] if b=='d8' else [os.path.abspath(b),D])+[p],capture_output=True,text=True)
    if 'avg' not in e.stdout: raise SystemExit(f'{b} {t}: {e.stdout[-200:]}{e.stderr[:200]}')
    return [int(re.search(r'(\d+)\s+'+k,e.stderr)[1]) for k in('instructions retired','cycles elapsed')]
N={'delta-blue':(400,1400),'Box2D':(150,450),'ML':(40,80),'doxbee-async':(200,600),'doxbee-promise':(100,300)}
for t in sys.argv[2].split(','):
    a,z=N.get(t,(60,120));o=[]
    for b in sys.argv[1].split(',')+['d8']:
        x,y=run(b,t,a),run(b,t,z);o.append((os.path.basename(b),*[(q-p)/(z-a)/1e6 for p,q in zip(x,y)]))
    d=o[-1];print(f'{t:16}',' | '.join(f'{b} {i:.1f} ins {c:.1f} cyc ({i/d[1]:.2f}, {c/d[2]:.2f})' for b,i,c in o),flush=True)
