# loosequad Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a TypeScript npm package implementing a loose quadtree optimized for moving objects, with O(1) move fast path, iterative traversal, and zero dependencies.

**Architecture:** Thin public class (`LooseQuadTree`) delegates to internal modules — `Node` (tree structure + split/merge), `Relocator` (move logic), and `QueryEngine` (iterative range/point queries). Object-based API tracks objects via `Map<object, Node>`.

**Tech Stack:** TypeScript (strict), tsup (build), Vitest (test + bench), Biome (lint/format), pnpm

---

## File Map

| File | Responsibility |
|------|---------------|
| `src/types.ts` | `Bounds`, `QuadTreeConfig` interfaces |
| `src/node.ts` | `Node` class — bounds, loose bounds, children, split/merge |
| `src/query-engine.ts` | `queryRect()`, `queryPoint()` — iterative stack traversal |
| `src/loose-quad-tree.ts` | `LooseQuadTree` class — public API, move logic inline (fast path + walk-up + reinsert) |
| `src/index.ts` | Public exports |
| `tests/insert.test.ts` | Insert, duplicate insert, split, large objects, out-of-bounds, Node unit tests |
| `tests/move.test.ts` | Fast path, relocation, move non-inserted |
| `tests/query.test.ts` | Rect query, point query, zero-size objects |
| `tests/remove.test.ts` | Remove, merge, cascading merge, remove non-inserted |
| `tests/stress.test.ts` | 50K objects, no stack overflow |
| `bench/move.bench.ts` | Benchmark move vs d3-quadtree remove+reinsert |
| `package.json` | Package config, scripts, exports |
| `tsconfig.json` | TypeScript strict config |
| `tsup.config.ts` | Build config (ESM + CJS + dts) |
| `vitest.config.ts` | Test runner config |
| `biome.json` | Lint + format config |

---

### Task 1: Project Scaffolding

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsup.config.ts`
- Create: `vitest.config.ts`
- Create: `biome.json`
- Create: `src/index.ts` (empty placeholder)

- [ ] **Step 1: Initialize project**

```bash
cd /Users/ashishsingh2/droplets_setup/loosequad
pnpm init
```

- [ ] **Step 2: Install dev dependencies**

```bash
pnpm add -D typescript tsup vitest @biomejs/biome
```

- [ ] **Step 3: Create tsconfig.json**

Write to `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "declaration": true,
    "outDir": "dist",
    "rootDir": "src",
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true
  },
  "include": ["src"],
  "exclude": ["node_modules", "dist"]
}
```

- [ ] **Step 4: Create tsup.config.ts**

Write to `tsup.config.ts`:

```ts
import { defineConfig } from 'tsup'

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  clean: true,
})
```

- [ ] **Step 5: Create vitest.config.ts**

Write to `vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
  },
})
```

- [ ] **Step 6: Create biome.json**

Write to `biome.json`:

```json
{
  "$schema": "https://biomejs.dev/schemas/1.9.0/schema.json",
  "organizeImports": { "enabled": true },
  "linter": {
    "enabled": true,
    "rules": { "recommended": true }
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "space",
    "indentWidth": 2,
    "lineWidth": 100
  }
}
```

- [ ] **Step 7: Update package.json**

Update `package.json` with the full config:

```json
{
  "name": "loosequad",
  "version": "0.1.0",
  "description": "A loose quadtree optimized for moving objects. O(1) moves, iterative traversal, zero dependencies.",
  "type": "module",
  "main": "./dist/index.cjs",
  "module": "./dist/index.js",
  "types": "./dist/index.d.ts",
  "exports": {
    ".": {
      "import": "./dist/index.js",
      "require": "./dist/index.cjs",
      "types": "./dist/index.d.ts"
    }
  },
  "files": ["dist"],
  "scripts": {
    "build": "tsup",
    "test": "vitest run",
    "test:watch": "vitest",
    "bench": "vitest bench",
    "lint": "biome check src tests",
    "format": "biome format --write src tests",
    "prepublishOnly": "pnpm build"
  },
  "keywords": ["quadtree", "spatial", "game", "collision", "loose-quadtree", "spatial-index"],
  "license": "MIT",
  "engines": { "node": ">=18" }
}
```

- [ ] **Step 8: Create placeholder src/index.ts**

Write to `src/index.ts`:

```ts
export {}
```

- [ ] **Step 9: Verify build works**

```bash
pnpm build
```

Expected: `dist/` folder created with `index.js`, `index.cjs`, `index.d.ts`.

- [ ] **Step 10: Initialize git and commit**

```bash
cd /Users/ashishsingh2/droplets_setup/loosequad
git init
echo "node_modules\ndist" > .gitignore
git add .
git commit -m "chore: scaffold loosequad project"
```

---

### Task 2: Types

**Files:**
- Create: `src/types.ts`
- Test: `tests/insert.test.ts` (initial file with type smoke test)

- [ ] **Step 1: Write a failing test that imports types**

Write to `tests/insert.test.ts`:

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pnpm test
```

Expected: FAIL — cannot resolve `../src/types`

- [ ] **Step 3: Implement types**

Write to `src/types.ts`:

```ts
export interface Bounds {
  x: number
  y: number
  w: number
  h: number
}

export interface QuadTreeConfig {
  width: number
  height: number
  looseness?: number
  maxObjects?: number
  maxDepth?: number
}

export interface HasBounds {
  x: number
  y: number
  w: number
  h: number
  [key: string]: unknown
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
pnpm test
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/types.ts tests/insert.test.ts
git commit -m "feat: add Bounds, QuadTreeConfig, HasBounds types"
```

---

### Task 3: Node Class

**Files:**
- Create: `src/node.ts`
- Modify: `tests/insert.test.ts`

- [ ] **Step 1: Write failing tests for Node**

Append to `tests/insert.test.ts`:

```ts
import { Node } from '../src/node'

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
    // NW
    expect(node.children![0].bounds).toEqual({ x: 0, y: 0, w: 50, h: 50 })
    // NE
    expect(node.children![1].bounds).toEqual({ x: 50, y: 0, w: 50, h: 50 })
    // SW
    expect(node.children![2].bounds).toEqual({ x: 0, y: 50, w: 50, h: 50 })
    // SE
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
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pnpm test
```

Expected: FAIL — cannot resolve `../src/node`

- [ ] **Step 3: Implement Node class**

Write to `src/node.ts`:

```ts
import type { Bounds, HasBounds } from './types'

export class Node {
  bounds: Bounds
  looseBounds: Bounds
  objects: HasBounds[]
  children: Node[] | null
  depth: number
  parent: Node | null

  constructor(bounds: Bounds, depth: number, parent: Node | null, looseness: number) {
    this.bounds = bounds
    this.looseBounds = computeLooseBounds(bounds, looseness)
    this.objects = []
    this.children = null
    this.depth = depth
    this.parent = parent
  }

  split(looseness: number): void {
    const { x, y, w, h } = this.bounds
    const halfW = w / 2
    const halfH = h / 2
    const nextDepth = this.depth + 1

    this.children = [
      new Node({ x, y, w: halfW, h: halfH }, nextDepth, this, looseness),
      new Node({ x: x + halfW, y, w: halfW, h: halfH }, nextDepth, this, looseness),
      new Node({ x, y: y + halfH, w: halfW, h: halfH }, nextDepth, this, looseness),
      new Node({ x: x + halfW, y: y + halfH, w: halfW, h: halfH }, nextDepth, this, looseness),
    ]
  }

  merge(): void {
    if (!this.children) return
    for (const child of this.children) {
      for (const obj of child.objects) {
        this.objects.push(obj)
      }
    }
    this.children = null
  }

  totalObjects(): number {
    let count = this.objects.length
    if (this.children) {
      for (const child of this.children) {
        count += child.totalObjects()
      }
    }
    return count
  }
}

function computeLooseBounds(bounds: Bounds, looseness: number): Bounds {
  const expandW = (bounds.w * (looseness - 1)) / 2
  const expandH = (bounds.h * (looseness - 1)) / 2
  return {
    x: bounds.x - expandW,
    y: bounds.y - expandH,
    w: bounds.w * looseness,
    h: bounds.h * looseness,
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
pnpm test
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/node.ts tests/insert.test.ts
git commit -m "feat: add Node class with split, merge, loose bounds"
```

---

### Task 4: Query Engine

**Files:**
- Create: `src/query-engine.ts`
- Create: `tests/query.test.ts`

- [ ] **Step 1: Write failing tests for query**

Write to `tests/query.test.ts`:

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pnpm test
```

Expected: FAIL — cannot resolve `../src/query-engine`

- [ ] **Step 3: Implement query engine**

Write to `src/query-engine.ts`:

```ts
import type { Bounds, HasBounds } from './types'
import type { Node } from './node'

export function queryRect(root: Node, rect: Bounds): HasBounds[] {
  const results: HasBounds[] = []
  const stack: Node[] = [root]

  while (stack.length > 0) {
    const node = stack.pop()!

    if (!boundsOverlap(node.looseBounds, rect)) continue

    for (const obj of node.objects) {
      if (boundsOverlap(obj, rect)) {
        results.push(obj)
      }
    }

    if (node.children) {
      for (const child of node.children) {
        stack.push(child)
      }
    }
  }

  return results
}

export function queryPoint(root: Node, px: number, py: number): HasBounds[] {
  const results: HasBounds[] = []
  const stack: Node[] = [root]

  while (stack.length > 0) {
    const node = stack.pop()!

    if (!pointInBounds(px, py, node.looseBounds)) continue

    for (const obj of node.objects) {
      if (pointInBounds(px, py, obj)) {
        results.push(obj)
      }
    }

    if (node.children) {
      for (const child of node.children) {
        stack.push(child)
      }
    }
  }

  return results
}

function boundsOverlap(a: Bounds, b: Bounds): boolean {
  return a.x <= b.x + b.w && a.x + a.w >= b.x && a.y <= b.y + b.h && a.y + a.h >= b.y
}

function pointInBounds(px: number, py: number, b: Bounds): boolean {
  return px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
pnpm test
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/query-engine.ts tests/query.test.ts
git commit -m "feat: add iterative query engine (rect + point)"
```

---

### Task 5: LooseQuadTree Public Class

**Files:**
- Create: `src/loose-quad-tree.ts`
- Modify: `src/index.ts`
- Modify: `tests/insert.test.ts`

- [ ] **Step 1: Write failing tests for the public class**

Replace `tests/insert.test.ts` content entirely:

```ts
import { describe, it, expect } from 'vitest'
import { LooseQuadTree } from '../src'

describe('LooseQuadTree', () => {
  it('creates with required config', () => {
    const tree = new LooseQuadTree({ width: 800, height: 600 })
    expect(tree.size).toBe(0)
  })

  it('insert adds object and increases size', () => {
    const tree = new LooseQuadTree({ width: 800, height: 600 })
    const obj = { x: 10, y: 10, w: 20, h: 20 }
    tree.insert(obj)
    expect(tree.size).toBe(1)
    expect(tree.has(obj)).toBe(true)
  })

  it('insert duplicate is a no-op', () => {
    const tree = new LooseQuadTree({ width: 800, height: 600 })
    const obj = { x: 10, y: 10, w: 20, h: 20 }
    tree.insert(obj)
    tree.insert(obj)
    expect(tree.size).toBe(1)
  })

  it('insert triggers split when maxObjects exceeded', () => {
    const tree = new LooseQuadTree({ width: 100, height: 100, maxObjects: 2, maxDepth: 4 })
    tree.insert({ x: 10, y: 10, w: 5, h: 5 })
    tree.insert({ x: 20, y: 20, w: 5, h: 5 })
    tree.insert({ x: 30, y: 30, w: 5, h: 5 })
    expect(tree.size).toBe(3)
  })

  it('insert stores large objects at higher nodes', () => {
    const tree = new LooseQuadTree({ width: 100, height: 100, maxObjects: 2, maxDepth: 4 })
    // Insert small objects to trigger a split
    tree.insert({ x: 10, y: 10, w: 5, h: 5 })
    tree.insert({ x: 60, y: 60, w: 5, h: 5 })
    tree.insert({ x: 80, y: 80, w: 5, h: 5 })
    // Insert large object — bigger than child node bounds
    const big = { x: 0, y: 0, w: 90, h: 90 }
    tree.insert(big)
    expect(tree.has(big)).toBe(true)
    expect(tree.size).toBe(4)
  })

  it('insert handles out-of-bounds objects (stores at root)', () => {
    const tree = new LooseQuadTree({ width: 100, height: 100 })
    const obj = { x: -500, y: -500, w: 10, h: 10 }
    tree.insert(obj)
    expect(tree.has(obj)).toBe(true)
    expect(tree.size).toBe(1)
  })

  it('has returns false for non-inserted objects', () => {
    const tree = new LooseQuadTree({ width: 800, height: 600 })
    expect(tree.has({ x: 0, y: 0, w: 1, h: 1 })).toBe(false)
  })

  it('clear removes all objects', () => {
    const tree = new LooseQuadTree({ width: 800, height: 600 })
    tree.insert({ x: 10, y: 10, w: 20, h: 20 })
    tree.insert({ x: 50, y: 50, w: 20, h: 20 })
    tree.clear()
    expect(tree.size).toBe(0)
  })
})
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pnpm test
```

Expected: FAIL — cannot resolve `../src`

- [ ] **Step 3: Implement LooseQuadTree class**

Write to `src/loose-quad-tree.ts`:

```ts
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
```

- [ ] **Step 4: Update src/index.ts to export everything**

Write to `src/index.ts`:

```ts
export { LooseQuadTree } from './loose-quad-tree'
export type { Bounds, QuadTreeConfig, HasBounds } from './types'
```

- [ ] **Step 5: Run test to verify it passes**

```bash
pnpm test
```

Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/loose-quad-tree.ts src/index.ts tests/insert.test.ts
git commit -m "feat: add LooseQuadTree public class with insert, remove, clear, has"
```

---

### Task 6: Move Tests (Integration)

**Files:**
- Modify: `tests/move.test.ts`

- [ ] **Step 1: Replace move tests with integration-level tests using the public API**

Replace `tests/move.test.ts` content entirely:

```ts
import { describe, it, expect } from 'vitest'
import { LooseQuadTree } from '../src'

describe('LooseQuadTree.move', () => {
  it('no-op when object stays within loose bounds (fast path)', () => {
    const tree = new LooseQuadTree({ width: 100, height: 100 })
    const obj = { x: 10, y: 10, w: 10, h: 10 }
    tree.insert(obj)

    obj.x = 12
    tree.move(obj)
    expect(tree.has(obj)).toBe(true)
    expect(tree.size).toBe(1)
  })

  it('relocates when object moves far', () => {
    const tree = new LooseQuadTree({ width: 100, height: 100, maxObjects: 2 })
    // Insert enough to trigger splits
    tree.insert({ x: 10, y: 10, w: 5, h: 5 })
    tree.insert({ x: 60, y: 60, w: 5, h: 5 })
    tree.insert({ x: 80, y: 80, w: 5, h: 5 })

    const mover = { x: 10, y: 10, w: 5, h: 5 }
    tree.insert(mover)

    // Move from NW to SE
    mover.x = 85
    mover.y = 85
    tree.move(mover)

    expect(tree.has(mover)).toBe(true)
    // Should now be found in SE area
    const results = tree.query({ x: 70, y: 70, w: 30, h: 30 })
    expect(results).toContain(mover)
  })

  it('move on non-inserted object is a no-op', () => {
    const tree = new LooseQuadTree({ width: 100, height: 100 })
    const obj = { x: 10, y: 10, w: 5, h: 5 }
    tree.move(obj)
    expect(tree.size).toBe(0)
  })

  it('object still queryable after move', () => {
    const tree = new LooseQuadTree({ width: 200, height: 200 })
    const obj = { x: 10, y: 10, w: 10, h: 10 }
    tree.insert(obj)

    obj.x = 150
    obj.y = 150
    tree.move(obj)

    const results = tree.query({ x: 140, y: 140, w: 30, h: 30 })
    expect(results).toContain(obj)

    const oldArea = tree.query({ x: 0, y: 0, w: 30, h: 30 })
    expect(oldArea).not.toContain(obj)
  })

  it('handles many consecutive moves', () => {
    const tree = new LooseQuadTree({ width: 1000, height: 1000 })
    const obj = { x: 0, y: 0, w: 10, h: 10 }
    tree.insert(obj)

    for (let i = 0; i < 100; i++) {
      obj.x = i * 10
      obj.y = i * 10
      tree.move(obj)
    }

    expect(tree.has(obj)).toBe(true)
    expect(tree.size).toBe(1)
    const results = tree.query({ x: 980, y: 980, w: 30, h: 30 })
    expect(results).toContain(obj)
  })
})
```

- [ ] **Step 2: Run test to verify it passes**

```bash
pnpm test
```

Expected: PASS (implementation was done in Task 6)

- [ ] **Step 3: Commit**

```bash
git add tests/move.test.ts
git commit -m "test: add move integration tests (fast path + relocation)"
```

---

### Task 7: Remove Tests (Integration)

**Files:**
- Create: `tests/remove.test.ts`

- [ ] **Step 1: Write remove tests**

Write to `tests/remove.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { LooseQuadTree } from '../src'

describe('LooseQuadTree.remove', () => {
  it('removes an inserted object', () => {
    const tree = new LooseQuadTree({ width: 100, height: 100 })
    const obj = { x: 10, y: 10, w: 5, h: 5 }
    tree.insert(obj)
    tree.remove(obj)
    expect(tree.has(obj)).toBe(false)
    expect(tree.size).toBe(0)
  })

  it('remove on non-inserted object is a no-op', () => {
    const tree = new LooseQuadTree({ width: 100, height: 100 })
    const obj = { x: 10, y: 10, w: 5, h: 5 }
    tree.remove(obj)
    expect(tree.size).toBe(0)
  })

  it('removed object no longer appears in queries', () => {
    const tree = new LooseQuadTree({ width: 100, height: 100 })
    const obj = { x: 10, y: 10, w: 5, h: 5 }
    tree.insert(obj)
    tree.remove(obj)

    const results = tree.query({ x: 0, y: 0, w: 50, h: 50 })
    expect(results).not.toContain(obj)
  })

  it('triggers merge when objects drop below threshold', () => {
    const tree = new LooseQuadTree({ width: 100, height: 100, maxObjects: 2 })
    const obj1 = { x: 10, y: 10, w: 5, h: 5 }
    const obj2 = { x: 60, y: 60, w: 5, h: 5 }
    const obj3 = { x: 80, y: 80, w: 5, h: 5 }
    tree.insert(obj1)
    tree.insert(obj2)
    tree.insert(obj3)

    tree.remove(obj2)
    tree.remove(obj3)

    // Should still work correctly after merge
    expect(tree.has(obj1)).toBe(true)
    const results = tree.query({ x: 0, y: 0, w: 50, h: 50 })
    expect(results).toContain(obj1)
  })

  it('handles remove after move', () => {
    const tree = new LooseQuadTree({ width: 100, height: 100 })
    const obj = { x: 10, y: 10, w: 5, h: 5 }
    tree.insert(obj)

    obj.x = 80
    obj.y = 80
    tree.move(obj)
    tree.remove(obj)

    expect(tree.has(obj)).toBe(false)
    expect(tree.size).toBe(0)
  })
})
```

- [ ] **Step 2: Run test to verify it passes**

```bash
pnpm test
```

Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add tests/remove.test.ts
git commit -m "test: add remove integration tests with merge behavior"
```

---

### Task 8: Query Integration Tests

**Files:**
- Modify: `tests/query.test.ts`

- [ ] **Step 1: Add integration-level query tests using public API**

Append to `tests/query.test.ts`:

```ts
import { LooseQuadTree } from '../src'

describe('LooseQuadTree.query (integration)', () => {
  it('finds objects in a populated tree', () => {
    const tree = new LooseQuadTree({ width: 200, height: 200 })
    const obj1 = { x: 10, y: 10, w: 20, h: 20 }
    const obj2 = { x: 150, y: 150, w: 20, h: 20 }
    const obj3 = { x: 50, y: 50, w: 20, h: 20 }
    tree.insert(obj1)
    tree.insert(obj2)
    tree.insert(obj3)

    const results = tree.query({ x: 0, y: 0, w: 80, h: 80 })
    expect(results).toContain(obj1)
    expect(results).toContain(obj3)
    expect(results).not.toContain(obj2)
  })

  it('queryPoint finds objects at a coordinate', () => {
    const tree = new LooseQuadTree({ width: 200, height: 200 })
    const obj = { x: 10, y: 10, w: 50, h: 50 }
    tree.insert(obj)

    expect(tree.queryPoint(25, 25)).toContain(obj)
    expect(tree.queryPoint(100, 100)).not.toContain(obj)
  })

  it('query returns empty array for empty tree', () => {
    const tree = new LooseQuadTree({ width: 100, height: 100 })
    expect(tree.query({ x: 0, y: 0, w: 50, h: 50 })).toEqual([])
  })

  it('query after multiple inserts and removes', () => {
    const tree = new LooseQuadTree({ width: 100, height: 100 })
    const objs = Array.from({ length: 20 }, (_, i) => ({
      x: (i * 5) % 90,
      y: (i * 7) % 90,
      w: 5,
      h: 5,
    }))

    for (const obj of objs) tree.insert(obj)
    for (let i = 0; i < 10; i++) tree.remove(objs[i])

    const results = tree.query({ x: 0, y: 0, w: 100, h: 100 })
    expect(results.length).toBe(10)
  })
})
```

- [ ] **Step 2: Run test to verify it passes**

```bash
pnpm test
```

Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add tests/query.test.ts
git commit -m "test: add query integration tests with public API"
```

---

### Task 9: Stress Test

**Files:**
- Create: `tests/stress.test.ts`

- [ ] **Step 1: Write stress tests**

Write to `tests/stress.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { LooseQuadTree } from '../src'

describe('stress tests', () => {
  it('handles 50K inserts without stack overflow', () => {
    const tree = new LooseQuadTree({ width: 10000, height: 10000 })

    for (let i = 0; i < 50000; i++) {
      tree.insert({
        x: Math.random() * 9990,
        y: Math.random() * 9990,
        w: 10,
        h: 10,
      })
    }

    expect(tree.size).toBe(50000)
  })

  it('handles 50K queries without stack overflow', () => {
    const tree = new LooseQuadTree({ width: 10000, height: 10000 })
    const objects = Array.from({ length: 10000 }, () => ({
      x: Math.random() * 9990,
      y: Math.random() * 9990,
      w: 10,
      h: 10,
    }))

    for (const obj of objects) tree.insert(obj)

    for (let i = 0; i < 50000; i++) {
      const results = tree.query({
        x: Math.random() * 9000,
        y: Math.random() * 9000,
        w: 100,
        h: 100,
      })
      expect(results).toBeInstanceOf(Array)
    }
  })

  it('handles 50K moves without stack overflow', () => {
    const tree = new LooseQuadTree({ width: 10000, height: 10000 })
    const objects = Array.from({ length: 1000 }, () => ({
      x: Math.random() * 9990,
      y: Math.random() * 9990,
      w: 10,
      h: 10,
    }))

    for (const obj of objects) tree.insert(obj)

    for (let frame = 0; frame < 50; frame++) {
      for (const obj of objects) {
        obj.x += (Math.random() - 0.5) * 20
        obj.y += (Math.random() - 0.5) * 20
        obj.x = Math.max(0, Math.min(9990, obj.x))
        obj.y = Math.max(0, Math.min(9990, obj.y))
        tree.move(obj)
      }
    }

    expect(tree.size).toBe(1000)
  })

  it('correctness: all moved objects are still queryable', () => {
    const tree = new LooseQuadTree({ width: 1000, height: 1000 })
    const objects = Array.from({ length: 500 }, (_, i) => ({
      x: Math.random() * 990,
      y: Math.random() * 990,
      w: 10,
      h: 10,
      id: i,
    }))

    for (const obj of objects) tree.insert(obj)

    // Move everything
    for (const obj of objects) {
      obj.x = Math.random() * 990
      obj.y = Math.random() * 990
      tree.move(obj)
    }

    // Every object should be queryable at its new position
    for (const obj of objects) {
      const results = tree.queryPoint(obj.x + obj.w / 2, obj.y + obj.h / 2)
      expect(results).toContain(obj)
    }
  })
})
```

- [ ] **Step 2: Run test to verify it passes**

```bash
pnpm test
```

Expected: PASS

- [ ] **Step 3: Commit**

```bash
git add tests/stress.test.ts
git commit -m "test: add stress tests (50K objects, no stack overflow)"
```

---

### Task 10: Benchmark

**Files:**
- Create: `bench/move.bench.ts`

- [ ] **Step 1: Install d3-quadtree for comparison**

```bash
pnpm add -D d3-quadtree
```

- [ ] **Step 2: Write benchmark**

Write to `bench/move.bench.ts`:

```ts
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
```

- [ ] **Step 3: Add bench config to vitest.config.ts**

Replace `vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    benchmark: {
      include: ['bench/**/*.bench.ts'],
    },
  },
})
```

- [ ] **Step 4: Run benchmark**

```bash
pnpm bench
```

Expected: loosequad small-movement bench is significantly faster than d3-quadtree.

- [ ] **Step 5: Commit**

```bash
git add bench/move.bench.ts vitest.config.ts package.json pnpm-lock.yaml
git commit -m "perf: add move benchmark vs d3-quadtree"
```

---

### Task 11: Build Verification & Final Polish

**Files:**
- Modify: `src/index.ts` (verify exports)

- [ ] **Step 1: Run full test suite**

```bash
pnpm test
```

Expected: All tests pass.

- [ ] **Step 2: Run linter**

```bash
pnpm lint
```

Expected: No errors. Fix any issues flagged by Biome.

- [ ] **Step 3: Run build**

```bash
pnpm build
```

Expected: `dist/` contains `index.js`, `index.cjs`, `index.d.ts`, `index.d.cts`.

- [ ] **Step 4: Verify the built package can be imported**

```bash
node -e "const { LooseQuadTree } = require('./dist/index.cjs'); const t = new LooseQuadTree({width:100,height:100}); t.insert({x:1,y:1,w:5,h:5}); console.log('size:', t.size)"
```

Expected: `size: 1`

- [ ] **Step 5: Check bundle size**

```bash
ls -la dist/index.js | awk '{print $5}'
```

Expected: Under 20KB raw (well under 5KB gzipped).

- [ ] **Step 6: Commit final state**

```bash
git add -A
git commit -m "chore: verify build output and finalize v0.1.0"
```

---

## Summary

| Task | What it builds |
|------|---------------|
| 1 | Project scaffold (package.json, tsconfig, tsup, vitest, biome) |
| 2 | Type definitions (Bounds, QuadTreeConfig, HasBounds) |
| 3 | Node class (bounds, loose bounds, split, merge) |
| 4 | Query engine (iterative rect + point queries) |
| 5 | LooseQuadTree public class (wires everything together, move logic inline) |
| 6 | Move integration tests |
| 7 | Remove integration tests |
| 8 | Query integration tests |
| 9 | Stress tests (50K objects) |
| 10 | Benchmark vs d3-quadtree |
| 11 | Build verification + final polish |
