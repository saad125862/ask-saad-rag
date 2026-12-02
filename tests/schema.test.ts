import { describe, expect, it } from 'vitest';
import { bodySchema } from '../src/lib/schema';

const ok = (messages: unknown) => bodySchema.safeParse({ messages }).success;

describe('bodySchema', () => {
  it('accepts a normal question', () => {
    expect(ok([{ role: 'user', content: 'Where did Saad study?' }])).toBe(true);
  });

  it('rejects a user message over 500 characters', () => {
    expect(ok([{ role: 'user', content: 'a'.repeat(501) }])).toBe(false);
    expect(ok([{ role: 'user', content: 'a'.repeat(500) }])).toBe(true);
  });

  it('accepts a long earlier assistant answer in the history', () => {
    expect(
      ok([
        { role: 'user', content: 'How does Saad work?' },
        { role: 'assistant', content: 'x'.repeat(1500) },
        { role: 'user', content: 'more' },
      ])
    ).toBe(true);
  });

  it('rejects an absurdly long assistant message, empty content and too many messages', () => {
    expect(ok([{ role: 'assistant', content: 'x'.repeat(4001) }])).toBe(false);
    expect(ok([{ role: 'user', content: '' }])).toBe(false);
    expect(ok(Array.from({ length: 13 }, () => ({ role: 'user', content: 'hi' })))).toBe(false);
  });
});
