# Deployment

The Vercel frontend project uses frontend as its root, Vite as its framework, npm run build as its command, and dist as the output directory. The SPA rewrite is in frontend/vercel.json. Configure VITE_BACKEND_SERVER and VITE_FILE_BASE_URL as public HTTPS base URLs with trailing slashes.

The backend needs a Node 22 runtime, an installed Chrome or Chromium browser, and an Atlas production database distinct from development. Configure DATABASE, JWT_SECRET, PUBLIC_SERVER_FILE, NODE_ENV and CORS_ORIGINS through the hosting service. Set CORS_ORIGINS to the exact HTTPS frontend origin and initialize the production owner once using the CLI and temporary setup variables. Leave Atlas TLS verification enabled.

The existing renderer needs a browser executable. Running it on Vercel would require packaging a compatible Linux browser and validating the resulting function bundle, execution duration and file payloads. A Node web service with an installed browser is the proposed backend topology, pending hosting approval. Existing image uploads send files to a third-party endpoint whose retention and persistence still need verification.

After deployment, check /health, reload a direct frontend route, verify CORS with the production origin and run authenticated smoke checks with designated test records. Keep production credentials in the hosting and GitHub environment secret stores.

References
- https://vercel.com/docs/frameworks/backend/express
- https://vercel.com/docs/functions/limitations

## Release-hardening prerequisites

Payment and invoice deletion transactions require a MongoDB replica set or sharded cluster. Standalone MongoDB cannot run these operations. Fresh installs should create the partial unique payment request index through the normal Mongoose index provisioning. Existing payment documents without request identifiers are outside that index. Preserve an identical requestId when retrying an ambiguous payment creation response. Use a new requestId for a new payment.

Before approving deployment, verify the Atlas project IP access list for this workstation and the production API's actual outbound address. Open Database & Network Access → IP Access List and look for an Active, unexpired entry that matches the relevant connection. Test again from Node 22 after the entry is active. If verified TLS still fails, check VPN and network policy for outbound TCP 27017 and try a trusted alternative network. Keep the database URI, credentials and certificate verification intact. See https://www.mongodb.com/docs/atlas/troubleshoot-connection/.

Optional email delivery requires RESEND_API, RESEND_FROM and APP_FRONTEND_URL. Configure the API key as a secret and use a sender from a verified Resend domain. Test through an isolated recovery account before relying on the feature. Use the deployed HTTPS frontend origin in production.

The existing img402 provider makes uploads publicly reachable by their URLs. Its documented retention for images at or below the application's 1 MiB limit is the life of the service. Review the data-handling requirement before accepting production image uploads. See https://img402.dev/docs.

## Manual release through the linked repository

GitHub Actions runs verification only. On Render, link the repository to a Node Web Service on main, set Root Directory to backend, use Node 22, set Build Command to `npm ci --include=dev && npm run build`, and Start Command to `npm start`. Set Health Check Path to /health and Auto-Deploy to Off. The service provides PORT. Provision a compatible Chromium executable in the runtime and set CHROME_BIN to its absolute path. Verify the executable and an authenticated PDF download on Render before making the frontend available.

Set DATABASE, JWT_SECRET and other backend secrets in Render. Use a separate production Atlas database, allow the Render service's actual egress addresses, and initialize the owner from a trusted environment with the production variables before exposing sign-in. Payment writes require a replica set or sharded cluster. Set PUBLIC_SERVER_FILE to the Render HTTPS origin with a trailing slash and CORS_ORIGINS to the exact Vercel HTTPS origin.

On Vercel, link the same repository and select main with Root Directory frontend and Node 22. Use Vite, `npm ci`, `npm run build` and output directory dist. Set VITE_BACKEND_SERVER and VITE_FILE_BASE_URL to the Render HTTPS origin with trailing slashes. Git-triggered builds are disabled in vercel.json. From the project dashboard, create a deployment for the exact checked commit when ready.

Validate Render /health first, then test the Vercel sign-in, a direct reload of /invoice, the preflight for the configured frontend origin, and an authenticated invoice PDF download. Restrict production service credentials to the platform secret settings.

- https://render.com/docs/deploys
- https://vercel.com/docs/project-configuration/git-configuration

### Reading Render MongoDB startup diagnostics

Look for MongoDB startup configuration and MongoDB startup connection failed in the service runtime logs. The first line reports where DATABASE came from, which scheme it uses and whether literal quotes were detected. Render process variables take precedence over local dotenv files. Enter the raw Atlas URI in the Render environment editor, with reserved characters percent-encoded in the username and password. For Atlas SRV connections, use the Atlas driver URI and retain its TLS defaults. Keep the intended application database in the path and verify authSource if it is set.

The failure event includes the retry attempt, elapsed time and bounded error classifications. DNS errors point to SRV/TXT or hostname resolution. Network or server-selection errors call for checking the affected Render service's outbound ranges, Atlas access list, service region and cluster availability. A TLS or certificate error calls for checking the hostname and trust chain. Authentication and authorization are separate checks. Compare the Atlas database user, authentication database and access rights to the application database. The deployment should use a dedicated production database user with the required application privileges. Error messages, stack traces and hostnames are excluded from these diagnostics.

- https://www.mongodb.com/docs/atlas/troubleshoot-connection/
- https://render.com/docs/outbound-ip-addresses

When the MongoDB driver and the standard URL parser disagree about an SRV hostname, the application can normalize the URI authority in memory and verify the resulting hostname before connecting. The database path and query options are retained verbatim. The configured value is left in place. A normalization log line records the event without printing either URI. Prefer the correctly encoded URI from Atlas for new configuration.

### Render CORS and the Vercel sign-in screen

Set CORS_ORIGINS to the exact Vercel origin, such as https://erp-crm-navy.vercel.app. Use commas between multiple approved origins. Set APP_FRONTEND_URL to the same frontend origin for recovery emails. In production APP_FRONTEND_URL supplies a single allowed origin only when CORS_ORIGINS is blank or absent. The startup log reports the selected setting and the counts of accepted and rejected entries without emitting the values.

After saving the Render environment, check /health and /api/setup/status with the live Vercel Origin header, and check OPTIONS on /api/setup/status with Access-Control-Request-Method set to GET. A response from Express should include Access-Control-Allow-Origin equal to the approved origin. A 200 or 204 alone is insufficient for the browser. Render proxy or wake-up responses need to be diagnosed separately from Express responses.

If setup status reports configured and connected but installed is false, confirm the database name in DATABASE against the intended production database. If it is a new database, initialize the owner using the setup CLI with a secure owner email and password. Do not run the reset script. Confirm installed is true before expecting the frontend to route to sign-in.
