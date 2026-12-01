"""Post-port transforms: turns freshly ported Webflow sections into shared / data-driven components.

Pipeline (re-runnable from scratch):
    node scripts/port/port-css.mjs <raw>
    node scripts/port/port-pages.mjs <raw>
    node scripts/migrate/build-seed.mjs
    node scripts/port/optimize-images.mjs
    python3 scripts/port/post-port.py
"""
import glob
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
from dyn import first_item, join_front, replace_items, split_front  # noqa: E402

P = 'src/components/pages'
read = lambda p: open(p, encoding='utf-8').read()


def write(p, s):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8').write(s)


# ---------------------------------------------------------------- shared sections
def use_shared():
    """Swap BookDemoForm / OtherCategories sections for the shared components."""
    for page in glob.glob('src/pages/**/*.astro', recursive=True):
        s = read(page)
        orig = s
        for name in ['BookDemoForm', 'OtherCategories']:
            m = re.search(r"import (\w+) from '([./]*)components/pages/([\w-]+)/(\d\d-%s\d*)\.astro';" % name, s)
            if not m:
                continue
            ident, up, folder, comp = m.groups()
            path = f'{P}/{folder}/{comp}.astro'
            html = read(path)
            if name == 'BookDemoForm':
                if 'data-name="Book Demo Form"' not in html:
                    continue
                h = re.search(r'<h2 class="heading-3">([^<]*)</h2>', html)
                sup = re.search(r'<div class="spacer-small"></div><p class="text-size-large">([^<]*)</p>', html)
                props = ''
                if h and h.group(1) != 'Get in touch':
                    props += f' heading="{h.group(1)}"'
                if sup and sup.group(1) != 'Our team at Bounce would love to hear from you.':
                    props += f' support="{sup.group(1)}"'
                s = s.replace(f'<{ident} />', f'<{ident}{props} />')
            if name == 'OtherCategories' and 'other-categories_item-list' not in html:
                continue
            s = s.replace(m.group(0), f"import {ident} from '{up}components/shared/{name}.astro';")
            os.remove(path)
        if s != orig:
            write(page, s)


def logo_banner():
    src = f'{P}/home/02-LogoBanner.astro'
    if not os.path.exists(src):
        return
    _, body = split_front(read(src))
    write('src/components/shared/LogoBanner.astro',
          join_front('// Scrolling client logo banner with the "bounce" ball animation (GSAP). Shared by home and post pages.\n', body))
    os.remove(src)
    p = 'src/pages/index.astro'
    write(p, read(p).replace("import LogoBanner from '../components/pages/home/02-LogoBanner.astro';",
                             "import LogoBanner from '../components/shared/LogoBanner.astro';"))


# ---------------------------------------------------------------- about: team grids
def about_team():
    s = read(f'{P}/about-us/05-OurTeam4.astro')
    _, body = split_front(s)
    item = first_item(body, 'our-team_list')
    inner = item[item.index('>') + 1:item.rindex('</div>')]
    inner = re.sub(r'<img [^>]*class="our-team_image"[^>]*>',
                   '{member.headshot ? <img src={member.headshot.url} srcset={srcset(member.headshot.url)} width={intrinsicWidth(member.headshot.url)} '
                   'sizes="(max-width: 767px) 100vw, 25vw" loading="lazy" alt={member.name} class="our-team_image" /> : null}', inner)
    inner = re.sub(r'(<div class="text-size-large text-weight-semibold">)[^<]*(</div>)', r'\1{member.name}\2', inner, count=1)
    inner = re.sub(r'(<div class="text-size-medium text-color-secondary">)[^<]*(</div>)', r'\1{member.role}\2', inner, count=1)
    links = re.findall(r'<a href="[^"]*" class="social-link w-inline-block[^"]*">[\s\S]*?</a>', inner)
    li = re.sub(r'href="[^"]*"', 'href={member.linkedin} target="_blank" rel="noopener" aria-label={`${member.name} on LinkedIn`}', links[0], count=1)
    xx = links[1].replace('href="#"', 'href={member.x} target="_blank" rel="noopener" aria-label={`${member.name} on X`}').replace(' w-condition-invisible', '')
    inner = inner.replace(links[0], '{member.linkedin && (' + li + ')}').replace(links[1], '{member.x && (' + xx + ')}')
    write('src/components/cards/TeamCard.astro', '''---
// Team member card, ported from the Webflow About page CMS list.
import type { TeamMember } from '../../lib/types';
import { srcset, intrinsicWidth } from '../../lib/images';
interface Props { member: TeamMember }
const { member } = Astro.props;
---
<div role="listitem" class="our-team_item w-dyn-item">''' + inner + '</div>\n')

    for f, expr in [('02-OurTeam', 'team'), ('03-OurTeam2', 'team.filter((m) => m.onBoard)'),
                    ('05-OurTeam4', 'team.filter((m) => m.onExecutiveTeam)')]:
        p = f'{P}/about-us/{f}.astro'
        _, body = split_front(read(p))
        body, _ = replace_items(body, 'our-team_list', '{' + expr + '.map((member) => <TeamCard member={member} />)}')
        fm = ("// Ported from Webflow: about-us.html (section_our-team); list rendered from CMS team data\n"
              "import TeamCard from '../../cards/TeamCard.astro';\nimport { getTeam } from '../../../lib/cms';\n"
              "const team = await getTeam();\n")
        write(p, join_front(fm, body))


# ---------------------------------------------------------------- blog / guides index
def posts_index():
    src = f'{P}/blog/01-Posts.astro'
    if not os.path.exists(src):
        return
    _, body = split_front(read(src))
    body, pos = replace_items(body, 'posts_menu-list',
        '{categories.map((cat) => (<div role="listitem" class="posts_menu-item w-dyn-item"><label class="posts_menu-link w-radio">'
        '<input type="radio" name="Categories" value={cat.slug} class="w-form-formradioinput posts_menu-radio w-radio-input" />'
        '<span class="posts_radio-label w-form-label">{cat.name}</span></label></div>))}')
    body, pos = replace_items(body, 'posts_featured-list', '{featured.map((post) => <PostCard post={post} featured />)}', pos)
    body, pos = replace_items(body, 'posts_list', '{rest.map((post) => <PostCard post={post} />)}', pos)
    body = re.sub(r'<input type="radio" name="Categories" id="radio-2"[^>]*>',
                  '<input type="radio" name="Categories" class="w-form-formradioinput posts_menu-radio w-radio-input" checked value="">', body)
    body = re.sub(r' fs-cmsfilter-[a-z]*="[^"]*"', '', body)
    body = re.sub(r' id="radio[^"]*"| for="radio[^"]*"', '', body)
    body = body.replace('<h1>The Bounce Insights Blog</h1>', '<h1>{heading}</h1>')
    body = re.sub(r'(<p class="text-size-medium text-color-secondary">)[^<]*(</p>)', r'\1{intro}\2', body, count=1)
    body = re.sub(r'<form id="email-form"[^>]*>', '<form data-post-filter onsubmit="return false">', body)
    body = body.replace(' id="blog-header-17"', '')
    fm = '''// Blog / guides index (ported from Webflow blog.html), rendered from CMS posts.
import PostCard from '../cards/PostCard.astro';
import { getPosts, getPostCategories } from '../../lib/cms';
import type { PostType } from '../../lib/types';
interface Props { type: PostType; heading: string; intro: string }
const { type, heading, intro } = Astro.props;
const posts = await getPosts(type);
const categories = await getPostCategories();
const featured = posts.filter((p) => p.featured);
const rest = posts.filter((p) => !p.featured);
'''
    script = '''
<script>
  // Category filter (replaces Finsweet CMS Filter)
  document.querySelectorAll<HTMLFormElement>('form[data-post-filter]').forEach((form) => {
    const root = form.closest('.posts_component') ?? document;
    form.addEventListener('change', () => {
      const value = (new FormData(form).get('Categories') as string) || '';
      form.querySelectorAll('.posts_menu-link').forEach((l) =>
        l.classList.toggle('fs-cmsfilter_active', (l.querySelector('input') as HTMLInputElement).checked),
      );
      root.querySelectorAll<HTMLElement>('[data-category]').forEach((item) => {
        item.style.display = !value || item.dataset.category === value ? '' : 'none';
      });
    });
  });
</script>
'''
    write('src/components/blog/PostsIndex.astro', join_front(fm, body) + script)
    for folder, route, typ, heading in [('blog', 'blog', 'blog', 'The Bounce Insights Blog'), ('guides', 'guides', 'guide', 'Guides')]:
        comp = f'{P}/{folder}/01-Posts.astro'
        intro = re.search(r'<p class="text-size-medium text-color-secondary">([^<]*)', read(comp)).group(1)
        page = f'src/pages/{route}/index.astro'
        s = read(page)
        s = re.sub(r"import Posts from '[^']*';", "import PostsIndex from '../../components/blog/PostsIndex.astro';", s)
        s = s.replace('  <Posts />', f'  <PostsIndex type="{typ}" heading="{heading}" intro={{{intro!r}}} />'.replace("{'", '{"').replace("'}", '"}'))
        write(page, s)
        os.remove(comp)


def promote_h1():
    """Pages whose main heading Webflow marked up as <h2> get a proper <h1> (same classes, same look)."""
    for path, old in [(f'{P}/app-support/02-BookDemoForm.astro', '<h2 class="heading-3">')]:
        if os.path.exists(path):
            s = read(path)
            i = s.find(old)
            if i != -1:
                j = s.find('</h2>', i)
                s = s[:i] + '<h1 class="heading-3">' + s[i + len(old):j] + '</h1>' + s[j + 5:]
                write(path, s)


def drop_jquery():
    """About page: the only jQuery on the site was a card hover effect. Same behaviour in plain JS."""
    path = f'{P}/about-us/08-CtaFuture.astro'
    if not os.path.exists(path):
        return
    s = read(path)
    start = s.find('<script src="https://code.jquery.com/jquery-3.6.0.min.js" is:inline></script>')
    if start == -1:
        return
    end = s.find('</script>', s.find('<script is:inline>', start)) + len('</script>')
    vanilla = '''<script is:inline>
  // Dim the other cards while one is hovered (desktop only); was jQuery on Webflow
  if (window.innerWidth >= 992) {
    const contents = () => document.querySelectorAll('.layout422_card-content');
    document.querySelectorAll('.layout422_card').forEach((card) => {
      card.addEventListener('mouseenter', () => {
        const own = card.querySelector('.layout422_card-content');
        contents().forEach((c) => c !== own && c.classList.add('inactive'));
      });
      card.addEventListener('mouseleave', () => contents().forEach((c) => c.classList.remove('inactive')));
    });
  }
</script>'''
    write(path, s[:start] + vanilla + s[end:])


if __name__ == '__main__':
    drop_jquery()
    promote_h1()
    use_shared()
    logo_banner()
    about_team()
    posts_index()
    print('post-port transforms applied')
