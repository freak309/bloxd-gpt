import { useState } from "react";
import { CodeBox } from "@/components/CodeBox";
import { schematics } from "@/data/schematics";

const COMMANDS = ["//pos1", "//pos2", "//set", "//replace", "//stack", "//walls", "//schematic load"] as const;
type Cmd = (typeof COMMANDS)[number];
const BLOCKS = ["Stone", "Cobblestone", "Oak Planks", "Glass", "Dirt", "Grass Block", "Sand", "Air", "Brick", "Wool"];
const DIRS = ["up", "down", "north", "south", "east", "west"];
const field = "w-full rounded-md border border-input bg-background px-2 py-1.5 text-sm";

export function WorldBuilderHelper() {
  const [cmd, setCmd] = useState<Cmd>("//set");
  const [block, setBlock] = useState("Stone");
  const [to, setTo] = useState("Glass");
  const [count, setCount] = useState(2);
  const [dir, setDir] = useState("up");
  const [schem, setSchem] = useState(schematics[0]?.id ?? "");

  const out =
    cmd === "//set" || cmd === "//walls" ? `${cmd} ${block}`
    : cmd === "//replace" ? `//replace ${block} ${to}`
    : cmd === "//stack" ? `//stack ${count} ${dir}`
    : cmd === "//schematic load" ? `//schematic load ${schem}`
    : cmd;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {COMMANDS.map((c) => (
          <button key={c} type="button" onClick={() => setCmd(c)}
            className={`rounded-sm border px-2.5 py-1 font-mono text-xs font-bold ${cmd === c ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary/60"}`}>
            {c}
          </button>
        ))}
      </div>
      <datalist id="wb-blocks">{BLOCKS.map((b) => <option key={b} value={b} />)}</datalist>
      <div className="grid gap-3 sm:grid-cols-2">
        {(cmd === "//set" || cmd === "//walls" || cmd === "//replace") && (
          <label className="text-sm">{cmd === "//replace" ? "From block" : "Block"}
            <input list="wb-blocks" value={block} onChange={(e) => setBlock(e.target.value)} className={field} />
          </label>
        )}
        {cmd === "//replace" && (
          <label className="text-sm">To block
            <input list="wb-blocks" value={to} onChange={(e) => setTo(e.target.value)} className={field} />
          </label>
        )}
        {cmd === "//stack" && (<>
          <label className="text-sm">Count
            <input type="number" min={1} value={count} onChange={(e) => setCount(Math.max(1, Number(e.target.value) || 1))} className={field} />
          </label>
          <label className="text-sm">Direction
            <select value={dir} onChange={(e) => setDir(e.target.value)} className={field}>{DIRS.map((d) => <option key={d}>{d}</option>)}</select>
          </label>
        </>)}
        {cmd === "//schematic load" && (
          <label className="text-sm">Schematic
            <select value={schem} onChange={(e) => setSchem(e.target.value)} className={field}>
              {schematics.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
        )}
        {(cmd === "//pos1" || cmd === "//pos2") && (
          <p className="text-sm text-muted-foreground">Stand at the {cmd === "//pos1" ? "first" : "second"} corner of your area and run this.</p>
        )}
      </div>
      <CodeBox code={out} lang="command" title="Chat command" copyLabel="Copy" />
    </div>
  );
}
