import { useState } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Check, Copy } from "lucide-react";

export function CopyButton({ text, label = "Copy Code" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground hover:bg-primary/85"
    >
      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Copied!" : label}
    </button>
  );
}

export function CodeBox({
  code,
  lang = "javascript",
  title,
  copyLabel,
}: {
  code: string;
  lang?: string;
  title?: string;
  copyLabel?: string;
}) {
  const language = lang === "js" ? "javascript" : lang;
  return (
    <div className="voxel-card my-3 overflow-hidden rounded-lg border border-primary/30 bg-code">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-secondary px-3 py-1.5">
        <span className="min-w-0 truncate font-mono text-xs uppercase tracking-wider text-accent">
          {title ?? lang}
        </span>
        <CopyButton text={code} {...(copyLabel ? { label: copyLabel } : {})} />
      </div>
      {language === "command" ? (
        <pre className="overflow-x-auto p-4 font-mono text-sm text-primary">{code}</pre>
      ) : (
        <SyntaxHighlighter
          language={language}
          style={vscDarkPlus}
          customStyle={{ margin: 0, background: "transparent", fontSize: "0.825rem", padding: "1rem" }}
        >
          {code}
        </SyntaxHighlighter>
      )}
    </div>
  );
}
