# 859cyber.com

The 859Cyber website: one static homepage, a privacy page and a 404, built with [Astro](https://astro.build) and hosted on Cloudflare Workers (static assets). No server, no database, no forms, no tracking.

## Run it locally

Needs Node 22 or newer.

```bash
npm install
npm run dev       # http://localhost:4321, reloads as you edit
npm run build     # writes the finished site to dist/
npm run preview   # serves dist/ the way Cloudflare will
```

## Where things are

| To change | Edit |
|---|---|
| Announcement bar, social links, contact email | `src/data/site.js` |
| Topic tags, "What we do" cards, values | `src/data/site.js` |
| Homepage wording and layout | `src/pages/index.astro` |
| Colors, fonts, spacing | `src/styles/global.css` |
| Header, footer, page titles, link previews | `src/layouts/Base.astro` |
| The globe | `src/scripts/globe.js` (land map in `land.js`) |
| Privacy page | `src/pages/privacy.astro` |
| Security headers | `public/_headers` |
| Cloudflare deploy settings | `wrangler.jsonc` |
| Security contact | `public/.well-known/security.txt` (renew `Expires` every year) |
| Logos and icons | `public/brand/`, `public/favicon.*`, `public/og-image.png` |

## Deploy (Cloudflare Workers)

Already connected: every push to `main` builds and deploys; every other branch gets its own preview link.

- Project: `859cyber-site` in the Cloudflare account that holds 859cyber.com.
- Build command `npm run build`, deploy command `npx wrangler deploy`, build variable `NODE_VERSION` = `22`.
- `wrangler.jsonc` tells Workers to serve `dist/` and to use `404.html` for missing pages.
- Preview address: https://859cyber-site.lane-aylor.workers.dev/
- Custom domain (launch day only): project → Settings → Domains & Routes → add `859cyber.com` and `www.859cyber.com`. Cloudflare adds the DNS records itself. Don't touch MX, SPF, DKIM or DMARC.
- Roll back a bad deploy: project → Deployments → pick the last good version → Rollback.

## Security notes

- The Content Security Policy in `public/_headers` allows only this site's own scripts, styles, fonts and images. If you add an embed or an outside script, the page will break until you allow that source on purpose.
- Astro is set to keep stylesheets as files (`inlineStylesheets: 'never'`) so the policy can stay strict. Avoid `style="..."` attributes in markup for the same reason.
- No secrets belong in this repo. It's public.

## Still open before launch

- `site.js` → `announcement`: add the episode title and link, or leave `null` to hide the bar.
- Why section: the founder's own line (marked TODO in `index.astro`).
- Who we are: the shield logo stands in until there's a founders' photo (marked TODO).
- Create `info@` and `security@` aliases in Proton; the privacy page and `security.txt` point to them.

## Field Guides page (`/field-guides/`)

Everything on the page comes from `src/data/guides.js`: titles, blurbs, prices and store links.

- **Hidden until launch.** With `live: false` the page builds and works, but it has no nav link, isn't in the sitemap, and tells search engines not to index it.
- **Store links.** Put each guide's store URL in its `buyUrl`. Until one is set, its "Get the guide" button shows but does nothing.
- **Going live.** Set `live: true`. The build fails and names the guides that still have no `buyUrl`, so a dead button can't ship.
- The topographic background is `public/brand/topo.svg`, made by `tools/make_topo.py`.
- **3D books.** Each card shows the real book in 3D (three.js): drag to turn, tap or Enter to flip, arrow keys to rotate. The hero book turns on its own and pauses off screen; nothing moves on its own with reduced motion on. Without WebGL, the books fall back to a CSS version.
- **Updating book art.** Put new cover/spine/back PNGs and `books.json` in a folder, then run `python tools/make_book_textures.py "path/to/folder"`. It writes the web images to `public/books/` and regenerates `src/styles/books.css` and `src/data/books.json`.
