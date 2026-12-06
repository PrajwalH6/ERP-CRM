# Deployment

The Vercel frontend project uses frontend as its root, Vite as its framework, npm run build as its command, and dist as the output directory. The SPA rewrite is in frontend/vercel.json. Configure VITE_BACKEND_SERVER and VITE_FILE_BASE_URL as public HTTPS base URLs with trailing slashes.

The backend needs a Node 22 runtime, an installed Chrome or Chromium browser, and an Atlas production database distinct from development. Configure DATABASE, JWT_SECRET, PUBLIC_SERVER_FILE, NODE_ENV and CORS_ORIGINS through the hosting service. Set CORS_ORIGINS to the exact HTTPS frontend origin and initialize the production owner once using the CLI and temporary setup variables. Leave Atlas TLS verification enabled.

The existing renderer needs a browser executable. Running it on Vercel would require packaging a compatible Linux browser and validating the resulting function bundle, execution duration and file payloads. A Node web service with an installed browser is the proposed backend topology, pending hosting approval. Existing image uploads send files to a third-party endpoint whose retention and persistence still need verification.

After deployment, check /health, reload a direct frontend route, verify CORS with the production origin and run authenticated smoke checks with designated test records. Keep production credentials in the hosting and GitHub environment secret stores.

References
- https://vercel.com/docs/frameworks/backend/express
- https://vercel.com/docs/functions/limitations
