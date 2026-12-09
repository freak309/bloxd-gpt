// Edit this list when you add real .bloxdschem files to public/schematics/.
export type SchematicCategory = "PvP/Bedwars" | "Houses" | "Parkour" | "Pixel Art";

export interface Schematic {
  id: string;
  name: string;
  category: SchematicCategory;
  description: string;
  fileUrl: string;
  loadCommand: string;
}

export const CATEGORIES = ["All", "PvP/Bedwars", "Houses", "Parkour", "Pixel Art"] as const;

export const schematics: Schematic[] = [
  {
    id: "medieval-starter-house",
    name: "Medieval Starter House",
    category: "Houses",
    description: "Cozy oak & cobblestone cottage with a loft, fireplace and chest room.",
    fileUrl: "/schematics/sample.bloxdschem",
    loadCommand: "//schematic load medieval-starter-house",
  },
  {
    id: "bedwars-4v4-arena",
    name: "4v4 Bedwars Arena",
    category: "PvP/Bedwars",
    description: "Four team islands, diamond generators and a central emerald island.",
    fileUrl: "/schematics/sample.bloxdschem",
    loadCommand: "//schematic load bedwars-4v4-arena",
  },
  {
    id: "neon-parkour-tower",
    name: "Neon Parkour Tower",
    category: "Parkour",
    description: "40-stage vertical climb with glowing checkpoints and lava traps.",
    fileUrl: "/schematics/sample.bloxdschem",
    loadCommand: "//schematic load neon-parkour-tower",
  },
  {
    id: "spawn-hub-castle",
    name: "Spawn Hub Castle",
    category: "Houses",
    description: "Grand stone castle lobby with portal rooms for each game mode.",
    fileUrl: "/schematics/sample.bloxdschem",
    loadCommand: "//schematic load spawn-hub-castle",
  },
  {
    id: "bridge-duel-1v1",
    name: "1v1 Bridge Duel Map",
    category: "PvP/Bedwars",
    description: "Classic bridge duel with two goal pits and a narrow centre bridge.",
    fileUrl: "/schematics/sample.bloxdschem",
    loadCommand: "//schematic load bridge-duel-1v1",
  },
  {
    id: "pixel-diamond-sword",
    name: "Pixel Art Diamond Sword",
    category: "Pixel Art",
    description: "Giant 32x32 diamond sword built from wool and glass blocks.",
    fileUrl: "/schematics/sample.bloxdschem",
    loadCommand: "//schematic load pixel-diamond-sword",
  },
];
