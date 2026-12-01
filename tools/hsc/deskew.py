import sys, json, numpy as np, cv2
from rapidocr_onnxruntime import RapidOCR
S=sys.argv[1]; z=3; ocr=RapidOCR(); out=[]
for p in range(10):
    img=cv2.imread(f'{S}/out/ansfull_{p}.png',0)
    mask=(img<170).astype(np.uint8)
    best=None
    for ang in np.arange(-1.5,1.51,0.1):
        M=cv2.getRotationMatrix2D((img.shape[1]/2,img.shape[0]/2),ang,1)
        r=cv2.warpAffine(mask,M,(img.shape[1],img.shape[0]))
        sc=float(np.var(r.sum(1)))
        if best is None or sc>best[0]: best=(sc,ang)
    M=cv2.getRotationMatrix2D((img.shape[1]/2,img.shape[0]/2),best[1],1)
    im2=cv2.warpAffine(img,M,(img.shape[1],img.shape[0]),borderValue=255)
    cv2.imwrite(f'{S}/out/ansfull_{p}.png',im2)
    res,_=ocr(im2)
    for box,txt,conf in res or []:
        xs=[b[0] for b in box]; ys=[b[1] for b in box]
        out.append([p,min(xs)/z,max(xs)/z,min(ys)/z,max(ys)/z,txt,round(conf,3)])
    print(p,'angle',round(best[1],2),len(res or []),flush=True)
json.dump(out,open(f'{S}/out/ans_ocr.json','w',encoding='utf-8'),ensure_ascii=False)
