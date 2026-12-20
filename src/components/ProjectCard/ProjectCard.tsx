import type { CSSProperties } from "react";
import type { Project } from "../../data/projects";
import { useLocale } from "../../i18n/LocaleContext";
import clip from "../../assets/images/projects/binder-clip.webp";
import styles from "./ProjectCard.module.css";

export default function ProjectCard({ project }: { project: Project }) {
  const { messages } = useLocale();
  const copy = messages.projects.items[project.id];
  const style = {
    "--card-angle": `${project.angle}deg`,
    "--clip-angle": `${project.clipAngle}deg`,
    "--mobile-height": `${project.mobileHeight}px`,
    "--desktop-left": `${project.desktop.left}%`,
    "--desktop-top": `${project.desktop.top}px`,
    "--desktop-clip-left": `${(project.desktop.clipLeft / 335 * 100).toFixed(2)}%`,
    "--desktop-clip-top": `${project.desktop.clipTop}px`,
  } as CSSProperties;

  return (
    <li className={styles.item} style={style} data-reveal-card="">
      <a
        className={styles.card}
        href={project.caseUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${project.title} — ${copy.description}. ${messages.projects.openCase}`}
      >
        <div className={styles.media}>
          <img
            className={styles.image}
            src={project.image}
            srcSet={`${project.image} 1x, ${project.image2x} 2x`}
            alt={copy.imageAlt}
            width={289}
            height={226}
            loading="lazy"
            decoding="async"
          />
          <span className={styles.openLabel} aria-hidden="true">
            {messages.projects.openCaseHover}
          </span>
        </div>
        <div className={styles.caption}>
          <h3 className={styles.title} data-reveal-card-title="">
            {project.title}
          </h3>
          <p className={styles.description} data-reveal-card-copy="">
            {copy.description}
          </p>
        </div>
      </a>
      <img
        className={styles.clip}
        src={clip}
        alt=""
        aria-hidden="true"
        width={62}
        height={85}
        loading="lazy"
        decoding="async"
      />
    </li>
  );
}
