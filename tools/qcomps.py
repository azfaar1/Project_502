import numpy as np, cv2
from PIL import Image
S='C:/Users/PMLS/AppData/Local/Temp/claude/de041286c7dbf0fc/cc9e77ee-53dc-4689-a1ba-9f95bc38d9d2/scratchpad/'
c=np.array(Image.open(f'{S}crop_Q.png')).astype(int)
def near(col,t=60): return (np.abs(c-np.array(col)).sum(axis=2)<t)
vis=c.astype(np.uint8).copy()
items=[]
for cname,col in (('salmon',(240,127,104)),('navy',(19,29,74)),('crim',(180,10,63)),('pink',(244,57,131)),('lpink',(249,120,172))):
    m=near(col,70).astype(np.uint8)
    n,lab,st,cen=cv2.connectedComponentsWithStats(m,connectivity=8)
    for k in range(1,n):
        x,y,w,h,a=st[k]
        if 120<a<2600 and 0.6<w/h<1.6 and y>150:
            items.append((cname,x,y,w,h,a))
for i,(cn,x,y,w,h,a) in enumerate(items):
    cv2.rectangle(vis,(x,y),(x+w,y+h),(0,255,0),1)
    cv2.putText(vis,str(i),(x,y-1),cv2.FONT_HERSHEY_SIMPLEX,0.4,(0,0,0),1)
    print(i,cn,x,y,w,h,a)
Image.fromarray(vis).resize((1200,1680),Image.NEAREST).save(f'{S}qvis.png')
