import numpy as np, cv2
from PIL import Image
from prep import load, card_bounds
W,H=600,840
out={}
for name,i in (('J',6),('K',7),('Q',8)):
    a=load(i)
    x0,y0,x1,y1=card_bounds(a)
    m=5
    c=a[y0+m:y1-m, x0+m:x1-m]
    c=cv2.resize(c,(W,H),interpolation=cv2.INTER_AREA)
    Image.fromarray(c).save(f'C:/Users/PMLS/AppData/Local/Temp/claude/de041286c7dbf0fc/cc9e77ee-53dc-4689-a1ba-9f95bc38d9d2/scratchpad/crop_{name}.png')
    # palette
    px=c.reshape(-1,3).astype(np.float32)
    Z=cv2.kmeans(px,10,None,(cv2.TERM_CRITERIA_EPS+cv2.TERM_CRITERIA_MAX_ITER,20,1.0),3,cv2.KMEANS_PP_CENTERS)
    cnt=np.bincount(Z[1].ravel())
    print(name,[(tuple(int(v) for v in Z[2][k]),int(cnt[k])) for k in np.argsort(-cnt)])
