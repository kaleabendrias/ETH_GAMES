import { describe, expect, it } from 'vitest';
import { parseMarkdown } from '../../src/lib/markdown';

describe('research Markdown parser', () => {
  it('parses headings, source tables and mixed rule lists into safe data blocks', () => {
    const blocks = parseMarkdown(`# Example

## 3. Sources

| URL | Source |
|---|---|
| https://example.com/rules | Rules source |

1. First rule.
2. Second rule.

- [ ] Acceptance criterion.

> Verification note.`);

    expect(blocks[0]).toEqual({ type: 'heading', level: 1, text: 'Example' });
    expect(blocks[2]).toMatchObject({
      type: 'table',
      headers: ['URL', 'Source'],
      rows: [['https://example.com/rules', 'Rules source']],
    });
    expect(blocks[3]).toMatchObject({ type: 'list', ordered: true, items: ['First rule.', 'Second rule.'] });
    expect(blocks[4]).toMatchObject({ type: 'list', ordered: false, items: ['[ ] Acceptance criterion.'] });
    expect(blocks.at(-1)).toEqual({ type: 'quote', text: 'Verification note.' });
  });

  it('normalizes line endings and preserves fenced code as text', () => {
    const blocks = parseMarkdown('Paragraph.\r\n\r\n```ts\r\nconst safe = true;\r\n```');
    expect(blocks).toEqual([
      { type: 'paragraph', text: 'Paragraph.' },
      { type: 'code', language: 'ts', text: 'const safe = true;' },
    ]);
  });
});
