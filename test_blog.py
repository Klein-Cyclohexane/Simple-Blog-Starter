"""Offline smoke tests for the sample, static builds and editor safeguards."""
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from xml.etree import ElementTree as ET

import blog
import sitegen


class Tests(unittest.TestCase):
    def test_build(self):
        files, sources = sitegen.build('https://example.org/demo/')
        self.assertGreaterEqual(len(sources), 1)
        data = json.loads(files['js/catalog.json'])
        self.assertEqual(len(sources), len(ET.fromstring(files['feed.xml']).findall('.//item')))
        self.assertTrue(all(row['url'].startswith('/demo/') for row in data))
        self.assertTrue(all(n.text.startswith('https://example.org/demo/')
                            for n in ET.fromstring(files['sitemap.xml']).iter() if n.tag.endswith('loc')))
        for path in sources:
            self.assertIn('/demo/' + path.removesuffix('index.html'), files['archives/index.html'])
        for body in files.values():
            self.assertNotIn('/_local/', body)
            self.assertNotIn('id="local-data"', body)
            self.assertNotIn(blog.TOKEN, body)
        self.assertIn('src="/demo/media/a.svg"', sitegen.render('![A](/media/a.svg)', '/demo/'))
        self.assertNotIn('<script>', sitegen.render('<script>alert(1)</script>', '/'))

    def test_output(self):
        with tempfile.TemporaryDirectory() as temp:
            out = Path(temp).resolve() / 'dist'
            blog.export('https://example.org/', out)
            blog.export('https://example.org/project/', out)
            self.assertIn('/project/', sitegen.read(out / 'index.html'))
            self.assertFalse((out / 'editor').exists())
            self.assertFalse(list(out.rglob('*.py')))
            self.assertFalse(list(out.rglob('*.md')))

    def test_local_edit(self):
        with tempfile.TemporaryDirectory() as temp, patch.object(blog, 'ROOT', Path(temp).resolve()):
            data = dict(title='A & B', slug='test', date='2025-04-03', summary='Demo', version='',
                        category=sitegen.config()['categories'][0], body='**One**')
            self.assertEqual(blog.save(data), '/2025/04/03/test/')
            with self.assertRaises(FileExistsError):
                blog.save(data)
            path = blog.ROOT / 'posts/test.md'
            saved = sitegen.parse(sitegen.read(path), 'test', sitegen.config())
            blog.save({**saved, 'body': 'Second edit'})
            self.assertIn('Second edit', sitegen.read(path))
            with self.assertRaises(FileExistsError):
                blog.save(saved)
            with self.assertRaises(ValueError):
                blog.save({**data, 'slug': '../bad'})


if __name__ == '__main__':
    unittest.main()
