import { describe, expect, it } from 'vitest';
import { composeWorkflowAnswer, wantsWorkflowAnswer } from '../src/lib/workflow';

const parts = [
  { heading: 'Example', content: 'T — Example\nFor Distributor ERP he analysed a 694-screen prototype.' },
  { heading: 'Speed', content: 'T — Speed\nAbout 2 weeks versus 1.5 to 2 months.' },
  { heading: 'The full workflow, step by step', content: 'T — The full workflow, step by step\nSaad follows the same order on every project:\n1. Analyze the structure. Details one.\n2. Settle the questions. Details two.' },
  { heading: 'Daily use', content: 'T — Daily use\nSaad uses Claude Code every day.' },
];

describe('wantsWorkflowAnswer', () => {
  it.each(['How does Saad use Claude Code?', 'how he use claude', 'What AI tools does Saad use?', 'which ai tools he use', "What is Saad's workflow?", 'How does Saad work with coding agents?', 'Explain his step by step process'])(
    'is true for "%s"',
    (q) => expect(wantsWorkflowAnswer(q)).toBe(true)
  );
  it.each(['Where did Saad study?', 'What is the process for contacting Saad?', 'Does Saad know Django?', '2', 'tell me more'])(
    'is false for "%s"',
    (q) => expect(wantsWorkflowAnswer(q)).toBe(false)
  );
});

describe('composeWorkflowAnswer', () => {
  const text = composeWorkflowAnswer(parts);

  it('puts the sections in the written order regardless of input order', () => {
    expect(text.indexOf('Claude Code every day')).toBeLessThan(text.indexOf('1. Analyze'));
    expect(text.indexOf('2. Settle')).toBeLessThan(text.indexOf('About 2 weeks'));
    expect(text.indexOf('About 2 weeks')).toBeLessThan(text.indexOf('Distributor ERP'));
  });

  it('keeps every step with its details and does not append the citation to the last step', () => {
    expect(text).toContain('1. Analyze the structure. Details one.');
    expect(text).toContain('2. Settle the questions. Details two.\n');
    expect(text).toContain('on every project [1]:');
  });

  it('cites source 1 after each paragraph', () => {
    expect(text).toContain('every day. [1]');
  });
});
