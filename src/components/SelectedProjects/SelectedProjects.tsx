import { useRef } from "react";
import { useLocale } from "../../i18n/LocaleContext";
import { useSectionTextReveal } from "../../hooks/useSectionTextReveal";
import Container from "../Container/Container";
import ProjectCard from "../ProjectCard/ProjectCard";
import { projects } from "../../data/projects";
import styles from "./SelectedProjects.module.css";

export default function SelectedProjects() {
  const { messages } = useLocale();
  const sectionRef = useRef<HTMLElement>(null);
  useSectionTextReveal(sectionRef, "editorial-words", "projects");

  return (
    <section id="projects" aria-labelledby="projects-title" ref={sectionRef}>
      <Container className={styles.container}>
        <div className={styles.intro}>
          <h2 id="projects-title" className={styles.title} data-reveal-heading="">
            {messages.projects.title}
          </h2>
          <p className={styles.description} data-reveal-copy="">
            {messages.projects.description}
          </p>
        </div>
        <ul className={styles.list}>
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </ul>
      </Container>
    </section>
  );
}
