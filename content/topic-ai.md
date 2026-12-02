---
title: Saad's AI work (overview)
---

## Overview
Saad's AI work has two sides: building AI features into products (an LLM sales agent and a RAG chat), and using AI tools to build software faster (Claude Code every day). He also co-authored AI and machine learning research papers.

## CommercePilot AI: an LLM sales agent
A multi-tenant SaaS in which an AI agent takes a customer from a Facebook comment to a confirmed order in Messenger using LLM function calling (catalog, stock check, shipping, order draft, confirm order and human handoff). The model can only call tools; prices, totals, phone and address checks run in code, and safety rules run before any AI call and hand complaints, abuse and bargaining to a human. It has HMAC-verified webhooks, a database job queue, transactional orders tested under concurrent requests, a daily AI call cap per workspace, AI usage and cost reports per customer, and a super-admin portal. In production it runs on Google Gemini through an OpenAI-compatible API.

## Ask Saad: a RAG chat
The chat on his portfolio. His notes are split by heading, embedded and stored in PostgreSQL with pgvector on Neon. For each question it retrieves the closest passages, answers only from them with citations using a Gemini model, streams the answer, and says when it does not know. It has prompt-injection rules, input limits, per-IP and daily rate limits, a retrieval evaluation and unit tests. It is his first RAG project.

## AI-assisted development
He uses Claude Code every day with a CLAUDE.md rules file and a fixed workflow (analyze, settle questions, plan, database, backend, frontend, UI and UX, app, QA with manual checks, deploy). Similar projects that took a colleague without an AI agent about 1.5 to 2 months for the backend alone, he delivered fully done, with web and mobile apps, in about 2 weeks.

## Research
He is the first author of "Advancing Sentiment Analysis with BERT" (IEEE SATC 2026) and co-author of papers on defending against evasion attacks in adversarial machine learning (ICMI 2025) and real-time sign language detection and translation (IEEE SaTC 2025).

## AI skills and training
OpenAI, Gemini and DeepSeek APIs, LLM function calling, RAG, vector databases, prompt engineering, CrewAI, n8n and AI agents, with LLM fine-tuning, TensorFlow and Scikit-learn also listed on his CV. He completed the Generative AI Engineering Mastermind workshop by Outskill in 2026.

## What he has not done yet
He has not built an MCP server yet. He expects to pick up new AI tooling quickly, as he did with RAG.
