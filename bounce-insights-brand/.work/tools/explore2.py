"""Round 2: twelve variants of the open wave, and lockups that keep 'bounce insights' fully spelled."""
import re, math, sys
sys.path.insert(0, '/home/user/bounce-insights/bounce-insights-brand/.work/tools')
from explore import chain, bez, ribbon, unit, letters, shift, B, INK, PINK, MINT, PAPER

SLATE, PLUM = '#5A5560', '#8B0081'
XH = 106.0


def wave(xh=XH, h0=.8, vx=66, px=170, ph=1.32, ex=236, eh=.45, a0=(.55, .83), a1=(.55, .83),
         k0=42, kv=(40, 50), kp=(48, 40), k1=34):
    a0 = unit(*a0); a1 = unit(*a1)
    p = [(0, -xh*h0, a0[0], a0[1], 0, k0), (vx, 0, 1, 0, kv[0], kv[1]),
         (px, -xh*ph, 1, 0, kp[0], kp[1]), (ex, -xh*eh, a1[0], a1[1], k1, 0)]
    return chain(p)


def bbox(segs, pad):
    xs, ys = [], []
    for sg in segs:
        for i in range(41):
            x, y, _, _ = bez(sg, i / 40); xs.append(x); ys.append(y)
    return min(xs) - pad, min(ys) - pad, max(xs) + pad, max(ys) + pad


REF = dict()
VARIANTS = [
    ('1', 'As shown', 'The open wave from last round, for reference.', REF, dict(sw=24)),
    ('2', 'Fine', 'Same curve, a lighter line. Closer to the Medium type.', REF, dict(sw=17)),
    ('3', 'Bold', 'A heavier line that holds up as a 16 px favicon.', REF, dict(sw=33)),
    ('4', 'Round ends', 'Softer and friendlier; less like a chart line.', REF, dict(sw=26, cap='round')),
    ('5', 'Long and low', 'Wider, flatter, calmer. Reads as a horizon more than a jump.',
     dict(h0=.62, vx=86, px=214, ph=1.0, ex=300, eh=.3, a0=(.7, .7), a1=(.7, .7), k0=48, kv=(50, 60), kp=(60, 50), k1=40), dict(sw=24)),
    ('6', 'High lift', 'A shallow dip and a big rebound: the bounce made obvious.',
     dict(h0=.55, vx=58, px=168, ph=1.62, ex=232, eh=.62, kv=(34, 58), kp=(50, 38)), dict(sw=24)),
    ('7', 'Level', 'Starts and ends at the same height: a calm, even S.',
     dict(h0=.66, ex=236, eh=.66, a1=(.55, .83)), dict(sw=24)),
    ('8', 'Carry on', 'The end flattens out instead of dropping, like it keeps moving.',
     dict(ph=1.3, ex=262, eh=.95, a1=(.92, .4), kp=(48, 44), k1=30), dict(sw=24)),
    ('9', 'Gradient line', 'Pink into mint along the stroke. The tubes, as a line.', REF, dict(sw=26, fill='grad')),
    ('10', 'Two-tone', 'Pink dip, mint rebound. Same shape, the colour does the work.', REF, dict(sw=26, fill='two')),
    ('11', 'Double', 'Two lines in step, pink and mint. The tubes, simplified.', REF, dict(sw=17, fill='double')),
    ('12', 'With the ball', 'A dot where the wave lets go, like a ball leaving the bounce.', REF, dict(sw=24, dot=True)),
]


def mark_inner(params, sw, fill=PINK, cap='butt', mode=None, dot=False, uid='m', ink=None):
    """SVG elements for one wave, in local units. Returns (svg, bbox)."""
    d, segs = wave(**params)
    x0, y0, x1, y1 = bbox(segs, sw / 2 + 1)
    defs, out = '', ''
    line = lambda col, w=sw, extra='': f'<path d="{d}" fill="none" stroke="{col}" stroke-width="{w:.2f}" stroke-linecap="{cap}"{extra}/>'
    if mode == 'grad':
        defs = (f'<linearGradient id="{uid}g" gradientUnits="userSpaceOnUse" x1="{x0}" y1="0" x2="{x1}" y2="0">'
                f'<stop offset="0" stop-color="{PINK}"/><stop offset=".45" stop-color="#EE8CE3"/><stop offset="1" stop-color="{MINT}"/></linearGradient>')
        out = line(f'url(#{uid}g)')
    elif mode == 'two':
        # cut on the rise, at the midpoint of the second segment, square to the stroke
        x, y, dx, dy = bez(segs[1], .5)
        m = math.hypot(dx, dy); nx, ny = -dy / m, dx / m
        far = 400
        poly = f'{x+nx*far-dx/m*far},{y+ny*far-dy/m*far} {x-nx*far-dx/m*far},{y-ny*far-dy/m*far} {x-nx*far-dx/m*2*far},{y-ny*far-dy/m*2*far} {x+nx*far-dx/m*2*far},{y+ny*far-dy/m*2*far}'
        defs = f'<clipPath id="{uid}c"><polygon points="{x+nx*far},{y+ny*far} {x-nx*far},{y-ny*far} {x-nx*far-dx/m*far*3},{y-ny*far-dy/m*far*3} {x+nx*far-dx/m*far*3},{y+ny*far-dy/m*far*3}"/></clipPath>'
        out = line(MINT if ink is None else ink) + f'<g clip-path="url(#{uid}c)">{line(PINK)}</g>'
    elif mode == 'double':
        off = sw * 1.5  # true parallel: offset every point along its normal, below the main line
        pts = []
        for sg in segs:
            for i in range(41):
                x, y, dx, dy = bez(sg, i / 40)
                m = math.hypot(dx, dy) or 1
                pts.append((x - dy / m * off, y + dx / m * off))
        d2 = 'M' + 'L'.join(f'{x:.2f} {y:.2f}' for x, y in pts)
        out = (f'<path d="{d2}" fill="none" stroke="{MINT if ink is None else ink}" stroke-width="{sw:.2f}" stroke-linecap="{cap}" stroke-linejoin="round"/>'
               + line(fill))
        xs = [q[0] for q in pts]; ys = [q[1] for q in pts]
        x0 = min(x0, min(xs) - sw / 2); x1 = max(x1, max(xs) + sw / 2); y1 = max(y1, max(ys) + sw / 2)
    else:
        out = line(fill)
    if dot:
        _, _, dx, dy = bez(segs[-1], 1)
        m = math.hypot(dx, dy)
        ex, ey = segs[-1][3]
        r = sw * .62
        cx, cy = ex + dx / m * sw * 2.1 + 6, ey - sw * 1.9
        out += f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{r:.2f}" fill="{fill if mode is None else PINK}"/>'
        x1 = max(x1, cx + r + 1); y0 = min(y0, cy - r - 1)
    return f'<defs>{defs}</defs>{out}', (x0, y0, x1, y1)


def mark_svg(v, size=160, pad=14, plate=None, colour=None, uid='m'):
    _, _, _, params, st = v
    st = dict(st)
    sw = st.pop('sw'); mode = st.pop('fill', None); cap = st.pop('cap', 'butt'); dot = st.pop('dot', False)
    fill = colour or PINK
    if plate:  # app icon: ink mark on a pink plate; colour modes become ink/paper
        ink_mode = {'grad': None, 'two': 'two', 'double': 'double'}.get(mode)
        inner, bb = mark_inner(params, sw * 1.25, INK, cap, ink_mode if ink_mode else None, dot, uid, ink=PAPER)
        if ink_mode == 'two':
            inner = inner.replace(f'stroke="{PINK}"', f'stroke="{INK}"')
    else:
        inner, bb = mark_inner(params, sw, fill, cap, mode, dot, uid)
    x0, y0, x1, y1 = bb
    w, h = x1 - x0, y1 - y0
    k = (size - 2 * pad) / max(w, h)
    tx = size / 2 - k * (x0 + w / 2); ty = size / 2 - k * (y0 + h / 2)
    pl = f'<rect width="{size}" height="{size}" fill="{plate}"/>' if plate else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {size} {size}">{pl}'
            f'<g transform="translate({tx:.2f},{ty:.2f}) scale({k:.4f})">{inner}</g></svg>')


# ---------------- lockups: the mark beside a fully spelled wordmark ----------------
TRACK = -1.6  # tighten General Sans a touch at display size


def word(weight, idx, dx0=0):
    P = letters(weight)
    return ''.join(f'<path d="{shift(P[i], dx0 + TRACK*n)}"/>' for n, i in enumerate(idx))


def placed_mark(v, height, x, y_bottom, stroke, colour=PINK, uid='L'):
    """Place mark v so its box is `height` tall, left at x, bottom at y_bottom; stroke in output units."""
    _, _, _, params, st = v
    mode = st.get('fill'); cap = st.get('cap', 'butt'); dot = st.get('dot', False)
    sw = stroke
    for _ in range(3):  # stroke depends on scale; iterate
        inner, (x0, y0, x1, y1) = mark_inner(params, sw, colour, cap, mode, dot, uid)
        k = height / (y1 - y0)
        sw = stroke / k
    inner, (x0, y0, x1, y1) = mark_inner(params, sw, colour, cap, mode, dot, uid)
    k = height / (y1 - y0)
    return (f'<g transform="translate({x - k*x0:.2f},{y_bottom - k*y1:.2f}) scale({k:.4f})">{inner}</g>', k * (x1 - x0))


def lockup(v, kind, ink=INK, mark_colour=PINK, split=False):
    stroke = 24.0
    if kind == 'word':
        body = word(500, range(14))
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="4 -156 1470 210"><g fill="{ink}">{body}</g></svg>'
    if kind in ('horiz', 'horiz-big'):
        h = 150 if kind == 'horiz' else 214
        yb = 4 if kind == 'horiz' else 36
        g, w = placed_mark(v, h, 0, yb, stroke if kind == 'horiz' else 30, mark_colour, uid='h' + kind)
        gap = h * .34
        dx = w + gap - 14
        if split:
            body = f'<g fill="{ink}">{word(500, range(6), dx)}</g>'
            P4 = letters(400)
            off = dx + (743.2 - 729.8) + TRACK * 6
            body += f'<g fill="{ink}">' + ''.join(f'<path d="{shift(P4[i], off + TRACK*n)}"/>' for n, i in enumerate(range(6, 14))) + '</g>'
        else:
            body = f'<g fill="{ink}">{word(500, range(14), dx)}</g>'
        right = dx + 1463 + TRACK * 13 + 8
        top = -max(h - yb, 150) - 8
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 {top:.1f} {right+16:.1f} {-top + max(yb, 44) + 8:.1f}">{g}{body}</svg>'
    if kind == 'stack':
        h = 230
        mw = placed_mark(v, h, 0, 0, 30, mark_colour, uid='s')[1]
        cx = (14 + 1463 + TRACK * 13) / 2
        g, _ = placed_mark(v, h, cx - mw / 2, -230, 30, mark_colour, uid='s')
        body = f'<g fill="{ink}">{word(500, range(14))}</g>'
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 {-230-h-10} 1490 {h+10+230+56}">{g}{body}</svg>'


if __name__ == '__main__':
    cards = ''
    for i, v in enumerate(VARIANTS):
        n, name, note = v[0], v[1], v[2]
        cards += (f'<section class="card"><div class="no">{n}</div><h3>{name}</h3><p>{note}</p>'
                  f'<div class="big">{mark_svg(v, uid=f"v{i}")}</div>'
                  f'<div class="sm">{mark_svg(v, 64, 10, PINK, uid=f"p{i}")}<span>{mark_svg(v, 64, 9, PINK, uid=f"q{i}")}</span>'
                  f'<span class="ink">{mark_svg(v, 64, 10, uid=f"k{i}", colour=PAPER) if v[4].get("fill") is None else mark_svg(v, 64, 10, uid=f"k{i}")}</span></div></section>')
    v1 = VARIANTS[0]
    locks = [
        ('A · Side by side', 'The mark at the height of the tall letters. "bounce insights" reads as two plain words.', lockup(v1, 'horiz'), ''),
        ('B · Bigger mark', 'The mark leads; good for app stores, social avatars and the website header.', lockup(v1, 'horiz-big'), ''),
        ('C · Two weights', '"bounce" in Medium, "insights" in Regular: the name stays one line but the brand word leads.', lockup(v1, 'horiz', split=True), ''),
        ('D · Stacked', 'For square spaces: event screens, merch, the end card of a video.', lockup(v1, 'stack'), 'stack'),
        ('E · Reversed', 'Paper type on Ink, mark stays pink.', lockup(v1, 'horiz', PAPER), 'dark'),
        ('F · Wordmark alone', 'For small or busy places where the mark would crowd the name.', lockup(v1, 'word'), ''),
    ]
    ll = ''.join(f'<section class="lk {c}"><h3>{t}</h3><p>{p}</p><div class="art">{s}</div></section>' for t, p, s, c in locks)
    html = f'''<!doctype html><meta charset="utf-8"><style>
@font-face{{font-family:GS;src:url(../fonts/general-sans-500.woff2)}}@font-face{{font-family:GS4;src:url(../fonts/general-sans-400.woff2)}}
body{{margin:0;background:#2a2228;font-family:GS4,sans-serif;color:{PAPER};width:1800px;padding:50px 60px;box-sizing:border-box}}
h1{{font-family:GS;font-weight:500;font-size:40px;letter-spacing:-.02em;margin:0 0 6px}} .lede{{margin:0 0 30px;font-size:18px;color:#cbbfc8}}
h2{{font-family:GS;font-weight:500;font-size:30px;margin:54px 0 6px}}
.grid{{display:grid;grid-template-columns:repeat(4,1fr);gap:20px}}
.card{{background:{PAPER};color:{INK};border-radius:6px;padding:22px 24px 22px;position:relative}}
.no{{position:absolute;right:22px;top:20px;font-family:GS;color:#b9aeb6;font-size:18px}}
.card h3{{font-family:GS;font-weight:500;font-size:22px;margin:0}} .card p{{margin:4px 0 6px;color:{SLATE};font-size:15px;min-height:38px;line-height:1.3}}
.big svg{{width:100%;height:190px;display:block}}
.sm{{display:flex;align-items:flex-end;gap:14px;border-top:1px solid #E4DDE2;padding-top:14px}} .sm svg{{width:56px;height:56px;display:block}}
.sm span svg{{width:16px;height:16px}} .sm span.ink{{margin-left:auto;background:{INK};padding:0;border-radius:2px}} .sm span.ink svg{{width:56px;height:56px}}
.locks{{display:grid;grid-template-columns:1fr 1fr;gap:20px}}
.lk{{background:{PAPER};color:{INK};border-radius:6px;padding:26px 34px 34px}} .lk h3{{font-family:GS;font-weight:500;font-size:22px;margin:0}}
.lk p{{margin:4px 0 26px;color:{SLATE};font-size:15px}} .lk .art svg{{width:100%;height:auto;max-height:110px;display:block}}
.lk.stack .art svg{{max-height:190px}} .lk.dark{{background:{INK};color:{PAPER}}} .lk.dark p{{color:#b9aeb6}}
</style><body><h1>The open wave: twelve variants</h1>
<p class="lede">Each card: the mark, then the app icon at 56 and 16 px, and the mark on Ink. Same family, one change at a time.</p>
<div class="grid">{cards}</div>
<h2>Lockups: the name stays whole</h2>
<p class="lede">The mark sits beside "bounce insights" instead of replacing letters, so the name reads first time. Shown with variant 1; any variant drops in.</p>
<div class="locks">{ll}</div></body>'''
    open(f'{B}/.work/explore2.html', 'w').write(html)
    print('ok')
