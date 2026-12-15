import { expandAiBuild, type studioInput } from "./studio";
import { themePalette } from "@/data/block-palette";
import type { z } from "zod";
export async function generateStudioBuild(input: z.infer<typeof studioInput>, key: string) {
  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    signal: AbortSignal.timeout(60000),
    body: JSON.stringify({ model: "openai/gpt-oss-120b", temperature: 0.5, max_completion_tokens: 6000, response_format: { type: "json_object" }, messages: [
      { role: "system", content: `You design attractive Bloxd.io voxel builds. Return only a JSON object {"name":"Build name","boxes":[{"from":[x,y,z],"to":[x,y,z],"blockId":"exact allowed name","hollow":false}]}. Each box fills INCLUSIVE integer coordinates; hollow true only draws its six outer faces. Later boxes overwrite earlier boxes. Use 15-70 boxes, at most 120. The server expands boxes to a structured array of {x,y,z,blockId}. Coordinates must be 0 to ${input.size-1}; Y is up. Maximum 32768 distinct blocks; prefer hollow walls, floors, pillars, windows and a detailed roof to solid masses. Design a recognizable, balanced build with contrasting trim. Do not include explanations or executable code. Only these block names are allowed: ${themePalette(input.theme).map(b=>b.id).join(", ")}. Neon is a color theme, do not invent emissive block names. Do not use Air.` },
      { role: "user", content: `Create a ${input.size}×${input.size}×${input.size} ${input.theme} build: ${input.prompt}` },
    ] }),
  });
  if (!response.ok) {
    console.error("Studio Groq request failed", response.status);
    throw new Error(response.status === 429 ? "Groq is busy or your usage limit was reached. Try again later." : "Groq could not generate this build. Try again.");
  }
  const body = await response.json() as { choices?: { message?: { content?: string } }[] };
  const text=body.choices?.[0]?.message?.content;
  if (!text) throw new Error("Groq returned no design. Try again.");
  let raw: unknown;
  try { raw=JSON.parse(text); } catch { throw new Error("Groq returned an incomplete design. Try again with a simpler prompt."); }
  return expandAiBuild(raw,input);
}
