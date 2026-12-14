import { useMemo, useState } from "react";
import { splitBoardCode } from "@/lib/splitBoardCode";
import { CodeBox } from "@/components/CodeBox";

export function BoardSplitter() {
  const [code, setCode] = useState("");
  const [size, setSize] = useState(1000);
  const parts = useMemo(() => splitBoardCode(code, size), [code, size]);
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Paste a long script. It's split on line breaks into board-sized parts, and Part 1 starts with "press to code".</p>
      <textarea
        aria-label="Script to split"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        rows={10}
        placeholder="// paste your Bloxd.io script here"
        className="w-full rounded-md border border-input bg-code p-3 font-mono text-sm outline-hidden focus:border-primary"
      />
      <label className="flex items-center gap-3 text-sm">
        Characters per part
        <input
          type="number" min={50} max={20000} value={size}
          onChange={(e) => setSize(Number(e.target.value) || 1000)}
          className="w-28 rounded-md border border-input bg-background px-2 py-1"
        />
        <span className="text-muted-foreground">{code.length} chars total · {parts.length} part(s)</span>
      </label>
      {parts.map((p, i) => (
        <CodeBox key={i} code={p} title={`Part ${i + 1} of ${parts.length} · ${p.length} chars`} copyLabel="Copy" />
      ))}
    </div>
  );
}
