"""Draws the decorations we have no photo of yet (coffee beans, matcha, starfish, citrus, gold leaf), lit like the photographed ones.
Swap any of them by saving a cut-out photo with the same name in src/site/flowers.
Run: uv run --with pillow,numpy,scipy python scripts/pieces-made.py [out folder] [only these names]
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
OUT=sys.argv[1] if len(sys.argv)>1 else 'src/site/flowers'
skip=lambda n: len(sys.argv)>2 and n not in sys.argv[2:]
N=480; R=np.random.default_rng(7)
Y,X=np.mgrid[0:N,0:N]; X=(X/N-.5)*2; Y=(.5-Y/N)*2
hexc=lambda s:np.array([int(s[i:i+2],16) for i in (1,3,5)])/255
def noise(s,seed=0):
    s=s*N/720; k=max(1,int(s/3)); n=-(-N//k) # wide blurs are worked out small, then enlarged
    z=nd.gaussian_filter(np.random.default_rng(seed).standard_normal((n,n)),s/k,mode='wrap')
    if k>1: z=nd.zoom(z,k,order=1)[:N,:N]
    return z/z.std()
def turn(x,y,a): c,s=np.cos(a),np.sin(a); return x*c+y*s,-x*s+y*c
smooth=lambda v,a,b:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def light(h,col,gloss=.25,shine=24,bump=1.0):
    gy,gx=np.gradient(h*N/2*bump); n=np.dstack([-gx,gy,np.ones_like(h)]); n/=np.linalg.norm(n,axis=2,keepdims=True)
    L=np.array([-.5,.6,.72]); L/=np.linalg.norm(L); H=L+[0,0,1]; H/=np.linalg.norm(H)
    d=np.clip((n@L+.25)/1.25,0,1); sky=.5+.5*n[...,1]; sp=np.clip(n@H,0,1)**shine*gloss
    ao=np.clip(1+(h-nd.gaussian_filter(h,14))*5,.45,1.15)
    return np.clip(col*((.34+.16*sky+.72*d)*ao)[...,None]+sp[...,None]*np.array([1,.95,.88]),0,1)
def save(name,rgb,al,keep=360):
    a=Image.fromarray((np.dstack([rgb,np.clip(al,0,1)])*255).astype('uint8'),'RGBA'); a=a.crop(a.getchannel('A').point(lambda v:255*(v>20)).getbbox()); a.thumbnail((keep,keep),Image.LANCZOS); a.save(f'{OUT}/{name}.webp',quality=86,method=5)
def over(base,al,rgb,a): return rgb*a[...,None]+base*(1-a[...,None]),a+al*(1-a)

def bean(cx,cy,a,s,seed,back=False):
    x,y=turn(X-cx,Y-cy,a); x/=s; y/=s
    wob=noise(60,seed)*.012; r=np.maximum(np.sqrt((x/.62)**2+(y/.92)**2)+wob,0); m=smooth(-r,-1,-.975)
    h=.44*s*np.sqrt(np.clip(1-r**2.3,0,1))
    c=hexc('#5a3018')*(1+noise(5,seed+1)*.035+noise(28,seed+2)*.1)[...,None]
    if not back:
        line=.07*np.sin(y*3.1+.3)+.02*np.sin(y*9+seed); d=np.abs(x-line); w=.055+.03*np.cos(y*1.6)
        g=np.exp(-(d/w)**2)*smooth(1-np.abs(y),.03,.2); h=h-g*.13*s+np.exp(-((d-.13)/.07)**2)*.02*s*smooth(1-np.abs(y),.05,.3)
        c=c*(1-g*.62)[...,None]+hexc('#b98a58')*(np.exp(-(d/.014)**2)*.32*smooth(1-np.abs(y),.12,.35))[...,None]
    h=h+noise(2.2,seed+3)*.0009+noise(9,seed+4)*.0026
    return light(nd.gaussian_filter(h,1.2),c,.34,20),m
def beans(name,spec):
    if skip(name): return
    rgb=np.zeros((N,N,3)); al=np.zeros((N,N))
    for i,(x,y,a,s,b) in enumerate(spec):
        q,m=bean(x,y,a,s,i*10+3,b); sh=nd.shift(nd.gaussian_filter(m,16),(14,10))*.6; rgb=rgb*(1-sh*(1-m))[...,None]; rgb,al=over(rgb,al,q,m)
    save(name,rgb,al)
beans('coffee-bean',[(0,0,.35,.95,False)])
beans('coffee-beans',[(-.45,.42,.9,.42,False),(.12,.56,-.5,.4,True),(.56,.2,.4,.42,False),(-.56,-.16,-.3,.41,True),(-.02,.04,1.5,.43,False),(.45,-.36,-.9,.42,False),(-.2,-.56,.5,.42,False)])

# Starfish
ang=np.arctan2(X,Y); rad=np.hypot(X,Y); arm=np.abs(((ang+np.pi/5)%(2*np.pi/5))-np.pi/5)
px,py=rad*np.sin(arm),rad*np.cos(arm); wid=.25*np.clip(1-py/.97,0,1)**.62
e=wid+noise(30,41)*.006-px; m=smooth(e,0,.012); h=.2*np.sqrt(np.clip(1-(px/np.maximum(wid,1e-3))**2,0,1))*np.clip(1.05-py,.12,1)
dots=np.zeros((N,N)); pts=R.uniform(-1,1,(1500,2))
for a,b in pts: dots[int((.5-b/2)*(N-1)),int((a/2+.5)*(N-1))]=1
dots=nd.gaussian_filter(dots,4.2)*110; ridge=np.exp(-(px/.03)**2)*(.6+.4*np.sin(py*70))*np.clip(1-py,0,1)
c=hexc('#d08a55')*(1+noise(24,42)*.05)[...,None]; c=c+(hexc('#f7dcb4')-c)*np.clip(dots*.55+ridge*.75,0,1)[...,None]
save('starfish',light(nd.gaussian_filter(h+dots*.008+ridge*.02,1.5),c,.1,10),m)

# Dried citrus rounds
def citrus(name,rind,flesh,pith,seed,seg=10):
    if skip(name): return
    r=np.maximum(rad+noise(70,seed)*.012,1e-4); m=smooth(-r,-.95,-.935); k=((ang+.2+noise(80,seed+1)*.03)%(2*np.pi/seg))-np.pi/seg
    wall=np.exp(-((r*np.sin(np.abs(np.abs(k)-np.pi/seg)))/.022)**2); inner=smooth(-r,-.8,-.765)*smooth(r,.07,.12)*(1-np.clip(wall,0,1))
    fib=np.sin(k*95+noise(16,seed+2)*2.2)*.5+noise(4,seed+3)*.3
    f=hexc(flesh)*(1+fib*.09+noise(26,seed+4)*.12)[...,None]*(1.15-.35*r)[...,None]; p=hexc(pith)*(1+noise(8,seed+5)*.03)[...,None]
    c=p*(1-inner[...,None])+f*inner[...,None]; rd=smooth(r,.86,.9)[...,None]; c=c*(1-rd)+hexc(rind)*(1+noise(5,seed+6)*.06)[...,None]*rd
    h=.05*np.sqrt(np.clip(1-r**8,0,1))+(1-inner)*.03+fib*.004*inner+noise(40,seed+7)*.012
    save(name,light(nd.gaussian_filter(h,1.6),c,.2,16),m)
citrus('orange-slice','#a9541a','#c96a1c','#e9c48c',60); citrus('lemon-slice','#c99a25','#e0b43c','#f3e2ac',80,9)

# Scatters: matcha powder, gold leaf, silver glitter
def specks(name,n,size,cols,spread,gloss,seed,flat=False,sm=.6):
    if skip(name): return
    r=np.random.default_rng(seed); S=np.zeros((N,N,3)); al=np.zeros((N,N))
    for i in range(n):
        t=r.beta(1.1,1.5)*.93; a=r.uniform(0,6.283); x=t*np.cos(a)*spread[0]; y=t*np.sin(a)*spread[1]; s=r.uniform(*size)*(1-.4*t)
        X0,Y0=int((x/2+.5)*N),int((.5-y/2)*N); w=int(s*N)+3; ys=slice(max(0,Y0-w),min(N,Y0+w)); xs=slice(max(0,X0-w),min(N,X0+w)); dx=(X[ys,xs]-x)/s; dy=(Y[ys,xs]-y)/s
        th=np.arctan2(dy,dx); edge=1+sum(r.uniform(-.13,.13)*np.sin(k*th+r.uniform(0,6)) for k in (2,3,5,7)); d=np.hypot(dx,dy*r.uniform(1,1.7))/edge; m=smooth(-d,-1,-.8)
        tone=r.uniform(.68,1.22) if not flat else .78+.42*(np.sin(dx*r.uniform(.6,1.8)+dy*r.uniform(.6,1.8)+r.uniform(0,6))*.5+.5)**2+.07*np.sin(dx*4+dy*3)
        c=cols[r.integers(len(cols))]*np.asarray(tone)[...,None] if flat else np.broadcast_to(cols[r.integers(len(cols))]*tone,(*d.shape,3))*(1.1-.35*(dx-dy+1.4)/2.8)[...,None]
        c=np.clip(c+(gloss*(r.random()<.3)),0,1); S[ys,xs]=c*m[...,None]+S[ys,xs]*(1-m[...,None]); al[ys,xs]=m+al[ys,xs]*(1-m)
    save(name,S,al)
specks('matcha',5200,(.009,.028),[hexc(c) for c in('#7d9a3a','#92ab4b','#6a8630','#a5ba62')],(.98,.62),.0,5)
specks('gold-leaf',30,(.05,.17),[hexc(c) for c in('#d9a441','#e8bd62','#c98f2e')],(1,.85),.12,11,True)
specks('silver-glitter',900,(.005,.014),[hexc(c) for c in('#d9dde2','#b9bec6','#f4f6f8','#9fa5ae')],(1,.7),.25,12)

# Pearls in a cluster, and gold beads
def balls(name,col,spec,sheen):
    if skip(name): return
    rgb=np.zeros((N,N,3)); al=np.zeros((N,N)); L=np.array([-.45,.55,.7]); L/=np.linalg.norm(L)
    for x,y,s in spec:
        dx,dy=(X-x)/s,(Y-y)/s; r=np.hypot(dx,dy); m=smooth(-r,-1,-.965); z=np.sqrt(np.clip(1-r*r,0,1)); d=np.clip(dx*L[0]+dy*L[1]+z*L[2],0,1)
        c=hexc(col)*(.52+.55*d)[...,None]+sheen*(np.clip(1-z,0,1)**2)[...,None]*np.array([1,.8,.75])*.35; hot=np.exp(-((dx+.34)**2+(dy-.4)**2)/.03); c=np.clip(c+hot[...,None]*.85,0,1)
        sh=nd.shift(nd.gaussian_filter(m,14),(12,9))*.5; rgb=rgb*(1-sh*(1-m))[...,None]; rgb,al=over(rgb,al,c,m)
    save(name,rgb,al)
balls('pearl-cluster','#f7ece2',[(-.45,.3,.3),(.1,.5,.24),(.5,.12,.32),(-.02,-.08,.34),(-.5,-.36,.26),(.32,-.52,.28),(-.1,-.7,.2)],1)
balls('gold-beads','#d6a548',[(-.7,.35,.2),(-.36,.06,.2),(.02,-.1,.2),(.4,-.02,.2),(.72,.24,.2)],0)
