import { useRef, type RefObject } from "react";
import { useGSAP } from "@gsap/react";
import { useLocale } from "../i18n/LocaleContext";
import {
  hideSectionRevealTargets,
  prefersReducedMotion,
  runPreset,
  type RevealPreset,
} from "../lib/gsapTextReveal";

export function useSectionTextReveal(
  sectionRef: RefObject<HTMLElement | null>,
  preset: RevealPreset,
  sectionId: string,
) {
  const cleanupRef = useRef<(() => void) | undefined>(undefined);
  const { locale } = useLocale();

  useGSAP(
    () => {
      const section = sectionRef.current;
      if (!section || prefersReducedMotion()) {
        if (section) section.dataset.textReveal = "done";
        return;
      }

      hideSectionRevealTargets(section);

      const abort = new AbortController();
      let cancelled = false;
      void runPreset(section, preset, sectionId, abort.signal).then((cleanup) => {
        if (cancelled) {
          cleanup();
          return;
        }
        cleanupRef.current = cleanup;
      });

      return () => {
        cancelled = true;
        abort.abort();
        cleanupRef.current?.();
        cleanupRef.current = undefined;
      };
    },
    { scope: sectionRef, dependencies: [locale], revertOnUpdate: true },
  );
}
