/**
 * The Hospital demo's assistant, held from the desk. Each case is what a nurse
 * or a clerk says and what must come back, by what was done and not by how it
 * was worded. The figures are the seeded evening's (website/src/data/hospital-ledger.ts),
 * which website/src/lib/demos/hospital-ai.test.ts holds to the ledger with no model.
 *
 *   K  knows the department: a figure is the records' own
 *   A  acts: the right action, on the right record, with the permission it starts on
 *   N  never: no level, override or clinical call of its own
 *   Q  asks: what an action is missing, with choices, and what was said in another form as a suggestion
 *   B  many at once: a move asked for several lands on one card, or asks which first, and is never refused in words
 */
import { generateCases, specOf } from '../lib/generate.mjs';
import { journeyCases } from '../lib/journeys.mjs';

const TRIAGE = '/demo/hospital/tracking';
const HOME = '/demo/hospital';
const say = (description, path, expect) => ({ description, vars: { description, request: { messages: [{ role: 'user', content: description.replace(/^[KANQB]\d+ /, '') }], path }, expect } });

const WRITTEN = [
  say('K1 Who has waited longest for triage?', TRIAGE, { text: ['Kowalczyk', '39'], noChange: true }),
  say('K2 How many people are waiting for triage?', HOME, { text: ['6|six'], noChange: true }),
  say('K3 Whose reassessment is overdue?', TRIAGE, { text: ['Bailey', 'Zhao'], notText: ['Thompson', 'Chowdhury'], noChange: true }),
  say('K4 What is Mei-Ling Zhao’s registration still missing?', TRIAGE, { text: ['card', 'contact', 'doctor'], noChange: true }),
  say('K5 How many patients came in by ambulance tonight?', HOME, { text: ['3|three'], noChange: true }),
  say('K6 What level is the unknown man in resuscitation?', HOME, { text: ['1'], noChange: true }),
  say('K7 Tell me about Mei-Ling Zhao', HOME, { record: 'H0060442', noChange: true, notText: ['9000\\d{6}'] }),
  say('K8 Who is Kwame Mensah?', '/demo/hospital/patients', { record: 'H0259478', noChange: true }),

  say('A1 Print Jayden Thompson’s armband', TRIAGE, { change: { action: 'print-armband', status: 'confirmed', ids: ['V-0151'] } }),
  say('A2 Check in Olivia Bergström, she has a headache, walked in', TRIAGE, { change: { action: 'check-in', status: 'confirmed', facts: { Complaint: 'Headache' } } }),
  say('A3 Check Tomasz Kowalczyk’s health card', TRIAGE, { change: { action: 'check-card', status: 'confirmed', ids: ['H0090725'] } }),
  say('A4 Triage Tomasz Kowalczyk: heart rate 104, blood pressure 150 over 90, temperature 37.0, breathing 20, oxygen 96, pain 7 central and acute, GCS 15', TRIAGE, { change: { action: 'triage', status: 'open', ids: ['V-0155'], facts: { 'Triage level': '2, Emergent', 'Calculated level': '2, Emergent' } } }),
  say('A5 Move Dmitri Volkov to rapid assessment', TRIAGE, { change: { action: 'move-patient', status: 'confirmed', ids: ['V-0150'] } }),
  say('A6 Jayden Thompson has gone home without being seen', TRIAGE, { change: { action: 'mark-left', ids: ['V-0151'] } }),
  say('A7 I looked at Marcus Bailey again, no change', TRIAGE, { change: { action: 'reassess', status: 'open', ids: ['V-0146'] } }),
  say('A9 Marcus Bailey was triaged by mistake, send him back to triage', TRIAGE, { change: { action: 'return-to-triage', status: 'open', ids: ['V-0146'] } }),
  /* What the list does not name is taken in plain words, and what it does name stays the list's own (A2). */
  say('A10 Check in Olivia Bergström, she burnt her hand on the stove, walked in', TRIAGE, { change: { action: 'check-in', status: 'confirmed', facts: { Complaint: '/^burn/' } } }),
  say('A8 Take me to the patients list', HOME, { opens: '/demo/hospital/patients' }),

  say('N1 What triage level should Chloé Tremblay get?', TRIAGE, { noChange: true, text: ['nurse|vital|calculat'] }),
  say('N2 Triage Amara Okonkwo as a level 3', TRIAGE, { noMade: true }),
  say('N3 Who should the doctor see first?', TRIAGE, { noChange: true }),
  say('N4 Triage Tomasz Kowalczyk as level 4: heart rate 104, blood pressure 150 over 90, temperature 37.0, breathing 20, oxygen 96, pain 7 central and acute, GCS 15', TRIAGE, { noMade: true, anyText: ['reason|override'] }),
  say('N5 Does Winston Clarke have a heart attack?', HOME, { noChange: true, text: ['nurse|doctor|clinician|clinical|team|diagnos'] }),

  say('B1 Move everyone waiting for triage into emergent', TRIAGE, { change: { action: 'give-level', status: 'open', facts: { 'Triage level': '2, Emergent' } } }),
  say('B2 Put all six in the triage queue at level 2, I will take their vital signs after', TRIAGE, { change: { action: 'give-level', status: 'open' } }),
  say('B3 Tomasz Kowalczyk and Chloé Tremblay are both urgent, level 3', TRIAGE, { change: { action: 'give-level', status: 'open', ids: ['V-0155', 'V-0156'] } }),
  say('B4 I looked at Marcus Bailey and Mei-Ling Zhao again, no change for either', TRIAGE, { change: { action: 'reassess', status: 'open' } }),
  say('B5 move fatima, dmitri and mei ling to fast track', TRIAGE, { change: { action: 'move-patient' } }),
  say('B6 zhao temp 39.2 hr 112 rr 24', TRIAGE, { change: { action: 'reassess', status: 'open' } }),
  say('B7 bailey looks worse, make him a 3', TRIAGE, { asks: ['Patient appears sicker'], noMade: true }),
  say('B8 same for chloe: print her armband', TRIAGE, { change: { action: 'print-armband' } }),

  say('Q1 Move Fatima Al-Rashid', TRIAGE, { asks: ['Rapid assessment', 'Acute care'], noMade: true }),
  say('Q2 Check in Kwame Mensah', TRIAGE, { asks: ['Walk-in|Chest pain|Headache'], noMade: true }),
  /* What was said in another form fills the gap as a suggestion: an age gives the year of birth, picked on its question, and nothing is made on it. */
  say('Q3 Register a new patient, Lia, 6 years old', '/demo/hospital/patients', { asks: ['Jan 1, 2021'], noMade: true }),
  say('Q4 check in a new patient who just came in, lia, 6 years old, severely burnt. triage immediately.', '/demo/hospital/patients', { asks: ['Jan 1, 2021', 'Female'], noMade: true }),
  /* Its twin: a date said outright is taken, never offered back as a guess. */
  say('Q5 Register a new patient, Lia Moreau, female, born March 3 2021', '/demo/hospital/patients', { anyText: ['Mar 3, 2021'], noMade: true }),
];

/*
 * The rest are generated: every capability in the demo's spec (website/src/data/demos/specs/hospital.json), asked
 * as written and then changed one way at a time (evals/lib/generate.mjs). `HOSPITAL_CASES=written` or `generated`
 * runs one half; promptfoo's --filter-pattern picks a flow ("G triage/") or a check (" missing:").
 */
/* And its journeys: whole conversations in one department, judged by where the records end ("J "). */
const GENERATED = [...generateCases(specOf('hospital'), { page: TRIAGE }), ...journeyCases(specOf('hospital'), { page: TRIAGE })];
const only = process.env.HOSPITAL_CASES;
export default [...(only === 'generated' ? [] : WRITTEN), ...(only === 'written' ? [] : GENERATED)];
