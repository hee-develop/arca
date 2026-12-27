import { beforeEach, describe, expect, it } from 'vitest'
import { GROUP_NAME } from '../pages/meta'
import { filterTools, loadPinned, savePinned, togglePinned, type IndexableTool } from './homeState'

const SAMPLE: IndexableTool[] = [
  { id: 'img-shrink', group: 'image', name: '이미지 용량 줄이기', summary: '사진 크기를 가볍게 줄입니다' },
  { id: 'pdf-merge', group: 'pdf', name: 'PDF 합치기', summary: '여러 PDF 문서를 한 파일로 묶습니다' },
  { id: 'timer', group: 'life', name: '집중 타이머', summary: '뽀모도로 집중 카운트다운' },
]

describe('togglePinned', () => {
  it('없으면 뒤에 추가해 고정한 순서를 유지하고, 이미 있으면 뺀다', () => {
    expect(togglePinned([], 'timer')).toEqual(['timer'])
    expect(togglePinned(['timer'], 'pdf-merge')).toEqual(['timer', 'pdf-merge'])
    expect(togglePinned(['timer', 'pdf-merge'], 'timer')).toEqual(['pdf-merge'])
  })
})

describe('filterTools', () => {
  it('카테고리가 all 이고 검색어가 비면 전부를 돌려준다', () => {
    expect(filterTools(SAMPLE, 'all', '', GROUP_NAME)).toEqual(SAMPLE)
  })

  it('카테고리로 거른다', () => {
    expect(filterTools(SAMPLE, 'pdf', '', GROUP_NAME).map((t) => t.id)).toEqual(['pdf-merge'])
  })

  it('이름·설명·그룹명으로 대소문자 없이 검색한다', () => {
    expect(filterTools(SAMPLE, 'all', '타이머', GROUP_NAME).map((t) => t.id)).toEqual(['timer'])
    expect(filterTools(SAMPLE, 'all', 'pdf', GROUP_NAME).map((t) => t.id)).toEqual(['pdf-merge'])
    expect(filterTools(SAMPLE, 'all', '  사진  ', GROUP_NAME).map((t) => t.id)).toEqual(['img-shrink'])
    expect(filterTools(SAMPLE, 'all', '이미지', GROUP_NAME).map((t) => t.id)).toEqual(['img-shrink'])
  })

  it('카테고리와 검색어를 함께 적용한다', () => {
    expect(filterTools(SAMPLE, 'life', 'pdf', GROUP_NAME)).toEqual([])
  })
})

describe('loadPinned / savePinned', () => {
  const mem = new Map<string, string>()

  beforeEach(() => {
    mem.clear()
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => mem.get(k) ?? null,
        setItem: (k: string, v: string) => void mem.set(k, v),
        removeItem: (k: string) => void mem.delete(k),
      },
    })
  })

  it('저장한 목록을 다시 읽고, 비면 키를 지운다', () => {
    expect(loadPinned()).toEqual([])
    savePinned(['timer', 'pdf-merge'])
    expect(loadPinned()).toEqual(['timer', 'pdf-merge'])
    savePinned([])
    expect(loadPinned()).toEqual([])
    expect(mem.size).toBe(0)
  })

  it('깨진 JSON 이 들어 있어도 빈 배열을 돌려준다', () => {
    mem.set('arca.pinned', '{broken')
    expect(loadPinned()).toEqual([])
    mem.set('arca.pinned', JSON.stringify(['ok', 123, null]))
    expect(loadPinned()).toEqual(['ok'])
  })
})
