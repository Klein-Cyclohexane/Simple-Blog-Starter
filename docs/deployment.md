# Publish your blog

[Back to the README](../README.md) · [GitHub Pages](#github-pages) · [Other static hosts](#other-static-hosts) · [Troubleshooting](#troubleshooting)

The local editor saves files on your computer. The generator builds the public site in `dist/`. You can let GitHub build that folder or build it yourself and upload it to another host.

## GitHub Pages

### 1. Create your own repository

1. Choose [Use this template](https://github.com/Klein-Cyclohexane/Simple-Blog-Starter/generate) and create a repository under your account. The examples below use `journal`.
2. In **your new repository**, select **Code → HTTPS** and copy the clone URL. Install [Git](https://git-scm.com/downloads) if needed.
3. Clone the repository, replacing `YOUR-USERNAME` and `journal` with your own values.

```sh
git clone https://github.com/YOUR-USERNAME/journal.git
cd journal
```

**Already tried the ZIP?** Keep the extracted folder. Copy your changed posts, media and configuration into the new clone. Leave `.astro/`, `node_modules/`, `.local/`, `.drafts/` and `dist/` behind. A ZIP download has no Git history or connection to your new repository.

### 2. Test and commit your changes

Follow the [local setup](../README.md#quick-start), edit [`site.toml`](../site.toml) and replace the sample posts. Open an article, test a picture and search for a title with **Ctrl/Cmd + K**.

Run the following from the repository root. Adjust the paths for the files you changed. Review the staged changes before committing, especially photos and sample files.

```sh
git status --short
git add site.toml about.md posts/ assets/media/
git diff --cached --stat
git commit -m "Publish my first post"
git push
```

If you edited the theme or listening journal, also stage the specific files you changed before committing. To deploy the unchanged sample, skip the commit and continue to step 3.

> **Check what will be public.** The generator includes all posts in `posts/`, even those dated in the future. Everything in `public/` is published. Supported images in `assets/media/` are copied even if no post references them. Keep private files and credentials outside the public repository.

### 3. Choose GitHub Actions as the source

In **your repository**, go to **Settings → Pages → Build and deployment**. Under **Source**, select **GitHub Actions**. The [included workflow](../.github/workflows/pages.yml) is ready to use. You can skip the suggested starter workflows.

### 4. Run the first deployment

1. Open **Actions** and choose **Publish static site** in the left sidebar.
2. Click **Run workflow**, select your default branch (usually `main`), then confirm **Run workflow**.
3. Open the new run. The **build** job sets up Node.js 24, runs `npm ci` and `npm test`, then runs `npm run build` with the Pages URL in `SITE_URL`. The **deploy** job publishes the static files.
4. When both jobs succeed, open the URL shown by **deploy**. Bookmark that address.

The workflow uses GitHub's built-in permissions. You do not need to create a personal access token. GitHub supplies the public URL for this build, overriding the `url` value in `site.toml`.

| Repository name | Typical Pages address |
| --- | --- |
| `journal` | `https://YOUR-USERNAME.github.io/journal/` |
| `YOUR-USERNAME.github.io` | `https://YOUR-USERNAME.github.io/` |

### 5. Check the published site

- Open an article from the homepage. Check its image, then refresh the article to test the direct link.
- Try search and open the archive. The public site should have **no New post or Edit post buttons**.
- Open `feed.xml` and `sitemap.xml` relative to the site's address. For the example above, the feed is at `https://YOUR-USERNAME.github.io/journal/feed.xml`.

### Publish later changes

**Save locally → Commit and push → Run workflow**. Only the last step deploys the update. The included workflow uses `workflow_dispatch`, so pushing commits alone leaves the live site unchanged.

To remove a post, delete its Markdown file, stage the deletion, commit and push, then run the workflow again. Changing the post date or slug also changes the article address. Update links to the old address when needed.

See [Astro’s GitHub Pages guide](https://docs.astro.build/en/guides/deploy/github/) and GitHub's guides to [creating a repository from a template](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-repository-from-a-template), [Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) and [manual workflow runs](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/manually-run-a-workflow).

## Other static hosts

After [local setup](../README.md#quick-start), set `url` in [`site.toml`](../site.toml) to your final address. Include the subdirectory when hosting below the domain root.

```toml
url = "https://example.org/journal/"
```

Build from the project folder and check the exported site.

```sh
npm run build
npm run preview
```

Open the address printed by Astro. For the example above, include `/journal/` in the preview address. Press **Ctrl+C** when finished. To override the public address for a single build, use one of the following commands.

**macOS or Linux**

```sh
SITE_URL=https://example.org/journal/ npm run build
```

**Windows PowerShell**

```powershell
$env:SITE_URL = "https://example.org/journal/"
npm.cmd run build
Remove-Item Env:SITE_URL
```

Upload the **contents of `dist/`** so that `dist/index.html` becomes `https://example.org/journal/index.html`. On a host that builds from source, use Node.js 24 with `npm ci`, use `npm run build` as the build command and select `dist` as the publish directory.

Keep editing the source files. The next build regenerates the output. The exported site has no editor UI or write endpoints. Avoid exposing the development server to the internet. People can still read the editor source if your source repository is public.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| The Windows launcher closes or fails | Run `node --version` and `npm.cmd --version` in a new terminal. Install Node.js 24 and run `npm.cmd ci` before reopening `start.bat`. |
| No edit button | Run `npm run dev` and use the address printed in the terminal. **New post** is on the homepage and **Edit post** is on individual posts. `npm run preview` only displays the static site. |
| A post changed in another tab | Copy your unsaved text before refreshing. Reopen the current file and reapply the changes, or choose a new slug if one is already taken. |
| No **Run workflow** button | Check that Actions is enabled, you have write access and `.github/workflows/pages.yml` is on the default branch. Select **Publish static site** first. |
| The build fails | Open the failing step in **Actions**. Check the TOML header, date, category and filenames. Run the local build to reproduce the error. |
| The page opens without styles or pictures | Check the full public URL, including the project path. Use `/media/lake.svg` in Markdown for `assets/media/lake.svg`. The generator adds the project path. Match filename capitalization exactly. |
| The old post is still online | Confirm that the latest workflow run used the commit containing your changes and that **deploy** succeeded. |
