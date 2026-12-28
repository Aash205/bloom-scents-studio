"""Candle page photos: plain white or grey backdrops become warm coloured ones, and good unused photos get cropped.
The product and its real shadow are kept; only the colour behind them changes.
Run all, or some by name:
  uv run --with "rembg[cpu]",pillow,numpy,scipy,opencv-python-headless python scripts/candle-photos.py [name ...]
"""
import glob,sys
import cv2,numpy as np
from PIL import Image,ImageOps
from scipy import ndimage as nd
P='D:/website/photos/';A='src/assets/';O='src/site/full/'
L=np.array([.3,.59,.11])
WINE=((142,52,68),(66,17,31));RUST=((206,120,84),(128,56,34));HONEY=((236,180,112),(178,104,48));ROSE=((226,164,146),(164,88,76));OLIVE=((150,146,94),(72,70,38));PLUM=((130,62,84),(58,20,38))
only=set(sys.argv[1:]);_s=None
def load(p):
    im=Image.open(glob.glob(glob.escape(p) if '*' not in p else p)[0]);im.draft('RGB',(1800,1800));im=ImageOps.exif_transpose(im).convert('RGB');im.thumbnail((2000,2000));return np.asarray(im).astype(float)/255
def crop(a,c,mode='reflect'): # x, y, width as fractions of the photo width/height/width; past the edge is mirrored
    H,W=a.shape[:2];x,y,w=int(c[0]*W),int(c[1]*H),int(c[2]*W);q=[max(0,-y),max(0,y+w-H),max(0,-x),max(0,x+w-W)]
    a=np.pad(a,((q[0],q[1]),(q[2],q[3]),(0,0)),mode=mode);return a[y+q[0]:y+q[0]+w,x+q[2]:x+q[2]+w]
def mask(a):
    global _s
    from rembg import new_session,remove
    _s=_s or new_session('birefnet-general-lite')
    m=np.asarray(remove(Image.fromarray((a*255).astype('uint8')),session=_s,only_mask=True)).astype(float)/255
    return np.clip((m-.12)/.8,0,1)
def save(a,n,sizes=(360,760),h=1):
    im=Image.fromarray((np.clip(a,0,1)*255).astype('uint8'))
    for w in sizes: im.resize((w,round(w*im.height/im.width)),Image.LANCZOS).save(f'{O}{n}-{w}.webp',quality=84,method=5)
def paper(a,col,glass=.12,deep=1.0): # coloured studio paper, lit from the upper left
    H,W=a.shape[:2];m=mask(a);hard=nd.binary_dilation(m>.05,iterations=max(3,W//130))
    l=a@L;k=np.where(hard,0,1.);s=W/60
    fill=nd.gaussian_filter(l*k,s)/(nd.gaussian_filter(k,s)+1e-4);l=np.where(hard,np.where(nd.gaussian_filter(k,s)>.02,fill,np.median(l[~hard])),l)
    r=np.clip(l/np.percentile(l[~hard],75),.12,1.12)**(1.15*deep)
    y,x=np.mgrid[0:H,0:W];d=np.clip(np.hypot((x/W-.36),(y/H-.3))/.86,0,1)[...,None]**1.25
    hi,lo=(np.array(c)/255 for c in col);bg=(hi*(1-d)+lo*d)*r[...,None]
    # soft grain so the paper is not perfectly flat
    bg+=nd.gaussian_filter(np.random.default_rng(3).normal(0,1,(H,W)),.8)[...,None]*.008
    ob=a*(1-glass)+a*(hi/ hi.max())*glass
    e=np.clip(nd.gaussian_filter(m,1.0)*1.25-.2,0,1)[...,None]
    return bg*(1-e)+ob*e
def warm(a,k=1.,g=1.): return np.clip(a,0,1)**g*(1-np.array([0,.04,.1])*k)
def soft(a,b=14,dark=.72): # the room behind goes out of focus
    m=mask(a)[...,None];w=nd.gaussian_filter(m[...,0],3)[...,None]
    k=1-m;bl=np.stack([nd.gaussian_filter(a[...,i]*k[...,0],b)/(nd.gaussian_filter(k[...,0],b)+1e-3) for i in range(3)],2)
    return bl*dark*(1-w)+a*w
def fit(a,w,h): return np.stack([cv2.resize(a[...,i],(w,h),interpolation=cv2.INTER_AREA if w<a.shape[1] else cv2.INTER_CUBIC) for i in range(3)],2)
def onto(a,room,x,y,w,glass=(1,1,1),light=1.,shade=(.0,.012,.035),ground=.45,see=0.): # sets the cut-out candle down in another of our photos; x, y, w are where its own left, top and width go, 0 to 1
    N=room.shape[0];m=mask(a);ys,xs=np.where(m>.5);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
    a,m=a[y0:y1,x0:x1],m[y0:y1,x0:x1];W=int(w*N);H=round(W*a.shape[0]/a.shape[1]);a=fit(a,W,H);m=cv2.resize(m,(W,H),interpolation=cv2.INTER_AREA)
    m=np.clip(nd.gaussian_filter(m,1.2)*1.7-.7,0,1);a=np.clip(a,0,1)**(1/light)*np.array(glass)
    A=np.zeros((N,N));C=np.zeros((N,N,3));X,Y=int(x*N),int(y*N);h=min(H,N-Y);v=min(W,N-X);A[Y:Y+h,X:X+v]=m[:h,:v];C[Y:Y+h,X:X+v]=a[:h,:v]
    low=A*np.clip((np.arange(N)[:,None]-(Y+H*(1-ground)))/(H*ground*.5),0,1) # only the part that touches the table throws a shadow
    for s,k in ((.007,.55),(.03,.5),(.075,.32)): room=room*(1-k*np.clip(nd.shift(nd.gaussian_filter(low,s*N),(shade[1]*N,shade[2]*N))*1.25,0,1)[...,None])
    return room*(1-A[...,None])+C*A[...,None]
def spark(a,x,y,r): # paints out the small star an image tool leaves in the corner
    H,W=a.shape[:2];m=np.zeros((H,W),'uint8');cv2.circle(m,(int(x*W),int(y*H)),int(r*W),1,-1);u=cv2.inpaint((a*255).astype('uint8'),m,4,cv2.INPAINT_TELEA).astype(float)/255
    d=int(2.6*r*W);src=np.roll(a,(0,d),(0,1));base=lambda z:np.stack([nd.gaussian_filter(z[...,i],r*W*.7) for i in range(3)],2);u=base(u)+src-base(src) # real grain from beside it
    e=np.clip(nd.gaussian_filter(m.astype(float),2)*1.2,0,1)[...,None];return a*(1-e)+u*e
def leaves(a): # red petals become green leaves, so they suit matcha
    h=cv2.cvtColor((a*255).astype('uint8'),cv2.COLOR_RGB2HSV);red=((h[...,0]>160)|(h[...,0]<7))&(h[...,1]>60);red=nd.binary_dilation(nd.binary_opening(red,iterations=2),iterations=4)&((h[...,0]>150)|(h[...,0]<12));k=nd.gaussian_filter(red.astype(float),1.)[...,None];l=(a@L)[...,None]
    return a*(1-k)+np.clip(l*np.array([1.25,1.7,.75]),0,1)*k
def big(a,n): return fit(a,n,n)
F=(0,0,1)
JOBS={
 # already in the shop, on plain backdrops
 'c-floral':lambda:paper(load(A+'jar/floral_themed_jar.png'),HONEY),
 'c-octagon':lambda:paper(load(A+'jar/octagone_jar.png'),RUST,.06),
 'c-spice':lambda:onto(load(A+'jar/spice_jar.png'),big(crop(load(P+'Jar/edit/*9_47PM.png'),(0,.155,1)),1000),.07,.06,.87,(.93,.86,.76),.86,ground=.75),
 'c-matcha':lambda:onto(load(A+'jar/tea_matcha.png'),big(leaves(load(A+'mould/botanical.png')),1000),.235,.06,.54,(.97,.96,.9),.92,ground=.12),
 # the same photos without the star in the corner (run again after photos.mjs or freshener-photos.py, which put it back)
 'jar-diffuser':lambda:spark(load(A+'jar/diffuser.png'),.945,.945,.032),
 'sachets-beach_shell':lambda:spark(load(A+'sachets/beach_shell.png'),.985,.93,.036),
 'own-cards':lambda:spark(load(P+'Wax Sachets/edit/*9_27AM.png'),.945,.945,.036),
 'c-roseglass':lambda:paper(load(A+'jar/rose_glass_jar.png'),ROSE,.05),
 'c-amber':lambda:paper(load(A+'jar/amber_jar.png'),HONEY,.05),
 'c-secret':lambda:paper(load(A+'diwali/Happy_Diwali_Secret_Msg.png'),WINE,.06),
 'c-premium':lambda:paper(load(A+'mould/premium_pillar2.png'),RUST,.05),
 'c-ocean':lambda:warm(crop(load(P+'Jar/edit/*9_50PM.png'),(.06,.25,.88)),.7),
 # not in the shop yet
 'n-tapers':lambda:warm(load(P+'Pillar/edit/*10_05PM.png')[:,6:],.8),
 'n-ribbed':lambda:paper(load(P+'Pillar/edit/*9_57PM.png'),ROSE,.05),
 'n-coconut':lambda:paper(crop(load(P+'Wooden/IMG-20240203-WA0004.jpg'),(.02,.03,.96)),HONEY,.04),
 'n-boat':lambda:warm(crop(load(P+'Wooden/20240130_084007.jpg'),(.21,-.1,.56)),.4),
 'n-stars':lambda:crop(load(P+'Tea Light/EDIT/*11_27AM.png'),(.09,.1,.84)),
 'n-trio':lambda:paper(crop(load(P+'Jar/20250912_143436.jpg'),(.0,-.02,1)),RUST),
 'n-bubble':lambda:paper(load(P+'misc to be sorted/IMG-20241015-WA0006.jpg'),PLUM,.05),
 'n-giftbox':lambda:paper(crop(load(P+'misc to be sorted/20240203_165223.jpg'),(-.15,.18,1.3),'edge'),HONEY,.04),
 'n-roses':lambda:warm(crop(load(P+'Valentine/IMG-20240921-WA0014.jpg'),(.03,.1,.97)),.4),
 'n-heartcone':lambda:warm(crop(load(P+'Valentine/IMG-20240206-WA0082.jpg'),(.1,.26,.9)),.4),
 # sections
 'c-quote':lambda:soft(crop(load(P+'Jar/IMG-20240307-WA0012.jpeg'),(.0,.24,.95)),20,.62),
}
WIDE={
 'candle-hero':(P+'Valentine/1000026640-01.jpeg',(0,.0,1,1),(800,1600),.6,1.),
 'candle-bulk':(P+'Mandala/20240317_144904.jpg',(.16,.03,.64,.95),(800,1400),.4,.86),
 'candle-lit':(P+'misc to be sorted/20241101_200951.jpg',(0,0,1,.92),(480,960),.2,.92),
}
for n,f in JOBS.items():
    if not only or n in only: save(f(),n);print(n,flush=True)
for n,(p,c,z,w,g) in WIDE.items():
    if not only or n in only:
        a=load(p);H,W=a.shape[:2];a=a[int(c[1]*H):int((c[1]+c[3])*H),int(c[0]*W):int((c[0]+c[2])*W)];save(warm(a,w,g),n,z);print(n,a.shape,flush=True)
if not only or 'bulk-tins' in only: # the stack of tins, cut out with a soft shadow under it; the colour behind is in candles.css
    a=load(P+'Mandala/20240317_144904.jpg');H,W=a.shape[:2];a=a[int(.03*H):int(.98*H),int(.16*W):int(.8*W)];m=mask(a);m=np.clip(nd.gaussian_filter(m,1.2)*1.7-.7,0,1)
    ys,xs=np.where(m>.5);q=40;y0,y1,x0,x1=max(0,ys.min()-q),ys.max(),max(0,xs.min()-q),min(a.shape[1],xs.max()+q);a=np.clip(a[y0:y1,x0:x1],0,1)**.82*np.array((1.04,1.,.95));m=m[y0:y1,x0:x1]
    b=70;a=np.pad(a,((0,b),(0,0),(0,0)),mode='edge');m=np.pad(m,((0,b),(0,0)));h=m.shape[0];low=m*np.clip((np.arange(h)[:,None]-h*.62)/(h*.25),0,1)
    sh=np.clip(.75*nd.shift(nd.gaussian_filter(low,(9,16)),(14,0))+.4*nd.shift(nd.gaussian_filter(low,(20,38)),(22,0)),0,.85);al=m+sh*(1-m)
    c=(a*m[...,None]+np.array((.12,.02,.04))*(sh*(1-m))[...,None])/np.maximum(al,1e-3)[...,None]
    im=Image.fromarray((np.clip(np.dstack([c,al]),0,1)*255).astype('uint8'),'RGBA');print('bulk-tins',im.size)
    for w in (560,1120): im.resize((w,round(w*im.height/im.width)),Image.LANCZOS).save(f'{O}bulk-tins-{w}.webp',quality=86,method=5)
if not only or 'candle-custom' in only: # the labelled jar, whole, for Write to us
    save(spark(load(P+'Jar/edit/*9_47PM.png'),.934,.953,.04),'candle-custom',(480,860));print('candle-custom')
if not only or 'c-plate' in only: # the secret message candle with its letters lifted out, for the live preview
    a=load(A+'diwali/Happy_Diwali_Secret_Msg.png');y,x=np.mgrid[0:768,0:768];r=np.hypot(x-382,y-376);wick=((x-385)**2/44**2+(y-352)**2/52**2<1)
    band=((r>66)&(r<152)&~wick);u=cv2.inpaint((a*255).astype('uint8'),band.astype('uint8'),5,cv2.INPAINT_TELEA).astype(float)/255
    s=np.stack([nd.gaussian_filter(u[...,i],16) for i in range(3)],2);e=nd.gaussian_filter(band.astype(float),5)[...,None]
    save(paper(u*(1-e)+s*e,WINE,.06),'c-plate',(480,960));print('c-plate')
