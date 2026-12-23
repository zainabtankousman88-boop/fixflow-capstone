// APPLY PRIORITY RULE: the legal hazard class decides the final priority.
// 1. Emergency -> CRITICAL
// 2. Significant -> HIGH
// 3. Routine -> AI suggestion, but never above MEDIUM
// 4. Routine + property not usable + LOW -> MEDIUM
// 5. Security issue + property not usable -> at least HIGH
const order = ['LOW','MEDIUM','HIGH','CRITICAL'];
const atLeast = (p, min) => order.indexOf(p) < order.indexOf(min) ? min : p;
const atMost = (p, max) => order.indexOf(p) > order.indexOf(max) ? max : p;
const d = $input.first().json;
const notes = [];
let p;
if (d.hazard_class === 'Emergency') { p = 'CRITICAL'; notes.push('Emergency hazard: CRITICAL'); }
else if (d.hazard_class === 'Significant') { p = 'HIGH'; notes.push('Significant hazard: HIGH'); }
else { p = atMost(d.suggested_priority, 'MEDIUM'); }
if (d.property_usable === 'No' && p === 'LOW') { p = 'MEDIUM'; notes.push('Raised to MEDIUM: property not usable'); }
if (d.category === 'Security' && d.property_usable === 'No') {
  const before = p; p = atLeast(p, 'HIGH');
  if (p !== before) notes.push('Raised to HIGH: security issue and property cannot be secured');
}
return [{ json: { ...d, final_priority: p, rule_note: notes.join('; ') } }];
