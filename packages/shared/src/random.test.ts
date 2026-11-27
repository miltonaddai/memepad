import { describe, expect, it } from "vitest";
import { createRng } from "./random";

describe("seeded rng", () => {
  it("is deterministic for a given seed", () => {
    const a = createRng(42);
    const b = createRng(42);
    expect(Array.from({ length: 5 }, () => a.next())).toEqual(
      Array.from({ length: 5 }, () => b.next()),
    );
  });

  it("produces different sequences for different seeds", () => {
    expect(createRng(1).next()).not.toBe(createRng(2).next());
  });

  it("generates well-formed addresses and hashes", () => {
    const rng = createRng(7);
    expect(rng.address()).toMatch(/^0x[0-9a-f]{40}$/);
    expect(rng.txHash()).toMatch(/^0x[0-9a-f]{64}$/);
  });

  it("keeps ints within bounds and picks from lists", () => {
    const rng = createRng(99);
    for (let i = 0; i < 200; i++) {
      const value = rng.int(3, 6);
      expect(value).toBeGreaterThanOrEqual(3);
      expect(value).toBeLessThanOrEqual(6);
    }
    expect(["a", "b"]).toContain(rng.pick(["a", "b"]));
    expect(() => rng.pick([])).toThrow();
  });
});
