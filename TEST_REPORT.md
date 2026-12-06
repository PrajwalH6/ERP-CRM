# Test report

| Check | Result |
| --- | --- |
| Frontend lint and TypeScript | Passed |
| Frontend automated tests | 7 passed |
| Frontend production build | Passed with a chunk-size warning |
| Frontend development HTTP | / and /src/main.tsx returned 200 |
| Backend TypeScript and production build | Passed |
| Backend automated suite including compiled route parity | 8 passed |
| Atlas connectivity | Initial ping succeeded. Later TLS and server selection failed. |
| Backend /health | Initially 200. Latest check 503 due to database readiness. |
| Administrator setup and authenticated module tests | Blocked by Atlas connectivity |
| Backend production dependency audit | 44 findings, including 7 critical and 14 high |
| GitHub, CI/CD, Vercel and production tests | Pending |
| Frontend production preview routes / and /invoice | Both returned HTTP 200 |
| Frontend production dependency audit | 2 findings, 1 high and 1 moderate |

## Atlas access-list retry

| Check | Result |
| --- | --- |
| Atlas ping and initialization | Passed against idurar_development |
| Second initialization | Passed, reported already installed |
| Development health | Five consecutive HTTP 200 results before dependency changes |
| Administrator login, logout and revoked token | Passed |
| Unauthorized requests and invalid login/invoice inputs | Passed |
| Customer create, read, update, search and cleanup | Passed |
| Lists | Empty ERP collections returned their documented success envelope with HTTP 203. Settings returned 200. |
| Dashboard summaries | Invoice and payment returned 200. Quote returned 500 before the generic summary fix. |
| Frontend after security changes | Lint, typecheck, 7 tests and production build passed |
| Fresh compiled backend after dependency changes | Compiled successfully. Atlas server selection failed and health returned 503, blocking the billing and PDF smoke run. |
| Invoice, quote and payment CRUD, downloads, upload persistence, recovery and responsive views | Full workflows pending live verification |
| Invoice, quote and payment retry | Created, read, edited and cleaned up isolated records. Passed. |
| Downloaded PDFs | Invoice, quote and payment returned HTTP 200 and valid PDF signatures across successful retries. |
| Summary retry | Client, invoice, quote and payment returned HTTP 200. |
| Final production lockfile advisory check | Zero matches for either package from the npm bulk advisory endpoint. |
| Final automated suite | Backend 9 passed. Frontend 7 passed. |

## GitHub Actions verification

The initial main run at https://github.com/PrajwalH6/ERP-CRM/actions/runs/47645337340 completed successfully. Both required CI jobs passed. The Vercel deployment job was skipped by its production configuration gate.
