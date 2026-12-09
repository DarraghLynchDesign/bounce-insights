import re, sys, json
sys.path.insert(0, '/tmp/claude-0/s/187405078962/scratchpad/tools')
from wave import wave

SRC = '/home/user/bounce-insights/bounce-insights-brand/.work/gs-wm.svg'
svg = open(SRC).read()
P = {m.group(1): m.group(2) for m in re.finditer(r'id="(l\d)"[^>]*?d="([^"]+)"', svg)}

def shift(d, dx, dy):
    out = []
    for cmd, args in re.findall(r'([MLQCZ])([^MLQCZ]*)', d):
        nums = [float(x) for x in re.findall(r'-?\d*\.?\d+', args)]
        pts = []
        for i in range(0, len(nums), 2):
            pts.append(f"{nums[i]+dx:.2f} {nums[i+1]+dy:.2f}")
        out.append(cmd + ' '.join(pts))
    return ''.join(out)

XH = 106.8
STEM = 28.0

def build(raise_=37.0, gap=17.0, w=STEM, over=2.0, o_w=None, lead=17.0):
    # u stem centres from the font: u at 255, width 93.6
    a = 238.2 + lead + w / 2
    r = (o_w - w) / 2 if o_w else (93.6 - w) / 2
    c = a + 4 * r
    right = c + w / 2
    dx = (right + gap) - 485.2   # move c,e left
    d_wave = wave(a, r, w, -XH, over, -(XH + raise_) - over, -raise_)
    parts = {
        'b': P['l0'], 'o': P['l1'],
        'c': shift(P['l4'], dx, -raise_), 'e': shift(P['l5'], dx, -raise_),
        'un': d_wave,
    }
    xmax = 599.4 + 104.98 + dx
    return parts, xmax, dx

if __name__ == '__main__':
    raise_ = float(sys.argv[1]) if len(sys.argv) > 1 else 37
    parts, xmax, dx = build(raise_)
    print(json.dumps({'xmax': xmax, 'dx': dx, 'parts': parts}))
