import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, Send, Menu, X, Boxes, Sparkles } from "lucide-react";
import { schematics, CATEGORIES } from "@/data/schematics";
import { Markdown } from "@/components/Markdown";
import { CHAT_TOPICS, validateChatSearch } from "@/lib/chat-topics";
import { BoardSplitter } from "@/components/tools/BoardSplitter";
import { WorldBuilderHelper } from "@/components/tools/WorldBuilderHelper";
import { CraftingLookup } from "@/components/tools/CraftingLookup";

const MODES = [
  { id: "world", label: "World Code" },
  { id: "codeblock", label: "Code Block" },
  { id: "worldbuilder", label: "WorldBuilder" },
  { id: "crafting", label: "Crafting & Modes" },
] as const;
type Mode = (typeof MODES)[number]["id"];
const TOOLS = [
  { id: "splitter", label: "Board Code Splitter" },
  { id: "worldbuilder", label: "WorldBuilder Helper" },
  { id: "crafting", label: "Crafting Lookup" },
] as const;
type Tool = (typeof TOOLS)[number]["id"];
const pill = (on: boolean) =>
  `rounded-sm border px-3 py-1 text-xs font-bold transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-primary/60 hover:text-foreground"}`;

export const Route = createFileRoute("/")({
  validateSearch: validateChatSearch,
  head: () => ({
    meta: [
      { title: "Bloxd GPT — Bloxd.io World Code & Scripting Assistant" },
      {
        name: "description",
        content:
          "Ask Bloxd GPT for help writing and debugging Bloxd.io World Code and Code Blocks, from kit selectors to leaderboards.",
      },
      { property: "og:title", content: "Bloxd GPT — Bloxd.io Scripting Assistant" },
      {
        property: "og:description",
        content:
          "Building a Bloxd.io world? Get AI help with World Code, Code Blocks, kit selectors and leaderboards.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://bloxd-gpt.lovable.app/" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Bloxd GPT — Bloxd.io Scripting Assistant" },
      {
        name: "twitter:description",
        content:
          "Get AI help with Bloxd.io World Code, Code Blocks, kit selectors and leaderboards.",
      },
    ],
    links: [{ rel: "canonical", href: "https://bloxd-gpt.lovable.app/" }],
  }),
  component: Index,
});

type Msg = { role: "user" | "assistant"; content: string };

const STARTERS = Object.values(CHAT_TOPICS);

function Sidebar({ onClose }: { onClose?: () => void }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("All");
  const list = useMemo(
    () =>
      schematics.filter(
        (s) =>
          (cat === "All" || s.category === cat) &&
          (s.name + s.description).toLowerCase().includes(q.toLowerCase()),
      ),
    [q, cat],
  );
  return (
    <aside className="flex h-full flex-col border-r border-border bg-sidebar">
      <div className="flex items-center justify-between border-b border-border p-4">
        <div className="flex items-center gap-2">
          <Boxes className="h-5 w-5 text-primary" />
          <h2 className="font-display text-sm tracking-wide">Schematics Library</h2>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            aria-label="Close library"
            className="text-muted-foreground lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>
      <div className="space-y-3 p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search schematics..."
            className="w-full rounded-md border border-input bg-background py-2 pl-9 pr-3 text-sm outline-hidden focus:border-primary"
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`rounded-sm border px-2.5 py-1 text-xs font-semibold transition-colors ${
                cat === c
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:border-primary/60 hover:text-foreground"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto px-4 pb-4">
        {list.length === 0 && (
          <div className="space-y-3 rounded-md border border-border p-3 text-center">
            <p className="text-xs text-muted-foreground">
              No verified downloadable schematics yet. Create a native Bloxd schematic in Studio.
            </p>
            <Link
              to="/studio"
              search={{}}
              className="inline-flex rounded-sm bg-primary px-3 py-2 text-xs font-bold text-primary-foreground"
            >
              Open Schematic Studio
            </Link>
          </div>
        )}
        {list.map((s) => (
          <div key={s.id} className="voxel-card rounded-md border border-border bg-card p-3">
            <div className="flex items-start justify-between gap-2">
              <h3 className="min-w-0 text-sm font-bold">{s.name}</h3>
              <span className="shrink-0 rounded-sm bg-accent/15 px-1.5 py-0.5 text-[10px] font-bold uppercase text-accent">
                {s.category}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{s.description}</p>
          </div>
        ))}
      </div>
    </aside>
  );
}

function Index() {
  const { topic } = Route.useSearch();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState(topic ? CHAT_TOPICS[topic] : "");
  const [loading, setLoading] = useState(false);
  const [sideOpen, setSideOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("world");
  const [view, setView] = useState<"chat" | "tools">("chat");
  const [tool, setTool] = useState<Tool>("splitter");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (topic) setInput(CHAT_TOPICS[topic]);
  }, [topic]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function send(text: string) {
    const t = text.trim();
    if (!t || loading) return;
    const next: Msg[] = [...messages, { role: "user", content: t }];
    setMessages([...next, { role: "assistant", content: "" }]);
    setInput("");
    setLoading(true);
    const setLast = (content: string) =>
      setMessages((m) => [...m.slice(0, -1), { role: "assistant", content }]);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next.slice(-20), mode }),
      });
      if (!res.ok || !res.body) {
        setLast(`⚠️ ${(await res.text()) || "Something went wrong."}`);
        return;
      }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let acc = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          const l = line.trim();
          if (!l.startsWith("data:")) continue;
          const data = l.slice(5).trim();
          if (data === "[DONE]") continue;
          try {
            const j = JSON.parse(data) as { choices?: { delta?: { content?: string } }[] };
            const d = j.choices?.[0]?.delta?.content;
            if (d) {
              acc += d;
              setLast(acc);
            }
          } catch {
            /* partial line */
          }
        }
      }
      if (!acc) setLast("⚠️ No response received.");
    } catch {
      setLast("⚠️ Couldn't reach Bloxd GPT. Check your connection.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      <div className="hidden w-80 shrink-0 lg:block">
        <Sidebar />
      </div>
      {sideOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="w-80 max-w-[85vw]">
            <Sidebar onClose={() => setSideOpen(false)} />
          </div>
          <button
            aria-label="Close"
            className="flex-1 bg-background/70"
            onClick={() => setSideOpen(false)}
          />
        </div>
      )}

      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-border px-4 py-3">
          <button
            onClick={() => setSideOpen(true)}
            aria-label="Open schematics"
            className="text-muted-foreground lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="voxel-logo h-7 w-7" />
          <h1 className="font-display text-lg tracking-wide">
            Bloxd <span className="text-primary">GPT</span>
          </h1>
          <div
            className="ml-auto flex flex-wrap justify-end gap-1.5"
            role="group"
            aria-label="View"
          >
            <Link to="/studio" search={{}} className={pill(false)}>
              Schematic Studio
            </Link>
            <Link to="/player-tools" search={{}} className={pill(false)}>
              Player Tools
            </Link>
            <button
              type="button"
              aria-pressed={view === "chat"}
              onClick={() => setView("chat")}
              className={pill(view === "chat")}
            >
              Chat
            </button>
            <button
              type="button"
              aria-pressed={view === "tools"}
              onClick={() => setView("tools")}
              className={pill(view === "tools")}
            >
              Tools
            </button>
          </div>
        </header>

        {view === "tools" ? (
          <div className="flex-1 overflow-y-auto">
            <div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
              <div className="flex flex-wrap gap-2" role="tablist">
                {TOOLS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={tool === t.id}
                    onClick={() => setTool(t.id)}
                    className={pill(tool === t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              {tool === "splitter" && <BoardSplitter />}
              {tool === "worldbuilder" && <WorldBuilderHelper />}
              {tool === "crafting" && <CraftingLookup />}
            </div>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto">
              {messages.length === 0 ? (
                <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center px-4 text-center">
                  <div className="voxel-logo mb-6 h-16 w-16" />
                  <h2 className="font-display text-3xl tracking-wide sm:text-4xl">
                    Build smarter in <span className="text-gradient">Bloxd.io</span>
                  </h2>
                  <p className="mt-3 text-muted-foreground">
                    World Code, Code Blocks and schematics — ask anything.
                  </p>
                  <div className="mt-8 grid w-full gap-3 sm:grid-cols-2">
                    {STARTERS.map((s) => (
                      <button
                        key={s}
                        onClick={() => void send(s)}
                        className="voxel-card flex items-center gap-2 rounded-md border border-border bg-card p-4 text-left text-sm font-semibold transition-colors hover:border-primary"
                      >
                        <Sparkles className="h-4 w-4 shrink-0 text-accent" />
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
                  {messages.map((m, i) =>
                    m.role === "user" ? (
                      <div key={i} className="flex justify-end">
                        <div className="max-w-[85%] whitespace-pre-wrap rounded-lg rounded-br-sm bg-primary px-4 py-2.5 text-sm text-primary-foreground">
                          {m.content}
                        </div>
                      </div>
                    ) : (
                      <div key={i} className="flex gap-3">
                        <div className="voxel-logo mt-1 h-7 w-7 shrink-0" />
                        <div className="min-w-0 flex-1 text-sm leading-relaxed">
                          {m.content ? (
                            <Markdown text={m.content} />
                          ) : (
                            <span className="animate-pulse text-muted-foreground">
                              Mining blocks…
                            </span>
                          )}
                        </div>
                      </div>
                    ),
                  )}
                  <div ref={endRef} />
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void send(input);
              }}
              className="border-t border-border p-4"
            >
              <div
                className="mx-auto mb-2 flex max-w-3xl flex-wrap gap-1.5"
                role="group"
                aria-label="Chat mode"
              >
                {MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={mode === m.id}
                    onClick={() => setMode(m.id)}
                    className={pill(mode === m.id)}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-lg border border-input bg-card p-2 focus-within:border-primary">
                <textarea
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      void send(input);
                    }
                  }}
                  rows={1}
                  placeholder="Ask Bloxd GPT for a script or schematic..."
                  className="max-h-40 flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-hidden placeholder:text-muted-foreground"
                />
                <button
                  type="submit"
                  disabled={loading || !input.trim()}
                  aria-label="Send"
                  className="rounded-md bg-primary p-2.5 text-primary-foreground hover:bg-primary/85 disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </form>
          </>
        )}
      </main>
    </div>
  );
}
