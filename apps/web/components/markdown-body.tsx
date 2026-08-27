import type { Components } from "react-markdown";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const components: Components = {
  h1: ({ children }) => <h2 className="mt-3 text-base font-semibold first:mt-0">{children}</h2>,
  h2: ({ children }) => <h2 className="mt-3 text-base font-semibold first:mt-0">{children}</h2>,
  h3: ({ children }) => <h3 className="mt-3 text-sm font-semibold first:mt-0">{children}</h3>,
  p: ({ children }) => <p className="mt-2 text-pretty leading-6 first:mt-0">{children}</p>,
  ul: ({ children }) => <ul className="mt-2 list-disc space-y-1 pl-5 marker:text-muted">{children}</ul>,
  ol: ({ children }) => <ol className="mt-2 list-decimal space-y-1 pl-5 marker:text-muted">{children}</ol>,
  li: ({ children }) => <li className="leading-6">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
  em: ({ children }) => <em className="italic">{children}</em>,
  a: ({ href, children }) => (
    <a href={href} className="text-evaluate underline decoration-evaluate/40 underline-offset-2" target="_blank" rel="noreferrer">
      {children}
    </a>
  ),
  code: ({ className, children }) => {
    const block = Boolean(className);
    if (block) {
      return (
        <pre className="mt-2 overflow-x-auto rounded-md border border-line bg-bg px-3 py-2 font-mono text-xs leading-5">
          <code className={className}>{children}</code>
        </pre>
      );
    }
    return <code className="rounded bg-bg px-1 py-0.5 font-mono text-[0.85em]">{children}</code>;
  },
  pre: ({ children }) => <>{children}</>,
  table: ({ children }) => (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="text-muted">{children}</thead>,
  th: ({ children }) => <th className="border-b border-line py-1.5 pr-3 font-semibold">{children}</th>,
  td: ({ children }) => <td className="border-b border-line/70 py-1.5 pr-3 align-top">{children}</td>,
  hr: () => <hr className="my-3 border-line" />,
  blockquote: ({ children }) => (
    <blockquote className="mt-2 border-l-2 border-evaluate/50 pl-3 text-muted">{children}</blockquote>
  ),
};

export function MarkdownBody({ children }: { children: string }) {
  return (
    <div className="text-sm">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </ReactMarkdown>
    </div>
  );
}
