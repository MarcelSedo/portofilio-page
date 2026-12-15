"""New characters for the demo plus an exporter that turns any character into
plain SVG markup (no filters) for the browser."""
from chars import *
import chars as _ch

def char_pug(c):  # Mr Sprodgkin, cashier
    legs(c,'#2c2a30',spread=11); torso(c,'#5b2f7a','#e9d27a',w=22,belly=4)
    stamp(c,-12,-70,6); tag(c,12,-98,8)
    arm(c,'#5b2f7a',-1,'down',hand='#d8b98c')
    def coin(): c.push('translate(36,-82)'); c.shape(ell(0,0,8,8),'#e6b730',1.8); c.line(ell(0,0,4,4),1.2); c.pop()
    arm(c,'#5b2f7a',1,'fwd',hand='#d8b98c',prop=coin,gest=True)
    cy=-136; hb(c)
    c.gbegin()
    for sx in (-1,1): c.shape(f'M{sx*18} {cy-18}Q{sx*36} {cy-20} {sx*32} {cy+4}Q{sx*24} {cy-6} {sx*14} {cy-10}Z','#3a2a22',1.8)
    c.shape(ell(0,cy,29,26),'#d8b98c',2.4,.15)
    c.gend()
    c.shape(f'M-15 {cy+2}Q0 {cy-6} 15 {cy+2}Q18 {cy+20} 0 {cy+22}Q-18 {cy+20} -15 {cy+2}Z','#4a3a30',1.8)
    c.shape(ell(0,cy+4,6,4),'#1a1208',1.4)
    for k in (-1,1): c.line(f'M{k*4} {cy-14}q{k*2} -4 {k*6} -4',1.2)
    c.line(f'M-9 {cy-17}Q0 {cy-21} 9 {cy-17}',1.2)
    for sx in (-1,1):
        c.shape(ell(sx*11,cy-6,5.6,5.6),'#f4f1e8',1.4); c.ink(ell(sx*11+sx*.6,cy-4.4,1.8,1.8))
        c.shape(f'M{sx*11-6} {cy-6}Q{sx*11} {cy-3.6} {sx*11+6} {cy-6}Q{sx*11+6} {cy-12} {sx*11} {cy-12}Q{sx*11-6} {cy-12} {sx*11-6} {cy-6}Z','#d8b98c',1.2)
        c.line(f'M{sx*20} {cy-14}L{sx*5} {cy-10}',2.6)
    c.line(f'M-6 {cy+14}Q0 {cy+11} 6 {cy+14}',1.6,'#f4f1e8')
    c.shape(ell(-11,cy-6,9,9),'none',0) if False else None
    c.line(ell(11,cy-6,8.5,8.5),1.8,GOLD); c.line(f'M19 {cy-6}q8 6 4 22',1,GOLD)
    he(c)

def char_badger(c):  # Mr Snagsby, post room
    legs(c,'#3a3530',spread=11); torso(c,'#2f6d3a','#efe3c8',w=21,belly=2)
    tag(c,-13,-92,-6); stamp(c,11,-74,6,14)
    arm(c,'#2f6d3a',-1,'down',hand='#cfc6b8')
    def letter(): c.push('translate(38,-84) rotate(-12)'); c.shape('M0 0h24v16h-24Z',CREAM,1.6); c.line('M0 0L12 9L24 0',1.2); c.ink(ell(12,10,2.6,2.6),RED); c.pop()
    arm(c,'#2f6d3a',1,'fwd',hand='#cfc6b8',prop=letter,gest=True)
    cy=-138; hb(c)
    c.gbegin()
    for sx in (-1,1): c.shape(ell(sx*20,cy-20,6,6),'#2b2724',1.6)
    c.shape(f'M-26 {cy-6}Q-26 {cy-30} 0 {cy-30}Q26 {cy-30} 26 {cy-6}Q24 {cy+18} 0 {cy+26}Q-24 {cy+18} -26 {cy-6}Z','#f0ece2',2.4,.1)
    c.gend()
    for sx in (-1,1): c.shape(f'M{sx*5} {cy-30}Q{sx*10} {cy-30} {sx*15} {cy-28}Q{sx*14} {cy+6} {sx*5} {cy+22}Q{sx*3} {cy-6} {sx*5} {cy-30}Z','#2b2724',1.4)
    c.shape(ell(0,cy+22,5,4),'#1a1208',1.3)
    for sx in (-1,1):
        c.shape(ell(sx*10,cy-4,4.6,4.4),'#f4f1e8',1.2); c.ink(ell(sx*10-sx*.4,cy-2.6,1.5,1.5))
        c.shape(f'M{sx*10-5} {cy-4}Q{sx*10} {cy-2} {sx*10+5} {cy-4}Q{sx*10+5} {cy-9} {sx*10} {cy-9}Q{sx*10-5} {cy-9} {sx*10-5} {cy-4}Z','#2b2724',1.1)
    grin(c,0,cy+12,7)
    he(c)

def char_amy(c):  # Amy Dorrit, petitioner (human, small)
    c.gbegin()
    c.shape('M-14 -52L14 -52L30 0L-30 0Z','#6a7f9a',2.3,.15)
    c.shape('M-14 -100Q-18 -76 -16 -52L16 -52Q18 -76 14 -100Q0 -106 -14 -100Z','#6a7f9a',2.3,.15)
    c.gend()
    c.shape('M-30 -8L30 -8L30 0L-30 0Z','#4e5f78',1.4)
    c.shape('M-10 -102Q0 -94 10 -102L8 -106Q0 -100 -8 -106Z',CREAM,1.4)
    c.shape('M-12 -86h24v26h-24Z','#efe3c8',1.4); c.line('M-12 -76h24',1)
    arm(c,'#6a7f9a',-1,'down');
    def basket(): c.push('translate(30,-60)'); c.shape('M-10 0h20l-3 12h-14Z','#a8824a',1.6); c.line('M-8 0q8 -12 16 0',1.4); c.pop()
    arm(c,'#6a7f9a',1,'down',prop=basket)
    hb(c,-104); cy=-130
    c.gbegin(); c.shape(ell(0,cy,22,24),SKIN,2.2,.1); c.gend()
    for sx in (-1,1): eye(c,sx*8,cy-2,4.4,4.8,lid=.3); c.line(f'M{sx*3} {cy-11}Q{sx*8} {cy-14} {sx*13} {cy-11}',1.8)
    c.line(f'M-5 {cy+12}Q0 {cy+14} 5 {cy+12}',1.6)
    c.gbegin()
    c.shape(f'M-28 {cy+6}Q-34 {cy-36} 0 {cy-36}Q34 {cy-36} 28 {cy+6}Q22 {cy-20} 0 {cy-22}Q-22 {cy-20} -28 {cy+6}Z','#d9c08a',2.2,.2)
    c.gend()
    c.line(f'M-20 {cy+4}Q-12 {cy+22} -4 {cy+26}M20 {cy+4}Q12 {cy+22} 4 {cy+26}',1.6,'#8c3a5a')
    he(c)

def char_nicholas(c):
    legs(c,'#3a3226'); torso(c,'#7a3b24','#d9c99a',w=18)
    arm(c,'#7a3b24',-1,'down'); arm(c,'#7a3b24',1,'fwd',gest=True)
    c.shape('M-6 -108L0 -96L6 -108Z','#26324a',1.4)
    hb(c); head_human(c,mus=False,mouth='flat',lid=.3,brow=2,cheek=False)
    c.shape('M-26 -146Q-30 -170 -6 -170Q10 -180 22 -164Q30 -156 26 -142Q20 -156 4 -156Q-10 -150 -26 -146Z','#6a3f22',2)
    he(c)

def char_jo(c):
    legs(c,'#5a4e40',spread=9,shoe='#3a3026')
    c.shape('M-18 -104Q-24 -78 -22 -44L-12 -40L-6 -46L2 -40L10 -46L18 -40L22 -46Q22 -78 18 -104Q0 -110 -18 -104Z','#7e7a68',2.2,.3)
    c.line('M-14 -80l6 4M10 -66l6 -4',1.4)
    arm(c,'#7e7a68',-1,'down',hand='#d4b090')
    def broom():
        c.push('translate(30,-60)'); c.line('M0 40L2 -70',3.4,'#6a4a2e'); c.shape('M-8 40h20l6 16h-32Z','#b89a5a',1.6); c.pop()
    arm(c,'#7e7a68',1,'down',hand='#d4b090',prop=broom)
    hb(c,-106); head_human(c,cy=-130,skin='#d8b494',mus=False,mouth='down',lid=.4,cheek=False,r=21,brow=1)
    c.shape('M-22 -138Q-26 -160 0 -158Q24 -160 22 -138Q16 -150 4 -146Q-8 -152 -22 -138Z','#3a2a1c',1.8)
    c.fill(ell(-10,-124,5,3),'#8a7a6a',.5)
    he(c)

CH.update({'pug':char_pug,'badger':char_badger,'amy':char_amy,'nicholas':char_nicholas,'jo':char_jo})

def markup(kind,mode='idle',s=1):
    """plain SVG for one character, feet at (0,0), no filters"""
    c=C(); put(c,kind,0,0,s,1,mode=mode)
    c.layer()
    return ''.join(''.join(F)+''.join(L) for F,L,h in c.layers)

# ------------------------------------------------------------------ the nervous clerk
COAT='#1b448f'; VEST='#c9352a'; TROU='#2f2f45'
def you_svg(mode):
    """mode: idle (nervous, glancing), sneak (tiptoe, crouched), hide (squatting, peeking), talk"""
    c=C(); c.layer(); c.single=True; c.mode='idle'; T=.56
    F=c.F
    F.append('<ellipse cx="0" cy="0" rx="34" ry="6" fill="#2a1d16" opacity=".18"/>')
    crouch={'idle':3,'talk':3,'sneak':11,'hide':26}[mode]
    lean={'idle':2,'talk':1,'sneak':8,'hide':4}[mode]
    # body bob
    bob=''
    if mode=='sneak': bob=A_tr([(0,0),(0,-5),(0,-1),(0,-5),(0,0)],T*2)
    if mode=='idle': bob=A_tr([(0,0),(0,-1.2),(0,0),(0,-.6),(0,0)],2.6)
    if mode=='hide': bob=A_tr([(0,0),(0,-1),(0,0)],1.4)
    F.append(f'<g>{bob}')
    # legs
    for i,sx in enumerate((-1,1)):
        x=sx*10
        an=''
        if mode=='sneak':
            an=A_rot([18*sx,-14*sx,18*sx],T*2,x,-50+crouch)
        wrap(c,an); c.gbegin()
        if mode=='hide':
            c.shape(f'M{x-7} {-50+crouch}Q{x+sx*14} {-30+crouch/2} {x+sx*6} -10L{x-sx*4} -10Q{x+sx*2} {-30+crouch/2} {x+7} {-50+crouch}Z',TROU,2)
            c.shape(f'M{x-5} -12L{x+7} -10Q{x+16} -5 {x+14} 0L{x-4} 0Q{x-9} -6 {x-5} -12Z',DBRN,2)
        else:
            top=-50+crouch
            c.shape(f'M{x-7} {top}L{x+7} {top}L{x+6} -14L{x-6} -14Z',TROU,2)
            if mode=='sneak': c.shape(f'M{x-6} -19L{x+7} -14Q{x+17} -6 {x+15} 0L{x+1} 0Q{x-8} -8 {x-6} -19Z',DBRN,2)   # on tiptoe: heel up
            else: c.shape(f'M{x-8} -13L{x+8} -13Q{x+17} -8 {x+15} 0L{x-13} 0Q{x-14} -8 {x-8} -13Z',DBRN,2)
        c.gend(); endw(c)
    # upper body: lowered and leaning forward
    F.append(f'<g transform="translate(0,{crouch}) rotate({lean},0,-50)">')
    torso(c,COAT,VEST,w=19)
    # back arm swings a little; front arm clutches the satchel to the chest
    sw=A_rot([-10,10,-10],T*2,-20,-102) if mode=='sneak' else A_rot([0,3,0],2.6,-20,-102)
    wrap(c,sw); c.gbegin()
    c.shape('M-20 -102Q-33 -80 -30 -56L-22 -56Q-20 -78 -17 -96Z',COAT,2.2); c.shape(ell(-27,-52,6,6),SKIN,1.8)
    c.gend(); endw(c)
    c.line('M-8 -108L20 -76',2)
    c.shape('M4 -90h30v22h-30Z','#8a5a2b',2.2,.3); c.ink(ell(19,-82,2.4,2.4),GOLD)
    wrap(c,A_rot([0,-4,0],1.1,20,-102) if mode=='sneak' else '')
    c.gbegin(); c.shape('M20 -102Q38 -96 34 -78L26 -76Q28 -90 17 -94Z',COAT,2.2); c.shape(ell(30,-76,6,6),SKIN,1.8); c.gend()
    endw(c)
    tag(c,-13,-90)
    # head: glancing about
    hv={'sneak':A_rot([0,-7,-7,6,6,0],2.2,0,-108),'idle':A_rot([0,0,-5,-5,0,4,4,0],5,0,-108),'hide':A_rot([0,-4,4,0],1.6,0,-108),'talk':A_rot([0,-3,1.5,-2.5,2,0],1.3,0,-108)}[mode]
    wrap(c,hv)
    cy=-138
    c.gbegin(); c.shape(ell(0,cy,26,28),SKIN,2.4,.12); c.shape(ell(-24,cy+2,5,7),SKIN,1.8); c.shape(ell(24,cy+2,5,7),SKIN,1.8); c.gend()
    for sx in (-1,1): c.ink(ell(sx*14,cy+10,4.2,3.4),'#e48a7a')
    # wide, worried eyes whose pupils dart about
    pv={'sneak':[(-3,0),(-3,0),(3,0),(3,0),(-3,0)],'idle':[(0,0),(-3,0),(-3,0),(3,-1),(3,-1),(0,0)],'hide':[(-3,-1),(3,-1),(-3,-1)],'talk':[(0,0),(1,0),(0,0)]}[mode]
    pd={'sneak':2.2,'idle':5,'hide':1.6,'talk':2}[mode]
    for sx in (-1,1):
        c.shape(ell(sx*9,cy-3,6.2,7),CREAM,1.5)
        F.append(f'<g>{A_tr(pv,pd)}')
        c.ink(ell(sx*9,cy-2,2.2,2.4))
        F.append('</g>')
        c.line(f'M{sx*16} {cy-11}Q{sx*10} {cy-17} {sx*3} {cy-19}',2.6)     # brows up in the middle
        c.line(f'M{sx*9-5} {cy+6}Q{sx*9} {cy+8} {sx*9+5} {cy+6}',1.1,'#9a6a5a')
    c.line(f'M-3 {cy+3}Q0 {cy+7} 3 {cy+3}',2)
    c.shape(f'M-13 {cy+12}Q-6 {cy+9} 0 {cy+12}Q6 {cy+9} 13 {cy+12}Q8 {cy+16} 0 {cy+14}Q-8 {cy+16} -13 {cy+12}Z','#3a2a20',1.6)
    c.line(f'M-6 {cy+20}q3 -2.5 6 0q3 2.5 6 0',1.8)                       # a wobbly little mouth
    # a bead of sweat that keeps running down
    F.append(f'<g>{A_tr([(0,0),(1,10),(1,10)],1.8 if mode!="idle" else 3.2)}<animate attributeName="opacity" values="1;1;0" dur="{1.8 if mode!="idle" else 3.2}s" repeatCount="indefinite"/>')
    c.shape(f'M27 {cy-22}Q31 {cy-15} 27 {cy-12}Q23 {cy-15} 27 {cy-22}Z','#bfe0f0',1.3)
    F.append('</g>')
    bowler(c)
    endw(c)
    F.append('</g></g>')
    c.layer()
    return ''.join(''.join(Fl)+''.join(L) for Fl,L,h in c.layers)
