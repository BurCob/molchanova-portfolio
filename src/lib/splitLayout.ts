const lockedHeights = new WeakMap<HTMLElement, string>();

export type SplitMaskKind = "lines" | "words" | "chars";

function resolveMaskKind(element: HTMLElement, fallback: SplitMaskKind): SplitMaskKind {
  const className = `${element.className} ${element.firstElementChild?.className ?? ""}`;
  if (/\b[\w-]*word[\w-]*\b/.test(className)) return "words";
  if (/\b[\w-]*char[\w-]*\b/.test(className)) return "chars";
  if (/\b[\w-]*line[\w-]*\b/.test(className)) return "lines";
  return fallback;
}

export function canSplitText(element: HTMLElement) {
  const display = getComputedStyle(element).display;
  if (display.includes("flex") || display.includes("grid")) return false;

  return !Array.from(element.children).some((child) => {
    const childDisplay = getComputedStyle(child).display;
    return (
      childDisplay.includes("flex") ||
      childDisplay.includes("grid") ||
      child.tagName === "SVG" ||
      child.tagName === "IMG"
    );
  });
}

export function padSplitMasks(
  masks: ArrayLike<Element> | undefined,
  kind: SplitMaskKind = "lines",
) {
  if (!masks) return;
  Array.from(masks).forEach((mask) => {
    const element = mask as HTMLElement;
    const resolved = resolveMaskKind(element, kind);
    element.style.boxSizing = "border-box";
    element.style.verticalAlign = "top";
    element.style.paddingBlock = "0.16em 0.28em";
    element.style.marginBlock = "-0.16em -0.28em";
    element.style.paddingInline = "0";
    element.style.marginInline = "0";
    element.style.overflow = "clip";

    if (resolved === "lines") {
      // Keep each line mask as wide as the original line box. Extra inline
      // padding would shrink the content width and can wrap a line into an extra row.
      // inline-block prevents adjacent masks from collapsing the negative
      // margins that cancel descender padding, which otherwise drops later
      // lines and snaps them back up when SplitText reverts.
      element.style.display = "inline-block";
      element.style.width = "100%";
      return;
    }

    // Word and char masks must stay in the inline flow. Forcing block/100%
    // width stacks each unit into a column until SplitText reverts.
    element.style.display = "inline-block";
    element.style.width = "auto";
    element.style.maxWidth = "100%";
  });
}

export function splitPreservesLayout(
  element: HTMLElement,
  before: DOMRect,
  naturalLines: number,
  splitLineCount?: number,
) {
  const after = element.getBoundingClientRect();
  const afterLines = Math.max(1, countTextLines(element));
  if (Math.abs(after.width - before.width) > 1) return false;
  if (afterLines !== naturalLines) return false;
  if (splitLineCount !== undefined && splitLineCount !== naturalLines) return false;
  return !wordMasksAreStacked(element, naturalLines);
}

function wordMasksAreStacked(element: HTMLElement, naturalLines: number) {
  const masks = Array.from(element.querySelectorAll<HTMLElement>(".reveal-word-mask"));
  if (masks.length < 2) return false;
  const tops = masks
    .map((mask) => mask.getBoundingClientRect().top)
    .sort((a, b) => a - b);
  const rows: number[] = [];
  for (const top of tops) {
    const last = rows.at(-1);
    if (last === undefined || top - last > 8) rows.push(top);
  }
  return rows.length > naturalLines;
}

export function lockSplitBox(element: HTMLElement, height?: number) {
  if (!lockedHeights.has(element)) {
    lockedHeights.set(element, element.style.height);
  }
  const nextHeight = height ?? element.getBoundingClientRect().height;
  element.style.height = `${nextHeight}px`;
}

export function unlockSplitBox(element: HTMLElement) {
  const previousHeight = lockedHeights.get(element);
  if (previousHeight === undefined) {
    element.style.removeProperty("height");
    return;
  }
  element.style.height = previousHeight;
  lockedHeights.delete(element);
}

export function unlockSplitBoxes(elements: HTMLElement[]) {
  elements.forEach((element) => unlockSplitBox(element));
}

export function countTextLines(element: HTMLElement) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const tops: number[] = [];
  let node: Node | null = walker.nextNode();

  while (node) {
    const text = node.textContent ?? "";
    if (text.trim()) {
      const range = document.createRange();
      range.selectNodeContents(node);
      for (const rect of range.getClientRects()) {
        if (rect.width > 1 && rect.height > 1) tops.push(rect.top);
      }
    }
    node = walker.nextNode();
  }

  tops.sort((a, b) => a - b);
  const clustered: number[] = [];
  for (const top of tops) {
    const last = clustered.at(-1);
    if (last === undefined || top - last > 8) clustered.push(top);
  }
  return clustered.length;
}

export async function waitForFontsAndLayout(timeoutMs = 1200) {
  let timeoutId = 0;
  const timeout = new Promise<void>((resolve) => {
    timeoutId = window.setTimeout(resolve, timeoutMs);
  });

  const fonts = (async () => {
    try {
      await document.fonts.ready;
      await Promise.all([
        document.fonts.load('32px "Playfair Display Variable"'),
        document.fonts.load('italic 32px "Playfair Display Variable"'),
        document.fonts.load('16px "Manrope Variable"'),
      ]);
    } catch {
      /* Split with the faces that are already available. */
    }
  })();

  await Promise.race([fonts, timeout]);
  window.clearTimeout(timeoutId);
  await new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}
