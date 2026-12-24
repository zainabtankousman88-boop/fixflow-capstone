# Airtable schema: base "FixFlow"

## Table: Maintenance Tickets

| Field | Type | Notes |
|---|---|---|
| Ticket ID | Single line text (primary) | `FIX-YYYYMMDD-HHMMSS-NNN` |
| Tenant Name | Single line text | |
| Email | Email | |
| Phone | Single line text | Kept as text so local formats are accepted |
| Property | Single line text | |
| Issue Type | Single select | Plumbing, Electrical, Heating, Security, Appliance, Other |
| Description | Long text | Tenant's own words |
| Started At | Single line text | Free text, for example "Since Friday" |
| Property Usable | Single select | Yes, No |
| Category | Single line text | Set by triage |
| Priority | Single select | LOW, MEDIUM, HIGH, CRITICAL (set by rules) |
| Hazard Class | Single select | Emergency, Significant, Routine |
| Recommended Team | Single line text | |
| AI Summary | Long text | |
| AI Reason | Long text | Includes any safety or mould rule that was applied |
| Needs Human Review | Checkbox | Set by rules, not only by the AI |
| Awareness Timestamp | Single line text | When FixFlow received the report (UK time) |
| Investigate By | Single line text | Calculated legal deadline (UK time) |
| Make Safe By | Single line text | Emergency: same as Investigate By (24 hours). Significant: "5 working days after the investigation is completed". Routine: no statutory deadline |
| Deadline Status | Single line text | Short label, e.g. Within 24 hours, Investigation + 5 working days, No statutory deadline |
| Reminder Note | Single line text | One-line reminder of the rule that applies to the ticket |
| Status | Single select | RECEIVED, REVIEWED, IN PROGRESS, COMPLETED |
| Created At, Updated At | Date and time | |

## Table: Activity Logs

| Field | Type |
|---|---|
| Log ID | Single line text (primary) |
| Ticket ID | Single line text |
| Action | Long text |
| Created At | Date and time |
