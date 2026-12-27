import { describe, expect, it } from 'vitest'
import { planPwa, precachePath, toolIdOf, type BundleFile } from './pwa-plan.ts'

const KB = 1024
const opts = {
  heavyBytes: 150 * KB,
  publicFiles: [
    { fileName: 'favicon.svg', size: 1 * KB },
    { fileName: 'manifest.webmanifest', size: 1 * KB },
  ],
  hash: (s: string) => `h${s.length}`,
}

/*
 * 실제 빌드(Vite 8)의 모양을 줄여 옮긴 가짜 번들.
 * - 도구 청크는 React 를 쓰려고 껍데기(index)를 import 한다 → 거기서 다른 도구로 번지면 안 된다
 * - pdf.js 워커는 `?url` 이라 URL 만 내보내는 작은 청크(pdf.worker.min-wrap.js)가 감싼다
 * - pdf-lib(es)은 PDF 합치기·사진 → PDF 가 함께 쓴다. heic-to 는 shared/image 가 동적으로 부른다
 */
function fakeBundle(): BundleFile[] {
  return [
    { fileName: 'index.html', kind: 'asset', size: 1 * KB },
    {
      fileName: 'assets/index.js',
      kind: 'chunk',
      isEntry: true,
      size: 240 * KB,
      facadeModuleId: '/repo/index.html',
      imports: ['assets/runtime.js'],
      dynamicImports: ['assets/PdfMergeTool.js', 'assets/PhotosToPdfTool.js', 'assets/CharCountTool.js', 'assets/HeicToJpgTool.js'],
      importedCss: ['assets/index.css'],
    },
    { fileName: 'assets/runtime.js', kind: 'chunk', size: 1 * KB },
    { fileName: 'assets/index.css', kind: 'asset', size: 11 * KB },
    {
      fileName: 'assets/PdfMergeTool.js',
      kind: 'chunk',
      size: 10 * KB,
      facadeModuleId: '/repo/src/tools/pdf-merge/PdfMergeTool.tsx',
      imports: ['assets/index.js', 'assets/es.js'],
      dynamicImports: ['assets/pdf.js', 'assets/pdf.worker-wrap.js'],
      importedCss: ['assets/PdfMergeTool.css'],
    },
    { fileName: 'assets/PdfMergeTool.css', kind: 'asset', size: 2 * KB },
    { fileName: 'assets/es.js', kind: 'chunk', size: 420 * KB, facadeModuleId: '/repo/node_modules/pdf-lib/es/index.js' },
    { fileName: 'assets/pdf.js', kind: 'chunk', size: 430 * KB, imports: ['assets/index.js'] },
    {
      fileName: 'assets/pdf.worker-wrap.js',
      kind: 'chunk',
      size: 60,
      importedAssets: ['assets/pdf.worker.min.mjs'],
      code: 'var e=`/assets/pdf.worker.min.mjs`;export{e as default}',
    },
    { fileName: 'assets/pdf.worker.min.mjs', kind: 'asset', size: 1260 * KB },
    {
      fileName: 'assets/PhotosToPdfTool.js',
      kind: 'chunk',
      size: 10 * KB,
      facadeModuleId: '/repo/src/tools/photos-to-pdf/PhotosToPdfTool.tsx',
      imports: ['assets/index.js', 'assets/es.js', 'assets/image.js'],
    },
    {
      fileName: 'assets/HeicToJpgTool.js',
      kind: 'chunk',
      size: 7 * KB,
      facadeModuleId: '/repo/src/tools/heic-to-jpg/HeicToJpgTool.tsx',
      imports: ['assets/index.js', 'assets/image.js'],
      dynamicImports: ['assets/fflate.js'],
    },
    { fileName: 'assets/fflate.js', kind: 'chunk', size: 9 * KB },
    {
      fileName: 'assets/image.js',
      kind: 'chunk',
      size: 1 * KB,
      facadeModuleId: '/repo/src/shared/image.ts',
      dynamicImports: ['assets/heic-to.js'],
    },
    { fileName: 'assets/heic-to.js', kind: 'chunk', size: 3100 * KB },
    {
      fileName: 'assets/CharCountTool.js',
      kind: 'chunk',
      size: 7 * KB,
      facadeModuleId: '/repo/src/tools/char-count/CharCountTool.tsx',
      imports: ['assets/index.js'],
    },
    { fileName: 'assets/index.js.map', kind: 'asset', size: 900 * KB },
  ]
}

describe('planPwa', () => {
  it('도구마다 거기서 닿는 무거운 파일만 묶는다(껍데기를 거쳐 다른 도구로 번지지 않는다)', () => {
    const { packs } = planPwa(fakeBundle(), opts)
    expect(packs.tools).toEqual({
      'heic-to-jpg': ['assets/heic-to.js'],
      'pdf-merge': ['assets/es.js', 'assets/pdf.js', 'assets/pdf.worker.min.mjs'],
      'photos-to-pdf': ['assets/es.js', 'assets/heic-to.js'],
    })
    // 무거운 파일이 없는 도구(char-count)는 목록에 없다
    expect(packs.tools['char-count']).toBeUndefined()
    expect(packs.files).toEqual({
      'assets/es.js': 420 * KB,
      'assets/heic-to.js': 3100 * KB,
      'assets/pdf.js': 430 * KB,
      'assets/pdf.worker.min.mjs': 1260 * KB,
    })
  })

  it('미리 저장 목록: 무거운 파일과 소스맵은 빼고, 가벼운 도구 청크·CSS·public 파일은 모두 넣는다. index.html 은 ./ 로', () => {
    const { precache, heavy } = planPwa(fakeBundle(), opts)
    expect(heavy).toEqual(['assets/es.js', 'assets/heic-to.js', 'assets/pdf.js', 'assets/pdf.worker.min.mjs'])
    expect(precache).toContain('./')
    expect(precache).not.toContain('index.html')
    for (const f of ['assets/index.js', 'assets/CharCountTool.js', 'assets/PdfMergeTool.css', 'assets/fflate.js', 'assets/pdf.worker-wrap.js', 'favicon.svg', 'manifest.webmanifest'])
      expect(precache, f).toContain(f)
    for (const f of [...heavy, 'assets/index.js.map']) expect(precache, f).not.toContain(f)
  })

  it('껍데기가 정적으로 쓰는 파일은 크기와 상관없이 미리 저장한다', () => {
    const { precache, heavy } = planPwa(fakeBundle(), opts)
    expect(precache).toContain('assets/index.js') // 240KB 지만 껍데기다
    expect(heavy).not.toContain('assets/index.js')
  })

  it('`?url` 자산이 메타데이터에 없어도 청크 코드에 적힌 이름으로 잡는다', () => {
    const bundle = fakeBundle().map((f) => (f.fileName === 'assets/pdf.worker-wrap.js' ? { ...f, importedAssets: [] } : f))
    expect(planPwa(bundle, opts).packs.tools['pdf-merge']).toContain('assets/pdf.worker.min.mjs')
  })

  it('파일 목록이 바뀌면 팩 버전도 바뀐다', () => {
    const a = planPwa(fakeBundle(), { ...opts, hash: (s) => s })
    const renamed = fakeBundle().map((f) => (f.fileName === 'assets/heic-to.js' ? { ...f, size: f.size + 1 } : f))
    const b = planPwa(renamed, { ...opts, hash: (s) => s })
    expect(a.packs.version).not.toBe(b.packs.version)
  })
})

describe('페이지와 Cloudflare 설정 파일', () => {
  const excluded = ['_headers', '_redirects', '404.html', 'sitemap.xml', 'robots.txt', 'og.png']
  const bundle: BundleFile[] = [
    ...fakeBundle(),
    ...['tool/salary.html', 'tool/salary/severance.html', 'offline.html', '404.html', 'sitemap.xml', 'robots.txt'].map(
      (fileName): BundleFile => ({ fileName, kind: 'asset', size: 2 * KB }),
    ),
  ]
  const publicFiles = [...opts.publicFiles, ...['_headers', '_redirects', 'og.png'].map((fileName) => ({ fileName, size: KB }))]
  const { precache } = planPwa(bundle, { ...opts, publicFiles })

  // Cloudflare 는 _headers 를 주지 않아, 하나라도 섞이면 서비스 워커의 cache.addAll 이 통째로 실패한다
  it.each(excluded)('%s 는 미리 저장하지 않는다', (name) => {
    expect(precache).not.toContain(name)
    expect(precache).not.toContain(precachePath(name))
  })

  it('페이지 HTML 은 확장자 없는 주소로 저장한다', () => {
    expect(precache).toEqual(expect.arrayContaining(['./', 'tool/salary', 'tool/salary/severance', 'offline']))
    expect(precache.filter((p) => p.endsWith('.html'))).toEqual([])
  })
})

describe('toolIdOf', () => {
  it('도구 폴더 바로 아래 파일만 도구 청크로 본다', () => {
    expect(toolIdOf('/a/src/tools/pdf-merge/PdfMergeTool.tsx')).toBe('pdf-merge')
    expect(toolIdOf('C:\\a\\src\\tools\\qr-code\\QrCodeTool.tsx')).toBe('qr-code')
    expect(toolIdOf('/a/src/tools/pdf-merge/lib/pdf.ts')).toBeNull()
    expect(toolIdOf('/a/src/shared/image.ts')).toBeNull()
    expect(toolIdOf(null)).toBeNull()
  })
})
