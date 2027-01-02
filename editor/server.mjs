import { randomBytes, randomUUID } from 'node:crypto';
import { lstatSync, mkdirSync, renameSync, writeFileSync, unlinkSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { stringify } from 'smol-toml';
import { settings, loadPosts, parsePost, postPath, read, render, validateSlug } from '../src/lib/content.mjs';

const conflict = () => Object.assign(new Error('Slug already in use or post changed. Copy your work and reload.'), { status: 409 });

export function savePost(data, config, dir = 'posts') {
  const { slug, version } = data;
  validateSlug(slug);
  if (!['title', 'category', 'summary', 'date', 'body', 'version'].every(k => typeof data[k] === 'string')) {
    throw new Error('Invalid post fields.');
  }
  const meta = Object.fromEntries(['title', 'date', 'category', 'summary'].map(k => [k, data[k].trim()]));
  const source = '+++\n' + stringify(meta).trim() + '\n+++\n\n' + data.body.trim() + '\n';
  const post = parsePost(source, slug, config);
  mkdirSync(dir, { recursive: true });
  if (!lstatSync(dir).isDirectory()) throw new Error('Use a regular posts directory.');
  const path = join(dir, slug + '.md');
  const current = lstatSync(path, { throwIfNoEntry: false });
  // Check and replace synchronously so two saves cannot interleave.
  if (current ? !current.isFile() || parsePost(read(path), slug, config).version !== version : version) throw conflict();
  const temp = join(dir, '.' + randomUUID() + '.tmp');
  writeFileSync(temp, source, { flag: 'wx' });
  try {
    renameSync(temp, path);
  } catch (error) {
    unlinkSync(temp);
    throw error;
  }
  return '/' + postPath(post);
}

export function editorMiddleware() {
  const token = randomBytes(32).toString('hex');
  return async (req, res, next) => {
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    if (!req.url.startsWith('/_local/')) return next();
    const host = '127.0.0.1:' + req.socket.localPort;
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const send = (status, data) => {
      res.writeHead(status, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(data));
    };
    if (req.headers.host !== host || req.socket.remoteAddress !== '127.0.0.1') {
      return send(403, { error: 'Use the local preview address.' });
    }
    if (req.method === 'GET' && req.url === '/_local/write.js') {
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
      return res.end(read('editor/write.js'));
    }
    if (req.method !== 'POST' || req.headers.origin !== 'http://' + host ||
        req.headers['content-type'] !== 'application/json' ||
        (req.url !== '/_local/session' && req.headers['x-local-editor'] !== token)) {
      return send(403, { error: 'Session expired. Copy your work before refreshing.' });
    }
    try {
      let size = 0;
      const chunks = [];
      for await (const chunk of req) {
        if ((size += chunk.length) > 2_000_000) return send(413, { error: 'Enter a post under 2 MB.' });
        chunks.push(chunk);
      }
      const data = JSON.parse(Buffer.concat(chunks).toString());
      if (req.url === '/_local/session') {
        const config = settings();
        const route = data.path.replace(/\/?$/, '/');
        const post = route === '/' ? null : loadPosts(config).find(p => '/' + postPath(p) === route);
        if (post === undefined) return send(404, { error: 'Post not found.' });
        const now = new Date();
        const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        return send(200, { post, today, categories: config.categories, token, toolbar: read('editor/toolbar.html') });
      }
      if (req.url === '/_local/preview' && typeof data.body === 'string') {
        return send(200, { html: render(data.body).html });
      }
      if (req.url === '/_local/save') return send(200, { url: savePost(data, settings()) });
      return send(404, { error: 'Unknown action.' });
    } catch (error) {
      send(error.status ?? 400, { error: error.message });
    }
  };
}

// Astro calls this hook only for the local development server.
export function localEditor() {
  return {
    name: 'local-markdown-editor',
    hooks: {
      'astro:server:setup': ({ server }) => {
        server.middlewares.use(editorMiddleware());
        const inputs = ['posts', 'assets/media', 'site.toml', 'about.md'].map(file => resolve(file));
        server.watcher.add(inputs);
        server.watcher.on('all', (_, path) => {
          if (inputs.some(input => path === input || path.startsWith(input + '/') || path.startsWith(input + '\\'))) {
            server.moduleGraph.invalidateAll();
          }
        });
      },
    },
  };
}
