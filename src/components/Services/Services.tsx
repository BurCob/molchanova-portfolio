import { useEffect, useRef } from "react";
import { useLocale } from "../../i18n/LocaleContext";
import Container from "../Container/Container";
import CtaLink from "../CtaLink/CtaLink";
import styles from "./Services.module.css";

export default function Services() {
  const { messages } = useLocale();
  const sectionRef = useRef<HTMLElement>(null);
  const revealedRows = useRef(new Set<HTMLElement>());

  useEffect(() => {
    const rows = sectionRef.current?.querySelectorAll<HTMLElement>("[data-service]");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    // Visible by default: animation is only a progressive enhancement.
    if (!rows || typeof window.IntersectionObserver !== "function" || reducedMotion.matches) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => entry.target as HTMLElement)
          .sort((a, b) =>
            a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
          );

        visible.forEach((row, index) => {
          row.style.setProperty("--reveal-delay", `${index * 170}ms`);
          row.dataset.reveal = "visible";
          revealedRows.current.add(row);
          observer.unobserve(row);
        });
      },
      { threshold: 0.18, rootMargin: "0px 0px -8% 0px" },
    );

    rows.forEach((row) => {
      if (revealedRows.current.has(row)) return;
      row.dataset.reveal = "pending";
      observer.observe(row);
    });

    const handleMotionChange = () => {
      if (!reducedMotion.matches) return;
      observer.disconnect();
      rows.forEach((row) => {
        delete row.dataset.reveal;
        row.style.removeProperty("--reveal-delay");
        revealedRows.current.add(row);
      });
    };

    reducedMotion.addEventListener("change", handleMotionChange);

    return () => {
      observer.disconnect();
      reducedMotion.removeEventListener("change", handleMotionChange);
      rows.forEach((row) => {
        if (row.dataset.reveal === "pending") {
          delete row.dataset.reveal;
          row.style.removeProperty("--reveal-delay");
        }
      });
    };
  }, []);

  return (
    <section id="services" aria-labelledby="services-title" ref={sectionRef}>
      <Container className={styles.container}>
        <div className={styles.decoration} aria-hidden="true">
          <span>{messages.services.decoration}</span>
        </div>

        <div className={styles.intro}>
          <h2 id="services-title" className={styles.title}>
            {messages.services.titleBefore}
            <em>{messages.services.titleAccent}</em>
          </h2>
          <p className={styles.introText}>{messages.services.intro}</p>
        </div>

        <ol className={styles.list} role="list">
          {messages.services.items.map((service, index) => (
            <li className={styles.service} key={service.id} data-service={service.id}>
              <span className={styles.number} aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className={styles.serviceTitle}>{service.title}</h3>
              <p className={styles.description}>{service.description}</p>
            </li>
          ))}
        </ol>

        <div className={styles.footer}>
          <p className={styles.invitation}>{messages.services.invitation}</p>
          <CtaLink href="#contact" className={styles.cta}>
            {messages.services.cta}
          </CtaLink>
        </div>
      </Container>
    </section>
  );
}
