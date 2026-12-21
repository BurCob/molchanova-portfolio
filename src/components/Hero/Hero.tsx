import { useRef } from "react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import { useLocale } from "../../i18n/LocaleContext";
import Container from "../Container/Container";
import CtaLink from "../CtaLink/CtaLink";

import wordmark from "../../assets/images/hero/wordmark.svg";

import portraitMobile from "../../assets/images/hero/portrait-mobile.webp";
import portraitMobile2x from "../../assets/images/hero/portrait-mobile@2x.webp";
import portraitTablet from "../../assets/images/hero/portrait-tablet.webp";
import portraitTablet2x from "../../assets/images/hero/portrait-tablet@2x.webp";
import portraitDesktop from "../../assets/images/hero/portrait-desktop.webp";
import portraitDesktop2x from "../../assets/images/hero/portrait-desktop@2x.webp";

import {
  canSplitText,
  countTextLines,
  lockSplitBox,
  padSplitMasks,
  splitPreservesLayout,
  unlockSplitBox,
  waitForFontsAndLayout,
} from "../../lib/splitLayout";
import { revertHeroSplit, revertHeroSplits, trackHeroSplit } from "./heroSplits";
import { startPrintReveal } from "./printReveal";
import styles from "./Hero.module.css";

gsap.registerPlugin(SplitText, useGSAP);

const SETTLE_FALLBACK_MS = 15000;

function tweenDone(tween: gsap.core.Animation, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    if (signal.aborted) {
      tween.progress(1);
      resolve();
      return;
    }

    const finish = () => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    };

    const onAbort = () => {
      tween.progress(1);
      finish();
    };

    tween.eventCallback("onComplete", finish);
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

export default function Hero() {
  const { locale, messages } = useLocale();
  const sectionRef = useRef<HTMLElement>(null);
  const portraitRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const localeRef = useRef(locale);

  useGSAP(
    () => {
      const section = sectionRef.current;
      const portrait = portraitRef.current;
      const canvas = canvasRef.current;
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
      if (
        !section ||
        !portrait ||
        !canvas ||
        reducedMotion.matches ||
        document.documentElement.dataset.heroPrint !== "motion"
      ) {
        return;
      }

      const wordmarkReveal = section.querySelector<HTMLElement>(`.${styles.wordmarkReveal}`);
      const wordmarkText = section.querySelector<HTMLElement>(`.${styles.wordmarkText}`);
      const title = section.querySelector<HTMLElement>(`.${styles.title}`);
      const description = section.querySelector<HTMLElement>(`.${styles.description}`);
      const cta = section.querySelector<HTMLElement>(`.${styles.cta}`);
      const projectsLink = section.querySelector<HTMLElement>(`.${styles.projectsLink}`);
      if (!wordmarkReveal || !wordmarkText || !title || !description || !cta || !projectsLink) {
        return;
      }

      const abort = new AbortController();
      const splits: SplitText[] = [];
      let finished = false;
      let copyRevealed = false;
      const lockedCopy = [title, description];

      const unlockCopy = () => {
        lockedCopy.forEach((element) => unlockSplitBox(element));
      };

      const revealAll = () => {
        if (finished) return;
        finished = true;
        copyRevealed = true;
        section.dataset.heroSettled = "true";
        section.dataset.wordmark = "in";
        section.dataset.copy = "in";
        section.dataset.actions = "in";
        portrait.dataset.print = "settled";
        gsap.killTweensOf([wordmarkReveal, wordmarkText, title, description, cta, projectsLink]);
        splits.splice(0);
        revertHeroSplits();
        unlockCopy();
        gsap.set(wordmarkReveal, { y: 0, yPercent: 0 });
        gsap.set(wordmarkText, { letterSpacing: "-0.03em" });
        gsap.set([title, description, cta, projectsLink], {
          opacity: 1,
          y: 0,
          yPercent: 0,
        });
      };

      const localeChanged = localeRef.current !== locale;
      localeRef.current = locale;
      if (
        localeChanged ||
        section.dataset.heroSettled === "true"
      ) {
        revealAll();
        return;
      }

      const fallback = window.setTimeout(() => {
        abort.abort();
        revealAll();
      }, SETTLE_FALLBACK_MS);

      const onMotionChange = () => {
        if (reducedMotion.matches) {
          abort.abort();
          revealAll();
        }
      };
      reducedMotion.addEventListener("change", onMotionChange);

      const splitLines = (element: HTMLElement, yPercent: number) => {
        if (!canSplitText(element)) return null;
        const naturalLines = Math.max(1, countTextLines(element));
        const before = element.getBoundingClientRect();
        const lockedHeight = before.height;

        const createSplit = () =>
          SplitText.create(element, {
            type: "lines",
            mask: "lines",
            autoSplit: false,
            linesClass: "hero-line",
            onSplit(self) {
              self.lines.forEach((line) => {
                (line as HTMLElement).dataset.heroLine = "true";
              });
              padSplitMasks(self.masks, "lines");
              gsap.set(self.lines, copyRevealed ? { yPercent: 0, opacity: 1 } : { yPercent, opacity: 0 });
              lockSplitBox(element, lockedHeight);
            },
          });

        let split = createSplit();
        padSplitMasks(split.masks, "lines");

        if (split.lines.length !== naturalLines) {
          split.revert();
          split = createSplit();
          padSplitMasks(split.masks, "lines");
        }

        if (!splitPreservesLayout(element, before, naturalLines, split.lines.length)) {
          split.revert();
          unlockSplitBox(element);
          return null;
        }

        lockSplitBox(element, lockedHeight);
        splits.push(trackHeroSplit(split));
        return split;
      };

      const run = async () => {
        try {
          await waitForFontsAndLayout();
          if (abort.signal.aborted || finished) return;

          const desktopLayout = window.matchMedia("(min-width: 768px)").matches;
          section.dataset.wordmark = "in";

          if (desktopLayout) {
            const chars = SplitText.create(wordmarkText, {
              type: "chars",
              mask: "chars",
              aria: "none",
            });
            splits.push(trackHeroSplit(chars));
            padSplitMasks(chars.masks, "chars");
            gsap.set(wordmarkReveal, { y: 0, yPercent: 0 });
            gsap.set(chars.chars, { yPercent: 110 });
            gsap.set(wordmarkText, { letterSpacing: "0.04em" });
            const wordmarkTween = gsap
              .timeline()
              .to(chars.chars, {
                yPercent: 0,
                duration: 0.82,
                stagger: 0.018,
                ease: "power4.out",
              })
              .to(
                wordmarkText,
                { letterSpacing: "-0.03em", duration: 0.88, ease: "power3.out" },
                0,
              );
            await tweenDone(wordmarkTween, abort.signal);
            gsap.set(chars.chars, { yPercent: 0 });
            gsap.set(wordmarkReveal, { y: 0, yPercent: 0 });
            revertHeroSplit(chars);
          } else {
            gsap.set(wordmarkReveal, { yPercent: 110 });
            const wordmarkTween = gsap.to(wordmarkReveal, {
              y: 0,
              yPercent: 0,
              duration: 0.85,
              ease: "power4.out",
            });
            await tweenDone(wordmarkTween, abort.signal);
            gsap.set(wordmarkReveal, { y: 0, yPercent: 0 });
          }

          if (abort.signal.aborted || finished) return;

          const titleSplit = splitLines(title, 108);
          const descriptionSplit = splitLines(description, 104);

          let copyTask: Promise<void> | null = null;
          const startCopy = () => {
            if (copyTask || abort.signal.aborted || finished) return;
            copyTask = (async () => {
              gsap.set([title, description], { opacity: 1 });
              section.dataset.copy = "in";

              const copyTween = gsap.timeline();
              if (titleSplit) {
                copyTween.to(titleSplit.lines, {
                  yPercent: 0,
                  opacity: 1,
                  duration: 0.9,
                  stagger: 0.1,
                  ease: "power3.out",
                });
              } else {
                gsap.set(title, { y: 16, opacity: 0 });
                copyTween.to(title, {
                  y: 0,
                  opacity: 1,
                  duration: 0.9,
                  ease: "power3.out",
                });
              }
              if (descriptionSplit) {
                copyTween.to(
                  descriptionSplit.lines,
                  {
                    yPercent: 0,
                    opacity: 1,
                    duration: 0.82,
                    stagger: 0.08,
                    ease: "power3.out",
                  },
                  0.12,
                );
              } else {
                gsap.set(description, { y: 14, opacity: 0 });
                copyTween.to(
                  description,
                  { y: 0, opacity: 1, duration: 0.82, ease: "power3.out" },
                  0.12,
                );
              }

              await tweenDone(copyTween, abort.signal);
              copyRevealed = true;
              if (titleSplit) {
                gsap.set(titleSplit.lines, { yPercent: 0, opacity: 1 });
                revertHeroSplit(titleSplit);
              }
              if (descriptionSplit) {
                gsap.set(descriptionSplit.lines, { yPercent: 0, opacity: 1 });
                revertHeroSplit(descriptionSplit);
              }
              unlockCopy();
              gsap.set([title, description], { opacity: 1, y: 0, yPercent: 0 });
              if (!abort.signal.aborted && !finished) section.dataset.lines = "drawing";
            })();
          };

          const markPortraitLive = () => {
            if (!abort.signal.aborted) portrait.dataset.print = "live";
          };

          if (desktopLayout) {
            // Tablet/desktop keep the existing overlap: print starts after the
            // wordmark, copy reveals as the print clears, then the actions.
            await startPrintReveal(
              canvas,
              abort.signal,
              markPortraitLive,
              Promise.resolve(),
              async () => {
                startCopy();
                if (copyTask) await copyTask;
              },
              startCopy,
            );
          } else {
            // Mobile layout is h1 → copy → portrait → actions, so the entrance
            // follows that same order. Print assets can load while copy runs.
            startCopy();
            await startPrintReveal(
              canvas,
              abort.signal,
              markPortraitLive,
              copyTask ?? Promise.resolve(),
            );
          }

          if (abort.signal.aborted || finished) return;
          portrait.dataset.print = "settled";
          section.dataset.actions = "in";
          gsap.set([cta, projectsLink], { y: 18, opacity: 0 });
          const actionsTween = gsap.to([cta, projectsLink], {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.14,
            ease: "power3.out",
          });
          await tweenDone(actionsTween, abort.signal);
          if (!abort.signal.aborted) {
            finished = true;
            section.dataset.heroSettled = "true";
            revertHeroSplits();
            gsap.set([cta, projectsLink], { y: 0, yPercent: 0 });
          }
        } catch {
          revealAll();
        }
      };

      void run();

      return () => {
        abort.abort();
        window.clearTimeout(fallback);
        reducedMotion.removeEventListener("change", onMotionChange);
        splits.splice(0);
        revertHeroSplits();
        unlockCopy();
      };
    },
    { scope: sectionRef, dependencies: [locale], revertOnUpdate: true },
  );

  return (
    <section ref={sectionRef} className={styles.hero} aria-labelledby="hero-title">
      <Container className={styles.container}>
        <div className={styles.composition}>
          <div className={styles.identity}>
            <span className={styles.name}>TETIANA MOLCHANOVA</span>

            <span className={styles.role}>UI/UX DESIGNER</span>
          </div>

          <h1 id="hero-title" className={styles.wordmark} aria-label="MOLCHANOVA">
            <span className={styles.wordmarkReveal}>
              <span className={styles.wordmarkText} aria-hidden="true">
                MOLCHANOVA
              </span>

              <img
                className={styles.wordmarkImage}
                src={wordmark}
                alt=""
                aria-hidden="true"
                width={328}
                height={39}
              />
            </span>
          </h1>

          <div className={styles.portrait} ref={portraitRef}>
            <picture className={styles.portraitStill}>
              <source
                media="(min-width: 1200px)"
                srcSet={`${portraitDesktop} 1x, ${portraitDesktop2x} 2x`}
                width={842}
                height={726}
              />

              <source
                media="(min-width: 768px)"
                srcSet={`${portraitTablet} 1x, ${portraitTablet2x} 2x`}
                width={373}
                height={407}
              />

              <img
                className={styles.portraitImage}
                src={portraitMobile}
                srcSet={`${portraitMobile} 1x, ${portraitMobile2x} 2x`}
                alt={messages.hero.portraitAlt}
                loading="eager"
                fetchPriority="high"
                width={328}
                height={360}
              />
            </picture>

            <canvas className={styles.portraitPrint} ref={canvasRef} aria-hidden="true" />
          </div>
        </div>

        <div className={styles.copy}>
          <h2 key={`hero-title-${locale}`} className={styles.title}>
            {messages.hero.titleBefore}
            <em>{messages.hero.titleAccent}</em>
          </h2>

          <p key={`hero-description-${locale}`} className={styles.description}>
            {messages.hero.description}
          </p>

          <div className={styles.actions}>
            <CtaLink href="#contact" className={styles.cta}>
              {messages.hero.cta}
            </CtaLink>

            <a href="#projects" className={styles.projectsLink}>
              {messages.hero.projectsLink}
            </a>
          </div>
        </div>
      </Container>
    </section>
  );
}
