import { describe, expect, it } from "vitest";
import { splitBoardCode, BOARD_HEADER } from "@/lib/splitBoardCode";

describe("splitBoardCode", () => {
  const script = Array.from({ length: 60 }, (_, i) => `api.log("line number ${i}");`).join("\n");

  it("starts the first chunk with press to code", () => {
    const parts = splitBoardCode(script, 300);
    expect(parts[0]?.split("\n")[0]).toBe(BOARD_HEADER);
    expect(parts[1]?.startsWith(BOARD_HEADER)).toBe(false);
  });

  it("keeps every chunk within the limit", () => {
    for (const p of splitBoardCode(script, 300)) expect(p.length).toBeLessThanOrEqual(300);
  });

  it("keeps lines whole and loses nothing", () => {
    const parts = splitBoardCode(script, 300);
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.join("\n")).toBe(`${BOARD_HEADER}\n${script}`);
  });

  it("returns nothing for empty input", () => {
    expect(splitBoardCode("   ", 300)).toEqual([]);
  });
});
