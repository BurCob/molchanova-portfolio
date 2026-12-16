/**
 * Regenerates the committed social image and favicon from the site's
 * portrait, paper background, and Fraunces "TM." mark.
 * Not part of `npm run build` — production only needs the files in public/.
 */
import { spawn } from "node:child_process";
import { mkdir, writeFile, rm } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "..");
const tmp = path.join("/tmp", "molchanova-seo-assets");
const fonts = path.join(root, "node_modules/@fontsource-variable");
const portrait = path.join(
  root,
  "src/assets/images/hero/portrait-desktop.webp",
);
const texture = path.join(
  root,
  "src/assets/images/textures/paper-texture.webp",
);

const fontCss = `
@font-face {
  font-family: "Manrope Variable";
  font-style: normal;
  font-weight: 200 800;
  src: url("${fileUrl(path.join(fonts, "manrope/files/manrope-latin-wght-normal.woff2"))}") format("woff2");
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
@font-face {
  font-family: "Manrope Variable";
  font-style: normal;
  font-weight: 200 800;
  src: url("${fileUrl(path.join(fonts, "manrope/files/manrope-cyrillic-wght-normal.woff2"))}") format("woff2");
  unicode-range: U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116;
}
@font-face {
  font-family: "Playfair Display Variable";
  font-style: normal;
  font-weight: 400 900;
  src: url("${fileUrl(path.join(fonts, "playfair-display/files/playfair-display-cyrillic-wght-normal.woff2"))}") format("woff2");
  unicode-range: U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116;
}
@font-face {
  font-family: "Playfair Display Variable";
  font-style: italic;
  font-weight: 400 900;
  src: url("${fileUrl(path.join(fonts, "playfair-display/files/playfair-display-cyrillic-wght-italic.woff2"))}") format("woff2");
  unicode-range: U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116;
}
@font-face {
  font-family: "Playfair Display Variable";
  font-style: normal;
  font-weight: 400 900;
  src: url("${fileUrl(path.join(fonts, "playfair-display/files/playfair-display-latin-wght-normal.woff2"))}") format("woff2");
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
@font-face {
  font-family: "Playfair Display Variable";
  font-style: italic;
  font-weight: 400 900;
  src: url("${fileUrl(path.join(fonts, "playfair-display/files/playfair-display-latin-wght-italic.woff2"))}") format("woff2");
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
@font-face {
  font-family: "Fraunces Variable";
  font-style: normal;
  font-weight: 100 900;
  src: url("${fileUrl(path.join(fonts, "fraunces/files/fraunces-latin-full-normal.woff2"))}") format("woff2");
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
`;

function fileUrl(filePath) {
  return pathToFileURL(filePath);
}

const ogHtml = `<!doctype html>
<html lang="uk">
  <head>
    <meta charset="utf-8" />
    <style>
      ${fontCss}
      * { box-sizing: border-box; }
      html, body { margin: 0; width: 1200px; height: 630px; overflow: hidden; }
      body {
        background: #f7f4ee;
        color: #171d1b;
        font-family: "Manrope Variable", sans-serif;
        -webkit-font-smoothing: antialiased;
      }
      .texture {
        position: absolute;
        inset: 0;
        background-image: url("${fileUrl(texture)}");
        background-repeat: repeat;
        background-size: 1024px 1024px;
        opacity: 0.13;
        pointer-events: none;
      }
      .card {
        position: relative;
        height: 630px;
        padding: 52px 0 48px 64px;
      }
      .copy { position: relative; z-index: 1; width: 640px; }
      .identity {
        display: flex;
        align-items: center;
        justify-content: space-between;
        width: 560px;
      }
      .name {
        color: #000;
        font-size: 16px;
        font-weight: 400;
        letter-spacing: 0.01em;
      }
      .role {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 36px;
        padding: 6px 14px;
        border: 1px solid #6d3238;
        border-radius: 25px;
        color: #57282d;
        font-size: 13px;
        letter-spacing: 0.04em;
      }
      .wordmark {
        margin-top: 18px;
        color: #1e2f29;
        font-family: "Fraunces Variable", serif;
        font-size: 86px;
        font-weight: 700;
        font-optical-sizing: auto;
        letter-spacing: -0.03em;
        line-height: 0.78;
      }
      .headline {
        max-width: 520px;
        margin-top: 36px;
        font-family: "Playfair Display Variable", serif;
        font-size: 42px;
        font-weight: 400;
        line-height: 1.15;
      }
      .headline em { font-style: italic; }
      .description {
        max-width: 480px;
        margin-top: 22px;
        font-size: 18px;
        font-weight: 400;
        line-height: 1.35;
      }
      .portrait {
        position: absolute;
        top: -36px;
        right: -70px;
        height: 720px;
        width: auto;
      }
    </style>
  </head>
  <body>
    <div class="texture"></div>
    <div class="card">
      <div class="copy">
        <div class="identity">
          <span class="name">TETIANA MOLCHANOVA</span>
          <span class="role">UI/UX DESIGNER</span>
        </div>
        <div class="wordmark">MOLCHANOVA</div>
        <h1 class="headline">Ваша ідея заслуговує на <em>особливий дизайн</em></h1>
        <p class="description">Створюю сайти, лендинги та інтерфейси застосунків, поєднуючи виразну естетику, продуману логіку та зручність для користувачів.</p>
      </div>
      <img class="portrait" src="${fileUrl(portrait)}" alt="" />
    </div>
  </body>
</html>`;

const iconHtml = `<!doctype html>
<html lang="uk">
  <head>
    <meta charset="utf-8" />
    <style>
      ${fontCss}
      html, body { margin: 0; width: 512px; height: 512px; overflow: hidden; background: #f7f4ee; }
      body {
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .mark {
        color: #000;
        font-family: "Fraunces Variable", serif;
        font-size: 188px;
        font-weight: 400;
        font-optical-sizing: auto;
        line-height: 0.8;
        letter-spacing: -0.04em;
        transform: translateY(8px);
      }
    </style>
  </head>
  <body><div class="mark">TM.</div></body>
</html>`;

function launchChrome(port) {
  const chrome = spawn(
    "google-chrome",
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
      "--hide-scrollbars",
      "--force-device-scale-factor=1",
      "--allow-file-access-from-files",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${path.join(tmp, "chrome-profile")}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  return chrome;
}

async function waitForChrome(port) {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (response.ok) return;
    } catch {
      // Chrome is still starting.
    }
    await delay(100);
  }
  throw new Error("Chrome did not open a DevTools port");
}

function connect(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let nextId = 0;
  const pending = new Map();

  const ready = new Promise((resolve, reject) => {
    ws.addEventListener("open", () => resolve());
    ws.addEventListener("error", () => reject(new Error("DevTools socket failed")));
  });

  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (!message.id || !pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(JSON.stringify(message.error)));
    else resolve(message.result);
  });

  return {
    ready,
    send(method, params = {}) {
      const id = ++nextId;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        ws.send(JSON.stringify({ id, method, params }));
      });
    },
    close() {
      ws.close();
    },
  };
}

async function screenshot(port, html, width, height, destination) {
  const htmlPath = path.join(tmp, `frame-${width}x${height}.html`);
  await writeFile(htmlPath, html);
  const target = await fetch(
    `http://127.0.0.1:${port}/json/new?${encodeURIComponent(pathToFileURL(htmlPath).href)}`,
    { method: "PUT" },
  );
  if (!target.ok) {
    throw new Error(`Could not open a Chrome tab (${target.status})`);
  }
  const page = await target.json();
  const session = connect(page.webSocketDebuggerUrl);
  await session.ready;
  await session.send("Page.enable");
  await session.send("Runtime.evaluate", {
    expression: "document.fonts.ready.then(() => true)",
    awaitPromise: true,
  });
  await session.send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const shot = await session.send("Page.captureScreenshot", {
    format: "png",
    clip: { x: 0, y: 0, width, height, scale: 1 },
    captureBeyondViewport: false,
  });
  await writeFile(destination, Buffer.from(shot.data, "base64"));
  session.close();
  await fetch(`http://127.0.0.1:${port}/json/close/${page.id}`);
}

function ffmpegScale(input, size, output) {
  return new Promise((resolve, reject) => {
    const child = spawn(
      "ffmpeg",
      [
        "-y",
        "-i",
        input,
        "-vf",
        `scale=${size}:${size}:flags=lanczos`,
        "-frames:v",
        "1",
        output,
      ],
      { stdio: "ignore" },
    );
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with ${code}`));
    });
  });
}

async function writeIco(pngs, destination) {
  const { writeFile: write } = await import("node:fs/promises");
  const images = await Promise.all(
    pngs.map(async (file) => {
      const bytes = await (await import("node:fs/promises")).readFile(file);
      return bytes;
    }),
  );
  const count = images.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);
  let offset = 6 + 16 * count;
  const entries = Buffer.alloc(16 * count);
  images.forEach((png, index) => {
    const size = pngs[index].match(/(\d+)\.png$/)?.[1];
    const dimension = Number(size);
    const entry = index * 16;
    entries.writeUInt8(dimension >= 256 ? 0 : dimension, entry);
    entries.writeUInt8(dimension >= 256 ? 0 : dimension, entry + 1);
    entries.writeUInt16LE(1, entry + 4);
    entries.writeUInt16LE(32, entry + 6);
    entries.writeUInt32LE(png.length, entry + 8);
    entries.writeUInt32LE(offset, entry + 12);
    offset += png.length;
  });
  await write(destination, Buffer.concat([header, entries, ...images]));
}

const port = 9333;
await rm(tmp, { recursive: true, force: true });
await mkdir(path.join(root, "public/icons"), { recursive: true });
await mkdir(tmp, { recursive: true });

const chrome = launchChrome(port);
try {
  await waitForChrome(port);
  const icon512 = path.join(tmp, "icon-512.png");
  await screenshot(port, ogHtml, 1200, 630, path.join(root, "public/og.png"));
  await screenshot(port, iconHtml, 512, 512, icon512);

  const sizes = [16, 32, 48, 180, 192, 512];
  const outputs = {
    48: path.join(root, "public/icons/icon-48.png"),
    180: path.join(root, "public/icons/apple-touch-icon.png"),
    192: path.join(root, "public/icons/icon-192.png"),
    512: path.join(root, "public/icons/icon-512.png"),
  };
  for (const size of sizes) {
    const destination =
      outputs[size] ?? path.join(tmp, `icon-${size}.png`);
    if (size === 512) {
      await (await import("node:fs/promises")).copyFile(icon512, destination);
    } else {
      await ffmpegScale(icon512, size, destination);
    }
  }
  await writeIco(
    [16, 32, 48].map((size) =>
      size === 48
        ? path.join(root, "public/icons/icon-48.png")
        : path.join(tmp, `icon-${size}.png`),
    ),
    path.join(root, "public/favicon.ico"),
  );
  console.log("Wrote public/og.png, public/favicon.ico, and public/icons/");
} finally {
  if (chrome.exitCode === null) {
    chrome.kill();
    await new Promise((resolve) => {
      chrome.once("exit", resolve);
    });
  }
  await rm(tmp, { recursive: true, force: true });
}
