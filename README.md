[![npm](https://img.shields.io/npm/v/loosequad)](https://npmjs.com/package/loosequad)

# loosequad

A loose quadtree optimized for moving objects. O(1) moves, iterative traversal, zero dependencies.

**[Live demo →](https://ashishsingh2601.github.io/loosequad)**

```
npm install loosequad
```

---

## Why

Standard quadtrees are fast at queries but expensive on moves — every `move` is a `remove` + `reinsert`, which walks the tree twice. A **loose quadtree** expands each cell's effective bounds by a `looseness` factor. As long as an object's center stays within the loose bounds of its current node, `move` is a no-op. For objects that drift gradually (game entities, physics bodies, particles), the vast majority of move calls never touch the tree structure.

Benchmarked against `d3-quadtree` for the move workload:

| Operation | loosequad | d3-quadtree |
|---|---|---|
| Move (small drift, 5000 objects) | ~O(1) per object | remove + reinsert per object |
| Move (large jump, 5000 objects) | re-bucket once | remove + reinsert |
| Query (rect overlap) | iterative stack | recursive |

---

## Install

```bash
npm install loosequad
# or
pnpm add loosequad
```

TypeScript types are included. No peer dependencies.

---

## Quick start

```ts
import { LooseQuadTree } from 'loosequad'

const tree = new LooseQuadTree({ width: 1000, height: 1000 })

// Objects need only x, y, w, h — attach any extra fields you want
const bullet = { x: 100, y: 200, w: 4, h: 4, id: 'b1' }
const enemy = { x: 105, y: 202, w: 20, h: 20, id: 'e1' }

tree.insert(bullet)
tree.insert(enemy)

// Each frame: mutate x/y directly, then call move()
bullet.x += 5
bullet.y += 3
tree.move(bullet)

// Query what overlaps a region
const nearby = tree.query({ x: 90, y: 190, w: 50, h: 50 })
// → [bullet, enemy]

// Query what contains a point
const atPoint = tree.queryPoint(107, 207)
// → [enemy]

tree.remove(bullet)
tree.clear()
```

---

## API

### `new LooseQuadTree(config)`

```ts
interface QuadTreeConfig {
 width: number // world width
 height: number // world height
 looseness?: number // cell expansion factor, default 2.0 (see Tuning)
 maxObjects?: number // objects per node before split, default 8
 maxDepth?: number // max tree depth, default 8
}
```

---

### `insert(obj)`

Adds an object to the tree. The object must have `x`, `y`, `w`, `h` as numbers. Identity is by reference — the same object reference is what you pass to `move`, `remove`, and `has`.

```ts
tree.insert({ x: 0, y: 0, w: 16, h: 16 })
```

Inserting an already-present object is a no-op.

---

### `move(obj)`

Notifies the tree that the object's position has changed. **You must mutate `obj.x`/`obj.y` before calling `move`** — the tree reads the updated coordinates.

```ts
obj.x += velocity.x * dt
obj.y += velocity.y * dt
tree.move(obj)
```

**Fast path:** if the object's center is still inside the loose bounds of its current node, this is O(1) — no tree traversal. For smoothly moving objects this is the common case.

**Slow path:** if the center escapes, the object is re-bucketed into the correct node. Ancestors are merged if they fall below the object threshold.

Calling `move` on an object that was never inserted is a no-op.

---

### `remove(obj)`

Removes the object from the tree. O(1) swap-remove from the node's array, then walks up to merge under-populated ancestors.

```ts
tree.remove(bullet)
```

---

### `query(rect) → HasBounds[]`

Returns all objects whose bounds overlap the given rectangle. Uses an iterative stack traversal — no recursion, no stack overflow with deep trees.

```ts
const hits = tree.query({ x: 0, y: 0, w: 100, h: 100 })
```

---

### `queryPoint(x, y) → HasBounds[]`

Returns all objects whose bounds contain the given point.

```ts
const under = tree.queryPoint(mouseX, mouseY)
```

---

### `has(obj) → boolean`

Returns `true` if the object is currently in the tree.

---

### `size → number`

Total number of objects currently tracked.

---

### `clear()`

Removes all objects and resets the tree to a single root node.

---

## Types

```ts
import type { Bounds, HasBounds, QuadTreeConfig } from 'loosequad'

// Bounds — a plain axis-aligned rectangle
interface Bounds {
 x: number
 y: number
 w: number
 h: number
}

// HasBounds — anything with x/y/w/h plus optional extra fields
interface HasBounds extends Bounds {
 [key: string]: unknown
}
```

Your objects don't need to extend `HasBounds` explicitly — TypeScript's structural typing handles it. As long as your object has `x`, `y`, `w`, `h` as numbers it will be accepted.

---

## Tuning

### `looseness` (default `2.0`)

Controls how much each node's effective bounds exceed its partition bounds. A value of `2.0` means each cell's loose region is 2× its actual size, centered on the cell.

- **Higher (e.g. 3.0):** more moves are no-ops, fewer tree restructures, but query over-scanning increases — nodes that don't actually contain relevant objects get visited more often.
- **Lower (e.g. 1.5):** tighter cells, better query precision, but move relocations happen more frequently.
- **`1.0`:** degenerates to a standard quadtree (no looseness benefit).

For most game/simulation workloads `2.0` is the right default. If your objects barely move, lower it. If queries are more expensive than moves for your use case, lower it.

### `maxObjects` (default `8`)

Objects per leaf node before the node splits into four children. Lower values produce a deeper tree (better query precision, more memory). Higher values produce a shallower tree (cheaper inserts, coarser queries).

### `maxDepth` (default `8`)

Hard cap on tree depth. Nodes at `maxDepth` will hold more than `maxObjects` if necessary. If you have a large world with many small objects in dense clusters, increasing this improves query precision at the cost of more nodes.

---

## Common patterns

### Game loop

```ts
const tree = new LooseQuadTree({ width: worldW, height: worldH })

// On spawn
tree.insert(entity)

// Each frame
for (const entity of entities) {
 entity.x += entity.vx
 entity.y += entity.vy
 tree.move(entity)
}

// Collision check for a given entity
const candidates = tree.query({
 x: entity.x - entity.w,
 y: entity.y - entity.h,
 w: entity.w * 3,
 h: entity.h * 3,
})

// On death/despawn
tree.remove(entity)
```

### Objects larger than the world cell

Objects wider or taller than half their containing cell are assigned to the parent node rather than a child — the tree stops descending. This is correct behavior; large objects naturally live higher in the tree.

### Objects partially outside world bounds

`insert` and `move` work on object centers. An object whose edges extend outside the world bounds is fine as long as its center is inside. If the center goes outside the world bounds entirely, the object lands at the root node.

---

## Browser + bundler

loosequad ships ESM (`dist/index.js`) and CJS (`dist/index.cjs`) with TypeScript declarations. It has zero runtime dependencies and works in any modern JS environment.

---

## License

MIT
