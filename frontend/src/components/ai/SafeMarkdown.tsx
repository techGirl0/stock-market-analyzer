import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import styles from "./SafeMarkdown.module.css";

/**
 * The one ReactMarkdown configuration for AI-generated text, which is
 * untrusted: raw HTML is never rendered (skipHtml) and links open in a new
 * tab without leaking window access back to the target page.
 */
export function SafeMarkdown({ children }: { children: string }) {
  return (
    <ReactMarkdown
      skipHtml
      remarkPlugins={[remarkGfm]}
      components={{
        a: ({ href, children }) => (
          <a href={href} target="_blank" rel="noopener noreferrer">
            {children}
          </a>
        ),
        table: ({ children }) => (
          <div className={styles.tableWrap}>
            <table className={styles.table}>{children}</table>
          </div>
        ),
      }}
    >
      {children}
    </ReactMarkdown>
  );
}
