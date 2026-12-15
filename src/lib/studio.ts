import { z } from "zod";
import { BLOCK_PALETTE, THEMES, themePalette, type BlockColor } from "@/data/block-palette";
export type Voxel = { x: number; y: number; z: number; blockId: string };
export type Build = { name: string; dimensions: [number, number, number]; voxels: Voxel[] };
export const MAX_VOXELS = 32768;
export const studioInput = z.object({ prompt: z.string().trim().min(3).max(1200), size: z.union([z.literal(16), z.literal(32), z.literal(64)]), theme: z.enum(THEMES) });
export const aiBuildSchema = z.object({ name: z.string().min(1).max(80), boxes: z.array(z.object({
  from: z.tuple([z.number().int(), z.number().int(), z.number().int()]),
  to: z.tuple([z.number().int(), z.number().int(), z.number().int()]),
  blockId: z.string(), hollow: z.boolean(),
})).min(1).max(120) });
export function expandAiBuild(raw: unknown, input: z.infer<typeof studioInput>): Build {
  const plan = aiBuildSchema.parse(raw);
  const allowed = new Set(themePalette(input.theme).map(b => b.id));
  const voxels = new Map<string, Voxel>();
  let operations = 0;
  for (const box of plan.boxes) {
    if (!allowed.has(box.blockId)) throw new Error("The AI used a block outside the selected palette. Try again.");
    for (let axis = 0; axis < 3; axis++) {
      const a = box.from[axis] ?? -1, b = box.to[axis] ?? -1;
      if (a < 0 || b >= input.size || a > b) throw new Error("The AI returned coordinates outside the selected size. Try again.");
    }
    for (let x = box.from[0]; x <= box.to[0]; x++) for (let y = box.from[1]; y <= box.to[1]; y++) for (let z = box.from[2]; z <= box.to[2]; z++) {
      if (++operations > 2000000) throw new Error("This design is too complex. Try a simpler prompt.");
      if (box.hollow && x !== box.from[0] && x !== box.to[0] && y !== box.from[1] && y !== box.to[1] && z !== box.from[2] && z !== box.to[2]) continue;
      voxels.set(`${x},${y},${z}`, { x, y, z, blockId: box.blockId });
      if (voxels.size > MAX_VOXELS) throw new Error("This design exceeds 32,768 blocks. Try a smaller or hollow build.");
    }
  }
  return { name: plan.name, dimensions: [input.size, input.size, input.size], voxels: [...voxels.values()] };
}
export function materialCounts(voxels: Voxel[]) {
  const counts = new Map<string, number>();
  for (const v of voxels) counts.set(v.blockId, (counts.get(v.blockId) ?? 0) + 1);
  return [...counts].map(([blockId, count]) => ({ blockId, count })).sort((a,b) => b.count - a.count || a.blockId.localeCompare(b.blockId));
}
export function fitDimensions(width: number, height: number, aspect: number, axis: "width" | "height"): [number, number] {
  if (axis === "width") { const w = Math.max(16, Math.min(128, Math.round(width))); return [w, Math.max(16, Math.min(128, Math.round(w / aspect)))]; }
  const h = Math.max(16, Math.min(128, Math.round(height))); return [Math.max(16, Math.min(128, Math.round(h * aspect))), h];
}
const rgb = (hex: string) => [parseInt(hex.slice(1,3),16), parseInt(hex.slice(3,5),16), parseInt(hex.slice(5,7),16)];
export function imageToBuild(pixels: Uint8ClampedArray, width: number, height: number, palette: BlockColor[], floor: boolean, dither: boolean): Build {
  if (!palette.length) throw new Error("Select at least one block family.");
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 16 || height < 16 || width > 128 || height > 128 || pixels.length !== width * height * 4) throw new Error("Invalid image dimensions.");
  const colors = palette.map(b => ({ block: b, rgb: rgb(b.color) }));
  const data = new Float32Array(pixels.length);
  for (let i=0; i<pixels.length; i+=4) {
    const alpha = (pixels[i+3] ?? 0)/255;
    for (let c=0;c<3;c++) data[i+c]=(pixels[i+c] ?? 0)*alpha + 255*(1-alpha);
  }
  const voxels: Voxel[] = [];
  for (let row=0;row<height;row++) for (let x=0;x<width;x++) {
    const i=(row*width+x)*4;
    if ((pixels[i+3] ?? 0)<16) continue;
    let chosen=colors[0]!; let best=Infinity;
    for (const candidate of colors) {
      let distance=0;
      for (let c=0;c<3;c++) distance+=((data[i+c] ?? 0)-(candidate.rgb[c] ?? 0))**2;
      if (distance<best) { best=distance; chosen=candidate; }
    }
    voxels.push({ x, y: floor ? 0 : height-1-row, z: floor ? row : 0, blockId: chosen.block.id });
    if (dither) for (const [dx,dy,weight] of [[1,0,7/16],[-1,1,3/16],[0,1,5/16],[1,1,1/16]]) {
      const nx=x+(dx ?? 0), ny=row+(dy ?? 0);
      if (nx<0 || nx>=width || ny>=height) continue;
      for (let c=0;c<3;c++) { const j=(ny*width+nx)*4+c; data[j]=(data[j] ?? 0)+((data[i+c] ?? 0)-(chosen.rgb[c] ?? 0))*(weight ?? 0); }
    }
  }
  if (!voxels.length) throw new Error("This image is fully transparent. Choose a visible image.");
  return { name: "Image schematic", dimensions: floor ? [width,1,height] : [width,height,1], voxels };
}
export function serializeBuild(build: Build) {
  const ids=new Set(build.voxels.map(v=>v.blockId));
  return JSON.stringify({ format: "bloxd-gpt-voxel-json", version: 1, ...build, palette: BLOCK_PALETTE.filter(b=>ids.has(b.id)), note: "Interchange JSON, not a native Bloxd.io .bloxdschem file." }, null, 2);
}
