---
title: ShopSync
---

## What it is
ShopSync (November 2026) is a Shopify app that syncs inventory and orders in real time, with a Shopify-admin-style dashboard and a companion mobile app. It is Saad's personal project and his main Django and Celery work. Stack: Django, Django REST Framework, Celery, PostgreSQL, React with Polaris, TypeScript, React Native, Shopify GraphQL and Docker. It is deployed on Render, Neon and Vercel and has 90+ automated tests. The code is public at github.com/saad125862/shopsync.

## How the sync stays correct
Webhooks are HMAC-verified and idempotent: each Shopify webhook ID is stored with a unique constraint, so a repeated delivery is ignored. The view responds quickly and the work runs in a Celery task, which retries up to 5 times with exponential backoff and records failures. A periodic task replays failed events. A nightly reconcile job compares Shopify's inventory with the local copy and repairs any drift, and it also catches events that arrived before their product had synced.

## Features
OAuth install, two-way stock sync with undo, low-stock alerts by email and push, multi-currency display (BDT) and mandatory GDPR compliance webhooks.
