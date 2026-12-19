# Testing Rentora

## Reproduce the checks

From the folder containing `package.json`, use Node.js 24 and npm 11. Run the commands below in PowerShell. On macOS and Linux use `npm` in place of `npm.cmd`.

```powershell
npm.cmd ci
npm.cmd test
npm.cmd run build
```

The test suite uses a temporary MongoDB 7.0.14 process. The first run downloads the database binary. Payment and email calls use test doubles. These checks require no Atlas credentials, payment keys or Gmail account.

## Recorded results

| Check | Result |
| --- | --- |
| Node.js 24.24.0, npm 11.21.3, Linux | 13 passed, 0 failed, 0 skipped. The count includes one pricing test, eleven integration subtests and their parent group. |
| Vite production build | Passed |
| Chromium demo | Ran the customer, owner and administrator walkthrough below. Captured desktop screens and a 390 px mobile viewport. |

The [recorded terminal output](test-output.txt) includes one `Metrics unavailable` warning. The server logs this when saving request metrics fails. The test runner still passed the incident checks. The cause of the warning was not isolated.

## Automated coverage

See [test/core.test.js](../test/core.test.js) for the assertions and [the development log](CODE0.md) for the five added booking scenarios.

- Check the discount boundaries, invalid dates, 90-day maximum and overdue fees.
- Register a user, verify email once, edit a listing and enforce ownership.
- Approve overlapping requests concurrently and attempt an extension into an existing reservation.
- Reject forged or repeated payment callbacks and accept a correctly signed response from a fake provider.
- Exercise pickup, reminders, extensions, returns, damage evidence, complaints, deductions and reviews.
- Send four simulated server failures on one route, confirm one incident opens and resolve it as an administrator.

## Browser walkthrough

Start `npm.cmd run demo` and open [Rentora](http://127.0.0.1:4000). Use the demo role buttons under **Sign in**. Sign out between roles without stopping the server.

1. As a customer, select the DSLR camera kit, choose today and request a rental.
2. As the owner, check [My listings](listings.png), then approve the [pending request](owner.png).
3. As the customer, use **Pay in demo**, confirm payment and download the agreement PDF.
4. In [Rentora Care](care.png), attach a sample product photo and submit a complaint about a missing accessory.
5. As the owner, mark the item collected and then returned.
6. As the administrator, start the review, verify the evidence, provide a resolution and close the complaint. Confirm the case shows **Closed**. Open [CloudPulse](pulse.png) to inspect service health.

## Remaining checks

- Verify real provider behaviour using Razorpay test credentials and a dedicated email sender. Confirm the order amount, capture status, receipt and inbox delivery.
- Check a fresh installation on Windows and test keyboard navigation and mobile behaviour on physical devices.
- Confirm persistent data survives a server restart using a separate test database. Review access controls, backups and image storage before deployment.
