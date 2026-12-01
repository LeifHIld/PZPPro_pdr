import sys, json, numpy as np, cv2
S=sys.argv[1]; z=3
A=json.load(open(f'{S}/out/ansmap.json',encoding='utf-8')); U=json.load(open(f'{S}/out/unc.json',encoding='utf-8'))
imgs={}
def crop(c):
    p=c['p']
    if p not in imgs: imgs[p]=cv2.imread(f'{S}/out/ansfull_{p}.png',0)
    im=imgs[p]
    return im[int((c['y']+1)*z):int((c['b']-1)*z), int((c['x']-15)*z):int((c['x']+2)*z)].copy()
res={};tiles=[]
for u in U:
    k=u[0]; c=A.get(k)
    if not c: res[k]=None; continue
    cell=crop(c); b=(cell<150).astype(np.uint8)
    b[b.mean(1)>0.6,:]=0; b[:,b.mean(0)>0.85]=0
    n,lab,st,_=cv2.connectedComponentsWithStats(b)
    comps=[st[i] for i in range(1,n) if st[i,4]>=20 and st[i,3]>=8]
    if not comps: res[k]='empty'
    else:
        x0=min(s[0] for s in comps); x1=max(s[0]+s[2] for s in comps); y0=min(s[1] for s in comps); y1=max(s[1]+s[3] for s in comps)
        w,h=x1-x0,y1-y0
        res[k]='1' if w/h<0.6 else '?'
    tiles.append((k,res[k],cell))
json.dump(res,open(f'{S}/out/shape.json','w'),ensure_ascii=False)
from collections import Counter; print(Counter(res.values()))
# contact sheets
def sheet(items,name):
    W,H=70,62; cols=12
    for si in range(0,len(items),144):
        part=items[si:si+144]; rows=(len(part)+cols-1)//cols
        canvas=np.full((rows*H,cols*W),255,np.uint8)
        for i,(k,g,cell) in enumerate(part):
            r,cc=divmod(i,cols); t=cv2.resize(cell,(48,int(48*cell.shape[0]/max(1,cell.shape[1]))))[:44]
            canvas[r*H+16:r*H+16+t.shape[0], cc*W+10:cc*W+10+t.shape[1]]=t
            cv2.putText(canvas,f'{i+si}',(cc*W+2,r*H+12),cv2.FONT_HERSHEY_SIMPLEX,0.35,0,1)
            cv2.rectangle(canvas,(cc*W,r*H),(cc*W+W-1,r*H+H-1),180,1)
        cv2.imwrite(f'{S}/out/{name}_{si//144}.png',canvas)
ones=[t for t in tiles if t[1]=='1']; other=[t for t in tiles if t[1]!='1']
sheet(ones,'ones'); sheet(other,'other')
json.dump({'ones':[t[0] for t in ones],'other':[t[0] for t in other]},open(f'{S}/out/sheets.json','w'))
print(len(ones),len(other))
