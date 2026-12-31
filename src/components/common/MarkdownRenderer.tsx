'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

/**
 * Shared GitHub-flavoured markdown renderer with the Pathfinder dark theme.
 * Headings, tables, code, blockquotes and lists are styled to match the app
 * rather than relying on raw prose defaults.
 */
export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className }) => {
  return (
    <div className={`prose prose-invert max-w-none text-xs leading-relaxed ${className ?? ''}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ node, ...props }) => (
            <h1 className="text-lg font-bold text-gold-400 mt-4 mb-2 pb-1 border-b border-slate-800 font-mono" {...props} />
          ),
          h2: ({ node, ...props }) => (
            <h2 className="text-base font-bold text-cyan-300 mt-3 mb-1.5 pb-1 border-b border-slate-800/80 font-mono" {...props} />
          ),
          h3: ({ node, ...props }) => (
            <h3 className="text-sm font-semibold text-slate-100 mt-2.5 mb-1 font-mono" {...props} />
          ),
          p: ({ node, ...props }) => (
            <p className="text-slate-300 my-2" {...props} />
          ),
          a: ({ node, ...props }) => (
            <a className="text-cyan-400 hover:text-cyan-300 underline underline-offset-2 break-words" target="_blank" rel="noopener noreferrer" {...props} />
          ),
          table: ({ node, ...props }) => (
            <div className="overflow-x-auto my-3">
              <table className="min-w-full text-xs font-mono border-collapse border border-slate-800 bg-slate-950/60" {...props} />
            </div>
          ),
          th: ({ node, ...props }) => (
            <th className="border border-slate-800 bg-slate-900/90 px-3 py-1.5 text-left text-slate-300 font-semibold" {...props} />
          ),
          td: ({ node, ...props }) => (
            <td className="border border-slate-800 px-3 py-1.5 text-slate-300" {...props} />
          ),
          code: ({ node, className: codeClassName, children, ...props }) => {
            const isInline = !codeClassName;
            if (isInline) {
              return (
                <code className="px-1.5 py-0.5 rounded bg-slate-900 text-gold-300 border border-slate-800 font-mono text-[11px]" {...props}>
                  {children}
                </code>
              );
            }
            return (
              <pre className="p-3 rounded-xl bg-[#050914] text-cyan-200 border border-slate-800 font-mono text-xs overflow-x-auto my-2">
                <code {...props}>{children}</code>
              </pre>
            );
          },
          blockquote: ({ node, ...props }) => (
            <blockquote className="border-l-2 border-gold-500 pl-3 italic text-slate-400 my-2" {...props} />
          ),
          ul: ({ node, ...props }) => (
            <ul className="list-disc list-inside space-y-1 my-1 text-slate-300" {...props} />
          ),
          ol: ({ node, ...props }) => (
            <ol className="list-decimal list-inside space-y-1 my-1 text-slate-300" {...props} />
          ),
          hr: ({ node, ...props }) => (
            <hr className="border-slate-800 my-4" {...props} />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};
