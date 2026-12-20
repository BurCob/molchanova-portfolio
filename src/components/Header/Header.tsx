import { useEffect, useState } from "react";
import { useLocale } from "../../i18n/LocaleContext";
import { handleBackToTop } from "../../lib/scroll";
import Container from "../Container/Container";
import CtaLink from "../CtaLink/CtaLink";
import Icon from "../Icon/Icon";
import LanguageSwitcher from "../LanguageSwitcher/LanguageSwitcher";
import styles from "./Header.module.css";

export default function Header() {
  const { messages } = useLocale();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCompact, setIsCompact] = useState(false);

  const closeMenu = () => setIsMenuOpen(false);

  const navLinks = [
    { href: "#projects", label: messages.header.nav.projects },
    { href: "#services", label: messages.header.nav.services },
    { href: "#about", label: messages.header.nav.about },
  ];

  useEffect(() => {
    const updateCompact = () => {
      setIsCompact(window.scrollY > 16);
    };

    updateCompact();
    window.addEventListener("scroll", updateCompact, { passive: true });
    return () => window.removeEventListener("scroll", updateCompact);
  }, []);

  return (
    <header
      className={styles.header}
      data-compact={isCompact ? "true" : "false"}
      data-menu-open={isMenuOpen ? "true" : "false"}
    >
      <Container className={styles.container}>
        <a
          href="#top"
          className={styles.logo}
          aria-label={messages.header.logoLabel}
          onClick={(event) => {
            closeMenu();
            handleBackToTop(event);
          }}
        >
          TM.
        </a>

        <div className={styles.tools}>
          <LanguageSwitcher className={styles.language} />

          <button
            type="button"
            className={styles.menuButton}
            onClick={() => setIsMenuOpen((prev) => !prev)}
            aria-label={isMenuOpen ? messages.header.closeMenu : messages.header.openMenu}
            aria-expanded={isMenuOpen}
            aria-controls="header-navigation"
          >
            <Icon name={isMenuOpen ? "close" : "menu"} size={32} />
          </button>
        </div>

        <nav
          id="header-navigation"
          aria-label={messages.header.navLabel}
          className={`${styles.navigation} ${
            isMenuOpen ? styles.navigationOpen : ""
          }`}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              closeMenu();
              document
                .querySelector<HTMLButtonElement>(
                  '[aria-controls="header-navigation"]',
                )
                ?.focus();
            }
          }}
        >
          <ul className={styles.navList}>
            {navLinks.map(({ href, label }) => (
              <li key={href}>
                <a
                  href={href}
                  className={styles.navLink}
                  data-label={label}
                  onClick={closeMenu}
                >
                  <span>{label}</span>
                </a>
              </li>
            ))}
          </ul>

          <CtaLink href="#contact" className={styles.cta} onClick={closeMenu}>
            {messages.header.cta}
          </CtaLink>
        </nav>
      </Container>
    </header>
  );
}
