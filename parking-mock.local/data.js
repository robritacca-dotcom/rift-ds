// Throwaway mock data for Kestrel Valley General. Everything here is made up.

export const NOW = { label: "Now", day: "Wed 16 Dec", time: "14:20", hour: 14.33 };

// Positions are metres on the campus plane (x east, z south). w/d are the lot's footprint.
export const LOTS = [
  { id: "A", name: "Emergency", short: "A", tech: "Gated, ticket", techKind: "gated", levels: 1, rows: 4, cols: 14, x: 46, z: -6, w: 34, d: 22,
    occ: 0.97, occY: 0.88, rev: "4,180", revY: "3,760", revDelta: 11.2, issues: 2, compliance: null, booth: "Priya N.", sensing: "gates", tier: "Mid tech", counted: "Gate count", sure: "Corrected 13:40",
    curve: [[11, 0.35, 3], [19, 0.3, 3]], base: 0.45 },
  { id: "B", name: "Main visitor garage", short: "B", tech: "Gated, ticketless", techKind: "gated", levels: 4, rows: 6, cols: 18, x: -4, z: -58, w: 50, d: 34,
    occ: 0.91, occY: 0.86, rev: "11,240", revY: "11,910", revDelta: -5.6, issues: 1, compliance: null, booth: "Marcus O.", sensing: "sensors", tier: "High tech", counted: "Sensor per space", sure: "3 sensors offline",
    curve: [[12.5, 0.62, 3.2]], base: 0.2 },
  { id: "C", name: "Staff garage", short: "C", tech: "Gated, pass only", techKind: "gated", levels: 3, rows: 6, cols: 16, x: -62, z: -8, w: 40, d: 34,
    occ: 0.84, occY: 0.85, rev: "2,960", revY: "2,950", revDelta: 0.3, issues: 1, compliance: null, booth: "Unattended", sensing: "gates", tier: "Mid tech", counted: "Gate count", sure: "Drifted +6 since 07:00",
    curve: [[7.2, 0.5, 1.2], [15.1, 0.45, 1], [23, 0.35, 1]], base: 0.45 },
  { id: "D", name: "Outpatient", short: "D", tech: "Pay and display", techKind: "pnd", levels: 1, rows: 6, cols: 16, x: 0, z: 50, w: 52, d: 30,
    occ: 0.78, occY: 0.81, rev: "3,410", revY: "3,980", revDelta: -14.3, issues: 2, compliance: 0.79, booth: "Patrol: Dana K.", sensing: "estimate", tier: "Low tech", counted: "No count, estimated", sure: "70 to 85%, patrol count 13:50", range: [0.7, 0.85],
    curve: [[10, 0.45, 2], [14, 0.4, 2]], base: 0.2 },
  { id: "E", name: "Overflow", short: "E", tech: "Pay by space, open", techKind: "lpr", levels: 1, rows: 6, cols: 20, x: 70, z: 62, w: 56, d: 28,
    occ: 0.31, occY: 0.24, rev: "690", revY: "540", revDelta: 27.8, issues: 0, compliance: 0.94, booth: "Rounds: Lee M.", sensing: "sensors", tier: "High tech", counted: "Sensor per space", sure: "Matched to payments by space",
    curve: [[13, 0.25, 3]], base: 0.08 },
  { id: "F", name: "Accessible and valet", short: "F", tech: "Valet and accessible", techKind: "valet", levels: 1, rows: 2, cols: 10, x: 34, z: -40, w: 24, d: 12,
    occ: 0.7, occY: 0.75, rev: "1,120", revY: "1,060", revDelta: 5.7, issues: 0, compliance: 0.97, booth: "Valet: Ana R.", sensing: "mixed", tier: "Mid tech", counted: "Accessible by sensor, valet not counted", sure: "Valet not counted",
    curve: [[12, 0.5, 4]], base: 0.15 },
];

export const HOSPITAL = { x: 0, z: 0, blocks: [
  { x: 0, z: 0, w: 46, d: 30, h: 22 },
  { x: -10, z: -2, w: 18, d: 18, h: 40 },
  { x: 22, z: 8, w: 18, d: 14, h: 12 },
  { x: 6, z: -20, w: 26, d: 10, h: 9 },
] };

export const STATUS = (occ, closed) => closed ? "closed" : occ >= 0.95 ? "full" : occ >= 0.7 ? "busy" : "open";
export const STATUS_LABEL = { open: "Open", busy: "Busy", full: "Full", closed: "Closed", offline: "Offline" };
export const STATUS_ROLE = { open: "positive", busy: "warning", full: "error", closed: "neutral", offline: "neutral" };

export const COMPARE = ["Yesterday", "Last week", "Last year", "Typical", "Budget"];

export const MONEY = {
  revenue: { now: "23,600", cmp: "24,200", delta: -2.5 },
  net: { now: "17,950", cmp: "18,640", delta: -3.7 },
  budget: { pct: 0.96, label: "96% of today's budget" },
  forecastMonth: { now: "741,000", budget: "760,000", label: "Month end forecast" },
  topLeak: { lot: "D", amount: "1,180", why: "Cars with no ticket since 11:00. Machine 2 is offline." },
};

export const NOW_STATS = [
  { label: "Spaces free", value: "312", delta: "-48", good: false, sub: "counted lots, plus ~40 est. in D" },
  { label: "Occupancy", value: "83%", delta: "+4 pts", good: null, sub: "campus" },
  { label: "Exit queue", value: "6 min", delta: "+4 min", good: false, sub: "Lot B north" },
  { label: "Turned away", value: "41", delta: "+29", good: false, sub: "Lot A full" },
  { label: "Gates online", value: "17/18", delta: "-1", good: false, sub: "B north exit" },
  { label: "Compliance", value: "88%", delta: "-6 pts", good: false, sub: "D and E" },
];

export const DAY_SUMMARY = "A busier day than yesterday: the ER lot has been full since 11:40 and 41 cars were turned away. Revenue is 2.5% behind because Lot D's pay machine 2 went offline at 11:05 and compliance there fell to 79%. Garage B's north exit gate is down, with a 6 minute queue. Snow from 15:00 will slow exits.";

export const ANOMALIES = [
  { id: "an1", kind: "Anomaly", title: "Paid tickets falling in Lot D", lot: "D", sure: 0.86, sev: "error",
    detail: "Occupancy is normal, but tickets sold are 38% below a typical Wednesday since 11:05.", action: "Send an officer" },
  { id: "an2", kind: "Anomaly", title: "Barrier raised with no payment", lot: "B", sure: 0.71, sev: "warning",
    detail: "14 raises at the north exit with no transaction since 12:30.", action: "Review the gate log" },
  { id: "an3", kind: "Anomaly", title: "Passes oversold in Lot C", lot: "C", sure: 0.64, sev: "warning",
    detail: "Clinic days put 104% of C's pass spaces in use by 07:30.", action: "Pause new passes" },
];

export const ISSUES = [
  { id: "is1", kind: "Gate down", title: "North exit gate down", lot: "B", where: "Gate 2, north exit, Lot B", age: "14 min", sev: "error", x: -4, z: -40 },
  { id: "is2", kind: "Lot full", title: "Emergency lot full", lot: "A", where: "Lot A, all spaces", age: "2 h 40 min", sev: "error", x: 46, z: -6 },
  { id: "an1", kind: "Anomaly", title: "Paid tickets falling", lot: "D", where: "Lot D, pay machine 2", age: "3 h 15 min", sev: "warning", x: 14, z: 50 },
  { id: "is3", kind: "Payment", title: "Card reader declining", lot: "A", where: "Exit lane, Lot A", age: "22 min", sev: "warning", x: 60, z: -6 },
  { id: "is4", kind: "Intercom", title: "Lost ticket call", lot: "B", where: "Pay station 3, Level 2", age: "4 min", sev: "info", x: -20, z: -58 },
  { id: "is5", kind: "Blocked space", title: "Accessible space blocked", lot: "D", where: "Row A, space 4", age: "35 min", sev: "warning", x: -18, z: 42 },
  { id: "is6", kind: "Lost ticket", title: "Lost ticket at exit", lot: "C", where: "Exit lane, Lot C", age: "8 min", sev: "info", x: -42, z: -8 },
];

export const ISSUE_KINDS = ["All", "Anomaly", "Lot full", "Gate down", "Payment", "Lost ticket", "Intercom", "Blocked space"];

export const GATE_ISSUE = {
  title: "North exit gate down",
  where: "Gate 2, north exit, Lot B",
  figures: [
    { value: "6 min", label: "Exit queue", tone: "error" },
    { value: "14 min", label: "Down for" },
    { value: "High", label: "Risk at 15:00", tone: "error" },
  ],
  what: "The barrier arm at Gate 2 stopped responding at 14:06 and is stuck down. Exits are routed to Gate 1, which is handling twice its usual flow. The last fault on this gate was 9 days ago. Snow from 15:00 and the shift change will double exits within the hour.",
  impact: { title: "Exit queue reaches Kestrel Road by 15:00", sub: "Garage B, north exit; ER drop-offs share the road" },
  deadline: "Before the 15:00 shift change",
  actions: [
    { icon: "build", title: "Send a technician", detail: "Jonah T. is 4 minutes away at Lot C and certified for this barrier model.", button: "Send Jonah" },
    { icon: "signpost", title: "Point B's exit signs to Gate 1 and 3", detail: "Drivers on Levels 1 and 2 take the south ramp to Gate 3, which is quiet.", button: "Update signs" },
    { icon: "lock_open", title: "Let exits through free until it's fixed", detail: "About 30 exits, roughly 180 in fees, in exchange for no queue onto the road.", button: "Open Gate 1" },
  ],
};

export const PEOPLE = [
  { name: "Priya N.", role: "Attendant", place: "Lot A booth", until: "15:00", kind: "attendant", lot: "A" },
  { name: "Marcus O.", role: "Attendant", place: "Lot B, Gate 1", until: "15:00", kind: "attendant", lot: "B" },
  { name: "Jonah T.", role: "Technician", place: "Lot C, Level 1", until: "18:00", kind: "tech", lot: "C" },
  { name: "Dana K.", role: "Enforcement", place: "Lot D rounds", until: "16:00", kind: "enforce", lot: "D" },
  { name: "Sam W.", role: "Security", place: "East rounds", until: "22:00", kind: "security", lot: "E" },
  { name: "Ana R.", role: "Valet", place: "Lot F stand", until: "17:00", kind: "attendant", lot: "F" },
];

export const COVERAGE_GAP = "Lot C booth unstaffed 15:00 to 19:00";

// Revenue by hour, today so far against yesterday (in hundreds).
export const REV_HOURS = {
  today: [2, 1, 1, 1, 2, 4, 9, 16, 22, 26, 29, 31, 30, 27, 18],
  yday: [2, 1, 1, 1, 2, 4, 10, 17, 21, 25, 28, 30, 31, 29, 27, 24, 21, 17, 14, 11, 8, 6, 4, 3],
};

export const LEAKS = [
  { lot: "D", total: 1180, parts: { "No ticket": 760, "Overstay": 290, "Machine offline": 130 } },
  { lot: "B", total: 640, parts: { "Raised, no payment": 520, "Lost ticket": 120 } },
  { lot: "E", total: 310, parts: { "Unpaid space": 310 } },
  { lot: "A", total: 120, parts: { "Lost ticket": 70, "Cash short": 50 } },
  { lot: "C", total: 90, parts: { "Wrong lot pass": 90 } },
  { lot: "F", total: 20, parts: { "Overstay": 20 } },
];

export const CITATIONS = {
  today: 63, cmp: 48,
  byKind: [["No ticket", 27], ["Expired display", 14], ["Unpaid space", 9], ["Accessible, no badge", 5], ["Wrong lot pass", 5], ["Fire lane", 3]],
  status: [["Issued", 412], ["Paid", 1240], ["Appealed", 96], ["Cancelled", 61], ["In collections", 148]],
  officers: [["Dana K.", 31, "Lot D"], ["Lee M.", 32, "Lots A, E, F"]],
};

export const COMPLIANCE = [
  { lot: "D", now: 0.79, cmp: 0.89 },
  { lot: "E", now: 0.94, cmp: 0.95 },
  { lot: "F", now: 0.97, cmp: 0.96 },
];

export const PATROL = [
  { lot: "D", last: "6 min ago", next: "14:45" },
  { lot: "F", last: "31 min ago", next: "15:00" },
  { lot: "E", last: "1 h 10 min ago", next: "15:30" },
];

// A lot's occupancy at an hour, from its humps. Used for the day replay.
export function occAt(lot, h) {
  let v = lot.base;
  for (const [mu, amp, sd] of lot.curve) v += amp * Math.exp(-((h - mu) ** 2) / (2 * sd * sd));
  return Math.max(0.03, Math.min(1, v));
}
