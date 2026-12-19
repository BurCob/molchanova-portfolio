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

type Entrance = "place" | "slide" | "drop" | "rise" | "draw";

interface CollagePiece {
  id: string;
  dx: string;
  dy: string;
  /** A small tilt for pieces that settle like a scrap of paper. */
  spin: string;
  delay: string;
  duration: string;
  /** False for scraps that are already part of the portrait, so she never arrives with holes. */
  assemble: boolean;
  /** How this piece comes in. Drawn lines use the clip window instead of a slide. */
  motion: Entrance;
  /** Centroid of the artwork, so a sway turns around the scrap rather than the portrait. */
  origin: { mobile: string; tablet: string; desktop: string };
  /** inset(top right bottom left). The line is hidden at `from` and fully shown at `to`. */
  clipFrom?: { mobile: string; tablet: string; desktop: string };
  clipTo?: { mobile: string; tablet: string; desktop: string };
}

// Back to front. Arrival order is the delay, not this paint order.
// Each entrance is its own gesture and has settled before the next one starts.
// Every move stays fully opaque: a fade painted the portrait, and the dotted
// scrap she carries, as a ghost through the burgundy circle.
// The portrait carries the orange bar, floral scrap, dotted triangle, and torn
// ribbon, so those do not arrive again on top.
// Keep ASSEMBLY_SETTLE_MS in step with the hide/settle duration in Hero.module.css.
// The last line lands at 14000ms. The photo returns at 14300ms.
const collagePieces: readonly CollagePiece[] = [
  { id: "yellow", motion: "place", dx: "-64%", dy: "-68%", spin: "-6deg", delay: "0ms", duration: "1200ms", assemble: true, origin: { mobile: "29% 28%", tablet: "35% 27%", desktop: "32% 37%" } },
  { id: "burgundy", motion: "place", dx: "58%", dy: "-66%", spin: "5deg", delay: "1400ms", duration: "1200ms", assemble: true, origin: { mobile: "76% 32%", tablet: "62% 32%", desktop: "77% 40%" } },
  { id: "burgundyBottom", motion: "slide", dx: "-6%", dy: "42%", spin: "0deg", delay: "2800ms", duration: "1100ms", assemble: true, origin: { mobile: "32% 95%", tablet: "35% 85%", desktop: "43% 95%" } },
  { id: "green", motion: "slide", dx: "-50%", dy: "8%", spin: "0deg", delay: "4100ms", duration: "1200ms", assemble: true, origin: { mobile: "18% 60%", tablet: "26% 51%", desktop: "24% 66%" } },
  { id: "stripes", motion: "drop", dx: "-40%", dy: "-18%", spin: "-7deg", delay: "5500ms", duration: "1200ms", assemble: true, origin: { mobile: "12% 81%", tablet: "18% 69%", desktop: "19% 91%" } },
  {
    id: "orbitBottom",
    motion: "draw",
    dx: "0%",
    dy: "0%",
    spin: "0deg",
    delay: "11300ms",
    duration: "1200ms",
    assemble: true,
    origin: { mobile: "44% 72%", tablet: "11% 64%", desktop: "71% 91%" },
    clipFrom: { mobile: "59% 100% 15% 0%", tablet: "50% 99% 0% 1%", desktop: "81% 99% 0% 1%" },
    clipTo: { mobile: "59% 2% 15% 0%", tablet: "50% 72% 0% 1%", desktop: "81% 5% 0% 1%" },
  },
  {
    id: "orbitSide",
    motion: "draw",
    dx: "0%",
    dy: "0%",
    spin: "0deg",
    delay: "10100ms",
    duration: "1000ms",
    assemble: true,
    origin: { mobile: "94% 34%", tablet: "83% 32%", desktop: "91% 43%" },
    clipFrom: { mobile: "25% 0% 75% 86%", tablet: "23% 11% 77% 75%", desktop: "33% 3% 67% 84%" },
    clipTo: { mobile: "25% 0% 57% 86%", tablet: "23% 11% 47% 75%", desktop: "33% 3% 47% 84%" },
  },
  {
    id: "orbitTop",
    motion: "draw",
    dx: "0%",
    dy: "0%",
    spin: "0deg",
    delay: "8700ms",
    duration: "1200ms",
    assemble: true,
    origin: { mobile: "31% 18%", tablet: "32% 17%", desktop: "33% 24%" },
    clipFrom: { mobile: "2% 96% 62% 4%", tablet: "4% 91% 65% 9%", desktop: "7% 90% 53% 10%" },
    clipTo: { mobile: "2% 39% 62% 4%", tablet: "4% 44% 65% 9%", desktop: "7% 38% 53% 10%" },
  },
  { id: "woman", motion: "rise", dx: "0%", dy: "92%", spin: "0deg", delay: "6900ms", duration: "1600ms", assemble: true, origin: { mobile: "49% 67%", tablet: "57% 70%", desktop: "52% 68%" } },
  { id: "orangeBar", motion: "slide", dx: "0%", dy: "0%", spin: "0deg", delay: "0ms", duration: "1ms", assemble: false, origin: { mobile: "25% 46%", tablet: "34% 45%", desktop: "31% 50%" } },
  { id: "orangeRight", motion: "slide", dx: "0%", dy: "0%", spin: "0deg", delay: "0ms", duration: "1ms", assemble: false, origin: { mobile: "81% 50%", tablet: "78% 53%", desktop: "80% 58%" } },
  { id: "dotted", motion: "slide", dx: "0%", dy: "0%", spin: "0deg", delay: "0ms", duration: "1ms", assemble: false, origin: { mobile: "65% 47%", tablet: "73% 51%", desktop: "64% 48%" } },
  { id: "floral", motion: "slide", dx: "0%", dy: "0%", spin: "0deg", delay: "0ms", duration: "1ms", assemble: false, origin: { mobile: "81% 59%", tablet: "88% 63%", desktop: "78% 61%" } },
  { id: "torn", motion: "slide", dx: "0%", dy: "0%", spin: "0deg", delay: "0ms", duration: "1ms", assemble: false, origin: { mobile: "58% 73%", tablet: "68% 74%", desktop: "58% 76%" } },
  {
    id: "whiteLine",
    motion: "draw",
    dx: "0%",
    dy: "0%",
    spin: "0deg",
    delay: "12700ms",
    duration: "1300ms",
    assemble: true,
    origin: { mobile: "66% 48%", tablet: "37% 60%", desktop: "55% 53%" },
    clipFrom: { mobile: "25% 86% 23% 14%", tablet: "23% 93% 10% 7%", desktop: "33% 83% 18% 17%" },
    clipTo: { mobile: "25% 6% 23% 14%", tablet: "23% 16% 10% 7%", desktop: "33% 8% 18% 17%" },
  },
];

const ASSEMBLY_SETTLE_MS = 14300;

interface IdleMotion {
  id: string;
  duration: number;
  pauseAfter: number;
  keyframes: Keyframe[];
}

// One scrap at a time, after the original photo is back. Pauses are longer than the moves.
// The orange bar, the thin lines, and the striped semicircle stay still. The face
// shows through the gel, a moved line leaves a second line in the hair, and the
// torn edge of the stripes sits on a soft blend, so moving it leaves a pale rim.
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
  const hidden = { mobile: "0% 0% 0% 0%", tablet: "0% 0% 0% 0%", desktop: "0% 0% 0% 0%" };
  const clipFrom = piece.clipFrom ?? hidden;
  const clipTo = piece.clipTo ?? hidden;
  return {
    "--dx": piece.dx,
    "--dy": piece.dy,
    "--spin": piece.spin,
    "--delay": piece.delay,
    "--duration": piece.duration,
    "--assemble": piece.assemble ? "in" : "no",
    "--origin-mobile": piece.origin.mobile,
    "--origin-tablet": piece.origin.tablet,
    "--origin-desktop": piece.origin.desktop,
    "--clip-from-mobile": clipFrom.mobile,
    "--clip-from-tablet": clipFrom.tablet,
    "--clip-from-desktop": clipFrom.desktop,
    "--clip-to-mobile": clipTo.mobile,
    "--clip-to-tablet": clipTo.tablet,
    "--clip-to-desktop": clipTo.desktop,
    "--piece-mobile": `url("${pieceUrl("mobile", piece.id)}")`,
    "--piece-tablet": `url("${pieceUrl("tablet", piece.id)}")`,
    "--piece-desktop": `url("${pieceUrl("desktop", piece.id)}")`,
    "--ground-mobile": `url("${pieceUrl("mobile", `ground-${piece.id}`)}")`,
    "--ground-tablet": `url("${pieceUrl("tablet", `ground-${piece.id}`)}")`,
    "--ground-desktop": `url("${pieceUrl("desktop", `ground-${piece.id}`)}")`,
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
      const ground = piece.style.getPropertyValue("--ground-desktop");
      if (!ground || ground.includes('url("")')) return;

      for (const crop of ["mobile", "tablet", "desktop"]) {
        portrait.style.setProperty(`--ground-${crop}`, piece.style.getPropertyValue(`--ground-${crop}`));
      }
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
      for (const crop of ["mobile", "tablet", "desktop"]) {
        portrait.style.removeProperty(`--ground-${crop}`);
      }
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
      for (const crop of ["mobile", "tablet", "desktop"]) {
        portrait.style.removeProperty(`--ground-${crop}`);
      }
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
            <div className={styles.ground} aria-hidden="true" />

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
                  data-motion={piece.motion}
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
