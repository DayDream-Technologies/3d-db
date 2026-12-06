import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchIfChanged, hashBodyText, resolveLiveUrl } from "./livePoll";

describe("resolveLiveUrl", () => {
  it("leaves absolute URLs alone and prefixes app-relative paths", () => {
    expect(resolveLiveUrl("https://example.com/schema.json")).toBe(
      "https://example.com/schema.json"
    );
    expect(resolveLiveUrl("http://127.0.0.1:4176/schema")).toBe(
      "http://127.0.0.1:4176/schema"
    );
    expect(resolveLiveUrl("file:///tmp/schema.json")).toBe("file:///tmp/schema.json");
    expect(resolveLiveUrl("/samples/live.json")).toBe("/samples/live.json");
    expect(resolveLiveUrl("samples/live.json")).toBe("/samples/live.json");
  });
});

describe("hashBodyText", () => {
  it("is stable for the same text and different for other text", async () => {
    const a = await hashBodyText('{"tables":[]}');
    expect(a).toBe(await hashBodyText('{"tables":[]}'));
    expect(a).not.toBe(await hashBodyText('{"tables":[{}]}'));
    expect(a).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("fetchIfChanged", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("returns the body when the hash is new and null when it matches", async () => {
    const body = '{"name":"live"}';
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: true,
        status: 200,
        statusText: "OK",
        text: async () => body,
      }))
    );
    const first = await fetchIfChanged("/samples/live.json", null);
    expect(first?.text).toBe(body);
    const second = await fetchIfChanged("/samples/live.json", first?.hash ?? null);
    expect(second).toBeNull();
  });

  it("throws when the poll response is not ok", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: false,
        status: 404,
        statusText: "Not Found",
        text: async () => "",
      }))
    );
    await expect(fetchIfChanged("https://example.com/missing.json", null)).rejects.toThrow(
      /Live poll failed: 404/
    );
  });
});
