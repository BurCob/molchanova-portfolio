import { useLocale } from "../../i18n/LocaleContext";
import { locales, type Locale } from "../../i18n/types";
import styles from "./LanguageSwitcher.module.css";

export default function LanguageSwitcher({
  className,
}: {
  className?: string;
}) {
  const { locale, messages, setLocale } = useLocale();
  const labels: Record<Locale, { short: string; full: string }> = {
    uk: { short: messages.language.ukShort, full: messages.language.uk },
    en: { short: messages.language.enShort, full: messages.language.en },
  };

  return (
    <div
      className={[styles.switcher, className].filter(Boolean).join(" ")}
      role="group"
      aria-label={messages.language.label}
    >
      {locales.map((code) => {
        const active = code === locale;
        return (
          <button
            key={code}
            type="button"
            lang={code}
            className={styles.button}
            aria-pressed={active}
            aria-label={labels[code].full}
            onClick={() => setLocale(code)}
          >
            <span aria-hidden="true">{labels[code].short}</span>
          </button>
        );
      })}
    </div>
  );
}
