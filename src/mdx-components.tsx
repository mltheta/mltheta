import type { MDXComponents } from 'mdx/types';
import React from 'react';
import { CodeBlock } from '@/components/common/CodeBlock';
import { ResponsiveTable } from '@/components/common/ResponsiveTable';

function cleanMathTex(inner: string): string {
  return inner
    .replace(/\\times/g, '×')
    .replace(/\\to/g, '→')
    .replace(/\\(?:mathbf|boldsymbol|mathrm|text|mathcal|hat|bar|tilde|vec)\{([^}]*)\}/g, '$1')
    .replace(/\\[a-zA-Z]+/g, '')
    .replace(/\\([%$&#_{}|])/g, '$1')
    .replace(/[{}^_]/g, '');
}

function findKatexAnnotation(node: React.ReactNode): string | null {
  if (Array.isArray(node)) {
    for (const child of node) {
      const found = findKatexAnnotation(child);
      if (found !== null) return found;
    }
    return null;
  }
  if (React.isValidElement<{ children?: React.ReactNode; encoding?: string }>(node)) {
    if (node.type === 'annotation') {
      return extractPlainText(node.props.children);
    }
    return findKatexAnnotation(node.props.children);
  }
  return null;
}

function extractPlainText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractPlainText).join('');
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractPlainText(node.props.children);
  }
  return '';
}

function extractReactText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(extractReactText).join('');
  if (React.isValidElement<{ children?: React.ReactNode; className?: string }>(node)) {
    const className = typeof node.props.className === 'string' ? node.props.className : '';
    if (/\bkatex\b/.test(className)) {
      const tex = findKatexAnnotation(node.props.children);
      if (tex !== null) return cleanMathTex(tex);
    }
    if (/\bkatex-mathml\b/.test(className)) {
      return '';
    }
    return extractReactText(node.props.children);
  }
  return '';
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/['"`‘’“”]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function makeHeading(Tag: 'h2' | 'h3' | 'h4') {
  return function Heading({ children, id, className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
    const computedId = id || slugifyHeading(extractReactText(children)) || undefined;
    const mergedClass = ['scroll-mt-20', className].filter(Boolean).join(' ');
    return (
      <Tag id={computedId} className={mergedClass} {...props}>
        {children}
      </Tag>
    );
  };
}

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    ...components,
    h2: makeHeading('h2'),
    h3: makeHeading('h3'),
    h4: makeHeading('h4'),
    pre: (props) => <CodeBlock {...props} />,
    code: ({ children, className, ...props }) => {
      // Inline code pills (e.g. `learning_rate`, `self.weights_`)
      if (!className) {
        return (
          <code className="px-1.5 py-0.5 rounded-md font-mono text-[13px] bg-stone-200/80 dark:bg-[#171c2b] text-brand-900 dark:text-[#9ee6b8] border border-stone-300/60 dark:border-[#262e45] font-semibold" {...props}>
            {children}
          </code>
        );
      }
      return <code className={className} {...props}>{children}</code>;
    },
    table: ({ children, ...props }) => (
      <ResponsiveTable>
        <table className="w-full text-sm text-center border-collapse min-w-[540px]" {...props}>
          {children}
        </table>
      </ResponsiveTable>
    ),
    thead: ({ children, ...props }) => (
      <thead className="bg-[#f8f4e6] dark:bg-[#141926] border-b border-[#ded5bd] dark:border-[#1f2433] text-xs font-semibold text-stone-800 dark:text-[#e8ebf4] tracking-wider" {...props}>
        {children}
      </thead>
    ),
    th: ({ children, ...props }) => (
      <th className="px-4 py-3 text-stone-900 dark:text-[#e8ebf4] font-semibold text-center whitespace-nowrap" {...props}>
        {children}
      </th>
    ),
    td: ({ children, ...props }) => (
      <td className="px-4 py-2.5 border-b border-[#eae2cc] dark:border-[#1a1f2e] text-stone-700 dark:text-[#c9d1e6] tabular-nums text-center" {...props}>
        {children}
      </td>
    ),
    tr: ({ children, ...props }) => (
      <tr className="hover:bg-[#f6f0df]/80 dark:hover:bg-[#151a28] transition-colors last:border-b-0" {...props}>
        {children}
      </tr>
    ),
  };
}
