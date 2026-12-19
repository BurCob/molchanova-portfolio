import { useEffect, useState } from "react";
import Container from "../Container/Container";
import CtaLink from "../CtaLink/CtaLink";
import Icon from "../Icon/Icon";
import styles from "./Header.module.css";

const navLinks = [
  { href: "#projects", label: "Проєкти" },
  { href: "#services", label: "Послуги" },
  { href: "#about", label: "Про мене" },
];

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCompact, setIsCompact] = useState(false);

  const closeMenu = () => setIsMenuOpen(false);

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
      id="top"
      data-compact={isCompact ? "true" : "false"}
      data-menu-open={isMenuOpen ? "true" : "false"}
    >
      <Container className={styles.container}>
        <a
          href="#top"
          className={styles.logo}
          aria-label="На початок сторінки"
          onClick={closeMenu}
        >
          TM.
        </a>

        <button
          type="button"
          className={styles.menuButton}
          onClick={() => setIsMenuOpen((prev) => !prev)}
          aria-label={isMenuOpen ? "Закрити меню" : "Відкрити меню"}
          aria-expanded={isMenuOpen}
          aria-controls="header-navigation"
        >
          <Icon name={isMenuOpen ? "close" : "menu"} size={32} />
        </button>

        <nav
          id="header-navigation"
          aria-label="Основна навігація"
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
            Обговорити проєкт
          </CtaLink>
        </nav>
      </Container>
    </header>
  );
}
