import type { Locale } from "./types";

const DEFAULT_ORIGIN = "https://molchanova.burcob.online";

const seoByLocale = {
  uk: {
    title: "Тетяна Молчанова — UI/UX-дизайнерка",
    description:
      "Тетяна Молчанова, UI/UX-дизайнерка. Створюю сайти, лендинги та інтерфейси застосунків, поєднуючи виразну естетику, продуману логіку та зручність для користувачів.",
    ogAlt: "Тетяна Молчанова, UI/UX-дизайнерка",
    ogLocale: "uk_UA",
    jobTitle: "UI/UX-дизайнерка",
  },
  en: {
    title: "Tetiana Molchanova — UI/UX Designer",
    description:
      "Tetiana Molchanova, UI/UX designer. I design websites, landing pages, and app interfaces, pairing a distinctive aesthetic with thoughtful logic and ease of use.",
    ogAlt: "Tetiana Molchanova, UI/UX designer",
    ogLocale: "en_US",
    jobTitle: "UI/UX designer",
  },
} as const;

function pageUrl(origin: string, locale: Locale) {
  return locale === "en" ? `${origin}/en` : `${origin}/`;
}

function setMeta(selector: string, content: string) {
  const element = document.head.querySelector(selector);
  if (element) element.setAttribute("content", content);
}

export function applyDocumentSeo(locale: Locale) {
  const seo = seoByLocale[locale];
  const canonical = document.head.querySelector('link[rel="canonical"]');
  const origin = canonical
    ? new URL(canonical.getAttribute("href") ?? DEFAULT_ORIGIN, DEFAULT_ORIGIN)
        .origin
    : DEFAULT_ORIGIN;
  const url = pageUrl(origin, locale);

  document.documentElement.lang = locale;
  document.title = seo.title;
  setMeta('meta[name="description"]', seo.description);
  setMeta('meta[property="og:title"]', seo.title);
  setMeta('meta[property="og:description"]', seo.description);
  setMeta('meta[property="og:locale"]', seo.ogLocale);
  setMeta(
    'meta[property="og:locale:alternate"]',
    locale === "uk" ? "en_US" : "uk_UA",
  );
  setMeta('meta[property="og:url"]', url);
  setMeta('meta[property="og:image:alt"]', seo.ogAlt);
  setMeta('meta[name="twitter:title"]', seo.title);
  setMeta('meta[name="twitter:description"]', seo.description);
  setMeta('meta[name="twitter:image:alt"]', seo.ogAlt);

  if (canonical) canonical.setAttribute("href", url);

  const jsonLd = document.head.querySelector(
    'script[type="application/ld+json"]',
  );
  if (!jsonLd) return;

  try {
    const data = JSON.parse(jsonLd.textContent || "{}") as Record<
      string,
      unknown
    >;
    data.jobTitle = seo.jobTitle;
    data.description = seo.description;
    data.url = url;
    data.inLanguage = locale;
    data.knowsLanguage = ["uk", "en"];
    jsonLd.textContent = JSON.stringify(data).replaceAll("<", "\\u003c");
  } catch {
    /* Keep the prerendered structured data if it cannot be parsed. */
  }
}
