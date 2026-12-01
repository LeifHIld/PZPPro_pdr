import sys, json, re
S=sys.argv[1]; R=json.load(open(f'{S}/out/bands.json',encoding='utf-8'))
Q=json.load(open(f'{S}/out/qs.json',encoding='utf-8'))
def kind(l):
    if l.startswith('BHH') or (re.search(r'HH|AHH|TaH|HTA|THT|TAH',l) and not l.startswith('B')): return 'Q'
    if l[:1] in 'BВ8вb': return 'A'
    return '?'
R=[r for r in R if any(c['t'] for c in r['cells']) or r['label']]
for r in R: r['k']=kind(r['label'])
for i,r in enumerate(R):
    nums=[c['t'] for c in r['cells'] if c['t'] and c['c']>0.9 and re.fullmatch(r'\d{2,3}',c['t'])]
    if len(nums)>=3: r['k']='Q'
for i,r in enumerate(R):
    if r['k']=='?': r['k']='A' if i>0 and R[i-1]['k']=='Q' else 'Q'
for i in range(len(R)-1):
    if R[i]['k']=='A' and R[i+1]['k']=='A' and (i==0 or R[i-1]['k']=='A'): R[i]['k']='Q'
pairs=[];i=0
while i<len(R):
    if R[i]['k']=='Q' and i+1<len(R) and R[i+1]['k']=='A': pairs.append((R[i],R[i+1])); i+=2
    else: print('drop',R[i]['p'],R[i]['a'],R[i]['k'],R[i]['label'],[c['t'] for c in R[i]['cells']]); i+=1
print('pairs',len(pairs))
def kn(c):
    t=c['t'] or ''
    return int(t) if re.fullmatch(r'\d{1,3}',t) and c['c']>0.85 else None
out={};flags=[];ri=0
for sec in Q:
    N=len(sec['qs']); e=1
    while e<=N and ri<len(pairs):
        r,a=pairs[ri]; ri+=1
        known=[kn(c) for c in r['cells']]
        # sanity: row should contain expected numbers
        good=sum(1 for k,n in enumerate(known) if n is not None and e<=n<e+8)
        bad=[(k,n) for k,n in enumerate(known) if n is not None and not (e<=n<e+8)]
        if bad and good<len([n for n in known if n is not None])/2:
            flags.append(('ROWMISMATCH',sec['id'],e,r['p'],r['a'],known))
        for k in range(8):
            if e>N: break
            c=a['cells'][k]
            if known[k] is None:
                if e in known[k+1:]: continue
                if k>0 and not c['t'] and r['cells'][k]['ink']<40: continue
            elif known[k]<e and str(known[k])[-1] not in '69': flags.append(('lower',sec['id'],e,known[k],r['p'],r['a'],k)); continue
            if known[k] is not None and known[k]!=e and not (str(known[k])[-1] in '69'): flags.append(('num',sec['id'],e,known[k],r['p'],r['a'],k))
            out[f"{sec['id']}-{e}"]=dict(a=c['t'],ac=c['c'],ink=c['ink'],p=a['p'],y=a['a'],b=a['b'],x=c['x'],col=k)
            e+=1
    if e<=N: flags.append(('short',sec['id'],e,N))
for f in flags[:50]: print(f)
print('flags',len(flags),'mapped',len(out),'rows used',ri,'of',len(pairs))
json.dump(out,open(f'{S}/out/ansmap.json','w',encoding='utf-8'),ensure_ascii=False)
