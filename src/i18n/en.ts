import type { Messages } from "./types";

export const en: Messages = {
  header: {
    logoLabel: "Back to top of the page",
    openMenu: "Open menu",
    closeMenu: "Close menu",
    navLabel: "Main navigation",
    nav: {
      projects: "Projects",
      services: "Services",
      about: "About",
    },
    cta: "Discuss a project",
  },
  language: {
    label: "Language",
    uk: "Ukrainian",
    en: "English",
    ukShort: "UA",
    enShort: "EN",
  },
  hero: {
    portraitAlt:
      "Portrait of designer Tetiana Molchanova in an artistic collage",
    titleBefore: "Your idea deserves a ",
    titleAccent: "distinctive design",
    description:
      "I design websites, landing pages, and app interfaces, pairing a distinctive aesthetic with thoughtful logic and ease of use.",
    cta: "Discuss a project",
    projectsLink: "View projects",
  },
  projects: {
    title: "Selected projects",
    description:
      "From first ideas to considered interfaces. A selection of projects where creativity, logic, and attention to detail come together.",
    openCase: "Open the case study in a new tab",
    openCaseHover: "Open case",
    items: {
      "old-lion": {
        description: "Community landing page",
        imageAlt:
          "Old Lion Community landing page with mobile screens and a lion illustration",
      },
      pagefolk: {
        description: "Mobile app",
        imageAlt: "Screens from the PageFolk book community mobile app",
      },
      giftifycorp: {
        description: "Corporate web service",
        imageAlt: "Interfaces for the GiftifyCorp corporate gifting platform",
      },
      levelup: {
        description: "Educational interactive",
        imageAlt:
          "LevelUP probability interactive with colourful balls",
      },
      "divya-spa": {
        description: "Website redesign",
        imageAlt: "Divya Spa website redesign with spa interior photography",
      },
    },
  },
  services: {
    decoration: "SERVICES",
    titleBefore: "How I can ",
    titleAccent: "help",
    intro:
      "I help turn ideas into clear, usable, and distinctive digital products — from the first concept to a finished interface.",
    invitation:
      "Tell me about your project or send a brief. Together we can decide where to start.",
    cta: "Discuss a project",
    items: [
      {
        id: "landing-pages",
        title: "Landing pages",
        description:
          "I design landing pages with a considered structure, a distinctive visual voice, and clear calls to action.",
      },
      {
        id: "websites",
        title: "Websites",
        description:
          "I design multi-page websites for businesses and brands, with logical navigation, a cohesive style, and responsive interfaces.",
      },
      {
        id: "platforms",
        title: "Web services and platforms",
        description:
          "I design account areas, dashboards, and digital platforms with thoughtful user flows and a clear structure.",
      },
      {
        id: "mobile-apps",
        title: "Mobile apps",
        description:
          "I create comfortable mobile interfaces, from user flows and prototypes through to a cohesive visual design.",
      },
      {
        id: "redesign",
        title: "Interface redesign",
        description:
          "I rethink existing interfaces, improving structure, navigation, and visual style while keeping the core functionality intact.",
      },
    ],
  },
  process: {
    title: "How I work",
    phases: [
      {
        number: "01",
        title: "Discovery",
        details: [
          {
            title: "Intro call and brief",
            description:
              "We discuss the idea, project goals, and the result you want. If there is a brief, I study it and clarify the details. Together we define the scope.",
          },
          {
            title: "Research and analysis",
            description:
              "I study the audience, competitors, and references, then look for solutions that match the project goals.",
          },
        ],
      },
      {
        number: "02",
        title: "Creation",
        details: [
          {
            title: "Structure and prototype",
            description:
              "I map the user flows and page structure, then build a prototype for review.",
          },
          {
            title: "Visual design",
            description:
              "I develop the visual style, components, and final screens, including responsive versions.",
          },
        ],
      },
      {
        number: "03",
        title: "Handover",
        details: [
          {
            title: "Finalisation and delivery",
            description:
              "We review the result, I make the agreed revisions, and I prepare the design files for development.",
          },
        ],
      },
    ],
  },
  about: {
    title: "About me",
    subtitle: "A little more than design",
    greeting: "Hi, I’m Tetiana Molchanova, a UI/UX designer.",
    bio: "What I love most in design is searching for ideas and unexpected visual solutions. I enjoy turning them into cohesive interfaces, where a distinctive aesthetic is backed by thoughtful logic.",
    goal: "My goal is to create digital products that feel good to use and that people want to return to.",
    linksLabel: "Professional links",
    resumeLabel: "View CV",
    portraitAlt: "Black-and-white portrait of Tetiana Molchanova",
    principlesTitle: "My principles",
    principles: [
      {
        title: "Creativity with purpose",
        description:
          "I look for a balance between aesthetics, bold ideas, and functionality.",
      },
      {
        title: "Persistence",
        description:
          "I do not stop at the first solution if a better one is still possible.",
      },
      {
        title: "Open dialogue",
        description: "I value constructive feedback and collaboration.",
      },
      {
        title: "Continuous growth",
        description:
          "Every project is a chance to learn something new and become better at the craft.",
      },
    ],
  },
  contact: {
    titleBefore: "Have an idea or a ready brief?",
    titleAccent: "Let’s talk.",
    description:
      "Even if the idea is still taking shape, write to me. If you already have a brief, attach it in the form.",
    contactsLabel: "Contacts",
    formTitle: "Let’s get acquainted",
    projectType: "Project type",
    optional: "optional",
    projectTypes: [
      { id: "landing", label: "Landing page" },
      { id: "website", label: "Website" },
      { id: "service", label: "Web service" },
      { id: "mobile", label: "Mobile app" },
      { id: "redesign", label: "Redesign" },
      { id: "other", label: "Other" },
    ],
    taskLabel: "A short note on the task",
    taskPlaceholder: "Describe the task or paste a link to the brief",
    attach: "Attach a brief or files",
    attachedNone: "No files selected",
    attachedOne: "1 file selected",
    attachedMany: "{count} files selected",
    contactLabel: "How can I reach you?",
    contactPlaceholder: "Email or Telegram @username",
    contactRequired: "Please add an email or Telegram handle so I can reply.",
    submit: "Send request",
    submitting: "Sending…",
    success: "Thank you! Request received",
    successTitle: "Thank you! Request received",
    successBody:
      "I will review your request and reply soon. If it is easier, you can also write to me by email or Telegram.",
    successClose: "Close",
    error:
      "The form could not be sent. Please write to me by email or Telegram.",
  },
  footer: {
    logoLabel: "Back to top of the page",
    socialsLabel: "Social links",
    openInNewTab: "open in a new tab",
    copyright: "© 2026 Tetiana Molchanova",
    backToTop: "Back to top",
  },
};
