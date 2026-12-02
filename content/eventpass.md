---
title: EventPass
---

## What it is
EventPass (November 2026) is a ticketing platform for attendees, organizers and admins. Attendees book seats and get QR passes, and organizers sell tickets and check people in with a phone camera. Features include seat holds, a test checkout, QR tickets with PDF export and atomic one-scan check-in, on the web and in a Flutter Android app. Stack: Laravel, Flutter, PostgreSQL, Docker, Tailwind CSS, GitHub Actions, Render and Neon. It has 59 tests, and a one-click demo login. The code is public at github.com/saad125862/eventpass.

## Correctness under load
Booking is oversell-proof: it uses row-level locking and idempotency keys, proven by a CI test that races 50 processes against PostgreSQL for 10 tickets. Check-in is an atomic one-scan operation, and the payment webhook is HMAC-signed.

## Mobile app and CI/CD
A Flutter Android app (QR ticket wallet and camera scanner) runs on a Laravel Sanctum token API. A GitHub Actions pipeline runs lint, static analysis, a coverage gate, a Trivy security scan and a container smoke test, and automatically deploys to Render and Neon only when all checks pass.
