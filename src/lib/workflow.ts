/**
 * Questions about how Saad uses Claude or his AI tools, or about his workflow, always get the complete answer
 * straight from the workflow note (no model involved), so every step is always present, in order, with its details.
 */

/** Stricter than the search-boost check: only clear workflow / Claude / AI-tools questions get the fixed answer. */
export function wantsWorkflowAnswer(question: string): boolean {
  return /\b(claude|workflow|work flow|step[- ]by[- ]step|coding agents?|ai (tools?|assistants?|coding)|how (does|do|did) (saad|he) (work|build|develop|use|approach)|how (saad|he) (works?|builds?|develops?|uses?|approaches))\b/i.test(
    question
  );
}

const ORDER = ['Daily use', 'The full workflow, step by step', 'Speed', 'Example'];

type Part = { heading: string; content: string };

function rank(heading: string): number {
  const i = ORDER.indexOf(heading);
  return i === -1 ? ORDER.length : i;
}

/** Every chunk starts with a "Title — Heading" line; the rest is the note's own text. */
function bodyOf(part: Part): string {
  return part.content.split('\n').slice(1).join('\n').trim();
}

/** Builds the answer from the workflow note's own sections, in their written order, citing source [1]. */
export function composeWorkflowAnswer(parts: Part[]): string {
  const sorted = [...parts].sort((a, b) => rank(a.heading) - rank(b.heading));
  return sorted
    .map((p) => {
      const text = bodyOf(p);
      if (p.heading === 'The full workflow, step by step') {
        // Put the citation after the introduction line, so it does not trail the last numbered step.
        const [first, ...rest] = text.split('\n');
        return [`${first.replace(/:\s*$/, '')} [1]:`, ...rest].join('\n');
      }
      return `${text} [1]`;
    })
    .filter(Boolean)
    .join('\n\n');
}
