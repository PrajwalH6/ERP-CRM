# CI and CD

The GitHub Actions workflow runs on pull requests targeting main and on pushes to main. Independent backend and frontend jobs use Node 22 and npm lockfile caching. They install dependencies, run type checks and tests, build both packages, and gate high-severity production dependency findings. The frontend job also runs ESLint. The backend job builds before testing so source and compiled route tables are compared.

The CI workflow has read-only repository permissions and no production credentials. Production deployment and post-deployment smoke tests require the final hosting projects and their URLs. Production promotion should depend on both jobs and use environment-scoped credentials available only to approved main-branch deployments.

The frontend production job is gated by both CI jobs, the main branch, the production environment, and the ENABLE_PRODUCTION_DEPLOY repository variable. It checks PRODUCTION_BACKEND_URL before deployment, stages a production build without switching the production domain, checks the home and invoice routes, and promotes the build after both return HTTP 200. Configure VERCEL_TOKEN, VERCEL_ORG_ID, and VERCEL_PROJECT_ID as production environment secrets. If the staged URL uses deployment protection, also configure VERCEL_AUTOMATION_BYPASS_SECRET. Keep the Vercel Git integration from deploying independently when GitHub Actions owns promotion.

The user approved the public GitHub destination PrajwalH6/ERP-CRM. Backend hosting approval, production URLs, and production credentials are still pending.
