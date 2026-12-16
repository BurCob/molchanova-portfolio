import { useEffect, useRef } from "react";
import Container from "../Container/Container";
import CtaLink from "../CtaLink/CtaLink";
import styles from "./Services.module.css";

interface Service {
  id: string;
  title: string;
  description: string;
}

const services: readonly Service[] = [
  {
    id: "landing-pages",
    title: "Лендінги",
    description:
      "Розробляю дизайн посадкових сторінок із продуманою структурою, виразною візуальною подачею та чіткими закликами до дії.",
  },
  {
    id: "websites",
    title: "Вебсайти",
    description:
      "Створюю дизайн багатосторінкових сайтів для бізнесів і брендів із логічною навігацією, цілісним стилем та адаптивними інтерфейсами.",
  },
  {
    id: "platforms",
    title: "Вебсервіси та платформи",
    description:
      "Проєктую інтерфейси особистих кабінетів, дашбордів і цифрових платформ із продуманими сценаріями взаємодії та зрозумілою структурою.",
  },
  {
    id: "mobile-apps",
    title: "Мобільні застосунки",
    description:
      "Створюю зручні мобільні інтерфейси: від користувацьких сценаріїв і прототипів до цілісного візуального дизайну.",
  },
  {
    id: "redesign",
    title: "Редизайн інтерфейсів",
    description:
      "Переосмислюю існуючі інтерфейси, покращуючи їхню структуру, навігацію та візуальний стиль зі збереженням ключової функціональності.",
  },
];

export default function Services() {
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
          <span>ПОСЛУГИ</span>
        </div>

        <div className={styles.intro}>
          <h2 id="services-title" className={styles.title}>
            Чим я можу <em>бути корисною?</em>
          </h2>
          <p className={styles.introText}>
            Допомагаю перетворювати ідеї на зрозумілі, зручні та виразні цифрові
            продукти - від концепції до готового інтерфейсу.
          </p>
        </div>

        <ol className={styles.list} role="list">
          {services.map((service, index) => (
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
          <p className={styles.invitation}>
            Розкажіть про свій проєкт або надішліть ТЗ. Разом визначимо, з чого
            почати
          </p>
          <CtaLink href="#contact" className={styles.cta}>
            Обговорити проєкт
          </CtaLink>
        </div>
      </Container>
    </section>
  );
}
