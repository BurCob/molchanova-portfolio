import type { SplitText } from "gsap/SplitText";

const heroSplits = new Set<SplitText>();

export function trackHeroSplit(split: SplitText) {
  heroSplits.add(split);
  return split;
}

export function revertHeroSplit(split: SplitText) {
  if (!heroSplits.has(split)) return;
  split.revert();
  heroSplits.delete(split);
}

export function revertHeroSplits() {
  for (const split of heroSplits) {
    split.revert();
  }
  heroSplits.clear();
}
