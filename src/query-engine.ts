import type { Node } from "./node";
import type { Bounds, HasBounds } from "./types";

export function queryRect(root: Node, rect: Bounds): HasBounds[] {
  const results: HasBounds[] = [];
  const stack: Node[] = [root];

  while (stack.length > 0) {
    const node = stack.pop() as Node;

    if (!boundsOverlap(node.looseBounds, rect)) continue;

    for (const obj of node.objects) {
      if (boundsOverlap(obj, rect)) {
        results.push(obj);
      }
    }

    if (node.children) {
      for (const child of node.children) {
        stack.push(child);
      }
    }
  }

  return results;
}

export function queryPoint(root: Node, px: number, py: number): HasBounds[] {
  const results: HasBounds[] = [];
  const stack: Node[] = [root];

  while (stack.length > 0) {
    const node = stack.pop() as Node;

    if (!pointInBounds(px, py, node.looseBounds)) continue;

    for (const obj of node.objects) {
      if (pointInBounds(px, py, obj)) {
        results.push(obj);
      }
    }

    if (node.children) {
      for (const child of node.children) {
        stack.push(child);
      }
    }
  }

  return results;
}

function boundsOverlap(a: Bounds, b: Bounds): boolean {
  return a.x <= b.x + b.w && a.x + a.w >= b.x && a.y <= b.y + b.h && a.y + a.h >= b.y;
}

function pointInBounds(px: number, py: number, b: Bounds): boolean {
  return px >= b.x && px <= b.x + b.w && py >= b.y && py <= b.y + b.h;
}
