import { useEffect, useMemo, useState } from "react";
import { Canvas, useThree, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { BLOCK_PALETTE } from "@/data/block-palette";
import type { Build } from "@/lib/studio";
const faces = [
  { n:[1,0,0], p:[[.5,-.5,-.5],[.5,.5,-.5],[.5,.5,.5],[.5,-.5,.5]] },
  { n:[-1,0,0], p:[[-.5,-.5,.5],[-.5,.5,.5],[-.5,.5,-.5],[-.5,-.5,-.5]] },
  { n:[0,1,0], p:[[-.5,.5,-.5],[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5]] },
  { n:[0,-1,0], p:[[-.5,-.5,.5],[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5]] },
  { n:[0,0,1], p:[[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5],[-.5,-.5,.5]] },
  { n:[0,0,-1], p:[[-.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5],[.5,-.5,-.5]] },
];
function VoxelMesh({build,layer}:{build:Build;layer:number}) {
  const geometry=useMemo(()=>{
    const visible=build.voxels.filter(v=>v.y<=layer);
    const occupied=new Set(visible.map(v=>`${v.x},${v.y},${v.z}`));
    const palette=new Map(BLOCK_PALETTE.map(b=>[b.id,new THREE.Color(b.color)]));
    const positions:number[]=[], normals:number[]=[], colors:number[]=[], indices:number[]=[], uv:number[]=[];
    for (const v of visible) for (const face of faces) {
      if (occupied.has(`${v.x+(face.n[0]??0)},${v.y+(face.n[1]??0)},${v.z+(face.n[2]??0)}`)) continue;
      const start=positions.length/3, color=palette.get(v.blockId) ?? new THREE.Color("#888888");
      for (const p of face.p) {
        positions.push(v.x+(p[0]??0)-build.dimensions[0]/2+.5,v.y+(p[1]??0)+.5,v.z+(p[2]??0)-build.dimensions[2]/2+.5);
        normals.push(...face.n); colors.push(color.r,color.g,color.b);
      }
      uv.push(0,0,0,1,1,1,1,0); indices.push(start,start+1,start+2,start,start+2,start+3);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute("normal",new THREE.Float32BufferAttribute(normals,3));
    g.setAttribute("color",new THREE.Float32BufferAttribute(colors,3));
    g.setAttribute("uv",new THREE.Float32BufferAttribute(uv,2)); g.setIndex(indices); g.computeBoundingSphere(); return g;
  },[build,layer]);
  const texture=useMemo(()=>{
    const data=new Uint8Array(8*8*4);
    for(let i=0;i<64;i++) { const shade= i%8===0 || Math.floor(i/8)===0 ? 195 : 230+(i*13%25); data.set([shade,shade,shade,255],i*4); }
    const t=new THREE.DataTexture(data,8,8); t.magFilter=THREE.NearestFilter; t.needsUpdate=true; return t;
  },[]);
  useEffect(()=>()=>{ geometry.dispose(); },[geometry]);
  useEffect(()=>()=>{ texture.dispose(); },[texture]);
  return <mesh geometry={geometry}><meshStandardMaterial vertexColors map={texture} roughness={.95} /></mesh>;
}
function Camera({build}:{build:Build}) {
  const {camera,invalidate}=useThree();
  useEffect(()=>{ const d=Math.max(...build.dimensions); camera.position.set(d*1.2,d*.95,d*1.2); camera.lookAt(0,build.dimensions[1]/3,0); camera.updateProjectionMatrix(); invalidate(); },[build,camera,invalidate]);
  return <OrbitControls makeDefault target={[0,build.dimensions[1]/3,0]} minDistance={2} maxDistance={Math.max(...build.dimensions)*6} zoomSpeed={.65} panSpeed={.7} enableDamping dampingFactor={.12} />;
}
function Ready({onReady}:{onReady:()=>void}) { useFrame(()=>onReady()); return null; }
export default function VoxelViewer({build,layer}:{build:Build;layer:number}) {
  const [ready,setReady]=useState(false);
  return <div className="relative h-[420px] overflow-hidden rounded-lg border border-primary/30 bg-code sm:h-[520px]" data-testid="voxel-preview" data-scene-ready={ready ? "true" : "false"}>
    <Canvas frameloop="demand" dpr={[1,1.5]} camera={{fov:45,near:.1,far:2000}} gl={{antialias:true}} fallback={<p className="p-6 text-sm">3D preview requires WebGL. Materials and downloads are still available.</p>}>
      <color attach="background" args={["#101c22"]}/>
      <ambientLight intensity={1.4}/><directionalLight position={[40,80,30]} intensity={2.2}/><directionalLight position={[-40,30,-40]} intensity={.7}/>
      <gridHelper args={[Math.max(...build.dimensions)*1.5,24,"#325a57","#233e40"]} position={[0,-.05,0]}/>
      <VoxelMesh build={build} layer={layer}/><Camera build={build}/><Ready onReady={()=>{if(!ready)setReady(true);}}/>
    </Canvas>
    <p className="pointer-events-none absolute bottom-3 left-3 rounded-sm bg-background/90 px-3 py-2 text-xs text-muted-foreground">Drag to orbit · Scroll / pinch to zoom · Right-drag / two fingers to pan</p>
  </div>;
}
