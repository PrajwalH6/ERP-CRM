# Interview guide

**What problem does the app solve?** It connects customers, quotes, invoices and payments so a small business can follow a sale from initial contact through collection.

**What are React and Redux responsible for?** React renders the page. Redux stores shared state, such as the current session, settings and API results.

**How does a request reach MongoDB?** React calls the API over HTTP. Express matches the route and runs middleware. The controller validates the request and uses a Mongoose model to query MongoDB. The response updates the UI.

**How are passwords and sessions handled?** Passwords are stored as bcrypt hashes. Login signs a JWT and records the session. Protected requests require the token. Logout removes the stored session.

**Why test and build in CI?** Every proposed change can be checked in a clean environment. The frontend and backend jobs identify type, test, build and dependency issues before production deployment.

**What did this project build on?** The application is based on IDURAR ERP CRM under AGPL-3.0. The setup work added Windows compatibility, dependency remediation, readiness checks, authenticated PDF downloads and verification documentation.
