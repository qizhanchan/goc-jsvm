# counters.py bin script [mode…]: what holds the script's thread up, from the CPU's counters (macOS, Xcode 27: xctrace; no root).
# Modes: bottlenecks processing delivery l1d_miss_sampling discarded_sampling … ("bottleneck" in Xcode's RecountDT.framework).
# bin is a build of ./cmd/gocd8, or d8 for V8. SECS is how long; the script must go on for longer.
import subprocess,sys,collections,json,tempfile,os,shutil
import xml.etree.ElementTree as E
H=os.path.dirname(os.path.abspath(__file__));D=H+'/../../shell/testdata/d8.js'
A='/Applications/Xcode.app/Contents/SharedFrameworks/RecountDT.framework/Versions/A/Resources/Analysis/'
b,s=sys.argv[1:3];W=tempfile.mkdtemp()
for mode in sys.argv[3:] or ['bottlenecks','processing','l1d_miss_sampling']:
    o={"CPU Counters":{"allEventsAndFormulas":[],"configurationType":{"guided":{}},"countingLevel":"EL0","pmiEventAliasOrMnemonic":"","pmiThreshold":1000000,"processBucketSize":10,"sampleByTime":True,"selectedCountingMode":{"analysisMode":"bottleneck","countingMode":mode},"selectedCountingModeDisplayName":"","useDebuggingInformation":False,"useHighFrequencyForGuidedMode":False,"useHighFrequencyForManualMode":False}}
    d=json.load(open(A+'bottleneck.json'));m=[x for x in d['modes'] if x['name']==mode][0]
    o["CPU Counters"]["selectedCountingModeDisplayName"]=m['display_name']
    json.dump(o,open(W+'/o.json','w'));t=W+'/t.trace';shutil.rmtree(t,ignore_errors=True)
    c=[shutil.which('d8'),s] if b=='d8' else [os.path.abspath(b),D,s]
    r=subprocess.run(['xcrun','xctrace','record','--template','CPU Counters','--recording-options',W+'/o.json','--time-limit',os.environ.get('SECS','2')+'s','--output',t,'--launch','--']+c,capture_output=True,text=True)
    x=subprocess.run(['xcrun','xctrace','export','--input',t,'--xpath','/trace-toc/run[@number="1"]/data/table[@schema="CounterMetricByThread"]'],capture_output=True,text=True).stdout
    try: q=E.fromstring(x)
    except Exception: print(mode,'no data',r.stderr[-300:],r.stdout[-300:]);continue
    ids={e.attrib['id']:e for e in q.iter() if 'id' in e.attrib};g=lambda e: ids[e.attrib['ref']] if 'ref' in e.attrib else e
    a=[];tt=0;t0=None
    if os.environ.get('RAW'): print(x[:1500])
    for row in q.iter('row'):
        v=[g(z) for z in row]
        if 'Main Thread' not in v[3].attrib['fmt']: continue
        t0=t0 or int(v[0].text)
        if int(v[0].text)<t0+5e8: continue
        if not v[5].text: continue
        k=int(v[1].text);n=[int(z) for z in (v[5].text or v[5].attrib.get('fmt','')).split()];tt+=k;a=[p+z*k for p,z in zip(a or [0]*len(n),n)]
    names=[z['metric'] for y in m['displays'] for z in y.get('elements',[y])if 'metric' in z]
    print(f'{os.path.basename(b)} {mode}: {tt/1e6:.0f} ms;',' '.join(f'{n} {z/tt/100:.2f}%' for n,z in zip(names+["?"]*9,a)),flush=True)
shutil.rmtree(W)
