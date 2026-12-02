import { z } from 'zod';

/**
 * Request body for /api/chat. Visitors' own messages are capped at 500 characters, but the assistant's earlier
 * answers are sent back as history and can be much longer (for example a full numbered workflow).
 */
export const bodySchema = z.object({
  messages: z
    .array(
      z
        .object({ role: z.enum(['user', 'assistant']), content: z.string().min(1).max(4000) })
        .refine((m) => m.role === 'assistant' || m.content.length <= 500, { message: 'User messages are limited to 500 characters' })
    )
    .min(1)
    .max(12),
});

export type ChatBody = z.infer<typeof bodySchema>;
