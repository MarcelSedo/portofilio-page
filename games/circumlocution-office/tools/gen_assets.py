"""Builds every picture of the demo.
   faces/face{0..3}.svg   one ground-floor corridor per side of the building
   rooms/<id>.svg         the room behind each door (background)
   rooms/<id>_fg.svg      pieces that stand in front of the colleague (a desk)
   ../game/assets/chars.js  characters as plain SVG markup
Rasterised afterwards by raster.py."""
import os, json
from cast import *
from scene import *
import roomkit
from roomkit import desk, bookcase, noticeboard, clock, rug, shelf_flower, nameplate, PASTEL

OUT=os.path.dirname(os.path.abspath(__file__))+'/out'
os.makedirs(OUT,exist_ok=True)

PAT=EXTRA+PASTEL+'''
<pattern id="wpS" width="46" height="56" patternUnits="userSpaceOnUse"><rect width="46" height="56" fill="#c4d1b8"/><path d="M23 8L31 20L23 32L15 20Z" fill="#dfe6cf" opacity=".9"/><circle cx="23" cy="44" r="3" fill="#a9b996"/></pattern>
<pattern id="wpL" width="46" height="56" patternUnits="userSpaceOnUse"><rect width="46" height="56" fill="#cdc3d6"/><path d="M23 6Q32 14 23 24Q14 14 23 6Z" fill="#e4dbe8" opacity=".9"/><path d="M8 40h30" stroke="#b5a8c2" stroke-width="2"/></pattern>
<pattern id="wpC" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#e3d6b6"/><path d="M0 20h40M20 0v40" stroke="#d2c29c" stroke-width="2"/><circle cx="20" cy="20" r="3" fill="#c9b48a"/></pattern>
<pattern id="tape" width="24" height="24" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="24" height="24" fill="#e8c23a"/><rect width="12" height="24" fill="#2a1d16"/></pattern>'''

def save(name,svg): open(f'{OUT}/{name}.svg','w').write(svg)

# ------------------------------------------------------------ corridor faces
B=520; FH=440; TOP=B-FH
DOORS=[330,880,1120]; NICHE=640
FACE_NAMES=['I · SOUTH','II · EAST','III · NORTH','IV · WEST']
FACES=[
 dict(wp='wpP1',dado='#a6b99c',doors=[('#c98e7e','No. 1','WAITING','ROOM'),('#8fadc4','No. 2','CLERK','3rd Class'),('#a3b88f','No. 3','MISS QUILL','Records')],land='picplant'),
 dict(wp='wpS', dado='#b8a89a',doors=[('#8fadc4','No. 4','CASHIER','Mr Sprodgkin'),('#c98e7e','No. 5','COPYING','Room'),('#a3b88f','No. 6','TEA','Room')],land='umbrella'),
 dict(wp='wpP2',dado='#9db7b0',doors=[('#a3b88f','No. 7','ARCHIVE',''),('#8fadc4','No. 8','POST','Mr Snagsby'),('#c98e7e','No. 9','W.C.','Gentlemen')],land='clock'),
 dict(wp='wpL', dado='#a9b7a3',doors=[('#c98e7e','No. 10','PATENTS','Mr Wobbler'),('#a3b88f','No. 11','MR TUTTLE','Retiring'),('#8fadc4','No. 12','STATIONERY','Forms')],land='pegs'),
]

def landmark(c,land):
    if land=='picplant': frame_pic(c,402,B-249,58,70,0); plant(c,782,B-38,.75)
    if land=='umbrella': frame_pic(c,400,B-252,62,78,1); umbrella_stand(c,780,B-36,1.0)
    if land=='clock':
        frame_pic(c,404,B-246,56,66,2)
        c.shape(rect(762,B-300,40,170),'#6a3a22',2.4,.25); c.shape(ell(782,B-270,16,16),CREAM,2); c.line(f'M782 {B-270}V{B-282}M782 {B-270}L790 {B-266}',1.8); c.shape(rect(770,B-230,24,70),'#4a2a18',1.6); c.shape(ell(782,B-170,7,7),GOLD,1.4)
        c.shape(rect(752,B-134,60,100),'#6a3a22',2.4,.3)
    if land=='pegs':
        hats_pegs(c,398,B-262,2)
        bench(c,736,B-34,96)

def hide_object(c,land):
    if land=='picplant': plant(c,782,B-38,.75)
    if land=='umbrella': umbrella_stand(c,780,B-36,1.0)
    if land=='clock':
        c.shape(rect(762,B-300,40,170),'#6a3a22',2.4,.25); c.shape(ell(782,B-270,16,16),CREAM,2); c.line(f'M782 {B-270}V{B-282}M782 {B-270}L790 {B-266}',1.8); c.shape(rect(770,B-230,24,70),'#4a2a18',1.6); c.shape(ell(782,B-170,7,7),GOLD,1.4)
        c.shape(rect(752,B-134,60,100),'#6a3a22',2.4,.3)
    if land=='pegs': bench(c,736,B-34,96)
def face_fg(i):
    f=C(); hide_object(f,FACES[i]['land'])
    svg=fg_out(f).replace('viewBox="0 0 1440 640"','viewBox="94 40 1252 556.5"',1)
    save(f'face{i}_fg',svg)

def face(i):
    f=FACES[i]; c=C()
    c.fill(rect(0,0,1440,640),'#e6d9b8')
    c.fill(rect(0,B+6,1440,200),'#6a6a74'); c.fill(rect(0,B+6,1440,200),'url(#hatch)',.35)
    c.shape(rect(50,TOP-40,44,FH+60),'url(#brick)',2.6); c.shape(rect(1346,TOP-40,44,FH+60),'url(#brick)',2.6)
    c.shape(rect(30,B,1380,14),'#8d8d96',2.4)
    c.layer()
    c.shape(rect(94,TOP,1252,FH),f'url(#{f["wp"]})',0)
    c.shape(rect(94,B-150,1252,150),f['dado'],0); c.fill(rect(94,B-150,1252,150),'url(#hatch)',.22)
    c.shape(rect(94,B-156,1252,10),GOLD,2); c.shape(rect(94,B-52,1252,18),'#8a6f58',2)
    c.shape(rect(94,B-34,1252,34),'url(#tileP)',2)
    c.shape(rect(94,TOP-40,1252,40),'#e0d2ac',2.6)
    c.shape(rect(94,TOP,1252,22),'#e8dcc0',2); c.shape(rect(94,TOP+22,1252,10),'#c9b98a',1.6); c.fill(rect(94,TOP+32,1252,60),'#00000022',1)
    c.layer()
    # dark mouths to the neighbouring sides
    for x in (106,1220):
        w=120; top=B-34-250; ar=w/2
        d=f'M{x} {B-34}V{top+ar}A{ar} {ar} 0 0 1 {x+w} {top+ar}V{B-34}Z'
        c.shape(d,'#150f0c',2.8); c.fill(d,'url(#dots)',.45)
        c.line(f'M{x-10} {B-34}V{top+ar}A{ar+10} {ar+10} 0 0 1 {x+w+10} {top+ar}V{B-34}',3)
        c.shape(rect(x+4,B-338,w-8,22),GOLD,1.8)
    L=FACE_NAMES[(i+3)%4]; R=FACE_NAMES[(i+1)%4]
    c.F.append(f'<text x="166" y="{B-322}" text-anchor="middle" font-family="Libre Baskerville" font-weight="700" font-size="11" fill="{INK}">← {L}</text><text x="1280" y="{B-322}" text-anchor="middle" font-family="Libre Baskerville" font-weight="700" font-size="11" fill="{INK}">{R} →</text>')
    c.layer()
    # stair niche, taped off
    x=NICHE; w=190; h=250; top=B-34-h; ar=w/2
    d=f'M{x-ar} {B-34}V{top+ar}A{ar} {ar} 0 0 1 {x+ar} {top+ar}V{B-34}Z'
    c.shape(d,'#1d1511',2.8)
    c.line(f'M{x-ar-12} {B-34}V{top+ar}A{ar+12} {ar+12} 0 0 1 {x+ar+12} {top+ar}V{B-34}',3.2)
    c.F.append(f'<ellipse cx="{x}" cy="{top+60}" rx="70" ry="60" fill="#f4d46a" opacity=".18"/>')
    for k in range(9):
        y=B-34-k*24; wi=176-k*7
        c.shape(rect(x-wi/2,y-24,wi,20),'#6a4a2e',1.8,.25); c.shape(rect(x-wi/2,y-28,wi,6),'#d8b878',1.6)
    c.shape(rect(x-40,B-338,80,22),GOLD,1.8)
    c.F.append(f'<text x="{x}" y="{B-322}" text-anchor="middle" font-family="Libre Baskerville" font-weight="700" font-size="12" fill="{INK}">UP ↑</text>')
    c.layer()
    for (a,b_) in ((-1,-120),(1,-170)):
        c.push(f'translate({x},{B+b_}) rotate({a*-12})'); c.shape(rect(-108,-9,216,18),'url(#tape)',1.6); c.pop()
    c.shape(rect(x-58,B-96,116,26),CREAM,2); c.F.append(f'<text x="{x}" y="{B-78}" text-anchor="middle" font-family="Libre Baskerville" font-weight="700" font-size="11" fill="{RED}">UNDER REPAIR</text>')
    c.shape(f'M{x-50} {B-70}L{x-66} {B-34}M{x+50} {B-70}L{x+66} {B-34}','none',3)
    c.line(f'M{x-50} {B-70}L{x-66} {B-34}M{x+50} {B-70}L{x+66} {B-34}',4,BRN)
    c.layer()
    for (dx,(col,num,p1,p2)) in zip(DOORS,f['doors']):
        door(c,dx,B-34-200,104,200,col,num,(p1,p2))
    c.layer()
    land=f['land']; landmark(c,land)
    c.layer()
    LAMPS=[]
    for lx in (498,782,990):
        ly=B-34-236
        if land in ('clock',) and lx==782: continue
        lamp(c,lx,ly); LAMPS.append((lx,ly+10))
    c.layer()
    c.F.append(dimrect(94,TOP-40,1346,B,'#241a3a',.40))
    svg=c.out(1440,640,bg='#e6d9b8',extra=PAT+dimdefs(LAMPS,94,TOP-40,1346,B))
    svg=svg.replace('viewBox="0 0 1440 640"','viewBox="94 40 1252 556.5"',1)
    save(f'face{i}',svg)

# ------------------------------------------------------------ rooms
X0,Y0,W,H=24,20,1392,600
def shell(c,wp,dado):
    roomkit.c=c
    return roomkit.shell(X0,Y0,W,H,wp,dado)
def exit_door(c,yF,col='#8fadc4'):
    door(c,X0+110,yF-230+8,100,230,col,'EXIT',None,fan=False)

def fg_out(c):
    c.layer()
    body=''.join(f'<g><g filter="url(#wf)">{"".join(F)}</g><g transform="translate(1.8,1.4)" filter="url(#wl)">{"".join(L)}</g></g>' for F,L,h in c.layers)
    from sty import DEFS
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="640" viewBox="0 0 1440 640"><defs>{DEFS}{PAT}</defs>{body}</svg>'

ROOMS={}
def room(rid,wp,dado,draw,fg=None,lamps=((520,120),(1080,120)),title=None,sub=None):
    c=C(); yF=shell(c,wp,dado); c.layer(); exit_door(c,yF); c.layer()
    draw(c,yF); c.layer()
    LAMPS=[]
    for lx,ly in lamps: lamp(c,lx,Y0+ly); LAMPS.append((lx,Y0+ly+10))
    if title: nameplate(c,720,Y0+30,220,title,sub)
    c.layer()
    c.F.append(dimrect(X0,Y0,X0+W,yF+40,'#241a3a',.30))
    save(rid,c.out(1440,640,bg='#2a1d16',extra=PAT+dimdefs(LAMPS,0,0,1440,640,200,160)))
    if fg:
        f=C(); fg(f,yF); save(rid+'_fg',fg_out(f))
    ROOMS[rid]=dict(yF=yF)

def text(c,x,y,t,size=10,weight=700,col=INK,anchor='middle',fam='Libre Baskerville',style='normal'):
    c.F.append(f'<text x="{x}" y="{y}" text-anchor="{anchor}" font-family="{fam}" font-weight="{weight}" font-style="{style}" font-size="{size}" fill="{col}">{t}</text>')

def tea_prop(f,x,y,who):
    if who=='quill':   # a blue tin of China tea and a saucer of lemon slices
        f.shape(rect(x,y-34,26,34),'#34506f',1.8); f.shape(rect(x-2,y-38,30,6),'#c9a03c',1.4); text(f,x+13,y-14,'CHINA',6,col=CREAM)
        f.shape(ell(x+38,y-3,14,4),'#e9f0f2',1.4)
        for k in (-6,2): f.shape(ell(x+38+k,y-6,5,3),'#f3df5a',1.1)
    elif who=='wobbler':   # a huge brown mug and two lumps of sugar
        f.shape(f'M{x} {y}L{x} {y-34}L{x+28} {y-34}L{x+28} {y}Z','#7a4a2a',2); f.line(f'M{x+28} {y-26}q12 2 0 16',2.4,'#7a4a2a'); f.shape(rect(x+2,y-34,24,5),'#4a2a14',1)
        for k in (0,1): f.shape(rect(x+36+k*10,y-8,8,8),'#fbf8f0',1.2)
    elif who=='sprodgkin':  # a heavy mug marked STRONG, a milk jug
        f.shape(f'M{x} {y}L{x+2} {y-32}L{x+26} {y-32}L{x+28} {y}Z','#e9f0f2',2); text(f,x+14,y-14,'STRONG',6.5); f.shape(rect(x+3,y-32,22,5),'#3a2414',1)
        f.shape(f'M{x+36} {y}Q{x+34} {y-14} {x+40} {y-20}L{x+50} {y-20}Q{x+56} {y-14} {x+54} {y}Z','#e9f0f2',1.6)
    elif who=='snagsby':    # a dainty cup, a milk jug, one lump
        f.shape(ell(x+14,y-2,16,4),'#e9f0f2',1.4); f.shape(f'M{x+2} {y-4}Q{x+2} {y-20} {x+14} {y-20}Q{x+26} {y-20} {x+26} {y-4}Z','#f4e8f0',1.6); f.shape(rect(x+4,y-20,20,3),'#c9a06a',1)
        f.shape(f'M{x+36} {y}Q{x+34} {y-12} {x+40} {y-16}L{x+48} {y-16}Q{x+54} {y-12} {x+52} {y}Z','#e9f0f2',1.4); f.shape(rect(x+56,y-7,7,7),'#fbf8f0',1.1)
    elif who=='tuttle':     # a gold watch on its chain
        f.shape(ell(x+18,y-10,12,12),GOLD,2); f.shape(ell(x+18,y-10,8,8),CREAM,1.2); f.line(f'M{x+18} {y-10}v-5M{x+18} {y-10}l4 2',1.2); f.line(f'M{x+30} {y-8}q14 8 24 4',1.4,GOLD)
def personal_prop(f,x,y,who):
    if who=='quill':   # a pressed violet under a glass dome
        f.shape(rect(x,y-6,40,6),'#5a3320',1.6); f.shape(f'M{x+4} {y-6}L{x+4} {y-32}Q{x+20} {y-48} {x+36} {y-32}L{x+36} {y-6}Z','#dfeef4',1.4)
        f.line(f'M{x+20} {y-6}v-18',1.4,SAGE); f.shape(ell(x+20,y-26,6,5),'#7a4a9a',1.2)
    elif who=='wobbler':  # a little model of a toaster
        f.shape(rect(x+4,y-26,34,26),'#8a8a96',2); f.shape(rect(x+10,y-32,8,8),'#c9a06a',1.4); f.shape(rect(x+22,y-32,8,8),'#c9a06a',1.4); f.line(f'M{x+38} {y-14}h6',2)
    elif who=='sprodgkin':  # a small portrait, and seven pennies in a column
        f.shape(rect(x,y-36,26,32),'#5a3320',1.8); f.shape(rect(x+4,y-32,18,24),'#c9b48a',1); f.shape(ell(x+13,y-24,5,6),'#8a7a6a',0)
        for k in range(7): f.shape(ell(x+38,y-3-k*3,7,2.2),'#b87333',1)
    elif who=='snagsby':  # a stern little portrait in an oval frame
        f.shape(ell(x+18,y-20,16,20),GOLD,2); f.shape(ell(x+18,y-20,11,15),'#d8c8b0',1.2); f.shape(ell(x+18,y-24,5,6),'#e8c8b0',1); f.line(f'M{x+14} {y-26}l3 1M{x+22} {y-26}l-3 1',1.4); f.shape(f'M{x+8} {y-10}q10 -8 20 0',('#5a3a4a'),1)
    elif who=='tuttle':   # a tin of dog biscuits
        f.shape(rect(x,y-28,38,28),'#a8392f',2); text(f,x+19,y-12,'BISCUITS',6,col=CREAM)
def wall_prop(c,x,y,who):
    if who=='quill':
        c.shape(rect(x,y,84,96),'#5a3320',2.2); c.shape(rect(x+6,y+6,72,84),'#f3ead0',1.4)
        for k,t in enumerate(['A PLACE','FOR','EVERYTHING','—','AND','EVERYTHING','IN ITS PLACE']): text(c,x+42,y+20+k*11,t,7,col='#8a3a5a')
    elif who=='wobbler':
        c.shape(rect(x,y,96,74),'#dfe8ee',1.8); c.line(f'M{x+20} {y+20}h40v30h-40Z M{x+28} {y+20}v-8M{x+46} {y+20}v-8',1.4,BLU); text(c,x+48,y+64,'TOASTER · 1811',7,col=BLU)
        c.push(f'translate({x+60},{y+38}) rotate(-14)'); c.line('M-30 -9h60v18h-60Z',1.6,RED); text(c,0,4,'REFUSED',10,col=RED); c.pop()
    elif who=='sprodgkin':
        c.shape(rect(x,y,90,44),'#5a3320',2.2); c.shape(rect(x+5,y+5,80,34),'#f3ead0',1.2); text(c,x+45,y+28,'EXACTLY.',13,fam='Cormorant Garamond')
    elif who=='snagsby':
        c.shape(rect(x,y,80,64),'#f6f2e6',1.4); c.line(f'M{x+20} {y+50}l10 -26l10 26M{x+24} {y+38}h12M{x+30} {y+24}v-6',1.6,'#3a3a3a'); c.shape(ell(x+30,y+14,5,5),'#f6f2e6',1.4)
        c.line(f'M{x+50} {y+50}l14 -30',2,'#8a6a3a'); text(c,x+40,y+60,'MR SANGSBY',6.5,fam='Caveat',col='#3a3a3a')
    elif who=='tuttle':
        c.shape(rect(x,y,100,70),'#5a3320',2.2); c.shape(rect(x+6,y+6,88,58),'#f3ead0',1.2); text(c,x+50,y+26,'FORTY YEARS',8); text(c,x+50,y+40,'of faithful service',7,400,style='italic'); text(c,x+50,y+54,'H. Tuttle · 1786–1826',6.5,400)

def office_desk(f,yF,label,sub,who=None):
    desk(f,535,yF-14,380,118)
    f.layer()
    # papers, tea, a standing brass nameplate, a personal thing, the lamp — all on the desk top
    top=yF-28
    f.shape(rect(545,top-16,56,16),'#efe3c8',1.6); f.shape(rect(550,top-26,48,10),'#f3df9c',1.4)
    tea_prop(f,608,top,who)
    f.shape(f'M655 {top}L663 {top-30}L787 {top-30}L795 {top}Z',GOLD,2); f.layer()
    text(f,725,top-15,label,10.5); text(f,725,top-5,sub,8,400)
    personal_prop(f,804,top,who)
    f.shape(f'M868 {top}L868 {top-34}Q868 {top-48} 884 {top-48}Q900 {top-48} 900 {top-34}L900 {top}Z','#2f5a3a',2.2); f.shape(rect(877,top-64,14,16),GOLD,1.6)

from props import *
from props import text as ptext

def d_quill(c,yF):
    rug(c,330,yF+40,540,50)
    card_cabinet(c,300,yF,180,270,ajar=2)
    clock(c,820,Y0+96)
    paper_pile(c,486,yF+10,5,46,seed=11); loose_papers(c,330,yF+34,4,seed=4,spread=140)
    frame_pic(c,880,Y0+170,60,76,2)
    ptext(c,390,yF-282,'A — Z',10)
def d_wobbler(c,yF):
    rug(c,330,yF+40,540,50)
    for i,(x,y) in enumerate([(300,yF-370),(410,yF-336)]):
        c.shape(rect(x,y,96,70),'#dfe8ee',1.8); c.line(f'M{x+10} {y+50}l20 -30l20 20l16 -12l20 18',1.4,BLU); c.ink(ell(x+48,y-2,3,3),RED)
    drafting_stuff(c,470,yF+30); model_engine(c,380,yF+34)
    bookcase(c,1000,yF-250,140,230,7)
    paper_pile(c,300,yF+36,4,50,seed=6,tied=True)
def d_pug(c,yF):
    rug(c,330,yF+40,540,50)
    safe(c,330,yF+6,130,170); coin_bags(c,500,yF+30)
    for k in range(4): c.shape(rect(330+k*36,yF-330,28,58),'#c9a03c',1.4); ptext(c,344+k*36,yF-296,['1d','6d','1s','½d'][k],7)
    c.shape(rect(320,yF-340,160,10),BRN,1.8)
    c.shape(rect(780,yF-390,130,150),'#e8dcc0',1.8); ptext(c,845,yF-364,'FEES',12)
    for k,(t,v) in enumerate([('Stamp','3s'),('Licence','4s'),('Statement','2s'),('Fee G/2','2s')]): ptext(c,792,yF-340+k*22,t,11,400,anchor='start'); ptext(c,898,yF-340+k*22,v,11,400,anchor='end')
def d_badger(c,yF):
    rug(c,330,yF+40,540,50)
    pigeonholes(c,300,yF-130,270,230)
    c.shape(rect(300,yF-120,270,12),'#5a3a2a',2)
    mail_sack(c,350,yF+34); mail_sack(c,430,yF+40,'#9a8a6a','INLAND'); scales(c,520,yF-122)
    for k in range(3): c.shape(rect(470+k*10,yF+38-k*16,60,16),'#c4a77a',1.4); c.line(f'M{470+k*10} {yF+30-k*16}h60M{500+k*10} {yF+38-k*16}v-16',1,RED)
def d_hound(c,yF):
    rug(c,300,yF+40,560,52)
    armchair(c,300,yF+20); dog_basket(c,500,yF+36)
    c.shape(rect(320,yF-330,160,10),BRN,2)
    for k in range(6): c.shape(rect(330+k*24,yF-380,20,50),[RED,BLU,'#c9a03c',SAGE,PLUM,RED][k],1.4)
    c.shape(rect(330,yF-240,130,10),BRN,2); c.shape(f'M350 {yF-240}L350 {yF-270}L380 {yF-270}L380 {yF-240}Z','#d8e2e6',1.6)
    c.shape(rect(400,yF-262,30,22),GOLD,1.4)
    fireplace(c,1040,yF,240); frame_pic(c,1110,yF-370,100,90,1)
    coat_stand(c,880,yF-110,hats=False)
def d_office(c,yF):
    rug(c,300,yF+40,580,52)
    # the board of who-signs-what, above the desk
    c.shape(rect(600,yF-400,300,200),'#c79a64',2.4,.25); c.line(f'M594 {yF-406}h312v212h-312Z',6,'#5a3320')
    cards=[(614,yF-388),(720,yF-380),(820,yF-392),(630,yF-300),(740,yF-290),(830,yF-306)]
    for a,b in ((0,1),(1,2),(0,4),(3,4),(4,5),(2,5),(1,4)): c.line(f'M{cards[a][0]+28} {cards[a][1]+18}L{cards[b][0]+28} {cards[b][1]+18}',1.4,RED)
    for x,y in cards: c.shape(rect(x,y,56,38),'#efe3c8',1.4); c.F.append(f'<circle cx="{x+28}" cy="{y+4}" r="3" fill="{RED}"/>'); c.line(f'M{x+8} {y+18}h40M{x+8} {y+26}h30',1,INK)
    c.line(f'M{cards[2][0]+28} {cards[2][1]}L{cards[2][0]+60} {Y0+10}',1.4,RED)    # one string goes upstairs
    clock(c,470,Y0+96)
    c.shape(rect(330,yF-300,120,10),BRN,2); c.shape(rect(338,yF-340,30,40),'#efe3c8',1.4); c.shape(rect(372,yF-336,30,36),'#f3df9c',1.4); c.shape(rect(406,yF-346,36,46),'#e6d3b0',1.4)
    paper_pile(c,330,yF+24,8,56,seed=3,tied=True); paper_pile(c,400,yF+30,5,50,seed=9)
    wastebasket(c,500,yF+36); loose_papers(c,430,yF+40,3,seed=7,spread=60)
def f_office(f,yF):
    desk(f,520,yF-10,300,108)
    f.shape(rect(540,yF-44,90,30),'#6a4a2e',2); f.shape(rect(546,yF-54,78,12),'#efe3c8',1.4); f.shape(rect(548,yF-62,74,10),'#f3df9c',1.4)
    f.F.append(f'<text x="585" y="{yF-22}" text-anchor="middle" font-family="Libre Baskerville" font-weight="700" font-size="10" fill="{CREAM}">IN · OUT</text>')
    f.shape(f'M740 {yF-14}L740 {yF-40}Q740 {yF-52} 754 {yF-52}Q768 {yF-52} 768 {yF-40}L768 {yF-14}Z','#2f5a3a',2.2)
    f.layer(); f.push(f'translate(668,{yF-24}) rotate(-8)'); f.shape(rect(0,-14,44,16),'#f6f0e0',1.4); f.line('M4 -9h30M4 -5h22',.8); f.pop()
def d_waiting(c,yF):
    rug(c,380,yF+46,520,44)
    for bx in (420,900): bench(c,bx,yF+70,300)
    c.shape(rect(620,Y0+80,200,70),CREAM,2.2); c.F.append(f'<text x="720" y="{Y0+110}" text-anchor="middle" font-family="Libre Baskerville" font-weight="700" font-size="14" fill="{INK}">PETITIONERS</text><text x="720" y="{Y0+132}" text-anchor="middle" font-family="Libre Baskerville" font-size="11" fill="{INK}">will kindly wait</text>')
    clock(c,880,Y0+110); frame_pic(c,300,Y0+170,70,90,0)
    wall_ticket(c,400,Y0+180)
    coat_stand(c,230,yF+30); umbrella(c,880,yF+40)
    paper_pile(c,760,yF+44,7,54,seed=12,tied=True); paper_pile(c,820,yF+46,4,40,seed=13)
    cobweb(c,X0+2,Y0+18,1.1,1)
def d_copying(c,yF):
    for k in range(4):
        x=330+k*230
        c.shape(f'M{x} {yF+60}L{x+20} {yF-120}L{x+150} {yF-150}L{x+170} {yF-30}L{x+170} {yF+60}Z','#7a4a2a',2.2,.25)
        c.shape(f'M{x+20} {yF-120}L{x+150} {yF-150}L{x+154} {yF-138}L{x+24} {yF-108}Z','#efe3c8',1.4)
        c.shape(rect(x+120,yF-170,14,14),'#1a1a22',1.4); c.line(f'M{x+128} {yF-170}l10 -30',1.6,'#efe3c8')
        stool(c,x+200,yF+64) if k<3 else None
    c.F.append(f'<path d="M560 {yF+40}q30 -10 50 4q10 10 -20 12q-30 2 -30 -16Z" fill="#1a1a22" opacity=".7"/>')
    loose_papers(c,560,yF+40,6,seed=21,spread=220)
    cobweb(c,X0+2,Y0+18,1.4,1); cobweb(c,920,Y0+18,1,-1)
    c.shape(rect(600,Y0+90,150,80),CREAM,2); c.F.append(f'<text x="675" y="{Y0+126}" text-anchor="middle" font-family="Libre Baskerville" font-style="italic" font-size="13" fill="{INK}">Fair copies</text><text x="675" y="{Y0+148}" text-anchor="middle" font-family="Libre Baskerville" font-style="italic" font-size="13" fill="{INK}">only. 1819.</text>')
def d_tea(c,yF):
    rug(c,320,yF+40,320,46)
    stove(c,700,yF,180,150); kettle(c,790,yF-162); coal_scuttle(c,920,yF+30)
    # two shelves: teapots on top, cups and tins below
    c.shape(rect(300,yF-320,300,10),BRN,2); c.shape(rect(300,yF-220,300,10),BRN,2)
    for k,(col,s) in enumerate([('#e9f0f2',1),('#34506f',.9),('#c98e7e',1.05),('#f3df9c',.85),('#5f8a4c',.95)]): teapot(c,334+k*58,yF-320,col,s*.9)
    for k in range(4): c.shape(rect(320+k*70,yF-276,40,56),['#34506f','#a8392f','#c9a03c','#e8dcc0'][k],1.4)
    ptext(c,340,yF-246,'Q',11,col=CREAM); ptext(c,410,yF-246,'W',11,col=CREAM); ptext(c,480,yF-246,'S',11); ptext(c,550,yF-246,'Sn',9)
    c.shape(rect(482,yF-268,36,8),'#3a3a3a',1)          # a padlock bar on Sprodgkin's tin
    # a small table with a pot, cups and a milk jug
    c.shape(rect(380,yF-10,240,14),BRN,2); c.shape(rect(396,yF+4,12,70),DBRN,1.6); c.shape(rect(592,yF+4,12,70),DBRN,1.6)
    teapot(c,450,yF-12,'#e9f0f2',.9); cup(c,520,yF-12); cup(c,560,yF-12,'#f4e8f0'); c.shape(f'M590 {yF-12}Q588 {yF-30} 596 {yF-36}L606 {yF-36}Q614 {yF-30} 612 {yF-12}Z','#e9f0f2',1.4)
    for k in range(6): c.shape(f'M{334+k*48} {yF-180}q-2 -18 12 -18h8q14 0 12 18Z' if False else ell(334+k*48,yF-200,0.1,0.1),'none',0)
    c.shape(rect(300,yF-190,120,8),BRN,1.6)
    for k in range(5): c.line(f'M{312+k*22} {yF-182}v12',1.6); cup(c,312+k*22,yF-160,['#e9f0f2','#f3df9c','#c98e7e','#8fadc4','#e9f0f2'][k])
def d_archive(c,yF):
    r=__import__('random').Random(5)
    for x in (300,820):
        c.shape(rect(x,Y0+40,170,yF-Y0-40),'#5a3320',2.4,.2)
        for rr in range(7):
            yy=Y0+56+rr*((yF-Y0-56)/7)
            c.shape(rect(x+6,yy+44,158,6),'#7a4a2a',1.2)
            for bb in range(5):
                tilt=r.choice([0,0,0,8,-10])
                c.push(f'rotate({tilt},{x+16+bb*30},{yy+44})'); c.shape(rect(x+10+bb*30,yy+8,24,36),'#c9b48a' if (rr+bb)%3 else '#b49a6a',1.2); c.pop()
            if rr==3: c.shape(rect(x+40,yy+4,90,10),PAPER[rr%5],1)
    statutes(c,560,yF,210,340)
    lectern(c,665,yF+44)
    ladder(c,800,yF+40,880,Y0+120)
    for k,(x,n,sd) in enumerate([(300,9,1),(372,6,2),(480,7,3),(760,5,4)]): paper_pile(c,x,yF+38+k%2*6,n,54,seed=sd,tied=(k%2==0))
    open_box(c,440,yF+60); crate(c,860,yF+62,70,50,'P–Z')
    loose_papers(c,330,yF+46,9,seed=8,spread=560)
    cobweb(c,X0+2,Y0+18,1.5,1); cobweb(c,780,Y0+18,1,-1)
    hanging_sign(c,385,Y0+30,'A–K',8); hanging_sign(c,905,Y0+30,'P–Z',-10)
def d_wc(c,yF):
    for k,x in enumerate((300,480,1000)):
        c.shape(rect(x,yF-280,170,280),'#8a6a4a',2.4,.2); c.shape(rect(x+10,yF-270,150,260),'#a3b88f',2,.15)
        c.shape(rect(x+112,yF-150,24,12),RED if k==1 else GOLD,1.2); c.F.append(f'<text x="{x+85}" y="{yF-230}" text-anchor="middle" font-family="Libre Baskerville" font-weight="700" font-size="14" fill="{INK}">{k+1}</text>')
    ptext(c,565,yF-200,'ENGAGED',8,col=RED)
    sink_mirror(c,690,yF); bucket_mop(c,250,yF+40)
    c.shape(rect(850,yF-270,30,90),'#efe3c8',1.6); c.shape(rect(844,yF-276,42,10),'#8a8a90',1.4)   # roller towel
    c.line(f'M480 {yF+30}l20 10l-6 14',1.2,'#6a5a4a')    # a cracked tile
def d_stationery(c,yF):
    for k,x in enumerate((300,650)):
        c.shape(rect(x,Y0+60,250,yF-Y0-60),'#6a3a22',2.4,.2)
        for rr in range(5):
            yy=Y0+80+rr*72; c.shape(rect(x+10,yy+56,230,8),'#7a4a2a',1.2)
            for s_ in range(4): c.shape(rect(x+16+s_*56,yy+16+(s_%2)*6,46,40-(s_%2)*6),['#efe3c8','#f3df9c','#e6c9c0','#d9e4e0'][(rr+s_+k)%4],1.2)
            c.shape(rect(x+95,yy+2,60,14),CREAM,1); c.F.append(f'<text x="{x+125}" y="{yy+13}" text-anchor="middle" font-family="JetBrains Mono" font-size="9" fill="{INK}">{"PL"[k]}/{rr+1}</text>')
    crate(c,560,yF+50,80,56,'R/3'); crate(c,580,yF-6,60,44,'G/2','#c09a60')
    paper_pile(c,320,yF+44,10,60,seed=14,tied=True); paper_pile(c,390,yF+48,6,56,seed=15)
    stool(c,470,yF+40); ladder(c,860,yF+40,900,Y0+110,10)
    loose_papers(c,560,yF+60,4,seed=16,spread=120)

ROOM_LAMPS={'waiting':((540,120),(1080,120)),'office':((250,130),(1080,120)),'quill':((545,120),(1080,120)),'cashier':((545,96),(1080,120)),
 'copying':((500,120),(960,120)),'tea':((660,110),(1080,120)),'archive':((515,170),(1000,100)),'post':((790,110),(1080,120)),'wc':((862,130),(1180,120)),
 'wobbler':((560,110),(1080,120)),'hound':((545,130),(1080,120)),'stationery':((600,120),(1100,110))}
def R(rid,wp,dado,draw,fg=None,title=None,sub=None): room(rid,wp,dado,draw,fg=fg,lamps=ROOM_LAMPS[rid],title=title,sub=sub)
R('waiting','wpP1','#a6b99c',d_waiting,title='WAITING ROOM',sub='No. 1')
R('office','wpC','#a3b89a',d_office,fg=f_office,title='CLERK, 3RD CLASS',sub='No. 2 · your desk')
R('quill','wpP2','#9db7b0',lambda c,y:(d_quill(c,y),c.layer(),wall_prop(c,600,140,'quill')),fg=lambda f,y:office_desk(f,y,'MISS QUILL','Records','quill'),title='RECORDS',sub='No. 3')
R('cashier','wpS','#b8a89a',lambda c,y:(d_pug(c,y),c.layer(),wall_prop(c,600,160,'sprodgkin')),fg=lambda f,y:office_desk(f,y,'MR SPRODGKIN','Cashier','sprodgkin'),title='CASHIER',sub='No. 4')
R('copying','wpB','#a3b89a',d_copying,title='COPYING ROOM',sub='No. 5')
R('tea','wpP2','#b8a89a',d_tea,title='TEA ROOM',sub='No. 6')
R('archive','wpC','#8d9a86',d_archive,title='ARCHIVE',sub='No. 7')
R('post','wpL','#a9b7a3',lambda c,y:(d_badger(c,y),c.layer(),wall_prop(c,640,150,'snagsby')),fg=lambda f,y:office_desk(f,y,'MR SNAGSBY','Post','snagsby'),title='POST ROOM',sub='No. 8')
R('wc','wpS','#d8d4c8',d_wc,title='W.C.',sub='No. 9')
R('wobbler','wpB','#9db7b0',lambda c,y:(d_wobbler(c,y),c.layer(),wall_prop(c,640,140,'wobbler')),fg=lambda f,y:office_desk(f,y,'MR WOBBLER','Patents','wobbler'),title='PATENTS',sub='No. 10')
R('hound','wpG2','#b8a89a',lambda c,y:(d_hound(c,y),c.layer(),wall_prop(c,600,150,'tuttle')),fg=lambda f,y:office_desk(f,y,'MR TUTTLE','retiring','tuttle'),title='MR TUTTLE',sub='No. 11')
R('stationery','wpC','#a6b99c',d_stationery,title='STATIONERY',sub='No. 12')

# ------------------------------------------------------------ home: one room in Bleeding Heart Yard
def home_base(c,yF):
    # damp patches, a beam, a window onto the Yard at night
    c.F.append(f'<path d="M700 60q40 30 20 80q-30 40 10 90q-60 -10 -70 -80q-6 -60 40 -90Z" fill="#3a2a20" opacity=".18"/>')
    c.shape(rect(X0,Y0+18,W,26),'#5a3a24',2.2,.3)
    wx,wy,ww,wh=430,110,150,190
    c.shape(rect(wx-12,wy-12,ww+24,wh+24),'#6a4a30',2.4); c.shape(rect(wx,wy,ww,wh),'#1c2238',2)
    c.F.append(f'<circle cx="{wx+110}" cy="{wy+44}" r="16" fill="#efe3b0" opacity=".85"/><rect x="{wx}" y="{wy+wh-70}" width="{ww}" height="70" fill="#3a3a48" opacity=".9"/>')
    for k in range(4): c.fill(rect(wx+10+k*36,wy+wh-90-k%2*20,22,90+k%2*20),'#141824')
    c.fill(rect(wx,wy+60,ww,60),'#d8d4c8',.12)
    c.line(f'M{wx+ww/2} {wy}V{wy+wh}M{wx} {wy+wh/2}H{wx+ww}',4,'#6a4a30')
    c.shape(f'M{wx-20} {wy-16}Q{wx+10} {wy+90} {wx-4} {wy+wh+10}L{wx-26} {wy+wh+10}Z','#8a5a5a',1.6,.25)
    c.shape(f'M{wx+ww+20} {wy-16}Q{wx+ww-10} {wy+90} {wx+ww+4} {wy+wh+10}L{wx+ww+26} {wy+wh+10}Z','#8a5a5a',1.6,.25)
    c.shape(rect(wx-16,wy+wh+12,ww+32,10),'#6a4a30',1.8)
    # the range: a small black grate in a brick surround, a mantel with a clock and a candlestick
    c.shape(rect(150,yF-230,200,230),'#9a5a44',2.4,.3); c.shape(rect(136,yF-246,228,18),'#5a3a24',2.2)
    c.shape(f'M190 {yF}V{yF-140}Q250 {yF-170} 310 {yF-140}V{yF}Z','#1a1410',2.2)
    c.shape(rect(204,yF-70,92,40),'#2a2a2e',1.8); c.line(f'M204 {yF-60}h92M204 {yF-48}h92M204 {yF-36}h92',1.2,'#5a5a5e')
    c.shape(ell(170,yF-262,14,16),'#efe3c8',1.6); c.line(f'M170 {yF-262}v-9M170 {yF-262}l6 3',1.2)
    c.shape(rect(318,yF-276,10,30),'#efe3c8',1.2); c.shape(rect(312,yF-248,22,4),GOLD,1)
    # a washing line with small clothes
    c.line(f'M{X0} {Y0+90}Q500 {Y0+120} 960 {Y0+86}',1.2,'#6a5a4a')
    for x,w_,h_,col in ((620,40,52,'#efe3c8'),(680,30,40,'#b0503a'),(730,36,46,'#7a6a8a'),(790,28,30,'#efe3c8')):
        yy=Y0+108+ (x-500)*-0.02; c.shape(rect(x,yy,w_,h_),col,1.4)
    # the bed in the corner, a chair, the door to the stairs
    c.shape(rect(740,yF-90,200,70),'#7a5a3a',2.2,.25); c.shape(rect(740,yF-150,14,150),'#5a3a24',2); c.shape(rect(926,yF-130,14,130),'#5a3a24',2)
    c.shape(rect(752,yF-110,176,30),'#d8d0b8',1.6); c.shape(rect(752,yF-104,176,40),'#8a6a7a',1.6,.2)
    c.shape(ell(782,yF-116,22,9),'#efe6cf',1.4)
    chair_back(c,650,yF+20,'#6a4a2e')
    c.shape(rect(1000,yF-240,110,240),'#6a4a30',2.4,.2)
    c.shape(rect(X0,yF,W,8),'#3a2a1e',1)
    loose_papers(c,360,yF+50,2,seed=30,spread=40)
def home_table(f,yF):
    f.shape(rect(456,yF+26,14,60),'#5a3a24',1.8); f.shape(rect(670,yF+26,14,60),'#5a3a24',1.8)
    f.shape(rect(440,yF-30,260,16),'#8a6a42',2.2,.2); f.shape(rect(456,yF-14,14,100),'#5a3a24',1.8); f.shape(rect(670,yF-14,14,100),'#5a3a24',1.8); f.shape(rect(450,yF-24,240,6),'#efe3c8',.8)
    f.push('translate(0,-40)')
    f.shape(rect(450,yF+16,240,6),'#efe3c8',.8)
    f.shape(rect(556,yF-18,10,28),'#f6f0e0',1.2); f.F.append(f'<ellipse cx="561" cy="{yF-24}" rx="5" ry="8" fill="#f3b23a"/><ellipse cx="561" cy="{yF-20}" rx="40" ry="30" fill="#f6dd7c" opacity=".18"/>')
    f.shape(rect(548,yF+6,26,6),GOLD,1); f.pop()
def home_fire(f,yF):
    f.F.append(f'<ellipse cx="250" cy="{yF-50}" rx="90" ry="60" fill="#f0922c" opacity=".35"/>')
    for k,h in enumerate((40,56,44)):
        x=224+k*26; y=yF-34
        f.shape(f'M{x-14} {y}Q{x-18} {y-h*.5} {x-2} {y-h}Q{x} {y-h*.55} {x+6} {y-h*.7}Q{x+16} {y-h*.35} {x+12} {y}Z','#f0922c',1.2)
        f.fill(f'M{x-7} {y}Q{x-8} {y-h*.35} {x} {y-h*.6}Q{x+6} {y-h*.3} {x+5} {y}Z','#f9d65a')
def home_coal(f,yF,full):
    x,y=380,yF+40
    if full:
        for k in range(7): f.shape(ell(x-16+k*6,y-34-(k%2)*5,6,5),'#1a1a1e',1)
    f.shape(f'M{x-22} {y}L{x-26} {y-34}L{x+22} {y-34}L{x+30} {y-14}L{x+22} {y}Z','#2a2a30',2); f.line(f'M{x-20} {y-34}q20 -20 40 0',2)
def home_supper(f,yF):
    f.push('translate(0,-40)')
    for x in (480,540,600,650): f.shape(ell(x,yF+8,18,4),'#e9f0f2',1.2)
    f.shape(f'M500 {yF+6}q4 -22 30 -22q26 0 30 22Z','#c8964e',1.6); f.line('M512 %d l6 -10M526 %d l6 -12M540 %d l4 -10'%(yF-4,yF-6,yF-4),1,'#8a5a2a')
    f.shape(rect(600,yF-6,26,12),'#efe3c8',1.2); teapot(f,640,yF+8,'#8fadc4',.7); f.pop()
def home_bare(f,yF):
    f.push('translate(0,-40)')
    for x in (480,540,600,650): f.shape(ell(x,yF+8,18,4),'#e9f0f2',1.2)
    f.shape(f'M532 {yF+6}q2 -8 10 -8q8 0 10 8Z','#c8964e',1.2); f.pop()
def home_loaf(f,yF):
    f.shape(f'M820 {yF+60}q4 -30 40 -30q36 0 40 30Z','#c8964e',1.8); f.shape(rect(812,yF+56,96,8),'#efe3c8',1)
    for k in (0,1): f.shape(ell(930+k*14,yF+60,6,2),'#c9a03c',1)
def home_med(f,yF):
    f.shape(f'M272 {yF-246}v-20h-6v-10h18v10h-6v20Z','#3a6a8a',1.4); f.shape(rect(266,yF-262,18,8),'#efe3c8',.8)
def home_sick(f,yF):
    f.shape(ell(782,yF-118,16,14),SKIN,1.6); f.shape(f'M766 {yF-124}q16 -16 32 0',  '#3a4a5a',1.2)
    f.shape(rect(770,yF-136,26,8),'#efe3c8',1.2)                # a wet cloth on his forehead
    f.line('M776 %d l3 2M788 %d l-3 2'%(yF-114,yF-114),1.2); f.line('M778 %d q4 2 8 0'%(yF-106),1)
    f.shape(rect(752,yF-106,176,42),'#8a6a7a',1.6,.2)
def home_toy(f,yF):
    x,y=230,yF-246
    f.shape(rect(x-14,y-6,28,6),'#6a4a2e',1.2); f.shape(rect(x-10,y-20,10,14),'#b87333',1.2); f.shape(ell(x+8,y-12,6,6),GOLD,1.2); f.line(f'M{x-5} {y-20}v-6',2)
def home_broom(f,yF):
    f.line(f'M990 {yF+40}L1010 {yF-200}',3.4,'#6a4a2e'); f.shape(f'M978 {yF+40}h26l4 22h-34Z','#b89a5a',1.4)
def home():
    c=C(); yF=shell(c,'wpR2','#6a5a48'); c.layer(); home_base(c,yF); c.layer()
    LAMPS=[(561,yF-30),(250,yF-60)]
    c.F.append(dimrect(X0,Y0,X0+W,yF+110,'#141024',.5))
    save('home',c.out(1440,640,bg='#2a1d16',extra=PAT+dimdefs(LAMPS,0,0,1440,640,230,190)))
    for nm,fn in (('table',home_table),('fire',home_fire),('coalfull',lambda f,y:home_coal(f,y,True)),('coalempty',lambda f,y:home_coal(f,y,False)),('supper',home_supper),('bare',home_bare),
                  ('loaf',home_loaf),('med',home_med),('sick',home_sick),('toy',home_toy),('broom',home_broom)):
        f=C(); fn(f,yF); save(f'home_{nm}_fg',fg_out(f))
home()

# ------------------------------------------------------------ the street: the Office from outside, on a foggy morning
def street():
    import random
    r=random.Random(3); c=C()
    c.F.append('<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9c3b2"/><stop offset="1" stop-color="#e8dcc0"/></linearGradient></defs>')
    c.F.append('<rect x="0" y="0" width="1440" height="640" fill="url(#sky)"/>')
    # distant roofs in the fog
    for k in range(9): x=k*170-40; h=r.randint(140,240); c.fill(f'M{x} 420V{420-h}h{60}v-30h20v30h{80}V420Z','#a8a090',.6)
    c.fill('M0 300h1440v140H0Z','#e8dcc0',.35)
    # the building: brick, stone quoins, a frieze with the name
    X0,X1,TOP=150,1290,40
    c.shape(rect(X0,TOP,X1-X0,520-TOP),'#9a5a44',2.6,.15)
    for y in range(TOP+18,520,22):
        for x in range(X0+(0 if (y//22)%2 else 22),X1-44,44): c.line(f'M{x} {y}h40',.5,'#6a3a28')
    for x in (X0,X1-40):
        for y in range(TOP,520,40): c.shape(rect(x if x<X1-40 else x,y,40,34),'#d8ccb0',1.2)
    c.shape(rect(X0-20,TOP-14,X1-X0+40,30),'#d8ccb0',2.2); c.shape(rect(X0+180,TOP+22,X1-X0-360,44),'#e6dcc4',2)
    c.F.append(f'<text x="720" y="{TOP+54}" text-anchor="middle" font-family="Cormorant Garamond" font-weight="700" font-size="30" letter-spacing="8" fill="#3a2a20">CIRCUMLOCUTION OFFICE</text>')
    # windows: two floors, one with a face at it
    for row,y in enumerate((128,300)):
        for k,x in enumerate((210,340,470,860,990,1120)):
            c.shape(rect(x-8,y-14,116,12),'#d8ccb0',1.6); c.shape(rect(x,y,100,120 if row==0 else 140),'#2a2a34',2.2)
            c.line(f'M{x+50} {y}V{y+(120 if row==0 else 140)}M{x} {y+42}h100M{x} {y+84}h100',3,'#e8e0cc')
            c.fill(rect(x+4,y+4,40,38),'#f3e0a0',.25 if (row+k)%3 else .55)
            c.shape(rect(x-6,y+(120 if row==0 else 140),112,10),'#d8ccb0',1.6)
    c.shape(ell(1020,166,12,14),'#efe3c8',1.2); c.shape(f'M1008 156q12-16 24 0Z','#1a1410',1)    # somebody watching
    # the door: steps, columns, a fanlight, a brass plate
    c.shape(rect(600,520,240,16),'#bfb49a',1.8); c.shape(rect(620,504,200,16),'#cfc4aa',1.8)
    for x in (612,800): c.shape(rect(x,250,28,254),'#e6dcc4',2,.15); c.shape(rect(x-6,240,40,14),'#d8ccb0',1.6)
    c.shape(rect(600,224,240,20),'#d8ccb0',2)
    c.shape('M650 504V320Q720 250 790 320V504Z','#2f4a3a',2.6,.2)
    c.shape('M660 320Q720 262 780 320Z','#f3e0a0',1.8); c.line('M720 270V320M690 300L720 320M750 300L720 320',1.4,'#6a5a3a')
    c.line('M720 330V504',2,'#1a2a20'); c.shape(ell(706,420,5,5),GOLD,1.2); c.shape(ell(734,420,5,5),GOLD,1.2)
    c.shape(rect(846,380,58,40),GOLD,1.8); c.F.append('<text x="875" y="396" text-anchor="middle" font-family="Libre Baskerville" font-size="7" font-weight="700" fill="#3a2a20">CIRCUM-</text><text x="875" y="406" text-anchor="middle" font-family="Libre Baskerville" font-size="7" font-weight="700" fill="#3a2a20">LOCUTION</text><text x="875" y="415" text-anchor="middle" font-family="Libre Baskerville" font-size="6" fill="#3a2a20">Hours: 10–4 (approx.)</text>')
    # the porter's window
    c.shape(rect(520,400,60,60),'#2a2a34',2); c.fill(rect(524,404,52,52),'#f3e0a0',.5); c.shape(ell(550,440,10,11),'#e8c8a8',1.2); c.shape('M538 432q12-14 24 0Z','#3a3a4a',1)
    # railings, a lamp-post, the pavement and the road
    for x in range(160,1290,18):
        if 590<x<850: continue
        c.line(f'M{x} 520V470',2.2,'#1a1a1e'); c.shape(f'M{x-3} 470l3-8l3 8Z','#1a1a1e',1)
    c.line('M160 478H590M850 478H1290',2.4,'#1a1a1e')
    c.shape(rect(0,520,1440,60),'#b8ae98',1.6)
    for x in range(0,1440,90): c.line(f'M{x} 520l-14 60',.8,'#8a8070')
    c.shape(rect(0,580,1440,60),'#6a6458',1.6)
    for k in range(70): x=r.randint(0,1440); y=r.randint(590,636); c.shape(ell(x,y,9,4),'#7a7466',.6)
    c.line('M1360 580V250',6,'#1a1a1e'); c.shape('M1336 250h48l-8-40h-32Z','#2a2a2e',2); c.F.append('<rect x="1346" y="214" width="28" height="32" fill="#f3d86a" opacity=".55"/>')
    c.shape(rect(1340,575,40,10),'#1a1a1e',1)
    # fog, low and thick
    c.F.append('<rect x="0" y="0" width="1440" height="640" fill="#e8dcc0" opacity=".12"/><ellipse cx="300" cy="560" rx="500" ry="60" fill="#f3ece0" opacity=".35"/><ellipse cx="1200" cy="590" rx="460" ry="50" fill="#f3ece0" opacity=".3"/>')
    save('street', c.out(1440,640,bg='#c9c3b2',extra=PAT))
street()
for i in range(4): face(i); face_fg(i)

# ------------------------------------------------------------ characters
kinds=['you','hound','quill','wobbler','pug','badger','barnacle','doyce','amy','nicholas','jo','wife','son','girl']
import book2
CHJ={k:{m:book2.markup(k,m) for m in ('idle','walk','talk')} for k in kinds}
CHJ['you']['hide']=book2.markup('you','hide')
NECK={k:(book2.CAST[k]['neck'][1] if k in book2.CAST else -212) for k in kinds}
from sty import DEFS
os.makedirs(os.path.dirname(OUT)+'/../game/assets',exist_ok=True)
open(os.path.dirname(OUT)+'/../game/assets/chars.js','w').write('window.CHARS='+json.dumps(CHJ)+';\nwindow.CHAR_NECK='+json.dumps(NECK)+';\nwindow.CHAR_DEFS='+json.dumps(book2.HATCH+'<pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><path d="M0 2.5H5" stroke="#2a1d16" stroke-width=".9" opacity=".55"/></pattern>')+';\n')
json.dump({'rooms':ROOMS,'B':B,'doors':DOORS,'niche':NICHE},open(OUT+'/layout.json','w'))
print('ok',len(ROOMS))
