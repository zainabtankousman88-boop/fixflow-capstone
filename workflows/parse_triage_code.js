// PARSE TRIAGE: validate the AI answer, apply safety rules, then calculate the legal deadline.
// The AI only suggests. These rules and the calendar maths decide.
const prep = $('Prepare Ticket').first().json;

// 1. Read and validate the AI answer
let t = null;
try {
  const raw = String($input.first().json.text || '')
    .split('```json').join('').split('```').join('').trim();
  t = JSON.parse(raw);
} catch (e) { t = null; }

const cats = ['Plumbing','Electrical','Heating','Security','Appliance','Other'];
const hazards = ['Emergency','Significant','Routine'];
const pris = ['LOW','MEDIUM','HIGH','CRITICAL'];
let aiOk = true;

if (!t || !hazards.includes(t.hazard_class)) {
  // Fail safe: if the AI answer is unusable, be cautious and ask a person to review.
  aiOk = false;
  t = {
    category: cats.includes(prep.issue_type) ? prep.issue_type : 'Other',
    hazard_class: 'Emergency',
    suggested_priority: 'HIGH',
    recommended_team: 'Property manager (manual review)',
    issue_summary: 'AI triage unavailable. Treated cautiously and needs manual review. Tenant report: ' + String(prep.description).slice(0, 200),
    safety_note: '',
    reason: 'AI response could not be verified. Treated cautiously pending human review.',
    needs_human_review: true
  };
}
if (!cats.includes(t.category)) t.category = cats.includes(prep.issue_type) ? prep.issue_type : 'Other';
if (!pris.includes(t.suggested_priority)) t.suggested_priority = 'MEDIUM';
t.reason = String(t.reason || '').slice(0, 300);

// 2. Independent safety rules. The tenant's wording can force an Emergency.
const text = (prep.description + ' ' + prep.issue_type).toLowerCase();
const danger = [
  /\bgas\b/, /carbon monoxide/, /\bco alarm/, /hissing/, /dizz/, /faint/, /unconscious/,
  /chest pain/, /can.?t breathe|cannot breathe/, /spark/, /burning smell/, /exposed wire/,
  /electric shock/, /flood/, /no water/, /sewage/, /\bfire\b/, /smoke/, /collaps/,
  /(loose|broken|detached)[^.]{0,30}(balcony|railing|banister)/
];
const hit = danger.find(r => r.test(text));
let safetyRule = '';
if (hit) {
  t.hazard_class = 'Emergency';
  t.needs_human_review = true;
  safetyRule = hit.source;
  t.reason = (t.reason + ' [Safety rule matched: ' + hit.source + ']').trim();
}

// 2b. Damp and mould rules. Damp and mould is the classic Awaab's Law "significant" hazard.
// It is never Routine. It is only an Emergency if a real danger rule matched above.
const mouldWords = /mou?ld|damp|condensation/;
let mouldRule = '';
if (!hit && mouldWords.test(text)) {
  if (t.hazard_class === 'Emergency') { t.hazard_class = 'Significant'; mouldRule = 'Damp or mould with no immediate danger: set to Significant (10 working days).'; }
  if (t.hazard_class === 'Routine') { t.hazard_class = 'Significant'; mouldRule = 'Damp or mould is never Routine: set to Significant.'; }
  if (mouldRule) t.reason = (t.reason + ' [' + mouldRule + ']').trim();
}

// 2c. When a person must look at the ticket (rules, not the AI, decide).
const vulnerable = /toddler|baby|infant|newborn|child|children|kid|elderly|pregnan|asthma|disabled|wheelchair|oxygen|bedridden/;
const reviewReasons = [];
if (t.hazard_class === 'Emergency') reviewReasons.push('Emergency: a person must confirm it was made safe');
if (vulnerable.test(text)) reviewReasons.push('Vulnerable person mentioned');
if (mouldRule) reviewReasons.push('Hazard level changed by rule');
if (reviewReasons.length) {
  t.needs_human_review = true;
  t.reason = (t.reason + ' [Human review: ' + reviewReasons.join('; ') + ']').trim();
}
t.needs_human_review = t.needs_human_review === true;

// 3. Awareness time = when FixFlow received the report (server time, not editable by the tenant).
const awarenessDate = new Date(prep.created_at);
const awarenessSource = 'Time request was received';

// 4. London time helpers
const londonParts = d => {
  const p = {};
  new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit',
    day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(d).forEach(x => { p[x.type] = x.value; });
  return p;
};
const formatLondon = d => { const p = londonParts(d); return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`; };

// 5. England and Wales bank holidays (check against gov.uk/bank-holidays when the year changes)
const holidays = new Set([
  '2026-12-25','2026-12-28',
  '2027-01-01','2027-03-26','2027-03-29','2027-05-03','2027-05-31','2027-08-30','2027-12-27','2027-12-28',
  '2028-01-03','2028-04-14','2028-04-17','2028-05-01','2028-05-29','2028-08-28','2028-12-25','2028-12-26',
  '2029-01-01','2029-03-30','2029-04-02','2029-05-07','2029-05-28','2029-08-27','2029-12-25','2029-12-26'
]);
const addWorkingDays = (start, n) => {
  const p = londonParts(start);
  const day = new Date(Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day)));
  let count = 0;
  while (count < n) {
    day.setUTCDate(day.getUTCDate() + 1);
    const iso = day.toISOString().slice(0, 10);
    const wd = day.getUTCDay();
    if (wd === 0 || wd === 6 || holidays.has(iso)) continue;
    count++;
  }
  return day.toISOString().slice(0, 10) + ' 23:59';
};

// 6. Deadline: Emergency = 24 hours. Significant = 10 working days to investigate.
let investigateBy;
if (t.hazard_class === 'Emergency') {
  investigateBy = formatLondon(new Date(awarenessDate.getTime() + 24 * 60 * 60 * 1000));
} else if (t.hazard_class === 'Significant') {
  investigateBy = addWorkingDays(awarenessDate, 10);
} else {
  investigateBy = 'No statutory hazard deadline (Routine)';
}

// 7. Second Awaab's Law clock: make safe by, status and reminder text.
let makeSafeBy, deadlineStatus, reminderNote;
if (t.hazard_class === 'Emergency') {
  makeSafeBy = investigateBy;
  deadlineStatus = 'Within 24 hours';
  reminderNote = 'Emergency: investigate and make safe within 24 hours.';
} else if (t.hazard_class === 'Significant') {
  makeSafeBy = '5 working days after the investigation is completed';
  deadlineStatus = 'Investigation + 5 working days';
  reminderNote = 'Significant: investigate within 10 working days. Send the tenant a written summary within 3 working days of the investigation ending. Make safe within 5 working days of the investigation ending.';
} else {
  makeSafeBy = 'No statutory deadline (Routine)';
  deadlineStatus = 'No statutory deadline';
  reminderNote = 'Routine: no Awaab\'s Law deadline. Handle through normal repairs.';
}

return [{ json: { ...prep, ...t, ai_ok: aiOk, safety_rule: safetyRule,
  awareness_timestamp: formatLondon(awarenessDate), awareness_timestamp_source: awarenessSource,
  investigate_by: investigateBy, make_safe_by: makeSafeBy, deadline_status: deadlineStatus, reminder_note: reminderNote } }];
