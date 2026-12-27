import { describe, expect, it } from 'vitest'
import { absolutize, addedBytes, formatMB, packView, parseSelected, planPacks, type PackManifest } from './offline'

const MB = 1024 * 1024

// 실제 빌드와 같은 모양: pdf-lib 은 PDF 합치기·사진 → PDF 가, heic-to 는 사진 → PDF·HEIC → JPG 가 함께 쓴다
const manifest: PackManifest = {
  version: 'v1',
  files: {
    'pdf-lib.js': 0.4 * MB,
    'pdfjs.js': 0.4 * MB,
    'pdf.worker.mjs': 1.2 * MB,
    'heic-to.js': 3 * MB,
  },
  tools: {
    'pdf-merge': ['pdf-lib.js', 'pdfjs.js', 'pdf.worker.mjs'],
    'photos-to-pdf': ['pdf-lib.js', 'heic-to.js'],
    'heic-to-jpg': ['heic-to.js'],
  },
}

describe('planPacks', () => {
  it('처음 받을 때: 고른 도구의 파일을 모두 받는다', () => {
    const plan = planPacks(manifest, ['pdf-merge'], [])
    expect(plan.fetch).toEqual(['pdf-lib.js', 'pdfjs.js', 'pdf.worker.mjs'])
    expect(plan.keep).toEqual([])
    expect(plan.remove).toEqual([])
  })

  it('함께 쓰는 파일은 한 번만 받고, 이미 있으면 받지 않는다', () => {
    const plan = planPacks(manifest, ['pdf-merge', 'photos-to-pdf'], ['pdf-lib.js', 'pdfjs.js', 'pdf.worker.mjs'])
    expect(plan.fetch).toEqual(['heic-to.js'])
    expect(plan.keep).toEqual(['pdf-lib.js', 'pdfjs.js', 'pdf.worker.mjs'])
  })

  it('사진 → PDF 를 지워도 PDF 합치기가 쓰는 pdf-lib 은 남고, HEIC → JPG 가 쓰는 heic-to 도 남는다', () => {
    const all = Object.keys(manifest.files)
    const plan = planPacks(manifest, ['pdf-merge', 'heic-to-jpg'], all)
    expect(plan.remove).toEqual([])
    expect(plan.keep.sort()).toEqual(all.sort())
  })

  it('heic-to 를 쓰는 도구가 하나도 안 남으면 그때 지운다', () => {
    const all = Object.keys(manifest.files)
    const plan = planPacks(manifest, ['pdf-merge'], all)
    expect(plan.remove).toEqual(['heic-to.js'])
  })

  it('아무것도 고르지 않으면 저장된 것을 모두 지운다', () => {
    expect(planPacks(manifest, [], ['pdf-lib.js', 'heic-to.js']).remove).toEqual(['pdf-lib.js', 'heic-to.js'])
  })

  it('목록에 없는 도구 id 는 무시한다(예전 빌드에만 있던 도구 등)', () => {
    const plan = planPacks(manifest, ['gone-tool', 'heic-to-jpg', 'heic-to-jpg'], [])
    expect(plan.tools).toEqual(['heic-to-jpg'])
    expect(plan.fetch).toEqual(['heic-to.js'])
  })

  it('새 빌드로 이름이 바뀐 옛 파일은 지우고 새 파일을 받는다', () => {
    const plan = planPacks(manifest, ['heic-to-jpg'], ['heic-to-OLDHASH.js'])
    expect(plan.remove).toEqual(['heic-to-OLDHASH.js'])
    expect(plan.fetch).toEqual(['heic-to.js'])
  })
})

describe('용량', () => {
  it('더 받게 될 양은 이미 있는 파일을 뺀다', () => {
    expect(addedBytes(manifest, ['photos-to-pdf'], new Set())).toBe(3.4 * MB)
    expect(addedBytes(manifest, ['photos-to-pdf'], new Set(['pdf-lib.js']))).toBe(3 * MB)
    // 모두 받기: 함께 쓰는 파일을 두 번 세지 않는다
    expect(addedBytes(manifest, Object.keys(manifest.tools), new Set())).toBe(5 * MB)
  })

  it('MB 로 소수 한 자리. 0 이 아닌데 아주 작으면 0.1 MB 로 올린다', () => {
    expect(formatMB(0)).toBe('0 MB')
    expect(formatMB(3151965)).toBe('3.0 MB')
    expect(formatMB(1264342)).toBe('1.2 MB')
    expect(formatMB(2.06 * MB)).toBe('2.1 MB')
    expect(formatMB(1000)).toBe('0.1 MB')
  })
})

describe('packView', () => {
  const base = { selected: [] as string[], stored: new Set<string>(), loading: {}, busy: false }

  it('고르지 않은 도구는 받지 않음. 함께 쓰는 파일이 있으면 더 받을 양이 줄어 보인다', () => {
    const v = packView(manifest, 'photos-to-pdf', { ...base, stored: new Set(['pdf-lib.js']) })
    expect(v).toMatchObject({ status: 'none', fullBytes: 3.4 * MB, addBytes: 3 * MB })
  })

  it('받는 중에는 받은 파일과 받고 있는 바이트로 비율을 낸다', () => {
    const v = packView(manifest, 'pdf-merge', {
      selected: ['pdf-merge'],
      stored: new Set(['pdf-lib.js']),
      loading: { 'pdfjs.js': 0.2 * MB },
      busy: true,
    })
    expect(v.status).toBe('loading')
    expect(v.percent).toBe(30) // (0.4 + 0.2) / 2.0
  })

  it('다 있으면 저장됨, 받다 멈췄으면 덜 받음', () => {
    const all = new Set(Object.keys(manifest.files))
    expect(packView(manifest, 'heic-to-jpg', { ...base, selected: ['heic-to-jpg'], stored: all }).status).toBe('stored')
    expect(packView(manifest, 'heic-to-jpg', { ...base, selected: ['heic-to-jpg'] }).status).toBe('partial')
  })
})

describe('저장된 선택·경로', () => {
  it('깨진 값은 빈 선택으로 본다', () => {
    expect(parseSelected(null)).toEqual([])
    expect(parseSelected('{')).toEqual([])
    expect(parseSelected('"pdf-merge"')).toEqual([])
    expect(parseSelected('["pdf-merge", 3]')).toEqual(['pdf-merge'])
  })

  it('목록의 경로를 캐시 키와 같은 절대 URL 로 바꾼다(하위 경로 배포도)', () => {
    const m = absolutize({ version: 'v', files: { 'assets/a.js': 1 }, tools: { t: ['assets/a.js'] } }, 'https://x.dev/arca/')
    expect(m.files).toEqual({ 'https://x.dev/arca/assets/a.js': 1 })
    expect(m.tools.t).toEqual(['https://x.dev/arca/assets/a.js'])
  })
})
