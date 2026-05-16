import { describe, expect, it } from "vitest";
import { LooseQuadTree } from "../src";

describe("LooseQuadTree.remove", () => {
  it("removes an inserted object", () => {
    const tree = new LooseQuadTree({ width: 100, height: 100 });
    const obj = { x: 10, y: 10, w: 5, h: 5 };
    tree.insert(obj);
    tree.remove(obj);
    expect(tree.has(obj)).toBe(false);
    expect(tree.size).toBe(0);
  });

  it("remove on non-inserted object is a no-op", () => {
    const tree = new LooseQuadTree({ width: 100, height: 100 });
    const obj = { x: 10, y: 10, w: 5, h: 5 };
    tree.remove(obj);
    expect(tree.size).toBe(0);
  });

  it("removed object no longer appears in queries", () => {
    const tree = new LooseQuadTree({ width: 100, height: 100 });
    const obj = { x: 10, y: 10, w: 5, h: 5 };
    tree.insert(obj);
    tree.remove(obj);

    const results = tree.query({ x: 0, y: 0, w: 50, h: 50 });
    expect(results).not.toContain(obj);
  });

  it("triggers merge when objects drop below threshold", () => {
    const tree = new LooseQuadTree({ width: 100, height: 100, maxObjects: 2 });
    const obj1 = { x: 10, y: 10, w: 5, h: 5 };
    const obj2 = { x: 60, y: 60, w: 5, h: 5 };
    const obj3 = { x: 80, y: 80, w: 5, h: 5 };
    tree.insert(obj1);
    tree.insert(obj2);
    tree.insert(obj3);

    tree.remove(obj2);
    tree.remove(obj3);

    expect(tree.has(obj1)).toBe(true);
    const results = tree.query({ x: 0, y: 0, w: 50, h: 50 });
    expect(results).toContain(obj1);
  });

  it("handles remove after move", () => {
    const tree = new LooseQuadTree({ width: 100, height: 100 });
    const obj = { x: 10, y: 10, w: 5, h: 5 };
    tree.insert(obj);

    obj.x = 80;
    obj.y = 80;
    tree.move(obj);
    tree.remove(obj);

    expect(tree.has(obj)).toBe(false);
    expect(tree.size).toBe(0);
  });
});
