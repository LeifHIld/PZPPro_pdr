import sys, json, random, numpy as np, cv2
S=sys.argv[1]; z=3
A=json.load(open(f'{S}/out/ansmap.json',encoding='utf-8')); F=json.load(open(f'{S}/out/answers_final.json'))
random.seed(7); keys=random.sample(sorted(F),30)
W,H=230,90; canvas=np.full((10*H,3*W),255,np.uint8)
for i,k in enumerate(keys):
    c=A[k]; im=cv2.imread(f'{S}/out/ansfull_{c["p"]}.png',0)
    h=c['b']-c['y']
    cell=im[int((c['y']-h-1)*z):int((c['b']+1)*z), int((c['x']-20)*z):int((c['x']+4)*z)]
    cell=cv2.resize(cell,(int(cell.shape[1]*55/cell.shape[0]),55))
    r,cc=divmod(i,3)
    canvas[r*H+30:r*H+30+55, cc*W+5:cc*W+5+cell.shape[1]]=cell
    cv2.putText(canvas,f'{i} {k} -> {F[k]}',(cc*W+5,r*H+20),cv2.FONT_HERSHEY_SIMPLEX,0.55,0,1)
cv2.imwrite(f'{S}/out/sample.png',canvas)
