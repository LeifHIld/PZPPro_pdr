import sys, json, re, os, numpy as np, cv2, pymupdf
S,P=sys.argv[1],sys.argv[2]
Q=json.load(open(f'{S}/out/qs.json',encoding='utf-8')); F=json.load(open(f'{S}/out/answers_final.json'))
d=pymupdf.open(f'{S}/src/nakaz.pdf')
B=[str(i) for i in range(1,40)]+['8.1','8.2','16.1','16.2','44','45','46','47']
order=lambda x: [float(t) for t in x.split('.')]
os.makedirs(f'{P}/app/data/img',exist_ok=True)
SMALL={'ПДР','ДТП','B1','B','C','D','A1','A','T'}
def title(t):
    t=t.strip().rstrip('.')
    s=t[0]+t[1:].lower()
    s=s.replace('в1, в','B1, B').replace('дтп','ДТП').replace('єпротокол','європротокол')
    return s
topics=[];questions=[];total=0
for s in sorted([x for x in Q if x['id'] in B], key=lambda x: order(x['id'])):
    topics.append(dict(id=s['id'],title=f"{s['id']}. {title(s['title'])}"))
    for q in s['qs']:
        k=f"{s['id']}-{q['n']}"
        text,opts=q['text'],q['opts']
        if k=='16.1-34': text='Чи дозволено водію чорного автомобіля повернути праворуч у даному випадку?'; opts=['Дозволено.','Заборонено.']
        item=dict(id=k,topic=s['id'],n=q['n'],text=text,options=opts,answer=F[k]-1)
        if q['img']:
            parts=[]
            for pn in sorted(set(i[0] for i in q['img'])):
                bb=[i[1:] for i in q['img'] if i[0]==pn]
                r=pymupdf.Rect(min(b[0] for b in bb),min(b[1] for b in bb),max(b[2] for b in bb),max(b[3] for b in bb))
                pix=d[pn].get_pixmap(matrix=pymupdf.Matrix(1.8,1.8),clip=r)
                a=np.frombuffer(pix.samples,np.uint8).reshape(pix.h,pix.w,pix.n)[:,:,:3][:,:,::-1]
                parts.append(a)
            w=max(p.shape[1] for p in parts)
            parts=[cv2.copyMakeBorder(p,0,6,0,w-p.shape[1],cv2.BORDER_CONSTANT,value=(255,255,255)) for p in parts]
            img=np.vstack(parts)
            ok,buf=cv2.imencode('.webp',img,[cv2.IMWRITE_WEBP_QUALITY,70])
            fn=f"img/{k}.webp"; open(f'{P}/app/data/{fn}','wb').write(buf.tobytes()); total+=len(buf)
            item['image']='data/'+fn
        questions.append(item)
out=dict(source='ГСЦ МВС, наказ від 29.10.2025 № 225 (категорія B: розділи 1–39, 44–47)',version='2025-10-29',topics=topics,questions=questions)
json.dump(out,open(f'{P}/app/data/questions.json','w',encoding='utf-8'),ensure_ascii=False,separators=(',',':'))
print(len(topics),'topics',len(questions),'questions',sum(1 for q in questions if 'image' in q),'images',round(total/1e6,1),'MB')
for t in topics: print(t['title'])
