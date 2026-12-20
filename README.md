# 859cyber.com

The 859Cyber website: one static homepage, a privacy page and a 404, built with [Astro](https://astro.build) and hosted on Cloudflare Pages. No server, no database, no forms, no tracking.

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
| Security contact | `public/.well-known/security.txt` (renew `Expires` every year) |
| Logos and icons | `public/brand/`, `public/favicon.*`, `public/og-image.png` |

## Deploy on Cloudflare Pages

1. Push this folder to the GitHub repo.
2. Cloudflare dashboard → Workers & Pages → Create → Pages → Connect to Git → pick the repo.
3. Framework preset **Astro**, build command `npm run build`, output directory `dist`.
4. Every push to `main` deploys; every pull request gets its own preview link.
5. Custom domain (launch day only): add `859cyber.com` and `www.859cyber.com` in the project's Custom domains tab. Add only the records Pages asks for. Don't touch MX, SPF, DKIM or DMARC.

## Security notes

- The Content Security Policy in `public/_headers` allows only this site's own scripts, styles, fonts and images. If you add an embed or an outside script, the page will break until you allow that source on purpose.
- Astro is set to keep stylesheets as files (`inlineStylesheets: 'never'`) so the policy can stay strict. Avoid `style="..."` attributes in markup for the same reason.
- No secrets belong in this repo. It's public.

## Still open before launch

- `site.js` → `announcement`: add the episode title and link, or leave `null` to hide the bar.
- Why section: the founder's own line (marked TODO in `index.astro`).
- Who we are: the shield logo stands in until there's a founders' photo (marked TODO).
- Create `info@` and `security@` aliases in Proton; the privacy page and `security.txt` point to them.
