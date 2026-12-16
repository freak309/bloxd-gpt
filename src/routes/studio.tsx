import { createFileRoute, Link, ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { z } from "zod";
const Studio = lazy(() => import("@/components/studio/SchematicStudio"));
export const Route = createFileRoute("/studio")({
  validateSearch: z.object({ mode: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Schematic Studio — Bloxd GPT" },
      {
        name: "description",
        content:
          "Create Bloxd.io voxel builds with Groq or convert images locally. Preview in 3D, inspect layers and download JSON and blueprints.",
      },
      { property: "og:title", content: "Schematic Studio — Bloxd GPT" },
      {
        property: "og:description",
        content:
          "Text-to-build and image-to-voxel tools with 3D previews, materials and blueprints.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: StudioPage,
});
function StudioPage() {
  const { mode } = Route.useSearch();
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-4 sm:px-8">
        <Link to="/" search={{}} className="text-sm font-bold text-primary">
          ← Bloxd GPT
        </Link>
        <span className="text-muted-foreground">/</span>
        <h1 className="font-display text-sm sm:text-base">Schematic Studio</h1>
        <Link to="/player-tools" search={{}} className="ml-auto text-sm font-bold text-primary">
          Player Tools
        </Link>
        <span className="rounded-sm border border-accent/40 px-2 py-1 text-[10px] font-bold uppercase text-accent">
          Create · Preview · Export
        </span>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-8">
        <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Studio modes">
          <Link
            to="/studio"
            search={{ mode: "ai" }}
            role="tab"
            aria-selected={mode !== "image"}
            className={`rounded-sm border px-4 py-2 text-sm font-bold ${mode !== "image" ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}
          >
            AI 3D Builder
          </Link>
          <Link
            to="/studio"
            search={{ mode: "image" }}
            role="tab"
            aria-selected={mode === "image"}
            className={`rounded-sm border px-4 py-2 text-sm font-bold ${mode === "image" ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground"}`}
          >
            Image to Schematic
          </Link>
        </div>
        <ClientOnly fallback={<p>Loading Studio…</p>}>
          <Suspense fallback={<p>Loading Studio…</p>}>
            <Studio mode={mode === "image" ? "image" : "ai"} />
          </Suspense>
        </ClientOnly>
      </div>
    </div>
  );
}
