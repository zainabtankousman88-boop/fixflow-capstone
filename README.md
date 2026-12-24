# FixFlow: Awaab's Law maintenance triage for English social housing

**Residents report a repair. AI suggests how serious it is. Safety rules and the calendar decide the legal deadline.**

FixFlow is a property maintenance request and tracking system built with a static website, n8n workflows, Airtable and Google Gemini. It was built as my final capstone for the 10Alytics Business AI Automation class (Product 2, FixFlow), then extended with Awaab's Law compliance logic for social housing in England.

- **Live site:** https://fixflow-capstone.vercel.app
- **Author:** Zainab
- **Stack:** HTML/CSS/JS on Vercel, n8n on PikaPods (workflow engine), Airtable (database), Google Gemini (AI triage), Gmail (emergency alert)

![FixFlow architecture](docs/architecture.png)

## The problem

Maintenance teams get repair reports in free text, by email, phone and forms. Someone has to read each one, decide how urgent it is and remember the deadline. In social housing in England the cost of getting that wrong is serious: under Awaab's Law, landlords must make emergency hazards (such as a gas leak) safe within 24 hours, and investigate significant hazards, including damp and mould, within 10 working days, then make them safe within 5 working days of the investigation ending. FixFlow shows both clocks on every ticket (Investigate By and Make Safe By). For significant hazards the second clock starts when the investigation ends, so it is shown as a rule, not a date.

A basic ticket system would just store the message. FixFlow reads it, classifies the hazard, sets the priority, works out the deadline and tells a person when they must look at it.

## What makes it different from the basic build

| Basic capstone version | FixFlow here |
|---|---|
| AI decides the priority | **AI suggests, rules decide.** The hazard class sets the final priority. |
| No deadline | **Legal deadline calculated by code**: 24 hours for Emergency, 10 working days for Significant (skips weekends and England and Wales bank holidays). The AI never calculates dates. |
| Trusts the AI answer | AI output is validated. If it is unusable, the ticket **fails safe** to Emergency with human review. |
| AI can miss danger | **Danger-word safety net** (gas, carbon monoxide, sparks, flooding, loose balcony and others) forces Emergency whatever the AI says. |
| Mould treated like any repair | Damp and mould is never Routine, and is Significant unless real danger is also present. |
| No human in the loop | **Needs Human Review** is set by rules for every Emergency, any vulnerable person mentioned (child, elderly, pregnant and so on) and any hazard changed by a rule. |
| Generic page | UK-ready front end: plain English, UK dates, emergency numbers, privacy notice, built to WCAG 2.2 AA principles. |

## How it works

**Workflow A: submit a request**

1. The website posts the form to an n8n webhook.
2. The request is validated. A missing name, email or description is rejected with a clear message and nothing is saved.
3. A ticket (`FIX-YYYYMMDD-HHMMSS-NNN`) is created in Airtable.
4. Gemini returns category, hazard class (Emergency, Significant or Routine), a reason and a safety note as JSON.
5. A code step validates the JSON, applies the safety rules and the mould rule, and calculates the legal deadline.
6. A second code step sets the final priority from the hazard class.
7. The ticket is updated, an activity log row is written, and an Emergency sends a Gmail alert.
8. The website receives ticket ID, hazard, priority, deadline and safety note.

**Workflow B: track a ticket.** Looks up a ticket ID in Airtable and returns its status, hazard class, priority, deadline and summary. An unknown ID returns a friendly "not found" message.

### Priority rules

| Hazard class | Final priority | Legal clock (from the time FixFlow receives the report) |
|---|---|---|
| Emergency | CRITICAL | 24 hours |
| Significant | HIGH | 10 working days |
| Routine | MEDIUM at most (LOW stays LOW unless the property is unusable) | None |

Extra rules: property not usable raises LOW to MEDIUM. A security issue where the property cannot be secured is at least HIGH.

### Awaab's Law scope

Awaab's Law applies to **social rented housing in England** (council and housing association homes). It does not yet cover private renters, although the Government has consulted on extending it, and Wales and Scotland have their own rules. It is being introduced in phases: Phase 1 (27 October 2025) covered emergency hazards and significant damp and mould. Phase 2 (30 November 2026) extended the significant-hazard rules to excess cold and heat, falls, structural collapse, fire and explosions, electrical hazards and hygiene hazards. Phase 3 will extend them to the remaining hazards. FixFlow's "Significant" class covers these hazard types, so it needs no new timescale.


Implemented: the 24-hour emergency timescale and the 10-working-day investigation timescale, with the awareness time recorded when the report is received (server time, which the tenant cannot edit).

Not yet automated: the later stages (written summary to the tenant, safety work after investigation, longer-term repairs) and automatic reminders as a deadline approaches. Timescales are based on UK Government guidance and should be checked against the current version before any real use. FixFlow is a demonstration and is not legal advice.

## Data model (Airtable base "FixFlow")

See [docs/airtable-schema.md](docs/airtable-schema.md). Two tables: **Maintenance Tickets** and **Activity Logs** (one audit row per ticket action).

## Testing

Test cases and results are in [docs/test-cases.md](docs/test-cases.md). Screenshots are in `docs/screenshots/`.

## Responsible AI and privacy

- The AI only suggests. It never sets the legal deadline and never has the last word on priority.
- Every Emergency and every vulnerable-person case is flagged for a human.
- Unusable AI output fails safe rather than silently downgrading a hazard.
- The demo uses fictional data only. The page includes a privacy notice and tells visitors not to enter real personal details.
- No API keys or credentials are stored in this repository. Credentials live inside n8n.

## Accessibility and UK standards

Body text is 16px with 48px minimum touch targets. Greys were darkened to meet WCAG AA contrast. The page language is `en-GB`, dates show as DD/MM/YYYY in UK time, form fields support browser autofill, the Yes/No question is a proper grouped control, there is a skip link and visible keyboard focus, and animations respect reduced-motion settings. The emergency box shows the National Gas Emergency Service (0800 111 999) and 999. I describe this as built to WCAG 2.2 AA principles. It has not had a formal audit.

## Run it yourself

1. **Airtable:** create a base called FixFlow with the two tables in [docs/airtable-schema.md](docs/airtable-schema.md). Create an access token with access to that base.
2. **n8n:** import `workflows/FixFlow_A_Submit_Request.json` and `workflows/FixFlow_B_Track_Ticket.json`. In each Airtable node pick your Airtable credential and your base and tables. Pick your Gemini credential on the model node. In **Emergency Alert** pick a Gmail credential and replace `YOUR_TEST_INBOX@example.com`. Publish both workflows.
3. **Host n8n where the internet can reach it.** The live demo runs n8n on PikaPods (cloud hosting), which gives public HTTPS webhook addresses. For local testing you can instead run n8n on your own computer with an ngrok tunnel and set `WEBHOOK_URL` to the tunnel address.
4. **Website:** in `index.html`, set `SUBMIT_WEBHOOK_URL` and `TRACK_WEBHOOK_URL` to your production webhook addresses (`/webhook/fixflow-request` and `/webhook/fixflow-track`), then deploy the folder to Vercel or any static host.

## Known limits and next steps

- n8n is hosted on PikaPods, a small managed host, so the live demo does not depend on my own computer. A larger production deployment would add monitoring, backups and a paid hosting plan.
- The webhooks have no authentication or rate limiting. A production version needs both.
- Next: a daily deadline-check workflow that warns before a deadline is missed, an admin workflow for status updates, a property dropdown fed from Airtable, and the later Awaab's Law stages.

## Repository contents

```
index.html                  resident website (report + track)
workflows/                  n8n exports and the code used in the Code nodes
docs/architecture.png       architecture diagram (source: architecture.svg)
docs/airtable-schema.md     data model
docs/test-cases.md          test plan and results
docs/demo-script.md         five-minute demo script
docs/screenshots/           evidence
```

Built for the 10Alytics Business AI Automation final capstone.
## Screenshots

### Resident view (live site)

*Emergency result card*

![Emergency result card](02-result-emergency-electrical.jpeg)

*Track a request*

![Track ticket card](01-track-ticket-card.jpeg)

### Airtable records

*Tickets*

![Airtable tickets](03-airtable-maintenance-track.jpeg)

*Hazard class, priority and human review*

![Hazard class and priority](04-airtable-hazard-and-priority.jpeg)

*Both Awaab's Law clocks and reminders*

![Deadlines and reminders](05-airtable-deadlines-and-reminders.jpeg)

*Activity log*

![Activity log](06-airtable-activity-log.png)

### n8n workflows

*Workflow A: submit and triage*

![Workflow A, part 1](07-workflow-a-submit-traige-1.png)

![Workflow A, part 2](08-workflow-a-submit-triage-2.png)

*Workflow B: track a ticket*

![Workflow B, part 1](09-workflow-b-track-ticket-1.png)

![Workflow B, part 2](10-workkflow-b-track-ticket-2.png)
