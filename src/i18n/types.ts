export const locales = ["uk", "en"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "uk";

export const localeStorageKey = "molchanova:locale";

export interface ProjectCopy {
  description: string;
  imageAlt: string;
}

export interface ServiceCopy {
  id: string;
  title: string;
  description: string;
}

export interface ProcessDetailCopy {
  title: string;
  description: string;
}

export interface ProcessPhaseCopy {
  number: string;
  title: string;
  details: readonly ProcessDetailCopy[];
}

export interface PrincipleCopy {
  title: string;
  description: string;
}

export interface ProjectTypeCopy {
  id: string;
  label: string;
}

export interface Messages {
  header: {
    logoLabel: string;
    openMenu: string;
    closeMenu: string;
    navLabel: string;
    nav: {
      projects: string;
      services: string;
      about: string;
    };
    cta: string;
  };
  language: {
    label: string;
    uk: string;
    en: string;
    ukShort: string;
    enShort: string;
  };
  hero: {
    portraitAlt: string;
    titleBefore: string;
    titleAccent: string;
    description: string;
    cta: string;
    projectsLink: string;
  };
  projects: {
    title: string;
    description: string;
    openCase: string;
    openCaseHover: string;
    items: {
      "old-lion": ProjectCopy;
      pagefolk: ProjectCopy;
      giftifycorp: ProjectCopy;
      levelup: ProjectCopy;
      "divya-spa": ProjectCopy;
    };
  };
  services: {
    decoration: string;
    titleBefore: string;
    titleAccent: string;
    intro: string;
    invitation: string;
    cta: string;
    items: readonly ServiceCopy[];
  };
  process: {
    title: string;
    phases: readonly ProcessPhaseCopy[];
  };
  about: {
    title: string;
    subtitle: string;
    greeting: string;
    bio: string;
    goal: string;
    linksLabel: string;
    resumeLabel: string;
    portraitAlt: string;
    principlesTitle: string;
    principles: readonly PrincipleCopy[];
  };
  contact: {
    titleBefore: string;
    titleAccent: string;
    description: string;
    contactsLabel: string;
    formTitle: string;
    projectType: string;
    optional: string;
    projectTypes: readonly ProjectTypeCopy[];
    taskLabel: string;
    taskPlaceholder: string;
    attach: string;
    attachedNone: string;
    attachedOne: string;
    attachedMany: string;
    contactLabel: string;
    contactPlaceholder: string;
    contactRequired: string;
    submit: string;
    submitting: string;
    success: string;
    successTitle: string;
    successBody: string;
    successClose: string;
    error: string;
  };
  footer: {
    logoLabel: string;
    socialsLabel: string;
    openInNewTab: string;
    copyright: string;
    backToTop: string;
  };
}

export function isLocale(value: string): value is Locale {
  return locales.includes(value as Locale);
}

export function localeFromPath(pathname: string): Locale {
  return pathname === "/en" || pathname.startsWith("/en/") ? "en" : "uk";
}

export function pathForLocale(locale: Locale): string {
  return locale === "en" ? "/en" : "/";
}
