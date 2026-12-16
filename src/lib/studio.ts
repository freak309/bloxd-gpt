import { z } from "zod";
import { BLOCK_PALETTE, THEMES, themePalette, type BlockColor } from "@/data/block-palette";
export type Voxel = { x: number; y: number; z: number; blockId: string };
export type Build = { name: string; dimensions: [number, number, number]; voxels: Voxel[] };
export const MAX_VOXELS = 32768;
export const MAX_IMAGE_DIMENSION = MAX_VOXELS / 16;
const SCHEMATIC_FORMAT_VERSION = 7;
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
function dimensionLimit(aspect: number, axis: "width" | "height") {
  const limit = axis === "width" ? Math.sqrt(MAX_VOXELS * aspect) : Math.sqrt(MAX_VOXELS / aspect);
  return Math.max(16, Math.min(MAX_IMAGE_DIMENSION, Math.floor(limit)));
}
export function maxImageWidth(height: number, aspect: number, locked: boolean) {
  return locked ? dimensionLimit(aspect, "width") : Math.max(16, Math.min(MAX_IMAGE_DIMENSION, Math.floor(MAX_VOXELS / height)));
}
export function maxImageHeight(width: number, aspect: number, locked: boolean) {
  return locked ? dimensionLimit(aspect, "height") : Math.max(16, Math.min(MAX_IMAGE_DIMENSION, Math.floor(MAX_VOXELS / width)));
}
export function fitDimensions(width: number, height: number, aspect: number, axis: "width" | "height"): [number, number] {
  const ratio = Number.isFinite(aspect) && aspect > 0 ? aspect : 1;
  if (axis === "width") {
    const w = Math.max(16, Math.min(dimensionLimit(ratio, "width"), Math.round(width)));
    const maxHeight = Math.min(dimensionLimit(ratio, "height"), Math.floor(MAX_VOXELS / w));
    return [w, Math.max(16, Math.min(maxHeight, Math.round(w / ratio)))];
  }
  const h = Math.max(16, Math.min(dimensionLimit(ratio, "height"), Math.round(height)));
  const maxWidth = Math.min(dimensionLimit(ratio, "width"), Math.floor(MAX_VOXELS / h));
  return [Math.max(16, Math.min(maxWidth, Math.round(h * ratio))), h];
}
const rgb = (hex: string) => [parseInt(hex.slice(1,3),16), parseInt(hex.slice(3,5),16), parseInt(hex.slice(5,7),16)];
export function imageToBuild(pixels: Uint8ClampedArray, width: number, height: number, palette: BlockColor[], floor: boolean, dither: boolean): Build {
  if (!palette.length) throw new Error("Select at least one block family.");
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 16 || height < 16 || width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION || width * height > MAX_VOXELS || pixels.length !== width * height * 4) throw new Error("Invalid image dimensions.");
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

const NATIVE_BLOCK_IDS: Record<string, number> = {
  "White Wool": 51, "Orange Wool": 52, "Magenta Wool": 53, "Light Blue Wool": 54,
  "Yellow Wool": 55, "Lime Wool": 56, "Pink Wool": 57, "Gray Wool": 58,
  "Light Gray Wool": 59, "Cyan Wool": 60, "Purple Wool": 61, "Blue Wool": 62,
  "Brown Wool": 63, "Green Wool": 64, "Red Wool": 65, "Black Wool": 66,
  "White Concrete": 97, "Gray Concrete": 84, "Black Concrete": 86, "Glass": 106,
  "Light Blue Glass": 114, "Cyan Concrete": 89, "Magenta Concrete": 92,
  "Lime Concrete": 91, "Purple Concrete": 95,
  "White Baked Clay": 68, "Orange Baked Clay": 69, "Magenta Baked Clay": 70,
  "Light Blue Baked Clay": 71, "Yellow Baked Clay": 72, "Lime Baked Clay": 73,
  "Pink Baked Clay": 74, "Gray Baked Clay": 75, "Light Gray Baked Clay": 76,
  "Cyan Baked Clay": 77, "Purple Baked Clay": 78, "Blue Baked Clay": 79,
  "Brown Baked Clay": 80, "Green Baked Clay": 81, "Red Baked Clay": 82,
  "Black Baked Clay": 83,
  "White Planks": 183, "Orange Planks": 184, "Magenta Planks": 185,
  "Light Blue Planks": 186, "Yellow Planks": 187, "Lime Planks": 188,
  "Pink Planks": 189, "Gray Planks": 190, "Light Gray Planks": 191,
  "Cyan Planks": 192, "Purple Planks": 193, "Blue Planks": 194,
  "Brown Planks": 195, "Green Planks": 196, "Red Planks": 197, "Black Planks": 198,
  "Maple Wood Planks": 15, "Pine Wood Planks": 19, "Aspen Wood Planks": 16,
  "Maple Log": 9, "Stone": 28, "Stone Bricks": 129,
  "Mossy Stone Bricks": 135, "Grass Block": 4, "Dirt": 2, "Baked Clay": 67,
};

const SCHEMATIC_CHUNK_SIZE = 32;
const SCHEMATIC_CHUNK_VOLUME = SCHEMATIC_CHUNK_SIZE ** 3;

class AvroWriter {
  private readonly bytes: number[] = [];

  private writeByte(value: number) {
    this.bytes.push(value & 0xff);
  }

  writeLong(value: number) {
    let encoded = value >= 0 ? value * 2 : -value * 2 - 1;
    while (encoded >= 128) {
      this.writeByte(128 + encoded % 128);
      encoded = Math.floor(encoded / 128);
    }
    this.writeByte(encoded);
  }

  writeInt(value: number) {
    this.writeLong(value);
  }

  writeBoolean(value: boolean) {
    this.writeByte(value ? 1 : 0);
  }

  writeBytes(value: Uint8Array) {
    this.writeLong(value.length);
    for (const byte of value) this.writeByte(byte);
  }

  writeString(value: string) {
    this.writeBytes(new TextEncoder().encode(value));
  }

  writeArray<T>(items: readonly T[], writeItem: (writer: AvroWriter, item: T) => void) {
    if (items.length > 0) {
      this.writeLong(items.length);
      for (const item of items) writeItem(this, item);
    }
    this.writeLong(0);
  }

  toUint8Array() {
    return Uint8Array.from(this.bytes);
  }
}

function encodeBlockRuns(blocks: Uint16Array) {
  const bytes: number[] = [];
  const writeVarint = (value: number) => {
    while (value >= 128) {
      bytes.push(128 | (value & 0x7f));
      value >>>= 7;
    }
    bytes.push(value);
  };
  for (let index = 0; index < blocks.length;) {
    const blockId = blocks[index] ?? 0;
    let runLength = 1;
    while (index + runLength < blocks.length && blocks[index + runLength] === blockId) runLength++;
    writeVarint(runLength);
    writeVarint(blockId);
    index += runLength;
  }
  return Uint8Array.from(bytes);
}

export function serializeBloxdschem(build: Build): Uint8Array {
  const [width, height, depth] = build.dimensions;
  if ([width, height, depth].some(dimension => !Number.isInteger(dimension) || dimension < 1 || dimension > MAX_IMAGE_DIMENSION)) {
    throw new Error(`Schematic dimensions must be whole numbers between 1 and ${MAX_IMAGE_DIMENSION}.`);
  }
  if (build.voxels.length > MAX_VOXELS) throw new Error("This design exceeds 32,768 blocks.");
  const totalChunks =
    Math.ceil(width / SCHEMATIC_CHUNK_SIZE) *
    Math.ceil(height / SCHEMATIC_CHUNK_SIZE) *
    Math.ceil(depth / SCHEMATIC_CHUNK_SIZE);
  if (totalChunks > 64) throw new Error("This schematic exceeds the 64-chunk export limit.");

  const chunks = new Map<string, Uint16Array>();
  const occupied = new Set<string>();
  for (const voxel of build.voxels) {
    if (![voxel.x, voxel.y, voxel.z].every(Number.isInteger) ||
      voxel.x < 0 || voxel.x >= width || voxel.y < 0 || voxel.y >= height || voxel.z < 0 || voxel.z >= depth) {
      throw new Error("A block is outside the schematic dimensions.");
    }
    const blockId = NATIVE_BLOCK_IDS[voxel.blockId];
    if (blockId === undefined) throw new Error(`"${voxel.blockId}" is not supported by the native Bloxd schematic exporter.`);
    const position = `${voxel.x},${voxel.y},${voxel.z}`;
    if (occupied.has(position)) throw new Error("The build contains duplicate block coordinates.");
    occupied.add(position);

    const chunkX = voxel.x >> 5, chunkY = voxel.y >> 5, chunkZ = voxel.z >> 5;
    const key = `${chunkX},${chunkY},${chunkZ}`;
    let blocks = chunks.get(key);
    if (!blocks) {
      blocks = new Uint16Array(SCHEMATIC_CHUNK_VOLUME);
      chunks.set(key, blocks);
    }
    const localIndex = (voxel.x & 31) * SCHEMATIC_CHUNK_SIZE ** 2 +
      (voxel.y & 31) * SCHEMATIC_CHUNK_SIZE + (voxel.z & 31);
    blocks[localIndex] = blockId;
  }

  const chunkData: { x: number; y: number; z: number; blocks: Uint8Array }[] = [];
  for (let x = 0; x < Math.ceil(width / SCHEMATIC_CHUNK_SIZE); x++) {
    for (let y = 0; y < Math.ceil(height / SCHEMATIC_CHUNK_SIZE); y++) {
      for (let z = 0; z < Math.ceil(depth / SCHEMATIC_CHUNK_SIZE); z++) {
        const blocks = chunks.get(`${x},${y},${z}`) ?? new Uint16Array(SCHEMATIC_CHUNK_VOLUME);
        chunkData.push({ x, y, z, blocks: encodeBlockRuns(blocks) });
      }
    }
  }

  const writer = new AvroWriter();
  writer.writeString(build.name || "Bloxd build");
  writer.writeInt(0); writer.writeInt(0); writer.writeInt(0);
  writer.writeInt(width); writer.writeInt(height); writer.writeInt(depth);
  writer.writeArray(chunkData, (out, chunk) => {
    out.writeInt(chunk.x); out.writeInt(chunk.y); out.writeInt(chunk.z); out.writeBytes(chunk.blocks);
  });
  writer.writeArray([], () => {});
  writer.writeInt(0); writer.writeInt(0); writer.writeInt(0);
  writer.writeLong(0);
  writer.writeBoolean(false);

  const payload = writer.toUint8Array();
  const output = new Uint8Array(payload.length + 4);
  new DataView(output.buffer).setUint32(0, SCHEMATIC_FORMAT_VERSION, true);
  output.set(payload, 4);
  return output;
}
