import re,sys
TOK=re.compile(r'\s+|//[^\n]*|/\*.*?\*/|"((?:[^"\\]|\\.)*)"|([{},:])|([^\s{},:"]+)',re.S)
def unesc(s):
    if '\\' not in s: return s
    def f(m):
        c=m.group(0)
        if c[1]=='u': return chr(int(c[2:6],16))
        if c[1]=='U': return chr(int(c[2:10],16))
        if c[1]=='x': return chr(int(c[2:],16))
        return {'n':'\n','t':'\t','r':'\r'}.get(c[1],c[1])
    s=re.sub(r'\\u[0-9a-fA-F]{4}|\\U[0-9a-fA-F]{8}|\\x[0-9a-fA-F]{1,2}|\\.',f,s,flags=re.S)
    return s.encode('utf-16','surrogatepass').decode('utf-16','surrogatepass') if re.search('[\ud800-\udfff]',s) else s
class Alias(str): pass
def parse(path):
    text=open(path,encoding='utf-8-sig').read()
    toks=[]
    pos=0
    for m in TOK.finditer(text):
        assert m.start()==pos,(path,pos,text[pos:pos+40]); pos=m.end()
        if m.group(1) is not None: toks.append(('s',unesc(m.group(1))))
        elif m.group(2): toks.append((m.group(2),None))
        elif m.group(3): toks.append(('w',m.group(3)))
    assert pos==len(text),(path,text[pos:pos+50])
    i=0
    def res(i,typ):
        # toks[i-1] was '{' ; returns value,i after '}'
        if typ in('bin','int','intvector','alias','string','import','include'):
            parts=[]
            while toks[i][0]!='}':
                if toks[i][0] in 'sw': parts.append(toks[i][1])
                i+=1
            i+=1
            if typ=='bin': return bytes.fromhex(''.join(parts)),i
            if typ=='int': return int(parts[0]),i
            if typ=='intvector': return [int(x) for x in parts],i
            if typ=='alias': return Alias(''.join(parts)),i
            return ''.join(parts),i
        if toks[i][0]=='}':
            return ({} if typ=='table' else []),i+1
        # string: s+ }
        items=[]; d={}; isarr=False; istab=False
        while toks[i][0]!='}':
            t,v=toks[i]
            if t==',': i+=1; continue
            if t=='{': # anonymous
                x,i=res(i+1,None); items.append(x); isarr=True; continue
            if t==':': # anonymous typed
                ty=toks[i+1][1]; assert toks[i+2][0]=='{'; x,i=res(i+3,ty); items.append(x); isarr=True; continue
            # s or w : key?
            if toks[i+1][0]=='{':
                x,i=res(i+2,None); d[v]=x; istab=True; continue
            if toks[i+1][0]==':':
                ty=toks[i+2][1]; j=i+3
                if toks[j][0]=='w' and toks[j][1].startswith('('): j+=1
                assert toks[j][0]=='{',(path,toks[i:i+6]); x,i=res(j+1,ty); d[v]=x; istab=True; continue
            # string, with adjacents
            s=v; i+=1
            while toks[i][0] in 'sw' and toks[i+1][0] not in '{:': s+=toks[i][1]; i+=1
            items.append(s)
            if toks[i][0]==',': isarr=True
        i+=1
        if istab: return d,i
        if len(items)==1 and not isarr and typ!='array': return items[0],i
        return items,i
    # name {   or name:type{
    j=0
    name=toks[0][1]
    while toks[j][0]!='{': j+=1
    ty=None
    for k in range(j):
        if toks[k][0]==':': ty=toks[k+1][1]
    if ty and ty.startswith('table'): ty='table'
    v,_=res(j+1,ty)
    return v
