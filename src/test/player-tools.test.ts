import { describe, expect, it } from "vitest";
import { extractBloxdName } from "@/lib/player-tools";

describe("Bloxd player names", () => {
  it("accepts a username or Bloxd player link", () => {
    expect(extractBloxdName("_Crafty")).toBe("_Crafty");
    expect(extractBloxdName("https://bloxd.io/player/Player_1")).toBe("Player_1");
    expect(extractBloxdName("bloxd.io/player/Player_1/")).toBe("Player_1");
  });

  it("rejects links outside Bloxd and invalid names", () => {
    expect(extractBloxdName("https://example.com/player/Alice")).toBeNull();
    expect(extractBloxdName("../player/Alice")).toBeNull();
    expect(extractBloxdName("name with spaces")).toBeNull();
    expect(extractBloxdName("a".repeat(25))).toBeNull();
  });
});
