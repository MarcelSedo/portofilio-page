"""Furniture and clutter for the rooms (drawn with the same ink-and-wash helpers)."""
import random
from scene import *
from roomkit import rug

def text(c,x,y,t,size=10,weight=700,col=INK,anchor='middle',fam='Libre Baskerville',style='normal',rot=0):
    tr=f' transform="rotate({rot},{x},{y})"' if rot else ''
    c.F.append(f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="{fam}" font-weight="{weight}" font-style="{style}" font-size="{size}" fill="{col}"{tr}>{t}</text>')

PAPER=['#efe3c8','#f3df9c','#e6d3b0','#f6f0e0','#e6c9c0']

def paper_pile(c,x,y,n=6,w=60,seed=1,tied=False):
    """a stack of papers standing on the floor at (x,y)=bottom-left"""
    r=random.Random(seed); yy=y
    for k in range(n):
        h=r.choice([5,6,7]); dx=r.uniform(-6,6)
        c.shape(rect(x+dx,yy-h,w+r.uniform(-8,8),h),r.choice(PAPER),1.2); yy-=h
    if tied: c.line(f'M{x+w/2} {y}V{yy}',1.6,RED); c.line(f'M{x+4} {yy+(y-yy)/2}h{w-8}',1.6,RED)
    return yy

def loose_papers(c,x,y,n=5,seed=2,spread=120):
    r=random.Random(seed)
    for k in range(n):
        px=x+r.uniform(0,spread); py=y+r.uniform(-4,14); a=r.uniform(-25,25)
        c.push(f'translate({px},{py}) rotate({a})'); c.shape(rect(-14,-4,28,9),r.choice(PAPER),1.1); c.line('M-10 -1h18M-10 2h12',.6); c.pop()

def crate(c,x,y,w=80,h=56,label=None,col='#b08850'):
    c.shape(rect(x,y-h,w,h),col,2,.2); c.line(f'M{x} {y-h/2}h{w}M{x+6} {y-h}L{x+w-6} {y}',1.2,'#6a4a2a')
    if label: c.shape(rect(x+w/2-22,y-h+8,44,14),CREAM,1); text(c,x+w/2,y-h+19,label,8,fam='JetBrains Mono')

def open_box(c,x,y,w=70,h=40,seed=3):
    r=random.Random(seed)
    for k in range(4): c.shape(rect(x+6+k*14,y-h-14+r.uniform(-4,4),12,20),r.choice(PAPER),1)
    c.shape(rect(x,y-h,w,h),'#a07a4a',2,.25); c.shape(f'M{x} {y-h}L{x-12} {y-h-14}L{x+10} {y-h-14}L{x+18} {y-h}Z','#b08a5a',1.6)

def wastebasket(c,x,y,full=True):
    if full:
        for dx,dy in ((-12,-42),(4,-48),(14,-40),(-2,-38)): c.shape(ell(x+dx,y+dy,9,7),'#f3ecda',1.2)
        c.shape(ell(x+26,y-4,7,5),'#f3ecda',1.1); c.shape(ell(x-26,y-3,6,4),'#f3ecda',1.1)
    c.shape(f'M{x-18} {y-38}L{x+18} {y-38}L{x+14} {y}L{x-14} {y}Z','#8a6a3a',2,.3)
    c.line(f'M{x-16} {y-28}h32M{x-15} {y-16}h30',1)

def stool(c,x,y):
    c.shape(rect(x-22,y-62,44,8),BRN,2); c.line(f'M{x-16} {y-54}L{x-22} {y}M{x+16} {y-54}L{x+22} {y}M{x-18} {y-24}h36',3,DBRN)

def chair_back(c,x,y,col='#7a4a2a'):
    """a chair seen from the front, standing at (x,y)"""
    c.shape(rect(x-24,y-110,48,64),col,2,.2); c.shape(rect(x-18,y-104,36,52),'#8a3a3a',1.4,.2)
    c.shape(rect(x-28,y-52,56,10),col,2); c.line(f'M{x-24} {y-42}V{y}M{x+24} {y-42}V{y}',3.2,DBRN)

def coat_stand(c,x,y,hats=True):
    c.line(f'M{x} {y}V{y-250}',5,DBRN); c.line(f'M{x-26} {y}L{x} {y-30}L{x+26} {y}',4,DBRN)
    for s in (-1,1): c.line(f'M{x} {y-232}q{s*18} -4 {s*22} 10',3,DBRN)
    c.shape(ell(x,y-254,7,7),GOLD,1.4)
    if hats:
        c.shape(f'M{x-34} {y-226}Q{x-24} {y-246} {x-12} {y-226}Z','#2c2724',1.8); c.shape(ell(x-23,y-226,15,3),'#2c2724',1.4)
        c.shape(f'M{x+6} {y-228}Q{x+30} {y-232} {x+30} {y-170}L{x+20} {y-120}L{x+8} {y-124}Q{x+14} {y-180} {x+6} {y-228}Z','#4a5a6a',1.8,.25)

def umbrella(c,x,y): umbrella_stand(c,x,y,.9)

def ladder(c,x0,y0,x1,y1,n=8):
    import math
    for dx in (0,30): c.line(f'M{x0+dx} {y0}L{x1+dx} {y1}',3.4,BRN)
    for k in range(1,n):
        t=k/n; c.line(f'M{x0+(x1-x0)*t} {y0+(y1-y0)*t}h30',2.6,BRN)

def cobweb(c,x,y,s=1,flip=1):
    d=''.join(f'M{x} {y}L{x+flip*60*s*a} {y+60*s*(1-a)}' for a in (0,.35,.7,1))
    for r_ in (14,28,44): d+=f'M{x+flip*r_*s} {y}Q{x+flip*r_*.7*s} {y+r_*.7*s} {x} {y+r_*s}'
    c.line(d,.8,'#f3ecda'); c.line(d,.5,'#6a5a4a')

def teapot(c,x,y,col='#e9f0f2',s=1):
    c.push(f'translate({x},{y}) scale({s})')
    c.line('M20 -22q16 -4 22 -20',4,col); c.line('M20 -22q16 -4 22 -20',1.4)
    c.shape('M-20 -26q-14 0 -10 14q4 8 10 6',col,2.2) if False else c.line('M-18 -24q-14 0 -10 12q4 8 10 4',3.4,col)
    c.shape('M-22 0Q-30 -28 0 -32Q30 -28 22 0Z',col,2.2,.15)
    c.shape(ell(0,-32,10,3),col,1.6); c.shape(ell(0,-38,4,4),GOLD,1.2)
    c.line('M-16 -14h32',1,RED)
    c.pop()

def cup(c,x,y,col='#e9f0f2'):
    c.shape(ell(x,y,13,3),col,1.2); c.shape(f'M{x-9} {y-2}Q{x-9} {y-16} {x} {y-16}Q{x+9} {y-16} {x+9} {y-2}Z',col,1.4); c.line(f'M{x+9} {y-12}q6 1 0 7',1.4)

def card_cabinet(c,x,y,w=170,h=260,seed=4,ajar=2):
    """a tall chest of tiny index-card drawers, one pulled out"""
    r=random.Random(seed); c.shape(rect(x,y-h,w,h),'#6a3a22',2.4,.25); c.shape(rect(x-6,y-h-10,w+12,12),'#4a2a18',2)
    cols=4; rows=8; dw=(w-16)/cols; dh=(h-24)/rows
    for i in range(rows):
        for j in range(cols):
            bx=x+8+j*dw; by=y-h+8+i*dh
            c.shape(rect(bx+2,by+2,dw-4,dh-4),'#b07a48',1.2); c.shape(rect(bx+dw/2-8,by+6,16,8),CREAM,.8); c.ink(ell(bx+dw/2,by+dh-8,2.2,2.2),GOLD)
    # one drawer pulled out, with cards sticking up
    bx=x+8+ajar*dw; by=y-h+8+5*dh
    for k in range(6): c.shape(rect(bx+4+k*5,by-10-r.uniform(0,6),5,18),PAPER[k%5],.8)
    c.shape(f'M{bx} {by+4}L{bx+dw} {by+4}L{bx+dw+10} {by+dh+4}L{bx-10} {by+dh+4}Z','#c08a58',1.6)

def pigeonholes(c,x,y,w=260,h=230,seed=5):
    r=random.Random(seed); c.shape(rect(x,y-h,w,h),'#6a3a22',2.4,.2)
    cols=6; rows=5; cw=(w-12)/cols; rh=(h-12)/rows
    for i in range(rows):
        for j in range(cols):
            bx=x+6+j*cw; by=y-h+6+i*rh; c.shape(rect(bx+2,by+2,cw-4,rh-4),'#3a2418',1)
            for k in range(r.choice([0,1,1,2,3])): c.shape(rect(bx+5+k*3,by+rh-18-k*2,cw-12,12),r.choice(PAPER),.8)
            if r.random()<.15: c.shape(rect(bx+4,by+rh-20,cw-8,14),'#c4a77a',.8); c.line(f'M{bx+4} {by+rh-13}h{cw-8}',.8,RED)
    text(c,x+w/2,y-h-8,'LETTERS · A TO Z',9)

def mail_sack(c,x,y,col='#a89a7a',label='G.P.O.'):
    c.shape(f'M{x-30} {y}Q{x-40} {y-50} {x-20} {y-70}L{x+20} {y-70}Q{x+40} {y-50} {x+30} {y}Z',col,2,.2)
    c.line(f'M{x-22} {y-68}q22 -10 44 0',2.2,'#5a4a2a'); c.line(f'M{x} {y-74}v-10',2,'#5a4a2a')
    text(c,x,y-30,label,8)

def scales(c,x,y):
    c.shape(rect(x-30,y-8,60,8),BRN,1.6); c.line(f'M{x} {y-8}V{y-64}M{x-36} {y-60}h72',2.4,GOLD)
    for s in (-1,1): c.line(f'M{x+s*36} {y-60}l-10 22M{x+s*36} {y-60}l10 22',1); c.shape(f'M{x+s*36-14} {y-38}h28q-4 8 -14 8q-10 0 -14 -8Z',GOLD,1.4)

def safe(c,x,y,w=130,h=170):
    c.shape(rect(x,y-h,w,h),'#3d4a52',2.6,.3); c.shape(rect(x+10,y-h+10,w-20,h-40),'#4a5862',1.8)
    c.shape(ell(x+w/2,y-h/2-10,24,24),'#8a8a80',2); c.line(f'M{x+w/2} {y-h/2-10}l14 -10',2.4); c.shape(rect(x+w-30,y-h/2-20,8,26),GOLD,1.2)
    c.shape(rect(x+8,y-22,w-16,14),'#2a3238',1.4); text(c,x+w/2,y-h+26,'CHUBB &amp; SON',7,col=GOLD)

def coin_bags(c,x,y):
    for dx,s in ((0,1),(34,.8),(-26,.7)):
        c.push(f'translate({x+dx},{y}) scale({s})'); c.shape('M-18 0Q-26 -30 -8 -38L8 -38Q26 -30 18 0Z','#c4a77a',1.8,.2); c.line('M-8 -38q8 -6 16 0',2,'#6a4a2a'); text(c,0,-14,'£',12); c.pop()

def stove(c,x,y,w=170,h=150,lit=True):
    c.shape(rect(x+w/2-12,40,24,y-h-40),'#3a3a40',2)          # flue up to the ceiling
    c.shape(rect(x,y-h,w,h),'#4a4a50',2.6,.3); c.shape(rect(x-8,y-h-12,w+16,14),'#2a2a30',2)
    c.shape(rect(x+28,y-h+42,w-56,70),'#1a1a1e',2)
    if lit: c.F.append(f'<ellipse cx="{x+w/2}" cy="{y-h+90}" rx="{w/3}" ry="20" fill="#f0922c" opacity=".6"/>')
    c.line(f'M{x+28} {y-h+60}h{w-56}M{x+28} {y-h+80}h{w-56}',1.2,'#6a6a70')

def kettle(c,x,y):
    c.shape(f'M{x-26} {y}Q{x-28} {y-34} {x} {y-36}Q{x+28} {y-34} {x+26} {y}Z','#8a8a90',2,.2); c.line(f'M{x+24} {y-18}l22 -14',4,'#8a8a90'); c.line(f'M{x+24} {y-18}l22 -14',1.2)
    c.line(f'M{x-14} {y-36}Q{x} {y-56} {x+14} {y-36}',2.4)
    c.line(f'M{x+46} {y-38}q-6 -10 2 -18q6 -8 -2 -16',1.4,'#f6f2e6')

def coal_scuttle(c,x,y,full=True):
    if full:
        for k in range(6): c.shape(ell(x-14+k*6,y-34-(k%2)*4,6,5),'#1a1a1e',1)
    c.shape(f'M{x-22} {y}L{x-26} {y-34}L{x+22} {y-34}L{x+30} {y-14}L{x+22} {y}Z','#2a2a30',2); c.line(f'M{x-20} {y-34}q20 -20 40 0',2)

def statutes(c,x,y,w=200,h=330,seed=8):
    """the Statutes at Large: a glazed bookcase of identical calf volumes with gilt spines"""
    r=random.Random(seed)
    c.shape(rect(x-8,y-h-24,w+16,24),'#4a2a18',2.4); c.shape(f'M{x-8} {y-h-24}Q{x+w/2} {y-h-62} {x+w+8} {y-h-24}Z','#4a2a18',2.2)
    c.shape(rect(x+w/2-70,y-h-20,140,16),GOLD,1.6); text(c,x+w/2,y-h-8,'STATUTES AT LARGE',8.5)
    c.shape(rect(x,y-h,w,h),'#5a2a18',2.6,.25)
    rows=6; rh=(h-20)/rows
    for i in range(rows):
        yy=y-h+10+i*rh; c.shape(rect(x+8,yy+rh-6,w-16,5),'#3a1a10',1)
        bx=x+12; k=0
        while bx<x+w-22:
            bw=14; c.shape(rect(bx,yy+4,bw,rh-10),r.choice(['#8a3a24','#7a3020','#934428']),1)
            c.line(f'M{bx+2} {yy+12}h{bw-4}M{bx+2} {yy+rh-16}h{bw-4}',1.2,GOLD); c.ink(rect(bx+3,yy+18,bw-6,6),GOLD)
            bx+=bw+1; k+=1
        if i==2: c.shape(rect(x+w-36,yy+8,22,rh-14),'#efe3c8',1)   # one volume missing; a slip of paper instead
    c.line(f'M{x+w/2} {y-h}V{y}',3,'#3a1a10')                  # glazing bars
    c.fill(f'M{x+10} {y-h+10}L{x+60} {y-h+10}L{x+20} {y-40}L{x+10} {y-40}Z','#ffffff',.12)
    c.shape(ell(x+w/2-10,y-h/2,3,4),GOLD,1); c.shape(ell(x+w/2+10,y-h/2,3,4),GOLD,1)

def lectern(c,x,y,label='THE MANUAL'):
    c.shape(f'M{x-8} {y}L{x-6} {y-110}L{x+6} {y-110}L{x+8} {y}Z',BRN,2); c.shape(rect(x-34,y-8,68,8),DBRN,1.6)
    c.shape(f'M{x-50} {y-110}L{x+50} {y-110}L{x+44} {y-140}L{x-44} {y-140}Z','#6a3a22',2,.2)
    c.shape(f'M{x-44} {y-136}Q{x-22} {y-150} {x} {y-136}Q{x+22} {y-150} {x+44} {y-136}L{x+42} {y-116}Q{x+22} {y-126} {x} {y-116}Q{x-22} {y-126} {x-42} {y-116}Z','#f3ead0',1.6)
    c.line(f'M{x-36} {y-132}h28M{x-36} {y-126}h24M{x+8} {y-132}h28M{x+8} {y-126}h24',.8); c.line(f'M{x} {y-136}V{y-116}',1)
    c.line(f'M{x+2} {y-116}v20',1.6,RED)

def sink_mirror(c,x,y):
    c.shape(rect(x+8,y-330,104,120),'#c9b48a',2.4); c.shape(rect(x+16,y-322,88,104),'#d8e6ea',1.6); c.fill(f'M{x+24} {y-316}L{x+60} {y-316}L{x+30} {y-226}L{x+24} {y-226}Z','#fff',.35)
    c.line(f'M{x+70} {y-300}l-12 30l8 12',1,'#6a7a80')     # a crack in the glass
    c.shape(f'M{x} {y-150}h120q-6 34 -60 34q-54 0 -60 -34Z','#e9f0f2',2.2); c.shape(rect(x+50,y-116,20,116),'#e9f0f2',2)
    c.line(f'M{x+60} {y-150}v-26h14',2.6,'#8a8a90')

def bucket_mop(c,x,y):
    c.shape(f'M{x-20} {y-40}L{x+20} {y-40}L{x+16} {y}L{x-16} {y}Z','#8a8a90',2,.2); c.line(f'M{x-20} {y-40}q20 -18 40 0',1.6)
    c.line(f'M{x+6} {y-30}L{x+40} {y-200}',3.4,BRN); c.shape(f'M{x-6} {y-34}q8 -10 22 0l-4 16q-8 -6 -14 0Z','#d8d0c0',1.4)

def armchair(c,x,y,col='#8a3a3a'):
    c.shape(f'M{x} {y-60}Q{x-4} {y-170} {x+70} {y-176}Q{x+144} {y-170} {x+140} {y-60}Z',col,2.4,.25)
    c.shape(rect(x-10,y-80,40,80),col,2.2,.25); c.shape(rect(x+110,y-80,40,80),col,2.2,.25)
    c.shape(rect(x+26,y-70,88,30),'#a04848',1.8); c.line(f'M{x+10} {y}v8M{x+130} {y}v8',4,DBRN)
    c.shape(ell(x+50,y-100,18,14),'#efe3c8',1.4)     # an antimacassar

def dog_basket(c,x,y):
    c.shape(f'M{x-50} {y}Q{x-56} {y-30} {x-40} {y-34}L{x+40} {y-34}Q{x+56} {y-30} {x+50} {y}Z','#b08a5a',2,.25)
    c.shape(ell(x,y-30,36,7),'#8a3a3a',1.4); c.line(f'M{x-44} {y-14}h88',1,'#6a4a2a')

def fireplace(c,x,y,w=200,lit=True):
    c.shape(rect(x,y-170,w,170),'#9a8a7a',2.6,.2); c.shape(rect(x-12,y-186,w+24,20),'#7a6a5a',2.2)
    c.shape(f'M{x+36} {y}V{y-110}Q{x+w/2} {y-140} {x+w-36} {y-110}V{y}Z','#2a1a12',2.2)
    if lit:
        c.F.append(f'<ellipse cx="{x+w/2}" cy="{y-30}" rx="{w/4}" ry="22" fill="#f0922c" opacity=".7"/>')
        for k in range(3): c.shape(f'M{x+w/2-30+k*30} {y-14}q-10 -26 0 -44q6 18 10 10q6 20 -10 34Z','#f3b23a',1.2)
    else:
        c.line(f'M{x+w/2-30} {y-14}h60',2,'#4a4a4a'); c.shape(ell(x+w/2,y-12,26,4),'#6a6a6a',1)
    c.line(f'M{x+40} {y-8}h{w-80}',3,'#3a3a3a')

def drafting_stuff(c,x,y):
    """rolled plans in a basket"""
    c.shape(f'M{x-26} {y}L{x-30} {y-50}L{x+30} {y-50}L{x+26} {y}Z','#a07a4a',2,.3)
    for k,(dx,a) in enumerate(((-16,-8),(-4,4),(8,-3),(18,10))): c.push(f'translate({x+dx},{y-50}) rotate({a})'); c.shape(rect(-5,-70,10,72),'#efe3c8' if k%2 else '#d9e4e0',1.2); c.shape(ell(0,-70,5,2),'#c9b48a',1); c.pop()

def model_engine(c,x,y):
    c.shape(rect(x-40,y-14,80,14),'#6a4a2e',1.8); c.shape(rect(x-28,y-50,30,36),'#8a8a96',1.8); c.shape(ell(x+22,y-32,16,16),'#b87333',1.8); c.shape(ell(x+22,y-32,4,4),GOLD,1)
    c.line(f'M{x-13} {y-50}V{y-66}',4,'#3a3a3a'); c.line(f'M{x+2} {y-32}h18',2.2)

def hamper(c,x,y):
    c.shape(rect(x-30,y-34,60,34),'#c4a060',2,.3); c.line(f'M{x-30} {y-22}h60M{x-30} {y-10}h60',.8,'#6a4a2a'); c.line(f'M{x-20} {y-34}q20 -24 40 0',2.4,'#6a4a2a')
    c.shape(f'M{x-12} {y-34}q8 -14 22 -6l-4 6Z','#e8c890',1.2)

def wall_ticket(c,x,y):
    c.shape(rect(x,y,110,60),'#e8dcc0',2); text(c,x+55,y+18,'NOW SERVING',8); c.shape(rect(x+30,y+24,50,28),'#2a2a30',1.6); text(c,x+55,y+46,'Nº 4',14,col='#f3df9c')
    text(c,x+55,y+74,'(since 1822)',7,400,style='italic')

def hanging_sign(c,x,y,t,rot=6):
    c.line(f'M{x-30} {y}L{x} {y-22}L{x+30} {y}',1,INK); c.push(f'rotate({rot},{x},{y})'); c.shape(rect(x-40,y,80,24),CREAM,1.6); text(c,x,y+16,t,10); c.pop()
