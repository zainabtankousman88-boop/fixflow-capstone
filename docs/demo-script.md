# Five-minute demo script

**0:00 Problem (30 s).** "Repair reports arrive as free text. In English social housing, a missed deadline for a gas or damp and mould hazard is a legal and human risk. FixFlow reads each report, classifies the hazard, sets the priority and calculates the legal deadline."

**0:30 Report a normal issue (45 s).** Open the live site. Submit the washing machine report. Show the result card: Routine, no deadline.

**1:15 Report a dangerous issue (60 s).** Submit "I can smell gas in the kitchen and I feel dizzy." Show: Emergency, CRITICAL, 24-hour deadline, safety note, human review. Show the emergency email arriving.

**2:15 Show that rules beat the AI (60 s).** Submit the mould and toddler report. "The AI called this an Emergency. My rule set it to Significant, because mould with no immediate danger is a 10-working-day case, and flagged it for a person because a child is involved." Open the Airtable row and show AI Reason.

**3:15 Tracking (30 s).** Paste the ticket ID into Track. Then paste `FIX-000` to show the friendly not-found message.

**3:45 Under the hood (60 s).** Show the n8n canvas: webhook, validation, AI triage, Parse Triage (safety rules and calendar maths), priority rules, Airtable, Gmail. Mention fail-safe behaviour when the AI answer is unusable.

**4:45 Close (15 s).** "AI suggests, rules decide. Next steps: a daily deadline checker and cloud hosting for n8n."
