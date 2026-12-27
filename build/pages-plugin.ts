import { existsSync, readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Plugin } from 'vite'
import { parseSiteUrl, renderPages } from './pages.ts'

/**
 * 주소마다 HTML 을 내보내고(빌드), `vite preview` 가 Cloudflare Pages 처럼 주소를 풀게 한다.
 * pwa 플러그인보다 앞에 둔다 — 여기서 낸 HTML 이 미리 저장 목록과 버전 해시에 들어가야 한다.
 */
export function pages(): Plugin[] {
  let siteUrl: string | undefined
  return [
    {
      name: 'arca-pages',
      apply: 'build',
      enforce: 'post',
      configResolved(config) {
        siteUrl = parseSiteUrl(process.env.SITE_URL)
        if (!siteUrl) config.logger.warn('SITE_URL 이 없어 canonical·og:url·og:image·sitemap.xml 없이 빌드합니다')
      },
      generateBundle: {
        order: 'post',
        handler(_options, bundle) {
          const index = bundle['index.html']
          if (index?.type !== 'asset') throw new Error('번들에 index.html 이 없습니다')
          const rendered = renderPages(String(index.source), siteUrl)
          index.source = rendered['index.html']
          for (const [fileName, source] of Object.entries(rendered))
            if (fileName !== 'index.html') this.emitFile({ type: 'asset', fileName, source })
        },
      },
    },
    { name: 'arca-pages-preview', configurePreviewServer: (server) => void server.middlewares.use(pagesRouting(resolve(server.config.root, server.config.build.outDir))) },
  ]
}

type Req = { url?: string; method?: string }
type Res = { statusCode: number; setHeader(name: string, value: string): void; end(body?: string | Buffer): void }

/**
 * Cloudflare Pages 의 정적 주소 규칙: `x.html` 은 `/x` 로 주고 `/x.html`·`/x/` 는 `/x` 로 넘긴다. 없는 주소는
 * 404.html 을 상태 404 로. `_headers`·`_redirects` 는 설정 파일이라 주지 않는다.
 */
export function pagesRouting(outDir: string) {
  const isFile = (path: string) => {
    const full = join(outDir, path)
    return full.startsWith(outDir) && existsSync(full) && statSync(full).isFile()
  }
  return (req: Req, res: Res, next: () => void) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next()
    const url = new URL(req.url ?? '/', 'http://localhost')
    const path = decodeURIComponent(url.pathname)
    const redirect = (to: string) => {
      res.statusCode = 308
      res.setHeader('Location', to + url.search)
      res.end()
    }
    const notFound = () => {
      res.statusCode = 404
      res.setHeader('Content-Type', 'text/html; charset=utf-8')
      res.end(readFileSync(join(outDir, '404.html')))
    }
    if (path === '/_headers' || path === '/_redirects') return notFound()
    if (path === '/') return next()
    if (path.endsWith('.html') && isFile(path)) return redirect(url.pathname.replace(/(\/index)?\.html$/, '') || '/')
    const bare = path.replace(/\/+$/, '')
    if (bare !== path) return isFile(`${bare}.html`) ? redirect(url.pathname.replace(/\/+$/, '')) : notFound()
    if (isFile(path)) return next()
    if (isFile(`${path}.html`)) {
      req.url = `${url.pathname}.html${url.search}`
      return next()
    }
    return notFound()
  }
}
