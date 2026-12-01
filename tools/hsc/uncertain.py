import sys, json, re
S=sys.argv[1]; A=json.load(open(f'{S}/out/ansmap.json',encoding='utf-8')); Q=json.load(open(f'{S}/out/qs.json',encoding='utf-8'))
B=[str(i) for i in range(1,40)]+['8.1','8.2','16.1','16.2','44','45','46','47']
unc=[]; tot=0
for s in Q:
    if s['id'] not in B: continue
    for q in s['qs']:
        tot+=1; k=f"{s['id']}-{q['n']}"; c=A.get(k)
        nopt=len(q['opts']) or 2
        if not c: unc.append((k,'missing')); continue
        t=c['a'] or ''
        if t=='一': t='1'
        ok=re.fullmatch(r'[1-9]',t) and c['ac']>=0.9 and int(t)<=nopt
        if not ok: unc.append((k,t,c['ac'],nopt))
print('B questions',tot,'uncertain',len(unc))
json.dump(unc,open(f'{S}/out/unc.json','w',encoding='utf-8'),ensure_ascii=False)
print(unc[:30])
