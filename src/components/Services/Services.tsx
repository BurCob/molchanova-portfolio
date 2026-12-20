import { useRef } from "react";
import { useLocale } from "../../i18n/LocaleContext";
import { useSectionTextReveal } from "../../hooks/useSectionTextReveal";
import Container from "../Container/Container";
import CtaLink from "../CtaLink/CtaLink";
import styles from "./Services.module.css";

export default function Services() {
  const { locale, messages } = useLocale();
  const sectionRef = useRef<HTMLElement>(null);
  useSectionTextReveal(sectionRef, "editorial-sweep", "services");

  return (
    <section id="services" aria-labelledby="services-title" ref={sectionRef}>
      <Container className={styles.container}>
        <div className={styles.decoration} aria-hidden="true">
          <span data-reveal-kicker="">{messages.services.decoration}</span>
        </div>

        <div className={styles.intro}>
          <h2
            key={`services-title-${locale}`}
            id="services-title"
            className={styles.title}
            data-reveal-heading=""
          >
            {messages.services.titleBefore}
            <em>{messages.services.titleAccent}</em>
          </h2>
          <p className={styles.introText} data-reveal-copy="">
            {messages.services.intro}
          </p>
        </div>

        <ol className={styles.list} role="list">
          {messages.services.items.map((service, index) => (
            <li
              className={styles.service}
              key={service.id}
              data-service={service.id}
              data-reveal-item=""
            >
              <span className={styles.number} aria-hidden="true" data-reveal-index="">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className={styles.serviceTitle} data-reveal-item-title="">
                {service.title}
              </h3>
              <p className={styles.description} data-reveal-item-copy="">
                {service.description}
              </p>
            </li>
          ))}
        </ol>

        <div className={styles.footer}>
          <p className={styles.invitation} data-reveal-note="">
            {messages.services.invitation}
          </p>
          <CtaLink href="#contact" className={styles.cta}>
            {messages.services.cta}
          </CtaLink>
        </div>
      </Container>
    </section>
  );
}
