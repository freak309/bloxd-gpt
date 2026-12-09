# Bloxd GPT: Chat Modes + Utility Tools

The existing Groq chat and Schematics Library stay as they are. New features are added around them.

## 1. Chat mode pills
- A row of pills sits above the chat input: **World Code**, **Code Block**, **WorldBuilder**, **Crafting & Modes**. One is active at a time, and World Code is the default.
- The active mode goes with every message to the Groq chat. The server adds mode-specific instructions to the system prompt:
  - World Code: global server events (`onPlayerJoin`, `tick`, etc.)
  - Code Block: click- or power-triggered code that uses `myId`
  - WorldBuilder: exact `//` chat commands and schematic loading
  - Crafting & Modes: recipes, stations, game modes
- The model stays `openai/gpt-oss-120b` with the same Groq key.

## 2. Tools panel
- A header toggle switches the main area between **Chat** and **Tools**. Tools has three tabs.
- The Schematics sidebar stays visible either way.

### Board Code Splitter
- Paste a long script and pick a chunk size (adjustable, default 1,000 characters).
- Splits on line breaks where possible, so no line is cut mid-statement.
- The first line of chunk 1 is always "press to code".
- Each part is a card ("Part 1 of N") with its own Copy button, plus a character count.

### WorldBuilder Command Helper
- Pick a command: `//pos1`, `//pos2`, `//set`, `//replace`, `//stack`, `//walls`, `//schematic load`.
- The form fields change per command: block dropdowns with free-text entry, a from/to block for replace, count and direction for stack, and a schematic picker filled from the existing library.
- Shows the exact command live in a copyable command box.

### Crafting & Station Quick-Lookup
- A search box plus station filter chips: Handcrafting, Workbench, Artisan Bench, Furnace, Salvaging Table, Potion Table.
- Recipe cards show the output item and quantity, each ingredient with its exact count, and a station badge.
- The data lives in an editable file, about 25 starter recipes.

## 3. Shared voxel code/command box
- One reusable dark voxel-style box with a language label and a one-click Copy button that shows "Copied!".
- Used in chat replies, splitter parts and WorldBuilder output.

## Technical details
- `src/components/CodeBox.tsx`: the shared box. `Markdown.tsx` uses it in place of its inline CodeBlock.
- `src/routes/index.tsx`: adds the mode pills and the Chat/Tools view toggle, and sends `mode` in the request body.
- `src/routes/api/chat.ts`: the zod body accepts `mode` as an enum and adds the mode instructions to the system prompt.
- `src/components/tools/BoardSplitter.tsx`, `WorldBuilderHelper.tsx`, `CraftingLookup.tsx`.
- `src/lib/splitBoardCode.ts`: a pure function, with a vitest test for chunk limits, the "press to code" first line and keeping lines whole.
- `src/data/recipes.ts`: typed `{ id, item, qty, station, ingredients: {name, count}[] }`.

## Caveat
The starter recipe counts and the Board character limit are my best guesses, because I can't confirm Bloxd.io's current values. Both live in editable files.
