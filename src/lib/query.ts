type Turn = { role: 'user' | 'assistant'; content: string };

/**
 * When the "limits" note (things Saad has not done) is retrieved, the "learning" note (how he picks up new tools
 * quickly, with evidence) must come with it, so an honest "not yet" is always followed by the confident context.
 */
/**
 * A topic overview question ("Full Stack", "AI") should see the whole overview note, not just the five closest
 * chunks. Returns the topic note to load in full when the best match comes from one.
 */
export function topicToLoad(sources: string[]): string | null {
  const first = sources[0];
  return first && first.startsWith('topic-') ? first : null;
}

/**
 * Questions about how Saad uses Claude, his AI tools or his workflow must always get the complete step-by-step
 * answer, so the whole workflow note is loaded for them instead of relying on the search ranking.
 */
export function wantsWorkflow(question: string): boolean {
  return /\b(claude|claude code|workflow|work flow|methodolog\w*|process|steps?|step[- ]by[- ]step|coding agents?|ai (tools?|assistants?|agents?|coding)|how (does|do|did) (saad|he) (work|build|develop|use|approach)|how (saad|he) (works?|builds?|develops?|uses?|approaches))\b/i.test(question);
}

export function needsLearningNote(sources: string[]): boolean {
  return sources.includes('limits') && !sources.includes('learning');
}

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
