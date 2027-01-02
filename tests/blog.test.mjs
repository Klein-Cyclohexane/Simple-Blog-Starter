import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { editorMiddleware, savePost } from '../editor/server.mjs';
import { parsePost, read, render, loadPosts, settings } from '../src/lib/content.mjs';

function scratch(t) {
  const dir = mkdtempSync(join(tmpdir(), 'starter-test-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('Markdown keeps project links, escapes HTML and assigns stable heading IDs', () => {
  const { html, toc } = render('## A lake\n\n![Lake](/media/lake.svg)\n\n### A lake\n\n<script>alert(1)</script>', '/demo/');
  assert.match(html, /src="\/demo\/media\/lake.svg"/);
  assert.doesNotMatch(html, /<script>/);
  assert.deepEqual(toc.map(h => h.id), ['a-lake', 'a-lake-2']);
  assert.match(render('~~gone~~').html, /<s>gone<\/s>/);
});

test('local writes preserve TOML and reject stale revisions, invalid dates and slugs', t => {
  const dir = scratch(t);
  const config = { categories: ['Note'] };
  const data = { title: 'Snow & "ice"', category: 'Note', date: '2026-01-01',
    summary: 'Example', slug: 'snow', body: '**Hi**', version: '' };
  const save = item => savePost(item, config, dir);
  assert.equal(save(data), '/2026/01/01/snow/');
  assert.throws(() => save(data), { status: 409 });
  const post = parsePost(read(join(dir, 'snow.md')), 'snow', config);
  assert.equal(post.title, data.title);
  save({ ...post, body: 'Second version' });
  assert.throws(() => save(post), { status: 409 });
  assert.throws(() => save({ ...data, slug: '../bad' }), /filename/);
  assert.throws(() => save({ ...data, date: '2026-02-30' }), /date/);
});

test('the local editor checks request origin and session before accepting changes', async t => {
  const server = createServer(editorMiddleware());
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const origin = 'http://127.0.0.1:' + server.address().port;
  const send = (path, data, token = '', from = origin) => fetch(origin + '/_local/' + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: from, 'X-Local-Editor': token },
    body: JSON.stringify(data)
  });
  assert.equal((await send('session', {path: '/'}, '', 'https://example.org')).status, 403);
  assert.equal((await send('save', {})).status, 403);
  const session = await (await send('session', {path: '/'})).json();
  assert.ok(session.token);
  const preview = await send('preview', {body: '**Hi**'}, session.token);
  assert.match((await preview.json()).html, /<strong>Hi<\/strong>/);
});

test('the production build uses the project base and excludes local authoring files', t => {
  const out = join(scratch(t), 'dist');
  execFileSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', out], {
    env: { ...process.env, SITE_URL: 'https://example.org/demo/', ASTRO_TELEMETRY_DISABLED: '1' },
  });
  const file = name => readFileSync(join(out, name), 'utf8');
  const config = settings();
  const data = JSON.parse(file('js/catalog.json'));
  assert.ok(data.every(p => p.url.startsWith('/demo/')));
  assert.match(file('index.html'), /data-base="\/demo\/"/);
  assert.equal(file('feed.xml').split('<item>').length - 1, loadPosts(config).length);
  assert.ok(file('sitemap.xml').includes('<loc>https://example.org/demo/</loc>'));
  for (const item of data.filter(p => p.date)) {
    assert.ok(file('archives/index.html').includes(item.url));
    assert.match(file(item.url.slice('/demo/'.length) + 'index.html'), /class="read-time"/);
  }
  const files = readdirSync(out, { recursive: true, withFileTypes: true });
  for (const entry of files.filter(e => e.isFile())) {
    assert.doesNotMatch(entry.name, /\.(md|py|toml|astro|mjs)$/);
    if (/\.(js|json|html)$/.test(entry.name)) {
      const body = read(join(entry.parentPath, entry.name));
      assert.doesNotMatch(body, /\/_local\/|X-Local-Editor|Save locally|id="compose"/);
    }
  }
  for (const section of ['Gallery', 'Lyrics']) {
    const page = data.some(p => p.url === '/demo/tags/' + section + '/');
    assert.equal(page, config.navigation.includes(section));
  }
});
