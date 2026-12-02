---
title: EventPass
---

## What it is
EventPass (November 2026) is an event ticketing platform where attendees book seats and get QR passes, and organizers sell tickets and check people in with a phone camera. Stack: Laravel, Flutter, PostgreSQL, Docker, Tailwind CSS, GitHub Actions, Render and Neon. The code is public at github.com/saad125862/eventpass.

## Correctness under load
Booking cannot oversell: it uses row-level locking and idempotency keys, verified by a CI test that races 50 parallel buyers against PostgreSQL for 10 tickets. Check-in is an atomic one-scan operation, and the payment webhook is HMAC-signed. Tickets are QR codes with PDF export.

## Mobile app and CI/CD
A Flutter Android app (QR ticket wallet and camera scanner) runs on a Laravel Sanctum token API. A GitHub Actions pipeline runs lint, static analysis, a coverage gate, a Trivy security scan and a container smoke test, and automatically deploys to Render and Neon only when all checks pass.
