import { describe, expect, it } from "vitest";
import { LooseQuadTree } from "../src";

describe("LooseQuadTree", () => {
  it("creates with required config", () => {
    const tree = new LooseQuadTree({ width: 800, height: 600 });
    expect(tree.size).toBe(0);
  });

  it("insert adds object and increases size", () => {
    const tree = new LooseQuadTree({ width: 800, height: 600 });
    const obj = { x: 10, y: 10, w: 20, h: 20 };
    tree.insert(obj);
    expect(tree.size).toBe(1);
    expect(tree.has(obj)).toBe(true);
  });

  it("insert duplicate is a no-op", () => {
    const tree = new LooseQuadTree({ width: 800, height: 600 });
    const obj = { x: 10, y: 10, w: 20, h: 20 };
    tree.insert(obj);
    tree.insert(obj);
    expect(tree.size).toBe(1);
  });

  it("insert triggers split when maxObjects exceeded", () => {
    const tree = new LooseQuadTree({ width: 100, height: 100, maxObjects: 2, maxDepth: 4 });
    tree.insert({ x: 10, y: 10, w: 5, h: 5 });
    tree.insert({ x: 20, y: 20, w: 5, h: 5 });
    tree.insert({ x: 30, y: 30, w: 5, h: 5 });
    expect(tree.size).toBe(3);
  });

  it("insert stores large objects at higher nodes", () => {
    const tree = new LooseQuadTree({ width: 100, height: 100, maxObjects: 2, maxDepth: 4 });
    tree.insert({ x: 10, y: 10, w: 5, h: 5 });
    tree.insert({ x: 60, y: 60, w: 5, h: 5 });
    tree.insert({ x: 80, y: 80, w: 5, h: 5 });
    const big = { x: 0, y: 0, w: 90, h: 90 };
    tree.insert(big);
    expect(tree.has(big)).toBe(true);
    expect(tree.size).toBe(4);
  });

  it("insert handles out-of-bounds objects (stores at root)", () => {
    const tree = new LooseQuadTree({ width: 100, height: 100 });
    const obj = { x: -500, y: -500, w: 10, h: 10 };
    tree.insert(obj);
    expect(tree.has(obj)).toBe(true);
    expect(tree.size).toBe(1);
  });

  it("has returns false for non-inserted objects", () => {
    const tree = new LooseQuadTree({ width: 800, height: 600 });
    expect(tree.has({ x: 0, y: 0, w: 1, h: 1 })).toBe(false);
  });

  it("clear removes all objects", () => {
    const tree = new LooseQuadTree({ width: 800, height: 600 });
    tree.insert({ x: 10, y: 10, w: 20, h: 20 });
    tree.insert({ x: 50, y: 50, w: 20, h: 20 });
    tree.clear();
    expect(tree.size).toBe(0);
  });
});
