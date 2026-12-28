"""Cuts new decorations for the freshener designer out of our own photos.
Run: uv run --with pillow,numpy,scipy,opencv-python-headless python scripts/pieces.py [out folder]
"""
import sys
import numpy as np, cv2
from PIL import Image, ImageOps
from scipy import ndimage as nd
P='D:/website/photos/'; W=P+'Wax Sachets/'; E=W+'EDIT/'
OUT=sys.argv[1] if len(sys.argv)>1 else 'src/site/flowers'
D47=E+'Generated Image October 11, 2025 - 1_09PM.png'; D46=E+'Generated Image October 11, 2025 - 1_03PM.png'; D49=E+'Generated Image October 11, 2025 - 1_15PM.png'; D44=E+'99d0d72b-4ad4-4b39-9cd7-4dbbabea7f75.png'
G=W+'20241017_081830.jpg'; C=W+'20241012_141632.jpg'; B=W+'IMG-20241015-WA0030.jpg'; K=W+'IMG-20241015-WA0009.jpg'; T=W+'-6192954610604424315_121.jpg'; Q=P+'Bouquet/20240424_080556-01.jpeg'; J=P+'Jar/IMG-20240206-WA0024.jpg'; H=P+'Jar/20240203_164329.jpg'
# name: photo, box as left, top, right, bottom, how to tell the piece from its background
JOBS={
 'daisy-yellow':(D47,(312,730,586,1012),'sat'), 'leaf-brown':(D47,(244,480,416,800),'dark'),
 'chamomile':(D44,(486,1072,590,1204),None),
 'petal-pink':(D46,(0,342,124,470),None), 'petal-blush':(D46,(284,154,412,278),None),
 'flower-crimson':(D49,(184,212,338,376),'sat'), 'leaf-green':(D49,(0,126,142,250),'sat'), 'wax-daisy-yellow':(K,(1086,838,1266,1006),'sat'),
 'spade':(C,(920,1200,1465,1700),'dark'), 'heart':(C,(550,1635,1110,2200),'sat'), 'diamond':(C,(1245,1500,1730,2130),'sat'), 'club':(C,(900,1850,1435,2400),'dark'),
 'booties-blue':(B,(962,436,1130,600),'sat'), 'booties-pink':(B,(248,484,392,618),'sat'), 'feet-pink':(B,(928,142,1082,240),'sat'), 'bottle-pink':(B,(466,608,574,752),'sat'), 'hydrangea-red':(T,(285,630,462,770),'sat'), 'wax-rose-coral':(Q,(575,1390,975,1780),'sat'), 'wax-peony':(Q,(690,1000,1290,1460),None),
 'hydrangea-mint':(J,(50,570,480,1030),None),
}
FILL={'wax-rose-coral','club','wax-daisy-yellow'}
# The same flower in another colour we use: new name, from, hue turn (0 to 180), colour strength, brightness
DYE=[('hydrangea-purple','hydrangea-red',140,.8,1.12),('hydrangea-blue','hydrangea-red',112,.85,1.05),('wax-daisy-pink','wax-daisy-yellow',146,.62,1.06)]
def dye(new,old,turn,strong,light):
    im=Image.open(f'{OUT}/{old}.webp').convert('RGBA'); a=np.asarray(im); v=cv2.cvtColor(a[...,:3],cv2.COLOR_RGB2HSV).astype(float)
    v[...,0]=(v[...,0]+turn)%180; v[...,1]=(v[...,1]*strong).clip(0,255); v[...,2]=(v[...,2]*light).clip(0,255)
    Image.fromarray(np.dstack([cv2.cvtColor(v.astype('uint8'),cv2.COLOR_HSV2RGB),a[...,3]]),'RGBA').save(f'{OUT}/{new}.webp',quality=84,method=5)
def cut(name,path,box,how):
    im=ImageOps.exif_transpose(Image.open(path)).convert('RGB').crop(box)
    k=min(4,520/max(im.size)); im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS)
    a=np.asarray(im); h,w=a.shape[:2]
    m=np.full((h,w),cv2.GC_PR_BGD,'uint8'); hsv=cv2.cvtColor(a,cv2.COLOR_RGB2HSV).astype(int)
    if how=='sat': t=cv2.threshold(hsv[...,1].astype('uint8'),0,255,cv2.THRESH_OTSU)[0]; m[hsv[...,1]>t]=cv2.GC_PR_FGD; m[hsv[...,1]<t*.45]=cv2.GC_BGD
    elif how=='dark': t=cv2.threshold(hsv[...,2].astype('uint8'),0,255,cv2.THRESH_OTSU)[0]; m[hsv[...,2]<t]=cv2.GC_PR_FGD
    else:
        y,x=np.mgrid[0:h,0:w]; m[((x/w-.5)/.42)**2+((y/h-.5)/.42)**2<1]=cv2.GC_PR_FGD
    e=max(2,int(min(h,w)*.012)); m[:e]=m[-e:]=0; m[:,:e]=m[:,-e:]=0
    if not ((m==1)|(m==3)).any(): print('nothing found in',name); return
    cv2.grabCut(a[...,::-1].copy(),m,None,np.zeros((1,65)),np.zeros((1,65)),8,cv2.GC_INIT_WITH_MASK)
    f=(m==1)|(m==3); l,c=nd.label(f); 
    if c: s=nd.sum(f,l,range(1,c+1)); f=np.isin(l,1+np.flatnonzero(s>s.max()*.04)); 
    f=nd.binary_closing(f,iterations=2)
    if name in FILL: f=nd.binary_fill_holes(f)
    if name=='wax-daisy-yellow': yy,xx=np.mgrid[0:h,0:w]; f&=((xx/w-.545)/.44)**2+((yy/h-.51)/.45)**2<1 # its neighbour's petals
    al=np.clip((nd.gaussian_filter(nd.binary_erosion(f,iterations=1).astype(float),1.3)-.25)/.5,0,1)
    # carry the piece's own colour outwards so no background shows at the edge
    core=nd.binary_erosion(f,iterations=4); idx=nd.distance_transform_edt(~core,return_distances=False,return_indices=True) if core.any() else None
    rgb=a.astype(float)
    if idx is not None: spread=rgb[idx[0],idx[1]]; mix=nd.gaussian_filter((~core).astype(float),1)[...,None]*.6; rgb=rgb*(1-mix)+spread*mix
    o=Image.fromarray(np.dstack([rgb.clip(0,255),al*255]).astype('uint8'),'RGBA'); o=o.crop(o.getchannel('A').point(lambda v:255*(v>30)).getbbox())
    o.thumbnail((360,360),Image.LANCZOS); o.save(f'{OUT}/{name}.webp',quality=84,method=5)
    return o
if __name__=='__main__':
    for n,j in JOBS.items(): cut(n,*j)
    for d in DYE: dye(*d)
