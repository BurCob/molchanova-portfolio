import { useLocale } from "../../i18n/LocaleContext";
import Container from "../Container/Container";
import ProjectCard from "../ProjectCard/ProjectCard";
import { projects } from "../../data/projects";
import styles from "./SelectedProjects.module.css";

export default function SelectedProjects() {
  const { messages } = useLocale();

  return (
    <section id="projects" aria-labelledby="projects-title">
      <Container className={styles.container}>
        <div className={styles.intro}>
          <h2 id="projects-title" className={styles.title}>
            {messages.projects.title}
          </h2>
          <p className={styles.description}>{messages.projects.description}</p>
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
