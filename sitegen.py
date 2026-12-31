"""Build a static journal from Markdown and TOML. No editor code is emitted."""
import hashlib
import json
import math
import re
import tomllib
from datetime import date, datetime, timezone
from email.utils import format_datetime
from html import escape, unescape
from pathlib import Path
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET

from markdown_it import MarkdownIt

from listing import archive, home_item, anchor

ROOT = Path(__file__).resolve().parent
SLUG = re.compile(r'[a-z0-9][a-z0-9-]{0,79}')
RENDERER = MarkdownIt('commonmark', {'html': False, 'breaks': True}).enable(['table', 'strikethrough'])


def read(path):
    return path.read_text(encoding='utf-8')


def config():
    cfg = tomllib.loads(read(ROOT / 'site.toml'))
    for tag in cfg['categories']:
        if not re.fullmatch('[A-Za-z0-9_-]+', tag) or tag in ('Archives', 'About', 'Gallery', 'Lyrics'):
            raise ValueError('Choose a unique category name using letters, digits, - or _.')
    if not cfg['categories'] or len(set(t.lower() for t in cfg['categories'])) != len(cfg['categories']):
        raise ValueError('Specify at least one category and avoid duplicates.')
    return cfg


def render(text, base):
    html = RENDERER.render(text)
    return re.sub(r'(\b(?:src|href)=")/(?!/)', lambda m: m[1] + escape(base), html)


def plain(html):
    return ' '.join(unescape(re.sub('<[^>]*>', ' ', html)).split())


def fingerprint(source):
    return hashlib.sha256(source.encode()).hexdigest()


def parse(source, slug, cfg):
    if not SLUG.fullmatch(slug) or re.fullmatch('con|prn|aux|nul|com[0-9]|lpt[0-9]', slug):
        raise ValueError('Use a lowercase filename with letters, digits and hyphens.')
    front = re.fullmatch(r'\+\+\+\n(.*?)\n\+\+\+\n(.*)', source, re.S)
    if not front:
        raise ValueError(f'{slug}.md needs a TOML header between +++ lines.')
    data = tomllib.loads(front[1])
    if set(data) != {'title', 'date', 'category', 'summary'}:
        raise ValueError('Use title, date, category and summary in the header.')
    data['date'] = date.fromisoformat(str(data['date'])).isoformat()
    if data['category'] not in cfg['categories']:
        raise ValueError('Choose a category from site.toml.')
    if any(not isinstance(v, str) or not v.strip() for v in data.values()) or not front[2].strip():
        raise ValueError('Fill in the post title, category, summary and body.')
    return dict(**data, slug=slug, body=front[2].strip(), version=fingerprint(source))


def xml_text(root):
    ET.indent(root)
    return ET.tostring(root, encoding='unicode', xml_declaration=True) + '\n'


def build(site_url=None):
    cfg = config()
    site = (site_url or cfg['url']).rstrip('/') + '/'
    url = urlsplit(site)
    if (url.scheme not in ('http', 'https') or not url.hostname or url.username or url.query or
            url.fragment or not re.fullmatch(r'/[A-Za-z0-9_./-]*', url.path) or '..' in url.path):
        raise ValueError('Use a full site URL with an optional project path.')
    base = url.path
    files = {}
    sources = {}
    pages = []
    links = {**{tag: 'tags/' + tag + '/' for tag in cfg['categories']},
             'Gallery': 'tags/Gallery/', 'Lyrics': 'tags/Lyrics/', 'Archives': 'archives/', 'About': 'about/'}
    nav = ''.join(f'<li><a href="{base}{links[key]}">{escape(key)}</a></li>' for key in cfg['navigation'])
    blog = escape(cfg['title'])
    styles = ''.join(f'<link rel="stylesheet" href="{base}css/{name}.css">\n  '
                     for name in ('root', 'style', 'post', 'reading', 'gallery', 'lyrics', 'custom'))

    def page(path, title, content, description=None, scripts=(), article=False):
        link = site + path
        desc = escape(description or cfg['description'])
        if path != '404.html':
            pages.append(link)
        scripts_html = ''.join(f'<script defer src="{base}js/{s}.js"></script>' for s in scripts)
        name = f'{escape(title)} · {blog}' if path else blog
        files[path if path == '404.html' else path + 'index.html'] = f"""<!doctype html>
<html lang="{escape(cfg['language'])}" data-base="{base}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>{name}</title>
  <meta name="description" content="{desc}">
  <meta name="generator" content="Simple Blog Starter">
  <meta property="og:type" content="{'article' if article else 'website'}">
  <meta property="og:title" content="{name}">
  <meta property="og:description" content="{desc}">
  <meta property="og:url" content="{escape(link)}">
  <link rel="alternate" type="application/rss+xml" title="{blog}" href="{base}feed.xml">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,400;0,500;0,600;0,700;1,400&amp;display=swap">
  {styles}<script defer src="{base}js/theme.js"></script>
  <script defer src="{base}js/reading.js"></script>
  <script defer src="{base}js/accessibility.js"></script>
  {scripts_html}
</head>
<body>
  <header class="header"><section class="header-container">
    <a class="logo" href="{base}">{blog}</a><ul class="nav">{nav}</ul>
  </section></header>
  {content}
  <footer class="footer"><span>© {date.today().year} {escape(cfg['author'])}</span></footer>
</body>
</html>
"""

    posts = []
    for path in sorted((ROOT / 'posts').glob('*.md')):
        if path.is_symlink():
            raise ValueError('Posts must be regular files.')
        item = parse(read(path), path.stem, cfg)
        day = item['date']
        route = day.replace('-', '/') + '/' + path.stem + '/'
        sources[route + 'index.html'] = item
        body = render(item['body'], base)
        text = plain(body)
        minutes = max(1, math.ceil(len(re.findall(r'[\u3400-\u9fff]', text)) / 350 +
                                   len(re.findall(r'[A-Za-zÀ-ž0-9А-я]+', text)) / 220))
        tag = item['category']
        posts.append(dict(title=item['title'], summary=item['summary'], date=day, tag=tag,
                          url=base + route, minutes=minutes, text=text))
        page(route, item['title'], f"""<main class="main">
    <article class="post">
      <h1 class="post-title">{escape(item['title'])}</h1>
      <div class="post-meta"><time class="date">{day}</time>
        <div class="tags"><div class="tag-item">{escape(tag)}</div></div>
      </div>
      <div class="post-content">{body}</div>
    </article>
  </main>""", item['summary'], article=True)

    posts.sort(key=lambda item: item['date'], reverse=True)
    hero = f"""<section class="home-hero" aria-label="Welcome">
      <p class="hero-typing" id="hero-typing" data-text="{escape(cfg['headline'])}" data-snow="{str(cfg['snow']).lower()}"></p>
      <button type="button" class="scroll-arrow" id="scroll-arrow" aria-label="Scroll to posts">
        <span class="scroll-arrow-line" aria-hidden="true"></span>
      </button>
    </section>""" if cfg['headline'] else ''
    listing = '\n'.join(map(home_item, posts)) or '<p>No posts yet.</p>'
    page('', '', f'<main class="main">{hero}<div class="post-list" id="post-list">{listing}</div></main>',
         scripts=['home-hero'] if hero else [])
    page('archives/', 'Archives', f'<main class="main">{archive(posts)}</main>')
    for tag in cfg['categories']:
        rows = ''.join(f'<li class="archive-item"><span class="date">{x["date"]}</span>{anchor(x)}</li>'
                       for x in posts if x['tag'] == tag)
        page(links[tag], tag, f'<main class="main"><h1>{escape(tag)}</h1><ul class="archives">{rows}</ul></main>')

    about = render(read(ROOT / 'about.md'), base)
    page('about/', 'About', f'<main class="main"><div class="post-content">{about}</div></main>')
    extras = [dict(title='About', tag='Page', url=base + 'about/', text=plain(about))]
    if 'Gallery' in cfg['navigation']:
        photos = []
        for photo in cfg.get('photos', []):
            filename = photo['file']
            if not re.fullmatch('[A-Za-z0-9_-]+[.][A-Za-z0-9]+', filename) or not (ROOT / 'assets/media' / filename).is_file():
                raise ValueError('Missing or invalid gallery filename. Check assets/media and site.toml.')
            caption = escape(photo['caption'])
            photos.append(f"""<div class="gallery-item">
              <img class="gallery-image" src="{base}media/{filename}" alt="{caption}" loading="lazy">
              <div class="gallery-tag">{escape(photo['title'])}</div>
              <div class="gallery-overlay"><p class="gallery-description">{caption}</p></div>
            </div>""")
        gallery = read(ROOT / 'templates/gallery.html').replace('{{items}}', '\n'.join(photos))
        page(links['Gallery'], 'Gallery', gallery, scripts=['gallery'])
        extras.append(dict(title='Gallery', tag='Page', url=base + links['Gallery'], text=plain(' '.join(photos))))
    if 'Lyrics' in cfg['navigation']:
        page(links['Lyrics'], 'Lyrics', read(ROOT / 'templates/lyrics.html') +
             f'<script type="module" src="{base}tags/Lyrics/lyrics.js"></script>')
        extras.append(dict(title='Lyrics', tag='Page', url=base + links['Lyrics'], text='Listening notes'))
    page('404.html', 'Page not found', f'<main class="main"><h1>Page not found</h1><a href="{base}">Return home</a></main>')
    files['js/catalog.json'] = json.dumps(posts + extras, ensure_ascii=False, indent=2)
    files['.nojekyll'] = ''
    rss = ET.Element('rss', version='2.0')
    channel = ET.SubElement(rss, 'channel')
    for key, value in [('title', cfg['title']), ('link', site), ('description', cfg['description'])]:
        ET.SubElement(channel, key).text = value
    for post in posts:
        node = ET.SubElement(channel, 'item')
        link = site + post['url'].removeprefix(base)
        published = datetime.fromisoformat(post['date']).replace(tzinfo=timezone.utc)
        for key, value in [('title', post['title']), ('link', link), ('guid', link), ('category', post['tag']),
                           ('description', post['summary']), ('pubDate', format_datetime(published))]:
            ET.SubElement(node, key).text = value
    files['feed.xml'] = xml_text(rss)
    sitemap = ET.Element('urlset', xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')
    for link in sorted(pages):
        ET.SubElement(ET.SubElement(sitemap, 'url'), 'loc').text = link
    files['sitemap.xml'] = xml_text(sitemap)
    return files, sources


def assets():
    folder = ROOT / 'assets'
    navigation = config()['navigation']
    for path in folder.rglob('*'):
        rel = path.relative_to(folder)
        if any(part.startswith('.') for part in rel.parts) or path.resolve() != path or not path.is_file():
            continue
        if path.suffix.lower() not in {'.css', '.js', '.svg', '.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.woff2'}:
            continue
        if 'Lyrics' not in navigation and rel.as_posix().startswith('tags/Lyrics/'):
            continue
        yield rel.as_posix(), path
