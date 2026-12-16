import { describe, expect, it } from "vitest";
import { BLOCK_PALETTE } from "@/data/block-palette";
import { expandAiBuild, fitDimensions, imageToBuild, materialCounts, maxImageHeight, maxImageWidth, serializeBloxdschem, serializeBuild, studioInput } from "@/lib/studio";
const input={prompt:"A stone tower",size:16 as const,theme:"Medieval" as const};
const box={from:[0,0,0],to:[2,2,2],blockId:"Stone",hollow:false};
function pixels(r:number,g:number,b:number){const p=new Uint8ClampedArray(16*16*4);for(let i=0;i<p.length;i+=4)p.set([r,g,b,255],i);return p;}
const wool=BLOCK_PALETTE.filter(b=>b.family==="Wool");
describe("Studio generation",()=>{
  it("expands inclusive coordinates into voxels and counts materials exactly",()=>{const b=expandAiBuild({name:"Tower",boxes:[box]},input);expect(b.voxels).toHaveLength(27);expect(materialCounts(b.voxels)).toEqual([{blockId:"Stone",count:27}]);});
  it("keeps hollow interiors empty",()=>{const b=expandAiBuild({name:"Tower",boxes:[{...box,hollow:true}]},input);expect(b.voxels).toHaveLength(26);expect(b.voxels.some(v=>v.x===1&&v.y===1&&v.z===1)).toBe(false);});
  it("overwrites overlap without duplicate coordinates",()=>{const b=expandAiBuild({name:"Tower",boxes:[box,{...box,from:[0,0,0],to:[0,0,0],blockId:"Glass"}]},input);expect(b.voxels).toHaveLength(27);expect(materialCounts(b.voxels)).toContainEqual({blockId:"Glass",count:1});});
  it("rejects blocks outside the theme",()=>expect(()=>expandAiBuild({name:"Bad",boxes:[{...box,blockId:"Fake Neon"}]},input)).toThrow("outside the selected palette"));
  it("rejects out-of-bounds coordinates",()=>expect(()=>expandAiBuild({name:"Bad",boxes:[{...box,to:[16,0,0]}]},input)).toThrow("outside the selected size"));
  it("rejects more than 32768 blocks",()=>expect(()=>expandAiBuild({name:"Too big",boxes:[{...box,to:[63,63,63]}]},{...input,size:64})).toThrow("32,768"));
  it("accepts only the three requested sizes",()=>{expect(studioInput.safeParse({...input,size:128}).success).toBe(false);});
});
describe("Native Bloxd schematic export",()=>{
  it("writes the current v7 header and stores actual Bloxd block IDs in chunk data",()=>{
    const bytes=serializeBloxdschem({name:"Test House",dimensions:[1,1,1],voxels:[{x:0,y:0,z:0,blockId:"Maple Wood Planks"}]});
    expect(new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint32(0,true)).toBe(7);
    let offset=4;
    const readLong=()=>{
      let raw=0,shift=0,byte=0;
      do { byte=bytes[offset++]??0;raw|=(byte&0x7f)<<shift;shift+=7; } while(byte&0x80);
      return (raw>>>1)^-(raw&1);
    };
    const readBytes=()=>{const length=readLong();const data=bytes.slice(offset,offset+length);offset+=length;return data;};
    expect(new TextDecoder().decode(readBytes())).toBe("Test House");
    expect([readLong(),readLong(),readLong()]).toEqual([0,0,0]);
    expect([readLong(),readLong(),readLong()]).toEqual([1,1,1]);
    expect(readLong()).toBe(1);
    expect([readLong(),readLong(),readLong()]).toEqual([0,0,0]);
    const runs=readBytes();
    expect(readLong()).toBe(0);
    expect([readLong(),readLong(),readLong()]).toEqual([0,0,0]);
    expect(readLong()).toBe(0);
    expect(bytes[offset]).toBe(0);
    expect(runs.slice(0,2)).toEqual(Uint8Array.from([1,15]));
    expect(runs.slice(2)).toEqual(Uint8Array.from([255,255,1,0]));
  });
  it("splits blocks into correctly positioned 32-block chunks",()=>{
    const bytes=serializeBloxdschem({name:"Wide",dimensions:[33,1,1],voxels:[{x:0,y:0,z:0,blockId:"Stone"},{x:32,y:0,z:0,blockId:"Dirt"}]});
    let offset=4;
    const readLong=()=>{let raw=0,shift=0,byte=0;do{byte=bytes[offset++]??0;raw|=(byte&0x7f)<<shift;shift+=7;}while(byte&0x80);return(raw>>>1)^-(raw&1);};
    const readBytes=()=>{const length=readLong();const data=bytes.slice(offset,offset+length);offset+=length;return data;};
    readBytes();readLong();readLong();readLong();
    expect([readLong(),readLong(),readLong()]).toEqual([33,1,1]);
    expect(readLong()).toBe(2);
    const positions:number[][]=[];
    for(let i=0;i<2;i++){positions.push([readLong(),readLong(),readLong()]);readBytes();}
    expect(positions).toEqual([[0,0,0],[1,0,0]]);
  });
  it("rejects unknown block names instead of producing an unusable file",()=>{
    expect(()=>serializeBloxdschem({name:"Bad",dimensions:[1,1,1],voxels:[{x:0,y:0,z:0,blockId:"Unknown Block"}]})).toThrow("not supported");
  });
});
describe("Image conversion",()=>{
  it("maps the nearest RGB color within the allowed family",()=>{const b=imageToBuild(pixels(232,230,223),16,16,wool,false,false);expect(b.voxels).toHaveLength(256);expect(materialCounts(b.voxels)).toEqual([{blockId:"White Wool",count:256}]);});
  it("flips image rows for a standing wall",()=>{const b=imageToBuild(pixels(232,230,223),16,16,wool,false,false);expect(b.voxels[0]).toMatchObject({x:0,y:15,z:0});expect(b.dimensions).toEqual([16,16,1]);});
  it("lays floor pixels on X/Z with Y fixed to zero",()=>{const b=imageToBuild(pixels(232,230,223),16,16,wool,true,false);expect(b.voxels[16]).toMatchObject({x:0,y:0,z:1});expect(b.dimensions).toEqual([16,1,16]);});
  it("skips transparent pixels",()=>{const p=pixels(0,0,0);p[3]=0;expect(imageToBuild(p,16,16,wool,false,false).voxels).toHaveLength(255);});
  it("rejects an empty palette",()=>expect(()=>imageToBuild(pixels(0,0,0),16,16,[],false,false)).toThrow("at least one"));
  it("diffuses quantization errors with Floyd-Steinberg",()=>{const palette=[{id:"Black Wool",color:"#000000",family:"Wool" as const},{id:"White Wool",color:"#ffffff",family:"Wool" as const}];const p=pixels(120,120,120);expect(materialCounts(imageToBuild(p,16,16,palette,false,false).voxels)).toHaveLength(1);expect(materialCounts(imageToBuild(p,16,16,palette,false,true).voxels)).toHaveLength(2);});
  it("uses the largest aspect-locked resolution that fits the block budget",()=>{expect(fitDimensions(64,32,2,"width")).toEqual([64,32]);expect(fitDimensions(32,64,2,"height")).toEqual([128,64]);expect(fitDimensions(128,16,20,"width")).toEqual([128,16]);expect(fitDimensions(512,32,1,"width")).toEqual([181,181]);});
  it("raises unlocked dimensions up to the 32,768-block budget",()=>{expect(maxImageWidth(32,1,false)).toBe(1024);expect(maxImageHeight(32,1,false)).toBe(1024);expect(maxImageWidth(32,1,true)).toBe(181);expect(maxImageHeight(32,1,true)).toBe(181);});
  it("converts and exports higher-resolution images within the native block limit",()=>{const p=new Uint8ClampedArray(256*128*4).fill(255);const b=imageToBuild(p,256,128,wool.slice(0,1),false,false);expect(b.dimensions).toEqual([256,128,1]);expect(b.voxels).toHaveLength(32768);expect(new DataView(serializeBloxdschem(b).buffer).getUint32(0,true)).toBe(7);});
  it("rejects images that exceed the native block budget",()=>expect(()=>imageToBuild(new Uint8ClampedArray(256*256*4),256,256,wool,false,false)).toThrow("Invalid image dimensions"));
  it("exports coordinates and the palette without claiming a native format",()=>{const b=imageToBuild(pixels(232,230,223),16,16,wool,false,false);const data=JSON.parse(serializeBuild(b));expect(data.voxels).toHaveLength(256);expect(data.palette).toHaveLength(1);expect(data.format).toBe("bloxd-gpt-voxel-json");});
});
