import react from '@vitejs/plugin-react'
import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite'
import {
  jsonLd,
  localeUrl,
  person,
  robotsTxt,
  seoByLocale,
  sitemapXml,
  siteOrigin,
  webManifest,
} from './seo/site.ts'

function seoPlugin(): Plugin {
  const locale = 'uk' as const
  const copy = seoByLocale[locale]

  return {
    name: 'seo',
    transformIndexHtml(html) {
      const origin = siteOrigin()
      const url = localeUrl(locale)
      const image = `${origin}/og.png`
      const tags: HtmlTagDescriptor[] = [
        { tag: 'title', children: copy.title, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'description', content: copy.description }, injectTo: 'head' },
        { tag: 'meta', attrs: { name: 'author', content: person.name }, injectTo: 'head' },
        { tag: 'link', attrs: { rel: 'canonical', href: url }, injectTo: 'head' },
        { tag: 'link', attrs: { rel: 'alternate', hreflang: 'uk', href: `${origin}/` }, injectTo: 'head' },
        { tag: 'link', attrs: { rel: 'alternate', hreflang: 'en', href: `${origin}/en` }, injectTo: 'head' },
        { tag: 'link', attrs: { rel: 'alternate', hreflang: 'x-default', href: `${origin}/` }, injectTo: 'head' },
        { tag: 'link', attrs: { rel: 'manifest', href: '/manifest.webmanifest' }, injectTo: 'head' },
        { tag: 'link', attrs: { rel: 'icon', href: '/favicon.ico', sizes: 'any' }, injectTo: 'head' },
        {
          tag: 'link',
          attrs: {
            rel: 'icon',
            href: '/icons/icon-48.png',
            type: 'image/png',
            sizes: '48x48',
          },
        },
        {
          tag: 'link',
          attrs: {
            rel: 'icon',
            href: '/icons/icon-192.png',
            type: 'image/png',
            sizes: '192x192',
          },
        },
        {
          tag: 'link',
          attrs: {
            rel: 'icon',
            href: '/icons/icon-512.png',
            type: 'image/png',
            sizes: '512x512',
          },
        },
        {
          tag: 'link',
          attrs: {
            rel: 'apple-touch-icon',
            href: '/icons/apple-touch-icon.png',
            sizes: '180x180',
          },
        },
        { tag: 'meta', attrs: { property: 'og:type', content: 'website' } },
        { tag: 'meta', attrs: { property: 'og:url', content: url } },
        { tag: 'meta', attrs: { property: 'og:site_name', content: person.name } },
        { tag: 'meta', attrs: { property: 'og:title', content: copy.title } },
        { tag: 'meta', attrs: { property: 'og:description', content: copy.description } },
        { tag: 'meta', attrs: { property: 'og:locale', content: copy.locale } },
        { tag: 'meta', attrs: { property: 'og:locale:alternate', content: 'en_US' } },
        { tag: 'meta', attrs: { property: 'og:image', content: image } },
        { tag: 'meta', attrs: { property: 'og:image:type', content: 'image/png' } },
        { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
        { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
        { tag: 'meta', attrs: { property: 'og:image:alt', content: copy.ogAlt } },
        { tag: 'meta', attrs: { name: 'twitter:card', content: 'summary_large_image' } },
        { tag: 'meta', attrs: { name: 'twitter:title', content: copy.title } },
        { tag: 'meta', attrs: { name: 'twitter:description', content: copy.description } },
        { tag: 'meta', attrs: { name: 'twitter:image', content: image } },
        { tag: 'meta', attrs: { name: 'twitter:image:alt', content: copy.ogAlt } },
        {
          tag: 'script',
          attrs: { type: 'application/ld+json' },
          children: JSON.stringify(jsonLd(locale)).replaceAll('<', '\\u003c'),
          injectTo: 'head',
        },
      ]

      return {
        html,
        tags: tags.map((tag) => ({ ...tag, injectTo: 'head' as const })),
      }
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: robotsTxt(),
      })
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: sitemapXml(),
      })
      this.emitFile({
        type: 'asset',
        fileName: 'manifest.webmanifest',
        source: JSON.stringify(webManifest()),
      })
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = req.url?.split('?')[0]
        if (url === '/robots.txt') {
          res.setHeader('Content-Type', 'text/plain; charset=utf-8')
          res.end(robotsTxt())
          return
        }
        if (url === '/sitemap.xml') {
          res.setHeader('Content-Type', 'application/xml; charset=utf-8')
          res.end(sitemapXml())
          return
        }
        if (url === '/manifest.webmanifest') {
          res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8')
          res.end(JSON.stringify(webManifest()))
          return
        }
        next()
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = req.url?.split('?')[0]
        if (url === '/en' || url === '/en/') {
          req.url = '/en/index.html'
        }
        next()
      })
    },
  }
}

function contactApiPlugin(): Plugin {
  const attach = (server: {
    middlewares: {
      use: (
        handler: (
          req: { url?: string },
          res: unknown,
          next: () => void,
        ) => void,
      ) => void
    }
  }) => {
    server.middlewares.use((req, res, next) => {
      const url = req.url?.split("?")[0]
      if (url !== "/api/contact") {
        next()
        return
      }

      void import("./api/contact.js")
        .then(({ default: handler }) =>
          handler(
            req as Parameters<typeof handler>[0],
            res as Parameters<typeof handler>[1],
          ),
        )
        .catch(() => {
          const response = res as {
            statusCode: number
            setHeader: (name: string, value: string) => void
            end: (body: string) => void
          }
          response.statusCode = 500
          response.setHeader("Content-Type", "application/json; charset=utf-8")
          response.end(JSON.stringify({ ok: false }))
        })
    })
  }

  return {
    name: "contact-api",
    configureServer: attach,
    configurePreviewServer: attach,
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), seoPlugin(), contactApiPlugin()],
})
