# Tetiana Molchanova — UI/UX Portfolio

<p>
  <img alt="React 19" src="https://img.shields.io/badge/React-19-1e2f29?style=flat-square" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-6-1e2f29?style=flat-square" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-1e2f29?style=flat-square" />
  <img alt="GSAP" src="https://img.shields.io/badge/GSAP-SplitText%20%2B%20ScrollTrigger-6d3238?style=flat-square" />
  <img alt="Locales" src="https://img.shields.io/badge/i18n-UA%20%2F%20EN-6d3238?style=flat-square" />
  <img alt="Prerendered" src="https://img.shields.io/badge/SEO-static%20prerender-20372f?style=flat-square" />
</p>

Editorial portfolio for **Tetiana Molchanova** (Тетяна Молчанова), a Ukrainian UI/UX designer. The site presents selected case studies, services, process, and a contact brief in a paper-textured layout with GSAP motion.

**Live demo**

- Ukrainian: [https://molchanova.burcob.online/](https://molchanova.burcob.online/)
- English: [https://molchanova.burcob.online/en](https://molchanova.burcob.online/en)

Designed and built as a BurCob studio portfolio.

## Preview

Desktop hero, Ukrainian (`/`):

![Desktop hero in Ukrainian](docs/images/hero-desktop-ua.webp)

Desktop hero, English (`/en`):

![Desktop hero in English](docs/images/hero-desktop-en.webp)

Selected projects:

![Desktop selected projects](docs/images/projects-desktop.webp)

Services:

![Desktop services](docs/images/services-desktop.webp)

Contact form and footer:

![Desktop contact form](docs/images/contact-desktop.webp)

![Desktop footer](docs/images/footer-desktop.webp)

Mobile hero (`390×844`):

![Mobile hero in Ukrainian](docs/images/hero-mobile-ua.webp)

## Features

- Single-page editorial layout: Hero, Projects, Services, Process, About, Contact, Footer
- Ukrainian default locale at `/` and English locale at `/en`
- Client-side `UA ↔ EN` switching that preserves scroll position and hash anchors
- Sticky header with compact state, mobile menu, and in-page navigation
- Responsive project collage, service list, process phases, and enquiry form
- Shared section rhythm via `--section-spacing-extra` (`+20px` between major sections)
- Static prerender of both locales, plus sitemap, robots, Open Graph image, and JSON-LD

## Animation architecture

Motion is built with **GSAP**, **SplitText**, and **ScrollTrigger**.

1. **Hero print reveal.** On first visit, the portrait is drawn onto a canvas with a print-grain sequence. The `MOLCHANOVA` wordmark splits into characters on tablet/desktop and slides in on mobile. On tablet and desktop the headline and description reveal by line as the print clears, then the two hero actions appear. On mobile the entrance follows the stacked layout: wordmark, then headline and description, then the portrait, then the actions.
2. **Section presets.** `useSectionTextReveal` runs one editorial preset per section:
   - `editorial-words` — projects
   - `editorial-sweep` — services
   - `editorial-steps` — process
   - `editorial-ink` — about
   - `editorial-display` — contact
3. **ScrollTrigger.** Reveals start once, when a section enters the viewport. Split boxes are locked during animation so layout does not jump, then reverted after the tween settles.
4. **Locale changes.** Switching language reverts active splits, updates document SEO, and restores the current section.
5. **Reduced motion.** If `prefers-reduced-motion: reduce` is set, the static portrait and copy stay visible and section text is shown immediately.

The prerendered HTML remains readable without JavaScript. A small head script enables the print sequence only when motion is allowed.

## Internationalization and prerendering

- Copy lives in `src/i18n/uk.ts` and `src/i18n/en.ts`.
- `/` is Ukrainian (`lang="uk"`). `/en` and `/en/` are English (`lang="en"`).
- `npm run build` typechecks, builds the client bundle, SSR-renders both locales, and writes:
  - `dist/index.html`
  - `dist/en/index.html`
  - `dist/sitemap.xml`
  - `dist/robots.txt`
  - `dist/manifest.webmanifest`
- Vercel rewrites `/en` and `/en/` to the English prerender.

## SEO and accessibility

- Unique localized titles and descriptions
- Canonical URLs and bidirectional `hreflang` (`uk`, `en`, `x-default`)
- Open Graph and Twitter Card tags, with a `1200×630` `og.png`
- JSON-LD graph: `Person`, `WebSite`, and `ProfilePage`, localized per route
- Sitemap entries for both locales, including `xhtml:link` alternates
- `robots.txt` allows indexing and points to the sitemap
- Google Search Console verification tag on both pages
- One `<h1>` per page, then sequential `<h2>` / `<h3>` / `<h4>` headings
- Descriptive `alt` text on content images; decorative clips and the wordmark image are hidden from assistive tech
- External links use `rel="noopener noreferrer"`
- Visible focus rings, 44px minimum controls, and skip-friendly in-page anchors offset for the sticky header

## Project structure

```text
.
├── api/contact.js            # Serverless contact → CRM webhook
├── docs/images/              # README screenshots
├── public/                   # og.png, favicon, icons
├── scripts/
│   ├── build.mjs             # Client build, SSR prerender, SEO assertions
│   └── generate-seo-assets.mjs
├── seo/site.ts               # Canonical origin, meta copy, sitemap, JSON-LD
├── src/
│   ├── components/           # Header, Hero, Projects, Services, Process, About, Contact, Footer
│   ├── i18n/                 # Locale context, messages, client SEO updates
│   ├── lib/                  # GSAP SplitText / ScrollTrigger helpers
│   ├── styles/               # Tokens, reset, global layout
│   ├── App.tsx
│   ├── entry-server.tsx
│   └── main.tsx
├── index.html
├── vercel.json
└── vite.config.ts
```

## Tech stack

| Layer | Tools |
| --- | --- |
| UI | React 19, TypeScript |
| Bundler | Vite 8 |
| Motion | GSAP, SplitText, ScrollTrigger, `@gsap/react` |
| Fonts | Manrope, Inter, Playfair Display, Fraunces (variable) |
| Hosting | Vercel static output + `/api/contact` serverless function |
| Quality | ESLint, `tsc -b` |

## Local development

```bash
npm install
npm run dev
```

The dev server serves the Ukrainian app at `/`. Open `/en` for the English locale.

```bash
npm run lint
npm run build
npm run preview
```

`npm run build` writes the production site to `dist/`. `npm run preview` serves that build, including `/en`.

Optional: regenerate the social image and icons with `npm run generate:seo-assets` (requires Chrome and ffmpeg). Production builds use the committed files in `public/`.

Set `SITE_URL` at build time only if the canonical origin needs to differ from `https://molchanova.burcob.online`.

## Contact form and CRM

The enquiry form posts JSON to the Vercel serverless function at `/api/contact`. That function validates the submission and forwards it server-to-server to the BurCob Workspace CRM inbound webhook.

Set these environment variables in Vercel (and in a local `.env` file if you run the function yourself). They must stay server-side: do not prefix them with `VITE_`, and do not commit real values.

| Variable | Purpose |
| --- | --- |
| `CRM_WEBHOOK_URL` | CRM inbound URL, for example `https://kanban.burcob.online/api/crm/inbound/{sourceId}` |
| `CRM_WEBHOOK_TOKEN` | Bearer token sent as `Authorization: Bearer …` |
| `CONTACT_ALLOWED_ORIGINS` | Optional comma-separated extra origins allowed to submit the form |

`/api/*` is served by Vercel Functions and is not rewritten to `index.html`. Production submissions are accepted from `https://molchanova.burcob.online` and `https://molchanova-portfolio*.vercel.app`.

```bash
npm run verify:contact-api
```

This starts a mock CRM server and checks mapping, origin checks, honeypot handling, and secret redaction.

## Credits

Portfolio for Tetiana Molchanova.  
Studio: **BurCob**.  
Live site: [molchanova.burcob.online](https://molchanova.burcob.online/).
