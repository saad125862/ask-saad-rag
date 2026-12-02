import { z } from 'zod';
import { embed, getLlm } from '../../../lib/ai';
import { allowedOrigins, getEnv } from '../../../lib/env';
import { buildSystemPrompt, FALLBACK_ANSWER, toSourceList } from '../../../lib/prompt';
import { allowRequest, clientIp } from '../../../lib/ratelimit';
import { retrievalQuery } from '../../../lib/query';
import { retrieve } from '../../../lib/retrieve';
import { sseEncode } from '../../../lib/sse';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const bodySchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().min(1).max(500) }))
    .min(1)
    .max(12),
});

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
  } catch (err) {
    console.error('[chat] retrieval failed', err);
    return json(502, { error: 'The assistant is unavailable right now. Please try again later.' }, cors);
  }

  const enc = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: string, data: unknown) => controller.enqueue(enc.encode(sseEncode(event, data)));
      try {
        send('sources', toSourceList(chunks));
        if (chunks.length === 0) {
          // Nothing relevant was found: answer with a fixed message instead of letting the model guess.
          send('token', FALLBACK_ANSWER);
        } else {
          const completion = await getLlm().chat.completions.create({
            model: env.LLM_MODEL,
            stream: true,
            temperature: 0.2,
            max_tokens: 900,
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
