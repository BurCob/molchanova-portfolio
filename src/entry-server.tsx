import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import App from "./App.tsx";
import { LocaleProvider } from "./i18n/LocaleContext.tsx";
import { defaultLocale, type Locale } from "./i18n/types.ts";

export function render(locale: Locale = defaultLocale) {
  return renderToString(
    <StrictMode>
      <LocaleProvider locale={locale}>
        <App />
      </LocaleProvider>
    </StrictMode>,
  );
}
