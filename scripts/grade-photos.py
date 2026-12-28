# One warm light for every photo on the home page, and the same product size in every frame.
# Needs: uv run --with pillow,numpy,scipy,opencv-python-headless python scripts/grade-photos.py
# Then run: node scripts/home-photos.mjs
import numpy as np
from PIL import Image
from scipy import ndimage as nd
A={93: 'D:/website/photos/Diwali/Generated Image October 01, 2025 - 9_37AM.png', 72: 'D:/website/photos/christmas/edit/Generated Image October 13, 2025 - 9_07PM.png', 581: 'D:/website/photos/Valentine/edit/Generated Image October 14, 2025 - 4_13PM.png'}
R='D:/website/bloom-scents-studio/src/assets/';O='D:/website/photos/made/'
def load(k):
    return np.asarray(Image.open(A[k] if not isinstance(k,str) else R+k).convert('RGB')).astype(float)/255
def frame(a,x,y,w):
    h=int(w*4/3);x,y,w=int(x),int(y),int(w);H,W=a.shape[:2]
    p=[max(0,-y),max(0,y+h-H),max(0,-x),max(0,x+w-W)]
    a=np.pad(a,((p[0],p[1]),(p[2],p[3]),(0,0)),mode='reflect');y+=p[0];x+=p[2]
    im=Image.fromarray((a[y:y+h,x:x+w]*255).astype('uint8')).resize((960,1280),Image.LANCZOS)
    return np.asarray(im).astype(float)/255
def hsv(a):
    mx=a.max(2);mn=a.min(2);d=mx-mn+1e-6;r,g,b=a[...,0],a[...,1],a[...,2]
    h=np.where(mx==r,((g-b)/d)%6,np.where(mx==g,(b-r)/d+2,(r-g)/d+4))*60
    return h,d/(mx+1e-6),mx
def tint(a,m,c): # keep the light and shade, change the colour
    l=(a@[.3,.59,.11])[...,None];c=np.array(c)/255;c=c/(c@[.3,.59,.11]);m=nd.gaussian_filter(m.astype(float),2)[...,None]
    return a*(1-m)+np.clip(l*c,0,1)*m
def grade(a,mean,cool=None,warm=1.0,vig=.5):
    h,s,v=hsv(a)
    if cool is not None:a=tint(a,nd.gaussian_filter(((h>165)&(h<290)&(v<.45)).astype(float),6)*.9,cool)
    a=a*(1-np.array([0,.075,.17])*warm)
    l=(a@[.3,.59,.11]);g=np.log(mean)/np.log(l.mean());a=np.clip(a,1e-4,1)**np.clip(g,.7,1.9)
    a=a+(1-a.max(2,keepdims=True))**3*np.array([.075,.012,.02])
    H,W=a.shape[:2];y,x=np.mgrid[0:H,0:W];d=np.hypot((x-W/2)/W*1.15,(y-H*.54)/H);m=np.clip((d-.3)/.42,0,1)[...,None]**1.4*vig
    return np.clip(a*(1-m)+a*np.array([.42,.16,.17])*m,0,1)
out={}
out['occ-diwali']=grade(frame(load(93),704*.52-335,1472*.51-470,670),.27,cool=(150,70,55))
out['occ-christmas']=grade(frame(load(72),423-265,1018-.83*707,530),.29,warm=1.15)
out['occ-valentine']=grade(frame(load(581),.465*864-352,-55,704),.36)
out['occ-rakhi']=grade(frame(load('rakshabandhan/bro.png'),.475*699-275,0,550),.34,warm=.9)
b=load('sachets/boy_baby.png');t=np.asarray(Image.fromarray((b[:270]*255).astype('uint8')).resize((835,548),Image.LANCZOS)).astype(float)/255
b=np.vstack([t,b[270:]]);yy=np.mgrid[0:b.shape[0],0:b.shape[1]][0];b=tint(b,np.clip((585-yy)/40,0,1),(205,176,158));out['occ-baby']=grade(frame(b,0,0,835),.36)
for k,v in out.items(): Image.fromarray((v*255).astype('uint8')).save(O+k+'.png')
# opening
P='D:/website/photos/'
def opn(p,c,n,mean,fix=None):
    a=np.asarray(Image.open(P+p).convert('RGB')).astype(float)/255;H,W=a.shape[:2];a=a[int(c[1]*H):int((c[1]+c[3])*H),int(c[0]*W):int((c[0]+c[2])*W)]
    w=min(a.shape[1],a.shape[0]*3/4);a=frame(a,(a.shape[1]-w)/2,a.shape[0]-w*4/3,w)
    if fix is not None:a=fix(a)
    a=grade(a,mean,warm=.45,vig=.3);Image.fromarray((a*255).astype('uint8')).save(O+n+'.png');out[n]=a
def petals(a):
    h,s,v=hsv(a);y,x=np.mgrid[0:1,0:1];H,W=h.shape;y,x=np.mgrid[0:H,0:W];m=(h>150)&(h<215)&(s>.35)&(y>.66*H)&(x<.36*W);return tint(a,nd.binary_dilation(m,iterations=2),(150,40,55))
opn('Botanical/EDIT/Generated Image September 20, 2025 - 6_21PM.png',(.04,.05,.92,.895),'open-botanical',.25,petals)
opn('Jar/edit/Generated Image October 13, 2025 - 9_47PM.png',(.03,.085,.9,.84),'open-jar',.29)
opn('made/freshener-on-wood.png',(0,0,1,1),'open-freshener',.27)
# gifts, square
import cv2
def square(a,x,y,w):
    H,W=a.shape[:2];x,y,w=int(x*W),int(y*H),int(w*W);a=a[y:y+w,x:x+w]
    return np.asarray(Image.fromarray((a*255).astype('uint8')).resize((1100,1100),Image.LANCZOS)).astype(float)/255
def full(p): return np.asarray(Image.open(P+p).convert('RGB')).astype(float)/255
a=full('web/gift-box-unsplash-QFHN8XN923I.jpg');H,W=a.shape[:2];print('box',W,H)
q=square(a,.27,.235,.73)
# another maker's jar peeks in at the corner: fill it with wood; and deepen the bright ribbon to wine
h,s,v=hsv(q);y,x=np.mgrid[0:1100,0:1100];red=((h<14)|(h>345))&(s>.7)&(v>.35);red=nd.binary_closing(red,iterations=3)
jar=((x<112)&(y<235)&~nd.binary_dilation(red,iterations=3)).astype('uint8')
q=cv2.inpaint((q*255).astype('uint8'),jar,9,cv2.INPAINT_TELEA).astype(float)/255*(1-.35*nd.gaussian_filter(jar.astype(float),6))[...,None]
edge=(x<235)|(x>1020);q=tint(q,(red&edge).astype(float),(150,34,50))
g={'office':grade(q,.3,warm=.35,vig=.35)}
g['wedding']=grade(square(full('web/wedding-table-unsplash-hYkOoi7z9sA.jpg'),0,.28,1),.36,warm=.8,vig=.35)
g['baby']=grade(square(b[278:],0,0,1),.38,warm=.8,vig=.35)
l=full('Ladoo/EDIT/Generated Image September 22, 2025 - 10_42AM.png');h,s,v=hsv(l);yy=np.mgrid[0:l.shape[0],0:l.shape[1]][0]
l=tint(l,nd.gaussian_filter(((h>140)&(h<215)&(yy<.55*l.shape[0])).astype(float),3),(150,38,52));g['festival']=grade(square(l,.08,0,.8),.29,warm=.5,vig=.35)
for k,x in g.items(): Image.fromarray((x*255).astype('uint8')).save(O+'gift-'+k+'.png');out['g'+k]=x
