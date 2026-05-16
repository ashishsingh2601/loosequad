import type { Bounds, HasBounds } from "./types";

export class Node {
  bounds: Bounds;
  looseBounds: Bounds;
  objects: HasBounds[];
  children: Node[] | null;
  depth: number;
  parent: Node | null;

  constructor(bounds: Bounds, depth: number, parent: Node | null, looseness: number) {
    this.bounds = bounds;
    this.looseBounds = computeLooseBounds(bounds, looseness);
    this.objects = [];
    this.children = null;
    this.depth = depth;
    this.parent = parent;
  }

  split(looseness: number): void {
    const { x, y, w, h } = this.bounds;
    const halfW = w / 2;
    const halfH = h / 2;
    const nextDepth = this.depth + 1;

    this.children = [
      new Node({ x, y, w: halfW, h: halfH }, nextDepth, this, looseness),
      new Node({ x: x + halfW, y, w: halfW, h: halfH }, nextDepth, this, looseness),
      new Node({ x, y: y + halfH, w: halfW, h: halfH }, nextDepth, this, looseness),
      new Node({ x: x + halfW, y: y + halfH, w: halfW, h: halfH }, nextDepth, this, looseness),
    ];
  }

  merge(): void {
    if (!this.children) return;
    for (const child of this.children) {
      for (const obj of child.objects) {
        this.objects.push(obj);
      }
    }
    this.children = null;
  }

  totalObjects(): number {
    let count = this.objects.length;
    if (this.children) {
      for (const child of this.children) {
        count += child.totalObjects();
      }
    }
    return count;
  }
}

function computeLooseBounds(bounds: Bounds, looseness: number): Bounds {
  const expandW = (bounds.w * (looseness - 1)) / 2;
  const expandH = (bounds.h * (looseness - 1)) / 2;
  return {
    x: bounds.x - expandW,
    y: bounds.y - expandH,
    w: bounds.w * looseness,
    h: bounds.h * looseness,
  };
}
