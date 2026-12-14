export type MarkdownBlock =
  | { readonly type: 'heading'; readonly level: number; readonly text: string }
  | { readonly type: 'paragraph'; readonly text: string }
  | { readonly type: 'quote'; readonly text: string }
  | { readonly type: 'code'; readonly text: string; readonly language: string }
  | {
      readonly type: 'list';
      readonly ordered: boolean;
      readonly items: readonly string[];
    }
  | {
      readonly type: 'table';
      readonly headers: readonly string[];
      readonly rows: readonly (readonly string[])[];
    }
  | { readonly type: 'divider' };

const headingPattern = /^(#{1,6})\s+(.+)$/;
const unorderedItemPattern = /^\s*[-*+]\s+(.+)$/;
const orderedItemPattern = /^\s*\d+[.)]\s+(.+)$/;
const quotePattern = /^>\s?(.*)$/;
const dividerPattern = /^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;

function splitTableRow(line: string): string[] {
  const trimmed = line.trim();
  const withoutOuterPipes = trimmed.replace(/^\|/, '').replace(/\|$/, '');
  return withoutOuterPipes.split('|').map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  if (!line.includes('-')) {
    return false;
  }
  const cells = splitTableRow(line);
  return cells.length > 0 && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

function isTableStart(lines: readonly string[], index: number): boolean {
  const line = lines[index];
  const nextLine = lines[index + 1];
  return (
    line !== undefined &&
    nextLine !== undefined &&
    line.includes('|') &&
    line.trim() !== '' &&
    isTableSeparator(nextLine)
  );
}

function startsBlock(lines: readonly string[], index: number): boolean {
  const line = lines[index];
  if (line === undefined) {
    return false;
  }

  return (
    headingPattern.test(line) ||
    unorderedItemPattern.test(line) ||
    orderedItemPattern.test(line) ||
    quotePattern.test(line) ||
    dividerPattern.test(line) ||
    line.trimStart().startsWith('```') ||
    isTableStart(lines, index)
  );
}

/**
 * A deliberately small, safe parser for the repository's research Markdown.
 * It produces data rather than HTML, so source text is always escaped by React.
 */
export function parseMarkdown(source: string): MarkdownBlock[] {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let index = 0;

  while (index < lines.length) {
    const line = lines[index];
    if (line === undefined) {
      break;
    }

    if (line.trim() === '') {
      index += 1;
      continue;
    }

    const heading = headingPattern.exec(line);
    if (heading !== null) {
      blocks.push({
        type: 'heading',
        level: heading[1]?.length ?? 1,
        text: heading[2] ?? '',
      });
      index += 1;
      continue;
    }

    if (line.trimStart().startsWith('```')) {
      const language = line.trimStart().slice(3).trim();
      const codeLines: string[] = [];
      index += 1;
      while (index < lines.length && !(lines[index]?.trimStart().startsWith('```') ?? false)) {
        codeLines.push(lines[index] ?? '');
        index += 1;
      }
      if (index < lines.length) {
        index += 1;
      }
      blocks.push({ type: 'code', language, text: codeLines.join('\n') });
      continue;
    }

    if (dividerPattern.test(line)) {
      blocks.push({ type: 'divider' });
      index += 1;
      continue;
    }

    if (isTableStart(lines, index)) {
      const headers = splitTableRow(line);
      const rows: string[][] = [];
      index += 2;
      while (index < lines.length) {
        const rowLine = lines[index];
        if (rowLine === undefined || rowLine.trim() === '' || !rowLine.includes('|')) {
          break;
        }
        rows.push(splitTableRow(rowLine));
        index += 1;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    const quote = quotePattern.exec(line);
    if (quote !== null) {
      const quoteLines = [quote[1] ?? ''];
      index += 1;
      while (index < lines.length) {
        const nextQuote = quotePattern.exec(lines[index] ?? '');
        if (nextQuote === null) {
          break;
        }
        quoteLines.push(nextQuote[1] ?? '');
        index += 1;
      }
      blocks.push({ type: 'quote', text: quoteLines.join('\n') });
      continue;
    }

    const unordered = unorderedItemPattern.test(line);
    const ordered = orderedItemPattern.test(line);
    if (unordered || ordered) {
      const items: string[] = [];
      const pattern = ordered ? orderedItemPattern : unorderedItemPattern;
      while (index < lines.length) {
        const item = pattern.exec(lines[index] ?? '');
        if (item === null) {
          break;
        }
        items.push(item[1] ?? '');
        index += 1;
      }
      blocks.push({ type: 'list', ordered, items });
      continue;
    }

    const paragraphLines = [line.trim()];
    index += 1;
    while (index < lines.length) {
      const nextLine = lines[index];
      if (nextLine === undefined || nextLine.trim() === '' || startsBlock(lines, index)) {
        break;
      }
      paragraphLines.push(nextLine.trim());
      index += 1;
    }
    blocks.push({ type: 'paragraph', text: paragraphLines.join(' ') });
  }

  return blocks;
}
