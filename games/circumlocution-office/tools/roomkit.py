from scene import *
import random
def shell(x0,y0,w,h,wp,dado):
    yF=y0+h-110
    c.shape(rect(x0-14,y0-14,w+28,h+28),'#5a3a2a',2.8)   # frame (proscenium)
    c.shape(rect(x0,y0,w,yF-y0),f'url(#{wp})',0)
    c.shape(rect(x0,yF-120,w,120),dado,0); c.fill(rect(x0,yF-120,w,120),'url(#hatch)',.2); c.shape(rect(x0,yF-126,w,10),GOLD,2); c.shape(rect(x0,yF-22,w,22),'#3a2a1e',2)
    c.shape(rect(x0,yF,w,y0+h-yF),'url(#plank)',2.2); c.fill(rect(x0,yF,w,y0+h-yF),'url(#hatch)',.18)
    c.shape(rect(x0,y0,w,18),'#efe3c8',2)
    return yF
def shelf_flower(c,x,y):
    c.shape(rect(x,y,120,10),BRN,2.2); c.shape(rect(x+8,y+10,10,18),DBRN,1.8); c.shape(rect(x+102,y+10,10,18),DBRN,1.8)
    c.shape(f'M{x+44} {y}L{x+40} {y-36}L{x+78} {y-36}L{x+74} {y}Z',BLU,2.2,.2); c.line(f'M{x+60} {y-36}V{y-72}',2.6,'#4f7a3c')
    for dx,dy,col in ((-12,-80,RED),(10,-90,OCH),(-4,-98,'#efe3c8')): c.shape(ell(x+60+dx,y+dy,9,9),col,1.8)
    c.shape(f'M{x+60} {y-60}q-22 -6 -26 -22q20 0 26 22Z','#5f8a4c',1.8)
def nameplate(c,x,y,w,t1,t2=None):
    c.shape(rect(x-w/2,y,w,30 if t2 else 22),GOLD,2); c.F.append(f'<text x="{x}" y="{y+14}" text-anchor="middle" font-family="Libre Baskerville,serif" font-weight="700" font-size="10.5" fill="{INK}">{t1}</text>')
    if t2: c.F.append(f'<text x="{x}" y="{y+26}" text-anchor="middle" font-family="Libre Baskerville,serif" font-size="9" fill="{INK}">{t2}</text>')
def desk(c,x,y,w=250,h=104):
    c.shape(rect(x,y,w,h),'#6a3a22',2.6,.3)
    c.shape(rect(x-10,y-14,w+20,18),'#2f5a3a',2.6); c.line(f'M{x-6} {y-10}h{w+12}',1.4,GOLD)
    c.shape(rect(x+w*.38,y+8,w*.24,h-16),'#2a160c',2)
    for i in (0,1):
        for j in (0,1):
            bx=x+10+i*(w*.62+0)-(0 if i==0 else 0)+(i*(w*.0)); 
            c.shape(rect(x+10+i*(w*.62),y+8+j*(h/2-2),w*.28,h/2-12),'#7a4a2a',1.8); c.shape(ell(x+10+i*(w*.62)+w*.14,y+8+j*(h/2-2)+(h/2-12)/2,4,4),GOLD,1.4)
def bookcase(c,x,y,w,h,seed=3):
    r=random.Random(seed); c.shape(rect(x,y,w,h),'#5a3320',2.6)
    rows=int(h/52)
    for k in range(rows):
        yy=y+8+k*(h-16)/rows; bh=(h-16)/rows-4
        c.shape(rect(x+6,yy+bh-0,w-12,5),'#7a4a2a',1.4)
        px=x+10
        while px<x+w-18:
            bw=r.choice([8,10,12,14]); hh=bh-r.choice([0,4,8,14])
            c.shape(rect(px,yy+bh-hh,bw,hh),r.choice([RED,BLU,'#c9a03c',SAGE,PLUM,'#e0d0a8',TEAL]),1.4); px+=bw+1
def noticeboard(c,x,y,w,h):
    c.shape(rect(x-8,y-8,w+16,h+16),'#5a3320',2.4); c.shape(rect(x,y,w,h),'#c79a64',2.2,.25)
    for i,(dx,dy,ww,hh,col) in enumerate([(10,10,56,40,'#efe3c8'),(84,16,44,56,'#f3df9c'),(20,64,50,46,'#e6c9c0'),(92,86,40,30,'#efe3c8')]):
        c.shape(rect(x+dx,y+dy,ww,hh),col,1.6); c.F.append(f'<circle cx="{x+dx+ww/2}" cy="{y+dy+4}" r="3" fill="{RED}"/>')
        for l in range(3): c.line(f'M{x+dx+6} {y+dy+14+l*8}h{ww-12}',1,INK)
def clock(c,x,y,r=26):
    c.shape(ell(x,y,r,r),'#efe3c8',2.6); c.shape(ell(x,y,r+6,r+6),'#6a3a22',0); c.line(ell(x,y,r+4,r+4),3.2,'#6a3a22'); c.line(f'M{x} {y}V{y-r+8}M{x} {y}L{x+r*.5} {y+r*.35}',2.4)
def rug(c,x,y,w,h): c.shape(f'M{x} {y}L{x+w} {y}L{x+w+20} {y+h}L{x-20} {y+h}Z',RED,2.2,.2); c.line(f'M{x+14} {y+8}L{x+w-14} {y+8}L{x+w} {y+h-10}L{x} {y+h-10}Z',1.6,GOLD)

PASTEL='''<pattern id="wpP1" width="46" height="56" patternUnits="userSpaceOnUse"><rect width="46" height="56" fill="#b9ccd3"/><path d="M23 6Q34 16 23 28Q12 16 23 6ZM23 32Q31 40 23 52Q15 40 23 32Z" fill="#d9e4e0" opacity=".8"/><path d="M0 0L46 56M46 0L0 56" stroke="#a6bcc5" stroke-width="1" opacity=".5"/></pattern>
<pattern id="wpP2" width="46" height="56" patternUnits="userSpaceOnUse"><rect width="46" height="56" fill="#e5c9bd"/><circle cx="23" cy="16" r="9" fill="#d6aea4" opacity=".7"/><circle cx="23" cy="42" r="5" fill="#f1e2c8" opacity=".8"/><path d="M23 25V34" stroke="#c79a90" stroke-width="2"/></pattern>
<pattern id="tileP" width="48" height="24" patternUnits="userSpaceOnUse"><rect width="48" height="24" fill="#f1e6cc"/><rect width="24" height="24" fill="#dca79a"/><path d="M12 3L21 12L12 21L3 12Z" fill="#f1e6cc"/><path d="M36 3L45 12L36 21L27 12Z" fill="#a8c0cc"/></pattern><pattern id="wpG2" width="46" height="56" patternUnits="userSpaceOnUse"><rect width="46" height="56" fill="#56694a"/><path d="M23 6Q34 16 23 28Q12 16 23 6ZM23 32Q31 40 23 52Q15 40 23 32Z" fill="#8a7a3c" opacity=".7"/><path d="M0 0L46 56M46 0L0 56" stroke="#44563a" stroke-width="1" opacity=".5"/></pattern>
<pattern id="wpR2" width="46" height="56" patternUnits="userSpaceOnUse"><rect width="46" height="56" fill="#7a4a42"/><circle cx="23" cy="16" r="9" fill="#5a2a26" opacity=".7"/><circle cx="23" cy="42" r="5" fill="#b8905a" opacity=".5"/><path d="M23 25V34" stroke="#5a2a26" stroke-width="2"/></pattern>'''
