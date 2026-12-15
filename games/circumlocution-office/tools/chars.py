from sty import *
SM='<animateTransform attributeName="transform" type="{t}" values="{v}" dur="{d}s" begin="{b}s" repeatCount="indefinite" calcMode="spline" keySplines="{k}"/>'
def A_rot(vals,dur,cx,cy,begin=0):
    v=';'.join(f'{a} {cx} {cy}' for a in vals); k=';'.join(['.42 0 .58 1']*(len(vals)-1))
    return SM.format(t='rotate',v=v,d=dur,b=begin,k=k)
def A_tr(vals,dur,begin=0):
    v=';'.join(f'{x} {y}' for x,y in vals); k=';'.join(['.42 0 .58 1']*(len(vals)-1))
    return SM.format(t='translate',v=v,d=dur,b=begin,k=k)
def wrap(c,anim=''): c.F.append(f'<g>{anim}')
def endw(c): c.F.append('</g>')
def legs(c,trou,spread=11,shoe=DBRN,hide=False):
    T=c.T
    for i,sx in enumerate((-1,1)):
        x=sx*spread; an=''
        if c.mode=='walk': an=A_rot([16*sx,-16*sx,16*sx],T,x,-50)
        wrap(c,an)
        c.gbegin()
        c.shape(f'M{x-7} -50L{x+7} -50L{x+6} -12L{x-6} -12Z',trou,2)
        c.shape(f'M{x-8} -13L{x+8} -13Q{x+17} -8 {x+15} 0L{x-13} 0Q{x-14} -8 {x-8} -13Z',shoe,2)
        c.gend(); endw(c)
def torso(c,coat,vest,tails=True,w=21,belly=0,collar=True,buttons=True):
    b=belly
    d=f'M{-w} -106Q{-w-6-b} -82 {-w-2-b} -48'+(f'L{-w-10} -34L-9 -42L9 -42L{w+10} -34' if tails else f'L{-w-6} -34L{w+6} -34')+f'L{w+2+b} -48Q{w+6+b} -82 {w} -106Q0 -114 {-w} -106Z'
    c.shape(d,coat,2.4,.22)
    c.shape(f'M-9 -108L0 -58L9 -108Q0 -112 -9 -108Z',vest,1.8)
    if buttons:
        for y in (-92,-80,-68): c.ink(ell(0,y,1.6,1.6))
    if collar: c.shape('M-9 -110L-2 -102L-12 -100Z',CREAM,1.4); c.shape('M9 -110L2 -102L12 -100Z',CREAM,1.4)
def arm(c,coat,side,pose,hand=SKIN,prop=None,gest=False):
    x=side*20; an=''
    T=c.T
    if c.mode=='walk' and pose=='down': an=A_rot([-18*side,18*side,-18*side],T,x,-102)
    if c.mode=='talk' and gest: an=A_rot([0,-22,-4,-26,-10,0],1.9,x,-102)
    if c.mode=='idle' and pose=='down': an=A_rot([0,2,0],3.2,x,-102)
    wrap(c,an)
    c.gbegin()
    if pose=='down':
        c.shape(f'M{x} -102Q{x+side*13} -80 {x+side*10} -56L{x+side*2} -56Q{x} -78 {x-side*3} -96Z',coat,2.2)
        c.shape(ell(x+side*7,-52,6,6),hand,1.8)
    elif pose=='up':
        c.shape(f'M{x} -102Q{x+side*20} -96 {x+side*24} -122L{x+side*16} -124Q{x+side*12} -106 {x-side*3} -92Z',coat,2.2)
        c.shape(ell(x+side*21,-128,6,6),hand,1.8)
    elif pose=='fwd':
        c.shape(f'M{x} -102Q{x+side*22} -90 {x+side*34} -80L{x+side*31} -72Q{x+side*16} -76 {x-side*3} -92Z',coat,2.2)
        c.shape(ell(x+side*36,-76,6,6),hand,1.8)
    c.gend()
    if prop: prop()
    endw(c)
def hb(c,pivot=-108):
    an=''
    if c.mode=='talk': an=A_rot([0,-3,1.5,-2.5,2,0],1.3,0,pivot)
    elif c.mode=='walk': an=A_rot([0,1.5,0,-1.5,0],c.T,0,pivot)
    elif c.mode=='idle': an=A_rot([0,1.2,0,-1.2,0],4.5,0,pivot)
    wrap(c,an)
def he(c): endw(c)
def head_human(c,cy=-138,skin=SKIN,hair='#3a2a20',mus=True,cheek=True,r=26,mouth='flat',lid=.42,brow=5):
    c.gbegin()
    c.shape(ell(0,cy,r,r+2),skin,2.4,.12)
    c.shape(ell(-r+2,cy+2,5,7),skin,1.8); c.shape(ell(r-2,cy+2,5,7),skin,1.8)
    c.gend()
    if cheek:   # perfectly round painted cheeks, like a doll
        for sx in (-1,1): c.ink(ell(sx*14,cy+9,4.6,4.6),'#d9564a')
    for sx in (-1,1):
        eye(c,sx*9,cy-3,lid=lid,skin=skin,dx=-sx*.8)
        c.line(f'M{sx*17} {cy-16}Q{sx*10} {cy-14} {sx*3} {cy-9-brow*.4+brow}',2.8)
    c.line(f'M-3 {cy+3}Q0 {cy+7} 3 {cy+3}',2)
    if mus: c.shape(f'M-16 {cy+11}Q-8 {cy+6} 0 {cy+10}Q8 {cy+6} 16 {cy+11}Q8 {cy+16} 0 {cy+13}Q-8 {cy+16} -16 {cy+11}Z',hair,1.8)
    elif mouth=='down': c.line(f'M-6 {cy+17}Q0 {cy+13} 6 {cy+17}',2)
    elif mouth=='grin': grin(c,0,cy+14,9)
    else: c.line(f'M-6 {cy+14}Q0 {cy+17} 6 {cy+14}',2)
def bowler(c,cy=-138):
    c.gbegin()
    c.shape(f'M-23 {cy-14}Q-24 {cy-44} 0 {cy-44}Q24 {cy-44} 23 {cy-14}Z','#3a2a20',2.4,.25)
    c.shape(f'M-34 {cy-14}Q0 {cy-8} 34 {cy-14}Q30 {cy-22} 0 {cy-20}Q-30 {cy-22} -34 {cy-14}Z','#3a2a20',2.4)
    c.gend(); c.shape(rect(-23,cy-22,46,5),RED,1.4)

def eye(c,x,y,rx=5.2,ry=5.6,lid=.45,skin=SKIN,pup=1.9,dx=0,bag='#7a4a62',sc=CREAM,bagw=1.4):
    """tired, unfocused eye: pinprick pupil sitting low, heavy lid, bag"""
    c.shape(ell(x,y,rx,ry),sc,1.4)
    c.ink(ell(x+dx,y+ry*.35,pup,pup))
    yl=y-ry+2*ry*lid
    c.shape(f'M{x-rx-1.2} {yl}Q{x} {yl+2.4} {x+rx+1.2} {yl}L{x+rx+1.2} {y-ry-3}Q{x} {y-ry-5} {x-rx-1.2} {y-ry-3}Z',skin,0)
    c.line(f'M{x-rx-1.2} {yl}Q{x} {yl+2.4} {x+rx+1.2} {yl}',1.9)
    c.line(f'M{x-rx} {y+ry+2.2}Q{x} {y+ry+6.5} {x+rx} {y+ry+2.2}',bagw,bag)
def grin(c,x,y,w=10,col=CREAM,pointy=False):
    """a fixed, too-wide smile with small even teeth (or sharp ones)"""
    c.shape(f'M{x-w} {y}Q{x} {y+w*.62} {x+w} {y}Q{x} {y+w*.18} {x-w} {y}Z',col,1.5)
    if pointy:
        n=5
        for i in range(n):
            t=(i+.5)/n*2-1; tx=x+t*w; ty=y+w*.09*(1-t*t)+.2
            c.shape(f'M{tx-w/n*.9} {ty-.3}L{tx} {ty+w*.34}L{tx+w/n*.9} {ty-.3}Z','#f4efe2',.8)
    else:
        for i in range(-2,3): c.line(f'M{x+i*w/3} {y+w*.12-abs(i)*.4}l0 {w*.22}',.8)
    c.line(f'M{x-w} {y}l-2 -2.5M{x+w} {y}l2 -2.5',1.5)
def tag(c,x,y,rot=8,col=CREAM):
    """a numbered file tag tied on with string"""
    c.line(f'M{x-3} {y-9}Q{x} {y-4} {x} {y}',1,'#6a5a48')
    c.push(f'translate({x},{y}) rotate({rot})')
    c.shape('M-6 0h12v16h-12Z',col,1.5); c.ink(ell(0,3,1.3,1.3),'#6a5a48')
    c.line('M-3.5 8h7M-3.5 12h5',.9); c.pop()
def stamp(c,x,y,r=7,rot=-12):
    """a faded red ink stamp on the cloth"""
    c.push(f'translate({x},{y}) rotate({rot})')
    c.line(ell(0,0,r,r),1.6,'#a2271f'); c.line(ell(0,0,r-3,r-3),.9,'#a2271f'); c.line(f'M{-r+2} 0h{2*r-4}',.9,'#a2271f'); c.pop()
def barn(c,x,y,k=3):
    for i in range(k):
        bx=x+i*6-(k-1)*3; by=y-(i%2)*3; h=5+(i%2)*2
        c.shape(f'M{bx-4} {by}L{bx-2} {by-h}L{bx+2} {by-h}L{bx+4} {by}Z','#cfc6ad',1.2)
        c.ink(ell(bx,by-h,1.8,.8),'#3a3226')
# ---------------- characters (vivid costume, front view)
def char_you(c):
    legs(c,'#2f2f45'); torso(c,'#1b448f','#c9352a',w=19)
    arm(c,'#1b448f',-1,'down'); arm(c,'#1b448f',1,'down',prop=lambda: (c.shape('M2 -60h30v22h-30Z','#8a5a2b',2.2,.3),c.ink(ell(17,-52,2.4,2.4),GOLD)) and None)
    c.line('M-8 -108L20 -64',2); tag(c,-13,-90)
    hb(c); head_human(c); bowler(c); he(c)
def char_doyce(c):
    legs(c,'#4a3f36'); torso(c,'#ad5516','#efe3c8',w=19)
    arm(c,'#ad5516',-1,'down')
    def roll(): c.push('translate(36,-76) rotate(-34)'); c.shape('M-4 -3h8v-52h-8Z','#efe3c8',2); c.pop()
    arm(c,'#ad5516',1,'fwd',prop=roll,gest=True)
    tag(c,-12,-88,-6); stamp(c,10,-76,6)
    hb(c); head_human(c,skin='#e8b08e',mus=False,mouth='down',lid=.18,cheek=False,brow=0)
    c.shape(ell(0,-133,5.5,5),'#d58f70',1.6)   # round, ruddy nose
    for sx in (-1,1):
        c.shape(ell(sx*25,-146,8,11),'#e4dfd2',2); c.shape(ell(sx*27,-160,6,7),'#e4dfd2',1.8)   # white side tufts, bald crown
        c.shape(f'M{sx*3} -146Q{sx*10} -156 {sx*18} -147Q{sx*11} -149 {sx*3} -146Z','#e4dfd2',1.6)  # bushy brow
    c.shape('M-17 -126Q-23 -102 0 -98Q23 -102 17 -126Q9 -116 0 -118Q-9 -116 -17 -126Z','#e4dfd2',2.2); he(c)
def char_owl(c):
    T=c.T
    wrap(c,A_rot([-2,2,-2],T,0,-50) if c.mode=='walk' else '')
    c.gbegin(); c.shape('M-22 -52L22 -52L36 0L-36 0Z','#8f2275',2.4,.2); c.shape('M-36 -9L36 -9L36 0L-36 0Z','#58173f',1.6)
    c.shape('M-18 -106Q-22 -80 -22 -52L22 -52Q22 -80 18 -106Q0 -114 -18 -106Z','#8f2275',2.4,.2); c.gend()
    c.shape('M-9 -108L0 -64L9 -108Z','#f2d36a',1.8); c.shape('M-14 -108Q0 -100 14 -108L10 -112Q0 -106 -10 -112Z',CREAM,1.6)
    endw(c)
    stamp(c,-8,-84,6.5); tag(c,12,-96,10)
    arm(c,'#8f2275',-1,'down')
    def book(): c.push('translate(40,-86) rotate(-14)'); c.shape('M0 0h20v26h-20Z',RED,2,.2); c.line('M3 8h14M3 14h14',1.4); c.pop()
    arm(c,'#8f2275',1,'fwd',hand='#e0a23a',prop=book,gest=True)
    cy=-142; hb(c)
    c.gbegin()
    for sx in (-1,1): c.shape(f'M{sx*14} {cy-20}L{sx*22} {cy-44}L{sx*4} {cy-26}Z','#6a4a2e',2)
    c.shape(ell(0,cy,31,29),'#8c6a42',2.4,.15); c.gend()
    for (x,y) in [(-22,cy+10),(-18,cy+18),(22,cy+10),(18,cy+18)]: c.line(f'M{x} {y}q{-3 if x<0 else 3} 6 0 10',1.4,'#5a3a1e')
    c.shape(ell(0,cy+2,25,24),'#ecdcb6',1.4)
    for sx in (-1,1):
        c.shape(ell(sx*12,cy-2,12,12),'#f3c94a',2); c.ink(ell(sx*12-sx*.5,cy+2,1.9,1.9))
        c.shape(f'M{sx*12-12} {cy-2}Q{sx*12} {cy+1} {sx*12+12} {cy-2}Q{sx*12+12} {cy-14} {sx*12} {cy-14}Q{sx*12-12} {cy-14} {sx*12-12} {cy-2}Z','#8c6a42',1.6)
        c.line(ell(sx*12,cy-2,15.5,15.5),2.4,GOLD)
        c.line(f'M{sx*12-9} {cy+11}Q{sx*12} {cy+15} {sx*12+9} {cy+11}',1.5,'#5a3a1e')
        c.line(f'M{sx*27} {cy-20}L{sx*3} {cy-8}',3.8,'#3a2414')
    c.line(f'M-3 {cy-2}h6',2.4,GOLD)
    c.shape(f'M-5 {cy+8}L0 {cy+22}L5 {cy+8}Z','#e0a23a',2); he(c)
def char_heron(c):
    legs(c,'#2a2a33',spread=10); torso(c,'#b92d28','#f2d36a',w=17)
    c.line('M-10 -105Q-5 -86 0 -80Q5 -86 10 -105',1.8,'#a77c18'); c.shape('M-4 -80h8v8h-8Z','#e6b730',1.5); c.line('M-2 -80v-3q2 -3 4 0v3',1.4)
    stamp(c,-13,-66,6,10); stamp(c,12,-60,5,-20)
    arm(c,'#b92d28',-1,'down',hand='#d4dde3')
    def coin(): c.push('translate(38,-70)'); c.shape(ell(0,0,10,10),'#e6b730',2); c.line(ell(0,0,5,5),1.4); c.pop()
    arm(c,'#b92d28',1,'fwd',hand='#d4dde3',prop=coin,gest=True)
    hb(c,-110)
    c.gbegin()
    c.shape('M-6 -108C-18 -130 8 -140 -2 -166L10 -168C22 -140 -8 -128 6 -108Z','#d4dde3',2.2,.12)
    cy=-176
    c.shape(ell(2,cy,15,12),'#d4dde3',2.2)
    c.shape(f'M10 {cy-6}L58 {cy+4}L10 {cy+5}Z','#e6b730',2)
    c.gend()
    c.shape(f'M-10 {cy-8}Q-30 {cy-16} -44 {cy-6}Q-24 {cy-2} -10 {cy+2}Z','#1b1f26',1.6)
    c.line(f'M12 {cy+1}L54 {cy+3}',1.2)
    c.shape(ell(5,cy-3,5.2,4.6),'#f4f1e8',1.3); c.ink(ell(6,cy-1.5,1.5,1.6))
    c.shape(f'M-0.8 {cy-3}Q5 {cy-1} 10.8 {cy-3}Q10.8 {cy-9.5} 5 {cy-9.5}Q-0.8 {cy-9.5} -0.8 {cy-3}Z','#d4dde3',1.3)
    c.line(f'M0 {cy+3}Q5 {cy+6} 10 {cy+3}',1.3,'#6a6a88'); c.shape(f'M-2 {cy-12}L12 {cy-4}L12 {cy-8}L-1 {cy-15}Z','#1b1f26',1)
    c.shape(f'M-8 {cy-10}Q2 {cy-22} 14 {cy-10}Q4 {cy-12} -8 {cy-10}Z','#1b1f26',1.6); he(c)
def char_mole(c):
    legs(c,'#2c333a',spread=10); torso(c,'#cf9014','#27633d',w=21,belly=3)
    tag(c,-14,-90,10); stamp(c,10,-72,6.5)
    arm(c,'#cf9014',-1,'down',hand=PINK)
    def pen():
        c.push('translate(46,-138) rotate(-8)'); c.shape('M-3 0h6v-17h-6Z','#6a4a2e',1.6); c.shape(ell(0,-19,5.5,5.5),'#6a4a2e',1.6); c.shape('M-8 0h16v6h-16Z',RED,1.6); c.pop()
    arm(c,'#cf9014',1,'up',hand=PINK,prop=pen,gest=True)
    cy=-136; hb(c)
    c.gbegin()
    c.shape(ell(0,cy,28,25),'#4d4c59',2.4,.2)
    c.shape(f'M10 {cy-4}Q40 {cy-2} 52 {cy+8}Q32 {cy+14} 10 {cy+12}Z','#4d4c59',2.2)
    c.shape(ell(51,cy+9,6,5),PINK,1.8)
    c.shape(ell(-28,cy+2,5,9),'#4d4c59',1.8)
    c.gend()
    for k in (-2,3): c.line(f'M36 {cy+k+8}l22 {k*3-4}',1)
    for ex in (-6,10): c.shape(ell(ex,cy-5,4.4,4.4),CREAM,1.5); c.ink(ell(ex+.5,cy-3.5,1.5,1.5))
    c.shape(f'M-29 {cy-12}Q-4 {cy-40} 26 {cy-14}L26 {cy-9}Q-4 {cy-30} -29 {cy-6}Z','#2f8a52',2.2)
    grin(c,27,cy+11,11,pointy=True); c.line(f'M-12 {cy-8}L1 {cy-4}M16 {cy-4}L4 {cy-8}',2.2); he(c)
def char_hound(c):
    legs(c,'#3a3228'); torso(c,'#17736f','#efe3c8',w=19,belly=1)
    c.line('M8 -106Q22 -96 16 -74Q12 -62 18 -56',1.6,'#8a2a2a'); c.shape(ell(18,-54,3.4,3.4),'#c9a24a',1.4); tag(c,-6,-96,-8)
    arm(c,'#17736f',-1,'down',hand='#c58a4b'); arm(c,'#17736f',1,'down',hand='#c58a4b')
    cy=-136; hb(c)
    c.gbegin()
    c.shape(f'M-26 {cy-6}Q-42 {cy+6} -34 {cy+36}Q-22 {cy+38} -18 {cy+10}Z','#8a5a2b',2.2)
    c.shape(ell(0,cy,27,25),'#c58a4b',2.4,.15)
    c.shape(f'M8 {cy-2}Q40 {cy-6} 54 {cy+6}Q56 {cy+14} 46 {cy+16}L8 {cy+18}Z','#e3bc84',2.2)
    c.shape(ell(54,cy+6,6,5),'#1a1208',1.6)
    c.gend()
    c.shape(ell(6,cy-6,5.2,4.8),'#f4f1e8',1.3); c.ink(ell(6.5,cy-4.2,1.6,1.7))
    c.shape(f'M0.8 {cy-6}Q6 {cy-3.5} 11.2 {cy-6}Q11.2 {cy-12} 6 {cy-12}Q0.8 {cy-12} 0.8 {cy-6}Z','#c58a4b',1.3)
    c.line(f'M0.4 {cy-1.5}Q6 {cy+3} 12 {cy-1.5}',1.8,'#a2403a'); c.line(f'M-2 {cy+2}Q6 {cy+8} 14 {cy+2}',1.2,'#7a4a3a')
    c.line(f'M20 {cy+3}q10 3 22 0',1.4); he(c)
def char_goose(c):
    legs(c,'#17161a',spread=9); torso(c,'#17161a','#d8d2c0',w=17)
    c.shape('M-17 -104Q-30 -80 -14 -56L-6 -62Q-16 -82 -8 -100Z','#17161a',2); barn(c,-14,-96,3); barn(c,12,-70,2); barn(c,-6,-50,2); stamp(c,10,-92,5,-8)
    hb(c,-108); cy=-170
    c.gbegin()
    c.shape('M-6 -108C-4 -126 4 -138 -2 -160L10 -160C16 -138 8 -126 6 -108Z','#17161a',2.2)
    c.shape(ell(2,cy,15,13),'#17161a',2.2); c.shape(f'M14 {cy}L34 {cy+3}L14 {cy+6}Z','#17161a',1.8)
    c.gend()
    c.shape(ell(8,cy+2,10,8),'#f4f1e8',1.6)
    c.ink(ell(8,cy-4,2.4,2.6),'#f4f1e8'); c.ink(ell(8.4,cy-4,.9,1)); c.line(f'M-1 {cy-10}L15 {cy-3}',3.2,'#f4f1e8'); c.line(f'M-1 {cy-10}L15 {cy-3}',1.2)
    c.gbegin()
    c.shape(f'M-10 {cy-12}L-12 {cy-62}L18 {cy-62}L16 {cy-12}Z','#15130f',2.4,.2)
    c.shape(f'M-18 {cy-12}Q3 {cy-6} 22 {cy-12}Q18 {cy-18} 2 {cy-17}Q-14 {cy-18} -18 {cy-12}Z','#15130f',2.2)
    c.gend(); c.shape(rect(-10,cy-24,26,5),RED,1.4); barn(c,-4,cy-14,2); barn(c,10,cy-40,3); he(c)
CH={'you':char_you,'doyce':char_doyce,'quill':char_owl,'gaunt':char_heron,'wobbler':char_mole,'hound':char_hound,'barnacle':char_goose}
def put(c,kind,x,y,s=1,flip=1,mode='idle',travel=None,phase=0):
    """travel=(x0,x1,seconds) walks back and forth, turning at the ends"""
    c.layer(); c.single=True; c.mode=mode; c.T=.7
    c.F.append(f'<ellipse cx="{x}" cy="{y}" rx="{34*s}" ry="{6*s}" fill="#2a1d16" opacity=".18"/>')
    if travel:
        x0,x1,dur=travel
        tv=f'{x0-x} 0;{x1-x} 0;{x1-x} 0;{x0-x} 0;{x0-x} 0'
        c.F.append(f'<g><animateTransform attributeName="transform" type="translate" values="{tv}" keyTimes="0;.45;.5;.95;1" dur="{dur*2}s" repeatCount="indefinite"/>')
        c.F.append(f'<g transform="translate({x},{y})"><g><animateTransform attributeName="transform" type="scale" values="1 1;1 1;-1 1;-1 1;1 1" keyTimes="0;.499;.5;.949;.95" calcMode="discrete" dur="{dur*2}s" repeatCount="indefinite"/>')
        body_open=f'<g transform="scale({s*flip},{s})">'
    else:
        c.F.append(f'<g transform="translate({x},{y})">'); body_open=f'<g transform="scale({s*flip},{s})">'
    c.F.append(body_open)
    bob=''
    if mode=='walk': bob=A_tr([(0,0),(0,-4),(0,0),(0,-4),(0,0)],c.T)+''
    if mode=='idle': bob=A_tr([(0,0),(0,-1.5),(0,0)],3.2)
    sway=A_rot([-2.4,2.4,-2.4],c.T,0,0) if mode=='walk' else ''
    c.F.append(f'<g>{sway}<g>{bob}')
    CH[kind](c)
    c.F.append('</g></g></g>')
    c.F.append('</g></g></g>' if travel else '</g>')
    c.single=False; c.mode='idle'; c.layer()
