import numpy as np, cv2, sys
from PIL import Image
S='C:/Users/PMLS/AppData/Local/Temp/claude/de041286c7dbf0fc/cc9e77ee-53dc-4689-a1ba-9f95bc38d9d2/scratchpad/'
for name in 'JKQ':
    c=np.array(Image.open(f'{S}crop_{name}.png'))
    nonwhite=(c.min(axis=2)<225).astype(np.uint8)
    n,lab,st,cen=cv2.connectedComponentsWithStats(nonwhite,connectivity=8)
    vis=c.copy()
    print(name)
    for k in range(1,n):
        x,y,w,h,a=st[k]
        if a<150: continue
        if a>40000: print('  big',k,x,y,w,h,a); continue
        print('  comp',k,'bbox',x,y,w,h,'area',a)
        cv2.rectangle(vis,(x,y),(x+w,y+h),(0,200,0),1)
        cv2.putText(vis,str(k),(x,y-2),cv2.FONT_HERSHEY_SIMPLEX,0.5,(0,120,0),1)
    Image.fromarray(vis).save(f'{S}comp_{name}.png')
