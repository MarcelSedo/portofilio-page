import random,math
INK='#2a1d16'; CREAM='#f0e5c6'; OCH='#d8a43e'; BLU='#34506f'; RED='#a8392f'; SAGE='#8fa27c'; BRN='#7b5a3a'; DBRN='#4a3022'; SKIN='#eac3a0'; PINK='#e39a92'; GRY='#8c8a84'; GOLD='#c9a03c'; PLUM='#6b3f5c'; TEAL='#3f7a74'
class C:
    def __init__(s): s.F=[];s.L=[];s.layers=[];s.single=False;s.grp=None;s.mode='idle';s.T=.7
    def layer(s,halo=False):
        if s.F or s.L: s.layers.append((s.F,s.L,halo)); s.F=[];s.L=[]
    def push(s,t): s.F.append(f'<g transform="{t}">');s.L.append(f'<g transform="{t}">')
    def pop(s): s.F.append('</g>');s.L.append('</g>')
    def fill(s,d,col,op=1): s.F.append(f'<path d="{d}" fill="{col}" opacity="{op}"/>')
    def gbegin(s): s.grp=[]
    def gend(s):
        g=s.grp; s.grp=None
        for d,col,lw,sh in g: s.F.append(f'<path d="{d}" fill="none" stroke="{INK}" stroke-width="{lw*2}" stroke-linecap="round" stroke-linejoin="round"/>')
        for d,col,lw,sh in g:
            s.F.append(f'<path d="{d}" fill="{col}"/>')
            if sh: s.F.append(f'<path d="{d}" fill="url(#hatch)" opacity="{sh}"/>')
    def line(s,d,lw=2.2,col=INK): (s.F if s.single else s.L).append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{lw}" stroke-linecap="round" stroke-linejoin="round"/>')
    def ink(s,d,col=INK): (s.F if s.single else s.L).append(f'<path d="{d}" fill="{col}" stroke="none"/>')
    def shape(s,d,col,lw=2.2,shade=0):
        if s.grp is not None: s.grp.append((d,col,lw,shade)); return
        if s.single:
            s.F.append(f'<path d="{d}" fill="{col}" stroke="{INK}" stroke-width="{lw}" stroke-linecap="round" stroke-linejoin="round"/>')
            if shade: s.F.append(f'<path d="{d}" fill="url(#hatch)" opacity="{shade}"/>')
            return
        s.fill(d,col); 
        if shade: s.F.append(f'<path d="{d}" fill="url(#hatch)" opacity="{shade}"/>')
        s.line(d,lw)
    def raw(s,t,both=False): s.F.append(t); 
    def rawL(s,t): s.L.append(t)
    def out(s,w,h,bg=CREAM,extra=''):
        s.layer()
        body=''.join((f'<g filter="url(#halo)">' if h else '<g>')+f'<g filter="url(#wf)">{"".join(F)}</g><g transform="translate(1.8,1.4)" filter="url(#wl)">{"".join(L)}</g></g>' for F,L,h in s.layers)
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>{DEFS}{extra}</defs><rect width="{w}" height="{h}" fill="{bg}"/>{body}<rect width="{w}" height="{h}" filter="url(#grain)" style="mix-blend-mode:multiply" opacity=".8"/></svg>')
    def out_old(s,w,h,bg=CREAM):
        return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"><defs>{DEFS}</defs><rect width="{w}" height="{h}" fill="{bg}"/>'
                f'<g filter="url(#wf)">{"".join(s.F)}</g><g transform="translate(1.8,1.4)" filter="url(#wl)">{"".join(s.L)}</g>'
                f'<rect width="{w}" height="{h}" filter="url(#grain)" style="mix-blend-mode:multiply" opacity=".8"/></svg>')
DEFS='''<pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><path d="M0 2.5H5" stroke="#2a1d16" stroke-width=".9" opacity=".55"/></pattern>
<pattern id="dots" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1" fill="#2a1d16" opacity=".35"/></pattern>
<filter id="wf" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="4" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.2"/></filter>
<filter id="wl" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="9" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="2.6"/></filter>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="2"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .4 0 0 0 0 .28 0 0 0 .2 0"/></filter>
<filter id="halo" x="-25%" y="-15%" width="150%" height="130%"><feMorphology in="SourceAlpha" operator="dilate" radius="5" result="d"/><feFlood flood-color="#f6ecd2"/><feComposite in2="d" operator="in" result="h"/><feMerge><feMergeNode in="h"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="glow"><feGaussianBlur stdDeviation="7"/></filter>'''
def rect(x,y,w,h): return f'M{x} {y}h{w}v{h}h{-w}Z'
def ell(cx,cy,rx,ry): return f'M{cx-rx} {cy}a{rx} {ry} 0 1 0 {2*rx} 0a{rx} {ry} 0 1 0 {-2*rx} 0Z'
