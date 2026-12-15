"""Characters drawn as Victorian book illustrations (Phiz / Grandville / Tenniel):
longer proportions, own silhouette per character, cross-hatched shading,
muted colours with ONE strong accent colour each. Feet at (0,0), y up is negative."""

INK = '#2a1d16'
HATCH = '''<pattern id="bh1" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 2H4" stroke="#2a1d16" stroke-width=".8" opacity=".7"/></pattern>
<pattern id="bh2" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-40)"><path d="M0 2H4" stroke="#2a1d16" stroke-width=".7" opacity=".55"/></pattern>
<pattern id="bh3" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(80)"><path d="M0 1.5H3" stroke="#2a1d16" stroke-width=".6" opacity=".45"/></pattern>'''


class Fig:
    def __init__(self):
        self.out = []

    def part(self, d, fill, lw=2.0, shade=None, cross=False, op=1):
        self.out.append(f'<path d="{d}" fill="{fill}" opacity="{op}" stroke="{INK}" stroke-width="{lw}" stroke-linejoin="round" stroke-linecap="round"/>')
        if shade:
            self.out.append(f'<path d="{shade}" fill="url(#bh1)"/>')
            if cross:
                self.out.append(f'<path d="{shade}" fill="url(#bh2)"/>')

    def fill(self, d, fill, op=1):
        self.out.append(f'<path d="{d}" fill="{fill}" opacity="{op}"/>')

    def line(self, d, lw=1.2, col=INK, op=1):
        self.out.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{lw}" stroke-linecap="round" stroke-linejoin="round" opacity="{op}"/>')

    def dot(self, x, y, r, col=INK, stroke=None, lw=1):
        s = f' stroke="{stroke}" stroke-width="{lw}"' if stroke else ''
        self.out.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{col}"{s}/>')

    def ell(self, x, y, rx, ry, fill, lw=1.6, rot=0):
        self.out.append(f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{fill}" stroke="{INK}" stroke-width="{lw}" transform="rotate({rot},{x},{y})"/>')

    def raw(self, s):
        self.out.append(s)

    def svg(self):
        return ''.join(self.out)


def strokes(f, pts, lw=0.9, op=0.7, col=INK):
    """short fur / feather strokes: list of (x, y, dx, dy)"""
    f.line(''.join(f'M{x} {y}l{dx} {dy}' for x, y, dx, dy in pts), lw, col, op)


# ------------------------------------------------------------------ Mr Sprodgkin, cashier (pug)
def sprodgkin():
    f = Fig()
    PLUM, PLUM_D = '#74276f', '#4b1a48'      # the one strong colour
    MUST, FAWN, MASK = '#b39a62', '#c6a67c', '#3e3029'
    TROU, CREAM = '#8a8378', '#efe6cf'
    f.raw('<ellipse cx="0" cy="0" rx="44" ry="7" fill="#2a1d16" opacity=".2"/>')
    # coat tails behind
    f.part('M-44 -152 Q-60 -104 -56 -42 L-38 -36 Q-42 -76 -32 -108 Z', PLUM, shade='M-44 -152 Q-60 -104 -56 -42 L-48 -40 Q-52 -96 -40 -140 Z', cross=True)
    f.part('M44 -152 Q60 -104 56 -42 L38 -36 Q42 -76 32 -108 Z', PLUM_D, shade='M44 -152 Q60 -104 56 -42 L38 -36 Q42 -76 32 -108 Z')
    # short striped legs
    for x0, x1, x2, x3 in ((-26, -29, -9, -6), (6, 9, 29, 26)):
        f.part(f'M{x0} -74 L{x1} -14 L{x2} -14 L{x3} -74 Z', TROU, lw=1.8, shade=f'M{x2 - 7} -74 L{x2 - 6} -14 L{x2} -14 L{x3} -74 Z' if x0 > 0 else None)
        f.line(''.join(f'M{x0 + 4 + k * 5} -72 L{x1 + 4 + k * 5} -16' for k in range(4)), .6, INK, .5)
    # spats and shoes
    f.part('M-29 -22 h20 v10 h-20 Z', CREAM, lw=1.4); f.part('M9 -22 h20 v10 h-20 Z', CREAM, lw=1.4)
    f.part('M-38 -1 Q-38 -14 -26 -14 L-8 -14 Q-5 -7 -3 0 Z', '#26201c', lw=1.8)
    f.part('M3 0 Q5 -7 8 -14 L26 -14 Q38 -14 38 -1 Z', '#26201c', lw=1.8)
    # the great belly in a mustard waistcoat
    f.part('M-32 -162 Q-58 -126 -50 -92 Q-40 -68 -14 -66 L0 -56 L14 -66 Q40 -68 50 -92 Q58 -126 32 -162 Z', MUST,
           shade='M20 -160 Q56 -128 50 -92 Q40 -70 14 -66 L4 -58 Q44 -84 20 -160 Z', cross=True)
    f.line('M-40 -128 Q-44 -104 -34 -84', 1.2, '#efe2b8', .9)
    for k in range(6): f.dot(0 + (k - 3) * .6, -150 + k * 15, 2.2, '#e8d9a8', INK, .9)
    f.line('M-38 -112 q8 2 14 0 M24 -112 q8 2 14 0', 1.1)
    # open frock coat, front panels
    f.part('M-44 -190 Q-64 -150 -60 -108 Q-56 -80 -44 -70 L-34 -78 Q-48 -114 -38 -156 L-20 -188 Z', PLUM,
           shade='M-44 -190 Q-64 -150 -60 -108 Q-56 -80 -44 -70 L-48 -96 Q-56 -140 -40 -184 Z')
    f.part('M44 -190 Q64 -150 60 -108 Q56 -80 44 -70 L34 -78 Q48 -114 38 -156 L20 -188 Z', PLUM,
           shade='M44 -190 Q64 -150 60 -108 Q56 -80 44 -70 L34 -78 Q48 -114 38 -156 L20 -188 Z', cross=True)
    f.part('M-20 -190 L-38 -154 L-28 -150 L-12 -182 Z', PLUM_D, lw=1.6)
    f.part('M20 -190 L38 -154 L28 -150 L12 -182 Z', PLUM_D, lw=1.6)
    # watch chain and fob
    f.line('M-30 -120 Q0 -104 30 -120', 2.2, '#c9a03c'); f.ell(0, -104, 5, 5, '#d8b24a', 1.2)
    # arms akimbo, thumbs hooked in the waistcoat
    # arms akimbo: elbows out, paws on the hips
    f.part('M-42 -192 Q-66 -182 -74 -152 Q-72 -138 -40 -122 L-36 -134 Q-58 -144 -58 -156 Q-54 -172 -36 -182 Z', PLUM,
           shade='M-42 -192 Q-66 -182 -74 -152 Q-72 -140 -62 -136 Q-66 -164 -44 -186 Z')
    f.part('M42 -192 Q66 -182 74 -152 Q72 -138 40 -122 L36 -134 Q58 -144 58 -156 Q54 -172 36 -182 Z', PLUM,
           shade='M42 -192 Q66 -182 74 -152 Q72 -138 40 -122 L36 -134 Q58 -144 58 -156 Q54 -172 36 -182 Z', cross=True)
    f.ell(-37, -127, 7, 5.5, FAWN, 1.3); f.ell(37, -127, 7, 5.5, FAWN, 1.3)
    f.line('M-70 -150 l8 3 M70 -150 l-8 3', 1.6, PLUM_D)
    # stock and cravat, a thick neck
    f.part('M-16 -196 L16 -196 L12 -160 L-12 -160 Z', CREAM, lw=1.6)
    f.part('M-14 -194 Q0 -186 14 -194 L7 -176 L0 -182 L-7 -176 Z', '#e9dfc6', lw=1.4); f.dot(0, -180, 2, '#c9a03c')
    f.part('M-24 -200 Q0 -190 24 -200 L22 -210 Q0 -202 -22 -210 Z', FAWN, lw=1.6, shade='M8 -204 Q18 -205 23 -208 L22 -201 Q14 -198 8 -198 Z')
    # head, small for the body, tilted up in self-regard
    f.raw('<g transform="rotate(-7,0,-206)">')
    f.part('M-29 -224 Q-31 -258 0 -260 Q31 -258 29 -224 Q27 -204 0 -200 Q-27 -204 -29 -224 Z', FAWN,
           shade='M10 -258 Q31 -256 29 -224 Q27 -206 8 -201 Q22 -226 10 -258 Z')
    f.part('M-27 -250 Q-46 -248 -42 -226 Q-36 -232 -25 -236 Z', MASK, lw=1.5)
    f.part('M27 -250 Q46 -248 42 -226 Q36 -232 25 -236 Z', MASK, lw=1.5)
    f.part('M-14 -221 Q0 -229 14 -221 Q17 -207 0 -203 Q-17 -207 -14 -221 Z', MASK, lw=1.6)
    f.ell(0, -220, 6, 4.2, '#15100d', 1)
    f.line('M-10 -208 Q0 -205 10 -208', 1.3, '#c6a67c', .8)
    f.part('M2 -206 l3 4 l3 -4 Z', '#f6f0e0', .8)
    f.line('M-13 -246 Q0 -251 13 -246 M-9 -240 Q0 -243 9 -240 M-3 -236 v6 M3 -236 v6', 1.1)
    for sx in (-1, 1):
        f.ell(sx * 13, -231, 4.2, 3.3, '#f2ead6', 1.1); f.dot(sx * 13 + .5, -230.5, 1.9)
        f.line(f'M{sx * 19} -236 Q{sx * 13} -238 {sx * 7} -233', 2.2)
    f.raw('<circle cx="13" cy="-231" r="7" fill="none" stroke="#c9a03c" stroke-width="1.6"/>')
    f.line('M20 -229 q10 16 4 40', .9, '#c9a03c')
    strokes(f, [(-24, -214, -3, 3), (-22, -208, -3, 4), (22, -212, 3, 3), (24, -218, 3, 2), (-20, -250, -1, -3), (18, -252, 2, -3)])
    f.raw('</g>')
    return f.svg()


# ------------------------------------------------------------------ Miss Quill, Records (owl)
def quill():
    f = Fig()
    GREEN, GREEN_D = '#1f6b5c', '#134a40'     # the one strong colour
    PLUME, DISC, CREAM, GLOVE = '#857560', '#d2c3a2', '#efe6cf', '#cfc6b6'
    f.raw('<ellipse cx="0" cy="0" rx="40" ry="6" fill="#2a1d16" opacity=".2"/>')
    # a narrow bell of a skirt
    f.part('M-24 -158 Q-36 -96 -46 -4 Q0 6 46 -4 Q36 -96 24 -158 Z', GREEN,
           shade='M6 -158 Q30 -100 46 -4 Q30 2 16 2 Q22 -90 6 -158 Z', cross=True)
    f.line('M-8 -150 Q-14 -76 -20 -2 M10 -150 Q12 -80 18 0 M-20 -120 Q-30 -60 -36 -3', 1.1, INK, .8)
    f.part('M-18 0 q4 -6 10 -4 l0 4 Z', '#201a16', 1.2); f.part('M8 0 q4 -6 10 -4 l0 4 Z', '#201a16', 1.2)
    # long bodice, buttoned to the chin
    f.part('M-22 -232 Q-27 -196 -21 -156 L21 -156 Q27 -196 22 -232 Q0 -238 -22 -232 Z', GREEN,
           shade='M6 -234 Q24 -230 22 -232 Q27 -196 21 -156 L10 -156 Q16 -196 6 -234 Z')
    for k in range(7): f.dot(0, -226 + k * 10, 1.6, CREAM, INK, .7)
    f.part('M-22 -160 h44 v6 h-44 Z', GREEN_D, 1.4)
    # chatelaine of keys
    f.line('M14 -154 q2 20 -2 40 M14 -154 q8 18 8 34', 1.3, '#c9a03c')
    f.part('M10 -116 l-3 8 l4 2 l1 -4 l2 1 l1 -4 Z', '#d8b24a', .9); f.part('M20 -122 l1 9 l4 0 l0 -3 l2 0 l0 -3 Z', '#d8b24a', .9)
    # sleeves, hands folded round a card
    f.part('M-22 -230 Q-38 -208 -36 -180 Q-32 -158 -10 -152 L-6 -162 Q-24 -168 -22 -196 Z', GREEN,
           shade='M-22 -230 Q-38 -208 -36 -180 Q-34 -168 -28 -162 Q-32 -196 -22 -224 Z')
    f.part('M22 -230 Q38 -208 36 -180 Q32 -158 10 -152 L6 -162 Q24 -168 22 -196 Z', GREEN,
           shade='M22 -230 Q38 -208 36 -180 Q32 -158 10 -152 L6 -162 Q24 -168 22 -196 Z', cross=True)
    f.part('M-14 -172 l22 -4 l3 15 l-22 4 Z', '#f6f0e0', 1.3); f.line('M-10 -167 l14 -3 M-9 -162 l10 -2', .7)
    f.ell(-8, -158, 7, 5, GLOVE, 1.2); f.ell(8, -158, 7, 5, GLOVE, 1.2)
    # high lace collar
    f.part('M-15 -232 L15 -232 L13 -246 L-13 -246 Z', CREAM, 1.4)
    f.line('M-13 -246' + ''.join(f'q2 -3 4 0' for _ in range(7)), .9)
    # feathered head: narrow, upright, with ear tufts
    f.part('M-18 -296 L-36 -314 L-27 -300 L-34 -304 L-22 -292 Z', PLUME, 1.4)
    f.part('M18 -296 L36 -314 L27 -300 L34 -304 L22 -292 Z', PLUME, 1.4, shade='M18 -296 L36 -314 L27 -300 L34 -304 L22 -292 Z')
    f.part('M-26 -244 Q-36 -272 -25 -294 Q-12 -306 0 -302 Q12 -306 25 -294 Q36 -272 26 -244 Q0 -236 -26 -244 Z', PLUME,
           shade='M10 -304 Q22 -300 25 -294 Q36 -272 26 -244 Q16 -240 8 -240 Q26 -272 10 -304 Z', cross=True)
    strokes(f, [(-20, -250, 3, -4), (-14, -246, 3, -4), (20, -250, -3, -4), (14, -246, -3, -4), (-22, -270, 2, -4), (22, -270, -2, -4), (-16, -300, 1, -6), (16, -300, -1, -6)], .9, .8)
    # facial disc, two pale halves meeting at the beak
    f.part('M-1 -254 Q-8 -244 -21 -251 Q-30 -267 -23 -283 Q-9 -290 -1 -278 Z', DISC, 1.4)
    f.part('M1 -254 Q8 -244 21 -251 Q30 -267 23 -283 Q9 -290 1 -278 Z', DISC, 1.4)
    strokes(f, [(-12, -252, -2, 3), (-18, -258, -3, 2), (12, -252, 2, 3), (18, -258, 3, 2)], .7, .6)
    # small, severe eyes behind a pince-nez
    for sx in (-1, 1):
        f.ell(sx * 10, -267, 5.2, 5.2, '#d79a2c', 1.2); f.dot(sx * 10, -266.5, 2.4, '#120c08')
        f.line(f'M{sx * 17} -274 L{sx * 3} -270', 2.6)
    f.raw('<circle cx="-10" cy="-267" r="7.4" fill="none" stroke="#c9a03c" stroke-width="1.5"/><circle cx="10" cy="-267" r="7.4" fill="none" stroke="#c9a03c" stroke-width="1.5"/>')
    f.line('M-3 -268 q3 -3 6 0', 1.4, '#c9a03c'); f.line('M17 -265 q8 20 -2 34', .9, '#c9a03c')
    f.part('M-3.5 -262 Q0 -266 3.5 -262 Q3 -252 0 -248 Q-1 -252 -3.5 -262 Z', '#4a3a2a', 1.1)
    return f.svg()
