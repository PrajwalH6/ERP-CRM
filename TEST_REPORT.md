# Current release test report

**NO-GO.** The Atlas-backed application remains a release gate. The isolated database tests ran against an actual local MongoDB 8 replica set.

| Area | Evidence |
| --- | --- |
| Atlas | Three member records resolved. Verified TLS returned an internal alert for every member. Three independent driver attempts failed after 8,123 ms, 8,071 ms and 8,119 ms. Credentials and certificates were left intact. |
| Payment math | The balance test passed at the exact paid boundary, including cent-precision partial payment and rejection of overpayment and negative credit. |
| Actual replica set | The transaction test passed for simultaneous requests with the same key, conflicting key reuse, competing requests against the remaining balance, concurrent edit/delete, and rollback after a validation failure following the invoice write. |
| Restart timing | Five compiled backend starts became ready in 15,441, 21,234, 7,925, 11,726 and 18,124 ms. Graceful drains completed in 332, 447, 329, 151 and 56 ms. |
| Outage and recovery | The compiled backend started with MongoDB absent and returned 503 after 2,396 ms. Once the replica set was writable, the same process returned 200 in 297 ms. The sentinel document survived. |
| Clean installs | Isolated Node 22 npm ci installed 341 backend packages in about 21 minutes and 399 frontend packages in about 22 minutes. Working dependencies were preserved. The backend clean typecheck, build and 13 ordinary tests passed. The separate replica-set integration test passed with its fixture. |
| Frontend | Workspace lint, typecheck, seven tests and production build passed. The largest reported chunk was 510.23 kB minified and 167.91 kB gzip. Login placeholders are generic. |
| Production dependencies | Both current npm production audits returned zero findings. The previous full audit of the unchanged frontend lockfile identified 11 moderate development-tooling findings. |
| Existing image provider | Direct synthetic PNG and JPEG uploads returned HTTP 200, both assets returned 200 with correct image MIME types, and the provider returned no expiry. The first isolated app-path replay timed out before the API became ready. |
| Recovery | Previous isolated reset tests passed for expiry, single use and session revocation. Live mail verification uses the explicitly confirmed inbox and a separate QA database. |
| Browser scope | Previous isolated runs verified login, refresh, customer creation, PDFs through the API and responsive login/customer views. New UI coverage is tracked separately in this report. |

Payment integration is intentionally skipped by the ordinary test command when PAYMENT_TEST_URI is absent. The fixture requires a loopback replica set and an isolated database name beginning with idurar_payment_qa_.

| Follow-up | Result |
| --- | --- |
| Live recovery message | Provider accepted it and recipient confirmed inbox receipt. The sending key could not query event history. Existing administrator credentials were unchanged. |
| Compiled app uploads | PNG and JPEG 200, invalid file 415, oversized file 413, missing session 401. Stored URL survived the backend restart and returned 200. |
| Atlas after IP confirmation | TCP reachable on all three servers. TLS 1.2 and 1.3 both rejected. Three local dev health checks returned 503. |

The clean frontend also passed lint, type checking, all seven tests and its production build. The browser run verified owner login, customer creation and literal rendering of stored markup. The first billing form run stopped on Playwright field selection, before creating a quote or invoice. The failure screenshots contain synthetic fixtures only.

| Browser continuation | Observed result |
| --- | --- |
| Customer suggestion and tax lookup | Fixed request/list hooks. Actual quote and invoice create/edit controls returned HTTP 200. Both totals matched 110. |
| Customer text handling | Synthetic markup remained text after creation and record reload. |
| Frontend checks after hook changes | Workspace lint, type checking, 7 tests and production build passed. |

| Final Playwright check | Result |
| --- | --- |
| Compiled browser billing flow | Passed. Quote and invoice creates/edits, payment-mode selection, payments of 30 and 80, and invoice/quote PDF downloads. |
| Authentication and output encoding | Owner login, customer creation, literal stored markup rendering, logout and protected route redirect passed. |
| Responsive invoice form | Six requested widths with no document-level horizontal overflow. Screenshot evidence saved. |
| Final clean frontend build | Lint, typecheck, all seven tests and production build passed with the shared request-hook changes. |

## Final release gate — 2026-12-07

Passed three Atlas pings, five compiled Atlas-backed HTTP 200 checks, frontend lint, both type checks and builds, seven frontend tests, thirteen backend tests and the separate MongoDB replica-set integration test. All five local lifecycle cycles passed, along with database outage recovery. Both production dependency audits found zero vulnerabilities.
