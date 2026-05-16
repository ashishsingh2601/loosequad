import { describe, expect, it } from "vitest";
import { LooseQuadTree } from "../src";

describe("stress tests", () => {
  it("handles 50K inserts without stack overflow", () => {
    const tree = new LooseQuadTree({ width: 10000, height: 10000 });

    for (let i = 0; i < 50000; i++) {
      tree.insert({
        x: Math.random() * 9990,
        y: Math.random() * 9990,
        w: 10,
        h: 10,
      });
    }

    expect(tree.size).toBe(50000);
  });

  it("handles 50K queries without stack overflow", () => {
    const tree = new LooseQuadTree({ width: 10000, height: 10000 });
    const objects = Array.from({ length: 10000 }, () => ({
      x: Math.random() * 9990,
      y: Math.random() * 9990,
      w: 10,
      h: 10,
    }));

    for (const obj of objects) tree.insert(obj);

    for (let i = 0; i < 50000; i++) {
      const results = tree.query({
        x: Math.random() * 9000,
        y: Math.random() * 9000,
        w: 100,
        h: 100,
      });
      expect(results).toBeInstanceOf(Array);
    }
  });

  it("handles 50K moves without stack overflow", () => {
    const tree = new LooseQuadTree({ width: 10000, height: 10000 });
    const objects = Array.from({ length: 1000 }, () => ({
      x: Math.random() * 9990,
      y: Math.random() * 9990,
      w: 10,
      h: 10,
    }));

    for (const obj of objects) tree.insert(obj);

    for (let frame = 0; frame < 50; frame++) {
      for (const obj of objects) {
        obj.x += (Math.random() - 0.5) * 20;
        obj.y += (Math.random() - 0.5) * 20;
        obj.x = Math.max(0, Math.min(9990, obj.x));
        obj.y = Math.max(0, Math.min(9990, obj.y));
        tree.move(obj);
      }
    }

    expect(tree.size).toBe(1000);
  });

  it("correctness: all moved objects are still queryable", () => {
    const tree = new LooseQuadTree({ width: 1000, height: 1000 });
    const objects = Array.from({ length: 500 }, (_, i) => ({
      x: Math.random() * 980 + 10,
      y: Math.random() * 980 + 10,
      w: 10,
      h: 10,
      id: i,
    }));

    for (const obj of objects) tree.insert(obj);

    for (const obj of objects) {
      obj.x = Math.random() * 980 + 10;
      obj.y = Math.random() * 980 + 10;
      tree.move(obj);
    }

    // Verify tree still has all objects
    expect(tree.size).toBe(500);

    for (const obj of objects) {
      expect(tree.has(obj)).toBe(true);
      const results = tree.queryPoint(obj.x + obj.w / 2, obj.y + obj.h / 2);
      expect(results).toContain(obj);
    }
  });
});
