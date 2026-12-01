import sys, json, re
S=sys.argv[1]
A=json.load(open(f'{S}/out/ansmap.json',encoding='utf-8')); Q=json.load(open(f'{S}/out/qs.json',encoding='utf-8'))
sh=json.load(open(f'{S}/out/sheets.json'))
other="1 2 5 5 5 5 2 4 5 4 1 3 5 2 3 3 5 5 2 5 5 5 5 1 1 5 2 3 1 5 5 1 5 2 4 1 2 1 2 2 2 3 2 3 2 2 2 5 2 2 3 3 3 2 3 5 1 3 3 - - - - - - - - 2 3 5 2 1 3 5 5 1 5 1 1 3 5 2 3 2 2 3 3 5 2 1 5 1 5 5 2 3 3 3 2 3 1 2 3 3 2 2 3 2 4 3 2 2 3 2 5 2 2 3 2 1 2 3 3 2 3 2 1 1 1 2 1 3 1 3 4 2 3 5 1 3 5 3 5 4".split()
assert len(other)==144,len(other)
ones_exc={23:'3',59:'3',119:'5',166:'4',174:'4',202:'3',240:'3',246:'2',260:'3',283:'3',288:'3',301:'4'}
fix={}
for i,k in enumerate(sh['other']):
    if other[i]!='-': fix[k]=other[i]
for i,k in enumerate(sh['ones']): fix[k]=ones_exc.get(i,'1')
for n,v in enumerate("4 2 3 3 5 3 1 3".split(),1): fix[f'25-{n}']=v
B=[str(i) for i in range(1,40)]+['8.1','8.2','16.1','16.2','44','45','46','47']
ans={};bad=[]
for s in Q:
    if s['id'] not in B: continue
    for q in s['qs']:
        k=f"{s['id']}-{q['n']}"
        v=fix.get(k) or (A[k]['a'] if k in A else None)
        if v=='一': v='1'
        if not v or not re.fullmatch(r'[1-9]',v): bad.append((k,v)); continue
        nopt=len(q['opts']) or 2
        if int(v)>nopt: bad.append((k,v,'opts',nopt))
        ans[k]=int(v)
print('answers',len(ans),'bad',bad)
json.dump(ans,open(f'{S}/out/answers_final.json','w'))
