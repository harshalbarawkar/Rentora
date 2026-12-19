# Code0 development worksheet

The employer requires real use of the Code0 VS Code extension. These prompts are proposed development tasks. No Code0 session has been performed for this archive. Complete at least three, inspect the changes and keep evidence. Do not paste secrets or .env into an AI tool.

Open the extracted project folder in VS Code. Create a baseline Git commit after inspecting staged files. Use https://marketplace.visualstudio.com/items?itemName=frigga.code0 in VS Code. Give the extension one task at a time. If it only offers suggestions, apply the parts you understand yourself. Run npm.cmd test and npm.cmd run build, inspect git diff, and record the actual outcome including rejected suggestions.

## Prompts
1. Read server/data.js and server/app.js. Explain how the reserved slot index handles a race. Add a test where an active rental requests an extension across a different approved booking. Assert HTTP 409 and verify the original dates are unchanged. Keep the unique index intact.
2. Read rules.js. Add focused pricing tests for 29 and 30 days, a one-day booking and an invalid reverse range. Explain rounding and the deposit. Compare expected amounts manually before accepting edits.
3. Review the Razorpay verification branch. Extend the injected provider tests to reject mismatched currency, amount and order ID even with a valid callback signature. Assert status remains Approved in each case. Use no network calls.
4. Review Calendar.jsx. Improve keyboard accessibility by adding descriptive month navigation labels and an announced date-range summary. Avoid changing pricing. Explain how I can test with Tab and Enter.
5. Review server/services.js. Add a test that two 500s and one 404 do not create an incident, then confirm a third 500 triggers one alert and a fourth does not duplicate it.

## Record genuine work here
Replace each pending entry you use and delete unused rows. Include a short summary in the README before submitting.

| Task | What Code0 suggested | What I independently checked | Actual outcome and commit |
|---|---|---|---|
| 1 | Pending | | |
| 2 | Pending | | |
| 3 | Pending | | |
| 4 | Pending | | |
| 5 | Pending | | |

## Before publishing
- Review the source and be ready to explain the booking index, authorization, payment verification and incident window.
- Confirm .env is ignored and only .env.example is tracked. Review git status and git diff --cached before committing.
- Push to your own public GitHub repository. Open its URL in a signed-out browser and confirm the README screenshots render. Check the setup using a fresh clone.
- Send the actual repository link through the employer's requested channel before the deadline.
