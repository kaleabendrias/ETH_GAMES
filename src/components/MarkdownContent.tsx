import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { parseMarkdown } from '../lib/markdown';
import type { MarkdownBlock } from '../lib/markdown';

const inlinePattern = /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*|\[[^\]\n]+\]\([^\s]+\)|https?:\/\/[^\s|]+)/g;

function splitTrailingUrlPunctuation(value: string): { url: string; trailing: string } {
  let url = value;
  let trailing = '';

  while (/[.,;:!?]$/.test(url)) {
    trailing = (url.at(-1) ?? '') + trailing;
    url = url.slice(0, -1);
  }

  const openingParentheses = (url.match(/\(/g) ?? []).length;
  const closingParentheses = (url.match(/\)/g) ?? []).length;
  if (url.endsWith(')') && closingParentheses > openingParentheses) {
    trailing = `)${trailing}`;
    url = url.slice(0, -1);
  }

  return { url, trailing };
}

function ExternalLink({ url, children }: { readonly url: string; readonly children: ReactNode }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  );
}

export function renderInlineMarkdown(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  // Recursive emphasis/link rendering must never share a mutable regex cursor.
  const pattern = new RegExp(inlinePattern.source, 'g');

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${match.index}-${token.slice(0, 16)}`;

    if (token.startsWith('`')) {
      nodes.push(<code key={key}>{token.slice(1, -1)}</code>);
    } else if (token.startsWith('**')) {
      nodes.push(<strong key={key}>{renderInlineMarkdown(token.slice(2, -2))}</strong>);
    } else if (token.startsWith('*')) {
      nodes.push(<em key={key}>{renderInlineMarkdown(token.slice(1, -1))}</em>);
    } else if (token.startsWith('[')) {
      const linkMatch = /^\[([^\]]+)\]\((.+)\)$/.exec(token);
      const label = linkMatch?.[1] ?? token;
      const target = linkMatch?.[2] ?? '';
      if (/^https?:\/\//.test(target)) {
        nodes.push(
          <ExternalLink key={key} url={target}>
            {renderInlineMarkdown(label)}
          </ExternalLink>,
        );
      } else if (/^[\w-]+\.md(?:#.*)?$/.test(target)) {
        const [fileName, hash] = target.split('#');
        const id = fileName?.replace(/\.md$/, '') ?? '';
        nodes.push(
          <Link key={key} to={`/research/${id}${hash === undefined ? '' : `#${hash}`}`}>
            {renderInlineMarkdown(label)}
          </Link>,
        );
      } else {
        nodes.push(label);
      }
    } else {
      const { url, trailing } = splitTrailingUrlPunctuation(token);
      nodes.push(
        <ExternalLink key={key} url={url}>
          {url}
        </ExternalLink>,
      );
      if (trailing !== '') {
        nodes.push(trailing);
      }
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function Heading({ level, index, children }: { readonly level: number; readonly index: number; readonly children: ReactNode }) {
  const safeLevel = Math.min(6, Math.max(2, level));
  switch (safeLevel) {
    case 2:
      return <h2 id={`section-${index}`} tabIndex={-1}>{children}</h2>;
    case 3:
      return <h3>{children}</h3>;
    case 4:
      return <h4>{children}</h4>;
    case 5:
      return <h5>{children}</h5>;
    default:
      return <h6>{children}</h6>;
  }
}

function MarkdownListItem({ text }: { readonly text: string }) {
  const unchecked = text.startsWith('[ ] ');
  const checked = text.startsWith('[x] ') || text.startsWith('[X] ');

  if (!unchecked && !checked) {
    return <li>{renderInlineMarkdown(text)}</li>;
  }

  return (
    <li className="markdown-task-item" data-checked={checked ? 'true' : 'false'}>
      <span className="markdown-task-item__box" aria-hidden="true">
        {checked ? '✓' : ''}
      </span>
      <span className="visually-hidden">{checked ? 'Completed: ' : 'Not completed: '}</span>
      <span>{renderInlineMarkdown(text.slice(4))}</span>
    </li>
  );
}

function renderBlock(block: MarkdownBlock, key: number): ReactNode {
  switch (block.type) {
    case 'heading':
      return (
        <Heading key={key} index={key} level={block.level}>
          {renderInlineMarkdown(block.text)}
        </Heading>
      );
    case 'paragraph':
      return <p key={key}>{renderInlineMarkdown(block.text)}</p>;
    case 'quote':
      return (
        <blockquote key={key}>
          {block.text.split(/\n\s*\n/).map((paragraph, index) => (
            <p key={index}>{renderInlineMarkdown(paragraph.replace(/\n/g, ' '))}</p>
          ))}
        </blockquote>
      );
    case 'code':
      return (
        <pre key={key} className="markdown-code-block" data-language={block.language || undefined}>
          <code>{block.text}</code>
        </pre>
      );
    case 'list': {
      const items = block.items.map((item, index) => <MarkdownListItem key={index} text={item} />);
      return block.ordered ? <ol key={key}>{items}</ol> : <ul key={key}>{items}</ul>;
    }
    case 'table':
      return (
        <div
          className="markdown-table-wrap"
          key={key}
          role="region"
          aria-label="Scrollable research table"
          tabIndex={0}
        >
          <table>
            <thead>
              <tr>
                {block.headers.map((header, index) => (
                  <th scope="col" key={index}>
                    {renderInlineMarkdown(header)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {block.headers.map((_, cellIndex) => (
                    <td key={cellIndex}>{renderInlineMarkdown(row[cellIndex] ?? '')}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case 'divider':
      return <hr key={key} />;
  }
}

export interface MarkdownContentProps {
  readonly source: string;
  /** Research pages already render the dossier title as their page h1. */
  readonly skipDocumentTitle?: boolean;
  readonly className?: string;
}

export function MarkdownContent({
  source,
  skipDocumentTitle = true,
  className = 'markdown-content',
}: MarkdownContentProps) {
  const blocks = useMemo(() => parseMarkdown(source), [source]);
  const visibleBlocks =
    skipDocumentTitle && blocks[0]?.type === 'heading' && blocks[0].level === 1
      ? blocks.slice(1)
      : blocks;

  const contents = visibleBlocks.flatMap((block, index) =>
    block.type === 'heading' && block.level === 2 ? [{ index, text: block.text }] : [],
  );
  const document = <div className={className}>{visibleBlocks.map(renderBlock)}</div>;
  if (contents.length < 3) return document;

  return (
    <div className="reader">
      <nav aria-label="On this page" className="reader__nav">
        <p className="eyebrow">On this page</p>
        {contents.map(({ index, text }) => (
          <a key={index} href={`#section-${index}`}>{text}</a>
        ))}
      </nav>
      {document}
    </div>
  );
}
