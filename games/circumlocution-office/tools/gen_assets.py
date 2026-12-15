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

def face_fg(i):
    f=C(); landmark(f,FACES[i]['land'])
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

def d_quill(c,yF):
    for i in range(3):
        x=960+i*120; c.shape(rect(x,yF-250,104,250),'#6a3a22',2.4,.25)
        for r in range(5):
            for k in range(3): c.shape(rect(x+8+k*32,yF-242+r*48,26,38),'#c79a64',1.4); c.ink(ell(x+21+k*32,yF-222+r*48,2,2),GOLD)
    noticeboard(c,330,yF-340,150,118); clock(c,560,Y0+90)
def d_wobbler(c,yF):
    for i,(x,y) in enumerate([(330,yF-360),(450,yF-330),(990,yF-380),(1130,yF-350),(1250,yF-380)]):
        c.shape(rect(x,y,96,70),'#dfe8ee',1.8); c.line(f'M{x+10} {y+50}l20 -30l20 20l16 -12l20 18',1.4,BLU); c.ink(ell(x+48,y-2,3,3),RED)
    bookcase(c,1000,yF-250,140,230,7)
def d_pug(c,yF):
    c.shape(rect(1020,yF-230,160,230),'#3d4a52',2.6,.3); c.shape(ell(1100,yF-130,26,26),'#8a8a80',2); c.line(f'M1100 {yF-130}l14 -10',2.4); c.shape(rect(1160,yF-140,10,30),GOLD,1.4)
    for k in range(4): c.shape(rect(330+k*38,yF-330,30,60),'#c9a03c',1.4)
    c.shape(rect(320,yF-340,170,10),BRN,1.8); clock(c,560,Y0+90)
    c.shape(rect(1240,yF-360,120,150),'#e8dcc0',1.8); c.F.append(f'<text x="1300" y="{yF-325}" text-anchor="middle" font-family="Libre Baskerville" font-weight="700" font-size="12" fill="{INK}">FEES</text>')
    for k,(t,v) in enumerate([('Stamp','3s'),('Licence','4s'),('Statement','2s'),('Fee G/2','2s')]): c.F.append(f'<text x="1252" y="{yF-300+k*22}" font-family="Libre Baskerville" font-size="11" fill="{INK}">{t}</text><text x="1350" y="{yF-300+k*22}" text-anchor="end" font-family="Libre Baskerville" font-size="11" fill="{INK}">{v}</text>')
def d_badger(c,yF):
    c.shape(rect(960,yF-360,360,320),'#6a3a22',2.6,.2)
    for r in range(6):
        for k in range(8):
            c.shape(rect(972+k*43,yF-350+r*50,37,42),'#3a2418',1.2)
            if (r*3+k)%4: c.shape(rect(976+k*43,yF-332+r*50,29,20),CREAM,1)
    noticeboard(c,330,yF-340,150,118)
    c.shape(rect(330,yF-100,140,100),'#7a5a3a',2.2,.3); c.shape(rect(320,yF-112,160,14),'#5a3a2a',2)
def d_hound(c,yF):
    c.shape(rect(1040,yF-240,240,240),'#9a8a7a',2.6,.2); c.shape(rect(1080,yF-150,160,150),'#2a1a12',2.2); c.F.append(f'<ellipse cx="1160" cy="{yF-30}" rx="56" ry="24" fill="#f0922c" opacity=".7"/>')
    c.shape(rect(1020,yF-262,280,24),'#7a6a5a',2.2); frame_pic(c,1110,yF-370,100,90,1)
    c.shape(rect(330,yF-300,150,10),BRN,2);
    for k in range(5): c.shape(rect(340+k*26,yF-350,20,50),[RED,BLU,'#c9a03c',SAGE,PLUM][k],1.4)
    c.shape(rect(330,yF-200,130,10),BRN,2)
    c.shape(f'M350 {yF-200}L350 {yF-230}L380 {yF-230}L380 {yF-200}Z','#d8e2e6',1.6)
    c.shape(rect(330,yF-100,160,100),'#8a3a3a',2.4,.25); c.shape(rect(330,yF-150,40,150),'#8a3a3a',2.4,.25)
def d_office(c,yF):
    # the clerk's own desk with in-tray and the relationship board
    c.shape(rect(820,yF-360,420,250),'#c79a64',2.4,.25); c.shape(rect(812,yF-368,436,266),'none',0); c.line(f'M812 {yF-368}h436v266h-436Z',6,'#5a3320')
    cards=[(850,yF-340),(980,yF-330),(1110,yF-345),(870,yF-230),(1000,yF-220),(1140,yF-235)]
    for a,b in ((0,1),(1,2),(0,4),(3,4),(4,5),(2,5),(1,4)): c.line(f'M{cards[a][0]+40} {cards[a][1]+24}L{cards[b][0]+40} {cards[b][1]+24}',1.4,RED)
    for x,y in cards: c.shape(rect(x,y,80,50),'#efe3c8',1.4); c.F.append(f'<circle cx="{x+40}" cy="{y+4}" r="3.4" fill="{RED}"/>'); c.line(f'M{x+10} {y+22}h60M{x+10} {y+32}h44',1,INK)
    clock(c,520,Y0+90)
    c.shape(rect(340,yF-300,110,10),BRN,2); c.shape(rect(350,yF-340,30,40),'#efe3c8',1.4); c.shape(rect(384,yF-336,30,36),'#f3df9c',1.4)
def f_office(f,yF):
    desk(f,520,yF-10,300,108)
    f.shape(rect(540,yF-44,90,30),'#6a4a2e',2); f.shape(rect(546,yF-54,78,12),'#efe3c8',1.4); f.shape(rect(548,yF-62,74,10),'#f3df9c',1.4)
    f.F.append(f'<text x="585" y="{yF-22}" text-anchor="middle" font-family="Libre Baskerville" font-weight="700" font-size="10" fill="{CREAM}">IN · OUT</text>')
    f.shape(f'M740 {yF-14}L740 {yF-40}Q740 {yF-52} 754 {yF-52}Q768 {yF-52} 768 {yF-40}L768 {yF-14}Z','#2f5a3a',2.2)
    f.layer(); f.push(f'translate(668,{yF-24}) rotate(-8)'); f.shape(rect(0,-14,44,16),'#f6f0e0',1.4); f.line('M4 -9h30M4 -5h22',.8); f.pop()
def d_waiting(c,yF):
    for bx in (420,900): bench(c,bx,yF+70,300)
    c.shape(rect(620,Y0+80,200,70),CREAM,2.2); c.F.append(f'<text x="720" y="{Y0+110}" text-anchor="middle" font-family="Libre Baskerville" font-weight="700" font-size="14" fill="{INK}">PETITIONERS</text><text x="720" y="{Y0+132}" text-anchor="middle" font-family="Libre Baskerville" font-size="11" fill="{INK}">will kindly wait</text>')
    clock(c,1240,Y0+110); frame_pic(c,330,Y0+150,70,90,0)
    for k in range(3): c.shape(ell(1240+k*36,yF-20,12,4),'#00000033',0)
def d_copying(c,yF):
    for k in range(4):
        x=380+k*230
        c.shape(f'M{x} {yF+60}L{x+20} {yF-120}L{x+150} {yF-150}L{x+170} {yF-30}L{x+170} {yF+60}Z','#7a4a2a',2.2,.25)
        c.shape(f'M{x+20} {yF-120}L{x+150} {yF-150}L{x+154} {yF-138}L{x+24} {yF-108}Z','#efe3c8',1.4)
        c.shape(rect(x+120,yF-170,14,14),'#1a1a22',1.4); c.line(f'M{x+128} {yF-170}l10 -30',1.6,'#efe3c8')
    c.shape(rect(1150,Y0+90,150,90),CREAM,2); c.F.append(f'<text x="1225" y="{Y0+130}" text-anchor="middle" font-family="Libre Baskerville" font-style="italic" font-size="13" fill="{INK}">Fair copies</text><text x="1225" y="{Y0+152}" text-anchor="middle" font-family="Libre Baskerville" font-style="italic" font-size="13" fill="{INK}">only.</text>')
def d_tea(c,yF):
    c.shape(rect(940,yF-150,260,150),'#4a4a50',2.6,.3); c.shape(rect(930,yF-160,280,16),'#2a2a30',2); c.shape(rect(980,yF-110,180,80),'#1a1a1e',2)
    c.F.append(f'<ellipse cx="1070" cy="{yF-60}" rx="60" ry="22" fill="#f0922c" opacity=".55"/>')
    c.shape(f'M1010 {yF-162}Q1010 {yF-200} 1040 {yF-200}Q1070 {yF-200} 1070 {yF-162}Z','#6a6a70',2); c.line(f'M1070 {yF-180}l24 -10',3,'#6a6a70')
    c.shape(rect(330,yF-310,300,10),BRN,2); c.shape(rect(330,yF-230,300,10),BRN,2)
    for k in range(6): c.shape(f'M{344+k*48} {yF-310}q0 -26 16 -26q16 0 16 26Z',['#e9f0f2','#f3df9c','#e9f0f2','#c98e7e','#e9f0f2','#8fadc4'][k],1.4)
    for k in range(4): c.shape(rect(350+k*70,yF-276,40,46),['#a8392f','#34506f','#c9a03c','#5f8a4c'][k],1.4)
    c.shape(rect(560,yF-10,240,14),BRN,2); c.shape(rect(580,yF+4,12,70),DBRN,1.6); c.shape(rect(768,yF+4,12,70),DBRN,1.6)
def d_archive(c,yF):
    for k in range(6):
        x=330+k*170; c.shape(rect(x,Y0+40,150,yF-Y0-40),'#5a3320',2.4,.2)
        for r in range(7):
            yy=Y0+56+r*((yF-Y0-56)/7)
            c.shape(rect(x+6,yy+44,138,6),'#7a4a2a',1.2)
            for b in range(4): c.shape(rect(x+10+b*34,yy+8,28,36),'#c9b48a' if (k+r+b)%3 else '#b49a6a',1.2)
    c.line(f'M1230 {yF+60}L1290 {Y0+60}M1270 {yF+60}L1330 {Y0+60}',3,BRN)
    for k in range(9): c.line(f'M{1236+k*6} {yF+40-k*48}h44',2.4,BRN)
def d_wc(c,yF):
    for k in range(3):
        x=480+k*220; c.shape(rect(x,yF-280,180,280),'#8a6a4a',2.4,.2); c.shape(rect(x+10,yF-270,160,260),'#a3b88f',2,.15)
        c.shape(rect(x+120,yF-150,24,12),GOLD,1.2); c.F.append(f'<text x="{x+90}" y="{yF-230}" text-anchor="middle" font-family="Libre Baskerville" font-weight="700" font-size="14" fill="{INK}">{k+1}</text>')
    c.shape(rect(1180,yF-100,140,30),'#e9f0f2',2); c.shape(rect(1236,yF-70,28,70),'#e9f0f2',2); c.shape(f'M1200 {yF-270}h100v120h-100Z','#d8e2e6',2.2)
def d_stationery(c,yF):
    for k in range(3):
        x=420+k*300; c.shape(rect(x,Y0+60,260,yF-Y0-60),'#6a3a22',2.4,.2)
        for r in range(5):
            yy=Y0+80+r*72; c.shape(rect(x+10,yy+56,240,8),'#7a4a2a',1.2)
            for s in range(4): c.shape(rect(x+18+s*58,yy+16+(s%2)*6,48,40-(s%2)*6),['#efe3c8','#f3df9c','#e6c9c0','#d9e4e0'][(r+s+k)%4],1.2)
            c.shape(rect(x+100,yy+2,60,14),CREAM,1); c.F.append(f'<text x="{x+130}" y="{yy+13}" text-anchor="middle" font-family="JetBrains Mono" font-size="9" fill="{INK}">{"PRGL"[k%4]}/{r+1}</text>')

room('waiting','wpP1','#a6b99c',d_waiting,title='WAITING ROOM',sub='No. 1')
room('office','wpC','#a3b89a',d_office,fg=f_office,title='CLERK, 3RD CLASS',sub='No. 2 · your desk')
room('quill','wpP2','#9db7b0',lambda c,y:(d_quill(c,y),c.layer(),wall_prop(c,600,140,'quill')),fg=lambda f,y:office_desk(f,y,'MISS QUILL','Records','quill'),title='RECORDS',sub='No. 3')
room('cashier','wpS','#b8a89a',lambda c,y:(d_pug(c,y),c.layer(),wall_prop(c,600,160,'sprodgkin')),fg=lambda f,y:office_desk(f,y,'MR SPRODGKIN','Cashier','sprodgkin'),title='CASHIER',sub='No. 4')
room('copying','wpB','#a3b89a',d_copying,title='COPYING ROOM',sub='No. 5')
room('tea','wpP2','#b8a89a',d_tea,title='TEA ROOM',sub='No. 6')
room('archive','wpC','#8d9a86',d_archive,lamps=((560,100),(1000,100)),title='ARCHIVE',sub='No. 7')
room('post','wpL','#a9b7a3',lambda c,y:(d_badger(c,y),c.layer(),wall_prop(c,610,150,'snagsby')),fg=lambda f,y:office_desk(f,y,'MR SNAGSBY','Post','snagsby'),title='POST ROOM',sub='No. 8')
room('wc','wpS','#d8d4c8',d_wc,title='W.C.',sub='No. 9')
room('wobbler','wpB','#9db7b0',lambda c,y:(d_wobbler(c,y),c.layer(),wall_prop(c,590,140,'wobbler')),fg=lambda f,y:office_desk(f,y,'MR WOBBLER','Patents','wobbler'),title='PATENTS',sub='No. 10')
room('hound','wpG2','#b8a89a',lambda c,y:(d_hound(c,y),c.layer(),wall_prop(c,600,150,'tuttle')),fg=lambda f,y:office_desk(f,y,'MR TUTTLE','retiring','tuttle'),title='MR TUTTLE',sub='No. 11')
room('stationery','wpC','#a6b99c',d_stationery,lamps=((560,110),(1000,110)),title='STATIONERY',sub='No. 12')
for i in range(4): face(i); face_fg(i)

# ------------------------------------------------------------ characters
kinds=['you','hound','quill','wobbler','pug','badger','barnacle','doyce','amy','nicholas','jo']
import book2
CHJ={k:{m:book2.markup(k,m) for m in ('idle','walk','talk')} for k in kinds}
CHJ['you']['hide']=book2.markup('you','hide')
NECK={k:(book2.CAST[k]['neck'][1] if k in book2.CAST else -212) for k in kinds}
from sty import DEFS
os.makedirs(os.path.dirname(OUT)+'/../game/assets',exist_ok=True)
open(os.path.dirname(OUT)+'/../game/assets/chars.js','w').write('window.CHARS='+json.dumps(CHJ)+';\nwindow.CHAR_NECK='+json.dumps(NECK)+';\nwindow.CHAR_DEFS='+json.dumps(book2.HATCH+'<pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><path d="M0 2.5H5" stroke="#2a1d16" stroke-width=".9" opacity=".55"/></pattern>')+';\n')
json.dump({'rooms':ROOMS,'B':B,'doors':DOORS,'niche':NICHE},open(OUT+'/layout.json','w'))
print('ok',len(ROOMS))
