import { beforeEach, describe, expect, it, vi } from "vitest";

const invoke = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));

const KEY = "qv-entropy-v1";
const stored = () => JSON.parse(localStorage.getItem(KEY) ?? "[]") as number[];
const load = () => import("./quantumEntropy");

beforeEach(() => {
  vi.resetModules();
  invoke.mockReset();
  localStorage.clear();
});

describe("quantum entropy pool", () => {
  it("draws at once from local entropy while the network hangs", async () => {
    invoke.mockReturnValue(new Promise(() => {}));
    const { randomInt, getLastEntropySource } = await load();
    for (let i = 0; i < 10; i++) expect(await randomInt(22)).toBeLessThan(22);
    expect(getLastEntropySource()).toBe("local");
    expect(invoke).toHaveBeenCalledTimes(1);
  });

  it("does not ask again straight after a failed refill", async () => {
    invoke.mockResolvedValue({ data: { source: "unavailable", data: [] }, error: null });
    const { primeEntropyPool } = await load();
    primeEntropyPool();
    await new Promise((r) => setTimeout(r, 0));
    primeEntropyPool();
    expect(invoke).toHaveBeenCalledTimes(1);
  });

  it("stores fetched numbers and still uses them after a reload with no network", async () => {
    invoke.mockResolvedValue({ data: { data: Array.from({ length: 512 }, (_, i) => i % 256) }, error: null });
    (await load()).primeEntropyPool();
    await vi.waitFor(() => expect(stored()).toHaveLength(512));

    vi.resetModules();
    invoke.mockReset().mockRejectedValue(new Error("offline"));
    const { takeBytes } = await load();
    expect(await takeBytes(3)).toEqual({ bytes: [0, 1, 2], source: "quantum" });
    expect(stored()).toHaveLength(509);
  });

  it("ignores corrupt stored data", async () => {
    invoke.mockReturnValue(new Promise(() => {}));
    localStorage.setItem(KEY, '["x", 999, 7]');
    const { takeBytes } = await load();
    expect(await takeBytes(1)).toEqual({ bytes: [7], source: "quantum" });
    localStorage.setItem(KEY, "not json");
    expect((await takeBytes(1)).source).toBe("local");
  });
});
