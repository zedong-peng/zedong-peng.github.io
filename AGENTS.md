# Repository guide

Zedong Peng's personal academic site, built on the [al-folio](https://github.com/alshedivat/al-folio) Jekyll template and served at https://zedongpeng.com. This file says how the site works. How a post is written is up to its author.

## Structure

- `_pages/`: the about page (`/`), the blog index, the CV and the 404 page. `/publications/` is only a redirect stub to `/cv/`.
- `_posts/`: blog posts, named `YYYY-MM-DD-kebab-case-title.md`. Their images are under `assets/img/blog/`.
- `_data/`: `cv.yml` (the CV), `series.yml` (blog series), `socials.yml`, `gallery.yml`.
- `_bibliography/papers.bib`: all publications, rendered by jekyll-scholar.
- `_layouts/`, `_includes/`, `_plugins/`: the templates.
- `assets/`: images, PDFs, JavaScript and standalone HTML.
- `feed.xml`: the Atom feed, which lists what the blog index lists.
- `_config.yml`: site settings, plugins, and the MathJax URL with its SRI hash. A file at the repository root is published unless it is listed under `exclude`.

## Build and deploy

```bash
docker compose up --detach      # serves http://localhost:8080 with live reload; add --build after a Gemfile change
docker compose logs -f jekyll   # follow the first build
docker compose down
```

A push to `main` runs `.github/workflows/deploy.yml`: Jekyll build, the CV printed to PDF, then `_site` uploaded straight to GitHub Pages (no `gh-pages` branch). Other paths under zedongpeng.com, such as `/memorytax/`, are separate repos with their own Pages. There is no test suite; a clean `bundle exec jekyll build` is the check.

## Theme

The look follows an ordinary anthropic.com article: sans (Poppins) for the header, titles, headings and small print, serif (Lora) for body text, light only. All styling is one hand-written file, `assets/css/site.css`, with no CSS framework and no icon font. It defines the fonts, sizes and colors as variables, including four colors for figures (`--clay`, `--olive`, `--sky`, `--cloud`). The header is `_includes/header.liquid`.

A page with its own figures, data or build can live in its own repo, served by that repo's GitHub Pages at `zedongpeng.com/<repo>/`. `assets/template/page.html` is the starting point: it links `site.css` and loads `/assets/js/site-header.js`, which inserts the same header. The blog lists such a page through a post that sets `redirect:`.

## CV and publications

The CV is `_data/cv.yml`, rendered at `/cv/` by `_layouts/cv.liquid`. The deploy workflow prints that page to `/assets/pdf/Zedong_Peng_CV.pdf`, so the PDF is generated and not committed. A CV entry's `links:` list of `label`/`url` pairs is rendered as `[label]` after the title.

Publications are `_bibliography/papers.bib`. Custom BibTeX fields add the links after a title: `website` (the venue page, shown as `[paper]`), `arxiv`, `pdf`, `code`, `data`, `slides`, `poster` and `video`.

## Posts

- `date` takes an explicit `+0800` offset. Jekyll does not build a post dated later than the build, so the date is earlier than the push that publishes it.
- `categories` is one of `better-ml`, `faster-ml` or `life`. The Posts menu in the header and the blog index are built from those three, and `category_names` in `_config.yml` holds how each is written on the page. `better-ml` is my own research on what a model or an agent can do, `faster-ml` is my own research on how fast a model runs, and `life` is everything else. Each has a page at `/blog/category/<name>/`.
- `lang` is `en` or `zh-CN`, and a Chinese post's file name ends in `-zh`. The site has no translations: a post exists in one language.
- `series` and `series_episode` put a post in a series defined in `_data/series.yml`. A series has no page of its own; the box on each episode lists the others.
- `redirect:` sends a post to a page that lives elsewhere, which is how a standalone site appears on the blog index.
- A post with three or more `##` headings shows a numbered list of them: a rail left of the text from 1440px wide, and below that a bar naming the current section. `toc: false` hides it, and `{: .no_toc}` after a heading leaves that heading out. It comes from `_layouts/post.liquid`, the `.toc` rules in `site.css` and `assets/js/toc.js`.
- A post's address holds its year. When its date or file name changes, the old address is gone and nothing forwards from it, so links to it elsewhere in the repo break.

## Gallery

`/gallery/` shows the photos of `_data/gallery.yml`, which documents an entry's fields; the files are under `assets/img/gallery/`. `_plugins/gallery-layout.rb` lays them out two a row on a 12-column grid, as anthropic.com/research's gallery view does, and picks each row's sizes and positions from a hash of its two file names, so adding a photo at the top moves the photos below it.

Each photo is one JPEG converted from the HEIC original at full resolution with its EXIF kept, GPS coordinates included. I choose which photos to publish, so one whose location is private is not added. Places in China are named in Chinese and places in Japan in Japanese, as `南京・瞻园` and `東京・港区`; other places are named in English.
