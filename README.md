# Rentora

**A local rental marketplace built with MongoDB, Express, React and Node.js.**

Rentora lets people rent equipment for a few days and lets owners manage availability, handovers and returns. Two customers can request the same camera for the same weekend, but only one overlapping reservation can be approved. If the camera comes back damaged, both parties can review dated photos and ask an administrator to resolve the issue.

[Run the demo](#run-the-demo) · [Architecture](#architecture) · [Testing](#testing) · [Code0 development log](#code0-development-log) · [Limitations](#limitations)

![Rentora marketplace with city search, category filters and daily rental prices](docs/marketplace.png)

## Run the demo

Use **Node.js 24** and **npm 11**. From the repository root, where `package.json` is located, run the following commands.

```sh
npm ci
npm run demo
```

Open [http://127.0.0.1:4000](http://127.0.0.1:4000) when the server prints the address. On Windows PowerShell, use `npm.cmd` in place of `npm` if scripts are disabled.

The first run needs internet access to download a MongoDB 7.0.14 binary. Demo mode builds the frontend, starts a temporary MongoDB process and loads **25 sample listings**. No Atlas account, payment keys or email credentials are needed. Payments are simulated and email subjects appear in the terminal. Stopping the demo with Ctrl+C discards its data.

### Try one complete rental

Use **Sign in** to choose a demo role. Sign out between roles and keep the server running.

| Step | Role | Action | Expected result |
| --- | --- | --- | --- |
| 1 | Customer | Open **DSLR camera kit**, select today and click **Request rental**. | A pending request appears in **My rentals**. |
| 2 | Owner | Open **Requests** and click **Approve**. | Rentora reserves the selected date. |
| 3 | Customer | Select **Pay in demo**, confirm and download **Agreement PDF**. | The booking shows a payment reference and the paid amount. |
| 4 | Owner | Under **Pickup & return photos**, optionally save a pickup photo, then click **Mark collected**. | The rental becomes active. Pickup is allowed only during the rental dates. |
| 5 | Owner | Click **Mark returned**, add a return photo if needed and record the manual deposit settlement. | The booking is completed and the customer can leave a review. |
| 6 | Admin | Open **Manage**, **Rentora Care** and **CloudPulse**. | Review bookings, handle complaints and inspect API response times. |

To try a dispute, use **Rentora Care** as the customer or owner after payment. A damage report requires a photo. Switch to the admin account to review the evidence, provide a resolution and close the case.

## Features

| Workspace | What users can do |
| --- | --- |
| Customer | Filter by city, category and price, compare up to three items, save favourites, check availability and request an extension. Recommendations use categories from views, saved items and bookings. |
| Owner | Publish, edit, pause or remove listings, respond to requests, record item condition and review completed rental value. |
| Rentora Care | Attach up to three photos per complaint, compare pickup and return records and follow a case through five review stages. |
| Administration | Block accounts, moderate listings and review bookings and complaints. |
| CloudPulse | Inspect recent API response times, errors and database connectivity. Three server errors on the same method and route within five minutes trigger one open incident. |

<details>
<summary><strong>View the booking calendar, owner requests and CloudPulse</strong></summary>

### Choosing rental dates

![Booking calendar showing the daily price, deposit and total](docs/calendar.png)

### Reviewing a request

![Owner reviewing a pending request](docs/owner.png)

### Monitoring the API

![CloudPulse showing database connectivity, request counts and response times](docs/pulse.png)

[Mobile marketplace](docs/mobile.png)

</details>

## Architecture

The React client and Express API share one origin. Express serves the Vite build from `dist/` and handles JSON requests under `/api`. The server checks identity, booking state and ownership before writing to MongoDB.

```mermaid
flowchart LR
    UI[React client] -->|JSON and session cookie| API[Express API]
    API -->|MongoDB driver| DB[(MongoDB)]
    API -->|Response metrics| CP[CloudPulse]
    CP -->|Logs and incidents| DB
    API -.->|Optional checkout| RP[Razorpay]
    API -.->|Optional notifications| Mail[Nodemailer]
```

| Area | Implementation |
| --- | --- |
| Frontend | React 19, Vite, CSS, Lucide React and jsPDF. Start with [src/main.jsx](src/main.jsx) and [src/Workspace.jsx](src/Workspace.jsx). |
| API and authentication | [server/app.js](server/app.js) uses Express 5, Zod, rate limits and expiring HTTP-only session cookies. Passwords are hashed with salted scrypt. |
| Storage | [server/data.js](server/data.js) defines indexes and demo data. MongoDB stores users, sessions, products, bookings, logs and incidents. |
| Business rules | [rules.js](rules.js) handles pricing, dates and late charges. [care.js](care.js) defines complaint categories and stages. |
| Integrations | [server/services.js](server/services.js) handles payment checks, email, reminders and incident detection. |

### How double booking is prevented

The normal flow is **Pending → Approved → Paid → Active → Completed**. While pending, a customer can cancel or an owner can reject a request.

Approval sets `reserved` to true. A unique MongoDB index on `product` and `slots` applies only to reserved bookings. Each date in the slots array is protected. If two overlapping approvals arrive together, one succeeds and the other receives HTTP 409. The same constraint applies when an owner accepts an extension. A version check also guards concurrent changes to a single booking.

### How pricing works

Rentora counts both the pickup and return dates in India Standard Time. A booking can last 1–90 days. The discount applies to the entire rental, with the refundable deposit added after rounding the rent to whole rupees.

| Days | Discount | Rent at ₹100/day | Total with ₹200 deposit |
| ---: | ---: | ---: | ---: |
| 6 | 0% | ₹600 | ₹800 |
| 7 | 10% | ₹630 | ₹830 |
| 29 | 10% | ₹2,610 | ₹2,810 |
| 30 | 20% | ₹2,400 | ₹2,600 |

At this rate, **a 30-day rental costs ₹210 less than a 29-day rental** because the 20% tier applies to every day. An approved extension recalculates the entire rental. Late returns incur the original daily rate for each overdue day.

## Persistent setup

Use this mode to keep records between restarts. Stop the demo first. If you already have a working `.env`, keep it. Otherwise, copy the template once.

```powershell
Copy-Item .env.example .env
```

On macOS or Linux, use `cp .env.example .env`. Set the following values locally. Keep passwords, keys and the actual connection string out of Git.

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | Required. Use a dedicated MongoDB Atlas database or a running local database such as `mongodb://127.0.0.1:27017/rentora`. |
| `PORT` | Defaults to `4000`. |
| `SECURE_COOKIE` | Keep `false` for local HTTP. Set `true` when served over HTTPS. |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Optional matching test credentials for provider checkout. |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | Optional sender credentials. Without both, the terminal logs email subjects only. |
| `ADMIN_EMAIL` | Optional recipient for complaint and incident notifications. |

For Atlas, allow the server's IP address and give the application database user access to the intended database. Include the database name in the URI. Once the dependencies are installed with `npm ci`, build and start the server.

```sh
npm run build
npm start
```

A fresh persistent database starts empty. Register an owner, create a listing and register a customer with a different email. To grant admin access, register a separate account you control. Replace the example email below and run the command from a second terminal in the project root.

```sh
npm run admin -- admin@example.com
```

Sign back in to see the admin workspace. Rebuild after frontend changes. Restart the server after editing environment variables.

## Testing

```sh
npm test
```

The Node.js test runner starts an isolated MongoDB database and Express server. Tests use a fake payment provider and an in-memory email collector. They do not use your Atlas data or charge a card.

The verified run reported **13 passed, 0 failed**, including the parent integration group. The [test guide](docs/TESTING.md) records one metrics warning. The suite covers overlapping approvals, consecutive rentals, invalid dates, unauthorized actions, payment verification, evidence and dispute handling, reminders and incidents.

[Test source](test/core.test.js) · [Recorded output](docs/test-output.txt)

## Code0 development log

I used the **CodeZero AI IDE (Code0)** extension in VS Code for three development activities. ChatGPT also assisted with implementation, debugging, test corrections and documentation. See the [detailed development log](docs/CODE0.md) for the test scenarios and decisions.

| Task | How Code0 helped | Independent verification and outcome |
| --- | --- | --- |
| Architecture review | Traced the React screens, Express routes, session handling and MongoDB indexes. | I ran the original suite and checked the concurrent approval result. One approval succeeded while the conflicting request returned 409. |
| Booking conflict tests | Proposed and drafted five additional cases covering extensions, adjacent dates, invalid ranges, permissions and rejected writes. | The first run reported seven failures, including the parent group. Review exposed shared booking dates, an incorrect email lookup and mismatched status expectations. The corrected suite isolates products, checks stored records and restores a removed complaint assertion. All 13 checks passed on rerun. |
| Pricing review | Compared 6, 7, 29 and 30 days at ₹100 per day. | Recalculating the totals confirmed the ₹210 drop at 30 days. The existing whole-rental discount was retained and the boundary is documented above. |

## Limitations

- **Use demo mode for the complete payment walkthrough.** Persistent checkout requires Razorpay credentials. End-to-end Razorpay transactions and Gmail delivery were not verified. Without payment keys, a persistent booking cannot progress through checkout.
- Deposit refunds, extension balances and late fees are recorded for manual settlement. The downloadable agreement is unsigned.
- Approved, unpaid reservations do not expire automatically. Images are stored inline and the catalogue query returns at most 100 listings.
- CloudPulse observes requests reaching the running server. An independent monitor would be needed to detect a full outage.

[Architecture and API](docs/ARCHITECTURE.md) · [Rentora Care guide](docs/CARE.md) · [Product photo sources](docs/photos.txt) · [Additional photos](docs/extra-photos.txt)

**Author** · Harshal Ashok Barawkar
