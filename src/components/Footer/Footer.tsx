import { useLocale } from "../../i18n/LocaleContext";
import { handleBackToTop } from "../../lib/scroll";
import Container from "../Container/Container";
import Icon from "../Icon/Icon";
import type { IconName } from "../Icon/Icon";
import styles from "./Footer.module.css";

const socialLinks: readonly { label: string; href: string; icon: IconName }[] = [
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/tetiana-m/",
    icon: "linkedin",
  },
  {
    label: "Behance",
    href: "https://www.behance.net/tetiana-m",
    icon: "behance",
  },
  {
    label: "Telegram",
    href: "https://t.me/mo1chashaaaa",
    icon: "telegram",
  },
];

export default function Footer() {
  const { messages } = useLocale();

  return (
    <footer className={styles.footer}>
      <Container className={styles.container}>
        <a
          href="#top"
          className={styles.logo}
          aria-label={messages.footer.logoLabel}
          onClick={handleBackToTop}
        >
          TM.
        </a>

        <ul
          className={styles.socials}
          role="list"
          aria-label={messages.footer.socialsLabel}
        >
          {socialLinks.map(({ label, href, icon }) => (
            <li key={icon}>
              <a
                href={href}
                className={styles.socialLink}
                data-platform={icon}
                aria-label={`${label} — ${messages.footer.openInNewTab}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon name={icon} size={26} className={styles.socialIcon} />
              </a>
            </li>
          ))}
        </ul>

        <p className={styles.copyright}>{messages.footer.copyright}</p>

        <a href="#top" className={styles.backToTop} onClick={handleBackToTop}>
          {messages.footer.backToTop} <Icon name="arrow-up" size={21} />
        </a>
      </Container>
    </footer>
  );
}
