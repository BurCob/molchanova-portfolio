import { useEffect, useRef } from "react";
import Container from "../Container/Container";
import styles from "./Process.module.css";

interface Phase {
  number: string;
  title: string;
  details: readonly { title: string; description: string }[];
}

const phases: readonly Phase[] = [
  {
    number: "01",
    title: "Підготовка",
    details: [
      {
        title: "Знайомство та бриф",
        description:
          "Обговорюємо ідею, цілі проєкту та очікуваний результат. Якщо є ТЗ, вивчаю його й уточнюю деталі. Визначаємо обсяг роботи.",
      },
      {
        title: "Дослідження та аналіз",
        description:
          "Вивчаю аудиторію, конкурентів і референси. Шукаю рішення, що відповідатимуть завданням проєкту.",
      },
    ],
  },
  {
    number: "02",
    title: "Створення",
    details: [
      {
        title: "Структура та прототип",
        description:
          "Продумую сценарії взаємодії та структуру сторінок. Створюю прототип для узгодження.",
      },
      {
        title: "Візуальний дизайн",
        description:
          "Розробляю візуальний стиль, компоненти та фінальні екрани. Опрацьовую адаптивні версії.",
      },
    ],
  },
  {
    number: "03",
    title: "Завершення",
    details: [
      {
        title: "Фіналізація та передача",
        description:
          "Узгоджуємо результат, вношу необхідні правки та готую дизайн-макети до передачі в розробку.",
      },
    ],
  },
];

export default function Process() {
  const sectionRef = useRef<HTMLElement>(null);
  const revealedPhases = useRef(new Set<HTMLElement>());

  useEffect(() => {
    const phases = sectionRef.current?.querySelectorAll<HTMLElement>("[data-process-phase]");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

    // Visible by default: animation is only a progressive enhancement.
    if (!phases || typeof window.IntersectionObserver !== "function" || reducedMotion.matches) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          const phase = entry.target as HTMLElement;
          phase.dataset.reveal = "visible";
          revealedPhases.current.add(phase);
          observer.unobserve(phase);
        });
      },
      { threshold: 0.12 },
    );

    phases.forEach((phase) => {
      if (revealedPhases.current.has(phase)) return;
      phase.dataset.reveal = "pending";
      observer.observe(phase);
    });

    const handleMotionChange = () => {
      if (!reducedMotion.matches) return;
      observer.disconnect();
      phases.forEach((phase) => {
        delete phase.dataset.reveal;
        revealedPhases.current.add(phase);
      });
    };

    reducedMotion.addEventListener("change", handleMotionChange);

    return () => {
      observer.disconnect();
      reducedMotion.removeEventListener("change", handleMotionChange);
      phases.forEach((phase) => {
        if (phase.dataset.reveal === "pending") delete phase.dataset.reveal;
      });
    };
  }, []);

  return (
    <section id="process" aria-labelledby="process-title" ref={sectionRef}>
      <Container className={styles.container}>
        <h2 id="process-title" className={styles.title}>
          Як я працюю
        </h2>

        <ol className={styles.phases} role="list">
          {phases.map((phase) => (
            <li className={styles.phase} key={phase.number} data-process-phase={phase.number}>
              <div className={styles.phaseHeader}>
                <div className={styles.numberClip} aria-hidden="true">
                  <span className={styles.number}>{phase.number}</span>
                </div>
                <div className={styles.rule} aria-hidden="true" />
                <h3 className={styles.phaseTitle}>{phase.title}</h3>
              </div>

              <div className={styles.details}>
                {phase.details.map((detail) => (
                  <div className={styles.detail} key={detail.title}>
                    <h4 className={styles.detailTitle}>{detail.title}</h4>
                    <p className={styles.description}>{detail.description}</p>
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
