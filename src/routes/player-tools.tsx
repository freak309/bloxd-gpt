import { ClientOnly, createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense } from "react";
import { z } from "zod";

const Tools = lazy(() => import("@/components/player/PlayerTools"));

export const Route = createFileRoute("/player-tools")({
  validateSearch: z.object({ tool: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Bloxd Player Tools — Bloxd GPT" },
      {
        name: "description",
        content:
          "Make Bloxd player profile pictures and name tags, or preview a custom blocky avatar.",
      },
      { property: "og:title", content: "Bloxd Player Tools — Bloxd GPT" },
      {
        property: "og:description",
        content: "Create player pictures and name tags, and preview a custom avatar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlayerToolsPage,
});

function PlayerToolsPage() {
  const { tool } = Route.useSearch();
  return (
    <ClientOnly fallback={<p className="p-8">Loading Player Tools…</p>}>
      <Suspense fallback={<p className="p-8">Loading Player Tools…</p>}>
        <Tools initialTab={tool} />
      </Suspense>
    </ClientOnly>
  );
}
