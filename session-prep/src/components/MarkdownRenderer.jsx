import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import 'katex/dist/katex.min.css';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import MermaidChart from './MermaidChart';
import MathChart from './MathChart';

export default function MarkdownRenderer({ content, className = '' }) {
  if (!content) return null;

  // На случай, если из JSON/БД пришли экранированные "\n" вместо реальных переносов строк
  const normalized = String(content).replace(/\\n/g, '\n');

  return (
    <div className={`markdown-content leading-relaxed ${className}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[rehypeKatex]}
        components={{
          // Убираем внешнюю обёртку <pre>, чтобы не было двойных отступов
          pre: ({ children }) => <>{children}</>,
          code({ className: codeClass, children, ...props }) {
            const match = /language-(\w+)/.exec(codeClass || '');
            const codeText = String(children).replace(/\n$/, '');


            if (match?.[1] === 'mermaid') {
              return <MermaidChart chart={String(children).replace(/\n$/, '')} />;
            }

            if (match?.[1] === 'chart') {
              return <MathChart rawConfig={String(children).trim()}/>;
            }
            // Многострочный код с указанным языком (```cpp ... ```)
            if (match) {
              return (
                <div className="my-3 rounded-xl overflow-hidden border border-slate-700/70 text-xs sm:text-sm">
                  <div className="bg-slate-800/90 text-slate-400 px-3 py-1 text-[11px] font-mono uppercase tracking-wider border-b border-slate-700/70">
                    {match[1]}
                  </div>
                  <SyntaxHighlighter
                    customStyle={{ background: '#0f172a', margin: 0, padding: '14px' }}
                    language={match[1]}
                    PreTag="div"
                    style={vscDarkPlus}
                    {...props}
                  >
                    {codeText}
                  </SyntaxHighlighter>
                </div>
              );
            }

            // Многострочный код без указания языка (``` ... ```)
            if (codeText.includes('\n')) {
              return (
                <pre className="my-3 p-3 rounded-xl bg-slate-900 border border-slate-700/70 overflow-x-auto text-xs sm:text-sm font-mono text-indigo-200">
                  <code {...props}>{codeText}</code>
                </pre>
              );
            }

            // Короткий код внутри строки (`cout`)
            return (
              <code
                className="px-1.5 py-0.5 mx-0.5 rounded-md bg-slate-800 text-indigo-300 font-mono text-[0.9em] border border-slate-700/60"
                {...props}
              >
                {children}
              </code>
            );
          },
          strong: ({ children }) => <strong className="font-bold text-white">{children}</strong>,
          ul: ({ children }) => <ul className="list-disc pl-5 my-2 space-y-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-5 my-2 space-y-1">{children}</ol>,
          p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
        }}
      >
        {normalized}
      </ReactMarkdown>
    </div>
  );
}