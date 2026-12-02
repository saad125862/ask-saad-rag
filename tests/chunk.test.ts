import { describe, expect, it } from 'vitest';
import { chunkMarkdown, parseDoc, splitText } from '../src/lib/chunk';

const doc = `---
title: Demo Project
---

## What it is
A small demo.

## Stack
Next.js and PostgreSQL.
`;

describe('parseDoc', () => {
  it('reads the title from frontmatter and strips it', () => {
    const r = parseDoc(doc, 'fallback');
    expect(r.title).toBe('Demo Project');
    expect(r.body).not.toContain('---');
  });
  it('uses the fallback title without frontmatter', () => {
    expect(parseDoc('## Hi\ntext', 'fallback').title).toBe('fallback');
  });
});

describe('chunkMarkdown', () => {
  it('makes one chunk per heading, each prefixed with title and heading', () => {
    const chunks = chunkMarkdown('demo', doc);
    expect(chunks).toHaveLength(2);
    expect(chunks[0].content.startsWith('Demo Project — What it is\n')).toBe(true);
    expect(chunks[1].heading).toBe('Stack');
    expect(chunks.every((c) => c.source === 'demo')).toBe(true);
  });

  it('handles Windows line endings the same way', () => {
    const a = chunkMarkdown('demo', doc);
    const b = chunkMarkdown('demo', doc.replace(/\n/g, '\r\n'));
    expect(b.map((c) => c.hash)).toEqual(a.map((c) => c.hash));
  });

  it('gives stable hashes that change with content or salt', () => {
    const a = chunkMarkdown('demo', doc, { salt: 'm1' });
    expect(chunkMarkdown('demo', doc, { salt: 'm1' })[0].hash).toBe(a[0].hash);
    expect(chunkMarkdown('demo', doc, { salt: 'm2' })[0].hash).not.toBe(a[0].hash);
    expect(chunkMarkdown('demo', doc.replace('small', 'tiny'), { salt: 'm1' })[0].hash).not.toBe(a[0].hash);
  });

  it('splits long sections and keeps every piece under the limit', () => {
    const long = `## Long\n${'This is a sentence about work. '.repeat(120)}`;
    const chunks = chunkMarkdown('long', long, { maxChars: 500 });
    expect(chunks.length).toBeGreaterThan(1);
    for (const c of chunks) expect(c.content.length).toBeLessThanOrEqual(500 + 'long — Long\n'.length);
  });

  it('ignores empty sections', () => {
    expect(chunkMarkdown('x', '## Empty\n\n## Full\ntext')).toHaveLength(1);
  });
});

describe('splitText', () => {
  it('returns short text untouched', () => {
    expect(splitText('short', 100)).toEqual(['short']);
  });
  it('hard-splits a single oversized word run', () => {
    const pieces = splitText('x'.repeat(250), 100);
    expect(pieces.length).toBe(3);
    expect(pieces.every((p) => p.length <= 100)).toBe(true);
  });
});
