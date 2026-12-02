import { embed, getLlm } from '../../../lib/ai';
import { allowedOrigins, getEnv } from '../../../lib/env';
import { buildSystemPrompt, FALLBACK_ANSWER, toSourceList } from '../../../lib/prompt';
import { allowRequest, clientIp } from '../../../lib/ratelimit';
import { needsLearningNote, retrievalQuery, topicToLoad, wantsWorkflow } from '../../../lib/query';
import { allChunksOf, firstChunkOf, retrieve } from '../../../lib/retrieve';
import { composeWorkflowAnswer, wantsWorkflowAnswer } from '../../../lib/workflow';
import { bodySchema } from '../../../lib/schema';
import { sseEncode } from '../../../lib/sse';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

function corsHeaders(origin: string | null): Record<string, string> {
  const h: Record<string, string> = { Vary: 'Origin' };
  if (origin && allowedOrigins(getEnv()).includes(origin)) {
    h['Access-Control-Allow-Origin'] = origin;
    h['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    h['Access-Control-Allow-Headers'] = 'Content-Type';
  }
  return h;
}

function json(status: number, body: unknown, headers: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

export async function OPTIONS(req: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(req.headers.get('origin')) });
}

export async function POST(req: Request) {
  const env = getEnv();
  const cors = corsHeaders(req.headers.get('origin'));

  let parsed;
  try {
    parsed = bodySchema.safeParse(await req.json());
  } catch {
    return json(400, { error: 'Send a JSON body.' }, cors);
  }
  if (!parsed.success) return json(400, { error: 'Invalid request. Keep each message under 500 characters.' }, cors);

  const messages = parsed.data.messages;
  const last = messages[messages.length - 1];
  if (last.role !== 'user') return json(400, { error: 'The last message must be from the user.' }, cors);

  const decision = await allowRequest(clientIp(req));
  if (!decision.ok) {
    const msg =
      decision.reason === 'ip'
        ? 'You are asking too fast. Please try again in a while.'
        : "Today's question limit has been reached. Please come back tomorrow or email saad125862@gmail.com.";
    return json(429, { error: msg }, cors);
  }

  let chunks;
  try {
    const [queryVector] = await embed([retrievalQuery(messages)]);
    chunks = await retrieve(queryVector, env.TOP_K, env.MIN_SCORE);
    const forceWorkflow = wantsWorkflow(retrievalQuery(messages));
    const topic = forceWorkflow ? null : topicToLoad(chunks.map((c) => c.source));
    if (topic) {
      // Topic overview: give the model the whole note, plus up to two other matches.
      const others = chunks.filter((c) => c.source !== topic).slice(0, 2);
      const parts = await allChunksOf(topic);
      // One combined source, so the answer cites [1] and the page shows a single chip for the whole note.
      const merged = parts.length
        ? [{ ...parts[0], heading: 'Full overview', content: parts.map((p) => p.content).join('\n\n') }]
        : [];
      chunks = [...merged, ...others];
    }
    if (forceWorkflow) {
      // How he uses Claude / his workflow: always give the model the complete workflow note as source [1].
      const parts = await allChunksOf('workflow');
      if (parts.length) {
        const merged = { ...parts[0], heading: 'Full workflow', content: parts.map((p) => p.content).join('\n\n') };
        chunks = [merged, ...chunks.filter((c) => c.source !== 'workflow').slice(0, 2)];
      }
    }
    if (needsLearningNote(chunks.map((c) => c.source))) chunks = [...chunks, ...(await firstChunkOf('learning'))];
  } catch (err) {
    console.error('[chat] retrieval failed', err);
    return json(502, { error: 'The assistant is unavailable right now. Please try again later.' }, cors);
  }

  // Claude / AI tools / workflow questions: answer straight from the workflow note, so every step is always there.
  let fixedAnswer: string | null = null;
  if (wantsWorkflowAnswer(last.content)) {
    const parts = await allChunksOf('workflow');
    if (parts.length) {
      fixedAnswer = composeWorkflowAnswer(parts);
      chunks = [{ ...parts[0], heading: 'Full workflow', content: '', score: 1 }];
    }
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => controller.enqueue(enc.encode(sseEncode(event, data)));
      try {
        send('sources', toSourceList(chunks));
        if (fixedAnswer) {
          for (let i = 0; i < fixedAnswer.length; i += 160) send('token', fixedAnswer.slice(i, i + 160));
        } else if (chunks.length === 0) {
          // Nothing relevant was found: answer with a fixed message instead of letting the model guess.
          send('token', FALLBACK_ANSWER);
        } else {
          const completion = await getLlm().chat.completions.create({
            model: env.LLM_MODEL,
            stream: true,
            temperature: 0.2,
            max_tokens: 1400,
            messages: [
              { role: 'system', content: buildSystemPrompt(chunks) },
              ...messages.slice(-7),
            ],
          });
          for await (const part of completion) {
            const t = part.choices[0]?.delta?.content;
            if (t) send('token', t);
          }
        }
        send('done', true);
      } catch (err) {
        console.error('[chat] generation failed', err);
        send('error', 'Something went wrong while answering. Please try again.');
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      ...cors,
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  });
}
