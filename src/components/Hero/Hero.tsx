import { useEffect, useRef } from "react";
import Container from "../Container/Container";
import CtaLink from "../CtaLink/CtaLink";

import wordmark from "../../assets/images/hero/wordmark.svg";

import portraitMobile from "../../assets/images/hero/portrait-mobile.webp";
import portraitMobile2x from "../../assets/images/hero/portrait-mobile@2x.webp";
import portraitTablet from "../../assets/images/hero/portrait-tablet.webp";
import portraitTablet2x from "../../assets/images/hero/portrait-tablet@2x.webp";
import portraitDesktop from "../../assets/images/hero/portrait-desktop.webp";
import portraitDesktop2x from "../../assets/images/hero/portrait-desktop@2x.webp";

import { startPrintReveal } from "./printReveal";
import styles from "./Hero.module.css";

const WORDMARK_MS = 800;
const COPY_REVEAL_MS = 800;
const ACTIONS_REVEAL_MS = 800;
// Print, copy, lines, and buttons finish about 8.2s after the canvas is ready.
// Keep the fallback well after that so a slow first paint cannot cut the
// print, copy, lines, or buttons short.
const SETTLE_FALLBACK_MS = 15000;

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }

    const timer = window.setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    const onAbort = () => {
      window.clearTimeout(timer);
      resolve();
    };

    signal.addEventListener("abort", onAbort, { once: true });
  });
}

export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const portraitRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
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

    const abort = new AbortController();
    let finished = false;

    const revealAll = () => {
      if (finished) return;
      finished = true;
      section.dataset.wordmark = "in";
      portrait.dataset.print = "settled";
      section.dataset.copy = "in";
      section.dataset.actions = "in";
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

    const run = async () => {
      section.dataset.wordmark = "in";
      const wordmarkReady = wait(WORDMARK_MS, abort.signal);

      try {
        await startPrintReveal(
          canvas,
          abort.signal,
          () => {
            if (!abort.signal.aborted) portrait.dataset.print = "live";
          },
          wordmarkReady,
          async () => {
            if (abort.signal.aborted || finished) return;
            section.dataset.copy = "in";
            await wait(COPY_REVEAL_MS, abort.signal);
            if (!abort.signal.aborted && !finished) section.dataset.lines = "drawing";
          },
        );
        if (abort.signal.aborted || finished) return;
        portrait.dataset.print = "settled";
        section.dataset.actions = "in";
        await wait(ACTIONS_REVEAL_MS, abort.signal);
        if (!abort.signal.aborted) finished = true;
      } catch {
        revealAll();
      }
    };

    void run();

    return () => {
      abort.abort();
      window.clearTimeout(fallback);
      reducedMotion.removeEventListener("change", onMotionChange);
    };
  }, []);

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
                alt="Портрет дизайнерки Тетяни Молчанової в художньому колажі"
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
          <h2 className={styles.title}>
            Ваша ідея заслуговує на <em>особливий дизайн</em>
          </h2>

          <p className={styles.description}>
            Створюю сайти, лендинги та інтерфейси застосунків, поєднуючи виразну
            естетику, продуману логіку та зручність для користувачів.
          </p>

          <div className={styles.actions}>
            <CtaLink href="#contact" className={styles.cta}>
              Обговорити проєкт
            </CtaLink>

            <a href="#projects" className={styles.projectsLink}>
              Переглянути проєкти
            </a>
          </div>
        </div>
      </Container>
    </section>
  );
}
