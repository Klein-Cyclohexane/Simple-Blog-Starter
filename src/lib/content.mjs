import { readFileSync, readdirSync, lstatSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { parse } from 'smol-toml';
import MarkdownIt from 'markdown-it';

export const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
export const sectionPath = name => ['About', 'Archives'].includes(name) ? name.toLowerCase() + '/' : 'tags/' + name + '/';

export function settings() {
  const config = parse(read('site.toml'));
  const { categories, navigation } = config;
  const reserved = ['archives', 'about', 'gallery', 'lyrics'];
  if (!categories.length || new Set(categories.map(c => c.toLowerCase())).size !== categories.length ||
      categories.some(c => !/^[a-z0-9_-]+$/i.test(c) || reserved.includes(c.toLowerCase()))) {
    throw new Error('Choose distinct category names using letters, digits, - or _.');
  }
  const pages = [...categories, 'Archives', 'About', 'Gallery', 'Lyrics'];
  for (const name of navigation) {
    if (!pages.includes(name)) throw new Error('Unknown navigation item: ' + name);
  }
  if (navigation.includes('Gallery')) {
    const files = mediaFiles();
    for (const photo of config.photos ?? []) {
      if (!files.includes(photo.file)) throw new Error('Missing gallery image: ' + photo.file);
    }
  }
  return config;
}

export function mediaFiles(prefix = '') {
  const folder = join('assets/media', prefix);
  if (!existsSync(folder)) return [];
  if (!lstatSync(folder).isDirectory()) throw new Error('Use a regular media directory.');
  const files = [];
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const path = prefix + entry.name;
    if (entry.isDirectory()) files.push(...mediaFiles(path + '/'));
    if (entry.isFile() && /\.(?:avif|gif|jpe?g|png|svg|webp)$/i.test(entry.name)) files.push(path);
  }
  return files;
}

export function validateSlug(slug) {
  if (typeof slug !== 'string' || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(slug) ||
      /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/.test(slug)) {
    throw new Error('Use a lowercase filename with letters, digits and hyphens.');
  }
}

export function parsePost(source, slug, config) {
  validateSlug(slug);
  const match = /^\+\+\+\n([\s\S]*?)\n\+\+\+\n([\s\S]*)$/.exec(source);
  if (!match) throw new Error(slug + '.md needs a TOML header between +++ lines.');
  const meta = parse(match[1]);
  if (meta.date instanceof Date) meta.date = meta.date.toISOString();
  if (Object.keys(meta).sort().join(',') !== 'category,date,summary,title' ||
      Object.values(meta).some(v => typeof v !== 'string' || !v.trim()) || !match[2].trim()) {
    throw new Error('Fill in title, date, category, summary and body for ' + slug);
  }
  if (!config.categories.includes(meta.category)) throw new Error('Choose a category from site.toml.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.date) || isNaN(Date.parse(meta.date)) ||
      new Date(meta.date).toISOString().slice(0, 10) !== meta.date) throw new Error('Use a valid YYYY-MM-DD date.');
  const version = createHash('sha256').update(source).digest('hex');
  return { ...meta, slug, body: match[2].trim(), version };
}

export function loadPosts(config = settings()) {
  if (!existsSync('posts')) return [];
  if (!lstatSync('posts').isDirectory()) throw new Error('Use a regular posts directory.');
  const posts = readdirSync('posts').filter(name => name.endsWith('.md')).sort().map(name => {
    const path = join('posts', name);
    if (!lstatSync(path).isFile()) throw new Error('Posts must be regular files.');
    return parsePost(read(path), name.slice(0, -3), config);
  });
  return posts.sort((a, b) => b.date.localeCompare(a.date));
}

export const postPath = post => post.date.replaceAll('-', '/') + '/' + post.slug + '/';
const md = new MarkdownIt({ html: false, breaks: true });
export function render(source, base = '/') {
  const tokens = md.parse(source, {});
  const toc = [];
  const ids = new Set();
  for (const [i, token] of tokens.entries()) {
    if (token.type !== 'heading_open' || !['h2', 'h3'].includes(token.tag)) continue;
    const title = tokens[i + 1].children.map(t => t.content).join('').trim();
    const stem = title.toLowerCase().replace(/[^\p{L}\p{N}_\s-]/gu, '').trim().replace(/\s+/g, '-') || 'section';
    let id = stem;
    for (let n = 2; ids.has(id); n++) id = stem + '-' + n;
    ids.add(id);
    token.attrSet('id', id);
    toc.push({ id, title, level: token.tag[1] });
  }
  const html = md.renderer.render(tokens, md.options, {}).replace(/(\b(?:href|src)=")\/(?!\/)/g, '$1' + base);
  const text = html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()
    .replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&amp;', '&');
  const words = text.match(/[\u3400-\u9fff]|[A-Za-zÀ-ž0-9А-я]+/gu) ?? [];
  return { html, toc, text, minutes: Math.max(1, Math.ceil(words.length / 220)) };
}
