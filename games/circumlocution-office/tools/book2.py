"""The whole cast as Victorian book illustrations.
Each character = legs + body (with the neck inside the collar) + head on top,
assembled into modes (idle, talk, and for walkers walk / hide) with small SMIL motions.
Feet at (0,0); y up is negative. Height guide: door = 230 px on screen; figures are
scaled so that adults stand at about 80–95 % of a door."""
from book import Fig, INK, HATCH, strokes

SKIN = '#e0b894'


def rot(vals, dur, cx, cy, begin=0):
    v = ';'.join(f'{a} {cx} {cy}' for a in vals + [vals[0]])
    return f'<animateTransform attributeName="transform" type="rotate" values="{v}" dur="{dur}s" begin="{begin}s" repeatCount="indefinite"/>'


def tr(vals, dur, begin=0):
    v = ';'.join(f'{x} {y}' for x, y in vals + [vals[0]])
    return f'<animateTransform attributeName="transform" type="translate" values="{v}" dur="{dur}s" begin="{begin}s" repeatCount="indefinite" additive="sum"/>'


def shadow(rx=40):
    return f'<ellipse cx="0" cy="0" rx="{rx}" ry="6" fill="#2a1d16" opacity=".2"/>'


# ------------------------------------------------------------------ shared pieces
def shoe(f, x, flip=1, tip=False, col='#26201c'):
    if tip:   # on tiptoe: heel raised
        f.part(f'M{x - 7 * flip} -18 L{x + 5 * flip} -14 Q{x + 15 * flip} -6 {x + 14 * flip} 0 L{x + 1 * flip} 0 Q{x - 8 * flip} -8 {x - 7 * flip} -18 Z', col, 1.6)
    else:
        f.part(f'M{x - 9 * flip} -1 Q{x - 9 * flip} -13 {x - 1 * flip} -14 L{x + 7 * flip} -14 Q{x + 15 * flip} -10 {x + 16 * flip} 0 Z', col, 1.6)


def leg(f, x, top, col, w=11, tip=False, shade=False):
    f.part(f'M{x - w / 2} {top} L{x - w / 2 - 1} -13 L{x + w / 2 + 1} -13 L{x + w / 2} {top} Z', col, 1.7,
           shade=f'M{x + 1} {top} L{x + 1} -13 L{x + w / 2 + 1} -13 L{x + w / 2} {top} Z' if shade else None)
    shoe(f, x + 2, 1, tip)


def neck(f, x, y0, y1, w0, w1, col, shade=True):
    """a neck that is wider at the bottom and goes down into the collar"""
    f.part(f'M{x - w1} {y1} Q{x - w0 - 2} {(y0 + y1) / 2} {x - w0} {y0} L{x + w0} {y0} Q{x + w0 + 2} {(y0 + y1) / 2} {x + w1} {y1} Z', col, 1.6,
           shade=f'M{x + 2} {y1} L{x + 2} {y0} L{x + w0} {y0} Q{x + w0 + 2} {(y0 + y1) / 2} {x + w1} {y1} Z' if shade else None)


# ------------------------------------------------------------------ the clerk (you): nervous, on tiptoe
BLUE, BLUE_D = '#28508f', '#1a355f'


def clerk_legs(f, mode, crouch):
    top = -118 + crouch
    if mode == 'hide':
        for sx in (-1, 1):
            f.part(f'M{sx * 9 - 6} {top} Q{sx * 26} -46 {sx * 14} -14 L{sx * 4} -14 Q{sx * 14} -46 {sx * 9 + 6} {top} Z', '#6b665c', 1.7)
            shoe(f, sx * 9, 1, False)
        return
    return top


def clerk_body(f, crouch, lean):
    f.raw(f'<g transform="translate(0,{crouch}) rotate({lean},0,-118)">')
    # coat tails and coat
    f.part('M-26 -198 Q-34 -150 -32 -98 Q-31 -72 -26 -58 L-6 -66 L0 -118 L6 -66 L26 -58 Q31 -72 32 -98 Q34 -150 26 -198 Q0 -206 -26 -198 Z', BLUE,
           shade='M8 -204 Q30 -200 26 -198 Q34 -150 32 -98 Q31 -72 26 -58 L12 -62 Q22 -120 8 -204 Z', cross=True)
    f.part('M-8 -196 L8 -196 L6 -128 L0 -120 L-6 -128 Z', '#b9ab86', 1.4)
    for k in range(4): f.dot(0, -184 + k * 15, 1.5, '#efe6cf', INK, .7)
    f.line('M-3 -118 L-8 -70 M3 -118 L8 -70', 1, INK, .6)
    # neck into a wing collar, small cravat
    neck(f, 0, -218, -196, 8, 9, SKIN)
    f.part('M-11 -204 L11 -204 L7 -194 L0 -199 L-7 -194 Z', '#f3ecda', 1.3)
    f.part('M-4 -198 L4 -198 L2 -190 L-2 -190 Z', '#3a2e28', 1)
    # back arm hangs, fidgeting; front arm clutches the satchel
    f.part('M-24 -194 Q-38 -166 -34 -128 L-25 -126 Q-28 -160 -16 -186 Z', BLUE, shade='M-24 -194 Q-38 -166 -34 -128 L-30 -127 Q-32 -162 -20 -190 Z')
    f.ell(-30, -123, 5.5, 6.5, SKIN, 1.3)
    f.line('M-22 -196 Q4 -170 22 -132', 1.6, '#6a4424')
    f.part('M2 -170 L32 -172 L34 -146 L4 -144 Z', '#8a5a2b', 1.8, shade='M20 -171 L32 -172 L34 -146 L22 -145 Z')
    f.line('M3 -162 L33 -164', 1.2); f.dot(18, -160, 2.2, '#c9a03c', INK, .8)
    f.part('M24 -194 Q40 -178 36 -156 L22 -150 L18 -158 L28 -164 Q30 -178 16 -188 Z', BLUE, shade='M24 -194 Q40 -178 36 -156 L28 -152 Q34 -176 20 -190 Z', cross=True)
    f.ell(20, -154, 6, 5, SKIN, 1.3)
    # file tag on a string
    f.line('M-12 -186 q-4 6 -2 12', .8); f.part('M-19 -175 h11 v14 h-11 Z', '#efe6cf', 1.1); f.line('M-17 -169 h7 M-17 -165 h5', .6)


def clerk_head(f, mode):
    cy = -236
    f.part(f'M-18 {cy} Q-19 {cy - 24} 0 {cy - 25} Q19 {cy - 24} 18 {cy} Q17 {cy + 19} 0 {cy + 21} Q-17 {cy + 19} -18 {cy} Z', SKIN, 1.8,
           shade=f'M6 {cy - 25} Q19 {cy - 24} 18 {cy} Q17 {cy + 19} 4 {cy + 21} Q14 {cy} 6 {cy - 25} Z')
    f.ell(-18, cy + 1, 3.5, 5.5, SKIN, 1.3); f.ell(18, cy + 1, 3.5, 5.5, SKIN, 1.3)
    # wide, worried eyes whose pupils dart about
    pv = {'walk': [(-2, 0), (-2, 0), (2, 0), (2, 0)], 'idle': [(0, 0), (-2.4, 0), (-2.4, 0), (2.4, 0), (2.4, 0)], 'hide': [(-2.4, -.5), (2.4, -.5)], 'talk': [(0, 0), (.6, 0)]}[mode]
    pd = {'walk': 2.2, 'idle': 5, 'hide': 1.5, 'talk': 2}[mode]
    for sx in (-1, 1):
        f.ell(sx * 7, cy - 3, 4.4, 4.8, '#f6f0e0', 1.2)
        f.raw(f'<g>{tr(pv, pd)}'); f.dot(sx * 7, cy - 2.5, 1.9); f.raw('</g>')
        f.line(f'M{sx * 13} {cy - 9} Q{sx * 8} {cy - 13} {sx * 3} {cy - 15}', 2)        # brows up in the middle
        f.line(f'M{sx * 7 - 4} {cy + 3} Q{sx * 7} {cy + 5} {sx * 7 + 4} {cy + 3}', .8, '#9a6a5a')
    f.line(f'M-2 {cy + 1} Q0 {cy + 6} 3 {cy + 3}', 1.4)
    f.part(f'M-10 {cy + 10} Q-4 {cy + 7} 0 {cy + 9} Q4 {cy + 7} 10 {cy + 10} Q6 {cy + 14} 0 {cy + 12} Q-6 {cy + 14} -10 {cy + 10} Z', '#4a3628', 1.2)
    f.line(f'M-5 {cy + 16} q2.5 -2 5 0 q2.5 2 5 0', 1.4)                         # a wobbly mouth
    f.raw(f'<g>{tr([(0, 0), (1, 9), (1, 9)], 1.8 if mode != "idle" else 3.4)}<animate attributeName="opacity" values="1;1;0;1" dur="{1.8 if mode != "idle" else 3.4}s" repeatCount="indefinite"/>')
    f.part(f'M21 {cy - 14} Q24 {cy - 8} 21 {cy - 6} Q18 {cy - 8} 21 {cy - 14} Z', '#cfe6f0', 1)
    f.raw('</g>')
    # bowler
    f.part(f'M-17 {cy - 17} Q-18 {cy - 42} 0 {cy - 42} Q18 {cy - 42} 17 {cy - 17} Z', '#2f2824', 1.8, shade=f'M4 {cy - 42} Q18 {cy - 42} 17 {cy - 17} L8 {cy - 17} Q12 {cy - 30} 4 {cy - 42} Z')
    f.part(f'M-17 {cy - 22} h34 v4 h-34 Z', '#4a3e36', 1)
    f.ell(0, cy - 17, 25, 4.5, '#2f2824', 1.6)


def clerk(mode):
    f = Fig(); f.raw(shadow(34))
    crouch = {'idle': 2, 'talk': 2, 'walk': 9, 'hide': 56}[mode]
    lean = {'idle': 2, 'talk': 1, 'walk': 7, 'hide': 3}[mode]
    T = .56
    bob = {'walk': tr([(0, 0), (0, -5), (0, -1), (0, -5)], T * 2), 'idle': tr([(0, 0), (0, -1), (0, 0), (0, -.5)], 2.6),
           'hide': tr([(0, 0), (0, -1)], 1.4), 'talk': tr([(0, 0), (0, -1)], 1.2)}[mode]
    f.raw(f'<g>{bob}')
    top = clerk_legs(f, mode, crouch)
    if mode != 'hide':
        for i, sx in enumerate((-1, 1)):
            an = rot([16 * sx, -14 * sx], T * 2, sx * 9, top) if mode == 'walk' else ''
            f.raw(f'<g>{an}'); leg(f, sx * 9, top, '#6b665c', tip=(mode == 'walk'), shade=(sx > 0)); f.raw('</g>')
    clerk_body(f, crouch, lean)
    hv = {'walk': [0, -7, -7, 6, 6], 'idle': [0, 0, -5, -5, 0, 4, 4], 'hide': [0, -4, 4], 'talk': [0, -3, 1.5, -2.5, 2]}[mode]
    hd = {'walk': 2.2, 'idle': 5, 'hide': 1.6, 'talk': 1.3}[mode]
    f.raw(f'<g>{rot(hv, hd, 0, -212)}'); clerk_head(f, mode); f.raw('</g>')
    f.raw('</g></g>')
    return f.svg()


# ------------------------------------------------------------------ assembly for the others
def assemble(parts, mode, neck_pt, walk=None):
    """parts: functions drawing (f) for legs, body, head. walk: (legL, legR) drawers taking (f)."""
    f = Fig(); f.raw(shadow(parts.get('shadow', 38)))
    T = .7
    bob = tr([(0, 0), (0, -4), (0, 0), (0, -4)], T * 2) if mode == 'walk' else tr([(0, 0), (0, -1.2)], 3.2)
    f.raw(f'<g>{bob}')
    if mode == 'walk' and walk:
        for i, (draw, hip) in enumerate(walk):
            sx = -1 if i == 0 else 1
            f.raw(f'<g>{rot([13 * sx, -13 * sx], T * 2, hip[0], hip[1])}'); draw(f); f.raw('</g>')
    else:
        parts['legs'](f)
    parts['body'](f)
    hv = {'idle': ([0, -1.6, 0, 1.4], 5), 'talk': ([0, -4, .5, -3], 1.1), 'walk': ([0, -2, 0, 2], T * 2)}[mode]
    f.raw(f'<g>{rot(hv[0], hv[1], *neck_pt)}'); parts['head'](f); f.raw('</g>')
    f.raw('</g>')
    return f.svg()


# ------------------------------------------------------------------ Mr Sprodgkin (pug), purple
PLUM, PLUM_D = '#74276f', '#4b1a48'


def spr_legs(f):
    for x0, x1, x2, x3 in ((-26, -29, -9, -6), (6, 9, 29, 26)):
        f.part(f'M{x0} -74 L{x1} -14 L{x2} -14 L{x3} -74 Z', '#8a8378', 1.8)
        f.line(''.join(f'M{x0 + 4 + k * 5} -72 L{x1 + 4 + k * 5} -16' for k in range(4)), .6, INK, .5)
    f.part('M-29 -22 h20 v10 h-20 Z', '#efe6cf', 1.4); f.part('M9 -22 h20 v10 h-20 Z', '#efe6cf', 1.4)
    f.part('M-38 -1 Q-38 -14 -26 -14 L-8 -14 Q-5 -7 -3 0 Z', '#26201c', 1.8)
    f.part('M3 0 Q5 -7 8 -14 L26 -14 Q38 -14 38 -1 Z', '#26201c', 1.8)


def spr_body(f):
    f.part('M-44 -152 Q-60 -104 -56 -42 L-38 -36 Q-42 -76 -32 -108 Z', PLUM, shade='M-44 -152 Q-60 -104 -56 -42 L-48 -40 Q-52 -96 -40 -140 Z', cross=True)
    f.part('M44 -152 Q60 -104 56 -42 L38 -36 Q42 -76 32 -108 Z', PLUM_D, shade='M44 -152 Q60 -104 56 -42 L38 -36 Q42 -76 32 -108 Z')
    f.part('M-32 -162 Q-58 -126 -50 -92 Q-40 -68 -14 -66 L0 -56 L14 -66 Q40 -68 50 -92 Q58 -126 32 -162 Z', '#b39a62',
           shade='M20 -160 Q56 -128 50 -92 Q40 -70 14 -66 L4 -58 Q44 -84 20 -160 Z', cross=True)
    f.line('M-40 -128 Q-44 -104 -34 -84', 1.2, '#efe2b8', .9)
    for k in range(6): f.dot((k - 3) * .6, -150 + k * 15, 2.2, '#e8d9a8', INK, .9)
    f.part('M-44 -190 Q-64 -150 -60 -108 Q-56 -80 -44 -70 L-34 -78 Q-48 -114 -38 -156 L-20 -188 Z', PLUM, shade='M-44 -190 Q-64 -150 -60 -108 Q-56 -80 -44 -70 L-48 -96 Q-56 -140 -40 -184 Z')
    f.part('M44 -190 Q64 -150 60 -108 Q56 -80 44 -70 L34 -78 Q48 -114 38 -156 L20 -188 Z', PLUM, shade='M44 -190 Q64 -150 60 -108 Q56 -80 44 -70 L34 -78 Q48 -114 38 -156 L20 -188 Z', cross=True)
    f.part('M-20 -190 L-38 -154 L-28 -150 L-12 -182 Z', PLUM_D, 1.6); f.part('M20 -190 L38 -154 L28 -150 L12 -182 Z', PLUM_D, 1.6)
    f.line('M-30 -120 Q0 -104 30 -120', 2.2, '#c9a03c'); f.ell(0, -104, 5, 5, '#d8b24a', 1.2)
    f.part('M-42 -192 Q-66 -182 -74 -152 Q-72 -138 -40 -122 L-36 -134 Q-58 -144 -58 -156 Q-54 -172 -36 -182 Z', PLUM, shade='M-42 -192 Q-66 -182 -74 -152 Q-72 -140 -62 -136 Q-66 -164 -44 -186 Z')
    f.part('M42 -192 Q66 -182 74 -152 Q72 -138 40 -122 L36 -134 Q58 -144 58 -156 Q54 -172 36 -182 Z', PLUM, shade='M42 -192 Q66 -182 74 -152 Q72 -138 40 -122 L36 -134 Q58 -144 58 -156 Q54 -172 36 -182 Z', cross=True)
    f.ell(-37, -127, 7, 5.5, '#c6a67c', 1.3); f.ell(37, -127, 7, 5.5, '#c6a67c', 1.3)
    # thick neck rising out of the stock
    # the back of the collar, behind the neck
    f.part('M-25 -194 Q0 -204 25 -194 L23 -178 L-23 -178 Z', '#d6cbb0', 1.4)
    neck(f, 0, -214, -188, 20, 22, '#c6a67c')
    # a neck-cloth that wraps the neck: curved like it, no wider than it
    f.part('M-23 -195 Q0 -185 23 -195 L22 -178 Q0 -170 -22 -178 Z', '#efe6cf', 1.6)
    f.line('M-21 -187 Q0 -178 21 -187', .9, '#b8ab8c', .8)
    # shirt points standing up under the jowls
    f.part('M-22 -195 L-29 -210 L-12 -192 Z', '#f6efdc', 1.3); f.part('M22 -195 L29 -210 L12 -192 Z', '#f6efdc', 1.3)
    # the cravat knot and its fall into the waistcoat
    f.part('M-7 -180 Q0 -183 7 -180 L5 -172 Q0 -170 -5 -172 Z', '#e9dfc6', 1.3)
    f.part('M-5 -172 L5 -172 L8 -158 L0 -152 L-8 -158 Z', '#f2e9d2', 1.3); f.dot(0, -163, 2, '#c9a03c')


def spr_head(f):
    FAWN, MASK = '#c6a67c', '#3e3029'
    f.raw('<g transform="rotate(-7,0,-206)">')
    f.part('M-29 -224 Q-31 -258 0 -260 Q31 -258 29 -224 Q27 -204 0 -200 Q-27 -204 -29 -224 Z', FAWN, shade='M10 -258 Q31 -256 29 -224 Q27 -206 8 -201 Q22 -226 10 -258 Z')
    f.part('M-27 -250 Q-46 -248 -42 -226 Q-36 -232 -25 -236 Z', MASK, 1.5); f.part('M27 -250 Q46 -248 42 -226 Q36 -232 25 -236 Z', MASK, 1.5)
    f.part('M-14 -221 Q0 -229 14 -221 Q17 -207 0 -203 Q-17 -207 -14 -221 Z', MASK, 1.6)
    f.ell(0, -220, 6, 4.2, '#15100d', 1); f.part('M2 -206 l3 4 l3 -4 Z', '#f6f0e0', .8)
    f.line('M-13 -246 Q0 -251 13 -246 M-9 -240 Q0 -243 9 -240 M-3 -236 v6 M3 -236 v6', 1.1)
    for sx in (-1, 1):
        f.ell(sx * 13, -231, 4.2, 3.3, '#f2ead6', 1.1); f.dot(sx * 13 + .5, -230.5, 1.9)
        f.line(f'M{sx * 19} -236 Q{sx * 13} -238 {sx * 7} -233', 2.2)
    f.raw('<circle cx="13" cy="-231" r="7" fill="none" stroke="#c9a03c" stroke-width="1.6"/>'); f.line('M20 -229 q10 16 4 40', .9, '#c9a03c')
    strokes(f, [(-24, -214, -3, 3), (-22, -208, -3, 4), (22, -212, 3, 3), (24, -218, 3, 2), (-20, -250, -1, -3), (18, -252, 2, -3)])
    f.raw('</g>')


# ------------------------------------------------------------------ Miss Quill (owl), green
GREEN, GREEN_D = '#1f6b5c', '#134a40'


def quill_legs(f):
    f.part('M-18 0 q4 -6 10 -4 l0 4 Z', '#201a16', 1.2); f.part('M8 0 q4 -6 10 -4 l0 4 Z', '#201a16', 1.2)


def quill_body(f):
    f.part('M-24 -158 Q-36 -96 -46 -4 Q0 6 46 -4 Q36 -96 24 -158 Z', GREEN, shade='M6 -158 Q30 -100 46 -4 Q30 2 16 2 Q22 -90 6 -158 Z', cross=True)
    f.line('M-8 -150 Q-14 -76 -20 -2 M10 -150 Q12 -80 18 0 M-20 -120 Q-30 -60 -36 -3', 1.1, INK, .8)
    f.part('M-22 -232 Q-27 -196 -21 -156 L21 -156 Q27 -196 22 -232 Q0 -238 -22 -232 Z', GREEN, shade='M6 -234 Q24 -230 22 -232 Q27 -196 21 -156 L10 -156 Q16 -196 6 -234 Z')
    for k in range(7): f.dot(0, -226 + k * 10, 1.6, '#efe6cf', INK, .7)
    f.part('M-22 -160 h44 v6 h-44 Z', GREEN_D, 1.4)
    f.line('M14 -154 q2 20 -2 40 M14 -154 q8 18 8 34', 1.3, '#c9a03c')
    f.part('M10 -116 l-3 8 l4 2 l1 -4 l2 1 l1 -4 Z', '#d8b24a', .9); f.part('M20 -122 l1 9 l4 0 l0 -3 l2 0 l0 -3 Z', '#d8b24a', .9)
    f.part('M-22 -230 Q-38 -208 -36 -180 Q-32 -158 -10 -152 L-6 -162 Q-24 -168 -22 -196 Z', GREEN, shade='M-22 -230 Q-38 -208 -36 -180 Q-34 -168 -28 -162 Q-32 -196 -22 -224 Z')
    f.part('M22 -230 Q38 -208 36 -180 Q32 -158 10 -152 L6 -162 Q24 -168 22 -196 Z', GREEN, shade='M22 -230 Q38 -208 36 -180 Q32 -158 10 -152 L6 -162 Q24 -168 22 -196 Z', cross=True)
    f.part('M-14 -172 l22 -4 l3 15 l-22 4 Z', '#f6f0e0', 1.3); f.line('M-10 -167 l14 -3 M-9 -162 l10 -2', .7)
    f.ell(-8, -158, 7, 5, '#cfc6b6', 1.2); f.ell(8, -158, 7, 5, '#cfc6b6', 1.2)
    # feathered neck down into the lace collar
    neck(f, 0, -254, -232, 15, 14, '#857560')
    strokes(f, [(-8, -246, 2, 4), (-2, -248, 1, 5), (6, -246, -2, 4)], .7, .6)
    f.part('M-15 -232 L15 -232 L13 -246 L-13 -246 Z', '#efe6cf', 1.4)
    f.line('M-13 -246' + ''.join('q2 -3 4 0' for _ in range(7)), .9)


def quill_head(f):
    PLUME, DISC = '#857560', '#d2c3a2'
    f.part('M-18 -296 L-36 -314 L-27 -300 L-34 -304 L-22 -292 Z', PLUME, 1.4)
    f.part('M18 -296 L36 -314 L27 -300 L34 -304 L22 -292 Z', PLUME, 1.4, shade='M18 -296 L36 -314 L27 -300 L34 -304 L22 -292 Z')
    f.part('M-26 -244 Q-36 -272 -25 -294 Q-12 -306 0 -302 Q12 -306 25 -294 Q36 -272 26 -244 Q0 -236 -26 -244 Z', PLUME,
           shade='M10 -304 Q22 -300 25 -294 Q36 -272 26 -244 Q16 -240 8 -240 Q26 -272 10 -304 Z', cross=True)
    strokes(f, [(-20, -250, 3, -4), (-14, -246, 3, -4), (20, -250, -3, -4), (14, -246, -3, -4), (-22, -270, 2, -4), (22, -270, -2, -4)], .9, .8)
    f.part('M-1 -254 Q-8 -244 -21 -251 Q-30 -267 -23 -283 Q-9 -290 -1 -278 Z', DISC, 1.4)
    f.part('M1 -254 Q8 -244 21 -251 Q30 -267 23 -283 Q9 -290 1 -278 Z', DISC, 1.4)
    for sx in (-1, 1):
        f.ell(sx * 10, -267, 5.2, 5.2, '#d79a2c', 1.2); f.dot(sx * 10, -266.5, 2.4, '#120c08'); f.line(f'M{sx * 17} -274 L{sx * 3} -270', 2.6)
    f.raw('<circle cx="-10" cy="-267" r="7.4" fill="none" stroke="#c9a03c" stroke-width="1.5"/><circle cx="10" cy="-267" r="7.4" fill="none" stroke="#c9a03c" stroke-width="1.5"/>')
    f.line('M-3 -268 q3 -3 6 0', 1.4, '#c9a03c'); f.line('M17 -265 q8 20 -2 34', .9, '#c9a03c')
    f.part('M-3.5 -262 Q0 -266 3.5 -262 Q3 -252 0 -248 Q-1 -252 -3.5 -262 Z', '#4a3a2a', 1.1)


# ------------------------------------------------------------------ Mr Barnacle Jr. (goose), black with a crimson waistcoat
CRIM = '#9c1f2a'


def bar_leg(x):
    def d(f):
        f.part(f'M{x - 6} -122 L{x - 7} -16 L{x + 6} -16 L{x + 6} -122 Z', '#1c1a1e', 1.7)
        f.part(f'M{x - 7} -24 h14 v9 h-14 Z', '#d8d2c4', 1.2)
        shoe(f, x + 2, 1, False, '#121014')
    return d


def bar_body(f):
    # long black frock coat with tails, hands clasped behind
    f.part('M-26 -206 Q-36 -150 -34 -96 Q-34 -64 -30 -46 L-8 -54 L0 -120 L8 -54 L30 -46 Q34 -64 34 -96 Q36 -150 26 -206 Q0 -214 -26 -206 Z', '#1f1d22',
           shade='M6 -212 Q30 -208 26 -206 Q36 -150 34 -96 Q34 -64 30 -46 L14 -50 Q26 -130 6 -212 Z', cross=True)
    f.part('M-10 -204 L10 -204 L8 -132 L0 -122 L-8 -132 Z', CRIM, 1.5, shade='M2 -204 L10 -204 L8 -132 L2 -126 Z')
    for k in range(5): f.dot(0, -192 + k * 14, 1.5, '#d8b24a', INK, .7)
    f.part('M-26 -204 Q-38 -170 -32 -140 L-24 -142 Q-26 -170 -16 -196 Z', '#1f1d22', 1.6)
    f.part('M26 -204 Q38 -170 32 -140 L24 -142 Q26 -170 16 -196 Z', '#1f1d22', 1.6, shade='M26 -204 Q38 -170 32 -140 L24 -142 Q26 -170 16 -196 Z')
    # barnacles on the shoulder
    for bx, by in ((-20, -204), (-12, -208), (-24, -196)):
        f.part(f'M{bx - 4} {by} L{bx - 2} {by - 7} L{bx + 2} {by - 7} L{bx + 4} {by} Z', '#d8d0b8', 1); f.dot(bx, by - 7, 1.4, '#3a3226')
    # the long white neck, deep in a high stock
    f.part('M-9 -200 Q-14 -238 -3 -262 L11 -258 Q2 -236 9 -200 Z', '#efeadf', 1.7, shade='M3 -200 Q0 -236 9 -259 L11 -258 Q2 -236 9 -200 Z')
    strokes(f, [(-6, -214, 3, -2), (-7, -226, 3, -2), (-5, -238, 3, -2)], .7, .5)
    f.part('M-12 -210 L12 -210 L10 -196 L-10 -196 Z', '#f3ecda', 1.4)
    f.part('M-6 -200 L6 -200 L3 -186 L-3 -186 Z', '#f3ecda', 1.2)


def bar_head(f):
    cx, cy = 4, -270
    f.part(f'M{cx - 13} {cy + 2} Q{cx - 14} {cy - 12} {cx} {cy - 13} Q{cx + 14} {cy - 12} {cx + 14} {cy + 1} Q{cx + 10} {cy + 10} {cx} {cy + 10} Q{cx - 10} {cy + 10} {cx - 13} {cy + 2} Z', '#efeadf', 1.7)
    f.part(f'M{cx + 12} {cy - 3} L{cx + 34} {cy + 3} Q{cx + 30} {cy + 9} {cx + 12} {cy + 7} Z', '#d9772a', 1.6)
    f.part(f'M{cx + 30} {cy + 1} l5 2 l-4 3 Z', '#3a2418', .8)
    f.line(f'M{cx + 14} {cy + 4} L{cx + 32} {cy + 5}', .8)
    f.ell(cx + 6, cy - 2, 2.6, 2.8, '#f6f0e0', 1); f.dot(cx + 6.5, cy - 2, 1.3)
    f.line(f'M{cx} {cy - 7} L{cx + 12} {cy - 4}', 2.2)
    # tall hat, barnacles climbing it
    f.part(f'M{cx - 13} {cy - 10} L{cx - 15} {cy - 50} L{cx + 17} {cy - 50} L{cx + 15} {cy - 10} Z', '#141216', 1.8,
           shade=f'M{cx + 4} {cy - 10} L{cx + 4} {cy - 50} L{cx + 17} {cy - 50} L{cx + 15} {cy - 10} Z')
    f.part(f'M{cx - 14} {cy - 20} h29 v5 h-29 Z', CRIM, 1)
    f.ell(cx, cy - 10, 22, 4, '#141216', 1.6)
    for bx, by in ((cx - 8, cy - 26), (cx + 6, cy - 40), (cx - 2, cy - 48), (cx + 10, cy - 30)):
        f.part(f'M{bx - 3} {by} L{bx - 2} {by - 6} L{bx + 2} {by - 6} L{bx + 3} {by} Z', '#d8d0b8', .9); f.dot(bx, by - 6, 1.1, '#3a3226')


# ------------------------------------------------------------------ Mr Snagsby (badger), rust, stooping
RUST = '#a8532a'


def snag_legs(f):
    leg(f, -9, -100, '#7d776c'); leg(f, 9, -100, '#7d776c', shade=True)


def snag_body(f):
    f.raw('<g transform="rotate(5,0,-100)">')
    f.part('M-24 -192 Q-32 -150 -30 -100 Q-30 -74 -26 -62 L0 -68 L26 -62 Q30 -74 30 -100 Q32 -150 22 -194 Q0 -200 -24 -192 Z', RUST,
           shade='M6 -198 Q22 -196 22 -194 Q32 -150 30 -100 Q30 -74 26 -62 L12 -64 Q24 -130 6 -198 Z', cross=True)
    f.part('M-7 -190 L7 -190 L5 -128 L-5 -128 Z', '#c9b98e', 1.3)
    for k in range(4): f.dot(0, -180 + k * 14, 1.4, '#efe6cf', INK, .7)
    neck(f, 0, -206, -186, 11, 12, '#9a958c')
    f.part('M-11 -194 L11 -194 L8 -184 L-8 -184 Z', '#f3ecda', 1.2)
    # hands wringing a letter in front
    f.part('M-22 -188 Q-34 -160 -20 -140 L-10 -146 Q-20 -160 -14 -180 Z', RUST, 1.6)
    f.part('M22 -188 Q34 -160 20 -140 L10 -146 Q20 -160 14 -180 Z', RUST, 1.6, shade='M22 -188 Q34 -160 20 -140 L10 -146 Q20 -160 14 -180 Z')
    f.part('M-12 -152 L12 -156 L13 -138 L-11 -134 Z', '#f6f0e0', 1.2); f.line('M-12 -152 L1 -144 L12 -156', .8); f.dot(1, -142, 2.2, CRIM)
    f.ell(-12, -142, 5.5, 4.5, '#cfc6b8', 1.1); f.ell(12, -146, 5.5, 4.5, '#cfc6b8', 1.1)
    f.raw('</g>')


def snag_head(f):
    f.raw('<g transform="translate(6,6)">')       # the head pokes forward and down
    cy = -226
    f.part(f'M-22 {cy + 4} Q-24 {cy - 26} 0 {cy - 28} Q24 {cy - 26} 22 {cy + 4} Q16 {cy + 22} 0 {cy + 28} Q-16 {cy + 22} -22 {cy + 4} Z', '#ece7dc', 1.8,
           shade=f'M8 {cy - 27} Q24 {cy - 26} 22 {cy + 4} Q16 {cy + 22} 2 {cy + 28} Q14 {cy} 8 {cy - 27} Z')
    for sx in (-1, 1):
        f.part(f'M{sx * 5} {cy - 28} Q{sx * 12} {cy - 28} {sx * 16} {cy - 24} Q{sx * 14} {cy + 2} {sx * 5} {cy + 22} Q{sx * 3} {cy - 4} {sx * 5} {cy - 28} Z', '#2a2624', 1.1)
        f.ell(sx * 20, cy - 22, 5, 5, '#2a2624', 1.2)
        f.ell(sx * 10, cy - 4, 3.4, 3.2, '#f6f0e0', 1); f.dot(sx * 10 - sx * .4, cy - 3.4, 1.5)
        f.line(f'M{sx * 15} {cy - 9} Q{sx * 10} {cy - 12} {sx * 5} {cy - 9}', 1.4, '#f6f0e0')
    f.ell(0, cy + 24, 4.5, 3.4, '#1a1410', 1)
    f.line(f'M-5 {cy + 16} Q0 {cy + 14} 5 {cy + 16}', 1.2)        # an anxious little mouth
    strokes(f, [(-18, cy + 6, -3, 2), (18, cy + 6, 3, 2), (-14, cy + 14, -2, 3), (14, cy + 14, 2, 3)], .7, .6)
    f.raw('</g>')


# ------------------------------------------------------------------ Mr Wobbler (mole), green eyeshade
def wob_legs(f):
    leg(f, -9, -78, '#5a4a3a', 12); leg(f, 9, -78, '#5a4a3a', 12, shade=True)


def wob_body(f):
    f.part('M-30 -170 Q-40 -120 -36 -84 Q-34 -66 -28 -58 L28 -58 Q34 -66 36 -84 Q40 -120 30 -170 Q0 -180 -30 -170 Z', '#6a5440',
           shade='M8 -178 Q30 -174 30 -170 Q40 -120 36 -84 Q34 -66 28 -58 L14 -58 Q30 -120 8 -178 Z', cross=True)
    f.part('M-9 -168 L9 -168 L7 -100 L-7 -100 Z', '#8a7a56', 1.3)
    neck(f, 0, -184, -166, 16, 18, '#3a3534')
    # napkin tucked under the chin
    f.part('M-14 -174 L14 -174 L18 -140 L0 -132 L-18 -140 Z', '#f6f2e6', 1.4); f.line('M-8 -164 L-4 -140 M6 -166 L8 -142', .7, INK, .6)
    f.part('M-28 -166 Q-44 -140 -30 -118 L-20 -126 Q-28 -144 -18 -160 Z', '#6a5440', 1.6)
    f.part('M28 -166 Q46 -150 40 -128 L28 -126 Q32 -144 18 -160 Z', '#6a5440', 1.6, shade='M28 -166 Q46 -150 40 -128 L28 -126 Q32 -144 18 -160 Z')
    f.part('M-30 -124 q-8 4 -6 10 q6 2 12 -4 Z', '#e8a8a0', 1.2)
    f.part('M26 -134 L50 -142 L54 -128 L30 -120 Z', '#e9dcb4', 1.4); f.line('M28 -128 L52 -135', 2, '#8aa060')
    f.part('M30 -128 q8 -4 14 0 q-2 8 -10 8 Z', '#e8a8a0', 1.2)


def wob_head(f):
    cy = -196
    f.part(f'M-26 {cy + 8} Q-28 {cy - 24} 0 {cy - 26} Q28 {cy - 24} 26 {cy + 8} Q20 {cy + 20} 0 {cy + 22} Q-20 {cy + 20} -26 {cy + 8} Z', '#3a3534', 1.8,
           shade=f'M6 {cy - 26} Q28 {cy - 24} 26 {cy + 8} Q20 {cy + 20} 4 {cy + 22} Q18 {cy} 6 {cy - 26} Z')
    strokes(f, [(-20, cy - 8, -2, -3), (-12, cy - 16, -1, -3), (12, cy - 16, 1, -3), (20, cy - 8, 2, -3), (-22, cy + 6, -3, 1), (22, cy + 6, 3, 1)], .8, .7, '#8a8480')
    # a long, pointed snout with a pink tip
    f.part(f'M-7 {cy + 4} Q0 {cy - 1} 7 {cy + 4} L3 {cy + 20} Q0 {cy + 23} -3 {cy + 20} Z', '#4a4442', 1.4)
    f.part(f'M-4 {cy + 17} Q0 {cy + 14} 4 {cy + 17} Q4 {cy + 23} 0 {cy + 24} Q-4 {cy + 23} -4 {cy + 17} Z', '#e3958e', 1.1)
    f.dot(-1.5, cy + 20, .9, '#7a3a34'); f.dot(1.5, cy + 20, .9, '#7a3a34')
    f.line(f'M-6 {cy + 12} l-10 -2 M-6 {cy + 14} l-10 2 M6 {cy + 12} l10 -2 M6 {cy + 14} l10 2', .6, '#bdb6ae')
    for sx in (-1, 1): f.dot(sx * 11, cy - 2, 1.6, '#120c08'); f.line(f'M{sx * 15} {cy - 6} L{sx * 7} {cy - 5}', 1.4, '#8a8480')
    # the green eyeshade, his one colour
    f.part(f'M-28 {cy - 12} Q0 {cy - 22} 28 {cy - 12} L32 {cy - 4} Q0 {cy - 14} -32 {cy - 4} Z', '#2e8a4a', 1.6, shade=f'M6 {cy - 18} Q20 {cy - 16} 28 {cy - 12} L32 {cy - 4} Q16 {cy - 10} 6 {cy - 12} Z')
    f.line(f'M-26 {cy - 14} Q0 {cy - 26} 26 {cy - 14}', 1.2, '#1a3a24')


# ------------------------------------------------------------------ Mr Tuttle (basset), dusty teal
TEAL = '#2f7d84'


def tut_legs(f):
    leg(f, -9, -90, '#6f6a60'); leg(f, 9, -90, '#6f6a60', shade=True)


def tut_body(f):
    f.part('M-26 -194 Q-34 -150 -32 -100 Q-32 -70 -28 -56 L28 -56 Q32 -70 32 -100 Q34 -150 26 -194 Q0 -202 -26 -194 Z', TEAL,
           shade='M8 -200 Q26 -196 26 -194 Q34 -150 32 -100 Q32 -70 28 -56 L14 -56 Q26 -130 8 -200 Z', cross=True)
    for k in range(6): f.line(f'M-26 {-180 + k * 22} h52', .6, INK, .35)
    f.part('M-8 -192 L8 -192 L6 -120 L-6 -120 Z', '#efe6cf', 1.3)
    neck(f, 0, -208, -188, 11, 13, '#b48d66')
    f.part('M-11 -196 L11 -196 L8 -186 L-8 -186 Z', '#efe6cf', 1.2)
    f.part('M-26 -192 Q-38 -160 -32 -124 L-22 -124 Q-26 -160 -16 -186 Z', TEAL, 1.6)
    f.part('M26 -192 Q38 -170 30 -144 L18 -146 Q26 -166 16 -186 Z', TEAL, 1.6, shade='M26 -192 Q38 -170 30 -144 L18 -146 Q26 -166 16 -186 Z')
    f.ell(-27, -120, 6, 6, '#b48d66', 1.2); f.ell(16, -146, 6, 5, '#b48d66', 1.2)
    f.ell(8, -150, 7, 7, '#c9a03c', 1.4); f.ell(8, -150, 4.5, 4.5, '#efe6cf', .8); f.line('M8 -143 q-6 12 -14 14', .9, '#c9a03c')


def tut_head(f):
    cy = -230
    f.part(f'M-18 {cy - 18} Q-46 {cy - 8} -36 {cy + 40} Q-30 {cy + 46} -24 {cy + 36} Q-20 {cy + 8} -14 {cy - 10} Z', '#6e4a30', 1.6, shade=f'M-18 {cy - 18} Q-46 {cy - 8} -36 {cy + 40} Q-32 {cy + 42} -30 {cy + 36} Q-36 {cy} -16 {cy - 14} Z')
    f.part(f'M-20 {cy + 4} Q-22 {cy - 24} 0 {cy - 26} Q22 {cy - 24} 20 {cy + 4} Q18 {cy + 26} 0 {cy + 30} Q-18 {cy + 26} -20 {cy + 4} Z', '#c9a07a', 1.8,
           shade=f'M6 {cy - 25} Q22 {cy - 24} 20 {cy + 4} Q18 {cy + 26} 4 {cy + 30} Q16 {cy} 6 {cy - 25} Z')
    f.part(f'M-10 {cy + 8} Q0 {cy + 2} 10 {cy + 8} Q12 {cy + 26} 0 {cy + 30} Q-12 {cy + 26} -10 {cy + 8} Z', '#d9c2a4', 1.2)
    f.ell(0, cy + 10, 5.5, 4, '#2a1d16', 1)
    for sx in (-1, 1):
        f.ell(sx * 9, cy - 4, 3.6, 3.2, '#f6f0e0', 1); f.dot(sx * 9, cy - 3, 1.6)
        f.line(f'M{sx * 13} {cy - 3} Q{sx * 9} {cy + 3} {sx * 5} {cy - 1}', 1.2, '#b5524a')    # red-rimmed, droopy
        f.line(f'M{sx * 14} {cy - 9} Q{sx * 9} {cy - 8} {sx * 4} {cy - 11}', 1.6)
    f.part(f'M18 {cy - 18} Q46 {cy - 8} 36 {cy + 40} Q30 {cy + 46} 24 {cy + 36} Q20 {cy + 8} 14 {cy - 10} Z', '#6e4a30', 1.6, shade=f'M18 {cy - 18} Q46 {cy - 8} 36 {cy + 40} Q30 {cy + 46} 24 {cy + 36} Q20 {cy + 8} 14 {cy - 10} Z', cross=True)
    strokes(f, [(-6, cy + 18, 0, 3), (6, cy + 18, 0, 3), (0, cy + 20, 0, 3)], .7, .6, '#8a7a6a')


# ------------------------------------------------------------------ petitioners (human)
def human_head(f, cy, skin=SKIN, hair=None, beard=None, brows=None, mood='calm', r=17):
    f.part(f'M-{r} {cy} Q-{r + 1} {cy - 24} 0 {cy - 25} Q{r + 1} {cy - 24} {r} {cy} Q{r - 1} {cy + 19} 0 {cy + 21} Q-{r - 1} {cy + 19} -{r} {cy} Z', skin, 1.8,
           shade=f'M6 {cy - 25} Q{r + 1} {cy - 24} {r} {cy} Q{r - 1} {cy + 19} 4 {cy + 21} Q14 {cy} 6 {cy - 25} Z')
    f.ell(-r, cy + 1, 3.5, 5.5, skin, 1.3); f.ell(r, cy + 1, 3.5, 5.5, skin, 1.3)
    for sx in (-1, 1):
        f.ell(sx * 7, cy - 3, 3.4, 3, '#f6f0e0', 1); f.dot(sx * 7, cy - 2.6, 1.6)
        b = {'calm': f'M{sx * 12} {cy - 9} L{sx * 3} {cy - 9}', 'sad': f'M{sx * 12} {cy - 8} L{sx * 3} {cy - 11}', 'stern': f'M{sx * 12} {cy - 11} L{sx * 3} {cy - 8}'}[mood]
        f.line(b, 2 if not brows else 0.1)
    f.line(f'M-2 {cy + 1} Q0 {cy + 6} 3 {cy + 3}', 1.3)
    f.line({'calm': f'M-5 {cy + 12} Q0 {cy + 14} 5 {cy + 12}', 'sad': f'M-5 {cy + 13} Q0 {cy + 10} 5 {cy + 13}', 'stern': f'M-5 {cy + 12} L5 {cy + 12}'}[mood], 1.3)


def doyce_body(f):
    ORANGE = '#b15a22'
    leg(f, -9, -96, '#5e5a52'); leg(f, 9, -96, '#5e5a52', shade=True)
    f.part('M-28 -196 Q-36 -150 -34 -100 Q-33 -76 -28 -64 L28 -64 Q33 -76 34 -100 Q36 -150 28 -196 Q0 -204 -28 -196 Z', ORANGE,
           shade='M8 -202 Q28 -198 28 -196 Q36 -150 34 -100 Q33 -76 28 -64 L14 -64 Q28 -130 8 -202 Z', cross=True)
    f.part('M-8 -194 L8 -194 L6 -120 L-6 -120 Z', '#a89a76', 1.3)
    neck(f, 0, -212, -190, 9, 11, '#d9ad8a')
    f.part('M-11 -198 L11 -198 L8 -188 L-8 -188 Z', '#efe6cf', 1.2)
    f.part('M-26 -194 Q-40 -160 -34 -126 L-24 -126 Q-28 -160 -16 -188 Z', ORANGE, 1.6)
    f.part('M26 -194 Q40 -174 34 -148 L20 -146 Q28 -168 16 -188 Z', ORANGE, 1.6, shade='M26 -194 Q40 -174 34 -148 L20 -146 Q28 -168 16 -188 Z')
    f.ell(-29, -122, 6, 6, '#d9ad8a', 1.2)
    f.part('M8 -160 L54 -150 L52 -140 L6 -150 Z', '#e6ddc4', 1.4); f.ell(53, -145, 3, 5.5, '#d8cfb6', 1.1); f.line('M14 -154 L48 -146', .7, '#34506f')
    f.ell(20, -150, 6, 5, '#d9ad8a', 1.2)


def doyce_head(f):
    cy = -234
    human_head(f, cy, '#d9ad8a', mood='sad')
    f.ell(0, cy + 2, 4.5, 4, '#cf8a6a', 1.2)
    for sx in (-1, 1):
        f.part(f'M{sx * 15} {cy - 4} Q{sx * 26} {cy - 14} {sx * 20} {cy - 22} Q{sx * 14} {cy - 18} {sx * 13} {cy - 10} Z', '#ece7dc', 1.2)
        f.part(f'M{sx * 2} {cy - 9} Q{sx * 8} {cy - 16} {sx * 15} {cy - 10} Q{sx * 9} {cy - 11} {sx * 2} {cy - 9} Z', '#ece7dc', 1.1)
    f.part(f'M-15 {cy + 8} Q-18 {cy + 34} 0 {cy + 38} Q18 {cy + 34} 15 {cy + 8} Q8 {cy + 18} 0 {cy + 16} Q-8 {cy + 18} -15 {cy + 8} Z', '#ece7dc', 1.6)
    strokes(f, [(-8, cy + 22, 0, 6), (0, cy + 24, 0, 7), (8, cy + 22, 0, 6)], .7, .5)


def amy_body(f):
    ROSE = '#b03a5e'
    f.part('M-16 0 q4 -5 9 -3 l0 3 Z', '#201a16', 1.1); f.part('M7 0 q4 -5 9 -3 l0 3 Z', '#201a16', 1.1)
    f.part('M-18 -128 Q-28 -70 -36 -4 Q0 4 36 -4 Q28 -70 18 -128 Z', '#8c8aa0', 1.8, shade='M4 -128 Q24 -76 36 -4 Q24 0 12 0 Q16 -70 4 -128 Z', cross=True)
    f.part('M-16 -184 Q-20 -156 -16 -126 L16 -126 Q20 -156 16 -184 Q0 -188 -16 -184 Z', '#8c8aa0', 1.6)
    neck(f, 0, -198, -182, 6, 7, SKIN)
    # the rose shawl: her one colour
    f.part('M-20 -184 Q0 -176 20 -184 Q26 -160 14 -136 L0 -150 L-14 -136 Q-26 -160 -20 -184 Z', ROSE, 1.6, shade='M4 -180 Q20 -184 20 -184 Q26 -160 14 -136 L6 -146 Q16 -164 4 -180 Z')
    f.line('M-14 -136 l-2 8 M-10 -140 l-1 8 M14 -136 l2 8 M10 -140 l1 8', .8, ROSE)
    f.part('M8 -132 h22 l-3 16 h-16 Z', '#a8824a', 1.4); f.line('M10 -132 q9 -14 18 0', 1.3, '#6a4a2a')
    f.ell(6, -136, 5, 4.5, SKIN, 1.1)


def amy_head(f):
    cy = -214
    human_head(f, cy, mood='sad', r=15)
    f.part(f'M-22 {cy + 4} Q-28 {cy - 36} 0 {cy - 36} Q28 {cy - 36} 22 {cy + 4} Q18 {cy - 18} 0 {cy - 20} Q-18 {cy - 18} -22 {cy + 4} Z', '#cdbb94', 1.6, shade=f'M6 {cy - 36} Q28 {cy - 36} 22 {cy + 4} Q18 {cy - 18} 6 {cy - 20} Z')
    f.line(f'M-18 {cy + 2} Q-10 {cy + 18} -3 {cy + 22} M18 {cy + 2} Q10 {cy + 18} 3 {cy + 22}', 1.4, '#b03a5e')


def nick_body(f):
    BRICK = '#9e3326'
    leg(f, -9, -100, '#4a4540'); leg(f, 9, -100, '#4a4540', shade=True)
    f.part('M-26 -198 Q-34 -150 -32 -100 Q-31 -74 -26 -62 L-4 -68 L0 -112 L4 -68 L26 -62 Q31 -74 32 -100 Q34 -150 26 -198 Q0 -206 -26 -198 Z', BRICK,
           shade='M8 -204 Q26 -200 26 -198 Q34 -150 32 -100 Q31 -74 26 -62 L12 -64 Q24 -130 8 -204 Z', cross=True)
    f.part('M-8 -196 L8 -196 L6 -126 L-6 -126 Z', '#d6c79a', 1.3)
    neck(f, 0, -214, -194, 8, 9, SKIN)
    f.part('M-11 -200 L11 -200 L7 -190 L0 -195 L-7 -190 Z', '#f3ecda', 1.2)
    f.part('M-24 -196 Q-38 -168 -34 -130 L-25 -128 Q-28 -160 -16 -188 Z', BRICK, 1.6)
    f.part('M24 -196 Q44 -178 46 -150 L36 -146 Q34 -170 16 -188 Z', BRICK, 1.6, shade='M24 -196 Q44 -178 46 -150 L36 -146 Q34 -170 16 -188 Z')
    f.ell(-30, -124, 5.5, 6.5, SKIN, 1.2); f.ell(42, -142, 6, 6, SKIN, 1.2)


def nick_head(f):
    cy = -234
    human_head(f, cy, mood='calm')
    f.part(f'M-18 {cy - 10} Q-24 {cy - 34} -4 {cy - 32} Q12 {cy - 42} 22 {cy - 24} Q24 {cy - 12} 18 {cy - 6} Q14 {cy - 22} 2 {cy - 22} Q-10 {cy - 16} -18 {cy - 10} Z', '#6a3f22', 1.6)


def jo_body(f):
    RED = '#c0392b'
    for sx in (-1, 1):
        f.part(f'M{sx * 8 - 5} -84 L{sx * 8 - 6} -14 L{sx * 8 + 6} -14 L{sx * 8 + 5} -84 Z', '#6a5e4c', 1.6)
        f.part(f'M{sx * 8 - 9} 0 Q{sx * 8 - 10} -14 {sx * 8} -15 L{sx * 8 + 10} -12 Q{sx * 8 + 16} -6 {sx * 8 + 14} 0 Z', '#3a3026', 1.6)
    f.part('M-20 -150 Q-26 -110 -24 -78 L-14 -72 L-8 -80 L0 -72 L8 -80 L14 -72 L24 -78 Q26 -110 20 -150 Q0 -156 -20 -150 Z', '#857a62', 1.8,
           shade='M4 -154 Q20 -152 20 -150 Q26 -110 24 -78 L14 -72 Q20 -110 4 -154 Z', cross=True)
    f.line('M-14 -120 l6 4 M10 -98 l6 -4 M-6 -136 l4 6', 1.1)
    neck(f, 0, -162, -146, 6, 7, '#d8b494')
    f.part('M-12 -150 Q0 -142 12 -150 L8 -138 L0 -142 L-8 -138 Z', RED, 1.3)
    f.part('M-20 -148 Q-30 -120 -26 -98 L-18 -98 Q-20 -120 -12 -142 Z', '#857a62', 1.6)
    f.part('M20 -148 Q30 -130 28 -112 L18 -112 Q22 -130 12 -142 Z', '#857a62', 1.6)
    f.ell(-23, -95, 5, 5.5, '#d8b494', 1.1); f.ell(24, -110, 5, 5, '#d8b494', 1.1)
    f.line('M26 -40 L22 -150', 3.2, '#6a4a2e'); f.part('M18 -40 h16 l6 22 h-28 Z', '#b89a5a', 1.4); f.line('M20 -24 l-2 6 M26 -24 v6 M32 -24 l2 6', .8)


def jo_head(f):
    cy = -178
    human_head(f, cy, '#d8b494', mood='sad', r=15)
    f.fill(f'M-10 {cy + 6} q4 3 8 1', '#8a7a6a', .5)
    f.part(f'M-17 {cy - 10} Q-18 {cy - 30} 0 {cy - 30} Q18 {cy - 30} 17 {cy - 10} L24 {cy - 8} Q0 {cy - 16} -20 {cy - 8} Z', '#4a4038', 1.6)


# ------------------------------------------------------------------ registry
CAST = {
    'pug': dict(legs=spr_legs, body=spr_body, head=spr_head, neck=(0, -204), shadow=44),
    'quill': dict(legs=quill_legs, body=quill_body, head=quill_head, neck=(0, -246), shadow=40),
    'badger': dict(legs=snag_legs, body=snag_body, head=snag_head, neck=(0, -196), shadow=34),
    'wobbler': dict(legs=wob_legs, body=wob_body, head=wob_head, neck=(0, -176), shadow=38),
    'hound': dict(legs=tut_legs, body=tut_body, head=tut_head, neck=(0, -202), shadow=34),
    'doyce': dict(legs=lambda f: None, body=doyce_body, head=doyce_head, neck=(0, -206), shadow=36),
    'amy': dict(legs=lambda f: None, body=amy_body, head=amy_head, neck=(0, -192), shadow=32),
    'nicholas': dict(legs=lambda f: None, body=nick_body, head=nick_head, neck=(0, -208), shadow=34),
    'jo': dict(legs=lambda f: None, body=jo_body, head=jo_head, neck=(0, -158), shadow=28),
    'barnacle': dict(legs=lambda f: (bar_leg(-9)(f), bar_leg(9)(f)), body=bar_body, head=bar_head, neck=(0, -206), shadow=36),
}
WALK = {'barnacle': [(bar_leg(-9), (-9, -122)), (bar_leg(9), (9, -122))]}


# ------------------------------------------------------------------ the clerk's family (evening scenes)
def wife_body(f):
    GREEN = '#4f6b55'
    f.part('M-16 0 q4 -5 9 -3 l0 3 Z', '#201a16', 1.1); f.part('M7 0 q4 -5 9 -3 l0 3 Z', '#201a16', 1.1)
    f.part('M-20 -132 Q-30 -70 -40 -4 Q0 5 40 -4 Q30 -70 20 -132 Z', GREEN, 1.8, shade='M4 -132 Q26 -76 40 -4 Q26 0 12 0 Q18 -70 4 -132 Z', cross=True)
    f.part('M-14 -128 Q-18 -60 -20 -10 L20 -10 Q18 -60 14 -128 Z', '#ece3cc', 1.5)            # apron
    f.line('M-10 -100 h20 M-12 -70 h24', .8, '#b8a888')
    f.part('M-18 -194 Q-22 -160 -18 -128 L18 -128 Q22 -160 18 -194 Q0 -198 -18 -194 Z', GREEN, 1.6)
    neck(f, 0, -208, -192, 6, 7, SKIN)
    f.part('M-9 -196 Q0 -188 9 -196 L8 -200 Q0 -194 -8 -200 Z', '#ece3cc', 1.2)
    f.part('M-18 -190 Q-32 -160 -26 -132 L-16 -134 Q-20 -158 -10 -182 Z', GREEN, 1.5)
    f.part('M18 -190 Q32 -160 22 -136 L12 -140 Q22 -160 10 -182 Z', GREEN, 1.5, shade='M18 -190 Q32 -160 22 -136 L16 -138 Q26 -160 14 -186 Z')
    f.ell(-22, -128, 5, 5.5, SKIN, 1.1); f.ell(16, -136, 5, 5, SKIN, 1.1)
    f.part('M-6 -142 h28 v6 h-28 Z', '#efe6cf', 1.1)                                          # a folded cloth over her arm


def wife_head(f):
    cy = -226
    human_head(f, cy, mood='sad', r=15)
    f.part(f'M-17 {cy + 2} Q-22 {cy - 30} 0 {cy - 28} Q22 {cy - 30} 17 {cy + 2} Q14 {cy - 18} 0 {cy - 18} Q-14 {cy - 18} -17 {cy + 2} Z', '#6a4a30', 1.5)
    f.ell(0, cy - 30, 9, 7, '#6a4a30', 1.4)                                                    # bun


def son_body(f):
    for sx in (-1, 1):
        f.part(f'M{sx * 7 - 4} -62 L{sx * 7 - 5} -12 L{sx * 7 + 5} -12 L{sx * 7 + 4} -62 Z', '#5a5048', 1.5)
        f.part(f'M{sx * 7 - 8} 0 Q{sx * 7 - 9} -12 {sx * 7} -13 L{sx * 7 + 8} -10 Q{sx * 7 + 13} -5 {sx * 7 + 12} 0 Z', '#3a3026', 1.4)
    f.part('M-16 -118 Q-20 -90 -18 -60 L18 -60 Q20 -90 16 -118 Q0 -124 -16 -118 Z', '#7a6a8a', 1.7, shade='M4 -122 Q16 -120 16 -118 Q20 -90 18 -60 L10 -60 Q16 -100 4 -122 Z', cross=True)
    neck(f, 0, -130, -116, 5, 6, SKIN)
    f.part('M-10 -120 Q0 -112 10 -120 L8 -112 L0 -116 L-8 -112 Z', '#efe6cf', 1.1)
    f.part('M-16 -116 Q-24 -94 -20 -76 L-13 -76 Q-15 -96 -8 -110 Z', '#7a6a8a', 1.4)
    f.part('M16 -116 Q24 -94 20 -76 L13 -76 Q15 -96 8 -110 Z', '#7a6a8a', 1.4)
    f.ell(-17, -73, 4, 4.5, SKIN, 1); f.ell(17, -73, 4, 4.5, SKIN, 1)


def son_head(f):
    cy = -146
    human_head(f, cy, mood='calm', r=14)
    f.part(f'M-15 {cy - 8} Q-16 {cy - 28} 0 {cy - 28} Q16 {cy - 28} 15 {cy - 8} L22 {cy - 6} Q0 {cy - 14} -18 {cy - 6} Z', '#3a4a5a', 1.5)


def girl_body(f):
    f.part('M-10 0 q3 -4 7 -2 l0 2 Z', '#201a16', 1); f.part('M4 0 q3 -4 7 -2 l0 2 Z', '#201a16', 1)
    f.line('M-6 -2 V-26 M6 -2 V-26', 2.6, '#e8dcc8')
    f.part('M-12 -82 Q-20 -50 -24 -24 Q0 -18 24 -24 Q20 -50 12 -82 Z', '#b0503a', 1.6, shade='M3 -82 Q16 -52 24 -24 Q16 -22 8 -22 Q12 -52 3 -82 Z')
    f.part('M-9 -80 Q-12 -50 -14 -28 L14 -28 Q12 -50 9 -80 Z', '#f3ecda', 1.3)                  # pinafore
    neck(f, 0, -92, -80, 4, 5, SKIN)
    f.part('M-11 -80 Q-18 -64 -14 -52 L-9 -52 Q-11 -64 -6 -76 Z', '#b0503a', 1.2)
    f.part('M11 -80 Q18 -64 14 -52 L9 -52 Q11 -64 6 -76 Z', '#b0503a', 1.2)
    f.ell(-12, -50, 3.5, 3.5, SKIN, .9); f.ell(12, -50, 3.5, 3.5, SKIN, .9)
    # a rag doll
    f.ell(18, -58, 5, 5, '#efe3c8', 1); f.part('M14 -54 h9 l3 16 h-15 Z', '#34506f', 1)


def girl_head(f):
    cy = -106
    human_head(f, cy, mood='calm', r=13)
    f.part(f'M-14 {cy + 6} Q-18 {cy - 26} 0 {cy - 24} Q18 {cy - 26} 14 {cy + 6} Q10 {cy - 14} 0 {cy - 14} Q-10 {cy - 14} -14 {cy + 6} Z', '#a8723a', 1.4)
    f.line(f'M-14 {cy + 4} q-4 10 -2 18 M14 {cy + 4} q4 10 2 18', 3, '#a8723a')
    f.ell(10, cy - 18, 4, 3, '#b0503a', .8)


CAST.update({
    'wife': dict(legs=lambda f: None, body=wife_body, head=wife_head, neck=(0, -206), shadow=34),
    'son': dict(legs=lambda f: None, body=son_body, head=son_head, neck=(0, -128), shadow=24),
    'girl': dict(legs=lambda f: None, body=girl_body, head=girl_head, neck=(0, -90), shadow=20),
})


def markup(kind, mode):
    if kind == 'you':
        return clerk({'walk': 'walk', 'idle': 'idle', 'talk': 'talk', 'hide': 'hide'}[mode])
    p = CAST[kind]
    return assemble(p, mode if mode in ('idle', 'talk', 'walk') else 'idle', p['neck'], WALK.get(kind))
