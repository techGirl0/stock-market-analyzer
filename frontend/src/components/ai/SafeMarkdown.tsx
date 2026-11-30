import ReactMarkdown from "react-markdown";

/**
 * The one ReactMarkdown configuration for AI-generated text, which is
 * untrusted: raw HTML is never rendered (skipHtml) and links open in a new
 * tab without leaking window access back to the target page.
 */
export function SafeMarkdown({ children }: { children: string }) {
  return (
    <ReactMarkdown
      skipHtml
      components={{
        a: ({ href, children }) => (
          <a href={href} target="_blank" rel="noopener noreferrer">
            {children}
          </a>
        ),
      }}
    >
      {children}
    </ReactMarkdown>
  );
}
