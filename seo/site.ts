import type { Locale } from "../src/i18n/types.ts";

// Canonical origin. Override with SITE_URL at build time.
const DEFAULT_ORIGIN = "https://molchanova.burcob.online";

export const locales = ["uk", "en"] as const;

export const seoByLocale = {
  uk: {
    title: "Тетяна Молчанова — UI/UX-дизайнерка",
    description:
      "Тетяна Молчанова, UI/UX-дизайнерка. Створюю сайти, лендинги та інтерфейси застосунків, поєднуючи виразну естетику, продуману логіку та зручність.",
    ogAlt: "Тетяна Молчанова, UI/UX-дизайнерка",
    locale: "uk_UA",
    lang: "uk",
    jobTitle: "UI/UX-дизайнерка",
  },
  en: {
    title: "Tetiana Molchanova — UI/UX Designer",
    description:
      "Tetiana Molchanova, UI/UX designer. I design websites, landing pages, and app interfaces with a distinctive aesthetic, thoughtful logic, and ease of use.",
    ogAlt: "Tetiana Molchanova, UI/UX designer",
    locale: "en_US",
    lang: "en",
    jobTitle: "UI/UX designer",
  },
} as const;

export const seo = {
  ...seoByLocale.uk,
  backgroundColor: "#f7f4ee",
  themeColor: "#f7f4ee",
  lastModified: "2026-12-20",
} as const;

export const person = {
  name: "Tetiana Molchanova",
  alternateName: "Тетяна Молчанова",
  jobTitle: "UI/UX-дизайнерка",
  email: "teemolchasha@gmail.com",
  sameAs: [
    "https://www.linkedin.com/in/tetiana-m/",
    "https://www.behance.net/tetiana-m",
    "https://t.me/mo1chashaaaa",
  ],
} as const;

export function siteOrigin() {
  return (process.env.SITE_URL || DEFAULT_ORIGIN).replace(/\/$/, "");
}

export function localePath(locale: Locale) {
  return locale === "en" ? "/en" : "/";
}

export function localeUrl(locale: Locale) {
  return locale === "en" ? `${siteOrigin()}/en` : `${siteOrigin()}/`;
}

export function siteUrl() {
  return localeUrl("uk");
}

export function jsonLd(locale: Locale = "uk") {
  const copy = seoByLocale[locale];
  const origin = siteOrigin();
  const url = localeUrl(locale);
  const personId = `${origin}/#person`;
  const websiteId = `${origin}/#website`;
  const image = `${origin}/og.png`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": personId,
        name: person.name,
        alternateName: person.alternateName,
        jobTitle: copy.jobTitle,
        description: copy.description,
        url: `${origin}/`,
        image,
        email: person.email,
        sameAs: [...person.sameAs],
        knowsLanguage: ["uk", "en"],
      },
      {
        "@type": "WebSite",
        "@id": websiteId,
        url: `${origin}/`,
        name: person.name,
        alternateName: person.alternateName,
        description: copy.description,
        inLanguage: ["uk", "en"],
        publisher: { "@id": personId },
      },
      {
        "@type": "ProfilePage",
        "@id": `${url}#profile`,
        url,
        name: copy.title,
        description: copy.description,
        inLanguage: locale,
        isPartOf: { "@id": websiteId },
        about: { "@id": personId },
        mainEntity: { "@id": personId },
        primaryImageOfPage: image,
      },
    ],
  };
}

export function robotsTxt() {
  return `User-agent: *\nAllow: /\n\nHost: ${siteOrigin()}\nSitemap: ${siteOrigin()}/sitemap.xml\n`;
}

function sitemapAlternateLinks() {
  const uk = localeUrl("uk");
  const en = localeUrl("en");
  return `    <xhtml:link rel="alternate" hreflang="uk" href="${uk}" />
    <xhtml:link rel="alternate" hreflang="en" href="${en}" />
    <xhtml:link rel="alternate" hreflang="x-default" href="${uk}" />`;
}

export function sitemapXml() {
  const uk = localeUrl("uk");
  const en = localeUrl("en");
  const alternates = sitemapAlternateLinks();
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>${uk}</loc>
    <lastmod>${seo.lastModified}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>1.0</priority>
${alternates}
  </url>
  <url>
    <loc>${en}</loc>
    <lastmod>${seo.lastModified}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.9</priority>
${alternates}
  </url>
</urlset>
`;
}

export function webManifest() {
  return {
    name: seo.title,
    short_name: "Молчанова",
    description: seo.description,
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: seo.backgroundColor,
    theme_color: seo.themeColor,
    lang: seo.lang,
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function replaceAttr(
  html: string,
  pattern: RegExp,
  replacement: string,
  label: string,
) {
  if (!pattern.test(html)) {
    throw new Error(`HTML is missing ${label}`);
  }
  return html.replace(pattern, replacement);
}

export function applyLocaleSeo(html: string, locale: Locale) {
  const copy = seoByLocale[locale];
  const url = localeUrl(locale);
  const origin = siteOrigin();
  const alternate = locale === "uk" ? "en_US" : "uk_UA";
  let next = html.replace(/<html lang="[^"]*"/, `<html lang="${copy.lang}"`);

  next = replaceAttr(
    next,
    /<title>[^<]*<\/title>/,
    `<title>${escapeHtml(copy.title)}</title>`,
    "title",
  );
  next = replaceAttr(
    next,
    /<meta name="description" content="[^"]*"\s*\/?>/,
    `<meta name="description" content="${escapeHtml(copy.description)}" />`,
    "description",
  );
  next = replaceAttr(
    next,
    /<link rel="canonical" href="[^"]*"\s*\/?>/,
    `<link rel="canonical" href="${url}" />`,
    "canonical",
  );
  next = replaceAttr(
    next,
    /<meta property="og:url" content="[^"]*"\s*\/?>/,
    `<meta property="og:url" content="${url}" />`,
    "og:url",
  );
  next = replaceAttr(
    next,
    /<meta property="og:title" content="[^"]*"\s*\/?>/,
    `<meta property="og:title" content="${escapeHtml(copy.title)}" />`,
    "og:title",
  );
  next = replaceAttr(
    next,
    /<meta property="og:description" content="[^"]*"\s*\/?>/,
    `<meta property="og:description" content="${escapeHtml(copy.description)}" />`,
    "og:description",
  );
  next = replaceAttr(
    next,
    /<meta property="og:locale" content="[^"]*"\s*\/?>/,
    `<meta property="og:locale" content="${copy.locale}" />`,
    "og:locale",
  );
  next = replaceAttr(
    next,
    /<meta property="og:locale:alternate" content="[^"]*"\s*\/?>/,
    `<meta property="og:locale:alternate" content="${alternate}" />`,
    "og:locale:alternate",
  );
  next = replaceAttr(
    next,
    /<meta property="og:image:alt" content="[^"]*"\s*\/?>/,
    `<meta property="og:image:alt" content="${escapeHtml(copy.ogAlt)}" />`,
    "og:image:alt",
  );
  next = replaceAttr(
    next,
    /<meta name="twitter:title" content="[^"]*"\s*\/?>/,
    `<meta name="twitter:title" content="${escapeHtml(copy.title)}" />`,
    "twitter:title",
  );
  next = replaceAttr(
    next,
    /<meta name="twitter:description" content="[^"]*"\s*\/?>/,
    `<meta name="twitter:description" content="${escapeHtml(copy.description)}" />`,
    "twitter:description",
  );
  next = replaceAttr(
    next,
    /<meta name="twitter:image:alt" content="[^"]*"\s*\/?>/,
    `<meta name="twitter:image:alt" content="${escapeHtml(copy.ogAlt)}" />`,
    "twitter:image:alt",
  );
  next = replaceAttr(
    next,
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${JSON.stringify(jsonLd(locale)).replaceAll("<", "\\u003c")}</script>`,
    "json-ld",
  );

  const hreflang = [
    `hreflang="uk" href="${origin}/"`,
    `hreflang="en" href="${origin}/en"`,
    `hreflang="x-default" href="${origin}/"`,
  ];
  for (const tag of hreflang) {
    if (!next.includes(tag)) {
      throw new Error(`HTML is missing ${tag}`);
    }
  }

  return next;
}
