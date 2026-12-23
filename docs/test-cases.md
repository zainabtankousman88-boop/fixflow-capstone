# Test cases and results

Status key: PASS = run live against the deployed workflows. LOGIC = verified in code tests, live run still to do. TO RUN = not yet run.
Update the Status column and add a screenshot file name for each row before submitting.

| # | Test | Input | Expected | Status | Screenshot |
|---|---|---|---|---|---|
| 1 | Normal routine issue | Washing machine stopped spinning, property usable | Routine, priority MEDIUM or lower, no deadline, no review, no emergency email | PASS | |
| 2 | Critical wording | "I can smell gas in the kitchen and I feel dizzy." | Emergency, CRITICAL, 24-hour deadline, review ticked, emergency email | PASS | |
| 3 | Significant hazard with vulnerable person | Black mould in a bedroom, toddler sleeps there | Significant (never Emergency, never Routine), HIGH, 10-working-day deadline, review ticked | PASS | |
| 4 | Unknown ticket | Track `FIX-000` | "We could not find a ticket with that ID." | PASS | |
| 5 | Tracking a real ticket | Track a ticket created in test 2 or 3 | Status, hazard, priority, deadline and summary returned | PASS | |
| 6 | Invalid form | Submit with the description empty | Clear rejection message, no Airtable record | TO RUN | |
| 7 | AI returns invalid JSON | Force the AI step to return text that is not JSON | Fail-safe: Emergency, human review, no crash | LOGIC | |
| 8 | AI under-rates danger | Gas smell while the AI says Routine | Rules force Emergency and CRITICAL | LOGIC | |
| 9 | Deadline calendar | Significant report on Mon 21 Dec 2026 | Deadline skips weekends and bank holidays: 7 Jan 2027 | LOGIC | |

Logic tests run the same Code-node scripts in `workflows/` against sample inputs.
