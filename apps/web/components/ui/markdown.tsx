import ReactMarkdown from 'react-markdown';
import rehypeSanitize from 'rehype-sanitize';
import remarkGfm from 'remark-gfm';

/** Sanitised Markdown for user content. Links open in a new tab and carry no referrer or ranking. */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="prose-bw">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        components={{
          a: ({ href, children: label }) => (
            <a href={href} target="_blank" rel="nofollow noopener noreferrer ugc">
              {label}
            </a>
          ),
          img: ({ alt }) => <span className="text-muted">[image: {alt || 'not shown'}]</span>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
