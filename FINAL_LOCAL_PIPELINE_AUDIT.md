# Final local pipeline audit

**Recommendation: NO-GO for deployment.** This is a local audit of IDURAR ERP CRM, based on GitHub main commit e7fe5c2. MongoDB Atlas returned a TLS alert from this workstation and the Atlas-backed readiness endpoint stayed at HTTP 503. The isolated compiled-application checks below use real MongoDB on loopback, with disposable credentials and tagged records. Vercel and Render were untouched. Audit changes remain local.

## Environment, API and build inventory

| ID | Expected | Observed | Result |
| --- | --- | --- | --- |
| ENV-01 | Local main matches GitHub main | Both resolved to e7fe5c2 before the local edits | Pass |
| ENV-02 | Supported Node and npm | Node 22.23.5 with npm 10.8.2 passed package checks. The system default is Node 20.18.0 and should not be used for this checkout. | Pass with workspace runtime |
| ENV-03 | Dev ports 3000 and 8888 serve the app | Frontend HTTP 200. Atlas-backed backend responded HTTP 503 in five samples. | Frontend pass, Atlas-backed readiness fail |
| ENV-04 | Atlas TLS and owner lookup succeed | Mongoose server selection failed with ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR, including an IPv4 attempt. Owner lookup was not reached. | Blocked |
| SEC-01 | Local credentials excluded from history | Both published commits passed an exact-string scan against populated local secret values. Environment files were Git-ignored. | Pass |
| SEC-02 | Invalid, missing and expired JWTs get 401 | Three regression variants returned 401 with no error detail. | Pass |
| SEC-03 | Production responses omit private diagnostics | Generic 500 verified in regression test. Compiled malformed JSON returned sanitized 400. | Pass |
| SEC-04 | Access control and CORS | Compiled public setup POST returned 404. Missing authorization returned 401. Expected origin received CORS headers and untrusted origin did not. | Pass |
| SEC-05 | Search uses bounded text and allowed fields | Regression passed for literal punctuation, invalid field rejection and overlong query rejection. This is targeted input validation, not a comprehensive injection or XSS assessment. | Pass, limited scope |
| SEC-06 | Dependency audit | Production npm audit completed with zero advisories in both packages. | Pass |
| SEC-07 | Recovery email and production reset | Unconfigured recovery returned 503. Delivery through a verified Resend sender and real email presentation remain untested. | Partial |
| BUILD-01 | Frontend lint, types, tests and build | Lint and type check passed. Seven tests passed. Vite produced dist. | Pass |
| BUILD-02 | Backend types, tests and build | Type check and build passed. Twelve tests passed, including compiled route parity and three security regressions. | Pass |
| BUILD-03 | Compiled frontend direct routing | HTTP 200 fallback confirmed. An anonymous invoice route originally rendered an application 404. After the fix it redirected to the sign-in form. | Fixed and verified |
| CI-01 | Separate CI checks run before promotion | Reviewed checkout, cached npm installs, typecheck, tests, builds, lint and production audit. Promotion depends on both jobs, main, a production configuration gate and smoke checks. Historical GitHub run was green on e7fe5c2. Local edits have not run on GitHub. | Static gate and previous run verified |
| CI-02 | Prove a deliberately failed remote run blocks production | Workflow dependency and success semantics inspected. No remote failure or deployment was triggered. | Skipped remote simulation |

## Browser outage coverage

Playwright and installed Chrome tested the Atlas outage at 360 × 800, 390 × 844, 768 × 1024, 1024 × 768, 1366 × 768 and 1920 × 1080. The documents loaded HTTP 200 and the outage message fit all six widths. There were no uncaught page errors or failed transport requests in those captures. Login and authenticated screens were unavailable on that Atlas-backed run. The elapsed measurements of about 11–16 seconds include waiting for a login control that could not render, so they are not page-load benchmarks.

## Findings and changes

| Priority | Finding | Status |
| --- | --- | --- |
| P0 | Atlas-backed dev database could not establish TLS, blocking cloud-backed business and recovery checks | Open. TLS verification remains enabled. |
| P1 | Application error handlers exposed underlying exceptions and JWT errors returned 500 | Fixed. Generic responses and proper 401 classification are regression-tested. |
| P1 | Recovery depended on upstream URL defaults and lacked bounded token lifetime and single-use enforcement | Hardened with explicit frontend URL, verified sender configuration, strong hashed tokens, expiration, atomic consumption and session revocation. Prior recovery links lack new expiry metadata and must be reissued. |
| P1 | Public first-owner setup remained reachable under production settings | Fixed. Use the CLI initializer on the target database. |
| P1 | Image uploads trusted the declared type | Added raster signature validation, rejected active SVG, retained the 1 MiB bound and added an upstream request timeout. Long-term provider retention remains unverified. |
| P2 | Raw regex search and unbounded pagination | Added literal search, bounded query length and pagination, schema field validation and safe sort direction. |
| P2 | No retry control for the most common startup outage and deep links showed 404 to anonymous users | Added in-place Retry and login redirects for known protected routes. Unknown routes preserve the 404. |
| P2 | Main built app chunk above 500 kB | Vite reported a roughly 503 kB chunk, about 166 kB gzip. No optimization claim. |
| P3 | Login screen still shows sample credential placeholders | They are display hints from the upstream UI. No live secrets were present in the screenshots or Git history. |

## Scope limits and release prerequisites

- Restore stable Atlas access and repeat login, full billing and MongoDB outage recovery with the actual development deployment configuration.
- Verify the storage provider's upload retention and restart persistence, configure a verified Resend sender, and test email delivery without using the production owner as a fixture.
- Confirm Render's Chromium runtime, environment, database access and HTTPS origins before enabling Vercel promotion. Leave the production gate disabled until this report and local changes are approved.
- Quote conversion is explicitly unimplemented in the existing controller. The application has a single owner architecture. No additional role hierarchy was invented.
- Exhaustive interaction testing, stored/reflected XSS review, browser coverage beyond Chrome, and sustained performance measurement remain open.

## Evidence and files

- Atlas outage screenshots are under audit-evidence with names login-WIDTHxHEIGHT.png. These show the outage screen reached when requesting login.
- production-direct-route.png records the anonymous deep-link 404 before the fix. production-guest-redirect.png shows the sign-in screen after the fix.
- Source changes cover backend authentication and recovery controllers, setup status/router, the shared error handler, search and pagination helpers, the administrator password schema, image uploads and backend security tests. Frontend changes cover startup retry and anonymous routing. The updated environment example documents optional recovery configuration.
- Updated this report, PROJECT_STATUS.md and TEST_REPORT.md. The images and changes are local and were not committed or pushed.

## Compiled application, browser and real database

The compiled frontend ran at http://127.0.0.1:4173 and the compiled backend ran with NODE_ENV=production at http://127.0.0.1:8891. MongoDB 8.0.16 was bound only to loopback in a disposable database directory. This used the real MongoDB driver and Mongoose controllers.

| ID | Expected | Observed | Result |
| --- | --- | --- | --- |
| PROD-01 | Initialize a clean database and report ready | CLI initialized the owner and settings. Five health checks returned 200 per successful run. | Pass |
| AUTH-01 | Browser credentials create a usable owner session | Browser POST login returned 200. The session survived refresh. Missing authorization and revoked tokens returned 401. Wrong password returned 403 and empty credentials returned 409. | Pass |
| AUTH-02 | Owner password stored as a hash | Queried the disposable database. Stored value differed from the cleartext and bcrypt verified the fixture password. | Pass |
| AUTH-03 | Recovery link expires and can be consumed once | Isolated fixture returned 403 expired, 200 with a current token, 401 for the previous session, and 403 on reuse. | Pass for reset API. Email delivery blocked. |
| ERP-01 | Browser submits a customer and reloads actual data | Browser Add New Client submitted a POST response of 200. The named record was visible on a subsequent route load, and API search/filter returned it. | Pass |
| ERP-02 | Module list endpoints show data or a successful empty state | Settings 200. Client, lead, product, product categories, inventory, taxes, payment modes, invoice, quote and payment initial lists returned the expected 203 empty result. | Pass for list reads |
| ERP-03 | A quote and an invoice can be created | Each returned 200 through the compiled API. Quote conversion has an explicit unimplemented response. | Pass for creation. Conversion unimplemented. |
| ERP-04 | Quantity, price and tax yield the correct invoice total | Two units at 50 with 10% tax produced subtotal 100, tax 10 and total 110. | Pass |
| ERP-05 | Partial then complete payment updates invoice state | Payments 30 and 80 changed the 110 invoice to partially paid and then paid. | Pass for sequential API workflow |
| ERP-06 | Quote, invoice and payments download real PDFs | Four responses returned 200 and a PDF signature. The renderer used installed headless Chrome. | Pass |
| ERP-07 | Summary API responds for supported entities | Clients, quotes, invoices and payments all returned 200. | Pass |
| ERP-08 | Restrict upload content before external transfer | A declared PNG with invalid file bytes returned 415. | Pass for signature rejection. Storage and persistence blocked. |
| REL-01 | Records persist after restarting compiled Express | The previous process stopped. The restarted backend became ready and returned the original invoice. | Pass |
| REL-02 | Readiness reflects MongoDB shutdown and automatic recovery | The isolated MongoDB shutdown led to HTTP 503. After MongoDB restarted, the same Express process returned 200 and the original invoice remained readable. | Pass on isolated MongoDB |
| REL-03 | Clean up isolated records | Payments, invoice, quote and customer all returned 200 on cleanup. Logout and token revocation passed. | Pass |
| UI-01 | Login and customer views fit requested sizes | Inspected all six viewports with Chrome. Initial customer captures had no outer-page overflow, but the 360 px toolbar clipped the create action. | Mobile fix and regression listed below |
| UI-02 | Browser errors and request diagnostics | Zero uncaught page errors in the recovery run. Transport failures logged by Playwright were all net::ERR_ABORTED during navigation. | Observed, no claim about every console warning |

The end-to-end browser evidence covers customer creation and subsequent record display through the production frontend. Quote, invoice, and payment creation were exercised through the compiled API. The entire billing workflow through browser controls, exhaustive controls and dialogs, and live storage retention still need coverage.

### Performance observations

Compiled health responses were typically 7–50 ms in the isolated setup. Sequential search, filter, invoice and payment calls generally completed in tens of milliseconds. The concurrent list batch returned all expected statuses, with roughly one second elapsed in one run. These are local smoke timings and do not establish production throughput or Atlas latency. The built frontend retains a roughly 503 kB main application chunk. No sustained or destructive load was run.

### Dependency audit scope

Both production audits passed. Full npm audit also passed for the backend. The frontend full audit reported 11 moderate development-tooling findings, mostly in ESLint and its transitive dependencies, with zero high or critical findings. A development-tooling upgrade remains a separate regression task.

### Responsive toolbar and route regression

A screenshot showed the 360 px customer toolbar clipped its create action even though the page did not overflow. The shared header space now wraps. At 360 × 800, the button fit inside the card and clicking it opened the form. The authenticated customer page and the login screen were sampled at all six requested sizes. Quote, invoice, payment, lead, profile and settings routes returned HTTP 200 after login and did not show the app's 404 screen. These are route smoke checks and do not cover every control on each route.

- [Clipped action before the fix](audit-evidence/customer-clipped-action-before.png)
- [Customer list after the fix](audit-evidence/customer-360x800.png)
- [Mobile customer form](audit-evidence/customer-mobile-form.png)
- [Compiled login at mobile width](audit-evidence/production-login-360x800.png)
- [Authenticated landing page](audit-evidence/production-authenticated-landing.png)

### Payment integrity

The payment create and edit APIs previously rejected zero only. They now reject zero, negative, non-finite and nonnumeric amounts. Creation validates the referenced invoice and derives the customer from that invoice. The existing check/update sequence spans separate documents. Concurrent payment writes and retry consistency are still a P1 release-validation gap. The sequential balance regression does not establish concurrent settlement safety.

## Files changed in this audit

- `audit-evidence/*.png`
- `backend/.env.example`
- `backend/src/controllers/appControllers/paymentController/create.ts`
- `backend/src/controllers/appControllers/paymentController/update.ts`
- `backend/src/controllers/coreControllers/setup.ts`
- `backend/src/controllers/middlewaresControllers/createAuthMiddleware/authUser.ts`
- `backend/src/controllers/middlewaresControllers/createAuthMiddleware/forgetPassword.ts`
- `backend/src/controllers/middlewaresControllers/createAuthMiddleware/isValidAuthToken.ts`
- `backend/src/controllers/middlewaresControllers/createAuthMiddleware/login.ts`
- `backend/src/controllers/middlewaresControllers/createAuthMiddleware/resetPassword.ts`
- `backend/src/controllers/middlewaresControllers/createAuthMiddleware/sendMail.ts`
- `backend/src/controllers/middlewaresControllers/createCRUDController/buildSearchFields.ts`
- `backend/src/controllers/middlewaresControllers/createCRUDController/paginatedList.ts`
- `backend/src/controllers/middlewaresControllers/createCRUDController/search.ts`
- `backend/src/handlers/errorHandlers.ts`
- `backend/src/middlewares/uploadMiddleware/img402Upload.ts`
- `backend/src/models/coreModels/AdminPassword.ts`
- `backend/src/routes/coreRoutes/coreAuth.ts`
- `backend/test/audit-security.test.mjs`
- `FINAL_LOCAL_PIPELINE_AUDIT.md`
- `frontend/src/apps/IdurarOs.tsx`
- `frontend/src/components/PageHeader/index.tsx`
- `frontend/src/router/AuthRouter.tsx`
- `PROJECT_STATUS.md`
- `TEST_REPORT.md`

### Final payment regression

The compiled API returned 400 for zero, negative and nonnumeric creation amounts and for a negative edit. It returned 404 for a payment against a missing invoice. Quote read/edit, invoice edit, payment read/edit, tax calculations, both sequential payment states and four PDF signatures passed after this change. A full run with the mobile toolbar fix also passed Express and MongoDB restart recovery. A later run timed out waiting for Express readiness after restarting the backend. This makes restart timing an additional release check, even though earlier isolated recovery runs passed.

### Follow-up reliability and installation observations

The retry with a longer readiness window reached successful isolated MongoDB initialization and an Express listener, then still failed to reach ready. The isolated service log recorded a MongoDB connection error and retry. A separate Atlas-outage browser retry attempt timed out during page navigation, so the in-place retry control has source and build coverage only in this audit. Fresh scratch npm ci reproductions were stopped after stalling, without modifying the project dependency directories. Node 22 npm ls, installed-tree builds and both prior GitHub CI jobs passed. These observations remain open rather than being scored as passes.

## Release-hardening follow-up

**NO-GO pending Atlas-backed verification.** The tables above retain the first audit's evidence. See TEST_REPORT.md for current timing and pass/fail status.

### Closed locally

- Payment create/edit/delete now update the payment and invoice in one transaction. Invoice deletion also soft-deletes its payments in the same transaction. Invoice editing checks observed credit before writing. The payment form supplies a retry key. The replica-set regression validated concurrent duplicate and competing requests, a same-payment edit/delete race and rollback.
- Startup retries an unavailable database with a bounded selection timeout. Shutdown stops accepting traffic, drains requests and closes Mongoose. Five consecutive graceful restart cycles passed, and a cold start while the database was absent recovered without restarting Express. Startup took roughly 8–21 seconds on the tested host.
- The clean lockfile installs completed using workspace-local Node 22, bounded registry requests and cache preference. Both production advisory checks returned zero results. No production dependency changes were necessary.
- Invoice and quote header fields stack on small screens. Customer autocomplete fills the available width. The login form uses generic field hints and the create screen no longer logs submitted document values.

### Open release checks

- Atlas still rejects TLS after SRV resolution. Status has to be verified from the actual production network as well as the developer workstation. Atlas credentials, connection settings and existing records are unchanged.
- Review the existing public image policy before using the app for private files. img402's current free policy for images within the application's 1 MiB limit has no expiry during the service lifetime. Source: https://img402.dev/docs.
- Test account recovery email uses the user-confirmed account inbox and disposable credentials. A live email check must be distinguished from previous token/reset API verification.
- The browser-only billing workflow, remaining interaction coverage and application-path upload persistence need their own observed evidence. A successful isolated API check is not recorded as a UI pass.
- Moderate frontend tooling advisories and the 510 kB bundle warning remain. The lint-tooling dependency tree is development-only and replacing it requires a separate configuration migration and regression run.

### Files changed during this follow-up

Payment and invoice mutation controllers, paymentService.ts, the Payment model, payment-integrity.test.mjs, server.ts, the browser record-payment form, login hints, invoice and quote forms, AutoCompleteAsync and CreateItem changed during this pass. Updates to this report, PROJECT_STATUS.md, TEST_REPORT.md and DEPLOYMENT.md remain local.

### Confirmed recovery delivery and storage

The compiled recovery endpoint returned HTTP 200 using the confirmed inbox on a disposable database. Resend accepted the message and the recipient confirmed it arrived. A restricted sending key could not read provider event history. The isolated record stored a hash with a future expiration. The link was left unused, and the real administrator account was untouched. Actual consumption, expiry and session revocation were independently verified with the prior isolated reset fixture.

The compiled app's upload route returned 401 without a session, 415 for invalid PNG bytes and 413 for an oversized upload. Valid synthetic PNG and JPEG both returned 200 and were publicly retrievable. The persisted logo matched the stored URL after a backend restart and still returned HTTP 200. The existing provider remains in use.

After the user confirmed the IP access entry was active, the retest found three SRV members and one TXT record. TCP connected on every member, but both TLS 1.2 and 1.3 received the same internal alert before certificate acceptance. The live Atlas-backed backend returned HTTP 503 three more times. Next, retest from a trusted alternative network with that connection's exact public IP allowed. If the error persists, provide Atlas support the six handshake results without a connection string or credentials.

## Exact local file inventory

- `backend/.env.example`
- `backend/src/controllers/appControllers/invoiceController/remove.ts`
- `backend/src/controllers/appControllers/invoiceController/update.ts`
- `backend/src/controllers/appControllers/paymentController/create.ts`
- `backend/src/controllers/appControllers/paymentController/remove.ts`
- `backend/src/controllers/appControllers/paymentController/respond.ts`
- `backend/src/controllers/appControllers/paymentController/update.ts`
- `backend/src/controllers/coreControllers/setup.ts`
- `backend/src/controllers/middlewaresControllers/createAuthMiddleware/authUser.ts`
- `backend/src/controllers/middlewaresControllers/createAuthMiddleware/forgetPassword.ts`
- `backend/src/controllers/middlewaresControllers/createAuthMiddleware/isValidAuthToken.ts`
- `backend/src/controllers/middlewaresControllers/createAuthMiddleware/login.ts`
- `backend/src/controllers/middlewaresControllers/createAuthMiddleware/resetPassword.ts`
- `backend/src/controllers/middlewaresControllers/createAuthMiddleware/sendMail.ts`
- `backend/src/controllers/middlewaresControllers/createCRUDController/buildSearchFields.ts`
- `backend/src/controllers/middlewaresControllers/createCRUDController/paginatedList.ts`
- `backend/src/controllers/middlewaresControllers/createCRUDController/search.ts`
- `backend/src/handlers/errorHandlers.ts`
- `backend/src/middlewares/uploadMiddleware/img402Upload.ts`
- `backend/src/models/appModels/Payment.ts`
- `backend/src/models/coreModels/AdminPassword.ts`
- `backend/src/routes/coreRoutes/coreAuth.ts`
- `backend/src/server.ts`
- `backend/src/services/paymentService.ts`
- `backend/test/audit-security.test.mjs`
- `backend/test/payment-integrity.test.mjs`
- `DEPLOYMENT.md`
- `FINAL_LOCAL_PIPELINE_AUDIT.md`
- `frontend/src/apps/IdurarOs.tsx`
- `frontend/src/components/AutoCompleteAsync/index.tsx`
- `frontend/src/components/PageHeader/index.tsx`
- `frontend/src/forms/LoginForm.tsx`
- `frontend/src/modules/ErpPanelModule/CreateItem.tsx`
- `frontend/src/modules/InvoiceModule/Forms/InvoiceForm.tsx`
- `frontend/src/modules/InvoiceModule/RecordPaymentModule/components/RecordPayment.tsx`
- `frontend/src/modules/QuoteModule/Forms/QuoteForm.tsx`
- `frontend/src/router/AuthRouter.tsx`
- `PROJECT_STATUS.md`
- `TEST_REPORT.md`
- Browser screenshot evidence is in audit-evidence. Prior screenshot sets are retained alongside the new release captures.
- Node 22 lockfile installs were reproduced with --prefer-offline, --maxsockets=8, --fetch-retries=0 and --fetch-timeout=12000 in separate directories. The scratch frontend also passed lint, type checking, seven tests and production build. The old stall had no confirmed root cause. The clean runs finished without a registry failure but took about 21–22 minutes.

### Browser continuation

The billing application rendered the customer search field but showed only the add-new action after typing. The form was passing an already-started promise to a hook that calls a function, and the hook returned the response envelope where the dropdown expected the result array. The related list hook never started its initial request and exposed a different property name from its callers. The new hooks issue the requests, expose the API result and honor its success flag. Updated customer search, dashboard summaries, recovery and profile password submissions to follow the same callback contract. Stale responses from earlier searches are ignored.

After the request-hook fix, Chromium submitted a quote and an invoice through their actual forms. Both creation and both edit requests returned HTTP 200, and the submitted 2 × 50 line with 10% tax returned total 110 for each. Customer creation and escaped display of the stored markup fixture also passed. The earlier no-results screenshot records the defect before the fix.

### Completed browser continuation

The final Playwright run completed with exit code 0 against the compiled frontend, compiled backend and disposable replica set. It signed in, created a customer, verified literal rendering of stored markup, created and edited both billing documents at the expected 110 total, selected a payment mode and submitted payments of 30 and 80, downloaded invoice and quote PDFs with valid PDF signatures, and redirected a protected invoice route to sign-in after logout.

The invoice creation page showed no document-level horizontal overflow at 360 × 800, 390 × 844, 768 × 1024, 1024 × 768, 1366 × 768 or 1920 × 1080. Chromium reported zero uncaught page errors. This viewport check covers the invoice form rather than every workflow at every width. Browser-level customer editing, pagination and settings/profile mutations remain outside the final successful scenario. The clean frontend passed lint, type check, all seven tests and production build again after the shared hook fixes.

Evidence: [small-mobile invoice form](audit-evidence/release-invoice-360x800.png), [tablet invoice form](audit-evidence/release-invoice-768x1024.png), [desktop invoice form](audit-evidence/release-invoice-1920x1080.png). Current recommendation remains NO-GO pending stable Atlas-backed readiness and production-only checks. All source and audit changes are local.

## Final verification — 2026-12-07

Three independent read-only Atlas pings passed and confirmed transaction-capable topology. The compiled Atlas-backed backend returned HTTP 200 on five consecutive checks. Local Node 22 verification passed both production builds, frontend lint, both type checks, 13 backend tests and seven frontend tests. The backend replica-set integration test passed separately, including rollback and concurrent payment checks. Five isolated restarts and database-outage recovery passed. Both production dependency audits found zero known vulnerabilities.

The source is cleared for publication to main. Production approval still requires smoke checks on Render and Vercel, including Chromium/PDF and the deployed HTTPS origins. GitHub Actions verifies the build, and deployment is manual. Screenshots in audit-evidence are local-only.
