# Architecture

IDURAR is a single-company ERP and CRM for managing customers, sales documents, payments and inventory. React renders the user interface. Vite serves and bundles it, Ant Design provides form and table components, and Redux keeps authentication, settings and ERP request state available across screens.

Express mounts authentication and protected application routes. Route controllers validate requests, use Mongoose models, and send a JSON envelope with success, result and message fields. React dispatches a Redux action, the request client sends the HTTP request, and the reducer stores the response so components can render updated state.

MongoDB stores administrators and password hashes separately. Invoices and quotes reference customers and can reference products in line items. Payments reference invoices and customers. Inventory changes reference products. Settings store company information, formatting defaults and counters.

Login verifies the bcrypt password hash, signs a JWT and stores the session on the administrator password record. The client sends the token in the Authorization header. Express verifies the signature and the stored session before allowing protected actions. Logout removes the session.

Pug renders printable documents. The backend launches an installed Chrome or Chromium browser to generate PDFs in a temporary directory and sends the file to the authenticated client.
