# CI and manual deployment

GitHub Actions runs independent backend and frontend verification on main pushes and pull requests. The Node 22 jobs install from lockfiles, run checks and tests, build both apps and gate high-severity production dependency findings. Frontend ESLint runs in its own job. The optional backend transaction integration test runs separately on a disposable loopback replica set.

Deploy the exact commit that passed CI from the Render and Vercel dashboards. The workflow has read-only repository permissions and no deployment secrets. See [deployment instructions](DEPLOYMENT.md).
