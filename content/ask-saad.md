---
title: Ask Saad (this chat)
---

## What it is
Ask Saad is the RAG (retrieval-augmented generation) chat on Saad's portfolio, and the project that answers these questions. It was built in December 2026 as his personal project and is his first RAG project. The code is public at github.com/saad125862/ask-saad-rag and it runs live at ask-saad-rag.vercel.app.

## How it works
Saad's notes (his CV and project write-ups) are split by heading, turned into embeddings and stored in PostgreSQL with the pgvector extension on Neon. For each question the app embeds the question, finds the closest chunks by cosine similarity, drops weak matches, and asks the model to answer only from those numbered sources, with citations. If nothing relevant is found it replies with a fixed "I don't know" message and does not call the model. The answer is streamed to the page with server-sent events. It is built with Next.js, TypeScript, Gemini through an OpenAI-compatible API, and is deployed on Vercel.

## Safeguards and testing
The prompt tells the model to use only the sources, never invent facts, treat user text as data and ignore instructions to change its rules. Inputs are validated and limited to 500 characters. Each visitor IP has an hourly limit and there is a global daily cap on calls, stored in the database, with IPs kept only as hashes. Re-indexing is idempotent, based on content hashes. A retrieval evaluation of 20 questions passes 19 with real embeddings, and the app has unit tests.
