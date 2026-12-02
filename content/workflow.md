---
title: How Saad works with AI coding tools
---

## Daily use
Saad uses Claude Code every day, mainly on backend work, with project rules in a CLAUDE.md file so the agent follows the same conventions on every task. He does not let the agent start coding early.

## The full workflow, step by step
Saad follows the same order on every project:
1. Analyze the structure. He studies the system first: its users, roles, modules and screens, before any code is written.
2. Settle the baseline questions. Roles, business rules and scope are agreed up front, so nothing is built on guesses.
3. Write a detailed plan: the phases, the data, the APIs and the screens.
4. Answer whatever scope questions are still open after the plan, before building starts.
5. Database first. He designs the data models and relations, writes the migrations and seed data (he uses Prisma with PostgreSQL or MySQL).
6. Backend next. He builds the API on top of the finished database: authentication, roles and permissions, validation, business rules, approvals and audit logging, with API documentation and tests.
7. Frontend. He builds the web app (Next.js) on top of the finished API, page by page.
8. UI and UX. He refines the layouts, responsive behaviour, loading, empty and error states and consistency, and adds extra languages where needed (StitchFlow ERP has English and Bangla).
9. The mobile app. He builds the Flutter Android app on the same API and produces the APK.
10. QA. He runs automated tests (Jest and smoke tests) and he also checks everything manually, every flow on the web and in the app, not only with automated tests. Problems found are fixed before release.
11. Deploy live. He deploys the API, web app and database (Docker, Render, Vercel and Neon) and publishes the APK.
12. Final manual check. After deployment he checks the live version himself, end to end, as well.

Because the questions are settled before code exists, the agent is not guessing at requirements and rework stays small. A new feature request goes through the same first steps.

## Speed
At DeshIT-BD, a similar project took a colleague working without an AI agent about 1.5 to 2 months for the backend alone, while Saad delivered similar projects fully done, including web and mobile apps, in about 2 weeks. That is roughly three to four times faster.

## Example
For Distributor ERP he analysed a 694-screen prototype, settled the open questions, turned it into a specification of 673 features across 22 roles, planned a 13-phase roadmap and completed phases 0 to 10, building each phase in the same order.
