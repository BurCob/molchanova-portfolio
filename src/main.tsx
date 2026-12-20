import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { LocaleProvider } from './i18n/LocaleContext.tsx'
import { localeFromPath } from './i18n/types.ts'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('Root element #root was not found')
}

const locale = localeFromPath(window.location.pathname)

const app = (
  <StrictMode>
    <LocaleProvider locale={locale}>
      <App />
    </LocaleProvider>
  </StrictMode>
)

if (rootElement.childElementCount > 0) {
  hydrateRoot(rootElement, app)
} else {
  createRoot(rootElement).render(app)
}
