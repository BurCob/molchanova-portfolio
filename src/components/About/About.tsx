import { useLocale } from "../../i18n/LocaleContext";
import Container from "../Container/Container";
import Icon from "../Icon/Icon";
import portrait from "../../assets/images/about/portrait.webp";
import portrait2x from "../../assets/images/about/portrait@2x.webp";
import styles from "./About.module.css";

const links = [
  {
    label: "View CV",
    href: "https://drive.google.com/file/d/1L6LR_o4--l8FTn_dBJDImRNJ08MwYDag/view?usp=sharing",
  },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/tetiana-m/" },
  { label: "Behance", href: "https://www.behance.net/tetiana-m" },
];

export default function About() {
  const { messages } = useLocale();

  return (
    <section id="about" aria-labelledby="about-title">
      <Container className={styles.container}>
        <div className={styles.copy}>
          <div className={styles.intro}>
            <div>
              <h2 id="about-title" className={styles.title}>
                {messages.about.title}
              </h2>
              <p className={styles.subtitle}>{messages.about.subtitle}</p>
            </div>
            <div className={styles.description}>
              <p>{messages.about.greeting}</p>
              <p>{messages.about.bio}</p>
            </div>
          </div>
          <p className={styles.goal}>{messages.about.goal}</p>
          <ul
            className={styles.links}
            role="list"
            aria-label={messages.about.linksLabel}
          >
            {links.map(({ label, href }) => (
              <li key={label}>
                <a href={href} className={styles.link}>
                  {label}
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
          <h3 className={styles.principlesTitle}>
            {messages.about.principlesTitle}
          </h3>
          <ul className={styles.principlesList} role="list">
            {messages.about.principles.map(({ title, description }, index) => (
              <li className={styles.principle} key={index}>
                <h4 className={styles.principleTitle}>{title}</h4>
                <p>{description}</p>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </section>
  );
}
