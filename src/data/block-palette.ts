// Root names verified against Bloxdy/code-api BLOCK_NAMES.txt.
// Colors are representative preview swatches, not sampled game textures.
export const BLOCK_FAMILIES = ["Wool", "Concrete", "Baked Clay", "Painted Planks", "Wood", "Stone", "Glass"] as const;
export type BlockFamily = typeof BLOCK_FAMILIES[number];
export type BlockColor = { id: string; color: string; family: BlockFamily };
const dyes = [
  ["White", "#e8e6df"], ["Orange", "#dc813b"], ["Magenta", "#b650ac"],
  ["Light Blue", "#6ba5cf"], ["Yellow", "#eac548"], ["Lime", "#86b946"],
  ["Pink", "#dd92ae"], ["Gray", "#53565b"], ["Light Gray", "#a3a49e"],
  ["Cyan", "#30949b"], ["Purple", "#7449a6"], ["Blue", "#3e559f"],
  ["Brown", "#80573d"], ["Green", "#52793c"], ["Red", "#b6443d"], ["Black", "#26282e"],
] as const;
const colored = (["Wool", "Concrete", "Baked Clay", "Painted Planks", "Glass"] as const).flatMap(family =>
  dyes.map(([name, color]) => ({ id: `${name} ${family === "Painted Planks" ? "Planks" : family}`, color, family })));
export const BLOCK_PALETTE: BlockColor[] = [...colored,
  { id: "Maple Wood Planks", color: "#b38b57", family: "Wood" },
  { id: "Pine Wood Planks", color: "#725338", family: "Wood" },
  { id: "Aspen Wood Planks", color: "#d4c192", family: "Wood" },
  { id: "Maple Log", color: "#795334", family: "Wood" },
  { id: "Stone", color: "#858585", family: "Stone" },
  { id: "Stone Bricks", color: "#777c7b", family: "Stone" },
  { id: "Mossy Stone Bricks", color: "#727e59", family: "Stone" },
  { id: "Grass Block", color: "#6f9845", family: "Stone" },
  { id: "Dirt", color: "#8b6645", family: "Stone" },
  { id: "Baked Clay", color: "#b97c5e", family: "Baked Clay" },
  { id: "Glass", color: "#b2d6d6", family: "Glass" },
];
export const THEMES = ["Medieval", "Modern", "Nature", "Neon", "All Bloxd Blocks"] as const;
export type Theme = typeof THEMES[number];
export function themePalette(theme: Theme): BlockColor[] {
  if (theme === "All Bloxd Blocks") return BLOCK_PALETTE;
  const ids: Record<Exclude<Theme, "All Bloxd Blocks">, string[]> = {
    Medieval: ["Stone", "Stone Bricks", "Mossy Stone Bricks", "Maple Wood Planks", "Pine Wood Planks", "Maple Log", "Glass", "Baked Clay"],
    Modern: ["White Concrete", "Gray Concrete", "Black Concrete", "Glass", "Light Blue Glass", "Aspen Wood Planks"],
    Nature: ["Grass Block", "Dirt", "Maple Log", "Maple Wood Planks", "Green Wool", "Lime Wool", "Mossy Stone Bricks", "Stone"],
    Neon: ["Cyan Concrete", "Magenta Concrete", "Lime Concrete", "Purple Concrete", "Black Concrete", "White Concrete", "Cyan Glass"],
  };
  return BLOCK_PALETTE.filter(b => ids[theme].includes(b.id));
}
