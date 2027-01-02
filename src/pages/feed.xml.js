import { config, base, posts } from '../lib/site.mjs';
import { escape, xml } from '../lib/xml.mjs';

export function GET({ site }) {
  const items = posts.map(post => {
    const link = escape(new URL(post.url, site));
    return `<item><title>${escape(post.title)}</title><link>${link}</link><guid>${link}</guid>
      <category>${escape(post.category)}</category><description>${escape(post.summary)}</description>
      <pubDate>${new Date(post.date).toUTCString()}</pubDate></item>`;
  });
  return xml(`<rss version="2.0"><channel><title>${escape(config.title)}</title>
    <link>${escape(new URL(base, site))}</link><description>${escape(config.description)}</description>
    ${items.join('\n')}</channel></rss>`);
}
