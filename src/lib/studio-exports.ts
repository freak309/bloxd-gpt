import { BLOCK_PALETTE } from "@/data/block-palette";
import { serializeBloxdschem, serializeBuild, type Build } from "./studio";
export function downloadBlob(blob: Blob, filename: string) {
  const url=URL.createObjectURL(blob), a=document.createElement("a");
  a.href=url; a.download=filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
export function downloadJson(build: Build) { downloadBlob(new Blob([serializeBuild(build)],{type:"application/json"}),"bloxd-studio.json"); }
export function downloadBloxdschem(build: Build) {
  const bytes = serializeBloxdschem(build);
  const buffer = new ArrayBuffer(bytes.length);
  new Uint8Array(buffer).set(bytes);
  const filename = build.name.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-|-$/g, "").slice(0, 80) || "bloxd-build";
  downloadBlob(new Blob([buffer], { type: "application/octet-stream" }), `${filename}.bloxdschem`);
}
export function blueprintCanvas(build: Build, selectedLayer?: number) {
  const layers=selectedLayer === undefined ? [...new Set(build.voxels.map(v=>v.y))].sort((a,b)=>a-b) : [selectedLayer];
  const palette=BLOCK_PALETTE.filter(b=>build.voxels.some(v=>v.blockId===b.id));
  const byLayer=new Map<number, typeof build.voxels>();
  for(const v of build.voxels) { const list=byLayer.get(v.y) ?? []; list.push(v); byLayer.set(v.y,list); }
  const cell=layers.length>8 ? 10 : 22, columns=Math.ceil(Math.sqrt(layers.length)), rows=Math.ceil(layers.length/columns);
  const tileW=build.dimensions[0]*cell+32, tileH=build.dimensions[2]*cell+46;
  const canvas=document.createElement("canvas"); canvas.width=Math.max(600,columns*tileW); canvas.height=rows*tileH+80+Math.ceil(palette.length/3)*24;
  if(canvas.width*canvas.height>32000000) throw new Error("Blueprint is too large. Download one layer at a time.");
  const ctx=canvas.getContext("2d"); if(!ctx) throw new Error("Blueprint canvas is unavailable.");
  ctx.fillStyle="#f1f5f2"; ctx.fillRect(0,0,canvas.width,canvas.height); ctx.fillStyle="#14241e"; ctx.font="bold 18px monospace"; ctx.fillText(`${build.name} — X across, Z down · Y layers bottom to top`,16,25);
  layers.forEach((layer,index)=>{
    const ox=(index%columns)*tileW+16, oy=Math.floor(index/columns)*tileH+64;
    ctx.fillStyle="#14241e";ctx.font="bold 13px monospace";ctx.fillText(`Y = ${layer} (layer ${layer+1})`,ox,oy-12);
    ctx.fillStyle="#ffffff";ctx.fillRect(ox,oy,build.dimensions[0]*cell,build.dimensions[2]*cell);
    for(const v of byLayer.get(layer) ?? []) {
      const i=palette.findIndex(b=>b.id===v.blockId), block=palette[i];if(!block)continue;
      ctx.fillStyle=block.color;ctx.fillRect(ox+v.x*cell,oy+v.z*cell,cell,cell);
      const hex=block.color.slice(1);const brightness=parseInt(hex.slice(0,2),16)*.299+parseInt(hex.slice(2,4),16)*.587+parseInt(hex.slice(4,6),16)*.114;
      ctx.fillStyle=brightness>140 ? "#102017" : "#ffffff";ctx.font=`${cell>10?10:7}px monospace`;ctx.textAlign="center";ctx.fillText(String(i+1),ox+(v.x+.5)*cell,oy+(v.z+.68)*cell);ctx.textAlign="left";
    }
    ctx.strokeStyle="#5d706555";ctx.lineWidth=.5;
    for(let x=0;x<=build.dimensions[0];x++){ctx.beginPath();ctx.moveTo(ox+x*cell,oy);ctx.lineTo(ox+x*cell,oy+build.dimensions[2]*cell);ctx.stroke();}
    for(let z=0;z<=build.dimensions[2];z++){ctx.beginPath();ctx.moveTo(ox,oy+z*cell);ctx.lineTo(ox+build.dimensions[0]*cell,oy+z*cell);ctx.stroke();}
  });
  palette.forEach((b,i)=>{ const x=16+(i%3)*canvas.width/3,y=rows*tileH+64+Math.floor(i/3)*24;ctx.fillStyle=b.color;ctx.fillRect(x,y-10,12,12);ctx.fillStyle="#14241e";ctx.font="12px monospace";ctx.fillText(`${i+1}: ${b.id}`,x+18,y); });
  return canvas;
}
export function blueprintBlob(canvas: HTMLCanvasElement): Promise<Blob> { return new Promise((resolve,reject)=>canvas.toBlob(b=>b ? resolve(b) : reject(new Error("Could not generate PNG.")),"image/png")); }
