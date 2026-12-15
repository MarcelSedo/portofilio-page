from chars import *
import sty
EXTRA='''<pattern id="wpG" width="46" height="56" patternUnits="userSpaceOnUse"><rect width="46" height="56" fill="#9bad86"/><path d="M23 6Q34 16 23 28Q12 16 23 6ZM23 32Q31 40 23 52Q15 40 23 32Z" fill="#d6b45a" opacity=".85"/><path d="M0 0L46 56M46 0L0 56" stroke="#7f926b" stroke-width="1" opacity=".5"/></pattern>
<pattern id="wpR" width="46" height="56" patternUnits="userSpaceOnUse"><rect width="46" height="56" fill="#c9a08a"/><circle cx="23" cy="16" r="9" fill="#a8392f" opacity=".6"/><circle cx="23" cy="42" r="5" fill="#efe3c8" opacity=".7"/><path d="M23 25V34" stroke="#7a2a22" stroke-width="2"/></pattern>
<pattern id="wpB" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#e8dcb4"/><path d="M20 6V34M12 14L20 6L28 14" stroke="#34506f" stroke-width="2" fill="none" opacity=".8"/><circle cx="20" cy="30" r="3" fill="#a8392f" opacity=".7"/></pattern>
<pattern id="tile" width="48" height="24" patternUnits="userSpaceOnUse"><rect width="48" height="24" fill="#efe3c8"/><rect width="24" height="24" fill="#a8392f"/><path d="M12 3L21 12L12 21L3 12Z" fill="#efe3c8"/><path d="M36 3L45 12L36 21L27 12Z" fill="#34506f"/></pattern>
<pattern id="brick" width="34" height="16" patternUnits="userSpaceOnUse"><rect width="34" height="16" fill="#a8523a"/><path d="M0 8H34M0 0H34M17 8V16M0 0V8" stroke="#5a2a1c" stroke-width="2"/></pattern>
<pattern id="slate" width="30" height="14" patternUnits="userSpaceOnUse"><rect width="30" height="14" fill="#566679"/><path d="M0 14Q15 6 30 14M0 7H30" stroke="#2f3d4d" stroke-width="1.6" fill="none"/></pattern>
<pattern id="plank" width="80" height="26" patternUnits="userSpaceOnUse"><rect width="80" height="26" fill="#b98a52"/><path d="M0 0H80M20 0V13M60 13V26M0 13H80" stroke="#6a4724" stroke-width="2"/></pattern>'''
def door(c,x,top,w,h,col,num,plate,fan=True,ajar=False):
    # frame
    c.shape(rect(x-w/2-10,top-10,w+20,h+10),CREAM,2.4)
    if fan: c.shape(f'M{x-w/2} {top-4}A{w/2} {w/2} 0 0 1 {x+w/2} {top-4}Z','#f3df9c',2.2); c.line(f'M{x} {top-4}V{top-4-w/2}M{x-w/4} {top-4}L{x-w/4*1.3} {top-4-w/2*.7}M{x+w/4} {top-4}L{x+w/4*1.3} {top-4-w/2*.7}',1.4)
    if ajar:
        c.shape(rect(x-w/2,top,w,h),'#fff0b0',2.2); c.shape(f'M{x-w/2} {top}L{x-w/2+w*.35} {top+10}L{x-w/2+w*.35} {top+h-6}L{x-w/2} {top+h}Z',col,2.2,.2)
    else:
        c.shape(rect(x-w/2,top,w,h),col,2.4,.18)
        pw=w/2-18
        c.shape(rect(x-w/2+12,top+54,pw,50),'#00000022',1.6); c.shape(rect(x+6,top+54,pw,50),'#00000022',1.6)
        c.shape(rect(x-w/2+12,top+114,w-24,h-114-14),'#00000022',1.6)
        c.shape(ell(x+w/2-14,top+h*.55,6,6),GOLD,1.8)
    # number plate: sits on the wall above the frame (or fanlight)
    nw=max(44,7.4*len(num)+14); ny=top-12-(w/2+6 if fan else 0)-22
    c.shape(rect(x-nw/2,ny,nw,22),GOLD,1.8)
    c.F.append(f'<text x="{x}" y="{ny+15}" text-anchor="middle" font-family="Libre Baskerville,serif" font-weight="700" font-size="14" fill="{INK}">{num}</text>')
    if plate and not ajar:
        px=x; py=top+12; pw2=80
        c.shape(rect(px-pw2/2,py,pw2,32),'#d9b95a',1.6)
        for sx in (-1,1): c.ink(ell(px+sx*(pw2/2-5),py+5,1.2,1.2),'#6a4a1a'); c.ink(ell(px+sx*(pw2/2-5),py+27,1.2,1.2),'#6a4a1a')
        c.F.append(f'<text x="{px}" y="{py+14}" text-anchor="middle" font-family="Libre Baskerville,serif" font-weight="700" font-size="9" fill="{INK}">{plate[0]}</text><text x="{px}" y="{py+25}" text-anchor="middle" font-family="Libre Baskerville,serif" font-size="8" fill="{INK}">{plate[1]}</text>')
def lamp(c,x,y,glow=1):
    """wall sconce: brass plate screwed to the wall, scrolled arms, glass globe"""
    c.F.append(f'<ellipse cx="{x}" cy="{y+4}" rx="70" ry="62" fill="#f6dd7c" opacity=".16"/>')
    c.shape(rect(x-8,y+22,16,22),GOLD,1.8); c.ink(ell(x,y+27,1.3,1.3),'#6a4a1a'); c.ink(ell(x,y+39,1.3,1.3),'#6a4a1a')
    c.line(f'M{x} {y+34}Q{x-18} {y+34} {x-15} {y+18}',2.6,BRN); c.line(f'M{x} {y+34}Q{x+18} {y+34} {x+15} {y+18}',2.6,BRN)
    c.shape(f'M{x-12} {y+12}Q{x-18} {y-8} {x} {y-14}Q{x+18} {y-8} {x+12} {y+12}Z','#fff3c0',2)
    c.shape(f'M{x-3} {y+8}Q{x-8} {y-4} {x} {y-9}Q{x+8} {y-4} {x+3} {y+8}Z','#f0922c',1.2)
    c.shape(rect(x-9,y+12,18,7),GOLD,1.6)
def dimdefs(lamps,x0,y0,x1,y1,rx=190,ry=160):
    holes=''.join(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="url(#lgrad)"/>' for x,y in lamps)
    return (f'<radialGradient id="lgrad"><stop offset="0" stop-color="#000"/><stop offset=".4" stop-color="#000" stop-opacity=".9"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>'
            f'<mask id="dim" maskUnits="userSpaceOnUse" x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}"><rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" fill="#fff"/>{holes}</mask>')
def dimrect(x0,y0,x1,y1,col='#241a3a',op=.5):
    return f'<rect x="{x0}" y="{y0}" width="{x1-x0}" height="{y1-y0}" fill="{col}" opacity="{op}" mask="url(#dim)"/>'
def frame_pic(c,x,y,w,h,kind=0):
    c.shape(rect(x,y,w,h),GOLD,2.4); c.shape(rect(x+7,y+7,w-14,h-14),[ '#cfd8c0','#d9c38a','#b9c7d6'][kind%3],1.6)
    if kind%3==0: c.fill(f'M{x+7} {y+h-7}L{x+w*.4} {y+h*.5}L{x+w*.6} {y+h*.7}L{x+w-7} {y+h*.4}L{x+w-7} {y+h-7}Z',SAGE); c.fill(ell(x+w*.7,y+h*.3,8,8),OCH)
    if kind%3==1: c.fill(ell(x+w/2,y+h/2,w*.28,h*.34),'#8c3a2e'); c.fill(ell(x+w/2,y+h/2,w*.16,h*.2),'#efe3c8')
    if kind%3==2: c.fill(f'M{x+7} {y+h*.6}Q{x+w*.3} {y+h*.5} {x+w*.5} {y+h*.62}Q{x+w*.7} {y+h*.74} {x+w-7} {y+h*.58}L{x+w-7} {y+h-7}L{x+7} {y+h-7}Z',BLU); c.fill(f'M{x+w*.45} {y+h*.62}L{x+w*.55} {y+h*.4}L{x+w*.65} {y+h*.62}Z','#efe3c8')
def plant(c,x,y,s=1,stand=True):
    c.push(f'translate({x},{y}) scale({s})')
    if stand: c.shape('M-14 -70h28v70h-28Z','#6a4a2e',2.2); c.shape('M-20 -72h40v8h-40Z',BRN,2)
    y0=-72 if stand else 0
    c.shape(f'M-18 {y0-34}L18 {y0-34}L12 {y0}L-12 {y0}Z','#b0583c',2.2,.25); c.shape(f'M-20 {y0-40}h40v8h-40Z','#c4694a',2)
    for a,l in ((-40,54),(-15,64),(10,60),(35,50),(0,74)):
        c.shape(f'M0 {y0-40}Q{-14+a*.6} {y0-40-l*.5} {a*1.2} {y0-40-l}Q{14+a*.6} {y0-40-l*.5} 0 {y0-40}Z','#5f8a4c',2,.25)
    c.pop()
def umbrella_stand(c,x,y,s=1):
    c.push(f'translate({x},{y}) scale({s})'); 
    c.shape('M-18 -60L18 -60L14 0L-14 0Z',TEAL,2.2,.25); c.line('M-17 -40h34M-15 -20h30',1.6)
    for ax,ang,col in ((-8,-12,'#2a2a33'),(4,6,RED),(0,-2,'#2a2a33')):
        c.shape(f'M{ax} -60L{ax+ang*2} -110',INK,2) if False else c.line(f'M{ax} -60L{ax+ang} -118',3.4,INK)
        c.shape(f'M{ax+ang-4} -118Q{ax+ang} -126 {ax+ang+4} -118Z',GOLD,1.4)
    c.pop()
def bench(c,x,y,w=150):
    c.shape(rect(x,y-44,w,10),BRN,2.2); c.shape(rect(x+8,y-34,10,34),DBRN,2); c.shape(rect(x+w-18,y-34,10,34),DBRN,2); c.shape(rect(x,y-52,w,8),'#7a2a22',2.2,.2)
def hats_pegs(c,x,y,n=5):
    c.shape(rect(x,y,n*32+12,10),BRN,2.2)
    for i in range(n):
        px=x+16+i*32; c.shape(ell(px,y+12,3,3),GOLD,1.2)
        if i%2==0: c.shape(f'M{px-11} {y+14}Q{px} {y+4} {px+11} {y+14}L{px+9} {y+30}Q{px} {y+34} {px-9} {y+30}Z',['#2c2724',BLU,'#6a4a2e'][i%3],2,.2)
        elif i%3==1: c.shape(f'M{px-3} {y+12}L{px-3} {y+50}L{px+3} {y+50}L{px+3} {y+12}Z','#6a5646',2)
