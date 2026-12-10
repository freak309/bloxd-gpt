import { describe, expect, it } from "vitest";
import { CHAT_TOPICS, validateChatSearch } from "@/lib/chat-topics";

describe("Shared chat topics", () => {
  it("accepts every existing starter topic", () => {
    for (const topic of Object.keys(CHAT_TOPICS)) {
      expect(validateChatSearch({ topic })).toEqual({ topic });
    }
  });

  it("rejects unknown topics, inherited properties and non-string inputs", () => {
    for (const topic of ["unknown", "constructor", "toString", ["kit"], 123, null]) {
      expect(validateChatSearch({ topic })).toEqual({});
    }
  });

  it("ignores campaign parameters when selecting the chat topic", () => {
    expect(validateChatSearch({ topic: "kit", utm_source: "discord", utm_medium: "social" })).toEqual({ topic: "kit" });
  });
});