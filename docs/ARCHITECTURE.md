# Architecture

```mermaid
flowchart TD
  React[React browser UI] -->|JSON and session cookie| API[Express API]
  API -->|official driver| DB[(MongoDB)]
  API -->|create order and verify captured payment| R[Razorpay]
  React -->|checkout using order ID| R
  API -->|notifications| SMTP[Gmail SMTP]
  API -->|response finish| Logs[CloudPulse recorder]
  Logs --> DB
  Logs -->|critical incident| SMTP
  Timer[Hourly reminder scan] --> DB
  Timer --> SMTP
```

## Where to look
- server/index.js chooses demo or persistent configuration and schedules reminders. server/data.js builds indexes, seeds demo data and handles password hashing.
- server/app.js wires session lookup, role guards, Zod validation and booking mutations. server/services.js isolates external calls and monitoring. rules.js contains shared pricing and date calculations.
- src/main.jsx owns navigation, catalogue and account forms. Calendar.jsx handles date ranges. Workspace.jsx contains rental actions, moderation and monitoring. utils.js wraps API, checkout, image resizing and PDF creation.

## Data and concurrency
Users have unique emails. Sessions expire after one day. Products belong to owners. Booking documents snapshot prices, parties and dates at request time. A pending request does not lock inventory. An approval puts the inclusive date strings in a unique compound multikey index on product and slots, filtered to reserved documents. If two owners' browser requests race for the same item and date, MongoDB rejects one write with code 11000 and the API returns HTTP 409. The same index guards extensions. A version filter on each booking also prevents stale writes to the same record. Completed bookings keep their historical date slots. Reviews and damage reports are embedded in bookings.

```text
Pending -> Approved -> Paid -> Active -> Completed
        -> Rejected (owner)
        -> Cancelled (customer)
```

A customer requests an extension while active. The owner accepts or declines. Repricing may reduce the balance at a discount boundary. A negative balance represents credit. The original checkout receipt is retained. Deposit deductions require damage evidence and cannot exceed the deposit.

## HTTP surface
All routes below start with /api. POST requests require JSON, including an empty object for actions without input. Failed calls return an error string in JSON. Use the browser network panel to inspect the flow.

| Method | Route | Scope |
|---|---|---|
| GET | /state | Public active listings and availability, plus the caller's private workspace |
| POST | /auth/register, /auth/login, /logout | Email and password, server session |
| POST | /confirm, /resend | Email verification |
| POST | /products, /remove/:id | Owner create/update, owner or admin soft removal |
| POST | /users/:id | Admin block/unblock |
| POST | /saved/:id, /book | Customer wishlist and request |
| POST | /booking/:id/:action | Customer cancel, order, verify, extend, review or owner approve, reject, collect, complete, damage, acceptExtension, denyExtension, settle |
| GET | /pulse | Admin-only latest 150 logs and 50 incidents |
| POST | /resolve/:id | Admin resolution |

CloudPulse stores route templates, HTTP status, latency and time. Logs expire after seven days. Three 5xx responses on the same method and route within five minutes open one incident. A partial unique index deduplicates open incidents. Admin charts refresh every 15 seconds. A new qualifying failure can reopen a resolved route as a new incident.
