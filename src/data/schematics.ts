// Only add entries here when a real, verified native schematic file is available.
export type SchematicCategory = "PvP/Bedwars" | "Houses" | "Parkour" | "Pixel Art";

export interface Schematic {
  id: string;
  name: string;
  category: SchematicCategory;
  description: string;
}

export const CATEGORIES = ["All", "PvP/Bedwars", "Houses", "Parkour", "Pixel Art"] as const;

export const schematics: Schematic[] = [];
