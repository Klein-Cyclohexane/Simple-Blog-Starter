# Simple Blog Starter

A personal blog you can edit on your computer and publish as static files. Write Markdown in the browser or in your favorite text editor. The sample includes two posts, an About page, original SVG illustrations, a gallery and a listening journal.

Use **Use this template → Create a new repository** on GitHub, or **Code → Download ZIP** and extract the folder. You can customize the layout, code and sample content for your own site. No account, database or image hosting service is needed to write locally.

## Open the editor

Install [Python 3.11 or newer](https://www.python.org/downloads/). The first setup downloads the Markdown parser.

**Windows** — Double-click `start.bat`. It creates a virtual environment, installs the dependency and opens the blog in your browser. Keep the terminal open while editing.

**macOS or Linux** — In the extracted folder, run

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python blog.py serve --open
```

If the browser stays closed, open the local address printed in the terminal. Stop the preview with Ctrl+C. For a predictable address, use `python blog.py serve --port 8080` and open [the local blog](http://127.0.0.1:8080/).

## Write your first post

1. Click **New post** on the homepage. To change a sample, open its article page and click **Edit post**.
2. Enter the title, date, category, URL slug and summary. A slug such as `morning-walk` creates `posts/morning-walk.md`. The date and slug determine the public URL.
3. Write in Markdown. Select text to apply bold, italic or strikethrough. Put pictures in `assets/media/` and use **Image**, or type `![A lake](/media/lake.svg)`.
4. Select **Preview** to check the body. Click **Save locally** or press Ctrl/Cmd + S. Refresh other tabs to see changes.
5. Remove the sample Markdown files once you have written your own posts. To delete a post, remove its Markdown file and rebuild.

Every Markdown file directly under `posts/` is published, including future dates. Keep unfinished work in the ignored `.drafts/` directory. Files in a public repository can be read even if the site does not link to them. Keep secrets and private material out of Git.

### Write in a text editor

Use UTF-8 with a TOML header. Use lowercase letters, numbers and hyphens for the filename. The post body supports headings, lists, links, images, fenced code, tables and strikethrough. Raw HTML is escaped.

```markdown
+++
title = "Morning walk"
date = "2026-04-18"
category = "Blog"
summary = "The first clear morning after a week of rain."
+++

## At the lake

The path was still wet.
```

## Make it yours

| Change | Where |
| --- | --- |
| Name, author, language, headline, snow and public URL | `site.toml` |
| Navigation order and categories | `navigation` and `categories` in `site.toml` |
| Colors, fonts and page width | `assets/css/custom.css`, loaded after the theme |
| About page | `about.md` |
| Gallery photos and captions | `assets/media/` and the `[[photos]]` entries in `site.toml` |
| Optional listening journal | `assets/tags/Lyrics/tracks.js` |
| Header, footer and page layout | `sitegen.py`, `listing.py` and `templates/` |

Remove **Gallery** or **Lyrics** from the navigation to omit that page. A blank headline hides the cover. Set `snow = false` to keep the cover without snow. Refresh after changing files. The theme requests Montserrat from Google Fonts and uses system fonts when offline.

## Build and publish

Set `url` in `site.toml` to your full public URL, including any subdirectory. Activate your environment and run

```sh
python blog.py build
```

On Windows after using `start.bat`, run `.venv\Scripts\python.exe blog.py build`. To override the configuration for one build, run `python blog.py build --url https://example.org/journal/`.

Upload **only the contents of `dist/`** to a static host. This folder is regenerated, so edit source files instead. The browser editor and write endpoints only run on the local preview server. The export includes search (Ctrl/Cmd + K), a monthly timeline, reading estimates, image zoom, dark mode, RSS at `feed.xml` and a sitemap at `sitemap.xml`.

### GitHub Pages

1. In your own repository, open **Settings → Pages** and select **GitHub Actions** as the source.
2. Commit and push your posts and configuration. In **Actions → Publish static site**, choose **Run workflow** on the branch you want to publish.
3. Open the deployment URL after the job completes. Run the workflow again for later updates. It uses the GitHub Pages URL and publishes only the static output.

The workflow requires no personal access token. See [GitHub's Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

## Origins and dependencies

The page structure and theme were adapted from a static blog originally generated with [Hexo 7.3.0](https://github.com/hexojs/hexo/releases/tag/v7.3.0) by Tommy Chen and the Hexo contributors ([upstream source](https://github.com/hexojs/hexo/tree/v7.3.0), [MIT license](https://github.com/hexojs/hexo/blob/v7.3.0/LICENSE)). This starter uses its own Python generator and local editor, developed with OpenAI Codex. It does not require or bundle the Hexo runtime. Markdown rendering uses [markdown-it-py](https://github.com/executablebooks/markdown-it-py).

Run `python -m unittest -v` to test the sample build, static output and conflict protection for edits.
