import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { recipes, STATIONS } from "@/data/recipes";

export function CraftingLookup() {
  const [q, setQ] = useState("");
  const [st, setSt] = useState<string>("All");
  const list = useMemo(() => recipes.filter((r) =>
    (st === "All" || r.station === st) &&
    (r.item + r.ingredients.map((i) => i.name).join(" ")).toLowerCase().includes(q.toLowerCase())), [q, st]);
  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search recipes or ingredients..."
          className="w-full rounded-md border border-input bg-background py-2 pl-9 pr-3 text-sm outline-hidden focus:border-primary" />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {["All", ...STATIONS].map((s) => (
          <button key={s} type="button" onClick={() => setSt(s)}
            className={`rounded-sm border px-2.5 py-1 text-xs font-semibold ${st === s ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary/60"}`}>{s}</button>
        ))}
      </div>
      {list.length === 0 && <p className="text-sm text-muted-foreground">No recipes found.</p>}
      <div className="grid gap-3 sm:grid-cols-2">
        {list.map((r) => (
          <div key={r.id} className="voxel-card rounded-md border border-border bg-card p-3">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
              <h3 className="min-w-0 text-sm font-bold">{r.item} <span className="text-primary">×{r.qty}</span></h3>
              <span className="rounded-sm bg-accent/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent">{r.station}</span>
            </div>
            <ul className="mt-2 space-y-0.5 font-mono text-xs text-muted-foreground">
              {r.ingredients.map((i) => <li key={i.name}>{i.count} × {i.name}</li>)}
            </ul>
          </div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">Counts are a starter reference and may differ from the current game version.</p>
    </div>
  );
}
