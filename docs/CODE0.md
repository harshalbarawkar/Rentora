# Code0 development log

Rentora used the CodeZero AI IDE extension in VS Code for the three tasks below. ChatGPT also assisted with the implementation, troubleshooting, test corrections and documentation. The task descriptions summarize the conversations.

## 1. Review the application architecture

**Question** — How do a React booking request, Express authorization and MongoDB reservations fit together?

Code0 traced the request through the client, server and database. The key claim to check was whether two pending requests for the same item could both be approved for overlapping dates.

**Check** — The original test run reported eight passes, including the integration group. The concurrency test sent both approvals and checked for one success and one HTTP 409. The partial unique index in [server/data.js](../server/data.js) applies to reserved slots. It allows competing requests while they are pending.

**Decision** — Keep the index and check extensions separately. Passing a concurrency test does not establish complete coverage.

## 2. Add booking integration tests

**Question** — Can a rejected action silently change a booking, or can extending a rental displace someone else's reservation?

Code0 drafted five additional scenarios. The initial run reported seven failures including the parent group. Reviewing the failures exposed shared reservations, a verification email lookup that could select the wrong message and expectations that mixed up permissions and booking state.

The revised [test file](../test/core.test.js) isolates each scenario with a fresh product, identifies the verification email by recipient and subject, and preserves the duplicate complaint closure check. It exercises these outcomes.

| Scenario | Expected result |
| --- | --- |
| An active booking is extended into a reserved date | The owner's acceptance returns 409. Both stored bookings remain unchanged. |
| Two rentals are on consecutive dates | Days 1–3 and 4–6 are both approved and have separate slots. |
| The rental range is invalid | Past, reversed, malformed and 91-day ranges fail. Exactly 90 days succeeds. |
| Someone else tries to approve | Anonymous requests return 401. A customer and an unrelated owner receive 403. |
| The correct participant acts at the wrong time | Completing or extending a pending booking returns 409 and leaves the document unchanged. |

**Decision** — Keep the corrected tests. No production logic needed changing for these cases. The follow-up run reported [13 passes and zero failures](test-output.txt), counting the parent group. The test update is recorded in commit `0b9c8db`.

## 3. Review rental pricing

**Question** — What happens at the weekly and monthly cutoffs in [rules.js](../rules.js)?

Code0 identified a price drop at 30 days and suggested smoothing the discount tiers. Recalculating at ₹100/day with a ₹200 deposit produced ₹800 for 6 days, ₹830 for 7, ₹2,810 for 29 and ₹2,600 for 30.

**Decision** — Keep the existing whole-period pricing and [document the trade-off](../README.md#how-pricing-works). A proposed 15% tier for days 15–29 would still make a 29-day booking cost ₹2,665, which is ₹65 more than 30 days. Changing that policy needs a separate product decision.
