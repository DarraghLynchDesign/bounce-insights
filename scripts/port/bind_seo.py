"""Binds the ported SEO-hub template samples (insight, insight category, business question, business area)
to content-collection data, writing src/components/seo/<template>/*.astro.

Each template keeps its own markup because Webflow's grid placement uses per-page #w-node-* ids.
Run after port-pages / optimize-images (it reads src/components/pages/_template-*).
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from dyn import find_open, first_item, join_front, match_end, replace_items, split_front  # noqa: E402

P = 'src/components/pages'
OUT = 'src/components/seo'
read = lambda p: open(p, encoding='utf-8').read()


def write(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write(s)


def body_of(folder, name):
    files = [f for f in os.listdir(f'{P}/{folder}') if re.match(r'\d\d-%s\.astro$' % name, f)]
    return split_front(read(f'{P}/{folder}/{files[0]}'))[1]


def set_inner(s, cls, expr, after=0, tag='div'):
    """Replace the inner HTML of the first element with class `cls` by a set:html binding."""
    o0, o1 = find_open(s, cls, after, tag)
    end = match_end(s, o0, tag)
    close = s.rfind(f'</{tag}>', o0, end)
    open_tag = s[o0:o1]
    new_open = open_tag[:-1] + f' set:html={{{expr}}}>'
    return s[:o0] + new_open + s[close:], o0 + len(new_open)


def sub1(pattern, repl, s, flags=0):
    new, n = re.subn(pattern, repl, s, count=1, flags=flags)
    if n != 1:
        raise ValueError(f'pattern not found: {pattern[:80]}')
    return new


def condition(s, cls, expr):
    """Make an element with class `cls` visible only when expr is truthy (mirrors w-condition-invisible)."""
    s = s.replace(f'class="{cls} w-condition-invisible"', f'class="{cls}"')
    o0, o1 = find_open(s, cls, 0, 'section')
    end = match_end(s, o0, 'section')
    return s[:o0] + '{' + expr + ' && (' + s[o0:end] + ')}' + s[end:]


IMG_EXPR = ('{IMG ? <img src={IMG.url} srcset={srcset(IMG.url)} width={intrinsicWidth(IMG.url)} sizes="(max-width: 991px) 100vw, 50vw" '
            'alt={IMG.alt ?? ""} class="CLS" /> : null}')


def bind_img(s, cls, var):
    return sub1(r'<img [^>]*class="%s"[^>]*>' % re.escape(cls), IMG_EXPR.replace('IMG', var).replace('CLS', cls), s)


# ------------------------------------------------------------------ shared section binders
def header_left(s, d='d'):
    s = sub1(r'(<h1 class="heading-style-h1">)[^<]*(</h1>)', r'\1{%s.h1 ?? %s.name}\2' % (d, d), s)
    s = sub1(r'(<div class="text-color-secondary text-size-medium">)[^<]*(</div>)', r'\1{%s.shortDescription}\2' % d, s)
    s, _ = set_inner(s, 'header-additional-description', f'{d}.additionalDescriptionHtml')
    s = bind_img(s, 'biz-question_header-image width-100', f'{d}.headerImage')
    return s


def explainer(s, d='d', cta_expr=None):
    s, _ = set_inner(s, 'text-rich-text', f'{d}.explainerHtml')
    s, _ = replace_items(s, 'avatar-wrapper-list',
                         '{experts.map((m) => <div role="listitem" class="w-dyn-item"><img src={m.headshot?.url} '
                         'srcset={srcset(m.headshot?.url)} width={intrinsicWidth(m.headshot?.url)} sizes="128px" loading="lazy" alt={m.name} class="avatar" /></div>)}')
    s = sub1(r'(<div class="heading-style-h6 text-align-center">)[^<]*(</div>)', r'\1{%s}\2' % (cta_expr or f'{d}.cta.heading'), s)
    return s


def related_cards(s, heading_expr, items='related'):
    item = first_item(s, 'related-cards_flex')
    item = re.sub(r'href="[^"]*"', 'href={item.href}', item, count=1)
    item = re.sub(r'<p class="svg-code">[\s\S]*?</p>', '{item.iconSvg && <Fragment set:html={item.iconSvg} />}', item, count=1)
    item = re.sub(r'(<h3[^>]*class="heading-style-h5">)[^<]*(</h3>)', r'\1{item.name}\2', item, count=1)
    item = re.sub(r'(<div class="spacer-xxsmall"></div><div>)[^<]*(</div>)', r'\1{item.description}\2', item, count=1)
    s, _ = replace_items(s, 'related-cards_flex', '{' + items + '.map((item) => (' + item + '))}')
    s = re.sub(r'(<div class="w-embed"><h2>)[^<]*(</h2>)', r'\1{' + heading_expr + r'}\2', s, count=1)
    return s


def case_study_preview(s):
    s = s.replace('class="section_case-study-preview-large w-condition-invisible"', 'class="section_case-study-preview-large"')
    s, _ = set_inner(s, 'heading-style-h5 text-align-center', 'quoteHtml')
    s = s.replace('w-dyn-bind-empty w-richtext', 'w-richtext')
    s = sub1(r'(<a )href="[^"]*"( class="button-hover-50 secondary)', r'\1href={`/case-studies/${caseStudy}`}\2', s)
    s = re.sub(r'<img [^>]*class="case-study-list_logo[^"]*"[^>]*>', '', s)
    o0, _ = find_open(s, 'section_case-study-preview-large', 0, 'section')
    end = match_end(s, o0, 'section')
    return s[:o0] + '{caseStudy && testimonial && (' + s[o0:end] + ')}' + s[end:]


FM_COMMON = """import { srcset, intrinsicWidth } from '../../../lib/images';
"""


# ------------------------------------------------------------------ insight (/insight/[slug])
def insight():
    t = '_template-insight'
    out = f'{OUT}/insight'
    header = header_left(body_of(t, 'HeaderLeft'))
    write(f'{out}/Header.astro', join_front(FM_COMMON + "interface Props { d: any }\nconst { d } = Astro.props;\n", header))

    stats = body_of(t, 'Stats')
    stats = sub1(r'(<h2>)The Bounce Insights impact on [^<]*(</h2>)', r'\1The Bounce Insights impact on {d.name}.\2', stats)
    o0, o1 = find_open(stats, 'stats_list')
    end = match_end(stats, o0)
    stats = (stats[:o1] + '{d.stats.map((st) => <div class="stats_item"><div class="stat-figure">{st.value}</div>'
             '<div class="stat-text">{st.label}</div></div>)}' + stats[stats.rfind('</div>', o0, end):])
    stats = condition(stats, 'section_stats', 'd.stats.length > 0')
    write(f'{out}/Stats.astro', join_front("interface Props { d: any }\nconst { d } = Astro.props;\n", stats))

    exp = explainer(body_of(t, 'PageExplainer'))
    write(f'{out}/Explainer.astro', join_front(FM_COMMON + "import type { TeamMember } from '../../../lib/types';\n"
                                              "interface Props { d: any; experts: TeamMember[] }\nconst { d, experts } = Astro.props;\n", exp))

    cs = case_study_preview(body_of(t, 'CaseStudyPreviewLarge'))
    write(f'{out}/CaseStudyPreview.astro', join_front(
        "interface Props { caseStudy: string | null; testimonial: { quote: string } | null }\n"
        "const { caseStudy, testimonial } = Astro.props;\n"
        "const quoteHtml = testimonial ? `<p>“${testimonial.quote}”</p>` : '';\n", cs))

    rel = related_cards(body_of(t, 'RelatedCards'), 'heading')
    write(f'{out}/RelatedCards.astro', join_front(
        "interface Props { heading: string; related: { href: string; name: string; description: string; iconSvg: string | null }[] }\n"
        "const { heading, related } = Astro.props;\n", rel))


def home_hero(s, with_additional):
    s = sub1(r'(<div class="eyebrow-pill">)[^<]*(</div>)', r'\1{d.name}\2', s)
    s = sub1(r'(<h1 class="home-hero-heading text-align-center">)[^<]*(</h1>)', r'\1{d.h1}\2', s)
    s = sub1(r'(<p class="text-size-medium">)[^<]*(</p>)', r'\1{d.shortDescription}\2', s)
    if with_additional:
        s, _ = set_inner(s, 'text-size-medium w-richtext', 'd.additionalDescriptionHtml')
    return s


def biz_question_list(s, heading_expr):
    item = first_item(s, 'biz-question_list')
    item = re.sub(r'href="[^"]*"', 'href={`/business-question/${q.slug}`}', item, count=1)
    item = re.sub(r'(<h5[^>]*>)[^<]*(</h5>)', r'\1{q.name}\2', item, count=1)
    item = re.sub(r'<p class="svg-code">[\s\S]*?</p>', '{q.iconSvg && <Fragment set:html={q.iconSvg} />}', item, count=1)
    s, _ = replace_items(s, 'biz-question_list', '{questions.map((q) => (' + item + '))}')
    s = re.sub(r'(<div class="w-embed"><h2>)[^<]*(</h2>)', r'\1{' + heading_expr + r'}\2', s, count=1)
    return s


def explainer_related(exp, h2, h3=None):
    exp = sub1(r'(<div class="w-embed"><h2>)[^<]*(</h2>)', r'\1' + h2 + r'\2', exp)
    exp, _ = set_inner(exp, 'text-rich-text', 'd.explainerHtml')
    if h3:
        exp = re.sub(r'(<div class="w-embed"><h3>)\s*[^<]*?\s*(</h3>)', r'\1' + h3 + r'\2', exp, count=1)
    item = first_item(exp, 'related-item-collection-list')
    item = re.sub(r'href="[^"]*"', 'href={`/insight/${i.slug}`}', item, count=1)
    item = re.sub(r'<p class="svg-code">[\s\S]*?</p>', '{i.iconSvg && <Fragment set:html={i.iconSvg} />}', item, count=1)
    item = re.sub(r'(<h3[^>]*class="heading-style-h5">)[^<]*(</h3>)', r'\1{i.name}\2', item, count=1)
    item = re.sub(r'(<div class="spacer-xxsmall"></div><p>)[^<]*(</p>)', r'\1{i.shortDescription}\2', item, count=1)
    exp, _ = replace_items(exp, 'related-item-collection-list', '{insights.map((i) => (' + item + '))}')
    return exp


Q_PROPS = "interface Props { heading: string; questions: { slug: string; name: string; iconSvg: string | null }[] }\nconst { heading, questions } = Astro.props;\n"
REL_PROPS = ("interface Props { heading: string; related: { href: string; name: string; description: string; iconSvg: string | null }[] }\n"
             "const { heading, related } = Astro.props;\n")


# ------------------------------------------------------------------ insight category (/insights/[slug])
def insight_category():
    t = '_template-insight-category'
    out = f'{OUT}/insight-category'
    write(f'{out}/Hero.astro', join_front("interface Props { d: any }\nconst { d } = Astro.props;\n", home_hero(body_of(t, 'HomeHero'), False)))
    exp = explainer_related(body_of(t, 'RelatedCards'), 'How Bounce empowers your teams with {d.name} insights', 'Discover {d.name} Insights')
    write(f'{out}/Explainer.astro', join_front("interface Props { d: any; insights: any[] }\nconst { d, insights } = Astro.props;\n", exp))
    write(f'{out}/BizQuestionList.astro', join_front(Q_PROPS, biz_question_list(body_of(t, 'BizQuestionList'), 'heading')))


# ------------------------------------------------------------------ business area (/business-questions/[slug])
def business_area():
    t = '_template-business-area'
    out = f'{OUT}/business-area'
    write(f'{out}/Hero.astro', join_front("interface Props { d: any }\nconst { d } = Astro.props;\n", home_hero(body_of(t, 'HomeHero'), True)))
    exp = explainer_related(body_of(t, 'PageExplainer'), 'How Bounce can help your {d.name} team make better business decisions', 'Discover {d.name} Insights')
    write(f'{out}/Explainer.astro', join_front(FM_COMMON + "import type { TeamMember } from '../../../lib/types';\n"
                                              "interface Props { d: any; experts: TeamMember[] }\nconst { d, experts } = Astro.props;\n", exp))

    cs = case_study_preview(body_of(t, 'CaseStudyPreviewLarge'))
    write(f'{out}/CaseStudyPreview.astro', join_front(
        "interface Props { caseStudy: string | null; testimonial: { quote: string } | null }\n"
        "const { caseStudy, testimonial } = Astro.props;\n"
        "const quoteHtml = testimonial ? `<p>“${testimonial.quote}”</p>` : '';\n", cs))

    rel = related_cards(body_of(t, 'RelatedCards'), 'heading')
    write(f'{out}/RelatedCards.astro', join_front(
        "interface Props { heading: string; related: { href: string; name: string; description: string; iconSvg: string | null }[] }\n"
        "const { heading, related } = Astro.props;\n", rel))


def home_hero(s, with_additional):
    s = sub1(r'(<div class="eyebrow-pill">)[^<]*(</div>)', r'\1{d.name}\2', s)
    s = sub1(r'(<h1 class="home-hero-heading text-align-center">)[^<]*(</h1>)', r'\1{d.h1}\2', s)
    s = sub1(r'(<p class="text-size-medium">)[^<]*(</p>)', r'\1{d.shortDescription}\2', s)
    if with_additional:
        s, _ = set_inner(s, 'text-size-medium w-richtext', 'd.additionalDescriptionHtml')
    return s


def biz_question_list(s, heading_expr):
    item = first_item(s, 'biz-question_list')
    item = re.sub(r'href="[^"]*"', 'href={`/business-question/${q.slug}`}', item, count=1)
    item = re.sub(r'(<h5[^>]*>)[^<]*(</h5>)', r'\1{q.name}\2', item, count=1)
    item = re.sub(r'<p class="svg-code">[\s\S]*?</p>', '{q.iconSvg && <Fragment set:html={q.iconSvg} />}', item, count=1)
    s, _ = replace_items(s, 'biz-question_list', '{questions.map((q) => (' + item + '))}')
    s = re.sub(r'(<div class="w-embed"><h2>)[^<]*(</h2>)', r'\1{' + heading_expr + r'}\2', s, count=1)
    return s


Q_PROPS = "interface Props { heading: string; questions: { slug: string; name: string; iconSvg: string | null }[] }\nconst { heading, questions } = Astro.props;\n"
REL_PROPS = ("interface Props { heading: string; related: { href: string; name: string; description: string; iconSvg: string | null }[] }\n"
             "const { heading, related } = Astro.props;\n")


# ------------------------------------------------------------------ insight category (/insights/[slug])
def insight_category():
    t = '_template-insight-category'
    out = f'{OUT}/insight-category'
    write(f'{out}/Hero.astro', join_front("interface Props { d: any }\nconst { d } = Astro.props;\n", home_hero(body_of(t, 'HomeHero'), False)))
    exp = explainer_related(body_of(t, 'RelatedCards'), 'How Bounce empowers your teams with {d.name} insights', 'Discover {d.name} Insights')
    write(f'{out}/Explainer.astro', join_front("interface Props { d: any; insights: any[] }\nconst { d, insights } = Astro.props;\n", exp))
    write(f'{out}/BizQuestionList.astro', join_front(Q_PROPS, biz_question_list(body_of(t, 'BizQuestionList'), 'heading')))


# ------------------------------------------------------------------ business area (/business-questions/[slug])
def business_area():
    t = '_template-business-area'
    out = f'{OUT}/business-area'
    write(f'{out}/Hero.astro', join_front("interface Props { d: any }\nconst { d } = Astro.props;\n", home_hero(body_of(t, 'HomeHero'), True)))
    exp = body_of(t, 'PageExplainer')
    exp = sub1(r'(<div class="w-embed"><h2>)[^<]*(</h2>)', r'\1How Bounce can help your {d.name} team make better business decisions\2', exp)
    exp, _ = set_inner(exp, 'text-rich-text', 'd.explainerHtml')
    exp = sub1(r'(<div class="w-embed"><h3>)\s*[^<]*?\s*(</h3>)', r'\1Discover {d.name} Insights\2', exp)
    item = first_item(exp, 'related-item-collection-list')
    item = re.sub(r'href="[^"]*"', 'href={`/insight/${i.slug}`}', item, count=1)
    item = re.sub(r'<p class="svg-code">[\s\S]*?</p>', '{i.iconSvg && <Fragment set:html={i.iconSvg} />}', item, count=1)
    item = re.sub(r'(<h3[^>]*class="heading-style-h5">)[^<]*(</h3>)', r'\1{i.name}\2', item, count=1)
    item = re.sub(r'(<div class="spacer-xxsmall"></div><p>)[^<]*(</p>)', r'\1{i.shortDescription}\2', item, count=1)
    exp, _ = replace_items(exp, 'related-item-collection-list', '{insights.map((i) => (' + item + '))}')
    write(f'{out}/Explainer.astro', join_front("interface Props { d: any; insights: any[] }\nconst { d, insights } = Astro.props;\n", exp))
    write(f'{out}/BizQuestionList.astro', join_front(Q_PROPS, biz_question_list(body_of(t, 'BizQuestionList'), 'heading')))


# ------------------------------------------------------------------ business question (/business-question/[slug])
def business_question():
    t = '_template-business-question'
    out = f'{OUT}/business-question'
    h = body_of(t, 'HeaderLeft')
    h = sub1(r'(<h1 class="heading-style-h1">)[^<]*(</h1>)', r'\1{d.name}\2', h)
    h = sub1(r'(<div class="text-color-secondary text-size-medium">)[^<]*(</div>)', r'\1{d.shortDescription}\2', h)
    h, _ = set_inner(h, 'header-additional-description', 'd.additionalDescriptionHtml')
    h = bind_img(h, 'biz-question_header-image', 'd.headerImage')
    # Chat cards: expert message 1, the client's reply (static), expert messages 2 and 3
    cards = re.findall(r'<div class="expert-comment-card position-relative"[^>]*>[\s\S]*?</div></div>', h)
    expert_card = ('<div class="expert-comment-card position-relative" data-reveal="left">'
                   '{m.person && <img src={m.person.headshot?.url} srcset={srcset(m.person.headshot?.url)} width={intrinsicWidth(m.person.headshot?.url)} sizes="96px" loading="lazy" alt={m.person.name} class="expert-comment-card-image" />}'
                   '<div class="expert-comment-card-content">{m.person && <div class="expert-name">{m.person.name}</div>}'
                   '{m.person && <div class="expert-title">{m.person.role}</div>}'
                   '<div class="expert-card-message-text">{m.message}</div></div></div>')
    client = re.search(r'<div class="expert-comment-card position-relative client"[^>]*>[\s\S]*?</div></div></div>', h).group(0)
    o0, o1 = find_open(h, 'expert-comment-wrapper')
    end = match_end(h, o0)
    inner = ('{messages.slice(0, 1).map((m) => (' + expert_card + '))}' + client +
             '{messages.slice(1).map((m) => (' + expert_card + '))}')
    h = h[:o1] + inner + h[h.rfind('</div>', o0, end):]
    write(f'{out}/Header.astro', join_front(FM_COMMON + "interface Props { d: any; messages: { person: any; message: string }[] }\nconst { d, messages } = Astro.props;\n", h))

    # On business questions the CTA card shows the support line ("Get a superfast answer…")
    exp = explainer(body_of(t, 'PageExplainer'), cta_expr='d.cta.support ?? d.cta.heading')
    write(f'{out}/Explainer.astro', join_front(FM_COMMON + "import type { TeamMember } from '../../../lib/types';\n"
                                              "interface Props { d: any; experts: TeamMember[] }\nconst { d, experts } = Astro.props;\n", exp))
    write(f'{out}/RelatedCards.astro', join_front(REL_PROPS, related_cards(body_of(t, 'RelatedCards'), 'heading')))
    cs = case_study_preview(body_of(t, 'CaseStudyPreviewLarge'))
    write(f'{out}/CaseStudyPreview.astro', join_front(
        "interface Props { caseStudy: string | null; testimonial: { quote: string } | null }\n"
        "const { caseStudy, testimonial } = Astro.props;\n"
        "const quoteHtml = testimonial ? `<p>“${testimonial.quote}”</p>` : '';\n", cs))


if __name__ == '__main__':
    insight()
    insight_category()
    business_area()
    business_question()
    print('seo templates bound')
