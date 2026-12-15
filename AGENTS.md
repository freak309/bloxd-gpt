<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- AI chat calls Groq directly (openai/gpt-oss-120b; llama-3.3 not available on the key, GROQ_API_KEY) from the server route src/routes/api/chat.ts, not Lovable AI — user requirement.
- Schematics list lives in src/data/schematics.ts; files in public/schematics/ — easy for the owner to edit.
- Share existing chat starters through validated `topic` search parameters; prefill without automatically sending so opening a shared link never spends API usage.
- Keep homepage canonical and social URL metadata on the leaf route, excluding campaign and topic parameters, so shared prompts resolve to one indexed page.
- Keep Schematic Studio at /studio with URL-backed mode tabs; isolate browser-only viewer imports behind ClientOnly/lazy so the existing chat continues to SSR unchanged.
- Studio AI uses the existing Groq model through studio.functions.ts and a server-only helper; validate palettes, coordinates and expansion budgets before exposing voxel data.
- Studio image conversion and schematic rules stay in pure studio.ts with tests; uploads remain in the browser and exports are generated from the same complete voxel array as material counts.
- Render Studio voxels as one exposed-face geometry with internal faces culled, demand-driven frames and local procedural textures to bound draw calls without external assets.
- Export Studio JSON as explicitly non-native interchange data; never label it .bloxdschem until its binary format is verified against real game exports.
