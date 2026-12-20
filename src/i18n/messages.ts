import { en } from "./en";
import type { Locale, Messages } from "./types";
import { uk } from "./uk";

export const messages: Record<Locale, Messages> = { uk, en };

export function getMessages(locale: Locale): Messages {
  return messages[locale];
}
