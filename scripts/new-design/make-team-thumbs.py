"""Square team thumbnails for the new-design preview (avatar pills, CTA tiles).

Reads src/data/seed/team.json and writes public/assets/new/team/<slug>-{128,480}.webp.
Re-run after adding team members:  python3 scripts/new-design/make-team-thumbs.py
"""
import json, os
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'public/assets/new/team')
os.makedirs(OUT, exist_ok=True)
team = json.load(open(os.path.join(ROOT, 'src/data/seed/team.json')))
for member in team:
    url = (member.get('headshot') or {}).get('url') or ''
    if not url or url.endswith('.svg'):
        continue
    im = Image.open(os.path.join(ROOT, 'public' + url)).convert('RGB')
    w, h = im.size
    side = min(w, h)
    # portrait shots: keep the face (crop from the top third rather than the centre)
    top = 0 if h > w else (h - side) // 2
    im = im.crop(((w - side) // 2, top, (w - side) // 2 + side, top + side))
    for size in (128, 480):
        im.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, f"{member['slug']}-{size}.webp"), 'WEBP', quality=82, method=6)
    print(member['slug'])
