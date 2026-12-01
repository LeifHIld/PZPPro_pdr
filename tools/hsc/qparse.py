import sys, json, re
S=sys.argv[1]; I=json.load(open(f'{S}/out/items.json',encoding='utf-8'))
H=re.compile(r'^(\d{1,2}(?:\.\d)?)\.\s*([А-ЯІЇЄҐ][А-ЯІЇЄҐ\'’ ,].*)$')
for i in range(1,len(I)):
    a,b=I[i-1],I[i]
    if b[0]=='t' and a[0]=='t' and a[1]==b[1] and re.fullmatch(r'\d{1,3}[.)]',b[3]) and a[5][0]>=105 and b[5][0]<a[5][0] and abs(a[2]-b[2])<5:
        I[i-1],I[i]=b,a
optstart=set()
for i,a in enumerate(I):
    if a[0]=='i' and a[5][2]-a[5][0]<25 and a[5][3]-a[5][1]<18:
        for j in range(max(0,i-4),min(len(I),i+5)):
            b=I[j]
            if b[0]=='t' and b[1]==a[1] and abs(b[5][1]-a[5][1])<6 and b[5][0]>a[5][0]-3 and not re.match(r'^\d+\.',b[3]): optstart.add(j); break
secs=[];sec=None;q=None;mode=None;iss=[];pend=False
def norm(s): return re.sub(r'\s+',' ',s).strip()
for idx,(kind,pn,y,t,bold,bb) in enumerate(I):
    if kind=='i':
        w,h=bb[2]-bb[0],bb[3]-bb[1]
        if w<25 and h<18: continue
        if q is not None: q['img'].append([pn]+list(bb))
        else: iss.append(('img-no-q',pn,y))
        continue
    if y<55 and re.fullmatch(r'\d{1,3}',t): continue   # page number
    m=H.match(t)
    if bold and m and t[:10].upper()==t[:10] and (sec is None or m.group(1)!=sec['id']):
        sec=dict(id=m.group(1),title=norm(m.group(2)),qs=[]);secs.append(sec);q=None;mode='head';continue
    if mode=='head' and bold and not re.match(r'^\d+\.',t):
        sec['title']+=' '+t; continue
    m=re.match(r'^(\d{1,3})\.\s*(.*)$',t)
    exp=len(sec['qs'])+1 if sec else 1
    if m and int(m.group(1))==exp and (q is None or len(q['opts'])>=2):
        q=dict(n=exp,text=m.group(2),opts=[],img=[],page=pn);sec['qs'].append(q);mode='q';continue
    if q and idx in optstart and not re.match(r'^\d+\.',t):
        q['opts'].append(t); mode='o'; q['marker']=1; continue
    pend=False
    m=re.match(r'^([1-9])\)\s*(.*)$',t)
    if q and m and int(m.group(1))==len(q['opts'])+1:
        q['opts'].append(m.group(2));mode='o';continue
    if q is None: iss.append(('orphan',pn,t[:60]));continue
    if mode=='q': q['text']+=' '+t
    elif mode=='o': q['opts'][-1]+=' '+t
for s in secs:
    s['title']=norm(s['title'])
    for q in s['qs']:
        q['text']=norm(q['text']); q['opts']=[norm(o) for o in q['opts']]
        if len(q['opts'])<2: iss.append(('fewopts',s['id'],q['n'],q['text'][:60]))
json.dump(secs,open(f'{S}/out/qs.json','w',encoding='utf-8'),ensure_ascii=False,indent=0)
for s in secs: print(s['id'],len(s['qs']),s['title'][:70])
print('total',sum(len(s['qs']) for s in secs), 'with images',sum(1 for s in secs for q in s['qs'] if q['img']))
for x in iss[:40]: print(x)
print(len(iss),'issues')
