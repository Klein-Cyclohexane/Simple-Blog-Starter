import { config, base, posts, gallery, lyrics } from '../lib/site.mjs';
import { sectionPath } from '../lib/content.mjs';
import { escape, xml } from '../lib/xml.mjs';

export function GET({ site }) {
  const paths = [base, base + 'archives/', base + 'about/', ...posts.map(p => p.url),
    ...config.categories.map(tag => base + sectionPath(tag))];
  if (gallery) paths.push(base + 'tags/Gallery/');
  if (lyrics) paths.push(base + 'tags/Lyrics/');
  const urls = paths.sort().map(path => '<url><loc>' + escape(new URL(path, site)) + '</loc></url>');
  return xml('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + urls.join('\n') + '</urlset>');
}
