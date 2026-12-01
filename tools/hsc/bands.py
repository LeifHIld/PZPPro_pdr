import sys, json, re, numpy as np, cv2
S=sys.argv[1]; z=3
O=json.load(open(f'{S}/out/ans_ocr.json',encoding='utf-8'))
allrows=[]
for p in range(10):
    img=cv2.imread(f'{S}/out/ansfull_{p}.png',0)
    mask=(img<170).astype(np.uint8)*255
    k=cv2.getStructuringElement(cv2.MORPH_RECT,(150,1))
    m=cv2.morphologyEx(mask,cv2.MORPH_OPEN,k)
    prof=(m>0).sum(1)
    pos=np.nonzero(prof>300)[0]
    H=[]
    for v in pos:
        if H and v-H[-1][-1]<=4: H[-1].append(v)
        else: H.append([v])
    H=[np.mean(h)/z for h in H]
    po=[o for o in O if o[0]==p]
    xr=sorted(o[2] for o in po if o[1]>130 and re.fullmatch(r'\d{1,3}',o[5]))
    cols=[]
    for x in xr:
        if cols and x-np.mean(cols[-1])<9: cols[-1].append(x)
        else: cols.append([x])
    cols=[float(np.median(c)) for c in cols if len(c)>=4]
    hs=[b-a for a,b in zip(H,H[1:]) if 7<b-a<25]; med=float(np.median(hs))
    B=[]
    for a,b in zip(H,H[1:]):
        if b-a<7: continue
        labs=[o for o in po if o[1]<100 and o[2]<135 and len(o[5])>=4 and a<(o[3]+o[4])/2<b]
        n=max(1,len(labs)) if (b-a)>1.5*med else 1
        if b-a>4*med: continue
        B+= [(a+(b-a)*i/n, a+(b-a)*(i+1)/n) for i in range(n)]
    for a,b in B:
        inb=[o for o in po if a<(o[3]+o[4])/2<b]
        lab=[o[5] for o in inb if o[1]<100 and o[2]<135]
        cells=[]
        for c in cols:
            mm=[o for o in inb if abs(o[2]-c)<7 and o[1]>130]
            cell=img[int((a+1.2)*z):int((b-1.2)*z), int((c-14)*z):int((c+1.5)*z)].copy()
            bb=(cell<140).astype(np.uint8); bb[bb.mean(1)>0.6,:]=0; bb[:,bb.mean(0)>0.9]=0
            ink=int(bb.sum())
            cells.append(dict(t=mm[0][5] if mm else None, c=round(mm[0][6],3) if mm else 0, ink=ink, x=c))
        allrows.append(dict(p=p,a=round(a,1),b=round(b,1),label=lab[0] if lab else '',cells=cells))
    print(p,'H',len(H),'rows',sum(1 for r in allrows if r['p']==p),'cols',len(cols),flush=True)
json.dump(allrows,open(f'{S}/out/bands.json','w',encoding='utf-8'),ensure_ascii=False)
