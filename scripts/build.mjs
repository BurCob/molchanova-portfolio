import { build } from "vite";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist");
const serverOut = path.join(dist, "server");

await build({
  configFile: path.join(root, "vite.config.ts"),
});

await build({
  configFile: path.join(root, "vite.config.ts"),
  build: {
    ssr: path.join(root, "src/entry-server.tsx"),
    outDir: serverOut,
    emptyOutDir: true,
    copyPublicDir: false,
  },
});

function splitRendered(rendered) {
  const preamblePattern =
    /^(?:<(?:link|style|script)\b[^>]*\/>|<(?:style|script)\b[^>]*>[\s\S]*?<\/(?:style|script)>)+/;
  const preamble = rendered.match(preamblePattern)?.[0] ?? "";
  const appHtml = preamble ? rendered.slice(preamble.length) : rendered;
  return { preamble, appHtml };
}

function injectApp(template, rendered) {
  const { preamble, appHtml } = splitRendered(rendered);
  let html = template.replace(
    /<div id="root">\s*<\/div>/,
    `<div id="root">${appHtml}</div>`,
  );
  if (preamble) {
    html = html.replace("</head>", `    ${preamble}\n  </head>`);
  }

  if (html === template) {
    throw new Error("HTML template has no empty #root to prerender into");
  }

  if (!appHtml.startsWith('<div id="top"></div><header') && !appHtml.startsWith("<header")) {
    throw new Error(
      `Prerendered #root should start with the top anchor and header, got: ${appHtml.slice(0, 120)}`,
    );
  }

  return { html, preamble, appHtml };
}

function assertIncludes(html, snippets, label) {
  for (const snippet of snippets) {
    if (!html.includes(snippet)) {
      throw new Error(`${label} is missing ${snippet}`);
    }
  }
}

function assertCssClasses(appHtml, css) {
  const classes = [
    ...appHtml.matchAll(/class="([^"]+)"/g),
  ].flatMap((match) => match[1].split(/\s+/).filter(Boolean));
  const missingClasses = [...new Set(classes)].filter(
    (className) => !css.includes(`.${className}`),
  );

  if (missingClasses.length > 0) {
    throw new Error(
      `Prerendered class names are missing from the client CSS: ${missingClasses.slice(0, 8).join(", ")}`,
    );
  }
}

function assertAssets(preamble, appHtml) {
  const urls = [
    ...`${preamble}${appHtml}`.matchAll(/\b(?:src|href|srcset)="([^"]+)"/g),
  ].flatMap((match) =>
    match[1].split(",").map((part) => part.trim().split(/\s+/)[0] ?? ""),
  );

  for (const url of urls) {
    const pathname = url.split("#")[0]?.split("?")[0] ?? "";
    if (!pathname.startsWith("/assets/")) continue;
    const file = path.join(dist, pathname);
    if (!fs.existsSync(file)) {
      throw new Error(`Prerendered HTML references a missing asset: ${url}`);
    }
  }
}

try {
  const serverEntry = path.join(serverOut, "entry-server.js");
  const { render } = await import(pathToFileURL(serverEntry).href);
  const { createServer } = await import("vite");
  const vite = await createServer({
    configFile: path.join(root, "vite.config.ts"),
    server: { middlewareMode: true },
    appType: "custom",
  });
  let applyLocaleSeo;
  try {
    ({ applyLocaleSeo } = await vite.ssrLoadModule("/seo/site.ts"));
  } finally {
    await vite.close();
  }

  const templatePath = path.join(dist, "index.html");
  const template = fs.readFileSync(templatePath, "utf8");
  const origin = "https://molchanova.burcob.online";
  const verification =
    '<meta name="google-site-verification" content="xrk5eah1n8Mmz3a02yeIOys6JwjZaX54EqKz7UN-G9g" />';
  const hreflang = [
    `hreflang="uk" href="${origin}/"`,
    `hreflang="en" href="${origin}/en"`,
    `hreflang="x-default" href="${origin}/"`,
  ];

  const ukRendered = injectApp(template, render("uk"));
  const ukHtml = applyLocaleSeo(ukRendered.html, "uk");
  const enTemplate = applyLocaleSeo(template, "en");
  const enRendered = injectApp(enTemplate, render("en"));
  const enHtml = enRendered.html;

  assertIncludes(
    ukHtml,
    [
      '<html lang="uk"',
      "Тетяна Молчанова — UI/UX-дизайнерка",
      'rel="canonical"',
      'property="og:image"',
      'property="og:locale" content="uk_UA"',
      'name="twitter:card"',
      "application/ld+json",
      verification,
      "Тетяна Молчанова",
      "Обрані проєкти",
      "Чим я можу",
      "Як я працюю",
      "Про мене",
      'aria-label="Мова"',
      ">UA<",
      ">EN<",
      ...hreflang,
      `rel="canonical" href="${origin}/"`,
      `property="og:url" content="${origin}/"`,
      `property="og:image" content="${origin}/og.png"`,
      `name="twitter:image" content="${origin}/og.png"`,
      `"@type":"Person"`,
      `"@type":"WebSite"`,
      `"@type":"ProfilePage"`,
      `"url":"${origin}/"`,
      `"image":"${origin}/og.png"`,
    ],
    "Ukrainian prerender",
  );

  assertIncludes(
    enHtml,
    [
      '<html lang="en"',
      "Tetiana Molchanova — UI/UX Designer",
      'rel="canonical"',
      'property="og:image"',
      'property="og:locale" content="en_US"',
      'name="twitter:card"',
      "application/ld+json",
      verification,
      "Selected projects",
      "How I can",
      "How I work",
      "About me",
      'aria-label="Language"',
      ">UA<",
      ">EN<",
      ...hreflang,
      `rel="canonical" href="${origin}/en"`,
      `property="og:url" content="${origin}/en"`,
      `property="og:image" content="${origin}/og.png"`,
      `name="twitter:image" content="${origin}/og.png"`,
      `"@type":"Person"`,
      `"@type":"WebSite"`,
      `"@type":"ProfilePage"`,
      `"url":"${origin}/en"`,
      `"image":"${origin}/og.png"`,
    ],
    "English prerender",
  );

  const robots = fs.readFileSync(path.join(dist, "robots.txt"), "utf8");
  const sitemap = fs.readFileSync(path.join(dist, "sitemap.xml"), "utf8");

  if (
    !robots.includes(`Host: ${origin}\n`) ||
    !robots.includes(`Sitemap: ${origin}/sitemap.xml\n`)
  ) {
    throw new Error(`robots.txt does not advertise ${origin}`);
  }

  if (
    !sitemap.includes(`<loc>${origin}/</loc>`) ||
    !sitemap.includes(`<loc>${origin}/en</loc>`)
  ) {
    throw new Error(`sitemap.xml does not list both locale URLs for ${origin}`);
  }

  for (const [name, source] of [
    ["index.html", ukHtml],
    ["en/index.html", enHtml],
    ["robots.txt", robots],
    ["sitemap.xml", sitemap],
  ]) {
    if (source.includes("molchanova-portfolio.vercel.app")) {
      throw new Error(`${name} still references molchanova-portfolio.vercel.app`);
    }
  }

  const css = fs
    .readdirSync(path.join(dist, "assets"))
    .filter((file) => file.endsWith(".css"))
    .map((file) => fs.readFileSync(path.join(dist, "assets", file), "utf8"))
    .join("\n");

  assertCssClasses(ukRendered.appHtml, css);
  assertCssClasses(enRendered.appHtml, css);
  assertAssets(ukRendered.preamble, ukRendered.appHtml);
  assertAssets(enRendered.preamble, enRendered.appHtml);

  fs.writeFileSync(templatePath, ukHtml);
  fs.mkdirSync(path.join(dist, "en"), { recursive: true });
  fs.writeFileSync(path.join(dist, "en", "index.html"), enHtml);
} finally {
  fs.rmSync(serverOut, { recursive: true, force: true });
}
