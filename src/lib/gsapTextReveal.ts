import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import {
  lockSplitBox,
  padSplitMasks,
  unlockSplitBox,
  unlockSplitBoxes,
  waitForFontsAndLayout,
} from "./splitLayout";

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

export type RevealPreset =
  | "editorial-words"
  | "editorial-sweep"
  | "editorial-steps"
  | "editorial-ink"
  | "editorial-display";

const activeSplits = new Set<SplitText>();
const revealedSections = new Set<string>();
const lockedElements = new Set<HTMLElement>();

export function trackSplit(split: SplitText) {
  activeSplits.add(split);
  return split;
}

export function revertSplit(split: SplitText) {
  if (!activeSplits.has(split)) return;
  split.revert();
  activeSplits.delete(split);
}

export function revertAllTextSplits() {
  for (const split of activeSplits) {
    split.revert();
  }
  activeSplits.clear();
  unlockSplitBoxes([...lockedElements]);
  lockedElements.clear();
}

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function restingOpacity(element: HTMLElement) {
  const stored = element.dataset.revealOpacity;
  if (stored) return stored;
  const opacity = getComputedStyle(element).opacity;
  element.dataset.revealOpacity = opacity;
  return opacity;
}

function showTargets(targets: HTMLElement[]) {
  gsap.set(targets, { clearProps: "opacity,transform,filter,clipPath,visibility" });
  targets.forEach((target) => {
    const resting = target.dataset.revealOpacity;
    if (resting && resting !== "1") target.style.opacity = resting;
  });
}

function queryAll(root: HTMLElement, selector: string) {
  return Array.from(root.querySelectorAll<HTMLElement>(selector));
}

function startRatio(start: string) {
  const match = start.match(/top\s+(\d+(?:\.\d+)?)%/);
  return match ? Number(match[1]) / 100 : 0.84;
}

function createOnceTrigger(
  trigger: HTMLElement,
  start: string,
  onEnter: () => void,
) {
  const scrollTrigger = ScrollTrigger.create({
    trigger,
    start,
    once: true,
    onEnter,
  });
  if (trigger.getBoundingClientRect().top < window.innerHeight * startRatio(start)) {
    onEnter();
    scrollTrigger.kill();
  }
  return scrollTrigger;
}

function prepareSplit(element: HTMLElement, height: number) {
  lockSplitBox(element, height);
  lockedElements.add(element);
}

function releaseSplit(element: HTMLElement) {
  unlockSplitBox(element);
  lockedElements.delete(element);
}

function splitLines(element: HTMLElement) {
  const height = element.getBoundingClientRect().height;
  const split = trackSplit(
    SplitText.create(element, {
      type: "lines",
      mask: "lines",
      linesClass: "reveal-line",
    }),
  );
  padSplitMasks(split.masks);
  prepareSplit(element, height);
  return split;
}

function splitWords(element: HTMLElement) {
  const height = element.getBoundingClientRect().height;
  const split = trackSplit(
    SplitText.create(element, {
      type: "words",
      mask: "words",
      wordsClass: "reveal-word",
    }),
  );
  padSplitMasks(split.masks);
  prepareSplit(element, height);
  return split;
}

function revertPrepared(split: SplitText, element: HTMLElement) {
  revertSplit(split);
  releaseSplit(element);
}

function hideNow(elements: HTMLElement[]) {
  if (elements.length === 0) return;
  elements.forEach((element) => {
    restingOpacity(element);
  });
  gsap.set(elements, { opacity: 0 });
}

function finishReveal(
  revealId: string,
  splits: Array<{ split: SplitText; element: HTMLElement }>,
  targets: HTMLElement[],
) {
  splits.splice(0).forEach(({ split, element }) => revertPrepared(split, element));
  showTargets(targets);
  revealedSections.add(revealId);
}

export function hideSectionRevealTargets(section: HTMLElement) {
  hideNow(
    queryAll(
      section,
      [
        "[data-reveal-heading]",
        "[data-reveal-copy]",
        "[data-reveal-note]",
        "[data-reveal-kicker]",
        "[data-reveal-index]",
        "[data-reveal-card-title]",
        "[data-reveal-card-copy]",
        "[data-reveal-item-title]",
        "[data-reveal-item-copy]",
        "[data-reveal-step-number]",
        "[data-reveal-step-title]",
        "[data-reveal-step-copy]",
        "[data-reveal-ink]",
        "[data-reveal-form-heading]",
        "[data-reveal-label]",
        "[data-reveal-card]",
      ].join(","),
    ),
  );
}

export async function runPreset(
  section: HTMLElement,
  preset: RevealPreset,
  sectionId: string,
) {
  hideSectionRevealTargets(section);
  await waitForFontsAndLayout();
  if (prefersReducedMotion()) {
    showTargets(queryAll(section, "[data-reveal-heading], [data-reveal-copy], [data-reveal-note], [data-reveal-kicker], [data-reveal-index], [data-reveal-card], [data-reveal-card-title], [data-reveal-card-copy], [data-reveal-item-title], [data-reveal-item-copy], [data-reveal-step-number], [data-reveal-step-title], [data-reveal-step-copy], [data-reveal-ink], [data-reveal-form-heading], [data-reveal-label]"));
    section.dataset.textReveal = "done";
    return () => undefined;
  }

  const introId = `${sectionId}:intro`;

  const splits: Array<{ split: SplitText; element: HTMLElement }> = [];
  const targets: HTMLElement[] = [];
  const introTargets: HTMLElement[] = [];
  const triggers: ScrollTrigger[] = [];

  const remember = (elements: HTMLElement[]) => {
    targets.push(...elements);
    return elements;
  };

  const rememberIntro = (elements: HTMLElement[]) => {
    introTargets.push(...elements);
    return remember(elements);
  };

  const play = (
    animation: gsap.core.Animation,
    extraSplits: Array<{ split: SplitText; element: HTMLElement }> = [],
  ) => {
    splits.push(...extraSplits);
    animation.eventCallback("onComplete", () => {
      finishReveal(introId, extraSplits, introTargets);
      section.dataset.textReveal = "done";
    });
  };

  if (preset === "editorial-words") {
    const heading = section.querySelector<HTMLElement>("[data-reveal-heading]");
    const copy = section.querySelector<HTMLElement>("[data-reveal-copy]");
    const cards = queryAll(section, "[data-reveal-card]");
    if (heading) rememberIntro([heading]);
    if (copy) rememberIntro([copy]);
    cards.forEach((card) => {
      remember([card, ...queryAll(card, "[data-reveal-card-title], [data-reveal-card-copy]")]);
    });

    if (revealedSections.has(introId)) {
      showTargets([heading, copy].filter((element): element is HTMLElement => Boolean(element)));
    } else {
      if (heading) gsap.set(heading, { opacity: 1 });
      if (copy) gsap.set(copy, { opacity: 0, y: 18 });

      const headingSplit = heading ? splitWords(heading) : null;
      if (headingSplit) {
        gsap.set(headingSplit.words, { yPercent: 110, opacity: 0, filter: "blur(4px)" });
      }

      const intro = gsap.timeline({ paused: true });
      if (headingSplit) {
        intro.to(headingSplit.words, {
          yPercent: 0,
          opacity: 1,
          filter: "blur(0px)",
          duration: 1.25,
          stagger: 0.11,
          ease: "power3.out",
        });
      }
      if (copy) {
        intro.to(copy, { opacity: 1, y: 0, duration: 1.1, ease: "power2.out" }, 0.28);
      }
      play(
        intro,
        headingSplit && heading ? [{ split: headingSplit, element: heading }] : [],
      );

      triggers.push(createOnceTrigger(heading ?? section, "top 84%", () => intro.play()));
    }

    const startedCards = new Set<HTMLElement>();

    const revealCard = (card: HTMLElement, index: number, staggerIndex: number) => {
      const cardId = `${sectionId}:card:${index}`;
      const surface = card.querySelector<HTMLElement>("a");
      if (revealedSections.has(cardId) || startedCards.has(card)) {
        if (revealedSections.has(cardId)) {
          gsap.set(card, { opacity: 1, clearProps: "opacity" });
          if (surface) gsap.set(surface, { clearProps: "translate" });
          showTargets(
            queryAll(card, "[data-reveal-card-title], [data-reveal-card-copy]"),
          );
        }
        return;
      }
      startedCards.add(card);

      const title = card.querySelector<HTMLElement>("[data-reveal-card-title]");
      const description = card.querySelector<HTMLElement>("[data-reveal-card-copy]");
      const cardSplits = [title, description]
        .filter((element): element is HTMLElement => Boolean(element))
        .map((element) => ({ split: splitLines(element), element }));
      cardSplits.forEach(({ split }) => gsap.set(split.lines, { yPercent: 110 }));
      if (title) gsap.set(title, { opacity: 1 });
      if (description) gsap.set(description, { opacity: 1 });
      gsap.set(card, { opacity: 0 });
      if (surface) gsap.set(surface, { translate: "0 18px" });

      const delay = staggerIndex * 0.1;
      const cardTween = gsap.timeline({ delay });
      cardTween.to(card, { opacity: 1, duration: 0.46, ease: "power2.out" }, 0);
      if (surface) {
        cardTween.to(
          surface,
          { translate: "0 0px", duration: 0.5, ease: "power3.out" },
          0,
        );
      }
      cardTween.to(
        cardSplits.flatMap(({ split }) => split.lines),
        {
          yPercent: 0,
          duration: 0.68,
          stagger: 0.05,
          ease: "power3.out",
        },
        0.04,
      );
      cardTween.eventCallback("onComplete", () => {
        cardSplits.forEach(({ split, element }) => revertPrepared(split, element));
        showTargets(
          [title, description].filter((element): element is HTMLElement =>
            Boolean(element),
          ),
        );
        gsap.set(card, { clearProps: "opacity" });
        if (surface) gsap.set(surface, { clearProps: "translate" });
        revealedSections.add(cardId);
      });
      splits.push(...cardSplits);
    };

    const revealVisibleOrPassedCards = () => {
      const pending = cards.filter((card, index) => {
        if (revealedSections.has(`${sectionId}:card:${index}`) || startedCards.has(card)) {
          return false;
        }
        const rect = card.getBoundingClientRect();
        return rect.top < window.innerHeight * 0.94 || rect.bottom < 0;
      });
      pending.forEach((card, staggerIndex) => {
        revealCard(card, cards.indexOf(card), staggerIndex);
      });
    };

    cards.forEach((card, index) => {
      if (revealedSections.has(`${sectionId}:card:${index}`)) {
        gsap.set(card, { opacity: 1, clearProps: "opacity" });
        showTargets(
          queryAll(card, "[data-reveal-card-title], [data-reveal-card-copy]"),
        );
      }
    });

    revealVisibleOrPassedCards();
    triggers.push(
      ScrollTrigger.create({
        trigger: section,
        start: "top bottom",
        end: "bottom top",
        onEnter: revealVisibleOrPassedCards,
        onEnterBack: revealVisibleOrPassedCards,
        onUpdate: revealVisibleOrPassedCards,
      }),
    );
  }

  if (preset === "editorial-sweep") {
    const heading = section.querySelector<HTMLElement>("[data-reveal-heading]");
    const copy = section.querySelector<HTMLElement>("[data-reveal-copy]");
    const kicker = section.querySelector<HTMLElement>("[data-reveal-kicker]");
    const note = section.querySelector<HTMLElement>("[data-reveal-note]");
    const items = queryAll(section, "[data-reveal-item]");
    if (heading) rememberIntro([heading]);
    if (copy) rememberIntro([copy]);
    if (kicker) rememberIntro([kicker]);
    items.forEach((item) => {
      remember(
        queryAll(item, "[data-reveal-index], [data-reveal-item-title], [data-reveal-item-copy]"),
      );
    });
    if (note) remember([note]);

    if (revealedSections.has(introId)) {
      showTargets(
        [heading, copy, kicker].filter((element): element is HTMLElement => Boolean(element)),
      );
    } else {
      const headingSplit = heading ? splitWords(heading) : null;
      if (headingSplit) {
        gsap.set(headingSplit.words, { yPercent: 88, opacity: 0 });
      }
      if (heading) gsap.set(heading, { opacity: 1 });
      if (copy) gsap.set(copy, { opacity: 0, y: 16 });
      if (kicker) gsap.set(kicker, { opacity: 0, y: 20 });

      const intro = gsap.timeline({ paused: true });
      if (kicker) {
        intro.to(kicker, { opacity: 1, y: 0, duration: 1.35, ease: "power2.out" });
      }
      if (headingSplit) {
        intro.to(
          headingSplit.words,
          {
            yPercent: 0,
            opacity: 1,
            duration: 1.2,
            stagger: 0.09,
            ease: "expo.out",
          },
          kicker ? 0.08 : 0,
        );
      }
      if (copy) {
        intro.to(copy, { opacity: 1, y: 0, duration: 1.1, ease: "power2.out" }, 0.3);
      }
      play(
        intro,
        headingSplit && heading ? [{ split: headingSplit, element: heading }] : [],
      );
      triggers.push(createOnceTrigger(heading ?? section, "top 84%", () => intro.play()));
    }

    items.forEach((item) => {
      const itemId = `${sectionId}:item:${item.dataset.service ?? items.indexOf(item)}`;
      if (revealedSections.has(itemId)) {
        showTargets(
          queryAll(item, "[data-reveal-index], [data-reveal-item-title], [data-reveal-item-copy]"),
        );
        return;
      }
      const indexLabel = item.querySelector<HTMLElement>("[data-reveal-index]");
      const title = item.querySelector<HTMLElement>("[data-reveal-item-title]");
      const description = item.querySelector<HTMLElement>("[data-reveal-item-copy]");
      if (indexLabel) gsap.set(indexLabel, { opacity: 0, y: 12 });
      if (title) gsap.set(title, { clipPath: "inset(0 100% 0 0)", opacity: 1 });
      if (description) gsap.set(description, { opacity: 0, y: 14 });
      const itemTween = gsap.timeline({ paused: true });
      if (indexLabel) {
        itemTween.to(indexLabel, {
          opacity: 0.64,
          y: 0,
          duration: 1.05,
          ease: "power2.out",
        });
      }
      itemTween.to(
        title,
        {
          clipPath: "inset(0 0% 0 0)",
          duration: 1.25,
          ease: "power3.out",
        },
        0.08,
      );
      itemTween.to(
        description,
        { opacity: 1, y: 0, duration: 1.1, ease: "power2.out" },
        0.28,
      );
      itemTween.eventCallback("onComplete", () => {
        showTargets(
          [indexLabel, title, description].filter((element): element is HTMLElement =>
            Boolean(element),
          ),
        );
        revealedSections.add(itemId);
      });
      triggers.push(createOnceTrigger(item, "top 86%", () => itemTween.play()));
    });

    if (note) {
      const noteId = `${sectionId}:note`;
      if (revealedSections.has(noteId)) {
        showTargets([note]);
      } else {
        gsap.set(note, { opacity: 0, y: 16 });
        const noteTween = gsap.to(note, {
          opacity: 1,
          y: 0,
          duration: 1.15,
          ease: "power2.out",
          paused: true,
          onComplete: () => {
            showTargets([note]);
            revealedSections.add(noteId);
          },
        });
        triggers.push(createOnceTrigger(note, "top 86%", () => noteTween.play()));
      }
    }
  }

  if (preset === "editorial-steps") {
    const heading = section.querySelector<HTMLElement>("[data-reveal-heading]");
    const steps = queryAll(section, "[data-reveal-step]");
    if (heading) rememberIntro([heading]);
    steps.forEach((step) => {
      remember(
        queryAll(
          step,
          "[data-reveal-step-number], [data-reveal-step-title], [data-reveal-step-copy]",
        ),
      );
    });

    if (revealedSections.has(introId)) {
      if (heading) showTargets([heading]);
    } else {
      const headingSplit = heading ? splitLines(heading) : null;
      if (headingSplit) gsap.set(headingSplit.lines, { yPercent: 110 });
      if (heading) gsap.set(heading, { opacity: 1 });
      const intro = gsap.timeline({ paused: true });
      if (headingSplit) {
        intro.to(headingSplit.lines, {
          yPercent: 0,
          duration: 1.3,
          stagger: 0.12,
          ease: "power3.out",
        });
      }
      play(
        intro,
        headingSplit && heading ? [{ split: headingSplit, element: heading }] : [],
      );
      triggers.push(createOnceTrigger(heading ?? section, "top 84%", () => intro.play()));
    }

    steps.forEach((step, index) => {
      const stepId = `${sectionId}:step:${index}`;
      if (revealedSections.has(stepId)) {
        showTargets(
          queryAll(
            step,
            "[data-reveal-step-number], [data-reveal-step-title], [data-reveal-step-copy]",
          ),
        );
        return;
      }
      const number = step.querySelector<HTMLElement>("[data-reveal-step-number]");
      const titles = queryAll(step, "[data-reveal-step-title]");
      const copy = queryAll(step, "[data-reveal-step-copy]");
      if (number) gsap.set(number, { yPercent: 110, opacity: 0 });
      const titleSplits = titles.map((title) => ({ split: splitLines(title), element: title }));
      const copySplits = copy.map((paragraph) => ({
        split: splitLines(paragraph),
        element: paragraph,
      }));
      [...titleSplits, ...copySplits].forEach(({ split }) =>
        gsap.set(split.lines, { yPercent: 110 }),
      );
      titles.forEach((title) => gsap.set(title, { opacity: 1 }));
      copy.forEach((paragraph) => gsap.set(paragraph, { opacity: 1 }));
      const stepTween = gsap.timeline({ paused: true });
      if (number) {
        stepTween.to(number, {
          yPercent: 0,
          opacity: 0.7,
          duration: 1.25,
          ease: "power3.out",
        });
      }
      stepTween.to(
        titleSplits.flatMap(({ split }) => split.lines),
        { yPercent: 0, duration: 1.2, stagger: 0.1, ease: "power3.out" },
        0.16,
      );
      stepTween.to(
        copySplits.flatMap(({ split }) => split.lines),
        { yPercent: 0, duration: 1.15, stagger: 0.09, ease: "power2.out" },
        0.32,
      );
      stepTween.eventCallback("onComplete", () => {
        [...titleSplits, ...copySplits].forEach(({ split, element }) =>
          revertPrepared(split, element),
        );
        showTargets(
          [number, ...titles, ...copy].filter((element): element is HTMLElement =>
            Boolean(element),
          ),
        );
        revealedSections.add(stepId);
      });
      splits.push(...titleSplits, ...copySplits);
      triggers.push(createOnceTrigger(step, "top 86%", () => stepTween.play()));
    });
  }

  if (preset === "editorial-ink") {
    const blocks = rememberIntro(queryAll(section, "[data-reveal-ink]"));
    blocks.forEach((block, index) => {
      const blockId = `${sectionId}:ink:${index}`;
      if (revealedSections.has(blockId) || revealedSections.has(introId)) {
        showTargets([block]);
        return;
      }
      const split = splitLines(block);
      const resting = restingOpacity(block);
      gsap.set(block, { opacity: resting });
      gsap.set(split.lines, { y: 22, opacity: 0 });
      const tween = gsap.to(split.lines, {
        y: 0,
        opacity: 1,
        duration: 1.25,
        stagger: 0.12,
        ease: "power2.out",
        paused: true,
        onComplete: () => {
          revertPrepared(split, block);
          showTargets([block]);
          revealedSections.add(blockId);
          revealedSections.add(introId);
          if (index === blocks.length - 1) {
            section.dataset.textReveal = "done";
          }
        },
      });
      splits.push({ split, element: block });
      triggers.push(createOnceTrigger(block, "top 84%", () => tween.play()));
    });
    if (blocks.length === 0) {
      revealedSections.add(introId);
    }
  }

  if (preset === "editorial-display") {
    const heading = section.querySelector<HTMLElement>("[data-reveal-heading]");
    const copy = section.querySelector<HTMLElement>("[data-reveal-copy]");
    const formHeading = section.querySelector<HTMLElement>("[data-reveal-form-heading]");
    const labels = queryAll(section, "[data-reveal-label]");
    if (heading) rememberIntro([heading]);
    if (copy) rememberIntro([copy]);
    if (formHeading) rememberIntro([formHeading]);
    remember(labels);

    if (revealedSections.has(introId)) {
      showTargets(
        [heading, copy, formHeading, ...labels].filter((element): element is HTMLElement =>
          Boolean(element),
        ),
      );
      section.dataset.textReveal = "done";
      return () => undefined;
    }

    const headingSplit = heading ? splitLines(heading) : null;
    const formSplit = formHeading ? splitLines(formHeading) : null;
    if (headingSplit) gsap.set(headingSplit.lines, { yPercent: 115 });
    if (formSplit) gsap.set(formSplit.lines, { yPercent: 110 });
    if (heading) gsap.set(heading, { opacity: 1 });
    if (formHeading) gsap.set(formHeading, { opacity: 1 });
    if (copy) gsap.set(copy, { opacity: 0, y: 18 });
    labels.forEach((label) => gsap.set(label, { opacity: 0, y: 12 }));

    const intro = gsap.timeline({ paused: true });
    if (headingSplit) {
      const lines = headingSplit.lines;
      const last = lines.at(-1);
      const first = last ? lines.slice(0, -1) : lines;
      intro.to(first, {
        yPercent: 0,
        duration: 1.35,
        stagger: 0.12,
        ease: "power3.out",
      });
      if (last) {
        intro.to(last, { yPercent: 0, duration: 1.25, ease: "expo.out" }, "+=0.16");
      }
    }
    if (copy) {
      intro.to(copy, { opacity: 1, y: 0, duration: 1.15, ease: "power2.out" }, 0.28);
    }
    if (formSplit) {
      intro.to(
        formSplit.lines,
        { yPercent: 0, duration: 1.2, stagger: 0.1, ease: "power3.out" },
        0.22,
      );
    }
    play(
      intro,
      [
        headingSplit && heading ? { split: headingSplit, element: heading } : null,
        formSplit && formHeading ? { split: formSplit, element: formHeading } : null,
      ].filter((entry): entry is { split: SplitText; element: HTMLElement } => Boolean(entry)),
    );
    triggers.push(createOnceTrigger(heading ?? section, "top 84%", () => intro.play()));

    labels.forEach((label, index) => {
      const labelId = `${sectionId}:label:${index}`;
      if (revealedSections.has(labelId)) {
        showTargets([label]);
        return;
      }
      const tween = gsap.to(label, {
        opacity: 1,
        y: 0,
        duration: 1.05,
        ease: "power2.out",
        paused: true,
        onComplete: () => {
          showTargets([label]);
          revealedSections.add(labelId);
        },
      });
      triggers.push(createOnceTrigger(label, "top 86%", () => tween.play()));
    });
  }

  section.dataset.textReveal = revealedSections.has(introId) ? "done" : "pending";

  return () => {
    triggers.forEach((trigger) => trigger.kill());
    splits.splice(0).forEach(({ split, element }) => revertPrepared(split, element));
    showTargets(targets);
  };
}

export function hasSectionRevealed(sectionId: string) {
  return revealedSections.has(`${sectionId}:intro`);
}
