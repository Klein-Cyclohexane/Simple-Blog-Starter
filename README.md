# Simple Blog Starter

Write Markdown in your browser, keep each post as a file, and publish a static site. The editor runs on your computer. Readers get full-text search, a monthly archive, light and dark themes, a photo gallery and an optional listening journal.

**[Use this template](https://github.com/Klein-Cyclohexane/Simple-Blog-Starter/generate)** · [Download ZIP](https://github.com/Klein-Cyclohexane/Simple-Blog-Starter/archive/refs/heads/main.zip) · [Quick start](#quick-start) · [Deploy to GitHub Pages](docs/deployment.md)

![The published sample post in dark mode, with reading time, a table of contents and a sunset illustration](docs/screenshots/article.png)

## Quick start

Install [Python 3.11 or newer](https://www.python.org/downloads/). The first setup needs internet access to install the Markdown parser. You can write locally without an account, database or image host.

- **To try the sample**, download and extract the ZIP. Open the folder containing `blog.py`.
- **To publish on GitHub**, create a repository from the template, then clone **your copy**. The [deployment guide](docs/deployment.md) walks through this from the beginning.

### Windows

Double-click [`start.bat`](start.bat). It creates a virtual environment, installs the dependency and opens the local blog. Keep the terminal open while you write.

### macOS and Linux

In the project folder, run these commands once.

```sh
python3 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements.txt
python blog.py serve --open
```

Next time, run `.venv/bin/python blog.py serve --open` from the same folder.

On any platform, look for **My Journal** and the **New post** button. If the browser stays closed, open the `http://127.0.0.1:…/` address printed in the terminal. Press **Ctrl+C** in the terminal to stop the server.

## Write your first post

To try the editor with a finished example, open **Your first post** and click **Edit post**. The screenshot below shows the Markdown behind the article above.

![Local editor for Your first post with date, category, URL slug, summary, Markdown, Preview and Save locally](docs/screenshots/editor.png)

1. From the homepage, click **New post**. Fill in the title, date, category, URL slug and summary. For example, `morning-walk` with the date `2026-04-18` creates `posts/morning-walk.md` at `/2026/04/18/morning-walk/`.
2. Write in Markdown. Select text to apply **bold**, *italic* or ~~strikethrough~~. To add a photo, copy it to `assets/media/`, click **Image** and enter a path such as `/media/lake.svg`. Add a description between the square brackets.
3. Click **Preview** to check the body, then **Edit** to return to the source. Choose **Save locally** or press **Ctrl/Cmd + S**. The saved article opens in your browser.
4. Try **Ctrl/Cmd + K** to find your new post. Refresh any other tabs you have open.

**Save locally** writes a Markdown file. Publishing is a [separate step](#publish). To remove a sample post, delete its file from [`posts/`](posts/) and rebuild.

<details>
<summary>Prefer a text editor? Copy this complete Markdown example.</summary>

Save this as `posts/morning-walk.md` in UTF-8. Pick an unused filename with lowercase letters, digits and hyphens. Keep the four fields between the `+++` lines and choose a category listed in [`site.toml`](site.toml).

```markdown
+++
title = "Morning walk"
date = "2026-04-18"
category = "Blog"
summary = "The first clear morning after a week of rain."
+++

## At the lake

The path was still wet.

![A lake and a pale moon](/media/lake.svg)
```

Headings, lists, links, tables, fenced code and strikethrough are supported. Raw HTML is escaped. Changing the date or filename changes the public URL.

</details>

## Make it yours

<p align="center">
  <img src="docs/screenshots/home-mobile.png" width="32%" alt="Mobile homepage with a snowy cover and two recent posts">
  <img src="docs/screenshots/gallery-mobile.png" width="32%" alt="Mobile gallery in light mode with two landscape illustrations">
  <img src="docs/screenshots/notes-mobile.png" width="32%" alt="Mobile field notes with a table of contents, lake illustration and observation table">
</p>

Start with [`site.toml`](site.toml). Replace `My Journal` and `Your Name`, change the cover sentence, then refresh the local preview.

| What to change                                           | Where to edit                                                                                                       |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Site title, author, description, language and public URL | [`site.toml`](site.toml)                                                                                            |
| Cover and snowfall                                       | Set `headline = ""` to hide the cover or `snow = false` to turn off snow.                                           |
| Menu and categories                                      | Reorder `navigation` in `site.toml`. Add each new category to `categories` before using it in a post.               |
| Colors, fonts and page width                             | [`assets/css/custom.css`](assets/css/custom.css) loads last. See [theme variables](assets/css/root.css).            |
| About page                                               | [`about.md`](about.md)                                                                                              |
| Gallery                                                  | Put images in [`assets/media/`](assets/media/) and edit the `[[photos]]` entries in `site.toml`.                    |
| Listening journal                                        | Edit [`tracks.js`](assets/tags/Lyrics/tracks.js). Remove `Lyrics` or `Gallery` from `navigation` to omit that page. |
| Page layout                                              | [`sitegen.py`](sitegen.py), [`listing.py`](listing.py) and [`templates/`](templates/)                               |

The theme uses Montserrat from Google Fonts and falls back to system fonts offline.

## Publish

**GitHub Pages** — Select **GitHub Actions** in **Settings → Pages**. Push your changes, then choose **Actions → Publish static site → Run workflow**. Repeat the manual run after each update. The workflow detects your Pages URL and deploys only `dist/`.

**Other static hosts** — Set `url` in `site.toml` to the complete public address, including any project path. Run `python blog.py build` in the activated environment or `.venv\Scripts\python.exe blog.py build` on Windows. Upload the **contents of `dist/`**.

> Every Markdown post directly under `posts/` goes into the build, including future-dated posts. Keep unfinished work in the ignored `.drafts/` folder. Files in a public repository are readable even when the site does not link to them.

[Follow the deployment guide](docs/deployment.md) for first-time setup, updates, URL examples and troubleshooting.

## Origins and dependencies

The page structure and theme were adapted from a static blog originally generated with [Hexo 7.3.0](https://github.com/hexojs/hexo/releases/tag/v7.3.0) by Tommy Chen and the Hexo contributors ([upstream source](https://github.com/hexojs/hexo/tree/v7.3.0), [MIT license](https://github.com/hexojs/hexo/blob/v7.3.0/LICENSE)). This starter uses its own Python generator and local editor. It does not require or bundle the Hexo runtime. Markdown rendering uses [markdown-it-py](https://github.com/executablebooks/markdown-it-py).

Run `python -m unittest -v` in the activated environment to test sample builds, static output and conflict protection for edits.
