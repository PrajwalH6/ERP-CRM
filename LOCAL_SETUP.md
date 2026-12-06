# Local setup on Windows

Open this folder in VS Code. Use Node 22.12 or newer in the Node 22 release line for the frontend tooling. Run the workspace commands from the directory containing this file.

```powershell
npm.cmd --prefix backend ci
npm.cmd --prefix frontend ci
npm.cmd dev
```

Use http://localhost:3000 for the UI and http://localhost:8888/health for backend readiness. A 503 from the health endpoint means the server is responding and the application is waiting for its database or JWT configuration. Use Ctrl+C to stop development and rerun the command to restart.

## Database and first administrator

In MongoDB Atlas, create a cluster, add your current IP to its network access list, and create a database user with read/write access to the development database. Use a distinct database name and credentials for tests. In the Atlas driver connection string, include the development database name in the path.

Set DATABASE, SETUP_ADMIN_EMAIL and SETUP_ADMIN_PASSWORD in backend/.env.local. Keep the generated JWT_SECRET in that file. The setup password must be at least 12 characters and at most 72 bytes. Shell environment variables take precedence over .env.local, which takes precedence over .env.

After connecting Atlas, run the following from the project root.

```powershell
npm.cmd --prefix backend run setup
```

Remove SETUP_ADMIN_PASSWORD from the local file after setup. RESEND_API is used for email features. OPENAI_API_KEY is optional. Frontend VITE variables are included in the browser bundle and should contain only public configuration.
