import numpy as np, cv2, sys
from PIL import Image
SRC='C:/Projects/SMD_Project/'
def load(i, w=880):
    im=Image.open(f'{SRC}UI_inspo_{i}.jpg').convert('RGB')
    h=round(im.height*w/im.width)
    return np.array(im.resize((w,h),Image.LANCZOS))
def card_bounds(a, thr=235):
    nonwhite=(a.min(axis=2)<thr)
    ys,xs=np.where(nonwhite)
    return xs.min(),ys.min(),xs.max(),ys.max()
if __name__=='__main__':
    for i in (6,7,8,5):
        a=load(i); print(i,a.shape,card_bounds(a))
