// Starter Bloxd.io recipes — best-guess counts; edit freely.
export const STATIONS = ["Handcrafting", "Workbench", "Artisan Bench", "Furnace", "Salvaging Table", "Potion Table"] as const;
export type Station = (typeof STATIONS)[number];
export interface Recipe { id: string; item: string; qty: number; station: Station; ingredients: { name: string; count: number }[] }

const r = (id: string, item: string, qty: number, station: Station, ...ing: [string, number][]): Recipe => ({
  id, item, qty, station, ingredients: ing.map(([name, count]) => ({ name, count })),
});

export const recipes: Recipe[] = [
  r("planks", "Oak Planks", 4, "Handcrafting", ["Oak Log", 1]),
  r("stick", "Stick", 4, "Handcrafting", ["Oak Planks", 2]),
  r("workbench", "Workbench", 1, "Handcrafting", ["Oak Planks", 4]),
  r("torch", "Torch", 4, "Handcrafting", ["Stick", 1], ["Coal", 1]),
  r("chest", "Chest", 1, "Workbench", ["Oak Planks", 8]),
  r("wood-sword", "Wooden Sword", 1, "Workbench", ["Oak Planks", 2], ["Stick", 1]),
  r("wood-pick", "Wooden Pickaxe", 1, "Workbench", ["Oak Planks", 3], ["Stick", 2]),
  r("stone-sword", "Stone Sword", 1, "Workbench", ["Cobblestone", 2], ["Stick", 1]),
  r("stone-pick", "Stone Pickaxe", 1, "Workbench", ["Cobblestone", 3], ["Stick", 2]),
  r("furnace", "Furnace", 1, "Workbench", ["Cobblestone", 8]),
  r("artisan", "Artisan Bench", 1, "Workbench", ["Oak Planks", 6], ["Iron Bar", 2]),
  r("door", "Oak Door", 1, "Workbench", ["Oak Planks", 6]),
  r("ladder", "Ladder", 3, "Workbench", ["Stick", 7]),
  r("iron-bar", "Iron Bar", 1, "Furnace", ["Iron Ore", 1], ["Coal", 1]),
  r("gold-bar", "Gold Bar", 1, "Furnace", ["Gold Ore", 1], ["Coal", 1]),
  r("glass", "Glass", 1, "Furnace", ["Sand", 1]),
  r("brick", "Brick", 1, "Furnace", ["Clay", 1]),
  r("iron-sword", "Iron Sword", 1, "Artisan Bench", ["Iron Bar", 2], ["Stick", 1]),
  r("iron-pick", "Iron Pickaxe", 1, "Artisan Bench", ["Iron Bar", 3], ["Stick", 2]),
  r("iron-chest", "Iron Chestplate", 1, "Artisan Bench", ["Iron Bar", 8]),
  r("diamond-sword", "Diamond Sword", 1, "Artisan Bench", ["Diamond", 2], ["Stick", 1]),
  r("bow", "Bow", 1, "Artisan Bench", ["Stick", 3], ["String", 3]),
  r("arrow", "Arrow", 4, "Artisan Bench", ["Stick", 1], ["Flint", 1], ["Feather", 1]),
  r("salvage-table", "Salvaging Table", 1, "Workbench", ["Cobblestone", 4], ["Iron Bar", 2]),
  r("salvage-iron", "Iron Bar (salvaged)", 2, "Salvaging Table", ["Iron Sword", 1]),
  r("potion-table", "Potion Table", 1, "Artisan Bench", ["Glass", 3], ["Gold Bar", 1]),
  r("heal-potion", "Healing Potion", 1, "Potion Table", ["Glass Bottle", 1], ["Red Apple", 2]),
  r("speed-potion", "Speed Potion", 1, "Potion Table", ["Glass Bottle", 1], ["Sugar", 2]),
];
