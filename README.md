# Rentora
A local rental marketplace with a built-in operations dashboard. Owners can review competing rental requests without promising the same inventory twice. Customers can compare the actual cost for their dates and pay after approval. CloudPulse helps admins investigate errors in the marketplace API.

![Rentora desktop marketplace](docs/marketplace.png)

## Run the demo first
Use Node 24 and npm 11. Extract the entire ZIP, then open the folder containing package.json in VS Code. From PowerShell run

```powershell
npm.cmd ci
npm.cmd run demo
```

On other platforms use npm in place of npm.cmd. Open http://127.0.0.1:4000 after the server prints the URL. First run downloads a MongoDB 7.0.14 binary through mongodb-memory-server-core. Allow network access and extra time. If that download is unavailable, use the persistent setup below. Demo mode starts a real, disposable MongoDB process, seeds listings and isolates itself from payment and mail credentials. Stop with Ctrl+C. Data disappears on exit.

### Three-minute walkthrough
1. Choose **Sign in → Demo customer**. Compare two cards with the branching arrows. Tap a heart, open a listing, select today for a one-day rental and request it. For longer bookings select the last day too.
2. Sign out. Choose **Sign in → Demo owner → Requests**. Approve the booking.
3. Return as the customer. In **My rentals**, select **Pay in demo**, confirm the simulation and download the agreement PDF.
4. Switch to the owner and mark the item collected. Report damage if applicable, mark it returned, then record a manual refund. The customer can now post a review.
5. Sign in as demo admin. Open **Manage** and **CloudPulse**. A clean run can have zero incidents. The automated tests exercise the failure threshold without breaking a running service.

![Booking calendar](docs/calendar.png)
![Owner workflow](docs/owner.png)
![CloudPulse](docs/pulse.png)

[Mobile screenshot](docs/mobile.png) · [Photography sources](docs/photos.txt)

## Persistent setup and provider testing
From the project root, after npm ci, copy the template once. Keep .env private.
```powershell
Copy-Item .env.example .env
```
Set MONGODB_URI to a local MongoDB database or a dedicated Atlas connection string including the database name. Configure Atlas network access and a database user if applicable. Build and start the single Express service.
```powershell
npm.cmd run build
npm.cmd start
```
Use the same URL as above. Rebuild after client edits. Persistent mode starts empty. Register distinct owner and customer emails, create a listing with an image in the owner account and request it from the customer account. For admin access register a third account, then run in a second terminal with the actual address
```powershell
npm.cmd run admin -- your-admin@example.com
```
Refresh the page. Public signup accepts customer or owner only. For HTTPS deployment set SECURE_COOKIE=true, serve the frontend and API from the same origin and use a persistent Node process.

### Payment and Gmail configuration
- Use a matching pair of Razorpay **test** keys in RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET. Keep the secret server-side. Use capture-enabled checkout. The API creates an INR order in paise and checks the callback signature, order ID, captured status, currency and amount against the provider before marking Paid. Missing credentials disable real checkout. See [Razorpay Standard Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/).
- The integration accepts live credentials, but live money is outside the verified scope. Keep test keys for assessment. Before real use, add webhook reconciliation, refund processing, payout handling and operational review. If the browser closes after capture or verification fails, reconcile against the merchant dashboard before any retry.
- Set GMAIL_USER to a dedicated sender and GMAIL_APP_PASSWORD to a Gmail app password for an eligible account. Set ADMIN_EMAIL for incidents. Restart the server. See [Gmail transport setup](https://nodemailer.com/usage/using-gmail). Without both credentials the console shows subject-only previews. Registration sends a welcome message and a verification code when configured. Verification is optional and expires after 30 minutes. Login uses email and password.
- Notifications cover requests, status changes, payment receipts, extensions, return reminders, overdue rentals and critical incidents. The reminder scan runs at startup and hourly while the server runs. Delivery is best effort. Check sender logs and spam folders.
- Never upload .env, API secrets, real customer details or database exports. Use demo screenshots for public documentation.

## Features and engineering choices
- React, Vite, responsive CSS, Manrope and Lucide. Category and location filters, max price, three-way comparison, wishlist, recently viewed history and category-based recommendations from views, saved items and bookings. Recommendations appear when there is a relevant unseen item.
- Express 5 on Node, Zod validation and the official MongoDB driver. Passwords use salted scrypt. Sessions use an expiring HttpOnly cookie. Server role checks and record ownership protect changes.
- Daily pricing includes both endpoints in India time. 7–29 days receive 10% off, 30–90 days receive 20% off. Rent rounds to whole rupees before adding the deposit. Late charges use the original daily rate. Extension requests recalculate the whole rental on approval.
- Listing images, damage reports, one review per completed booking, jsPDF agreements, owner rental totals, manual deposit records and admin moderation.
- CloudPulse plots recent response times and shows API error history, a database ping and resolvable incidents.

[Architecture and API](docs/ARCHITECTURE.md) · [Test plan and results](docs/TESTING.md) · [Code0 prompts and log](docs/CODE0.md)

## Testing
```powershell
npm.cmd test
```
Tests start a separate disposable database. They do not touch .env or charge a card.

## AI development experience
ChatGPT assisted with the initial implementation, tests and documentation. Code0 use is pending. The candidate must complete and document 3–5 genuine Code0 activities before submission. Replace this paragraph with a summary of the work, individual checks and outcomes recorded in docs/CODE0.md.

## Known limitations
This is an assessment build. Demo checkout is simulated. The production adapter has not been tested with merchant credentials or Gmail delivery. Deposit refunds, damage deductions, extensions and overdue balances are accounting records settled manually. The PDF is an unsigned template. Pending requests can be cancelled before approval. Approved unpaid reservations have no automatic expiry. Images are compressed in the browser and stored inline for a small catalogue (first 100 listings). The dashboard only sees requests that reach this process. It cannot report a total outage independently. No persistent mail retry queue, external monitoring, password recovery or full-scale load testing is included.
