const lockedHeights = new WeakMap<HTMLElement, string>();

export function padSplitMasks(masks: ArrayLike<Element> | undefined) {
  if (!masks) return;
  Array.from(masks).forEach((mask) => {
    const element = mask as HTMLElement;
    element.style.display = "inline-block";
    element.style.width = "100%";
    element.style.verticalAlign = "top";
    element.style.paddingBlock = "0.08em 0.18em";
    element.style.marginBlock = "-0.08em -0.18em";
    element.style.paddingInline = "0.06em 0.12em";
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
