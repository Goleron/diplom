import { useState, useMemo } from 'react'

export type SortDir = 'asc' | 'desc'

export interface SortState {
  key: string
  dir: SortDir
}

export function useSort<T>(items: T[], defaultKey = '', defaultDir: SortDir = 'asc') {
  const [sort, setSort] = useState<SortState>({ key: defaultKey, dir: defaultDir })

  const toggle = (key: string) => {
    setSort((prev) =>
      prev.key === key
        ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' }
    )
  }

  const sorted = useMemo(() => {
    if (!sort.key) return items
    return [...items].sort((a, b) => {
      const av = (a as Record<string, unknown>)[sort.key]
      const bv = (b as Record<string, unknown>)[sort.key]
      const an = typeof av === 'string' ? (isNaN(Number(av)) ? av.toLowerCase() : Number(av)) : (av ?? '')
      const bn = typeof bv === 'string' ? (isNaN(Number(bv)) ? bv.toLowerCase() : Number(bv)) : (bv ?? '')
      if (an < bn) return sort.dir === 'asc' ? -1 : 1
      if (an > bn) return sort.dir === 'asc' ? 1 : -1
      return 0
    })
  }, [items, sort])

  const indicator = (key: string) =>
    sort.key === key ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''

  return { sorted, sort, toggle, indicator }
}
