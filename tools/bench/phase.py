# phase.py bin test…: where the time of tests of JetStream goes, by phase
from sampling import script_thread
import subprocess,sys,re,collections
import os,tempfile;H=os.path.dirname(os.path.abspath(__file__));WD=tempfile.mkdtemp();J=os.path.abspath(os.environ.get('JETSTREAM',H+'/../../3rd_party/JetStream'));D=H+'/../../shell/testdata/d8.js'
for t in sys.argv[2:]:
    open(WD+'/%s.js'%t,'w').write(open(H+'/host.js').read().replace('JSTEST',"'%s'"%t)); p=subprocess.Popen([os.path.abspath(sys.argv[1]),D,WD+'/%s.js'%t],cwd=J,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    o=script_thread(subprocess.run(['sample',str(p.pid),'8','1','-mayDie'],capture_output=True,text=True).stdout); p.kill()
    C=collections.Counter();T=0;st=[]
    for l in o.split('\n'):
        m=re.match(r'^([ +!:|]*)(\d+) (.*)$',l)
        if not m: continue
        d=len(m[1]);x=re.sub(r'\s+\(in .*','',m[3]).split('goc_jsvm_')[-1]
        while st and st[-1][0]>=d: st.pop()
        if st and 'optCompileWith' in st[-1][1]: C[x]+=int(m[2])
        if 'optCompileWith' in x: T+=int(m[2])
        st.append((d,x))
    print('==',t,T,'  '.join('%s %.0f%%'%(k,100*v/T) for k,v in C.most_common(16)))
