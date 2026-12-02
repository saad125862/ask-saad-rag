---
title: CommercePilot AI
---

## What it is
CommercePilot AI is a multi-tenant SaaS (Next.js, Express and TypeScript on MySQL or TiDB) with a Messenger AI sales agent and Facebook comment auto-replies. LLM function calling takes a customer from a Facebook comment to a confirmed Cash-on-Delivery order. The model can only call tools: catalog, stock check, shipping, order draft update, confirm order and human handoff. In production it runs on Google Gemini through an OpenAI-compatible API.

## Why it was hard and how it is built
A language model cannot be trusted with prices or stock, Meta retries webhooks, and many customers write at the same time. So prices, totals and phone and address checks run in code, not in the model, and safety rules run before any AI call and hand complaints, abuse, bargaining or requests for a person to a human.

## Reliability
Webhooks are verified with HMAC and stored before they are acknowledged. A database job queue with atomic claims retries work and replays failed events. Placing an order is one transaction that locks the conversation, products and sizes, re-prices from the database and updates stock. It was tested on MySQL 8.4 and TiDB with six customers racing for the last two items.

## Cost and control
A daily AI call cap per workspace, a subscription gate, AI token and cost reports per customer, Page tokens encrypted at rest with AES-256-GCM, and handling of Meta's 24-hour messaging window. A super-admin portal manages free trials, plans, invoices, AI usage limits and audit logs. It has 11 test suites, and the repository also contains end-to-end test scripts.
