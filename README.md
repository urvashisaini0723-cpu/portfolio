# Urvashi Saini — Portfolio

Personal portfolio of **Urvashi Saini**, an aspiring software developer from
Kaithal, Haryana. Built as a single-page React site with a warm, editorial
"scrapbook" look.

## Live site

- Frontend: https://portfolio-urvashi11.vercel.app
- API: https://urvashi-portfolio-api.onrender.com

## Tech stack

| Layer      | Tool                                   |
| ---------- | -------------------------------------- |
| UI         | React 19                               |
| Build      | Vite 6                                 |
| Styling    | Tailwind CSS v4 (`@tailwindcss/vite`)  |
| Animation  | Framer Motion + GSAP ScrollTrigger     |
| Scrolling  | Lenis smooth scroll                    |
| Email      | Brevo transactional email + Node API   |
| Fonts      | Cabinet Grotesk + Satoshi (Bunny Fonts)|

## Getting started

```bash
npm install
cp .env.example .env   # add your Brevo API key and sender email
npm run dev            # http://localhost:5173
npm run build          # production build in dist/
npm run preview        # preview the production build (API included)
npm start              # serve dist/ + /api/contact with the Node server
npm run test:email     # send a Brevo test email
npm run blog:auto:dry  # test Auto Blog Agent (no save / no push)
npm run blog:auto      # generate a blog and update src/data/blogs.json
npm run blog:auto:push # generate + git add / commit / push (Vercel deploy)
```

## Contact form (Brevo)

The contact form posts to `/api/contact`, a small server-side endpoint that
sends the message through [Brevo](https://www.brevo.com) transactional email.
The Brevo API key stays on the server and is **never** included in the browser
bundle (do not prefix it with `VITE_`).

1. In Brevo, open **Settings → Senders, Domains & Dedicated IPs** and verify
   the sender address (`urvashisaini0723@gmail.com`).
2. Open **Settings → SMTP & API → API Keys & MCP**, create/edit a key and give
   it **Transactional email** permission (or **Full access**). A restricted key
   without this permission fails with `permission_denied`.
3. Add the values to `.env`:

   ```bash
   BREVO_API_KEY=your_brevo_api_key_here
   CONTACT_TO_EMAIL=urvashisaini0723@gmail.com
   CONTACT_FROM_EMAIL=urvashisaini0723@gmail.com
   CONTACT_FROM_NAME=Urvashi Saini Portfolio
   ```

4. Restart `npm run dev` and submit the form, or run `npm run test:email` to
   check Brevo independently of the UI.

Every submission is sent to `CONTACT_TO_EMAIL` with the visitor's address as
**Reply-To**, so replying from Gmail goes straight back to them. The endpoint
validates name/email/message, uses a honeypot, and limits each IP to 5 messages
per 10 minutes.

## Project structure

```text
portfolio/
├── .github/
│   └── workflows/auto-blog.yml # Auto Blog Agent (Mon/Wed/Fri) + manual dry run
├── index.html                  # SEO / Open Graph meta, fonts
├── api/
│   └── contact.js              # Vercel serverless wrapper for /api/contact
├── netlify/
│   └── functions/contact.mjs   # Netlify function wrapper
├── server/
│   ├── index.js                # production static server + API
│   ├── contactHandler.js       # validation, rate limit, JSON responses
│   └── contactApi.js           # Brevo transactional email client
├── scripts/
│   ├── auto-blog.mjs           # Auto Blog Agent (Google CSE → Groq → Pixabay → blogs.json)
│   └── test-email.mjs          # standalone Brevo test
├── public/
│   ├── favicon.svg
│   ├── manifest.webmanifest
│   ├── robots.txt
│   ├── og-image.webp
│   ├── icons/                  # skill logos (C, C++, Git, VS Code, ...)
│   └── img/urvashi.webp        # hero portrait
├── src/
│   ├── main.jsx
│   ├── App.jsx
│   ├── index.css               # Tailwind theme + grain/stamp/marquee CSS
│   ├── data/
│   │   ├── blogs.json          # all blog posts (old cards + auto-agent posts)
│   │   └── content.js          # all page copy and links in one place
│   ├── hooks/
│   │   ├── useSmoothScroll.js  # Lenis + GSAP ticker
│   │   └── useReveal.js        # scroll-in reveal for .reveal elements
│   └── components/
│       ├── Header.jsx          # fixed nav, active link, mobile menu
│       ├── Hero.jsx            # marquee, intro, portrait, rotating star
│       ├── About.jsx           # intro copy + education cards
│       ├── Skills.jsx          # skill groups, soft skills, stats
│       ├── Learning.jsx        # training programmes
│       ├── Projects.jsx        # project cards (+ See more logic)
│       ├── Contact.jsx         # contact cards + form
│       ├── ContactIcons.jsx    # mail / GitHub / LinkedIn / pin icons
│       ├── Footer.jsx
│       ├── SectionTransition.jsx # nav curtain transition
│       └── Star.jsx            # shared star glyph
└── ...
```

## Design notes

- **Palette** — warm canvas `#f7f4f1`, near-black ink, dusty rose accent and
  deep plum for the header/contact sections. All colours are defined once in
  `src/index.css` as `@theme` tokens.
- **Type** — Cabinet Grotesk (700/800) for oversized headings, Satoshi
  (400/500/700) for body copy.
- **Texture** — the rose sections use a subtle SVG fractal-noise overlay
  (`.grain`) and cards are slightly rotated to feel hand-placed.
- **Motion** — hero text staggers in with Framer Motion, sections lift in with
  GSAP ScrollTrigger, the star rotates as you scroll through the hero, and the
  page uses Lenis for smooth scrolling.
- **Responsive** — hero stacks (portrait first) below `md`, nav collapses to a
  menu button, grids reflow from 2–3 columns to 1.
- **Skill icons** — brand marks live in `public/icons/` (C/C++/Git/Linux from
  Simple Icons, VS Code from Wikimedia Commons). OOP and Data Structures use
  custom line icons, and the Windows mark is a simple four-pane drawing. Swap
  any file for your own artwork while keeping the same filename.

## Editing content

Most text and links live in `src/data/content.js`:

- `NAV_ITEMS` — navigation labels/anchors
- `HERO_MARQUEE`, `ABOUT_TAGS`, `EDUCATION`
- `SKILL_GROUPS`, `SOFT_SKILLS`, `STATS`, `TRAINING`
- `PROJECTS` — add an entry and it appears automatically
- `CONTACT` — email, location, GitHub and LinkedIn links

The contact form sends submissions through Brevo (see setup above); if the
endpoint is unavailable it shows a direct email link instead.

## Deployment

The frontend runs on **Vercel** and the contact API runs on **Render**. The
Brevo key stays on Render and is never included in the browser bundle.

### Vercel (frontend)

- Live URL: https://portfolio-urvashi11.vercel.app
- Vercel project: `urvashi11/portfolio`
- The project is connected to GitHub repository
  `urvashisaini0723-cpu/portfolio` (branch `main`), so every push — including
  Auto Blog Agent commits — auto-deploys the live site.
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_BASE_URL=https://urvashi-portfolio-api.onrender.com`
  (Production and Preview; if omitted, the site uses Vercel's same-origin
  serverless `/api/contact` wrapper, which needs the Brevo env vars in Vercel).

The committed `vercel.json` keeps the Vite build settings consistent. The old
`urvashi-portfolio-tawny.vercel.app` URL belongs to a separate, unconnected
Vercel project and is not the canonical live site.

### Render (API)

The `urvashi-portfolio-api` Web Service uses:

- Build: `npm ci --include=dev && npm run build`
- Start: `npm start`
- Health check: `/api/health`

Set `BREVO_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`,
`CONTACT_FROM_NAME` and `ALLOWED_ORIGINS` in the Render dashboard.
`ALLOWED_ORIGINS` must include the Vercel production URL and the preview
wildcard, for example:

```text
https://portfolio-urvashi11.vercel.app,https://portfolio-*.vercel.app
```

`render.yaml` describes the API service; Render auto-deploys it from `main`.

### Other hosts

The wrappers in `api/` (Vercel serverless) and `netlify/` are kept for
single-host deployments, but the live setup above uses Vercel for the frontend
and Render for the API.

Update the canonical URL, Open Graph URLs, `robots.txt` and `sitemap.xml` if
the production domain changes.

## Known follow-ups

- `og-image.webp` is portrait-shaped; a 1200×630 landscape image renders better
  in social previews.

## Auto Blog Agent (3 days a week, blogs.json)

`scripts/auto-blog.mjs` publishes a new blog post **3 days a week (Monday, Wednesday,
Friday)** automatically:

1. **Find a topic** with Google Custom Search API. The niche rotates daily between
   **AI tools**, **tech**, and **student career tips for India**.
2. **Write the blog** with Groq in clear, simple **English** (Indian context). Groq
   returns JSON with `title`, `tag`, `description` (2 lines), `slug`, and `content`
   (Markdown). Existing titles and slugs are sent to the model, and duplicate
   titles/slugs are rejected and retried up to 3 times.
3. **Pick a unique, topic-relevant cover image** from Pixabay using keywords from
   the post title/tag, skip images already used by earlier posts, download the
   photo to `public/img/blogs/<slug>-<pixabay-id>.jpg`, and store that stable
   local path in the post (Pixabay hotlink URLs expire).
4. **Save the post** at the top of `src/data/blogs.json` with fields:
   `title`, `tag`, `description`, `image`, `date`, `slug`, `content`.
5. **Commit and push** `src/data/blogs.json` + the new image so Vercel
   auto-deploys the updated site.

The public `/blog` page and the admin Blog editor use `src/data/blogs.json` as the
baseline. The two old cards (Burger Rush and Fly High Consultancy) were moved there
from `src/data/content.js`. If Supabase is configured, admin-saved posts are merged
on top (same slug = admin edit wins), so both flows keep working.

### APIs you need

| Variable | Where to get it | Notes |
| -------- | --------------- | ----- |
| `GROQ_API_KEY` | https://console.groq.com/keys | Starts with `gsk_`. Used for English blog generation. |
| `GOOGLE_API_KEY` | Google Cloud Console → **APIs & Services → Library** → enable **Custom Search API** → **Credentials → Create credentials → API key** | Key for Programmable Search. |
| `GOOGLE_CX` | https://programmablesearchengine.google.com/ → **Add new search engine** → choose **Search the entire web** → copy **Search engine ID** | Also called `cx`. If the UI asks for sites, add any site and enable "Search the entire web" in the engine settings. Free quota: 100 queries/day; agent uses about 1 per run. |
| `PIXABAY_API_KEY` | https://pixabay.com/api/docs/ (log in / sign up → API key) | Used to search and download the cover image. |

Optional: `GROQ_MODEL` (default `openai/gpt-oss-120b`). If `GROQ_API_KEY` is
missing, the local script can fall back to an existing `LLM_API_KEY`.

> Never prefix any of these keys with `VITE_`. `.env`, `.env.*`, and `*.local` are
> in `.gitignore`; only `.env.example` is committed.

### Local setup and run

1. Copy the env template and fill the keys (if `.env` already exists, just add
   the missing lines instead of overwriting it):

   ```bash
   cp .env.example .env
   ```

   ```env
   GROQ_API_KEY=gsk_...
   PIXABAY_API_KEY=...
   GOOGLE_API_KEY=...
   GOOGLE_CX=...
   # GOOGLE_CX looks like: a1b2c3d4e5f6g7h8i
   # Optional: GROQ_MODEL=openai/gpt-oss-120b
   ```

2. Test the full pipeline without touching `blogs.json`:

   ```bash
   npm run blog:auto:dry
   ```

3. Generate and save only (review the post, then commit/push yourself):

   ```bash
   npm run blog:auto
   git add src/data/blogs.json public/img/blogs && git commit -m "chore(blog): add auto blog" && git push
   ```

4. Or let the script do git add / commit / push in one command:

   ```bash
   npm run blog:auto:push
   ```

The script skips generation if a post with today's date already exists. Use
`node scripts/auto-blog.mjs --force` (or `--force` with any command) to add another
post the same day. `--help` shows all options.

### GitHub Actions setup (automatic run, 3 days a week)

The workflow is committed at `.github/workflows/auto-blog.yml`.

1. Push this repository to GitHub (branch `main`).
2. Open GitHub repo → **Settings → Secrets and variables → Actions → New repository
   secret** and add all four:
   - `GROQ_API_KEY`
   - `PIXABAY_API_KEY`
   - `GOOGLE_API_KEY`
   - `GOOGLE_CX`
3. Open **Settings → Actions → General → Workflow permissions** and select
   **Read and write permissions** (the workflow also requests `contents: write`).
   If branch protection exists on `main`, allow the GitHub Actions bot to push.
4. The workflow runs **Monday, Wednesday and Friday at 08:00 IST** (`02:30 UTC`).
   Because GitHub's scheduler can delay/drop a cron trigger, additional backup
   crons run at 08:15, 08:30, 08:45, 09:00, 09:30, 10:00, 11:00, 12:00, 13:00,
   15:00, 17:00, 19:00 and 21:00 IST on those days, plus daily catch-up runs at
   08:00 and 20:00 IST. If a scheduled day was missed completely, the next day's
   catch-up run publishes that missed post (with the scheduled date). The first
   successful run publishes and later runs skip because that date's post already
   exists. It commits `src/data/blogs.json` + `public/img/blogs/` as
   `github-actions[bot]`, and pushes to `main`.
5. To run it manually: **Actions → Auto Blog Agent → Run workflow**. Tick `dry_run`
   to test without saving/pushing.
6. The Vercel project (`urvashi11/portfolio`, live at
   https://portfolio-urvashi11.vercel.app) is connected to this GitHub repo with
   production branch `main`; the bot's push auto-deploys the site.

If Groq or Pixabay is invalid/unavailable, the job fails and `blogs.json` stays
unchanged. Auto-agent cover images are stored locally under `public/img/blogs/`;
if an image is ever missing, the blog UI uses the neutral
`/img/blog-placeholder.svg` fallback (not the author portrait). Google Custom Search failures fall back to a model-chosen topic (see
below) so publishing continues. If no new post is generated (for example, today's
post already exists), no empty commit is created.

**Troubleshooting `Google Custom Search API 403 (Permission denied)`:**

1. Open Google Cloud Console → select the **same project** that owns
   `GOOGLE_API_KEY` → **APIs & Services → Enabled APIs & services** and confirm
   **Custom Search API** is enabled. If not, enable it from **Library** and wait
   1–2 minutes.
2. Open **APIs & Services → Credentials → your API key**:
   - **API restrictions:** choose **Don't restrict key** or explicitly select
     **Custom Search API**.
   - **Application restrictions:** choose **None** (server/CI requests don't send
     browser referrers).
3. Save, wait a minute, and run `npm run blog:auto:dry` again. If it still fails,
   create a fresh API key in that project and replace `GOOGLE_API_KEY`.

If Google Custom Search still fails during a scheduled run, the script logs a
warning and falls back to a fresh model-chosen topic for that day's niche, so the
blog can still publish. Fixing the key restores fresh Google-based topic search.

### `src/data/blogs.json` format

```json
[
  {
    "title": "Blog title in English",
    "tag": "AI Tools",
    "description": "Two-line summary in English.",
    "image": "/img/blogs/short-unique-slug-1234567.jpg",
    "date": "18 Dec 2026",
    "slug": "short-unique-slug",
    "content": "## Heading\n\nBlog content in Markdown..."
  }
]
```

`tag` is one of `AI Tools`, `Tech`, `Career`, `Programming`, `Web Development`.
The legacy fields on the two old posts (`goal`, `instructions`, `difficulties`,
`learnings`, `builtWith`, `links`) are kept for the `/burger-rush` page and
backwards compatibility.

## Blog (admin panel / Supabase)

- Public: `/blog` + `/blog/:slug`. Posts come from `src/data/blogs.json`, merged
  with Supabase `site_content` (id `main`, key `BLOG_POSTS`) when configured.
  Drafts are hidden; Scheduled posts appear when their time passes. Per-page SEO
  (meta title/description, canonical, OG, noindex, JSON-LD) is applied automatically.
- Admin: `/admin` → **Blog** (`/admin/blog`). Simple editor for adding a new blog:
  title, URL slug, category, author name, tags, featured image, content, font size,
  meta title, meta description and FAQs. **Upload an image** (JPG/PNG/WEBP,
  auto-shrunk <300 KB → Supabase Storage `blog-images`) **or paste a `https://`
  image link**; only the URL is stored, never the image. Publish, Save Draft, Edit
  and Delete are available from the list.
- Field limits live in `src/data/blog.js` (`BLOG_LIMITS`) and are shown as live
  counters in the editor. Blog text font size options: 16px / 18px / 20px / 22px.
- **AI (Groq)**: “Generate full blog with AI”, plus per-field AI buttons for title,
  slug, meta title, meta description, tags, content and FAQs. The writer reviews
  everything and clicks Publish manually; AI output is never auto-published.
- AI backend: `POST /api/blog-agent` (Vercel `api/blog-agent.js`, Node
  `/api/blog-agent`, Vite dev middleware). Groq is OpenAI-compatible.
  Server-side env (never `VITE_`): `LLM_API_KEY` (or `BLOG_AGENT_API_KEY` /
  `OPENAI_API_KEY`), `LLM_BASE_URL`, `LLM_MODEL`. Without a key, every field can
  still be edited manually.
- Database/storage setup: `supabase/migrations/20261204_blog_agent.sql`.
- Optional: `VITE_SITE_URL` (canonical base), `VITE_SUPABASE_STORAGE_BUCKET`.
