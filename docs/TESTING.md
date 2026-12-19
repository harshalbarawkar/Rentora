# Test record

Environment used for this package: Linux, Node 24.24, npm 11.21.3, temporary MongoDB 7.0.14, headless Chromium. Windows was not exercised. Run npm.cmd ci, npm.cmd test and npm.cmd run build from the root. First database run needs internet to download MongoDB. See test-output.txt.

## Verified
- Vite production build passed. The Node test runner reported eight passes including the parent integration group.
- Price boundaries, 90-day limit and overdue calculation.
- Anonymous and unauthorized access, invalid roles and past dates.
- Email verification using a test mail collector, replay rejection and listing ownership.
- Competing approval requests for the same dates produced one HTTP 200 and one 409.
- Fake provider with real HMAC computation rejected an invalid signature, accepted the correct callback and rejected a replay.
- Pickup, daily reminder deduplication, extension, return, deposit rules and one review per booking.
- Four synthetic server errors opened one incident, which an admin could resolve.
- Chromium walkthrough used seeded demo roles to request a camera, approve it, simulate checkout, download an agreement PDF, mark pickup and return, and view CloudPulse. Desktop and 390px mobile screenshots are included.

## Checks to run locally
1. Register two distinct accounts against a persistent test database. Upload a small product photo as the owner, reload and confirm it persists. Try saving a negative price.
2. Select seven days at INR 100/day with INR 200 deposit. Expect INR 830. Try a date blocked by another booking. Confirm approval conflicts return 409.
3. Configure Razorpay test keys only. Make a test order. Close checkout once and verify the booking stays Approved. Retry with a successful test checkout. Verify the captured amount in the test dashboard, Paid status and payment reference. Never repeat a payment to troubleshoot an uncertain capture.
4. Configure a dedicated Gmail sender and test recipients. Verify welcome, verification, approval, cancellation, receipt and reminders. Use isolated fixtures for overdue and incident emails. Inspect recipient, totals, dates and inbox delivery. Never commit credentials.
5. Compare up to three cards, save an item, reload, inspect suggestions and submit a review after completing a booking. Upload damage evidence, check the deduction cap and record a manual refund.
6. Check mobile keyboard navigation and a second browser. Re-run automated tests after every substantive change.

Provider delivery, real transfers, cloud deployment and cross-platform compatibility remain unverified.
