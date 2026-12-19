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

try {
  const serverEntry = path.join(serverOut, "entry-server.js");
  const { render } = await import(pathToFileURL(serverEntry).href);
  const rendered = render();
  const preamblePattern =
    /^(?:<(?:link|style|script)\b[^>]*\/>|<(?:style|script)\b[^>]*>[\s\S]*?<\/(?:style|script)>)+/;
  const preamble = rendered.match(preamblePattern)?.[0] ?? "";
  const appHtml = preamble ? rendered.slice(preamble.length) : rendered;
  const templatePath = path.join(dist, "index.html");
  const template = fs.readFileSync(templatePath, "utf8");
  let html = template.replace(
    /<div id="root">\s*<\/div>/,
    `<div id="root">${appHtml}</div>`,
  );
  if (preamble) {
    html = html.replace("</head>", `    ${preamble}\n  </head>`);
  }

  if (html === template) {
    throw new Error("dist/index.html has no empty #root to prerender into");
  }

  if (!appHtml.startsWith("<header")) {
    throw new Error(
      `Prerendered #root should start with the header, got: ${appHtml.slice(0, 120)}`,
    );
  }

  const required = [
    "Тетяна Молчанова — UI/UX-дизайнерка",
    'rel="canonical"',
    'property="og:image"',
    'name="twitter:card"',
    "application/ld+json",
    '<meta name="google-site-verification" content="xrk5eah1n8Mmz3a02yeIOys6JwjZaX54EqKz7UN-G9g" />',
    "Тетяна Молчанова",
    "Обрані проєкти",
    "Чим я можу",
    "Як я працюю",
    "Про мене",
  ];

  for (const snippet of required) {
    if (!html.includes(snippet)) {
      throw new Error(`Prerendered HTML is missing ${snippet}`);
    }
  }

  const origin = "https://molchanova.burcob.online";
  const robots = fs.readFileSync(path.join(dist, "robots.txt"), "utf8");
  const sitemap = fs.readFileSync(path.join(dist, "sitemap.xml"), "utf8");
  const absoluteUrls = [
    `rel="canonical" href="${origin}/"`,
    `property="og:url" content="${origin}/"`,
    `property="og:image" content="${origin}/og.png"`,
    `name="twitter:image" content="${origin}/og.png"`,
    `"url":"${origin}/"`,
    `"image":"${origin}/og.png"`,
  ];

  for (const snippet of absoluteUrls) {
    if (!html.includes(snippet)) {
      throw new Error(`Prerendered HTML is missing ${snippet}`);
    }
  }

  if (
    !robots.includes(`Host: ${origin}\n`) ||
    !robots.includes(`Sitemap: ${origin}/sitemap.xml\n`)
  ) {
    throw new Error(`robots.txt does not advertise ${origin}`);
  }

  if (!sitemap.includes(`<loc>${origin}/</loc>`)) {
    throw new Error(`sitemap.xml does not list ${origin}/`);
  }

  for (const [name, source] of [
    ["index.html", html],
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

  fs.writeFileSync(templatePath, html);
} finally {
  fs.rmSync(serverOut, { recursive: true, force: true });
}
