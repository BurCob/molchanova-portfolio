import { useRef } from "react";
import { useLocale } from "../../i18n/LocaleContext";
import { useSectionTextReveal } from "../../hooks/useSectionTextReveal";
import Container from "../Container/Container";
import Icon from "../Icon/Icon";
import portrait from "../../assets/images/about/portrait.webp";
import portrait2x from "../../assets/images/about/portrait@2x.webp";
import styles from "./About.module.css";

const links = [
  {
    id: "resume",
    href: "https://drive.google.com/file/d/1L6LR_o4--l8FTn_dBJDImRNJ08MwYDag/view?usp=sharing",
  },
  { id: "linkedin", href: "https://www.linkedin.com/in/tetiana-m/" },
  { id: "behance", href: "https://www.behance.net/tetiana-m" },
] as const;

export default function About() {
  const { messages } = useLocale();
  const sectionRef = useRef<HTMLElement>(null);
  useSectionTextReveal(sectionRef, "editorial-ink", "about");

  const linkLabels = {
    resume: messages.about.resumeLabel,
    linkedin: "LinkedIn",
    behance: "Behance",
  } as const;

  return (
    <section id="about" aria-labelledby="about-title" ref={sectionRef}>
      <Container className={styles.container}>
        <div className={styles.copy}>
          <div className={styles.intro}>
            <div>
              <h2 id="about-title" className={styles.title} data-reveal-ink="">
                {messages.about.title}
              </h2>
              <p className={styles.subtitle} data-reveal-ink="">
                {messages.about.subtitle}
              </p>
            </div>
            <div className={styles.description}>
              <p data-reveal-ink="">{messages.about.greeting}</p>
              <p data-reveal-ink="">{messages.about.bio}</p>
            </div>
          </div>
          <p className={styles.goal} data-reveal-ink="">
            {messages.about.goal}
          </p>
          <ul
            className={styles.links}
            role="list"
            aria-label={messages.about.linksLabel}
          >
            {links.map(({ id, href }) => (
              <li key={id}>
                <a
                  href={href}
                  className={styles.link}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {linkLabels[id]}
                  <Icon
                    name="arrow-up-right"
                    className={styles.linkIcon}
                    size={21}
                  />
                </a>
              </li>
            ))}
          </ul>
        </div>

        <img
          className={styles.portrait}
          src={portrait}
          srcSet={`${portrait} 1x, ${portrait2x} 2x`}
          alt={messages.about.portraitAlt}
          width={414}
          height={549}
          loading="lazy"
          decoding="async"
        />

        <div className={styles.principles}>
          <h3 className={styles.principlesTitle} data-reveal-ink="">
            {messages.about.principlesTitle}
          </h3>
          <ul className={styles.principlesList} role="list">
            {messages.about.principles.map(({ title, description }, index) => (
              <li className={styles.principle} key={index}>
                <h4 className={styles.principleTitle} data-reveal-ink="">
                  {title}
                </h4>
                <p data-reveal-ink="">{description}</p>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
