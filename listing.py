"""Render the post list and archive timeline."""
import calendar
from html import escape
from itertools import groupby


def home_item(item):
    title, summary = escape(item['title'], False), escape(item['summary'], False)
    url, tag = escape(item['url']), item['tag']
    day = item['date'].replace('-', '.')
    return f'''      <section class="post-item">
        <a class="post-item-title" href="{url}">{title}</a>
        <div class="post-item-summary">
          {summary}
          <a class="read-more" href="{url}" aria-label="Read {escape(item['title'])}"> ... </a>
        </div>
        <div class="post-item-extra">
          <div class="date">{day}</div>
          <div class="tags"><div class="tag-item">{tag}</div></div>
        </div>
      </section>'''


def anchor(item):
    return f'<a class="title" href="{escape(item["url"])}">{escape(item["title"], False)}</a>'


def archive(items):
    out = [f'<section class="timeline"><header><h1>Archives</h1><span>{len(items)} {"post" if len(items)==1 else "posts"}</span></header>']
    for year, group in groupby(items, lambda x: x['date'][:4]):
        entries = list(group)
        out.append(f'<section class="year"><h2>{year} <small>{len(entries)}</small></h2>')
        for month, month_posts in groupby(entries, lambda x: int(x['date'][5:7])):
            rows = list(month_posts)
            out.append(f'<section class="month"><h3>{calendar.month_name[month]} <small>{len(rows)}</small></h3><ul>')
            for post in rows:
                day = post['date']
                out.append(f'<li><time datetime="{day}">{day[-2:]}</time>{anchor(post)}<span>{post["tag"]}</span></li>')
            out.append('</ul></section>')
        out.append('</section>')
    return '\n'.join(out + ['</section>'])
