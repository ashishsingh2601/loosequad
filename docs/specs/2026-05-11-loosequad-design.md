# loosequad — Design Spec

## Overview

A TypeScript npm package implementing a loose quadtree optimized for moving objects. The core value proposition: moving thousands of objects per frame costs almost nothing because loose bounds eliminate most relocation operations.

**Target audience:** Game developers, real-time visualization, multiplayer apps.

**Package name:** `loosequad`

**Environment:** Universal (browser + Node.js). Zero runtime dependencies.

---

## Public API

```ts
import { LooseQuadTree } from 'loosequad'

const tree = new LooseQuadTree({
  width: 800,          // required — world width
  height: 600,         // required — world height
  looseness: 2.0,      // optional, default 2.0
  maxObjects: 8,       // optional, objects per node before split
  maxDepth: 8,         // optional, max tree depth
})

tree.insert(obj)                    // add object (must have x, y, w, h)
tree.move(obj)                      // call after changing obj.x/y
tree.remove(obj)                    // remove from tree
tree.query({ x, y, w, h })         // → objects overlapping this rect
tree.queryPoint(x, y)              // → objects containing this point
tree.has(obj)                       // → boolean
tree.clear()                        // remove everything
tree.size                           // → number of objects in tree
```

### Type Contract

```ts
interface Bounds {
  x: number   // left edge
  y: number   // top edge
  w: number   // width
  h: number   // height
}
```

Any object with at least `x, y, w, h` properties can be inserted. Extra properties are preserved and ignored.

### API Style

Object-based: users pass their objects directly, tree tracks them internally via a `Map<object, Node>`. No handles or IDs required from the user.

---

## Internal Architecture

### File Structure

```
src/
├── index.ts              # public exports
├── loose-quad-tree.ts    # main class — public API, move logic inline
├── node.ts               # Node class — bounds, children, objects, split/merge
├── query-engine.ts       # iterative range/point queries
└── types.ts              # Bounds, Config interfaces
```

### Node Structure

```ts
class Node {
  bounds: Bounds              // logical quadrant (tight)
  looseBounds: Bounds         // expanded bounds (looseness factor applied)
  objects: object[]           // objects stored at this node
  children: Node[] | null     // null = leaf, [NW, NE, SW, SE] = branch
  depth: number               // current depth in tree
  parent: Node | null         // for walking up during relocation
}
```

### Loose Bounds Calculation

Each node's logical bounds are expanded by the looseness factor, centered on the same midpoint:

```
logical:  { x, y, w, h }
loose:    {
  x: x - (w * (looseness - 1)) / 2,
  y: y - (h * (looseness - 1)) / 2,
  w: w * looseness,
  h: h * looseness
}
```

With looseness=2.0, a 100x100 logical quadrant becomes 200x200 loose bounds, extending 50px in each direction beyond the logical edge.

---

## Edge Cases & Error Handling

### Objects outside world bounds

Objects can exist outside the tree's (width, height). The root node's loose bounds extend beyond the world boundary. Objects whose center falls outside the root's logical bounds are stored at the root node itself (never traversed deeper). This handles bullets flying off-screen, entities at negative coordinates, etc. No clamping, no errors — just degraded query performance for out-of-bounds clusters.

### Duplicate insert

Calling `insert(obj)` on an already-inserted object is a no-op (checked via the internal Map). No error thrown — this keeps game loop code simple.

### Move/remove on non-inserted object

Calling `move(obj)` or `remove(obj)` on an object not in the tree is a no-op (Map lookup returns undefined → return immediately). No error thrown.

### Large objects

If an object is larger than the node it's placed in, queries could miss it. Strategy: during insert, if an object's width or height exceeds the node's logical width or height, store it at the current node instead of pushing it deeper. This means large objects sit at higher levels in the tree — slightly more query overhead but guarantees correctness.

### Zero-size objects (points)

Objects with `w=0, h=0` are valid. The overlap check uses `<=` comparisons (inclusive edges), so a point at (5, 5) overlaps a query rect that contains (5, 5). Point containment: `obj.x >= rect.x && obj.x <= rect.x + rect.w && obj.y >= rect.y && obj.y <= rect.y + rect.h`.

### Merge cascading

After a remove triggers a merge, check the new merged node's parent recursively — merges can cascade upward. But at most O(maxDepth) levels, so bounded and cheap.

---

## Core Operations

### insert(obj)

1. Starting at root, find which leaf node the object's center point falls into (by logical bounds).
2. Add object to that node's object list.
3. Store `obj → node` mapping in internal Map.
4. If node.objects.length > maxObjects AND node.depth < maxDepth → split node into 4 children, redistribute objects by center point.

### move(obj)

1. Get current node from internal Map — O(1).
2. Check: does obj's center still fall within current node's LOOSE bounds?
   - **YES (fast path):** Do nothing. This is the common case.
   - **NO (relocation needed):** Remove from current node, walk up via parent pointers until finding an ancestor whose loose bounds contain the object, then reinsert from that ancestor downward.
3. Update Map entry if node changed.

The object's center is calculated as `(obj.x + obj.w/2, obj.y + obj.h/2)`. The fast path is just 4 number comparisons — nearly free.

### remove(obj)

1. Get node from Map — O(1).
2. Remove obj from node's object list.
3. Delete from Map.
4. Check if parent branch should merge (if total objects across all children ≤ maxObjects, collapse back to leaf).

### query(rect)

Iterative traversal using a manual stack:

1. Push root onto stack.
2. While stack not empty:
   - Pop node.
   - If node's loose bounds don't overlap query rect → skip.
   - Check each object in node: if overlaps query rect → add to results.
   - If node has children → push them onto stack.
3. Return results array.

### queryPoint(x, y)

Same iterative traversal, but overlap check becomes point containment: does the object's bounds contain (x, y)?

---

## Configuration Defaults

| Parameter | Default | Description |
|-----------|---------|-------------|
| width | required | World width |
| height | required | World height |
| looseness | 2.0 | How much node bounds expand (1.0 = regular quadtree) |
| maxObjects | 8 | Objects per node before split |
| maxDepth | 8 | Maximum tree depth |

---

## Performance Characteristics

| Operation | Average | Worst case |
|-----------|---------|------------|
| insert | O(log n) | O(log n) |
| move (fast path) | O(1) | — |
| move (relocation) | O(log n) | O(log n) |
| remove | O(1) | O(1) + merge overhead |
| query(rect) | O(k + log n) | O(n) if everything overlaps |
| queryPoint | O(log n) | O(n) degenerate |

Where k = number of results returned.

The key insight: with looseness=2.0, the vast majority of moves hit the fast path. An object must move more than 50% of its current node's size before relocation triggers.

---

## Split and Merge Behavior

**Split:** When a leaf node exceeds maxObjects and hasn't reached maxDepth, it creates 4 children and redistributes all objects based on their center points.

**Merge:** When a branch node's total object count across all children drops below maxObjects (after removals), collapse back to a single leaf. Prevents tree fragmentation.

---

## Iterative Traversal (No Recursion)

All tree operations use explicit stacks (arrays) instead of recursive function calls:

- No stack overflow regardless of tree depth or dataset size
- Enables future early termination (stop after finding first match)
- Negligible cost — one array allocation per operation

---

## Project Structure

```
loosequad/
├── src/
│   ├── index.ts
│   ├── loose-quad-tree.ts
│   ├── node.ts
│   ├── query-engine.ts
│   └── types.ts
├── tests/
│   ├── insert.test.ts
│   ├── move.test.ts
│   ├── query.test.ts
│   ├── remove.test.ts
│   └── stress.test.ts
├── bench/
│   └── move.bench.ts
├── package.json
├── tsconfig.json
├── tsup.config.ts
├── vitest.config.ts
├── LICENSE (MIT)
└── README.md
```

---

## Tech Stack

| Tool | Purpose |
|------|---------|
| TypeScript (strict) | Language |
| tsup | Build — ESM + CJS + .d.ts |
| Vitest | Tests + benchmarks |
| Biome | Lint + format |
| pnpm | Package manager |
| GitHub Actions | CI (lint, test, build) |

Zero runtime dependencies.

---

## Module Output

```json
{
  "name": "loosequad",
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
  }
}
```

---

## MVP Scope

### In (v1)

- Loose quadtree core (insert, remove, clear)
- Fast move with O(1) fast path
- Rect query + point query
- Iterative traversal (no stack overflow)
- Auto split/merge
- Configurable (looseness, maxObjects, maxDepth)
- TypeScript-first with bundled types
- Dual ESM/CJS output
- Benchmark vs d3-quadtree
- Test suite including 50K+ object stress test

### Out (future)

| Feature | Target |
|---------|--------|
| KNN (k-nearest neighbors) | v1.1 |
| Multi-shape support (circle, line) | v1.1 |
| Zero-allocation queries | v1.2 |
| Serialization (toJSON, ArrayBuffer) | v1.2 |
| Accessor function (custom property names) | v1.2 |
| Handle-based API (optional) | v2.0 |
| Bulk insert/remove | v2.0 |

---

## Success Criteria

1. `tree.move()` is 10x+ faster than d3-quadtree remove+reinsert in benchmarks.
2. 50K objects with random movement at 60fps — no dropped frames.
3. Zero stack overflow regardless of dataset size.
4. Bundle size under 5KB gzipped.
5. Clean install: `npm install loosequad`, import, works. No config ceremony.
