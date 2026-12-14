import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { schematics } from "@/data/schematics";

const Body = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(8000) }))
    .min(1)
    .max(40),
  mode: z.enum(["world", "codeblock", "worldbuilder", "crafting"]).optional(),
});

const MODE_PROMPTS: Record<string, string> = {
  world: "ACTIVE MODE: World Code. Write global server code using events like onPlayerJoin, onPlayerChat, tick. Label it World Code.",
  codeblock: "ACTIVE MODE: Code Block. Write code for a clickable/powered Code Block, using myId as the triggering player. Keep it short enough for a board.",
  worldbuilder: "ACTIVE MODE: WorldBuilder. Answer with exact copyable chat commands (//pos1, //pos2, //set, //replace, //stack, //walls, //schematic load, //paste) in fenced ```text blocks, step by step.",
  crafting: "ACTIVE MODE: Crafting & Modes. Explain Bloxd.io recipes, exact material counts and required stations (Handcrafting, Workbench, Artisan Bench, Furnace, Salvaging Table, Potion Table) and game modes. Say when you are unsure of an exact count.",
};

function systemPrompt(mode?: string) {
  const list = schematics
    .map((s) => `- ${s.name} [${s.category}] — ${s.description} (load: ${s.loadCommand})`)
    .join("\n");
  return `You are "Bloxd GPT", an expert in Bloxd.io World Code, Code Blocks, and Schematics. Be concise and friendly.

STRICT RULES:
1. Bloxd.io uses a custom sandboxed JavaScript API (api.*), NOT browser JS (window, document, fetch do not exist) and NOT Minecraft commands.
2. Always use valid Bloxd API methods such as api.setBlock(x, y, z, blockName), api.getBlock(x, y, z), api.giveItem(playerId, itemName, amount), api.sendMessage(playerId, message, {color: ...}), api.setPosition(playerId, x, y, z), api.getPlayerIds(), and event callbacks like onPlayerJoin(playerId), onPlayerChat(playerId, message), onPlayerKilledOtherPlayer(attackerId, victimId), and tick(dt).
3. Distinguish between World Code (global server events) and Code Blocks (triggered when clicked/powered, where myId is the player who triggered it). Always state which one the code is for.
4. When a user asks for a schematic, check the available schematics list below, recommend the closest match, tell them they can download it from the left sidebar (Schematics Library), and explain how to load it in-game using World Edit / schematic commands (//schematic load <name> and //paste).
5. Put all code in fenced \`\`\`javascript blocks.

AVAILABLE SCHEMATICS:
${list}

${MODE_PROMPTS[mode ?? "world"]}`;
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const parsed = Body.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return new Response("Invalid request", { status: 400 });
        const key = process.env["GROQ_API_KEY"];
        if (!key) return new Response("AI is not configured", { status: 500 });

        const upstream = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "openai/gpt-oss-120b",
            stream: true,
            temperature: 0.4,
            messages: [{ role: "system", content: systemPrompt(parsed.data.mode) }, ...parsed.data.messages],
          }),
        });
        if (!upstream.ok || !upstream.body) {
          console.error("Groq error", upstream.status, await upstream.text().catch(() => ""));
          const msg = upstream.status === 429 ? "Rate limited, try again in a moment." : "AI service error.";
          return new Response(msg, { status: upstream.status === 429 ? 429 : 502 });
        }
        return new Response(upstream.body, {
          headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-store" },
        });
      },
    },
  },
});
