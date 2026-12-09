"""Build Bounce Insights logo files from General Sans outlines + the drawn 'un' wave."""
import re, sys, os, json
sys.path.insert(0, '/tmp/claude-0/s/187405078962/scratchpad/tools')
from bounce import build, shift
from wave import wave

B = '/home/user/bounce-insights/bounce-insights-brand'
INK, PINK, PAPER, MINT = '#180916', '#E14ED2', '#F7F4F6', '#3EDADA'
RAISE, OW, W = 48.0, 100.0, 29.0

ins_svg = open(f'{B}/.work/gs-ins.svg').read()
INS = [m.group(1) for m in re.finditer(r'<path[^>]*? d="([^"]+)"', ins_svg)]

parts, xmax, dx = build(RAISE, o_w=OW, w=W)
c_left = 485.2 + dx
# 'Insights' left-aligned under c, baseline 4 units below the main baseline (as in the current logo)
GAPV, DROP = 12.0, 4.0
cap = RAISE - GAPV + DROP
s = cap / 143.6
ins_tx = c_left - 15.6 * s
ins_ty = DROP
ins_bottom = DROP + 40.8 * s
TOP = -(106.8 + RAISE) - 2.0

def g_ins(fill):
    return (f'<g transform="translate({ins_tx:.2f},{ins_ty:.2f}) scale({s:.5f})" fill="{fill}">'
            + ''.join(f'<path d="{d}"/>' for d in INS) + '</g>')

def wordmark(ink, wave_fill, ins_fill=None, pad=0):
    body = ''.join(f'<path d="{parts[k]}" fill="{ink}"/>' for k in ('b', 'o', 'c', 'e'))
    body += f'<path d="{parts["un"]}" fill="{wave_fill}"/>'
    bottom = 2.0
    if ins_fill:
        body += g_ins(ins_fill)
        bottom = ins_bottom
    x0, y0 = 12.4 - pad, TOP - pad
    w, h = xmax - 12.4 + 2 * pad, bottom - TOP + 2 * pad
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.2f} {y0:.2f} {w:.2f} {h:.2f}" role="img" aria-label="Bounce Insights">{body}</svg>'

# --- symbol: the same wave as in the wordmark, scaled onto a 64 grid
a, r = 0.0, (OW - W) / 2
sym_w = 4 * r + W
sym_h = (106.8 + RAISE) + 2 + 2
k = 56.0 / sym_w
def sym_path(w=W, rr=r, raise_=RAISE):
    return wave(w / 2, rr, w, -106.8, 2, -(106.8 + raise_) - 2, -raise_)
sym_d = sym_path()
ty = 32 + k * ((106.8 + RAISE + 2) - 2) / 2  # centre vertically (top -158.8 .. bottom 2)
SYM = (f'<g transform="translate(4,{ty:.2f}) scale({k:.5f})">'
       '<path d="{d}" fill="{f}"/></g>')

def symbol(fill, plate=None, size=56.0):
    pl = f'<rect width="64" height="64" rx="14" fill="{plate}"/>' if plate else ''
    kk = size / sym_w
    tyy = 32 + kk * (106.8 + RAISE + 2 - 2) / 2
    g = f'<g transform="translate({32 - size/2:.2f},{tyy:.2f}) scale({kk:.5f})"><path d="{sym_d}" fill="{fill}"/></g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Bounce">{pl}{g}</svg>'

# --- favicon: heavier wave, tighter, on a pink plate
fw, fr, fraise = 40.0, 30.0, 52.0
fd = wave(fw / 2, fr, fw, -106.8, 2, -(106.8 + fraise) - 2, -fraise)
fwid = 4 * fr + fw
fk = 46.0 / max(fwid, 106.8 + fraise + 4)
fty = 32 + fk * (106.8 + fraise + 4) / 2 - fk * 2
fx = 32 - fk * fwid / 2
FAV = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Bounce">'
       f'<rect width="64" height="64" fill="{PINK}"/>'
       f'<g transform="translate({fx:.2f},{fty:.2f}) scale({fk:.5f})"><path d="{fd}" fill="{INK}"/></g></svg>')

if __name__ == '__main__':
    os.makedirs(f'{B}/logo', exist_ok=True)
    out = {
        'primary.svg': wordmark(INK, PINK, PINK),
        'wordmark.svg': wordmark(INK, PINK, None),
        'mono.svg': wordmark('currentColor', 'currentColor', 'currentColor'),
        'reversed.svg': wordmark(PAPER, PINK, PINK),
        'symbol.svg': symbol('currentColor'),
        'symbol-pink.svg': symbol(PINK),
        'symbol-plate.svg': symbol(PINK, INK, 40.0),
        'favicon.svg': FAV,
    }
    for n, v in out.items():
        open(f'{B}/logo/{n}', 'w').write(v)
    print(json.dumps({'cap_insights': cap, 'xmax': xmax, 'c_left': c_left, 'top': TOP, 'ins_bottom': ins_bottom}))
