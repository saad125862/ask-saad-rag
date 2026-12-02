import { describe, expect, it } from 'vitest';
import { needsLearningNote, retrievalQuery, topicToLoad, wantsWorkflow } from '../src/lib/query';

describe('wantsWorkflow', () => {
  it.each([
    'How does Saad use Claude Code?',
    'how he use claude',
    "What is Saad's workflow?",
    'Which AI tools does he use?',
    'How does Saad work with coding agents?',
    'What are his steps from database to deployment?',
    'How does he build a project?',
  ])('is true for "%s"', (q) => expect(wantsWorkflow(q)).toBe(true));

  it.each(['Where did Saad study?', "What is Saad's phone number?", 'Does Saad know Django?', 'What is ShopSync?'])(
    'is false for "%s"',
    (q) => expect(wantsWorkflow(q)).toBe(false)
  );
});

describe('topicToLoad', () => {
  it('loads the whole topic note when the best match is a topic note', () => {
    expect(topicToLoad(['topic-ai', 'workflow', 'about'])).toBe('topic-ai');
    expect(topicToLoad(['topic-fullstack'])).toBe('topic-fullstack');
  });
  it('does nothing for other questions', () => {
    expect(topicToLoad(['about', 'topic-ai'])).toBeNull();
    expect(topicToLoad([])).toBeNull();
  });
});

describe('needsLearningNote', () => {
  it('asks for the learning note whenever limits is retrieved without it', () => {
    expect(needsLearningNote(['faq', 'limits'])).toBe(true);
  });
  it('does not duplicate it or add it when limits is absent', () => {
    expect(needsLearningNote(['limits', 'learning'])).toBe(false);
    expect(needsLearningNote(['faq', 'about'])).toBe(false);
  });
});

describe('retrievalQuery', () => {
  it('searches a normal question as typed', () => {
    expect(retrievalQuery([{ role: 'user', content: 'How does Saad use Claude Code?' }])).toBe('How does Saad use Claude Code?');
  });

  it('adds the previous user question to a very short follow-up', () => {
    const q = retrievalQuery([
      { role: 'user', content: 'How does Saad use Claude Code?' },
      { role: 'assistant', content: 'He uses it daily.' },
      { role: 'user', content: '2' },
    ]);
    expect(q).toContain('How does Saad use Claude Code?');
    expect(q).toContain('2');
  });

  it('does not mix topics when the new question is long enough', () => {
    const q = retrievalQuery([
      { role: 'user', content: 'How does Saad use Claude Code?' },
      { role: 'assistant', content: 'He uses it daily.' },
      { role: 'user', content: 'Where did Saad study?' },
    ]);
    expect(q).toBe('Where did Saad study?');
  });

  it('keeps a short first message as it is', () => {
    expect(retrievalQuery([{ role: 'user', content: 'hi' }])).toBe('hi');
  });
});
