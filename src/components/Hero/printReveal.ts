const PRINT_MS = 4500;
const ORBIT_MS = 1200;
const WHITE_MS = 900;
export const PRINT_COPY_OVERLAP_MS = 1200;

/** CSS-pixel size of each magazine stipple cluster. Scaled up on 2x plates. */
const GRAIN_CELL = 8;

const PAPER = { r: 247, g: 244, b: 238 };

type Crop = "mobile" | "tablet" | "desktop";

interface PrintAssets {
  plate: string;
  original: string;
  orbitTop: string;
  orbitSide: string;
  orbitBottom: string;
  whiteLine: string;
}

interface StrokePixel {
  index: number;
  order: number;
}

const printModules = import.meta.glob("../../assets/images/hero/print/*.webp", {
  eager: true,
  import: "default",
  query: "?url",
}) as Record<string, string>;

const portraitModules = import.meta.glob("../../assets/images/hero/portrait-*.webp", {
  eager: true,
  import: "default",
  query: "?url",
}) as Record<string, string>;

function assetUrl(modules: Record<string, string>, fileName: string) {
  const match = Object.entries(modules).find(([path]) => path.endsWith(`/${fileName}`));
  return match?.[1] ?? "";
}

function cropForViewport(): Crop {
  if (window.matchMedia("(min-width: 1200px)").matches) return "desktop";
  if (window.matchMedia("(min-width: 768px)").matches) return "tablet";
  return "mobile";
}

function assetsFor(crop: Crop, retina: boolean): PrintAssets {
  const scale = retina ? "@2x" : "";
  return {
    plate: assetUrl(printModules, `${crop}-plate${scale}.webp`),
    original: assetUrl(portraitModules, `portrait-${crop}${scale}.webp`),
    orbitTop: assetUrl(printModules, `${crop}-orbitTop${scale}.webp`),
    orbitSide: assetUrl(printModules, `${crop}-orbitSide${scale}.webp`),
    orbitBottom: assetUrl(printModules, `${crop}-orbitBottom${scale}.webp`),
    whiteLine: assetUrl(printModules, `${crop}-whiteLine${scale}.webp`),
  };
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Could not load ${src}`));
    image.src = src;
  });
}

function hash(x: number, y: number) {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

function readPixels(image: HTMLImageElement, width: number, height: number) {
  const buffer = document.createElement("canvas");
  buffer.width = width;
  buffer.height = height;
  const context = buffer.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Canvas is unavailable");
  context.drawImage(image, 0, 0, width, height);
  return context.getImageData(0, 0, width, height);
}

function collectStroke(mask: ImageData, sort: "angle" | "axis"): StrokePixel[] {
  const { width, height, data } = mask;
  const pixels: StrokePixel[] = [];
  let sumX = 0;
  let sumY = 0;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const index = y * width + x;
      if (data[index * 4 + 3] < 96) continue;
      pixels.push({ index, order: 0 });
      sumX += x;
      sumY += y;
    }
  }

  if (pixels.length === 0) return pixels;

  const cx = sumX / pixels.length;
  const cy = sumY / pixels.length;
  let minProj = Infinity;
  let maxProj = -Infinity;
  const axisX = 1;
  const axisY = 0.35;

  for (const pixel of pixels) {
    const x = pixel.index % width;
    const y = Math.floor(pixel.index / width);
    if (sort === "angle") {
      pixel.order = Math.atan2(y - cy, x - cx);
    } else {
      pixel.order = x * axisX + y * axisY;
      if (pixel.order < minProj) minProj = pixel.order;
      if (pixel.order > maxProj) maxProj = pixel.order;
    }
  }

  pixels.sort((a, b) => a.order - b.order);
  return pixels;
}

function paintPaper(data: Uint8ClampedArray, width: number, height: number, plate: Uint8ClampedArray) {
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      if (plate[i + 3] < 8) {
        data[i] = 0;
        data[i + 1] = 0;
        data[i + 2] = 0;
        data[i + 3] = 0;
        continue;
      }
      const fiber = hash(x, y);
      const tooth = hash(x * 3 + 17, y * 5 + 9);
      data[i] = PAPER.r + fiber * 7 - 3 + tooth * 3;
      data[i + 1] = PAPER.g + fiber * 6 - 3 + tooth * 2;
      data[i + 2] = PAPER.b + fiber * 5 - 2 + tooth * 2;
      data[i + 3] = plate[i + 3];
    }
  }
}

function paintPrint(
  output: Uint8ClampedArray,
  plate: Uint8ClampedArray,
  paper: Uint8ClampedArray,
  width: number,
  height: number,
  progress: number,
  grainCell: number,
) {
  const crisp = Math.max(0, (progress - 0.78) / 0.22);
  const ink = easeInOut(Math.min(1, progress / 0.78));

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      const alpha = plate[i + 3];
      if (alpha < 8) {
        output[i] = 0;
        output[i + 1] = 0;
        output[i + 2] = 0;
        output[i + 3] = 0;
        continue;
      }

      const cell = hash(Math.floor(x / grainCell), Math.floor(y / grainCell));
      const speck = hash(x + 19, y + 7);
      const grain = cell * 0.86 + speck * 0.14;
      const luma = (plate[i] * 0.3 + plate[i + 1] * 0.5 + plate[i + 2] * 0.2) / 255;
      const threshold = grain * 0.9 + (1 - luma) * 0.1;
      const edge = 0.07;
      let cover = 0;
      if (ink >= threshold + edge) cover = 1;
      else if (ink > threshold - edge) cover = (ink - (threshold - edge)) / (edge * 2);

      const printedR = plate[i] * (0.92 + speck * 0.08);
      const printedG = plate[i + 1] * (0.92 + speck * 0.08);
      const printedB = plate[i + 2] * (0.92 + speck * 0.08);
      const grainR = paper[i] + (printedR - paper[i]) * cover;
      const grainG = paper[i + 1] + (printedG - paper[i + 1]) * cover;
      const grainB = paper[i + 2] + (printedB - paper[i + 2]) * cover;

      output[i] = grainR + (plate[i] - grainR) * crisp;
      output[i + 1] = grainG + (plate[i + 1] - grainG) * crisp;
      output[i + 2] = grainB + (plate[i + 2] - grainB) * crisp;
      output[i + 3] = alpha;
    }
  }
}

function stampStroke(
  output: Uint8ClampedArray,
  original: Uint8ClampedArray,
  stroke: StrokePixel[],
  progress: number,
) {
  const count = Math.floor(stroke.length * progress);
  for (let i = 0; i < count; i += 1) {
    const p = stroke[i].index * 4;
    output[p] = original[p];
    output[p + 1] = original[p + 1];
    output[p + 2] = original[p + 2];
    output[p + 3] = original[p + 3];
  }
}

function runAnimation(
  signal: AbortSignal,
  duration: number,
  draw: (elapsed: number) => void,
) {
  return new Promise<void>((resolve, reject) => {
    let frameId = 0;
    const started = performance.now();

    const stop = () => {
      window.cancelAnimationFrame(frameId);
      signal.removeEventListener("abort", onAbort);
      resolve();
    };

    const onAbort = () => stop();
    signal.addEventListener("abort", onAbort);

    const tick = (now: number) => {
      if (signal.aborted) {
        stop();
        return;
      }

      try {
        const elapsed = now - started;
        draw(elapsed);
        if (elapsed >= duration) {
          stop();
          return;
        }
        frameId = window.requestAnimationFrame(tick);
      } catch (error) {
        window.cancelAnimationFrame(frameId);
        signal.removeEventListener("abort", onAbort);
        reject(error);
      }
    };

    frameId = window.requestAnimationFrame(tick);
  });
}

export async function startPrintReveal(
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  onReady?: () => void,
  beforeStart?: Promise<void>,
  afterPrint?: () => Promise<void> | void,
  onPrintClearing?: () => void,
): Promise<void> {
  const context = canvas.getContext("2d", { alpha: true });
  if (!context) throw new Error("Canvas is unavailable");

  const crop = cropForViewport();
  const retina = window.devicePixelRatio >= 1.5;
  const assets = assetsFor(crop, retina);
  const [plateImage, originalImage, orbitTop, orbitSide, orbitBottom, whiteLine] = await Promise.all([
    loadImage(assets.plate),
    loadImage(assets.original),
    loadImage(assets.orbitTop),
    loadImage(assets.orbitSide),
    loadImage(assets.orbitBottom),
    loadImage(assets.whiteLine),
  ]);

  if (signal.aborted) return;

  const width = plateImage.naturalWidth;
  const height = plateImage.naturalHeight;
  canvas.width = width;
  canvas.height = height;
  const grainCell = GRAIN_CELL * (retina ? 2 : 1);

  const plate = readPixels(plateImage, width, height);
  const original = readPixels(originalImage, width, height);
  const paper = context.createImageData(width, height);
  paintPaper(paper.data, width, height, plate.data);

  const frame = context.createImageData(width, height);
  const orbits = [
    ...collectStroke(readPixels(orbitTop, width, height), "angle"),
    ...collectStroke(readPixels(orbitSide, width, height), "angle"),
    ...collectStroke(readPixels(orbitBottom, width, height), "angle"),
  ];
  const white = collectStroke(readPixels(whiteLine, width, height), "axis");

  paintPrint(frame.data, plate.data, paper.data, width, height, 0, grainCell);
  context.putImageData(frame, 0, 0);
  if (beforeStart) await beforeStart;
  if (signal.aborted) return;
  onReady?.();

  let clearingNotified = false;
  await runAnimation(signal, PRINT_MS, (elapsed) => {
    paintPrint(
      frame.data,
      plate.data,
      paper.data,
      width,
      height,
      Math.min(1, elapsed / PRINT_MS),
      grainCell,
    );
    context.putImageData(frame, 0, 0);
    if (!clearingNotified && elapsed >= PRINT_MS - PRINT_COPY_OVERLAP_MS) {
      clearingNotified = true;
      onPrintClearing?.();
    }
  });
  if (signal.aborted) return;
  if (!clearingNotified) onPrintClearing?.();

  frame.data.set(plate.data);
  context.putImageData(frame, 0, 0);
  if (afterPrint) await afterPrint();
  if (signal.aborted) return;

  await runAnimation(signal, ORBIT_MS + WHITE_MS, (elapsed) => {
    frame.data.set(plate.data);
    if (elapsed < ORBIT_MS) {
      stampStroke(frame.data, original.data, orbits, easeInOut(elapsed / ORBIT_MS));
    } else {
      stampStroke(frame.data, original.data, orbits, 1);
      stampStroke(
        frame.data,
        original.data,
        white,
        easeInOut(Math.min(1, (elapsed - ORBIT_MS) / WHITE_MS)),
      );
    }
    context.putImageData(frame, 0, 0);
  });
  if (signal.aborted) return;

  context.drawImage(originalImage, 0, 0, width, height);
}
