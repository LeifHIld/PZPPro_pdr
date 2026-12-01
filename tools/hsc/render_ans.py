import sys, pymupdf
S=sys.argv[1]; d=pymupdf.open(f'{S}/src/answers.pdf')
for p in range(d.page_count):
    r=d[p].rect
    for h,(a,b) in enumerate([(0,0.52),(0.48,1)]):
        clip=pymupdf.Rect(r.x0+50,r.y0+r.height*a,r.x1-30,r.y0+r.height*b)
        d[p].get_pixmap(matrix=pymupdf.Matrix(2.2,2.2),clip=clip).save(f'{S}/out/ans_{p}_{h}.png')
