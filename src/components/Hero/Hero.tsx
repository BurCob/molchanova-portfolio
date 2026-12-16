import type { CSSProperties } from "react";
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
}

// Back to front. Travel is a percentage of the portrait so it scales with the crop.
const collagePieces: readonly CollagePiece[] = [
  { id: "yellow", dx: "-7%", dy: "-6%", delay: "0ms", duration: "1400ms" },
  { id: "burgundy", dx: "8%", dy: "-4%", delay: "80ms", duration: "1500ms" },
  { id: "burgundyBottom", dx: "-2%", dy: "8%", delay: "140ms", duration: "1300ms" },
  { id: "green", dx: "-8%", dy: "3%", delay: "110ms", duration: "1400ms" },
  { id: "stripes", dx: "-5%", dy: "9%", delay: "180ms", duration: "1300ms" },
  { id: "orbitBottom", dx: "-3%", dy: "5%", delay: "240ms", duration: "1200ms" },
  { id: "orbitSide", dx: "6%", dy: "1%", delay: "280ms", duration: "1200ms" },
  { id: "orbitTop", dx: "-4%", dy: "-5%", delay: "200ms", duration: "1300ms" },
  { id: "woman", dx: "0%", dy: "3.5%", delay: "260ms", duration: "1300ms" },
  { id: "orangeBar", dx: "-12%", dy: "0%", delay: "500ms", duration: "1150ms" },
  { id: "orangeRight", dx: "9%", dy: "2%", delay: "580ms", duration: "1100ms" },
  { id: "dotted", dx: "6%", dy: "-5%", delay: "440ms", duration: "1150ms" },
  { id: "floral", dx: "8%", dy: "4%", delay: "540ms", duration: "1200ms" },
  { id: "torn", dx: "1.5%", dy: "6%", delay: "660ms", duration: "1100ms" },
  { id: "whiteLine", dx: "3%", dy: "-2%", delay: "720ms", duration: "1000ms" },
];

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
    "--piece-mobile": `url("${pieceUrl("mobile", piece.id)}")`,
    "--piece-tablet": `url("${pieceUrl("tablet", piece.id)}")`,
    "--piece-desktop": `url("${pieceUrl("desktop", piece.id)}")`,
  } as CSSProperties;
}

export default function Hero() {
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

          <div className={styles.portrait}>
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
