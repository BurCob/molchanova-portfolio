import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { revertAllTextSplits } from "../lib/gsapTextReveal";
import { getMessages } from "./messages";
import { applyDocumentSeo } from "./seo";
import {
  defaultLocale,
  localeFromPath,
  localeStorageKey,
  pathForLocale,
  type Locale,
  type Messages,
} from "./types";

interface LocaleContextValue {
  locale: Locale;
  messages: Messages;
  setLocale: (locale: Locale) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function rememberLocale(locale: Locale) {
  try {
    localStorage.setItem(localeStorageKey, locale);
  } catch {
    /* The URL remains the source of truth when storage is unavailable. */
  }
}

function visibleSections() {
  return Array.from(
    document.querySelectorAll<HTMLElement>("main section[id], header[id]"),
  ).filter(
    (section) =>
      section.getClientRects().length > 0 &&
      section.getBoundingClientRect().height > 0,
  );
}

function headerHeight() {
  const header = document.querySelector<HTMLElement>("header");
  return header?.getBoundingClientRect().height ?? 0;
}

function currentAnchor() {
  if (window.scrollY < 20) return "#top";

  const line = headerHeight() + 12;
  const sections = visibleSections().filter((section) => section.id !== "top");
  const linked = sections.find(
    (section) => `#${section.id}` === window.location.hash,
  );
  if (linked) {
    const rect = linked.getBoundingClientRect();
    if (rect.top <= line + 48 && rect.bottom > line) return `#${linked.id}`;
  }

  const current =
    sections.find((section) => {
      const rect = section.getBoundingClientRect();
      return rect.top <= line && rect.bottom > line;
    }) ??
    sections.find((section) => section.getBoundingClientRect().bottom > line);

  return current ? `#${current.id}` : window.location.hash;
}

function restoreScroll(hash: string, scrollY: number) {
  const max = Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight,
  );
  const nextY = Math.max(0, Math.min(scrollY, max));
  window.scrollTo({ top: nextY, behavior: "instant" });

  if (!hash || hash === "#top") return;

  const section = document.getElementById(hash.slice(1));
  if (!section) return;

  const rect = section.getBoundingClientRect();
  const line = headerHeight() + 12;
  if (rect.bottom > line && rect.top < window.innerHeight) return;

  const desired =
    section.getBoundingClientRect().top + window.scrollY - headerHeight();
  window.scrollTo({
    top: Math.max(0, Math.min(desired, max)),
    behavior: "instant",
  });
}

export function LocaleProvider({
  locale: initialLocale = defaultLocale,
  children,
}: {
  locale?: Locale;
  children: ReactNode;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const pendingScroll = useRef<{ hash: string; y: number } | null>(null);

  const setLocale = useCallback(
    (next: Locale) => {
      if (next === locale) return;

      const hash = currentAnchor();
      pendingScroll.current = { hash, y: window.scrollY };
      rememberLocale(next);

      const path = pathForLocale(next);
      const url = `${path}${window.location.search}${hash === "#top" ? "" : hash}`;
      window.history.pushState({ locale: next }, "", url);
      applyDocumentSeo(next);
      revertAllTextSplits();
      setLocaleState(next);
    },
    [locale],
  );

  useLayoutEffect(() => {
    const pending = pendingScroll.current;
    if (!pending) return;
    pendingScroll.current = null;
    restoreScroll(pending.hash, pending.y);
  }, [locale]);

  useEffect(() => {
    const syncFromUrl = () => {
      const next = localeFromPath(window.location.pathname);
      revertAllTextSplits();
      setLocaleState(next);
      applyDocumentSeo(next);
    };

    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      messages: getMessages(locale),
      setLocale,
    }),
    [locale, setLocale],
  );

  return (
    <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>
  );
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale must be used within LocaleProvider");
  }
  return context;
}
