// No custom domain is configured. Override with SITE_URL when one is added.
const DEFAULT_ORIGIN = "https://molchanova-portfolio.vercel.app";

export const seo = {
  title: "Тетяна Молчанова — UI/UX-дизайнерка",
  description:
    "Тетяна Молчанова, UI/UX-дизайнерка. Створюю сайти, лендинги та інтерфейси застосунків, поєднуючи виразну естетику, продуману логіку та зручність для користувачів.",
  ogAlt: "Тетяна Молчанова, UI/UX-дизайнерка",
  locale: "uk_UA",
  lang: "uk",
  backgroundColor: "#f7f4ee",
  themeColor: "#f7f4ee",
  lastModified: "2026-12-16",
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

export function siteUrl() {
  return `${siteOrigin()}/`;
}

export function jsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: person.name,
    alternateName: person.alternateName,
    jobTitle: person.jobTitle,
    description: seo.description,
    url: siteUrl(),
    image: `${siteOrigin()}/og.png`,
    email: `mailto:${person.email}`,
    sameAs: [...person.sameAs],
    knowsLanguage: [seo.lang],
  };
}

export function robotsTxt() {
  return `User-agent: *\nAllow: /\n\nHost: ${siteOrigin()}\nSitemap: ${siteOrigin()}/sitemap.xml\n`;
}

export function sitemapXml() {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteUrl()}</loc>
    <lastmod>${seo.lastModified}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>1.0</priority>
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
