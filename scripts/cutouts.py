"""Cuts products out of their photos and frames them all the same way.

Put a new photo in src/assets/<folder>/, then run:
  uv run --with "rembg[cpu]",pillow,numpy,scipy python scripts/cutouts.py
Only photos without a finished picture are processed. The first run downloads a 170 MB model.
"""
import glob,os
import numpy as np
from PIL import Image,ImageOps
from scipy import ndimage as nd
from rembg import new_session,remove

OUT='src/site/shop'
# Seen from above or hanging: shadow falls behind them. Everything else stands on a surface.
FLAT={'christmas-circle_tealights','christmas-square_tealights','diwali-circle_urli','diwali-flower_urli','diwali-flower_urli1','diwali-happy_diwali_secret_msg','diwali-hamper1','diwali-hamper2','christmas-christmas_wax_sachets'}
ROT={'rakshabandhan-bhabhi':28,'sachets-floralred':-19,'sachets-ocean':-19,'sachets-red1':-17,'sachets-red2':-14,'rakshabandhan-sis':-38}
ONE={'mould-premium_pillar2','sachets-floralred','sachets-ocean','rakshabandhan-sis','diwali-kaju_katli','diwali-hamper1','diwali-hamper2','val-pink_votive','jar-holographic_jar','sachets-red2'}
W,H=1000,1250
def frame(im,n):
    if n in ROT: im=im.rotate(ROT[n],Image.BICUBIC,expand=True)
    A=np.asarray(im).astype(float);a=np.clip((A[...,3]/255-.5)/.38,0,1)
    l,c=nd.label(a>.5);sz=nd.sum(a>.5,l,range(1,c+1));keep=np.isin(l,1+np.flatnonzero(sz>=(sz.max()*(.5 if n in ONE else .02))))
    a=a*nd.binary_dilation(keep,iterations=2);A[...,3]=a*255
    im=Image.fromarray(A.astype('uint8'),'RGBA');im=im.crop(im.getchannel('A').point(lambda v:255*(v>40)).getbbox())
    flat=n.startswith(('sachets','raksha','own')) or n in FLAT
    tall=im.height/im.width>1.25;bw,bh=(.8*W,.74*H) if flat else (.74*W,.62*H)
    k=min(bw/im.width,bh/im.height);im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS)
    x=(W-im.width)//2;y=(H-im.height)//2 if flat else int(.84*H)-im.height
    C=Image.new('RGBA',(W,H),(44,26,20,0));al=Image.new('L',(W,H),0);al.paste(im.getchannel('A'),(x,y))
    s=np.zeros((H,W))
    if flat:
        z=np.asarray(al)/255.;s=np.roll(nd.gaussian_filter(z,26),(26,20),(0,1))*.34+np.roll(nd.gaussian_filter(z,7),(7,5),(0,1))*.22
    else:
        # one shadow for every standing piece: a tight contact line and a long soft fall to the right
        z=np.asarray(al)/255.;b=y+im.height;col=z[max(0,b-int(im.height*.06)):b].max(0)
        e=np.zeros((H,W));e[b-20:b]=col;s=nd.gaussian_filter(e,(12,26))*.5
        g=np.zeros((H,W));g[b-34:b+12]=col;s=np.maximum(s,np.roll(nd.gaussian_filter(g,(24,56)),44,1)*.36)
    s=np.clip(s,0,.62)
    sh=np.zeros((H,W,4),'uint8');sh[...,:3]=(44,26,20);sh[...,3]=(s*255).astype('uint8')
    C=Image.fromarray(sh,'RGBA');t=Image.new('RGBA',(W,H),(0,0,0,0));t.paste(im,(x,y));C=Image.alpha_composite(C,t)
    for w in (360,760): C.resize((w,round(w*1.25)),Image.LANCZOS).save(f'{OUT}/{n}-{w}.webp',quality=80,method=5,alpha_quality=85)

session=None
for f in sorted(glob.glob('src/assets/*/*.*')):
    n=f"{os.path.basename(os.path.dirname(f))}-{os.path.splitext(os.path.basename(f))[0].lower()}"
    if not f.lower().endswith(('.png','.jpg','.jpeg','.webp')) or os.path.exists(f'{OUT}/{n}-760.webp'): continue
    session=session or new_session('isnet-general-use')
    a=ImageOps.exif_transpose(Image.open(f)).convert('RGB');a.thumbnail((1600,1600))
    frame(remove(a,session=session).convert('RGBA'),n);print(n)
print('All product pictures are up to date.')
