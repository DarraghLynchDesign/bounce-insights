"""Helpers to replace Webflow CMS (w-dyn-items) blocks in ported Astro components with data loops."""
import re

def match_end(s, start, tag='div'):
    """Index just past the element that opens at `start` (balanced on `tag`)."""
    depth = 0
    for m in re.finditer(r'<(/?)%s\b[^>]*>' % tag, s[start:]):
        depth += -1 if m.group(1) else 1
        if depth == 0:
            return start + m.end()
    raise ValueError('unbalanced')

def find_open(s, cls, after=0, tag='div'):
    # exact class-token match ("a_list" must not match "a_list-wrapper")
    m = re.search(r'<%s\b[^>]*class="(?:[^"]*\s)?%s(?:\s[^"]*)?"[^>]*>' % (tag, re.escape(cls)), s[after:])
    if not m:
        raise ValueError(f'no element with class {cls}')
    return after + m.start(), after + m.end()

def replace_items(s, items_cls, loop_body, after=0):
    """Replace the children of the first element with class `items_cls` (after `after`) with `loop_body`.
    Returns (new_string, index_after_replacement)."""
    o0, o1 = find_open(s, items_cls, after)
    end = match_end(s, o0)
    close = s.rfind('</div>', o0, end)
    new = s[:o1] + loop_body + s[close:]
    return new, o1 + len(loop_body)

def first_item(s, items_cls, after=0, item_cls='w-dyn-item'):
    o0, o1 = find_open(s, items_cls, after)
    i0, _ = find_open(s, item_cls, o1)
    return s[i0:match_end(s, i0)]

def split_front(s):
    if s.startswith('---\n'):
        _, fm, body = s.split('---\n', 2)
        return fm, body
    return '', s

def join_front(fm, body):
    return f'---\n{fm}---\n{body}'
