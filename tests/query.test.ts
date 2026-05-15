import { describe, it, expect } from 'vitest'
import { Node } from '../src/node'
import { queryRect, queryPoint } from '../src/query-engine'

describe('queryRect', () => {
  it('returns objects overlapping the query rect', () => {
    const root = new Node({ x: 0, y: 0, w: 100, h: 100 }, 0, null, 2.0)
    const obj1 = { x: 10, y: 10, w: 20, h: 20 }
    const obj2 = { x: 80, y: 80, w: 10, h: 10 }
    root.objects.push(obj1, obj2)

    const results = queryRect(root, { x: 0, y: 0, w: 50, h: 50 })
    expect(results).toContain(obj1)
    expect(results).not.toContain(obj2)
  })

  it('returns empty array when no overlap', () => {
    const root = new Node({ x: 0, y: 0, w: 100, h: 100 }, 0, null, 2.0)
    root.objects.push({ x: 10, y: 10, w: 5, h: 5 })

    const results = queryRect(root, { x: 80, y: 80, w: 10, h: 10 })
    expect(results).toEqual([])
  })

  it('traverses children iteratively', () => {
    const root = new Node({ x: 0, y: 0, w: 100, h: 100 }, 0, null, 2.0)
    root.split(2.0)
    const obj = { x: 10, y: 10, w: 5, h: 5 }
    root.children![0].objects.push(obj)

    const results = queryRect(root, { x: 0, y: 0, w: 50, h: 50 })
    expect(results).toContain(obj)
  })

  it('skips subtrees with non-overlapping loose bounds', () => {
    const root = new Node({ x: 0, y: 0, w: 100, h: 100 }, 0, null, 1.0)
    root.split(1.0)
    const obj = { x: 60, y: 60, w: 5, h: 5 }
    root.children![3].objects.push(obj)

    const results = queryRect(root, { x: 0, y: 0, w: 10, h: 10 })
    expect(results).toEqual([])
  })

  it('handles zero-size objects (points)', () => {
    const root = new Node({ x: 0, y: 0, w: 100, h: 100 }, 0, null, 2.0)
    const point = { x: 5, y: 5, w: 0, h: 0 }
    root.objects.push(point)

    const results = queryRect(root, { x: 0, y: 0, w: 10, h: 10 })
    expect(results).toContain(point)
  })

  it('handles zero-size object on query boundary (inclusive)', () => {
    const root = new Node({ x: 0, y: 0, w: 100, h: 100 }, 0, null, 2.0)
    const point = { x: 10, y: 10, w: 0, h: 0 }
    root.objects.push(point)

    const results = queryRect(root, { x: 0, y: 0, w: 10, h: 10 })
    expect(results).toContain(point)
  })
})

describe('queryPoint', () => {
  it('returns objects containing the point', () => {
    const root = new Node({ x: 0, y: 0, w: 100, h: 100 }, 0, null, 2.0)
    const obj = { x: 0, y: 0, w: 50, h: 50 }
    root.objects.push(obj)

    const results = queryPoint(root, 25, 25)
    expect(results).toContain(obj)
  })

  it('excludes objects not containing the point', () => {
    const root = new Node({ x: 0, y: 0, w: 100, h: 100 }, 0, null, 2.0)
    const obj = { x: 0, y: 0, w: 10, h: 10 }
    root.objects.push(obj)

    const results = queryPoint(root, 50, 50)
    expect(results).not.toContain(obj)
  })

  it('point on object edge is included (inclusive)', () => {
    const root = new Node({ x: 0, y: 0, w: 100, h: 100 }, 0, null, 2.0)
    const obj = { x: 0, y: 0, w: 10, h: 10 }
    root.objects.push(obj)

    const results = queryPoint(root, 10, 10)
    expect(results).toContain(obj)
  })
})
