"""Unused freshener photos, made ready for the shop page.
Run: uv run --with pillow,numpy,scipy python scripts/freshener-photos.py
"""
import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage as nd
P='D:/website/photos/'; E=P+'Wax Sachets/EDIT/'; O='src/site/full/'
def load(p): return np.asarray(ImageOps.exif_transpose(Image.open(p)).convert('RGB')).astype(float)/255
def hsv(a):
    mx=a.max(2); d=mx-a.min(2)+1e-6; r,g,b=a[...,0],a[...,1],a[...,2]
    return np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))*60,d/(mx+1e-6),mx
def tint(a,m,c,k=1): # keeps light and shade, changes the colour
    l=(a@[.3,.59,.11])[...,None]*k; c=np.array(c)/255; c=c/(c@[.3,.59,.11]); m=np.clip(nd.gaussian_filter(m.astype(float),1.5),0,1)[...,None]
    return a*(1-m)+np.clip(l*c,0,1)*m
def crop(a,x,y,w,h=None): # fractions of the photo; anything past the edge is mirrored
    H,W=a.shape[:2]; w=int(w*W); h=w if h is None else int(h*H); x,y=int(x*W),int(y*H)
    q=[max(0,-y),max(0,y+h-H),max(0,-x),max(0,x+w-W)]; a=np.pad(a,((q[0],q[1]),(q[2],q[3]),(0,0)),mode='reflect'); return a[y+q[0]:y+q[0]+h,x+q[2]:x+q[2]+w]
def save(a,n,sizes=(360,760)):
    im=Image.fromarray((np.clip(a,0,1)*255).astype('uint8'))
    for w in sizes: im.resize((w,round(w*im.height/im.width)),Image.LANCZOS).save(f'{O}{n}-{w}.webp',quality=83,method=5)
def big(a): # the main patch of a mask only
    l,c=nd.label(a); s=nd.sum(a,l,range(1,c+1)); return np.isin(l,1+np.flatnonzero(s>s.max()*.003))

a=load(P+'made/freshener-on-wood.png'); save(crop(a,0,.13,1),'own-sprig')
a=load(P+'Wax Sachets/IMG-20241015-WA0031.jpg'); save(crop(a,0,.03,1),'own-wine')
OCT=E+'Generated Image October 14, 2025 - 9_'
t=load(OCT+'28AM.png'); h,s,v=hsv(t); t=tint(t,nd.binary_dilation(nd.median_filter((h>158)&(h<218)&(s>.2),5),iterations=1),(122,42,58),.95)
low=Image.fromarray((t[-90:]*255).astype('uint8')).resize((t.shape[1],290),Image.BICUBIC); t=np.vstack([t[:-90],np.asarray(low)/255]) # more plain cloth below, so nothing is cut off
save(crop(t,.115,0,968/1344),'own-rose')
t=load(OCT+'24AM.png'); h,s,v=hsv(t); save(crop(tint(t,nd.binary_opening(v<.36),(96,58,40),1.25),.165,-.03,.6),'own-shells')
save(crop(load(OCT+'26AM.png'),0,.2,1),'own-satin')
c=load(OCT+'27AM.png'); y0,y1,x0,x1=[int(k*1024) for k in (.89,.99,.89,.99)]; c[y0:y1,x0:x1]=np.median(c[y0:y1,x0-60:x0-20],axis=1,keepdims=True) # removes the maker's mark in the corner
save(c,'own-cards')
a=load(P+'Wax Sachets/6.jpg'); print('table',a.shape); H,W=a.shape[:2]; save(a,'fresh-table',(800,min(1600,W)))
a=load(P+'Wax Sachets/IMG-20240223-WA0000.jpg'); print('box',a.shape); a=a*np.array([1,.965,.92]); save(crop(a,.0,.0,1,.98),'fresh-box',(800,min(1400,a.shape[1])))
w=load('src/site/three/surfaces/plaster.webp'); w=np.asarray(Image.fromarray((w*255).astype('uint8')).resize((640,640))); Image.fromarray(w).save('src/site/full/wall-grain.webp',quality=45)
