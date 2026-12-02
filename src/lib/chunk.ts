import { createHash } from 'node:crypto';

export type Chunk = {
  source: string;
  title: string;
  heading: string;
  content: string;
  hash: string;
};

export function sha256(text: string): string {
  return createHash('sha256').update(text).digest('hex');
}

/** Reads an optional `title:` from a frontmatter block and returns the body without it. */
export function parseDoc(raw: string, fallbackTitle: string): { title: string; body: string } {
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?/);
  if (!m) return { title: fallbackTitle, body: raw };
  const t = m[1].match(/^title:\s*(.+)$/m);
  return { title: t ? t[1].trim() : fallbackTitle, body: raw.slice(m[0].length) };
}

/** Splits text into pieces of at most `max` characters, on paragraph then sentence boundaries. */
export function splitText(text: string, max: number): string[] {
  if (text.length <= max) return [text];
  const units = text
    .split(/\n{2,}/)
    .flatMap((p) => (p.length > max ? p.split(/(?<=[.!?])\s+/) : [p]))
    .flatMap((u) => (u.length > max ? u.match(new RegExp(`.{1,${max}}`, 'gs')) ?? [u] : [u]));
  const pieces: string[] = [];
  let cur = '';
  for (const u of units) {
    if (cur && cur.length + u.length + 1 > max) {
      pieces.push(cur);
      cur = u;
    } else {
      cur = cur ? `${cur}\n${u}` : u;
    }
  }
  if (cur) pieces.push(cur);
  return pieces;
}

/**
 * Splits a markdown file into chunks by heading (#, ##, ###). Every chunk starts with "Title — Heading"
 * so it still makes sense on its own when retrieved.
 */
export function chunkMarkdown(source: string, raw: string, opts: { maxChars?: number; salt?: string } = {}): Chunk[] {
  const max = opts.maxChars ?? 2400; // large enough to keep a full numbered workflow together in one chunk
  const { title, body } = parseDoc(raw.replace(/\r\n/g, '\n'), source);

  const sections: { heading: string; text: string }[] = [];
  let heading = title;
  let buf: string[] = [];
  const flush = () => {
    const text = buf.join('\n').trim();
    if (text) sections.push({ heading, text });
    buf = [];
  };
  for (const line of body.split('\n')) {
    const h = line.match(/^#{1,3}\s+(.+)$/);
    if (h) {
      flush();
      heading = h[1].trim();
    } else {
      buf.push(line);
    }
  }
  flush();

  const out: Chunk[] = [];
  for (const s of sections) {
    for (const piece of splitText(s.text, max)) {
      const content = `${title} — ${s.heading}\n${piece}`;
      out.push({ source, title, heading: s.heading, content, hash: sha256(`${opts.salt ?? ''}\n${content}`) });
    }
  }
  return out;
}
