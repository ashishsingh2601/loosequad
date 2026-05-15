import { describe, it, expect } from 'vitest'
import type { Bounds, QuadTreeConfig } from '../src/types'

describe('types', () => {
  it('Bounds interface accepts valid bounds', () => {
    const b: Bounds = { x: 0, y: 0, w: 100, h: 100 }
    expect(b.x).toBe(0)
    expect(b.w).toBe(100)
  })

  it('QuadTreeConfig requires width and height', () => {
    const config: QuadTreeConfig = { width: 800, height: 600 }
    expect(config.width).toBe(800)
    expect(config.height).toBe(600)
    expect(config.looseness).toBeUndefined()
  })
})
