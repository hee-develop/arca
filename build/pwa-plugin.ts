import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { planPwa, type BundleFile } from './pwa-plan.ts'

/**
 * 손으로 쓴 서비스 워커를 빌드 때 만들어 내는 작은 플러그인. vite-plugin-pwa(workbox)를 쓰지 않는 이유:
 * 도구별로 골라 받는 "오프라인 팩"은 어차피 직접 짜야 하고, 그 김에 캐시 규칙 전체를 한눈에 보이게 두려는 것이다.
 *
 * 내보내는 것
 * - sw.js: build/sw.template.js 에 미리 저장할 목록과 버전을 채운 것
 * - offline-packs.json: 도구별로 골라 받는 무거운 파일 목록(페이지의 오프라인 화면이 읽는다)
 *
 * 빌드에서만 돈다. `npm run dev` 에는 서비스 워커도 offline-packs.json 도 없다.
 */

/** 이보다 크고 껍데기에 정적으로 묶이지 않은 파일은 미리 받지 않는다(PDF·이미지 디코더 같은 큰 라이브러리가 여기 걸린다) */
const HEAVY_BYTES = 150 * 1024

const sha = (text: string | Uint8Array) => createHash('sha256').update(text).digest('hex').slice(0, 12)

function listFiles(dir: string): string[] {
  let names: string[]
  try {
    names = readdirSync(dir)
  } catch {
    return []
  }
  return names.flatMap((name) => {
    if (name.startsWith('.')) return []
    const full = join(dir, name)
    return statSync(full).isDirectory() ? listFiles(full) : [full]
  })
}

export function pwa(): Plugin {
  let publicDir = ''
  const template = readFileSync(fileURLToPath(new URL('./sw.template.js', import.meta.url)), 'utf8')

  return {
    name: 'arca-pwa',
    apply: 'build',
    // index.html 은 Vite 의 html 플러그인이 generateBundle 에서 넣는다. 그 뒤에 돌아야 목록에 들어간다
    enforce: 'post',
    configResolved(config) {
      publicDir = config.publicDir
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const files: BundleFile[] = Object.values(bundle).map((item) =>
          item.type === 'chunk'
            ? {
                fileName: item.fileName,
                kind: 'chunk',
                size: Buffer.byteLength(item.code),
                isEntry: item.isEntry,
                facadeModuleId: item.facadeModuleId,
                imports: item.imports,
                dynamicImports: item.dynamicImports,
                importedCss: [...(item.viteMetadata?.importedCss ?? [])],
                importedAssets: [...(item.viteMetadata?.importedAssets ?? [])],
                code: item.code,
              }
            : {
                fileName: item.fileName,
                kind: 'asset',
                size: typeof item.source === 'string' ? Buffer.byteLength(item.source) : item.source.byteLength,
              },
        )

        const publicPaths = listFiles(publicDir)
        const publicFiles = publicPaths.map((full) => ({
          fileName: relative(publicDir, full).split('\\').join('/'),
          size: statSync(full).size,
        }))

        const plan = planPwa(files, { heavyBytes: HEAVY_BYTES, publicFiles, hash: sha })
        const packsJson = JSON.stringify(plan.packs, null, 2)
        this.emitFile({ type: 'asset', fileName: 'offline-packs.json', source: packsJson })

        // offline-packs.json 도 미리 저장한다. 오프라인일 때도 오프라인 화면이 목록·용량을 보여 줘야 하고,
        // 지금 떠 있는 빌드와 짝이 맞는 목록이어야 하기 때문이다(새 버전은 새로고침해서 넘어갈 때 함께 바뀐다)
        const precache = [...plan.precache, 'offline-packs.json'].sort()

        // 버전은 저장할 파일의 이름과 내용, 서비스 워커 코드 자체로 만든다. 무엇이든 바뀌면 새 sw.js 가 되어 다시 설치된다
        // 미리 저장 목록의 주소 → 번들 파일. 페이지는 확장자 없는 주소로 저장한다
        const bundleItem = (path: string) => bundle[path === './' ? 'index.html' : path] ?? bundle[`${path}.html`]
        const contentOf = (path: string): string | Uint8Array => {
          if (path === 'offline-packs.json') return packsJson
          const item = bundleItem(path)
          if (item) return item.type === 'chunk' ? item.code : item.source
          return readFileSync(join(publicDir, path))
        }
        const version = sha(template + precache.map((p) => `${p}:${sha(contentOf(p))}`).join('\n'))

        const fill = (text: string, placeholder: string, value: string) => {
          // 자리표시가 사라지면(템플릿을 고치다 지우면) 빈 목록으로 조용히 나가지 않게 빌드를 멈춘다
          if (!text.includes(placeholder)) throw new Error(`sw.template.js 에 ${placeholder} 가 없습니다`)
          return text.replace(placeholder, () => value)
        }
        const sw = fill(
          fill(template, "'__VERSION__'", JSON.stringify(version)),
          '/* __PRECACHE__ */ []',
          JSON.stringify(precache, null, 2),
        )
        this.emitFile({ type: 'asset', fileName: 'sw.js', source: sw })

        const kb = (n: number) => `${Math.round(n / 1024)}KB`
        const sizeOf = (p: string) =>
          p === 'offline-packs.json'
            ? packsJson.length
            : (publicFiles.find((f) => f.fileName === p)?.size ?? Buffer.byteLength(contentOf(p)))
        const total = precache.reduce((s, p) => s + sizeOf(p), 0)
        this.info(
          `미리 저장 ${precache.length}개 ${kb(total)} · 골라 받기 ` +
            Object.entries(plan.packs.tools)
              .map(([id, list]) => `${id}(${kb(list.reduce((s, f) => s + plan.packs.files[f], 0))})`)
              .join(' '),
        )
      },
    },
  }
}
