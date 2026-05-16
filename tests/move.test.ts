import { describe, expect, it } from "vitest";
import { LooseQuadTree } from "../src";

describe("LooseQuadTree.move", () => {
  it("no-op when object stays within loose bounds (fast path)", () => {
    const tree = new LooseQuadTree({ width: 100, height: 100 });
    const obj = { x: 10, y: 10, w: 10, h: 10 };
    tree.insert(obj);

    obj.x = 12;
    tree.move(obj);
    expect(tree.has(obj)).toBe(true);
    expect(tree.size).toBe(1);
  });

  it("relocates when object moves far", () => {
    const tree = new LooseQuadTree({ width: 100, height: 100, maxObjects: 2 });
    tree.insert({ x: 10, y: 10, w: 5, h: 5 });
    tree.insert({ x: 60, y: 60, w: 5, h: 5 });
    tree.insert({ x: 80, y: 80, w: 5, h: 5 });

    const mover = { x: 10, y: 10, w: 5, h: 5 };
    tree.insert(mover);

    mover.x = 85;
    mover.y = 85;
    tree.move(mover);

    expect(tree.has(mover)).toBe(true);
    const results = tree.query({ x: 70, y: 70, w: 30, h: 30 });
    expect(results).toContain(mover);
  });

  it("move on non-inserted object is a no-op", () => {
    const tree = new LooseQuadTree({ width: 100, height: 100 });
    const obj = { x: 10, y: 10, w: 5, h: 5 };
    tree.move(obj);
    expect(tree.size).toBe(0);
  });

  it("object still queryable after move", () => {
    const tree = new LooseQuadTree({ width: 200, height: 200 });
    const obj = { x: 10, y: 10, w: 10, h: 10 };
    tree.insert(obj);

    obj.x = 150;
    obj.y = 150;
    tree.move(obj);

    const results = tree.query({ x: 140, y: 140, w: 30, h: 30 });
    expect(results).toContain(obj);

    const oldArea = tree.query({ x: 0, y: 0, w: 30, h: 30 });
    expect(oldArea).not.toContain(obj);
  });

  it("handles many consecutive moves", () => {
    const tree = new LooseQuadTree({ width: 1000, height: 1000 });
    const obj = { x: 0, y: 0, w: 10, h: 10 };
    tree.insert(obj);

    for (let i = 0; i < 100; i++) {
      obj.x = i * 10;
      obj.y = i * 10;
      tree.move(obj);
    }

    expect(tree.has(obj)).toBe(true);
    expect(tree.size).toBe(1);
    const results = tree.query({ x: 980, y: 980, w: 30, h: 30 });
    expect(results).toContain(obj);
  });
});
