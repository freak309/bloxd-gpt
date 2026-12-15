import { createServerFn } from "@tanstack/react-start";
import { studioInput } from "./studio";
import { generateStudioBuild } from "./studio.server";
export const generateSchematic = createServerFn({ method: "POST" })
  .inputValidator((data) => studioInput.parse(data))
  .handler(async ({ data }) => {
    const key=process.env["GROQ_API_KEY"];
    if (!key) return { build: null, error: "Groq is not configured." };
    try { return { build: await generateStudioBuild(data,key), error: null }; }
    catch (error) { return { build: null, error: error instanceof Error && !error.name.includes("Zod") ? error.message : "Groq returned an invalid design. Try again." }; }
  });
