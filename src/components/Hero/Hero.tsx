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
        gsap.set(wordmarkReveal, { y: 0, yPercent: 0 });
        gsap.set(wordmarkText, { letterSpacing: "-0.03em" });
        gsap.set([title, description, cta, projectsLink], {
          opacity: 1,
          y: 0,
          clearProps: "transform",
        });
      };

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
        const split = SplitText.create(element, {
          type: "lines",
          mask: "lines",
          autoSplit: true,
          linesClass: "hero-line",
          onSplit(self) {
            self.lines.forEach((line) => {
              (line as HTMLElement).dataset.heroLine = "true";
            });
            self.masks?.forEach((mask) => {
              const element = mask as HTMLElement;
              element.style.paddingBlock = "0.08em 0.16em";
              element.style.marginBlock = "-0.08em -0.16em";
              element.style.paddingInline = "0.04em 0.1em";
            });
            gsap.set(self.lines, copyRevealed ? { yPercent: 0, opacity: 1 } : { yPercent, opacity: 0 });
          },
        });
        splits.push(trackHeroSplit(split));
        return split;
      };

      const run = async () => {
        try {
          await document.fonts.ready;
          if (abort.signal.aborted || finished) return;

          const desktopWordmark = window.matchMedia("(min-width: 768px)").matches;
          section.dataset.wordmark = "in";

          if (desktopWordmark) {
            const chars = SplitText.create(wordmarkText, {
              type: "chars",
              mask: "chars",
              aria: "none",
            });
            splits.push(trackHeroSplit(chars));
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
          }

          if (abort.signal.aborted || finished) return;

          await startPrintReveal(
            canvas,
            abort.signal,
            () => {
              if (!abort.signal.aborted) portrait.dataset.print = "live";
            },
            Promise.resolve(),
            async () => {
              if (abort.signal.aborted || finished) return;

              gsap.set([title, description], { opacity: 1 });
              const titleSplit = splitLines(title, 115);
              const descriptionSplit = splitLines(description, 110);
              section.dataset.copy = "in";

              const copyTween = gsap
                .timeline()
                .to(titleSplit.lines, {
                  yPercent: 0,
                  opacity: 1,
                  duration: 0.85,
                  stagger: 0.12,
                  ease: "power3.out",
                })
                .to(
                  descriptionSplit.lines,
                  {
                    yPercent: 0,
                    opacity: 1,
                    duration: 0.75,
                    stagger: 0.09,
                    ease: "power3.out",
                  },
                  0.25,
                );

              await tweenDone(copyTween, abort.signal);
              copyRevealed = true;
              revertHeroSplit(titleSplit);
              revertHeroSplit(descriptionSplit);
              gsap.set([title, description], { opacity: 1, clearProps: "transform" });
              if (!abort.signal.aborted && !finished) section.dataset.lines = "drawing";
            },
          );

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
            gsap.set([cta, projectsLink], { clearProps: "transform" });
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
      };
    },
    { scope: sectionRef },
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
