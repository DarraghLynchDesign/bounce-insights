"""Exploration sheet: sleeker 'un' wave marks, lighter weights, one-line lockups, gradient worlds."""
import re, math, sys
B = '/home/user/bounce-insights/bounce-insights-brand'
INK, PINK, MINT, PAPER = '#180916', '#E14ED2', '#3EDADA', '#F7F4F6'

def letters(weight):
    s = open(f'{B}/.work/x-{weight}.svg').read()
    return [m.group(1) for m in re.finditer(r'<path[^>]*? d="([^"]+)"', s)]

def shift(d, dx, dy=0):
    out = []
    for cmd, args in re.findall(r'([MLQCZ])([^MLQCZ]*)', d):
        n = [float(x) for x in re.findall(r'-?\d*\.?\d+', args)]
        out.append(cmd + ' '.join(f"{n[i]+dx:.2f} {n[i+1]+dy:.2f}" for i in range(0, len(n), 2)))
    return ''.join(out)

# ---------- wave centrelines (local coords: x from 0, baseline 0, up negative) ----------
def chain(pts):
    """pts: list of (x, y, tx, ty, kin, kout): anchor, unit tangent, handle lengths."""
    d = f"M{pts[0][0]:.2f} {pts[0][1]:.2f}"
    segs = []
    for p, q in zip(pts, pts[1:]):
        c1 = (p[0] + p[2] * p[5], p[1] + p[3] * p[5])
        c2 = (q[0] - q[2] * q[4], q[1] - q[3] * q[4])
        d += f"C{c1[0]:.2f} {c1[1]:.2f} {c2[0]:.2f} {c2[1]:.2f} {q[0]:.2f} {q[1]:.2f}"
        segs.append(((p[0], p[1]), c1, c2, (q[0], q[1])))
    return d, segs

def bez(seg, t):
    (x0, y0), (x1, y1), (x2, y2), (x3, y3) = seg
    u = 1 - t
    x = u**3*x0 + 3*u*u*t*x1 + 3*u*t*t*x2 + t**3*x3
    y = u**3*y0 + 3*u*u*t*y1 + 3*u*t*t*y2 + t**3*y3
    dx = 3*u*u*(x1-x0) + 6*u*t*(x2-x1) + 3*t*t*(x3-x2)
    dy = 3*u*u*(y1-y0) + 6*u*t*(y2-y1) + 3*t*t*(y3-y2)
    return x, y, dx, dy

def ribbon(segs, wfun, n=40):
    """Variable-width outline of a centreline. wfun(dx, dy) -> width."""
    L, R = [], []
    for seg in segs:
        for i in range(n + (1 if seg is segs[-1] else 0)):
            x, y, dx, dy = bez(seg, i / n)
            m = math.hypot(dx, dy) or 1
            nx, ny = -dy / m, dx / m
            w = wfun(dx / m, dy / m) / 2
            L.append((x + nx*w, y + ny*w)); R.append((x - nx*w, y - ny*w))
    pts = L + R[::-1]
    return 'M' + 'L'.join(f"{x:.2f} {y:.2f}" for x, y in pts) + 'Z'

V = 0.7071
def unit(dx, dy):
    m = math.hypot(dx, dy); return dx/m, dy/m
def waves(s, xh):
    """Wide, sine-like waves in absolute units (xh ~106). Return name -> (d, segs, right, note)."""
    W = {}
    # A: upright sine: vertical-ish ends, round crests, no straights
    a = unit(.18, 1)
    p = [(0, -xh*.95, a[0], a[1], 0, xh*.42), (58, 0, 1, 0, 34, 40), (150, -xh*1.36, 1, 0, 40, 34), (208, -xh*.1, a[0], a[1], xh*.5, 0)]
    d, sg = chain(p); W['A'] = (d, sg, 214, 'Sine')
    # B: open wave, diagonal ends, lands higher than it starts
    a = unit(.55, .83)
    p = [(0, -xh*.8, a[0], a[1], 0, 42), (66, 0, 1, 0, 40, 50), (170, -xh*1.32, 1, 0, 48, 40), (236, -xh*.45, a[0], a[1], 34, 0)]
    d, sg = chain(p); W['B'] = (d, sg, 244, 'Open wave')
    # D: spring: shallow dip, tall leap, round ends
    a = unit(.5, .87)
    p = [(0, -xh*.6, a[0], a[1], 0, 34), (52, 0, 1, 0, 30, 54), (162, -xh*1.45, 1, 0, 40, 34), (222, -xh*.35, unit(.35,.94)[0], unit(.35,.94)[1], 34, 0)]
    d, sg = chain(p); W['D'] = (d, sg, 226, 'Spring')
    return W

def fill_svg(d, segs, s, kind):
    if kind == 'ribbon':
        return f'<path d="{ribbon(segs, lambda tx, ty: s*(0.5 + 0.8*abs(ty)))}" fill="FILL"/>'
    cap = 'round' if kind == 'round' else 'butt'
    return f'<path d="{d}" fill="none" stroke="FILL" stroke-width="{s:.2f}" stroke-linecap="{cap}"/>'

MARKS = [('A', 'butt'), ('B', 'butt'), ('B', 'ribbon'), ('D', 'round')]

def lockup(weight, mark, kind, colour_rest=INK, insights=True, gap=None):
    P = letters(weight)
    meta = {400: (105.4, 14.0, 226.8, 466.6), 500: (106.0, 20.4, 232.0, 475.0)}[weight]
    xh, s, o_right, c_x = meta
    sw = s * 1.15  # wave a touch heavier than the stem
    W = waves(sw, xh)
    d, segs, right, _ = W[mark]
    g = gap or s * 0.9
    x0 = o_right + g + sw / 2
    dx = (x0 + right + g) - c_x
    body = ''.join(f'<path d="{P[i]}"/>' for i in (0, 1))
    end = 13 if insights else 5
    body += ''.join(f'<path d="{shift(P[i], dx)}"/>' for i in range(4, end + 1))
    wv = fill_svg(d, segs, sw, kind).replace('FILL', PINK)
    top = -max(xh * 1.45, 150) - 8
    last = {400: 1337.6 + 85.8, 500: 1372 + 91}[weight] if insights else {400: 573.6 + 96, 500: 585.2 + 100}[weight]
    xmax = last + dx + 6
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="6 {top:.1f} {xmax-6:.1f} {-top+46:.1f}">'
            f'<g fill="{colour_rest}">{body}</g><g transform="translate({x0:.2f},0)">{wv}</g></svg>')

def mark_svg(mark, kind, fill=PINK, plate=None, s=24.0, xh=106.0, size=64, pad=8):
    W = waves(s, xh)
    d, segs, right, _ = W[mark]
    w = right + s; h = xh * 1.5 + s
    k = (size - 2 * pad) / max(w, h)
    tx = size / 2 - k * (right / 2)
    ty = size / 2 + k * (xh * 1.45 / 2)
    pl = f'<rect width="{size}" height="{size}" rx="{size*.22}" fill="{plate}"/>' if plate else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}">{pl}'
            f'<g transform="translate({tx:.2f},{ty:.2f}) scale({k:.4f})">{fill_svg(d, segs, s, kind).replace("FILL", fill)}</g></svg>')

def ribbon_world(mark, kind, ground, stops, grain=.35, w=800, h=450, scale=2.9, ox=-90, oy=400, sid='r'):
    s = 26.0
    d, segs, right, _ = waves(s, 106.0)[mark]
    grad = ''.join(f'<stop offset="{i/(len(stops)-1):.2f}" stop-color="{c}"/>' for i, c in enumerate(stops))
    shape = fill_svg(d, segs, s, kind).replace('FILL', f'url(#{sid}g)')
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">'
            f'<defs><linearGradient id="{sid}g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="{right}" y2="0">{grad}</linearGradient>'
            f'<filter id="{sid}n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 1.4 -.2"/></filter></defs>'
            f'<rect width="{w}" height="{h}" fill="{ground}"/>'
            f'<g transform="translate({ox},{oy}) scale({scale})">{shape}</g>'
            f'<rect width="{w}" height="{h}" filter="url(#{sid}n)" opacity="{grain}" style="mix-blend-mode:overlay"/></svg>')

if __name__ == '__main__':
    cards = []
    for i, (m, k) in enumerate(MARKS):
        label = ['1 · Sine', '2 · Open wave', '3 · Ribbon (thick to thin)', '4 · Spring'][i]
        note = ['Upright like today, but one continuous curve: no straights, no 180° turns.',
                'Wider and calmer. Ends cut on the angle, and it lands higher than it starts.',
                'Same path as 2, drawn like a pen stroke: heavy on the rise, fine on the turns.',
                'Steep climb, short drop, round ends: the most playful of the four.'][i]
        cards.append(f'''<section class="card"><h3>{label}</h3><p>{note}</p>
<div class="marks"><div class="big">{mark_svg(m,k,size=160,pad=18)}</div>
<div class="sm">{mark_svg(m,k,INK,PINK,s=30)}<span>{mark_svg(m,k,INK,PINK,s=34)}</span></div></div>
<div class="lk">{lockup(500,m,k)}</div><div class="lk light">{lockup(400,m,k)}</div>
<div class="lk dark">{lockup(500,m,k,PAPER)}</div></section>''')
    worlds = [
        ('A · Ribbon on Ink', ribbon_world('B', 'ribbon', INK, [PINK, '#F28BE6', '#9FE9E9', MINT], sid='w1')),
        ('B · Ribbon on Paper', ribbon_world('A', 'butt', PAPER, [PINK, '#EE8CE3', MINT], sid='w2', scale=2.6, ox=120, oy=420)),
        ('C · Two ribbons, crossing', ribbon_world('B', 'ribbon', '#2A0F27', [MINT, '#8FE7E7', '#F0A0E8', PINK], sid='w3', scale=4.2, ox=-250, oy=520).replace('</svg>', '') +
         f'<g transform="translate(160,360) scale(2.6)">' + fill_svg(*waves(26.0,106.0)['B'][:2], 26.0, 'ribbon').replace('FILL', PINK) + '</g></svg>'),
    ]
    wl = ''.join(f'<figure><div class="wv">{svg}</div><figcaption>{t}</figcaption></figure>' for t, svg in worlds)
    html = f'''<!doctype html><meta charset="utf-8"><style>
@font-face{{font-family:GS;src:url(../fonts/general-sans-500.woff2)}}@font-face{{font-family:GS4;src:url(../fonts/general-sans-400.woff2)}}
body{{margin:0;background:#2a2228;font-family:GS4,sans-serif;color:{PAPER};width:1800px;padding:50px 60px;box-sizing:border-box}}
h1{{font-family:GS;font-weight:500;font-size:40px;letter-spacing:-.02em;margin:0 0 6px}} .lede{{margin:0 0 34px;font-size:18px;color:#cbbfc8}}
.grid{{display:grid;grid-template-columns:1fr 1fr;gap:24px}}
.card{{background:{PAPER};color:{INK};border-radius:6px;padding:30px 34px}}
.card h3{{font-family:GS;font-weight:500;font-size:24px;margin:0}} .card p{{margin:6px 0 18px;color:#5A5560;font-size:16px}}
.marks{{display:flex;align-items:center;gap:30px}} .big svg{{width:160px;height:160px;display:block}}
.sm{{display:flex;align-items:flex-end;gap:16px}} .sm svg{{width:64px;height:64px;display:block}} .sm span svg{{width:16px;height:16px}}
.lk{{margin-top:20px;padding:22px 0;border-top:1px solid #E4DDE2}} .lk svg{{height:74px;display:block}}
.lk.dark{{background:{INK};margin:20px -34px -30px;padding:26px 34px;border:0;border-radius:0 0 6px 6px}}
h2{{font-family:GS;font-weight:500;font-size:30px;margin:50px 0 16px}}
.worlds{{display:grid;grid-template-columns:repeat(3,1fr);gap:24px}} .wv svg{{width:100%;height:auto;display:block;border-radius:4px}}
figure{{margin:0}} figcaption{{margin-top:10px;font-size:16px;color:#cbbfc8}}
</style><body><h1>Bounce Insights: the wave, redrawn</h1>
<p class="lede">Four sleeker marks. Each row: the mark, the app icon at 64 and 16 px, then "bounce insights" on one line in General Sans Medium, Regular, and reversed.</p>
<div class="grid">{''.join(cards)}</div>
<h2>Gradients: the mark becomes the gradient</h2>
<p class="lede">The pink-to-mint tubes, made flat: the wave drawn huge with the gradient running along it, with grain. Crisp edges instead of blurred blobs.</p>
<div class="worlds">{wl}</div></body>'''
    open(f'{B}/.work/explore.html', 'w').write(html)
