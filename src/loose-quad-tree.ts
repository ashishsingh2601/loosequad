import type { Bounds, HasBounds, QuadTreeConfig } from './types'
import { Node } from './node'
import { queryRect, queryPoint } from './query-engine'

export class LooseQuadTree {
  private root: Node
  private nodeMap: Map<HasBounds, Node>
  private looseness: number
  private maxObjects: number
  private maxDepth: number

  constructor(config: QuadTreeConfig) {
    this.looseness = config.looseness ?? 2.0
    this.maxObjects = config.maxObjects ?? 8
    this.maxDepth = config.maxDepth ?? 8
    this.root = new Node({ x: 0, y: 0, w: config.width, h: config.height }, 0, null, this.looseness)
    this.nodeMap = new Map()
  }

  get size(): number {
    return this.nodeMap.size
  }

  has(obj: HasBounds): boolean {
    return this.nodeMap.has(obj)
  }

  insert(obj: HasBounds): void {
    if (this.nodeMap.has(obj)) return

    const cx = obj.x + obj.w / 2
    const cy = obj.y + obj.h / 2
    const node = this.findInsertNode(cx, cy, obj)
    node.objects.push(obj)
    this.nodeMap.set(obj, node)

    this.trySplit(node)
  }

  move(obj: HasBounds): void {
    const currentNode = this.nodeMap.get(obj)
    if (!currentNode) return

    const cx = obj.x + obj.w / 2
    const cy = obj.y + obj.h / 2
    const lb = currentNode.looseBounds

    if (cx >= lb.x && cx <= lb.x + lb.w && cy >= lb.y && cy <= lb.y + lb.h) {
      return
    }

    const idx = currentNode.objects.indexOf(obj)
    if (idx !== -1) {
      currentNode.objects[idx] = currentNode.objects[currentNode.objects.length - 1]
      currentNode.objects.pop()
    }

    let ancestor: Node = currentNode
    while (ancestor.parent) {
      const alb = ancestor.parent.looseBounds
      if (cx >= alb.x && cx <= alb.x + alb.w && cy >= alb.y && cy <= alb.y + alb.h) {
        ancestor = ancestor.parent
        break
      }
      ancestor = ancestor.parent
    }

    const newNode = this.findInsertNode(cx, cy, obj, ancestor)
    newNode.objects.push(obj)
    this.nodeMap.set(obj, newNode)

    this.tryMerge(currentNode)
  }

  remove(obj: HasBounds): void {
    const node = this.nodeMap.get(obj)
    if (!node) return

    const idx = node.objects.indexOf(obj)
    if (idx !== -1) {
      node.objects[idx] = node.objects[node.objects.length - 1]
      node.objects.pop()
    }

    this.nodeMap.delete(obj)
    this.tryMerge(node)
  }

  query(rect: Bounds): HasBounds[] {
    return queryRect(this.root, rect)
  }

  queryPoint(x: number, y: number): HasBounds[] {
    return queryPoint(this.root, x, y)
  }

  clear(): void {
    this.root = new Node(
      { x: 0, y: 0, w: this.root.bounds.w, h: this.root.bounds.h },
      0,
      null,
      this.looseness
    )
    this.nodeMap.clear()
  }

  private findInsertNode(cx: number, cy: number, obj: HasBounds, startNode?: Node): Node {
    let current = startNode ?? this.root

    while (current.children) {
      if (obj.w > current.bounds.w / 2 || obj.h > current.bounds.h / 2) {
        break
      }

      const midX = current.bounds.x + current.bounds.w / 2
      const midY = current.bounds.y + current.bounds.h / 2

      let index: number
      if (cx < midX) {
        index = cy < midY ? 0 : 2
      } else {
        index = cy < midY ? 1 : 3
      }

      current = current.children[index]
    }

    return current
  }

  private trySplit(node: Node): void {
    if (node.objects.length <= this.maxObjects) return
    if (node.depth >= this.maxDepth) return
    if (node.children) return

    node.split(this.looseness)

    const objects = [...node.objects]
    node.objects = []

    for (const obj of objects) {
      const cx = obj.x + obj.w / 2
      const cy = obj.y + obj.h / 2
      const target = this.findInsertNode(cx, cy, obj, node)
      target.objects.push(obj)
      this.nodeMap.set(obj, target)
    }
  }

  private tryMerge(node: Node): void {
    let current = node.parent
    while (current) {
      if (!current.children) {
        current = current.parent
        continue
      }
      if (current.totalObjects() <= this.maxObjects) {
        for (const child of current.children) {
          for (const obj of child.objects) {
            current.objects.push(obj)
            this.nodeMap.set(obj, current)
          }
        }
        current.children = null
      } else {
        break
      }
      current = current.parent
    }
  }
}
