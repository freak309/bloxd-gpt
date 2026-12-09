import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { CodeBox } from "./CodeBox";

export function Markdown({ text }: { text: string }) {
  return (
    <div className="prose-chat">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ className, children }) {
            const match = /language-(\w+)/.exec(className ?? "");
            const content = String(children).replace(/\n$/, "");
            if (!match && !content.includes("\n")) {
              return <code className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[0.85em] text-accent">{children}</code>;
            }
            return <CodeBox code={content} lang={match?.[1] ?? "javascript"} />;
          },
          pre({ children }) {
            return <>{children}</>;
          },
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
