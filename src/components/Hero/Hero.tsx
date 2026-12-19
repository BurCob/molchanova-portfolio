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

import { PRINT_REVEAL_MS, startPrintReveal } from "./printReveal";
import styles from "./Hero.module.css";

const SETTLE_FALLBACK_MS = PRINT_REVEAL_MS + 2800;

export default function Hero() {
  const portraitRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const portrait = portraitRef.current;
    const canvas = canvasRef.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (
      !portrait ||
      !canvas ||
      reducedMotion.matches ||
      document.documentElement.dataset.heroPrint !== "motion"
    ) {
      return;
    }

    const abort = new AbortController();
    let settled = false;

    const settle = () => {
      if (settled) return;
      settled = true;
      portrait.dataset.print = "settled";
    };

    const fallback = window.setTimeout(settle, SETTLE_FALLBACK_MS);

    const onMotionChange = () => {
      if (reducedMotion.matches) {
        abort.abort();
        settle();
      }
    };
    reducedMotion.addEventListener("change", onMotionChange);

    const run = async () => {
      try {
        await startPrintReveal(canvas, abort.signal, () => {
          if (!abort.signal.aborted) portrait.dataset.print = "live";
        });
        if (!abort.signal.aborted) settle();
      } catch {
        settle();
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
    <section aria-labelledby="hero-title">
      <Container className={styles.container}>
        <div className={styles.composition}>
          <div className={styles.identity}>
            <span className={styles.name}>TETIANA MOLCHANOVA</span>

            <span className={styles.role}>UI/UX DESIGNER</span>
          </div>

          <h1 id="hero-title" className={styles.wordmark} aria-label="MOLCHANOVA">
            <span className={styles.wordmarkText} aria-hidden="true">
              MOLCHANOVA
            </span>

            <img
              className={styles.wordmarkImage}
              src={wordmark}
              alt=""
              aria-hidden="true"
            />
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
