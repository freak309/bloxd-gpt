import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Boxes, Download, ImagePlus, Sparkles } from "lucide-react";
import { BLOCK_FAMILIES, BLOCK_PALETTE, THEMES, type BlockFamily, type Theme } from "@/data/block-palette";
import { fitDimensions, imageToBuild, materialCounts, maxImageHeight, maxImageWidth, type Build } from "@/lib/studio";
import { generateSchematic } from "@/lib/studio.functions";
import { blueprintBlob, blueprintCanvas, downloadBlob, downloadBloxdschem, downloadJson } from "@/lib/studio-exports";
const Viewer=lazy(()=>import("./VoxelViewer"));
const field="w-full rounded-md border border-input bg-background p-2 text-sm outline-hidden focus:border-primary";
const button="inline-flex items-center justify-center gap-2 rounded-sm bg-primary px-4 py-2 text-sm font-bold text-primary-foreground disabled:opacity-40";
const card="voxel-card rounded-lg border border-border bg-card p-5";
export default function SchematicStudio({mode}:{mode:"ai"|"image"}) {
  const [build,setBuild]=useState<Build|null>(null);
  const [prompt,setPrompt]=useState(""); const [size,setSize]=useState<16|32|64>(16); const [theme,setTheme]=useState<Theme>("Medieval");
  const [error,setError]=useState(""); const [layer,setLayer]=useState(0);
  const [image,setImage]=useState<HTMLImageElement|null>(null); const [imageUrl,setImageUrl]=useState(""); const [imageName,setImageName]=useState(""); const [reading,setReading]=useState(false);
  const [width,setWidth]=useState(32); const [height,setHeight]=useState(32); const [locked,setLocked]=useState(true);
  const [floor,setFloor]=useState(false); const [dither,setDither]=useState(false);
  const [families,setFamilies]=useState<BlockFamily[]>(["Wool","Concrete"]);
  const [png,setPng]=useState<Blob|null>(null); const [preparing,setPreparing]=useState(false);
  const fileVersion=useRef(0); const exportVersion=useRef(0); const modeRef=useRef(mode);modeRef.current=mode;
  const generate=useServerFn(generateSchematic);
  const generation=useMutation({mutationFn:(data:{prompt:string;size:16|32|64;theme:Theme})=>generate({data}),onSuccess:(result)=>{
    if(modeRef.current!=="ai")return;
    if(result.build) {setBuild(result.build);setLayer(result.build.dimensions[1]-1);setError("");} else setError(result.error ?? "Could not generate this build.");
  },onError:()=>setError("Could not reach Groq. Please try again.")});
  useEffect(()=>{setBuild(null);setError("");setPng(null);exportVersion.current++;},[mode]);
  useEffect(()=>()=>{if(imageUrl)URL.revokeObjectURL(imageUrl);},[imageUrl]);
  useEffect(()=>{ setPng(null); exportVersion.current++; },[build,layer]);
  const counts=useMemo(()=>materialCounts(build?.voxels ?? []),[build]);
  const visibleCount=useMemo(()=>build?.voxels.filter(v=>v.y<=layer).length ?? 0,[build,layer]);
  const palette=useMemo(()=>BLOCK_PALETTE.filter(b=>families.includes(b.family)),[families]);
  const aspect=image ? image.naturalWidth/image.naturalHeight : 1;
  const maxWidth=maxImageWidth(height,aspect,locked);
  const maxHeight=maxImageHeight(width,aspect,locked);
  useEffect(()=>{
    if(mode!=="image" || !image)return;
    try {
      const canvas=document.createElement("canvas");canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext("2d",{willReadFrequently:true});if(!ctx)throw new Error("Image conversion is unavailable in this browser.");
      ctx.drawImage(image,0,0,width,height);
      const next=imageToBuild(ctx.getImageData(0,0,width,height).data,width,height,palette,floor,dither);
      next.name=imageName.replace(/\.[^.]+$/,"").slice(0,80) || "Image schematic";
      setBuild(next);setLayer(next.dimensions[1]-1);setError("");
    } catch(e){setBuild(null);setError(e instanceof Error?e.message:"Could not convert image.");}
  },[mode,image,width,height,palette,floor,dither,imageName]);
  async function readImage(file?:File) {
    if(!file)return;
    if(!["image/png","image/jpeg","image/webp"].includes(file.type)){setError("Please choose a PNG, JPG or WebP image.");return;}
    if(file.size>10*1024*1024){setError("Choose an image smaller than 10 MB.");return;}
    const version=++fileVersion.current;setReading(true);setError("");
    const url=URL.createObjectURL(file), img=new Image();img.src=url;
    try {
      await img.decode();
      if(version!==fileVersion.current){URL.revokeObjectURL(url);return;}
      if(img.naturalWidth*img.naturalHeight>24000000)throw new Error("Choose an image with fewer than 24 million pixels.");
      setImage(img);setImageUrl(url);setImageName(file.name);
      if(locked){const [w,h]=fitDimensions(width,height,img.naturalWidth/img.naturalHeight,"width");setWidth(w);setHeight(h);}
    } catch(e){URL.revokeObjectURL(url);setError(e instanceof Error && e.message.startsWith("Choose")?e.message:"This image could not be opened. Try another image.");}
    finally{if(version===fileVersion.current)setReading(false);}
  }
  function changeDimension(axis:"width"|"height",value:number) {
    if(locked && image){ const [w,h]=fitDimensions(axis==="width"?value:width,axis==="height"?value:height,image.naturalWidth/image.naturalHeight,axis);setWidth(w);setHeight(h); }
    else if(axis==="width")setWidth(value);else setHeight(value);
  }
  async function prepareBlueprint(all:boolean) {
    if(!build)return;const version=++exportVersion.current;setPreparing(true);setError("");
    try {const blob=await blueprintBlob(blueprintCanvas(build,all?undefined:layer));if(version===exportVersion.current)setPng(blob);}
    catch(e){setError(e instanceof Error?e.message:"Could not create blueprint.");}
    finally{setPreparing(false);}
  }
  return <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]" data-testid="studio-ready">
    <section className={`${card} space-y-5`} aria-label="Build controls">
      <div><h2 className="flex items-center gap-2 text-lg font-bold text-primary">{mode==="ai"?<Sparkles size={20}/>:<ImagePlus size={20}/>} {mode==="ai"?"Imagine your next build":"Turn pixels into blocks"}</h2><p className="mt-2 text-xs leading-relaxed text-muted-foreground">{mode==="ai"?"Describe a structure. Groq turns it into a voxel design using your selected block palette.":"Your image stays in your browser. Adjust the controls to convert it instantly — no AI usage."}</p></div>
      {mode==="ai"?<form className="space-y-4" onSubmit={e=>{e.preventDefault();setError("");generation.mutate({prompt,size,theme});}}>
        <label className="block space-y-2 text-sm font-bold">Build prompt<textarea className={field} rows={5} minLength={3} maxLength={1200} required value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="A medieval watchtower with stone walls, wooden trim and a peaked roof…"/></label>
        <div className="flex flex-wrap gap-2">{["Medieval watchtower","Modern villa","Pixel art sword"].map(s=><button type="button" key={s} className="rounded-sm border border-border px-2 py-1 text-[11px] text-muted-foreground hover:text-primary" onClick={()=>setPrompt(s)}>{s}</button>)}</div>
        <label className="block space-y-2 text-sm font-bold">Build size<select className={field} value={size} onChange={e=>{const n=Number(e.target.value);if(n===16||n===32||n===64)setSize(n);}}><option value={16}>Small · 16 × 16 × 16</option><option value={32}>Medium · 32 × 32 × 32</option><option value={64}>Large · 64 × 64 × 64</option></select></label>
        <label className="block space-y-2 text-sm font-bold">Palette theme<select className={field} value={theme} onChange={e=>{const t=THEMES.find(t=>t===e.target.value);if(t)setTheme(t);}}>{THEMES.map(t=><option key={t}>{t}</option>)}</select></label>
        <button type="submit" className={`${button} w-full`} disabled={generation.isPending||prompt.trim().length<3}><Sparkles size={16}/>{generation.isPending?"Generating with Groq…":"Generate build"}</button>
        <p className="text-xs text-muted-foreground">Uses your Groq key only when you click Generate. Up to 32,768 blocks per design. All Bloxd Blocks uses our curated catalog; swatches are approximate.</p>
      </form>:<div className="space-y-4">
        <label className="block cursor-pointer rounded-lg border-2 border-dashed border-primary/40 bg-primary/5 p-5 text-center" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();void readImage(e.dataTransfer.files[0]);}}>
          <ImagePlus className="mx-auto mb-2 h-7 w-7 text-primary"/><span className="block text-sm font-bold">Drop an image or choose a file</span><span className="mt-1 block text-xs text-muted-foreground">PNG, JPG, WebP · max 10 MB</span>
          <input type="file" aria-label="Upload image" accept="image/png,image/jpeg,image/webp" className="mt-3 w-full text-xs" onChange={e=>void readImage(e.target.files?.[0])}/>
        </label>
        {reading&&<p role="status" className="text-xs">Reading image…</p>}
        {imageUrl&&image&&<div className="flex items-center gap-3"><img src={imageUrl} width={64} height={64} alt="Uploaded source" className="h-16 w-16 rounded-sm border border-border object-contain"/><p className="min-w-0 break-words text-xs text-muted-foreground">{imageName}<br/>{image.naturalWidth} × {image.naturalHeight} pixels</p></div>}
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={locked} onChange={e=>{setLocked(e.target.checked);if(e.target.checked&&image){const[w,h]=fitDimensions(width,height,image.naturalWidth/image.naturalHeight,"width");setWidth(w);setHeight(h);}}}/>Aspect Ratio Lock</label>
        <p className="text-[11px] text-muted-foreground">Up to 2,048 blocks per side when aspect ratio and the 32,768-block export limit allow it.</p>
        <label className="block text-sm font-bold">Width · {width} blocks<input aria-label="Width in blocks" className="mt-2 w-full accent-primary" type="range" min={16} max={maxWidth} value={width} onChange={e=>changeDimension("width",Number(e.target.value))}/></label>
        <label className="block text-sm font-bold">Height · {height} blocks<input aria-label="Height in blocks" className="mt-2 w-full accent-primary" type="range" min={16} max={maxHeight} value={height} onChange={e=>changeDimension("height",Number(e.target.value))}/></label>
        <label className="block space-y-2 text-sm font-bold">Orientation<select className={field} value={floor?"floor":"wall"} onChange={e=>setFloor(e.target.value==="floor")}><option value="wall">Vertical Wall (Standing)</option><option value="floor">Flat Floor (Map Art)</option></select></label>
        <label className="block space-y-2 text-sm font-bold">Dithering<select className={field} value={dither?"fs":"none"} onChange={e=>setDither(e.target.value==="fs")}><option value="none">None</option><option value="fs">Floyd-Steinberg</option></select></label>
        <fieldset><legend className="mb-2 text-sm font-bold">Block Palette</legend><div className="grid grid-cols-2 gap-2">{BLOCK_FAMILIES.map(f=><label key={f} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={families.includes(f)} onChange={e=>setFamilies(prev=>e.target.checked?[...prev,f]:prev.filter(x=>x!==f))}/>{f}</label>)}</div></fieldset>
        <p className="text-xs text-muted-foreground">{palette.length} colors available. Transparent pixels are skipped; glass is shown opaque for readable previews.</p>
      </div>}
    </section>
    <div className="min-w-0 space-y-5">
      {error&&<div role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm">{error}</div>}
      {build?<>
        <div className="flex flex-wrap items-end justify-between gap-2"><div><h2 className="text-xl font-bold">{build.name}</h2><p className="mt-1 text-xs text-muted-foreground">{build.dimensions.join(" × ")} blocks · {build.voxels.length.toLocaleString()} total blocks</p></div><span className="text-xs font-bold text-accent">{visibleCount.toLocaleString()} visible</span></div>
        <Suspense fallback={<div className="h-[420px] rounded-lg border border-border bg-code p-6">Loading 3D preview…</div>}><Viewer build={build} layer={layer}/></Suspense>
        <div className={`${card} space-y-3`}><div className="flex items-center justify-between gap-3"><label htmlFor="studio-layer" className="text-sm font-bold">Layer slice · Y = {layer}</label><button type="button" className="text-xs font-bold text-primary" onClick={()=>setLayer(build.dimensions[1]-1)}>Show full build</button></div><input id="studio-layer" type="range" min={0} max={build.dimensions[1]-1} value={layer} onChange={e=>setLayer(Number(e.target.value))} className="w-full accent-primary"/><p className="text-xs text-muted-foreground">Shows all blocks from the bottom through Y = {layer}. Materials and JSON always include the full build.</p></div>
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_260px]">
          <section className={`${card} space-y-3`} aria-label="Exports"><h3 className="flex items-center gap-2 font-bold"><Download size={18} className="text-primary"/>Take your build with you</h3><button className={`${button} w-full`} type="button" onClick={()=>downloadBloxdschem(build)}>Download native .bloxdschem</button><p className="text-xs leading-relaxed text-muted-foreground">Upload this file to your Bloxd.io world in Code Editor using the + beside Schematics. The JSON below is only for compatible third-party tools.</p><button className="rounded-sm border border-border px-3 py-2 text-xs font-bold text-muted-foreground" type="button" onClick={()=>downloadJson(build)}>Download JSON (interchange)</button><div className="flex flex-wrap gap-2"><button type="button" disabled={preparing} className="rounded-sm border border-primary/40 px-3 py-2 text-xs font-bold text-primary disabled:opacity-40" onClick={()=>void prepareBlueprint(false)}>Prepare layer PNG</button><button type="button" disabled={preparing} className="rounded-sm border border-accent/40 px-3 py-2 text-xs font-bold text-accent disabled:opacity-40" onClick={()=>void prepareBlueprint(true)}>Prepare all layers PNG</button></div>{preparing&&<p role="status" className="text-xs">Preparing blueprint…</p>}{png&&<button type="button" className={button} onClick={()=>downloadBlob(png,"bloxd-blueprint.png")}>Download blueprint PNG</button>}<p className="text-xs text-muted-foreground">Numbered block labels and a color legend. Prepare first, then download.</p></section>
          <section className={card} aria-label="Materials"><h3 className="mb-3 flex items-center gap-2 font-bold"><Boxes size={18} className="text-accent"/>Materials</h3><p className="mb-3 text-xs text-muted-foreground">{build.voxels.length.toLocaleString()} blocks · {counts.length} types</p><ul className="max-h-72 space-y-2 overflow-y-auto">{counts.map(c=><li key={c.blockId} className="flex items-center gap-2 text-xs"><span className="h-3 w-3 shrink-0 rounded-xs border border-border" style={{background:BLOCK_PALETTE.find(b=>b.id===c.blockId)?.color}}/><span className="min-w-0 flex-1">{c.blockId}</span><strong>{c.count.toLocaleString()}</strong></li>)}</ul></section>
        </div>
      </>:<div className="flex min-h-[480px] flex-col items-center justify-center rounded-lg border border-dashed border-primary/25 bg-code px-8 text-center"><Boxes className="mb-5 h-14 w-14 text-primary/50"/><h2 className="font-display text-lg leading-loose">Your build starts here</h2><p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">{mode==="ai"?"Describe your idea and generate a design. Then explore it in 3D, peel back layers and check every block.":"Choose an image to create block art. Your 3D preview, material counts and downloads will appear here."}</p><span className="mt-6 text-xs font-bold uppercase tracking-widest text-accent">Orbit · Slice · Build</span></div>}
    </div>
  </div>;
}
