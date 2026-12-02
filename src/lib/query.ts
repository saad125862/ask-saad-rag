type Turn = { role: 'user' | 'assistant'; content: string };

/**
 * The text used to search the notes. A very short message ("more", "2", "why?") has no meaning on its own, so it
 * is combined with the previous user question to stay on the same topic. Longer messages are searched as typed.
 */
export function retrievalQuery(messages: Turn[]): string {
  const last = messages[messages.length - 1];
  const userTurns = messages.filter((m) => m.role === 'user');
  const wordCount = last.content.trim().split(/\s+/).filter(Boolean).length;
  if (wordCount <= 3 && userTurns.length > 1) {
    return `${userTurns[userTurns.length - 2].content}\n${last.content}`;
  }
  return last.content;
}
