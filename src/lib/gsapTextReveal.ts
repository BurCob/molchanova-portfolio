import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

export type RevealPreset =
  | "editorial-words"
  | "editorial-sweep"
  | "editorial-steps"
  | "editorial-ink"
  | "editorial-display";

const activeSplits = new Set<SplitText>();
const revealedSections = new Set<string>();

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
}

export function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function padMasks(split: SplitText) {
  split.masks?.forEach((mask) => {
    const element = mask as HTMLElement;
    element.style.paddingBlock = "0.08em 0.16em";
    element.style.marginBlock = "-0.08em -0.16em";
    element.style.paddingInline = "0.04em 0.08em";
  });
}

function showTargets(targets: HTMLElement[]) {
  gsap.set(targets, { clearProps: "opacity,transform,filter,clipPath" });
  targets.forEach((target) => {
    target.style.opacity = "1";
  });
}

function queryAll(root: HTMLElement, selector: string) {
  return Array.from(root.querySelectorAll<HTMLElement>(selector));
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
  if (trigger.getBoundingClientRect().top < window.innerHeight * 0.95) {
    onEnter();
    scrollTrigger.kill();
  }
  return scrollTrigger;
}

function splitLines(element: HTMLElement) {
  const split = trackSplit(
    SplitText.create(element, {
      type: "lines",
      mask: "lines",
      linesClass: "reveal-line",
    }),
  );
  padMasks(split);
  return split;
}

function splitWords(element: HTMLElement) {
  const split = trackSplit(
    SplitText.create(element, {
      type: "words",
      mask: "words",
      wordsClass: "reveal-word",
    }),
  );
  padMasks(split);
  return split;
}

function finishReveal(
  revealId: string,
  splits: SplitText[],
  targets: HTMLElement[],
) {
  splits.splice(0).forEach((split) => revertSplit(split));
  showTargets(targets);
  revealedSections.add(revealId);
}

export async function runPreset(
  section: HTMLElement,
  preset: RevealPreset,
  sectionId: string,
) {
  await document.fonts.ready;
  if (prefersReducedMotion()) {
    section.dataset.textReveal = "done";
    return () => undefined;
  }

  const introId = `${sectionId}:intro`;

  const splits: SplitText[] = [];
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

  const play = (animation: gsap.core.Animation, extraSplits: SplitText[] = []) => {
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
      remember(queryAll(card, "[data-reveal-card-title], [data-reveal-card-copy]"));
    });

    if (revealedSections.has(introId)) {
      showTargets([heading, copy].filter((element): element is HTMLElement => Boolean(element)));
    } else {
      if (heading) gsap.set(heading, { opacity: 1 });
      if (copy) gsap.set(copy, { opacity: 0, y: 14 });

      const headingSplit = heading ? splitWords(heading) : null;
      if (headingSplit) {
        gsap.set(headingSplit.words, { yPercent: 105, opacity: 0, filter: "blur(3px)" });
      }

      const intro = gsap.timeline({ paused: true });
      if (headingSplit) {
        intro.to(headingSplit.words, {
          yPercent: 0,
          opacity: 1,
          filter: "blur(0px)",
          duration: 0.72,
          stagger: 0.07,
          ease: "power3.out",
        });
      }
      if (copy) {
        intro.to(copy, { opacity: 1, y: 0, duration: 0.55, ease: "power2.out" }, 0.18);
      }
      play(intro, headingSplit ? [headingSplit] : []);

      triggers.push(createOnceTrigger(heading ?? section, "top 85%", () => intro.play()));
    }

    cards.forEach((card, index) => {
      const cardId = `${sectionId}:card:${index}`;
      if (revealedSections.has(cardId)) {
        showTargets(
          queryAll(card, "[data-reveal-card-title], [data-reveal-card-copy]"),
        );
        return;
      }
      const title = card.querySelector<HTMLElement>("[data-reveal-card-title]");
      const description = card.querySelector<HTMLElement>("[data-reveal-card-copy]");
      const cardSplits = [title, description]
        .filter((element): element is HTMLElement => Boolean(element))
        .map((element) => splitLines(element));
      cardSplits.forEach((split) => gsap.set(split.lines, { yPercent: 110 }));
      const cardTween = gsap.timeline({ paused: true }).to(
        cardSplits.flatMap((split) => split.lines),
        {
          yPercent: 0,
          duration: 0.62,
          stagger: 0.08,
          ease: "power3.out",
          onComplete: () => {
            cardSplits.forEach((split) => revertSplit(split));
            showTargets(
              [title, description].filter((element): element is HTMLElement =>
                Boolean(element),
              ),
            );
            revealedSections.add(cardId);
          },
        },
      );
      splits.push(...cardSplits);
      triggers.push(createOnceTrigger(card, "top 92%", () => cardTween.play()));
    });
  }

  if (preset === "editorial-sweep") {
    const heading = section.querySelector<HTMLElement>("[data-reveal-heading]");
    const copy = section.querySelector<HTMLElement>("[data-reveal-copy]");
    const items = queryAll(section, "[data-reveal-item]");
    if (heading) rememberIntro([heading]);
    if (copy) rememberIntro([copy]);
    items.forEach((item) => {
      remember(queryAll(item, "[data-reveal-item-title], [data-reveal-item-copy]"));
    });

    if (revealedSections.has(introId)) {
      showTargets([heading, copy].filter((element): element is HTMLElement => Boolean(element)));
    } else {
      const headingSplit = heading ? splitWords(heading) : null;
      if (headingSplit) {
        gsap.set(headingSplit.words, { yPercent: 80, opacity: 0 });
      }
      if (copy) gsap.set(copy, { opacity: 0, y: 12 });

      const intro = gsap.timeline({ paused: true });
      if (headingSplit) {
        intro.to(headingSplit.words, {
          yPercent: 0,
          opacity: 1,
          duration: 0.78,
          stagger: 0.045,
          ease: "expo.out",
        });
      }
      if (copy) {
        intro.to(copy, { opacity: 1, y: 0, duration: 0.5, ease: "power2.out" }, 0.16);
      }
      play(intro, headingSplit ? [headingSplit] : []);
      triggers.push(createOnceTrigger(heading ?? section, "top 85%", () => intro.play()));
    }

    items.forEach((item, index) => {
      const itemId = `${sectionId}:item:${index}`;
      if (revealedSections.has(itemId)) {
        showTargets(
          queryAll(item, "[data-reveal-item-title], [data-reveal-item-copy]"),
        );
        return;
      }
      const title = item.querySelector<HTMLElement>("[data-reveal-item-title]");
      const description = item.querySelector<HTMLElement>("[data-reveal-item-copy]");
      if (title) gsap.set(title, { clipPath: "inset(0 100% 0 0)" });
      if (description) gsap.set(description, { opacity: 0, y: 10 });
      const itemTween = gsap
        .timeline({ paused: true, delay: index * 0.04 })
        .to(title, {
          clipPath: "inset(0 0% 0 0)",
          duration: 0.7,
          ease: "power3.out",
        })
        .to(
          description,
          { opacity: 1, y: 0, duration: 0.45, ease: "power2.out" },
          0.18,
        );
      itemTween.eventCallback("onComplete", () => {
        showTargets(
          [title, description].filter((element): element is HTMLElement =>
            Boolean(element),
          ),
        );
        revealedSections.add(itemId);
      });
      triggers.push(createOnceTrigger(item, "top 95%", () => itemTween.play()));
    });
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
      const intro = gsap.timeline({ paused: true });
      if (headingSplit) {
        intro.to(headingSplit.lines, {
          yPercent: 0,
          duration: 0.8,
          stagger: 0.1,
          ease: "power4.out",
        });
      }
      play(intro, headingSplit ? [headingSplit] : []);
      triggers.push(createOnceTrigger(heading ?? section, "top 85%", () => intro.play()));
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
      if (number) gsap.set(number, { yPercent: 110 });
      const titleSplits = titles.map((title) => splitLines(title));
      const copySplits = copy.map((paragraph) => splitLines(paragraph));
      [...titleSplits, ...copySplits].forEach((split) =>
        gsap.set(split.lines, { yPercent: 110 }),
      );
      const stepTween = gsap.timeline({ paused: true });
      if (number) {
        stepTween.to(number, { yPercent: 0, duration: 0.7, ease: "power4.out" });
      }
      stepTween.to(
        titleSplits.flatMap((split) => split.lines),
        { yPercent: 0, duration: 0.62, stagger: 0.08, ease: "power3.out" },
        0.12,
      );
      stepTween.to(
        copySplits.flatMap((split) => split.lines),
        { yPercent: 0, duration: 0.55, stagger: 0.06, ease: "power3.out" },
        0.22,
      );
      stepTween.eventCallback("onComplete", () => {
        [...titleSplits, ...copySplits].forEach((split) => revertSplit(split));
        showTargets(
          [number, ...titles, ...copy].filter((element): element is HTMLElement =>
            Boolean(element),
          ),
        );
        revealedSections.add(stepId);
      });
      splits.push(...titleSplits, ...copySplits);
      triggers.push(createOnceTrigger(step, "top 92%", () => stepTween.play()));
    });
  }

  if (preset === "editorial-ink") {
    if (revealedSections.has(introId)) {
      showTargets(queryAll(section, "[data-reveal-ink]"));
      section.dataset.textReveal = "done";
      return () => undefined;
    }

    const blocks = rememberIntro(queryAll(section, "[data-reveal-ink]"));
    const splitsForInk = blocks.map((block) => splitLines(block));
    splitsForInk.forEach((split) => {
      gsap.set(split.lines, { y: 16, opacity: 0 });
    });
    const intro = gsap.timeline({ paused: true }).to(
      splitsForInk.flatMap((split) => split.lines),
      {
        y: 0,
        opacity: 1,
        duration: 0.7,
        stagger: 0.09,
        ease: "power2.out",
      },
    );
    play(intro, splitsForInk);
    triggers.push(createOnceTrigger(section, "top 85%", () => intro.play()));
  }

  if (preset === "editorial-display") {
    const heading = section.querySelector<HTMLElement>("[data-reveal-heading]");
    const formHeading = section.querySelector<HTMLElement>("[data-reveal-form-heading]");
    if (heading) rememberIntro([heading]);
    if (formHeading) rememberIntro([formHeading]);

    if (revealedSections.has(introId)) {
      showTargets(
        [heading, formHeading].filter((element): element is HTMLElement =>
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

    const intro = gsap.timeline({ paused: true });
    if (headingSplit) {
      const lines = headingSplit.lines;
      const last = lines.at(-1);
      const first = last ? lines.slice(0, -1) : lines;
      intro.to(first, {
        yPercent: 0,
        duration: 0.82,
        stagger: 0.1,
        ease: "power4.out",
      });
      if (last) {
        intro.to(last, { yPercent: 0, duration: 0.78, ease: "power3.out" }, "+=0.12");
      }
    }
    if (formSplit) {
      intro.to(
        formSplit.lines,
        { yPercent: 0, duration: 0.7, stagger: 0.08, ease: "power3.out" },
        0.2,
      );
    }
    play(intro, [headingSplit, formSplit].filter((split): split is SplitText => Boolean(split)));
    triggers.push(createOnceTrigger(heading ?? section, "top 85%", () => intro.play()));
  }

  section.dataset.textReveal = revealedSections.has(introId) ? "done" : "pending";

  return () => {
    triggers.forEach((trigger) => trigger.kill());
    splits.splice(0).forEach((split) => revertSplit(split));
    showTargets(targets);
  };
}

export function hasSectionRevealed(sectionId: string) {
  return revealedSections.has(`${sectionId}:intro`);
}
