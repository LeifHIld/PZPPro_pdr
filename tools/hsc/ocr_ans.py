import sys, json, pymupdf
from rapidocr_onnxruntime import RapidOCR
S=sys.argv[1]; d=pymupdf.open(f'{S}/src/answers.pdf'); ocr=RapidOCR()
out=[]
for p in range(d.page_count):
    z=3; d[p].get_pixmap(matrix=pymupdf.Matrix(z,z)).save(f'{S}/out/ansfull_{p}.png')
    res,_=ocr(f'{S}/out/ansfull_{p}.png')
    for box,txt,conf in res or []:
        xs=[b[0] for b in box]; ys=[b[1] for b in box]
        out.append([p,min(xs)/z,max(xs)/z,min(ys)/z,max(ys)/z,txt,round(conf,3)])
    print('page',p,len(res or []),flush=True)
json.dump(out,open(f'{S}/out/ans_ocr.json','w',encoding='utf-8'),ensure_ascii=False)
