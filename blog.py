"""Local preview and static export. Only the local server can edit sources."""
import argparse
import json
import mimetypes
import os
import secrets
import tempfile
import threading
import webbrowser
from datetime import date
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

from sitegen import ROOT, assets, build, config, fingerprint, parse, read, render

LOCK = threading.RLock()
TOKEN = secrets.token_urlsafe(32)


def export(url=None, output=ROOT / 'dist'):
    files, _ = build(url)
    targets = dict(assets())
    if output.resolve() != output:
        raise ValueError('Choose a regular output directory.')
    output.mkdir(exist_ok=True)
    manifest = output / '.generated'
    if manifest.is_symlink() or (not manifest.exists() and any(output.iterdir())):
        raise ValueError('Use an empty dist directory for the first build.')
    previous = set(json.loads(read(manifest))) if manifest.exists() else set()
    current = set(files) | set(targets)
    for name in previous | current:
        target = output / name
        if target.resolve() != target or not target.resolve().is_relative_to(output):
            raise ValueError('Unexpected output path.')
        if target.exists() and name not in previous:
            raise ValueError(f'Remove the unrelated file {name} from dist before building.')
    for name in current:
        target = output / name
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(files[name].encode() if name in files else targets[name].read_bytes())
    for name in previous - current:
        (output / name).unlink(missing_ok=True)
    manifest.write_text(json.dumps(sorted(current)), encoding='utf-8')
    print(f'Wrote {len(current)} files to {output}')


def save(data):
    keys = ('title', 'date', 'summary', 'category', 'body', 'slug', 'version')
    if any(not isinstance(data.get(key), str) for key in keys):
        raise ValueError('Invalid post fields.')
    meta = '\n'.join(k + ' = ' + json.dumps(data[k].strip(), ensure_ascii=False) for k in keys[:4])
    source = '+++\n' + meta + '\n+++\n\n' + data['body'].strip() + '\n'
    post = parse(source, data['slug'], config())
    path = ROOT / 'posts' / (post['slug'] + '.md')
    if path.resolve() != path:
        raise ValueError('Not a regular post path.')
    path.parent.mkdir(exist_ok=True)
    with LOCK:
        if (path.exists() and fingerprint(read(path)) != data['version']) or (not path.exists() and data['version']):
            raise FileExistsError('Slug already in use or post changed. Copy your work and reload.')
        with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as tmp:
            tmp.write(source.encode())
        try:
            os.replace(tmp.name, path)
        finally:
            Path(tmp.name).unlink(missing_ok=True)
    return '/' + post['date'].replace('-', '/') + '/' + post['slug'] + '/'


class Handler(BaseHTTPRequestHandler):
    def send_bytes(self, body, mime, code=200):
        self.send_response(code)
        for k, v in [('Content-Type', mime), ('Content-Length', str(len(body))), ('Cache-Control', 'no-store'),
                     ('X-Content-Type-Options', 'nosniff'), ('X-Frame-Options', 'DENY'),
                     ('Referrer-Policy', 'no-referrer'),
                     ('Content-Security-Policy', "default-src 'self'; script-src 'self'; img-src 'self' https:; "
                      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; "
                      "object-src 'none'; base-uri 'none'; frame-ancestors 'none'")]:
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(body)

    def respond(self, code=200, **fields):
        self.send_bytes(json.dumps(fields).encode(), 'application/json', code)

    @property
    def host(self):
        return '127.0.0.1:' + str(self.server.server_port)

    def do_GET(self):
        if self.headers.get('Host') != self.host:
            return self.respond(403, error='Use the local preview address.')
        name = unquote(urlsplit(self.path).path).lstrip('/')
        if name == '_local/write.js':
            return self.send_bytes((ROOT / 'editor/write.js').read_bytes(), 'text/javascript')
        try:
            static = dict(assets())
            if name in static:
                mime = 'text/javascript' if name.endswith('.js') else mimetypes.guess_type(name)[0]
                return self.send_bytes(static[name].read_bytes(), mime or 'application/octet-stream')
            with LOCK:
                files, sources = build('http://' + self.host)
            if name not in files:
                name = name.rstrip('/') + ('/' if name.rstrip('/') else '') + 'index.html'
            if name not in files:
                return self.send_bytes(files['404.html'].encode(), 'text/html; charset=utf-8', 404)
            text = files[name]
            if name == 'index.html' or name in sources:
                state = dict(post=sources.get(name), today=date.today().isoformat(),
                             categories=config()['categories'], token=TOKEN)
                extra = '<script type="application/json" id="local-data">' + json.dumps(state).replace('<', r'\u003c') + '</script>'
                extra += read(ROOT / 'editor/toolbar.html')
                text = text.replace('</body>', extra + '</body>')
            self.send_bytes(text.encode(), (mimetypes.guess_type(name)[0] or 'text/plain') + '; charset=utf-8')
        except (OSError, KeyError, ValueError) as exc:
            self.send_bytes(str(exc).encode(), 'text/plain; charset=utf-8', 500)

    def do_POST(self):
        if (self.headers.get('Host') != self.host or self.headers.get('Origin') != 'http://' + self.host or
                self.headers.get('X-Local-Editor') != TOKEN or self.headers.get_content_type() != 'application/json'):
            return self.respond(403, error='Session expired. Copy your work before refreshing.')
        try:
            size = int(self.headers.get('Content-Length', '0'))
            if not 0 < size <= 2_000_000:
                return self.respond(413, error='Enter a post under 2 MB.')
            data = json.loads(self.rfile.read(size))
            if not isinstance(data, dict):
                raise ValueError('Expected a post.')
            if self.path == '/_local/preview' and isinstance(data.get('body'), str):
                return self.respond(html=render(data['body'], '/'))
            if self.path == '/_local/save':
                return self.respond(url=save(data))
            self.respond(404, error='Unknown action.')
        except FileExistsError as exc:
            self.respond(409, error=str(exc))
        except ValueError as exc:
            self.respond(400, error=str(exc))
        except OSError:
            self.respond(500, error='Could not save the file. Check local permissions.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='command', required=True)
    preview = commands.add_parser('serve', help='Start the local editor')
    preview.add_argument('--port', type=int, default=0)
    preview.add_argument('--open', action='store_true')
    publish = commands.add_parser('build', help='Export the static site to dist')
    publish.add_argument('--url', help='Override site.toml with the full publishing URL')
    opts = parser.parse_args()
    if opts.command == 'build':
        export(opts.url)
        return
    with ThreadingHTTPServer(('127.0.0.1', opts.port), Handler) as server:
        url = f'http://127.0.0.1:{server.server_port}/'
        print(f'Open {url}  (Ctrl+C to stop)', flush=True)
        if opts.open:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == '__main__':
    main()
