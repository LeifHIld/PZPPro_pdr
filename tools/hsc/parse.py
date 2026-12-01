import sys, re, json, pymupdf
S=sys.argv[1]; d=pymupdf.open(f'{S}/src/nakaz.pdf')
items=[]
for pn,page in enumerate(d):
    for b in page.get_text('dict')['blocks']:
        if b['type']!=0: continue
        for l in b['lines']:
            t=''.join(s['text'] for s in l['spans']).strip()
            bold=any('Bold' in s['font'] or (s['flags']&16) for s in l['spans'] if s['text'].strip())
            if t: items.append(('t',pn,l['bbox'][1],t,bold,l['bbox']))
    for i in page.get_image_info():
        r=pymupdf.Rect(i['bbox'])
        if r.width<5 or r.height<5: continue
        items.append(('i',pn,r.y0,None,False,tuple(r)))
items.sort(key=lambda x:(x[1],x[2]))
json.dump(items,open(f'{S}/out/items.json','w',encoding='utf-8'),ensure_ascii=False)
# print headings candidates: uppercase lines
for it in items:
    if it[0]=='t' and re.match(r'^\d+(\.\d+)?\.?\s+[А-ЯІЇЄҐ’\'\- ,()]{6,}$',it[3]): print(it[1],it[3])
