import { useEffect, useRef, type CSSProperties } from "react";
import Container from "../Container/Container";
import CtaLink from "../CtaLink/CtaLink";

import wordmark from "../../assets/images/hero/wordmark.svg";

import portraitMobile from "../../assets/images/hero/portrait-mobile.webp";
import portraitMobile2x from "../../assets/images/hero/portrait-mobile@2x.webp";
import portraitTablet from "../../assets/images/hero/portrait-tablet.webp";
import portraitTablet2x from "../../assets/images/hero/portrait-tablet@2x.webp";
import portraitDesktop from "../../assets/images/hero/portrait-desktop.webp";
import portraitDesktop2x from "../../assets/images/hero/portrait-desktop@2x.webp";

import styles from "./Hero.module.css";

const pieceModules = import.meta.glob("../../assets/images/hero/pieces/*.webp", {
  eager: true,
  import: "default",
  query: "?url",
}) as Record<string, string>;

interface CollagePiece {
  id: string;
  dx: string;
  dy: string;
  delay: string;
  duration: string;
  /** False for scraps that are already part of the portrait, so she never arrives with holes. */
  assemble: boolean;
  /** Centroid of the artwork, so a sway turns around the scrap rather than the portrait. */
  origin: { mobile: string; tablet: string; desktop: string };
}

// Back to front. Arrival order is the delay, not this paint order.
// Named entrances are 340ms apart and 400ms long, so each one has landed
// (ease-out) before the next starts. The portrait carries the orange bar,
// floral scrap, and dotted triangle, so those do not arrive again on top.
// Keep ASSEMBLY_SETTLE_MS in step with the hide/settle duration in Hero.module.css.
const collagePieces: readonly CollagePiece[] = [
  { id: "yellow", dx: "-9%", dy: "-8%", delay: "0ms", duration: "400ms", assemble: true, origin: { mobile: "29% 28%", tablet: "35% 27%", desktop: "32% 37%" } },
  { id: "burgundy", dx: "10%", dy: "-6%", delay: "340ms", duration: "400ms", assemble: true, origin: { mobile: "76% 32%", tablet: "62% 32%", desktop: "77% 40%" } },
  { id: "burgundyBottom", dx: "-4%", dy: "9%", delay: "400ms", duration: "380ms", assemble: true, origin: { mobile: "32% 95%", tablet: "35% 85%", desktop: "43% 95%" } },
  { id: "green", dx: "-10%", dy: "5%", delay: "680ms", duration: "400ms", assemble: true, origin: { mobile: "18% 60%", tablet: "26% 51%", desktop: "24% 66%" } },
  { id: "stripes", dx: "-7%", dy: "11%", delay: "1020ms", duration: "400ms", assemble: true, origin: { mobile: "12% 81%", tablet: "18% 69%", desktop: "19% 91%" } },
  { id: "orbitBottom", dx: "-5%", dy: "7%", delay: "2260ms", duration: "360ms", assemble: true, origin: { mobile: "44% 72%", tablet: "11% 64%", desktop: "71% 91%" } },
  { id: "orbitSide", dx: "7%", dy: "2%", delay: "2060ms", duration: "360ms", assemble: true, origin: { mobile: "94% 34%", tablet: "83% 32%", desktop: "91% 43%" } },
  { id: "orbitTop", dx: "-6%", dy: "-7%", delay: "1860ms", duration: "360ms", assemble: true, origin: { mobile: "31% 18%", tablet: "32% 17%", desktop: "33% 24%" } },
  { id: "woman", dx: "0%", dy: "4%", delay: "1360ms", duration: "420ms", assemble: true, origin: { mobile: "49% 67%", tablet: "57% 70%", desktop: "52% 68%" } },
  { id: "orangeBar", dx: "0%", dy: "0%", delay: "0ms", duration: "1ms", assemble: false, origin: { mobile: "25% 46%", tablet: "34% 45%", desktop: "31% 50%" } },
  { id: "orangeRight", dx: "0%", dy: "0%", delay: "0ms", duration: "1ms", assemble: false, origin: { mobile: "81% 50%", tablet: "78% 53%", desktop: "80% 58%" } },
  { id: "dotted", dx: "0%", dy: "0%", delay: "0ms", duration: "1ms", assemble: false, origin: { mobile: "65% 47%", tablet: "73% 51%", desktop: "64% 48%" } },
  { id: "floral", dx: "0%", dy: "0%", delay: "0ms", duration: "1ms", assemble: false, origin: { mobile: "81% 59%", tablet: "88% 63%", desktop: "78% 61%" } },
  { id: "torn", dx: "0%", dy: "0%", delay: "0ms", duration: "1ms", assemble: false, origin: { mobile: "58% 73%", tablet: "68% 74%", desktop: "58% 76%" } },
  { id: "whiteLine", dx: "4%", dy: "-3%", delay: "2460ms", duration: "360ms", assemble: true, origin: { mobile: "66% 48%", tablet: "37% 60%", desktop: "55% 53%" } },
];

const ASSEMBLY_SETTLE_MS = 2940;

interface IdleMotion {
  id: string;
  duration: number;
  pauseAfter: number;
  keyframes: Keyframe[];
}

// One scrap at a time, after the original photo is back. Pauses are longer than the moves.
const idleMotions: readonly IdleMotion[] = [
  {
    id: "floral",
    duration: 1900,
    pauseAfter: 2400,
    keyframes: [
      { transform: "none", offset: 0 },
      { transform: "rotate(-1.15deg) translate3d(0.45%, -0.35%, 0)", offset: 0.38 },
      { transform: "rotate(0.9deg) translate3d(-0.35%, 0.4%, 0)", offset: 0.72 },
      { transform: "none", offset: 1 },
    ],
  },
  {
    id: "stripes",
    duration: 1800,
    pauseAfter: 2600,
    keyframes: [
      { transform: "none", offset: 0 },
      { transform: "rotate(1deg) translate3d(-0.4%, 0.55%, 0)", offset: 0.5 },
      { transform: "none", offset: 1 },
    ],
  },
  {
    id: "orangeBar",
    duration: 2400,
    pauseAfter: 3000,
    keyframes: [
      { transform: "none", offset: 0 },
      { transform: "translate3d(-2.6%, 0, 0)", offset: 0.4 },
      { transform: "translate3d(-2.6%, 0, 0)", offset: 0.58 },
      { transform: "none", offset: 1 },
    ],
  },
  {
    id: "orbitTop",
    duration: 2800,
    pauseAfter: 2200,
    keyframes: [
      { transform: "none", offset: 0 },
      { transform: "translate3d(-1.5%, -1%, 0)", offset: 0.5 },
      { transform: "none", offset: 1 },
    ],
  },
  {
    id: "orbitSide",
    duration: 2800,
    pauseAfter: 2200,
    keyframes: [
      { transform: "none", offset: 0 },
      { transform: "translate3d(1.4%, 0.6%, 0)", offset: 0.5 },
      { transform: "none", offset: 1 },
    ],
  },
  {
    id: "orbitBottom",
    duration: 2800,
    pauseAfter: 2400,
    keyframes: [
      { transform: "none", offset: 0 },
      { transform: "translate3d(-1.2%, 1.3%, 0)", offset: 0.5 },
      { transform: "none", offset: 1 },
    ],
  },
  {
    id: "whiteLine",
    duration: 2600,
    pauseAfter: 3200,
    keyframes: [
      { transform: "none", offset: 0 },
      { transform: "translate3d(1.1%, -0.8%, 0)", offset: 0.5 },
      { transform: "none", offset: 1 },
    ],
  },
];

function wait(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }

    let remaining = ms;
    let timer = 0;
    let started = 0;

    const finish = () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      signal.removeEventListener("abort", finish);
      resolve();
    };

    const arm = () => {
      if (signal.aborted) {
        finish();
        return;
      }
      if (document.hidden) return;
      started = performance.now();
      timer = window.setTimeout(finish, remaining);
    };

    const onVisibility = () => {
      if (document.hidden) {
        remaining -= performance.now() - started;
        window.clearTimeout(timer);
        return;
      }
      arm();
    };

    document.addEventListener("visibilitychange", onVisibility);
    signal.addEventListener("abort", finish);
    arm();
  });
}

function pieceUrl(crop: string, piece: string) {
  const fileName = `${crop}-${piece}.webp`;
  const match = Object.entries(pieceModules).find(([path]) => path.endsWith(`/${fileName}`));
  return match?.[1] ?? "";
}

function pieceStyle(piece: CollagePiece): CSSProperties {
  return {
    "--dx": piece.dx,
    "--dy": piece.dy,
    "--delay": piece.delay,
    "--duration": piece.duration,
    "--assemble": piece.assemble ? "in" : "no",
    "--origin-mobile": piece.origin.mobile,
    "--origin-tablet": piece.origin.tablet,
    "--origin-desktop": piece.origin.desktop,
    "--piece-mobile": `url("${pieceUrl("mobile", piece.id)}")`,
    "--piece-tablet": `url("${pieceUrl("tablet", piece.id)}")`,
    "--piece-desktop": `url("${pieceUrl("desktop", piece.id)}")`,
  } as CSSProperties;
}

export default function Hero() {
  const portraitRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const portrait = portraitRef.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!portrait || reducedMotion.matches || document.documentElement.dataset.collage !== "motion") {
      return;
    }

    const abort = new AbortController();
    let current: Animation | null = null;

    const onVisibility = () => {
      if (!current) return;
      if (document.hidden) current.pause();
      else current.play();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const playMotion = async (motion: IdleMotion) => {
      const piece = portrait.querySelector<HTMLElement>(`[data-piece="${motion.id}"]`);
      if (!piece || abort.signal.aborted) return;
      const mask = getComputedStyle(piece).backgroundImage;
      if (!mask || mask === "none") return;

      portrait.style.setProperty("--idle-mask", mask);
      portrait.dataset.idle = motion.id;
      piece.dataset.living = "on";
      const animation = piece.animate(motion.keyframes, {
        duration: motion.duration,
        easing: "cubic-bezier(0.45, 0, 0.55, 1)",
        fill: "none",
      });
      current = animation;
      if (document.hidden) animation.pause();

      try {
        await animation.finished;
      } catch {
        animation.cancel();
      }

      if (current === animation) current = null;
      delete piece.dataset.living;
      delete portrait.dataset.idle;
      portrait.style.removeProperty("--idle-mask");
    };

    const run = async () => {
      const started = (window as Window & { __collageStart?: number }).__collageStart ?? performance.now();
      const untilSettle = ASSEMBLY_SETTLE_MS + 180 - (performance.now() - started);
      if (untilSettle > 0) await wait(untilSettle, abort.signal);

      let index = 0;
      while (!abort.signal.aborted) {
        if (document.hidden) await wait(400, abort.signal);
        if (abort.signal.aborted) return;
        const motion = idleMotions[index % idleMotions.length];
        await playMotion(motion);
        if (abort.signal.aborted) return;
        await wait(motion.pauseAfter, abort.signal);
        index += 1;
      }
    };

    void run();

    return () => {
      abort.abort();
      current?.cancel();
      document.removeEventListener("visibilitychange", onVisibility);
      delete portrait.dataset.idle;
      portrait.style.removeProperty("--idle-mask");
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

            <div className={styles.pieces} aria-hidden="true">
              {collagePieces.map((piece) => (
                <span
                  key={piece.id}
                  className={styles.piece}
                  data-piece={piece.id}
                  data-assemble={piece.assemble ? "in" : "no"}
                  style={pieceStyle(piece)}
                />
              ))}
            </div>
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
