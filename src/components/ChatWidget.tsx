'use client';

import { FormEvent, useEffect, useRef, useState } from 'react';
import { parseSSE } from '../lib/sse';

type Source = { n: number; source: string; title: string; heading: string };
type Msg = { role: 'user' | 'assistant'; content: string; sources?: Source[]; error?: boolean };

const SUGGESTED = [
  'What is Saad’s strongest project?',
  'How does Saad use Claude Code?',
  'Is Saad available to start now?',
  'What has Saad not worked with yet?',
];

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? '';

export default function ChatWidget() {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages]);

  async function send(text: string) {
    const q = text.trim();
    if (!q || busy) return;

    const history = [...messages.filter((m) => !m.error && m.content), { role: 'user' as const, content: q }]
      .slice(-6)
      .map(({ role, content }) => ({ role, content }));

    setMessages((m) => [...m, { role: 'user', content: q }, { role: 'assistant', content: '' }]);
    setInput('');
    setBusy(true);
    const patch = (fn: (m: Msg) => Msg) =>
      setMessages((ms) => ms.map((m, i) => (i === ms.length - 1 ? fn(m) : m)));

    try {
      const res = await fetch(`${API_BASE}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history }),
      });
      if (!res.ok || !res.body) {
        const j = await res.json().catch(() => null);
        throw new Error(j?.error ?? 'Something went wrong. Please try again.');
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buf = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        const { events, rest } = parseSSE(buf);
        buf = rest;
        for (const ev of events) {
          if (ev.event === 'sources') patch((m) => ({ ...m, sources: ev.data as Source[] }));
          else if (ev.event === 'token') patch((m) => ({ ...m, content: m.content + String(ev.data) }));
          else if (ev.event === 'error') throw new Error(String(ev.data));
        }
      }
    } catch (e) {
      patch((m) => ({
        ...m,
        content: m.content || (e instanceof Error ? e.message : 'Something went wrong.'),
        error: true,
      }));
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(input);
  }

  return (
    <section className="chat" aria-label="Ask Saad chat">
      <div className="log" role="log" aria-live="polite">
        {messages.length === 0 && (
          <div className="empty">
            <p>Ask about Saad’s projects, skills, workflow or availability. Answers come only from his own notes, with sources.</p>
            <div className="suggest">
              {SUGGESTED.map((s) => (
                <button key={s} type="button" onClick={() => void send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role}${m.error ? ' error' : ''}`}>
            <div className="bubble">
              {m.content || (busy && i === messages.length - 1 ? <span className="dots" aria-label="Thinking">…</span> : null)}
            </div>
            {m.role === 'assistant' && m.sources && m.sources.length > 0 && m.content && !m.error && (
              <ul className="sources" aria-label="Sources">
                {m.sources.map((s) => (
                  <li key={s.n}>
                    <span>{s.n}</span> {s.title}
                    {s.heading !== s.title ? ` · ${s.heading}` : ''}
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
        <div ref={endRef} />
      </div>

      <form className="composer" onSubmit={onSubmit}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={500}
          placeholder="Ask about Saad…"
          aria-label="Your question"
          disabled={busy}
        />
        <button type="submit" disabled={busy || !input.trim()}>
          Ask
        </button>
      </form>
    </section>
  );
}
