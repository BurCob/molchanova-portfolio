const lockedHeights = new WeakMap<HTMLElement, string>();

export function padSplitMasks(masks: ArrayLike<Element> | undefined) {
  if (!masks) return;
  Array.from(masks).forEach((mask) => {
    const element = mask as HTMLElement;
    // Keep each mask as wide as the original line box. Extra inline padding
    // would shrink the content width and can wrap a line into an extra row.
    element.style.display = "block";
    element.style.width = "100%";
    element.style.boxSizing = "border-box";
    element.style.verticalAlign = "top";
    element.style.paddingBlock = "0.16em 0.28em";
    element.style.marginBlock = "-0.16em -0.28em";
    element.style.paddingInline = "0";
    element.style.marginInline = "0";
    element.style.overflow = "clip";
  });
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
