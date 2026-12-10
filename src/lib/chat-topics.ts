export const CHAT_TOPICS = {
  kit: "Write a kit selector script",
  leaderboard: "Create a kill streak leaderboard",
  bedwars: "Give me a Bedwars map schematic",
  schematics: "How do I load a schematic?",
} as const;

export type ChatTopic = keyof typeof CHAT_TOPICS;

export function validateChatSearch(search: Record<string, unknown>): { topic?: ChatTopic } {
  const topic = search["topic"];
  if (typeof topic === "string" && Object.hasOwn(CHAT_TOPICS, topic)) {
    return { topic: topic as ChatTopic };
  }
  return {};
}