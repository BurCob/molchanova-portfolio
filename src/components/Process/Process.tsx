import { useRef } from "react";
import { useLocale } from "../../i18n/LocaleContext";
import { useSectionTextReveal } from "../../hooks/useSectionTextReveal";
import Container from "../Container/Container";
import styles from "./Process.module.css";

export default function Process() {
  const { messages } = useLocale();
  const sectionRef = useRef<HTMLElement>(null);
  useSectionTextReveal(sectionRef, "editorial-steps", "process");

  return (
    <section id="process" aria-labelledby="process-title" ref={sectionRef}>
      <Container className={styles.container}>
        <h2 id="process-title" className={styles.title} data-reveal-heading="">
          {messages.process.title}
        </h2>

        <ol className={styles.phases} role="list">
          {messages.process.phases.map((phase) => (
            <li
              className={styles.phase}
              key={phase.number}
              data-process-phase={phase.number}
              data-reveal-step=""
            >
              <div className={styles.phaseHeader}>
                <div className={styles.numberClip} aria-hidden="true">
                  <span className={styles.number} data-reveal-step-number="">
                    {phase.number}
                  </span>
                </div>
                <div className={styles.rule} aria-hidden="true" />
                <h3 className={styles.phaseTitle} data-reveal-step-title="">
                  {phase.title}
                </h3>
              </div>

              <div className={styles.details}>
                {phase.details.map((detail, index) => (
                  <div className={styles.detail} key={`${phase.number}-${index}`}>
                    <h4 className={styles.detailTitle} data-reveal-step-title="">
                      {detail.title}
                    </h4>
                    <p className={styles.description} data-reveal-step-copy="">
                      {detail.description}
                    </p>
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
