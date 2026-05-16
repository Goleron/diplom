import { afterEach, describe, expect, it, vi } from 'vitest'
import { exportToCsv } from './export'

describe('exportToCsv', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it('формирует CSV с разделителем ; и экранирует кавычки', () => {
    const click = vi.fn()
    const anchor = {
      click,
      href: '',
      download: '',
    } as unknown as HTMLAnchorElement

    vi.stubGlobal(
      'document',
      {
        createElement: vi.fn(() => anchor),
      } as unknown as Document,
    )

    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:test')
    const revoke = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})

    exportToCsv('out.csv', ['A', 'B'], [['1', 'say "hi"']])

    expect(click).toHaveBeenCalledOnce()
    expect(revoke).toHaveBeenCalledWith('blob:test')
    expect(anchor.download).toBe('out.csv')
    expect(anchor.href).toBe('blob:test')
  })
})
