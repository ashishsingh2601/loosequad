import { bench, describe } from 'vitest'
import { LooseQuadTree } from '../src'
import { quadtree } from 'd3-quadtree'

const OBJECT_COUNT = 5000
const MOVE_DISTANCE = 5

function createObjects(count: number) {
  return Array.from({ length: count }, () => ({
    x: Math.random() * 9990,
    y: Math.random() * 9990,
    w: 10,
    h: 10,
  }))
}

describe('move benchmark: loosequad vs d3-quadtree', () => {
  bench('loosequad: move 5000 objects', () => {
    const tree = new LooseQuadTree({ width: 10000, height: 10000 })
    const objects = createObjects(OBJECT_COUNT)
    for (const obj of objects) tree.insert(obj)

    for (const obj of objects) {
      obj.x += (Math.random() - 0.5) * MOVE_DISTANCE
      obj.y += (Math.random() - 0.5) * MOVE_DISTANCE
      tree.move(obj)
    }
  })

  bench('d3-quadtree: remove+reinsert 5000 objects', () => {
    const objects = createObjects(OBJECT_COUNT)
    const tree = quadtree<(typeof objects)[0]>()
      .x((d) => d.x + d.w / 2)
      .y((d) => d.y + d.h / 2)
      .addAll(objects)

    for (const obj of objects) {
      tree.remove(obj)
      obj.x += (Math.random() - 0.5) * MOVE_DISTANCE
      obj.y += (Math.random() - 0.5) * MOVE_DISTANCE
      tree.add(obj)
    }
  })
})

describe('move benchmark: large movement (triggers relocation)', () => {
  bench('loosequad: large moves', () => {
    const tree = new LooseQuadTree({ width: 10000, height: 10000 })
    const objects = createObjects(OBJECT_COUNT)
    for (const obj of objects) tree.insert(obj)

    for (const obj of objects) {
      obj.x = Math.random() * 9990
      obj.y = Math.random() * 9990
      tree.move(obj)
    }
  })

  bench('d3-quadtree: large moves (remove+reinsert)', () => {
    const objects = createObjects(OBJECT_COUNT)
    const tree = quadtree<(typeof objects)[0]>()
      .x((d) => d.x + d.w / 2)
      .y((d) => d.y + d.h / 2)
      .addAll(objects)

    for (const obj of objects) {
      tree.remove(obj)
      obj.x = Math.random() * 9990
      obj.y = Math.random() * 9990
      tree.add(obj)
    }
  })
})
