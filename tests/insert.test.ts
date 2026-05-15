import { describe, it, expect } from 'vitest'
import type { Bounds, QuadTreeConfig } from '../src/types'
import { Node } from '../src/node'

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

describe('Node', () => {
  it('creates root node with correct bounds and loose bounds', () => {
    const node = new Node({ x: 0, y: 0, w: 800, h: 600 }, 0, null, 2.0)
    expect(node.bounds).toEqual({ x: 0, y: 0, w: 800, h: 600 })
    expect(node.looseBounds).toEqual({ x: -400, y: -300, w: 1600, h: 1200 })
    expect(node.children).toBeNull()
    expect(node.objects).toEqual([])
    expect(node.depth).toBe(0)
    expect(node.parent).toBeNull()
  })

  it('calculates loose bounds with looseness=1.0 (no expansion)', () => {
    const node = new Node({ x: 0, y: 0, w: 100, h: 100 }, 0, null, 1.0)
    expect(node.looseBounds).toEqual({ x: 0, y: 0, w: 100, h: 100 })
  })

  it('splits into 4 children', () => {
    const node = new Node({ x: 0, y: 0, w: 100, h: 100 }, 0, null, 2.0)
    node.split(2.0)
    expect(node.children).not.toBeNull()
    expect(node.children!.length).toBe(4)
    expect(node.children![0].bounds).toEqual({ x: 0, y: 0, w: 50, h: 50 })
    expect(node.children![1].bounds).toEqual({ x: 50, y: 0, w: 50, h: 50 })
    expect(node.children![2].bounds).toEqual({ x: 0, y: 50, w: 50, h: 50 })
    expect(node.children![3].bounds).toEqual({ x: 50, y: 50, w: 50, h: 50 })
  })

  it('child nodes have correct parent reference', () => {
    const node = new Node({ x: 0, y: 0, w: 100, h: 100 }, 0, null, 2.0)
    node.split(2.0)
    for (const child of node.children!) {
      expect(child.parent).toBe(node)
      expect(child.depth).toBe(1)
    }
  })

  it('merge collapses children back to leaf', () => {
    const node = new Node({ x: 0, y: 0, w: 100, h: 100 }, 0, null, 2.0)
    node.split(2.0)
    node.children![0].objects.push({ x: 1, y: 1, w: 5, h: 5 })
    node.merge()
    expect(node.children).toBeNull()
    expect(node.objects.length).toBe(1)
  })

  it('totalObjects counts objects across all children', () => {
    const node = new Node({ x: 0, y: 0, w: 100, h: 100 }, 0, null, 2.0)
    node.split(2.0)
    node.children![0].objects.push({ x: 1, y: 1, w: 5, h: 5 })
    node.children![1].objects.push({ x: 60, y: 1, w: 5, h: 5 })
    node.children![2].objects.push({ x: 1, y: 60, w: 5, h: 5 })
    expect(node.totalObjects()).toBe(3)
  })
})
