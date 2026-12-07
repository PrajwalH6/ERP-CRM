# Project status

**Source publication gate passed on 2026-12-07.** Atlas connected on three independent attempts and compiled readiness returned HTTP 200 five times. Deployment is manual, with hosted smoke checks still pending.

| Area | Current disposition |
| --- | --- |
| Audit scope | IDURAR frontend, Express backend and MongoDB. Current work uses workspace-local Node 22 and disposable loopback test databases. |
| Atlas | DNS SRV returned three members. All rejected verified TLS and three independent driver connections failed. The current Atlas IP allowlist cannot be independently inspected without project access. |
| Payment integrity | Create, update, delete and invoice deletion use transactions. The browser attaches a stable request identifier to a retried submission. Invoice edits reject stale payment balances. Payment writes require a replica set or sharded cluster. |
| Login and recovery | Sample credentials were removed from login. The prior audit verified token expiration, single use and session revocation in an isolated database. A real recovery message was accepted by Resend and confirmed received by the user. The test used an isolated owner. |
| Storage | Synthetic PNG and JPEG passed direct and compiled-app upload and retrieval. The stored URL remained readable after restarting Express. The provider publishes images by URL and documents no expiry for files at or below 1 MiB, subject to its service lifetime and terms. |
| Browser and packaging | Final evidence is in TEST_REPORT.md. Atlas-backed browser testing remains blocked. Previous browser results and screenshots are retained separately from new checks. |
| Publishing | Await report approval and release blockers. This audit did not change GitHub or hosting. |

The local MongoDB replica-set regression passed concurrent payment creation, duplicate-request deduplication, competing settlement against the same balance, edit/delete contention and rollback. Five compiled backend restart cycles passed, and the same process returned to HTTP 200 after a simulated database outage. Both clean Node 22 installations, production builds and production dependency audits passed. See the current test report for timings and verification scope.

**Browser continuation complete for the core billing scenario.** Chromium verified quote and invoice creation/editing, two payments, both PDF downloads, logout and protected-route redirect on the compiled app. All six invoice-form viewport checks passed. The current release decision stays NO-GO because Atlas still rejects verified TLS from this network. The key final results and limitations are in TEST_REPORT.md.
