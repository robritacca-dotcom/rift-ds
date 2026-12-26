/**
 * The family demo's ledger: one fictional Ontario household, the Bennetts of
 * Guelph. The app is their bank (Rift, where the family account and the
 * children's accounts are held) and it also shows every account they keep at
 * four other institutions. Seeded, so the server and the browser read the same
 * rows.
 *
 * Nothing here is a typed total. An account starts from its opening balance on
 * LEDGER_START and every later figure is worked out from its transactions: a
 * balance, a month's spending, what a card owes, what moved between two
 * accounts. A transfer is two rows that share a `transfer` id and sum to zero,
 * so money never appears or vanishes inside the household. An investment
 * account is its holdings at their prices plus its cash.
 *
 * A ledger is a value (`Ledger`: accounts, transactions, holdings), and every
 * figure is a function of one. Connecting an account, removing one and merging
 * two that are the same account each return a new ledger, and every total is
 * worked out again from the rows it holds, so nothing else is rewritten.
 *
 * Money is whole cents here, and a decimal string (`money`) wherever it leaves.
 * No JSX, so a route can import it.
 */

/** The ledger's "today": every date is worked out back from here. */
export const FAMILY_TODAY = '2026-12-15';
/** The first day the ledger holds transactions for. */
export const LEDGER_START = '2026-09-01';

export type MemberId = 'vanessa' | 'kurt' | 'mia' | 'mark';

/** What a member does for pay, where they have a job. Amounts in cents. */
export interface Job {
  employer: string;
  title: string;
  /** The year they started. */
  since: number;
  /** Their pay before tax, a year. */
  salary: number;
  /** What reaches their account each pay. */
  netPay: number;
  schedule: string;
}

export interface Member {
  id: MemberId;
  name: string;
  role: 'parent' | 'child';
  /** Their age on FAMILY_TODAY. */
  age: number;
  /** A child old enough to sign in and see their own accounts. */
  signsIn: boolean;
  job?: Job;
  /** What a child does about money, in a line, where there is no job to name. */
  note?: string;
}

export const MEMBERS: readonly Member[] = [
  { id: 'vanessa', name: 'Vanessa Bennett', role: 'parent', age: 41, signsIn: true, job: { employer: 'Wellington Precision', title: 'Production planner', since: 2017, salary: 7_800_000, netPay: 226_240, schedule: 'Every second Friday' } },
  { id: 'kurt', name: 'Kurt Bennett', role: 'parent', age: 39, signsIn: true, job: { employer: 'Speedvale Dental Group', title: 'Dental hygienist', since: 2021, salary: 5_400_000, netPay: 164_050, schedule: 'Every second Friday' } },
  { id: 'mia', name: 'Mia Bennett', role: 'child', age: 13, signsIn: true, note: 'Gets $15 every Friday, and babysits for a neighbour now and then.' },
  { id: 'mark', name: 'Mark Bennett', role: 'child', age: 8, signsIn: false, note: 'Too young for an account of his own. His RESP is held by his parents.' },
];

export type InstitutionId = 'hearth' | 'rbc' | 'td' | 'wealthsimple' | 'tangerine' | 'scotiabank' | 'bmo' | 'cibc' | 'nbc' | 'desjardins' | 'eqbank';

/** Where the money is held: Rift, which is this app, and the Canadian banks the family has connected or could. The banks are real names shown as data; every account, number and balance at them is invented. */
export const INSTITUTIONS: Readonly<Record<InstitutionId, { name: string; kind: 'this bank' | 'bank' | 'online bank' | 'brokerage'; status: 'connected' | 'needs sign-in' | 'not connected'; members: readonly MemberId[] }>> = {
  /* The app itself: accounts held here need no connection, and a card issued here is one the app can hold to a limit. */
  hearth: { name: 'Rift', kind: 'this bank', status: 'connected', members: ['vanessa', 'kurt', 'mia'] },
  rbc: { name: 'RBC Royal Bank', kind: 'bank', status: 'connected', members: ['vanessa', 'kurt'] },
  td: { name: 'TD Canada Trust', kind: 'bank', status: 'connected', members: ['kurt'] },
  wealthsimple: { name: 'Wealthsimple', kind: 'brokerage', status: 'connected', members: ['vanessa', 'kurt'] },
  tangerine: { name: 'Tangerine', kind: 'online bank', status: 'needs sign-in', members: ['vanessa'] },
  scotiabank: { name: 'Scotiabank', kind: 'bank', status: 'not connected', members: [] },
  bmo: { name: 'BMO', kind: 'bank', status: 'not connected', members: [] },
  cibc: { name: 'CIBC', kind: 'bank', status: 'not connected', members: [] },
  nbc: { name: 'National Bank', kind: 'bank', status: 'not connected', members: [] },
  desjardins: { name: 'Desjardins', kind: 'bank', status: 'not connected', members: [] },
  eqbank: { name: 'EQ Bank', kind: 'online bank', status: 'not connected', members: [] },
};

export type AccountKind = 'chequing' | 'savings' | 'credit card' | 'mortgage' | 'loan' | 'RRSP' | 'TFSA' | 'RESP';

/** What a parent has set on a child's card. */
export interface Guardrails {
  /** The most the card spends in a day, in cents. */
  dailyLimit: number;
  /** The most it spends in a calendar month, in cents. */
  monthlyLimit: number;
  /** The most it takes from a bank machine in a day, in cents. */
  atmLimit: number;
  /** Kinds of purchase the card refuses. */
  blocked: readonly SpendCategory[];
  /** Whether it works online and in apps. */
  online: boolean;
  /** Locked by a parent: every purchase is refused until it is unlocked. */
  locked: boolean;
}

export interface Account {
  id: string;
  name: string;
  institution: InstitutionId;
  kind: AccountKind;
  /** The last four digits, where it has a number a person would know it by. */
  last4?: string;
  /** Whose money it is. Two owners is a joint account; an RESP's owners are its subscribers. */
  owners: readonly MemberId[];
  /** The child an RESP is for. */
  beneficiary?: MemberId;
  /** Its balance, or its cash for an investment account, at the start of LEDGER_START, in cents. What is owed is negative. */
  opening: number;
  /** A card's limit, in cents. */
  limit?: number;
  /** A debt's yearly rate, as a percentage. */
  rate?: number;
  /** The day a mortgage's term ends. */
  renews?: string;
  guardrails?: Guardrails;
}

const cents = (dollars: number) => Math.round(dollars * 100);
const PARENTS: readonly MemberId[] = ['vanessa', 'kurt'];

export const ACCOUNTS: readonly Account[] = [
  { id: 'family', name: 'Family Account', institution: 'hearth', kind: 'chequing', last4: '0042', owners: PARENTS, opening: cents(1840.75) },
  { id: 'mia-chequing', name: 'Youth Account', institution: 'hearth', kind: 'chequing', last4: '9012', owners: ['mia'], opening: cents(142.6), guardrails: { dailyLimit: cents(40), monthlyLimit: cents(200), atmLimit: cents(20), blocked: ['Games and apps'], online: true, locked: false } },
  { id: 'mia-savings', name: 'Youth Savings', institution: 'hearth', kind: 'savings', last4: '9020', owners: ['mia'], opening: cents(431.2), rate: 2.25 },
  { id: 'vanessa-chequing', name: 'Everyday Chequing', institution: 'rbc', kind: 'chequing', last4: '4127', owners: ['vanessa'], opening: cents(3410.55) },
  { id: 'vanessa-visa', name: 'Cash Back Visa', institution: 'rbc', kind: 'credit card', last4: '8830', owners: ['vanessa'], opening: cents(-1184.2), limit: cents(12000), rate: 20.99 },
  { id: 'joint-chequing', name: 'Joint Chequing', institution: 'rbc', kind: 'chequing', last4: '7754', owners: PARENTS, opening: cents(4266.31) },
  { id: 'mortgage', name: 'Mortgage', institution: 'rbc', kind: 'mortgage', owners: PARENTS, opening: cents(-415372.18), rate: 4.89, renews: '2028-06-01' },
  { id: 'kurt-chequing', name: 'Chequing', institution: 'td', kind: 'chequing', last4: '2291', owners: ['kurt'], opening: cents(2204.9) },
  { id: 'kurt-mastercard', name: 'Rewards Mastercard', institution: 'td', kind: 'credit card', last4: '5507', owners: ['kurt'], opening: cents(-962.44), limit: cents(8000), rate: 20.99 },
  { id: 'car-loan', name: 'Auto Loan', institution: 'td', kind: 'loan', owners: PARENTS, opening: cents(-12470.25), rate: 6.4 },
  { id: 'kurt-rrsp', name: 'RRSP', institution: 'td', kind: 'RRSP', owners: ['kurt'], opening: cents(212.4) },
  { id: 'joint-savings', name: 'High-Interest Savings', institution: 'tangerine', kind: 'savings', last4: '3310', owners: PARENTS, opening: cents(13480), rate: 3.1 },
  { id: 'vanessa-rrsp', name: 'RRSP', institution: 'wealthsimple', kind: 'RRSP', owners: ['vanessa'], opening: cents(184.12) },
  { id: 'vanessa-tfsa', name: 'TFSA', institution: 'wealthsimple', kind: 'TFSA', owners: ['vanessa'], opening: cents(96.3) },
  { id: 'kurt-tfsa', name: 'TFSA', institution: 'wealthsimple', kind: 'TFSA', owners: ['kurt'], opening: cents(40.18) },
  { id: 'mia-resp', name: 'RESP for Mia', institution: 'wealthsimple', kind: 'RESP', owners: PARENTS, beneficiary: 'mia', opening: cents(120.44) },
  { id: 'mark-resp', name: 'RESP for Mark', institution: 'wealthsimple', kind: 'RESP', owners: PARENTS, beneficiary: 'mark', opening: cents(88.02) },
];

/** What signing in to a bank finds there for Vanessa: accounts the family holds and has not connected yet. Amounts in cents. */
export const CONNECTABLE: readonly { id: string; institution: InstitutionId; name: string; kind: AccountKind; last4: string; balance: number; limit?: number; rate?: number }[] = [
  { id: 'scotia-visa', institution: 'scotiabank', name: 'Momentum Visa', kind: 'credit card', last4: '4417', balance: cents(-1284.1), limit: cents(6000), rate: 20.99 },
  { id: 'scotia-savings', institution: 'scotiabank', name: 'Savings Accelerator', kind: 'savings', last4: '6038', balance: cents(6420), rate: 2.6 },
  { id: 'eq-savings', institution: 'eqbank', name: 'Personal Account', kind: 'savings', last4: '1175', balance: cents(8150.25), rate: 3.5 },
  { id: 'bmo-chequing', institution: 'bmo', name: 'Performance Chequing', kind: 'chequing', last4: '2260', balance: cents(1930.44) },
  { id: 'cibc-visa', institution: 'cibc', name: 'Dividend Visa', kind: 'credit card', last4: '7791', balance: cents(-642.18), limit: cents(5000), rate: 20.99 },
  { id: 'nbc-savings', institution: 'nbc', name: 'High Interest Savings', kind: 'savings', last4: '3382', balance: cents(2710.6), rate: 2.4 },
  { id: 'desjardins-chequing', institution: 'desjardins', name: 'Chequing', kind: 'chequing', last4: '9054', balance: cents(884.92) },
  { id: 'tangerine-chequing', institution: 'tangerine', name: 'Chequing', kind: 'chequing', last4: '3327', balance: cents(1206.4) },
  { id: 'rbc-savings', institution: 'rbc', name: 'High Interest eSavings', kind: 'savings', last4: '4190', balance: cents(3340) },
];

export const memberById = (id: string) => MEMBERS.find((member) => member.id === id);

/** A house that sold near the family's, as a listings feed reports it. Invented, like the street names. */
export interface HomeSale {
  id: string;
  address: string;
  sold: string;
  /** What it sold for, in cents. */
  price: number;
  /** Its floor area, in square feet. */
  area: number;
  bedrooms: number;
  bathrooms: number;
  /** How far it is from the family's home, in kilometres. */
  distance: number;
}

/** The detached houses that sold within a kilometre and a half in the last six months: what the home's value is estimated from. */
export const HOME_SALES: readonly HomeSale[] = [
  { id: 'sale-1', address: '22 Larkspur Crescent', sold: '2026-11-28', price: cents(801000), area: 1890, bedrooms: 4, bathrooms: 2.5, distance: 0.1 },
  { id: 'sale-2', address: '7 Foxglove Court', sold: '2026-11-12', price: cents(742500), area: 1720, bedrooms: 3, bathrooms: 2.5, distance: 0.3 },
  { id: 'sale-3', address: '131 Wren Hollow Drive', sold: '2026-10-30', price: cents(835000), area: 1985, bedrooms: 4, bathrooms: 3, distance: 0.6 },
  { id: 'sale-4', address: '58 Tamarack Trail', sold: '2026-10-09', price: cents(768000), area: 1810, bedrooms: 3, bathrooms: 2.5, distance: 0.4 },
  { id: 'sale-5', address: '9 Larkspur Crescent', sold: '2026-09-18', price: cents(779900), area: 1840, bedrooms: 3, bathrooms: 2.5, distance: 0.1 },
  { id: 'sale-6', address: '204 Millrace Road', sold: '2026-08-27', price: cents(712000), area: 1640, bedrooms: 3, bathrooms: 2, distance: 1.1 },
  { id: 'sale-7', address: '40 Foxglove Court', sold: '2026-08-05', price: cents(826000), area: 1930, bedrooms: 4, bathrooms: 2.5, distance: 0.3 },
  { id: 'sale-8', address: '17 Orchard Gate', sold: '2026-07-14', price: cents(757000), area: 1760, bedrooms: 3, bathrooms: 2.5, distance: 0.9 },
];

/** The floor area the estimate prices, in square feet. */
const HOME_AREA = 1840;
/** What a house's sale works out to a square foot, in cents. */
export const perSquareFoot = (sale: Pick<HomeSale, 'price' | 'area'>) => Math.round(sale.price / sale.area);
/**
 * What a home of an area is worth by its neighbours' sales: the middle price a
 * square foot of them, times its own area, to the nearest thousand dollars,
 * with the range the middle half of the sales gives. Cents.
 */
export function estimateFromSales(sales: readonly HomeSale[], area: number) {
  const rates = sales.map(perSquareFoot).sort((a, b) => a - b);
  const at = (share: number) => {
    const place = (rates.length - 1) * share;
    return rates[Math.floor(place)] + (rates[Math.ceil(place)] - rates[Math.floor(place)]) * (place - Math.floor(place));
  };
  const round = (rate: number) => Math.round((rate * area) / 100_000) * 100_000;
  return { value: round(at(0.5)), low: round(at(0.25)), high: round(at(0.75)), rate: Math.round(at(0.5)) };
}

/** The home, the one thing they own that no institution holds: its value is worked out from what sold nearby (HOME_SALES). Everything about it is invented. */
export const HOME = {
  name: 'Home, Guelph',
  address: '14 Larkspur Crescent, Guelph, Ontario',
  kind: 'Detached, two storeys',
  built: 2004,
  bedrooms: 3,
  bathrooms: 2.5,
  area: HOME_AREA,
  lot: '36 by 110 feet',
  value: estimateFromSales(HOME_SALES, HOME_AREA).value,
  bought: '2019-06-01',
  paid: cents(645000),
  downPayment: cents(129000),
  /** The year's property tax, as the City of Guelph's 2026 bill has it. */
  propertyTax: cents(4944),
};

/**
 * What one member may do with an account. A parent controls what they own and
 * what their children own, and sees their partner's own accounts without being
 * able to change them. A child sees what is theirs and nothing else.
 */
export function accessOf(account: Pick<Account, 'owners' | 'beneficiary'>, viewer: MemberId): 'control' | 'view' | 'none' {
  const who = memberById(viewer)!;
  const owned = account.owners.includes(viewer);
  if (who.role === 'child') return owned || account.beneficiary === viewer ? 'view' : 'none';
  if (owned) return 'control';
  return account.owners.every((owner) => memberById(owner)!.role === 'child') ? 'control' : 'view';
}

/* ============================================
   Holdings
   ============================================ */

export interface Fund {
  symbol: string;
  name: string;
  /** A unit's price on FAMILY_TODAY, in cents. */
  price: number;
  /** Its yearly fee, as a percentage. */
  fee: number;
}

/** The funds the brokerages offer: invented, in the usual shapes. */
export const FUNDS: readonly Fund[] = [
  { symbol: 'WGRO', name: 'Growth Portfolio', price: cents(31.42), fee: 0.2 },
  { symbol: 'WBAL', name: 'Balanced Portfolio', price: cents(27.18), fee: 0.2 },
  { symbol: 'WUSA', name: 'US Equity Index Fund', price: cents(58.9), fee: 0.09 },
  { symbol: 'WCAN', name: 'Canadian Equity Index Fund', price: cents(41.05), fee: 0.06 },
  { symbol: 'WBND', name: 'Canadian Bond Index Fund', price: cents(13.76), fee: 0.09 },
  { symbol: 'ATGT', name: 'Target 2050 Fund', price: cents(18.33), fee: 0.85 },
];

export interface Holding {
  id: string;
  account: string;
  symbol: string;
  units: number;
  /** What the units cost to buy, in cents. */
  cost: number;
}

export const HOLDINGS: readonly Holding[] = [
  { id: 'vanessa-rrsp-wgro', account: 'vanessa-rrsp', symbol: 'WGRO', units: 4300, cost: cents(98420) },
  { id: 'vanessa-rrsp-wusa', account: 'vanessa-rrsp', symbol: 'WUSA', units: 1050, cost: cents(41180) },
  { id: 'vanessa-rrsp-wbnd', account: 'vanessa-rrsp', symbol: 'WBND', units: 1320, cost: cents(18940) },
  { id: 'vanessa-tfsa-wgro', account: 'vanessa-tfsa', symbol: 'WGRO', units: 1650, cost: cents(40260) },
  { id: 'vanessa-tfsa-wcan', account: 'vanessa-tfsa', symbol: 'WCAN', units: 640, cost: cents(21730) },
  { id: 'kurt-rrsp-atgt', account: 'kurt-rrsp', symbol: 'ATGT', units: 7740, cost: cents(112600) },
  { id: 'kurt-tfsa-wbal', account: 'kurt-tfsa', symbol: 'WBAL', units: 2240, cost: cents(52310) },
  { id: 'mia-resp-wbal', account: 'mia-resp', symbol: 'WBAL', units: 1300, cost: cents(28150) },
  { id: 'mia-resp-wbnd', account: 'mia-resp', symbol: 'WBND', units: 1070, cost: cents(14980) },
  { id: 'mark-resp-wgro', account: 'mark-resp', symbol: 'WGRO', units: 760, cost: cents(19870) },
];

export const fundBySymbol = (symbol: string) => FUNDS.find((fund) => fund.symbol === symbol);
/** What a holding is worth on FAMILY_TODAY, in cents. */
export const holdingValue = (holding: Pick<Holding, 'units' | 'symbol'>) => Math.round(holding.units * fundBySymbol(holding.symbol)!.price);

/* ============================================
   Transactions
   ============================================ */

export const SPEND_CATEGORIES = ['Housing', 'Utilities', 'Insurance', 'Groceries', 'Eating out', 'Transport', 'Kids', 'Subscriptions', 'Phone and internet', 'Shopping', 'Health', 'Games and apps', 'Fun'] as const;
export type SpendCategory = (typeof SPEND_CATEGORIES)[number];
export type Category = SpendCategory | 'Income' | 'Transfer' | 'Savings and investing' | 'Debt payment' | 'Interest';

export interface Transaction {
  id: string;
  date: string;
  account: string;
  /** Who was paid, or who paid. */
  payee: string;
  category: Category;
  /** In cents: money in is positive, money out negative. */
  amount: number;
  method: 'Card' | 'Debit' | 'Pre-authorized' | 'Payroll' | 'Transfer' | 'e-Transfer' | 'PayPal' | 'Wire' | 'Deposit' | 'Interest';
  /** The other half of a move between two of the household's accounts shares this id. */
  transfer?: string;
  /** The recurring charge it is one payment of. */
  recurring?: string;
}

/** A charge that comes back on a schedule, and what is worth a second look about it. */
export interface Recurring {
  id: string;
  payee: string;
  category: SpendCategory;
  account: string;
  /** What it charges now, in cents, as a positive amount. */
  amount: number;
  cadence: 'Monthly' | 'Yearly';
  /** The day of the month it is taken. */
  day: number;
  /** Why it may be money leaking, in a line; none for one that is plainly wanted. */
  flag?: { kind: 'price went up' | 'duplicate' | 'forgotten trial' | 'not used'; note: string };
}

/* A seeded generator, so every run draws the same ledger. */
function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let next = Math.imul(state ^ (state >>> 15), 1 | state);
    next = (next + Math.imul(next ^ (next >>> 7), 61 | next)) ^ next;
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY_MS = 86_400_000;
const dayOf = (date: string) => Date.parse(`${date}T00:00:00Z`);
const dateOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/* The fixed monthly bills: day, account, payee, category, dollars. */
const BILLS: readonly [id: string, day: number, account: string, payee: string, category: SpendCategory, dollars: number, flag?: Recurring['flag']][] = [
  ['property-tax', 15, 'joint-chequing', 'City of Guelph property tax', 'Housing', 412],
  ['internet', 5, 'joint-chequing', 'Bell Internet', 'Phone and internet', 85],
  ['insurance', 3, 'joint-chequing', 'Co-operators home and auto', 'Insurance', 330.4],
  ['after-school', 1, 'joint-chequing', 'YMCA After School', 'Kids', 420],
  ['phones', 9, 'vanessa-visa', 'Rogers Wireless', 'Phone and internet', 145],
  ['spotify', 8, 'vanessa-visa', 'Spotify Family', 'Subscriptions', 19.99, { kind: 'duplicate', note: 'Apple Music Family is also paid each month, on Kurt’s Mastercard.' }],
  ['gym', 1, 'vanessa-visa', 'GoodLife Fitness', 'Health', 59.99, { kind: 'not used', note: 'Charged every month. Nothing else in the ledger suggests a visit since September.' }],
  ['icloud-vanessa', 22, 'vanessa-visa', 'Apple iCloud+', 'Subscriptions', 3.99],
  ['apple-music', 11, 'kurt-mastercard', 'Apple Music Family', 'Subscriptions', 16.99, { kind: 'duplicate', note: 'Spotify Family is also paid each month, on Vanessa’s Visa.' }],
  ['disney', 19, 'kurt-mastercard', 'Disney+', 'Subscriptions', 13.99],
  ['prime', 16, 'kurt-mastercard', 'Amazon Prime', 'Subscriptions', 9.99],
  ['icloud-kurt', 2, 'kurt-mastercard', 'Apple iCloud+', 'Subscriptions', 3.99],
];

/* What each card and account spends beyond its bills: payee, category, the usual amount in dollars, and how many times a month. */
const HABITS: Readonly<Record<string, readonly [payee: string, category: SpendCategory, dollars: number, perMonth: number][]>> = {
  'vanessa-visa': [['Petro-Canada', 'Transport', 68, 2.4], ['Canadian Tire', 'Shopping', 54, 1.2], ['The Wooly Pub', 'Eating out', 62, 1.6], ['Amazon.ca', 'Shopping', 41, 2], ['LCBO', 'Fun', 38, 1.3], ['Home Depot', 'Housing', 87, 0.8]],
  'kurt-mastercard': [['Zehrs', 'Groceries', 142, 4.2], ['Shoppers Drug Mart', 'Health', 31, 2], ['Old Navy', 'Kids', 58, 0.8], ['Swiss Chalet', 'Eating out', 54, 1.4], ['Esso', 'Transport', 61, 1.6], ['Cineplex', 'Fun', 46, 0.6]],
  'joint-chequing': [['Costco Wholesale', 'Groceries', 236, 2]],
  'mia-chequing': [['Tim Hortons', 'Eating out', 4.6, 5], ['Dollarama', 'Shopping', 7.5, 1.6], ['Cineplex', 'Fun', 14.5, 0.7], ['Shoppers Drug Mart', 'Shopping', 11, 0.8]],
};

const seedAccount = (id: string) => ACCOUNTS.find((account) => account.id === id);

function buildLedger() {
  const random = mulberry32(20261215);
  const rows: Omit<Transaction, 'id'>[] = [];
  const [start, end] = [dayOf(LEDGER_START), dayOf(FAMILY_TODAY)];
  const add = (row: Omit<Transaction, 'id'>) => rows.push(row);
  let moves = 0;
  /* One move between two of the household's accounts: two rows, one id, summing to zero. */
  const move = (date: string, from: string, to: string, amount: number, category: Category, method: Transaction['method'] = 'Transfer') => {
    const transfer = `move-${++moves}`;
    const [source, target] = [seedAccount(from)!, seedAccount(to)!];
    add({ date, account: from, payee: `To ${memberName(target)}${target.name}`, category, amount: -amount, method, transfer });
    add({ date, account: to, payee: `From ${memberName(source)}${source.name}`, category, amount, method, transfer });
  };
  const owed: Record<string, number> = { 'vanessa-visa': -seedAccount('vanessa-visa')!.opening, 'kurt-mastercard': -seedAccount('kurt-mastercard')!.opening };
  const charge = (date: string, account: string, payee: string, category: SpendCategory, amount: number, recurring?: string) => {
    const card = account in owed;
    if (card) owed[account] += amount;
    add({ date, account, payee, category, amount: -amount, method: recurring ? (card ? 'Card' : 'Pre-authorized') : card || account === 'mia-chequing' ? 'Card' : 'Debit', ...(recurring ? { recurring } : {}) });
  };
  let mortgage = -seedAccount('mortgage')!.opening;
  let carLoan = -seedAccount('car-loan')!.opening;
  let savings = seedAccount('joint-savings')!.opening;

  for (let ms = start; ms <= end; ms += DAY_MS) {
    const date = dateOf(ms);
    const day = new Date(ms).getUTCDate();
    const month = new Date(ms).getUTCMonth();
    const weekday = new Date(ms).getUTCDay();
    const fortnight = Math.floor((ms - start) / DAY_MS / 7);

    /* Pay, every second Friday, each parent on their own week; most of it goes to the joint account the next day. */
    if (weekday === 5 && fortnight % 2 === 0) add({ date, account: 'vanessa-chequing', payee: 'Wellington Precision payroll', category: 'Income', amount: cents(2262.4), method: 'Payroll' });
    if (weekday === 5 && fortnight % 2 === 1) add({ date, account: 'kurt-chequing', payee: 'Speedvale Dental Group payroll', category: 'Income', amount: cents(1640.5), method: 'Payroll' });
    if (weekday === 6 && fortnight % 2 === 0) move(date, 'vanessa-chequing', 'joint-chequing', cents(1500), 'Transfer');
    if (weekday === 6 && fortnight % 2 === 1) move(date, 'kurt-chequing', 'joint-chequing', cents(1050), 'Transfer');
    if (day === 20) add({ date, account: 'joint-chequing', payee: 'Canada Child Benefit', category: 'Income', amount: cents(385.16), method: 'Deposit' });

    /* The mortgage and the car loan: the payment leaves the joint account, and what is not interest comes off what is owed. */
    if (day === 1) {
      const interest = Math.round((mortgage * 0.0489) / 12);
      const payment = cents(2587.4);
      add({ date, account: 'joint-chequing', payee: 'RBC mortgage payment', category: 'Housing', amount: -payment, method: 'Pre-authorized', recurring: 'mortgage' });
      add({ date, account: 'mortgage', payee: 'Payment received', category: 'Debt payment', amount: payment, method: 'Pre-authorized' });
      add({ date, account: 'mortgage', payee: 'Interest charged', category: 'Interest', amount: -interest, method: 'Interest' });
      mortgage -= payment - interest;
    }
    if (day === 20) {
      const interest = Math.round((carLoan * 0.064) / 12);
      const payment = cents(386.2);
      add({ date, account: 'joint-chequing', payee: 'TD auto loan payment', category: 'Transport', amount: -payment, method: 'Pre-authorized', recurring: 'car-loan' });
      add({ date, account: 'car-loan', payee: 'Payment received', category: 'Debt payment', amount: payment, method: 'Pre-authorized' });
      add({ date, account: 'car-loan', payee: 'Interest charged', category: 'Interest', amount: -interest, method: 'Interest' });
      carLoan -= payment - interest;
    }

    /* Power and gas move with the season. Netflix went up in November. A meditation app's free trial became a year's charge in October. */
    if (day === 12) charge(date, 'joint-chequing', 'Alectra Utilities', 'Utilities', cents([118.4, 109.75, 121.3, 136.9][month - 8] ?? 120), 'hydro');
    if (day === 18) charge(date, 'joint-chequing', 'Enbridge Gas', 'Utilities', cents([41.2, 68.55, 112.8, 148.6][month - 8] ?? 90), 'gas');
    if (day === 14) charge(date, 'vanessa-visa', 'Netflix', 'Subscriptions', cents(month >= 10 ? 23.99 : 20.99), 'netflix');
    if (date === '2026-10-03') charge(date, 'kurt-mastercard', 'Calm', 'Subscriptions', cents(79.99), 'calm');
    for (const [id, billDay, account, payee, category, dollars] of BILLS) if (day === billDay) charge(date, account, payee, category, cents(dollars), id);

    /* What is put away each month: the emergency fund, both RESPs, an RRSP and a TFSA. */
    if (day === 2) {
      move(date, 'joint-chequing', 'joint-savings', cents(300), 'Savings and investing');
      move(date, 'joint-chequing', 'mia-resp', cents(208.33), 'Savings and investing');
      move(date, 'joint-chequing', 'mark-resp', cents(156.25), 'Savings and investing');
      savings += cents(300);
    }
    if (day === 6) move(date, 'vanessa-chequing', 'vanessa-rrsp', cents(250), 'Savings and investing');
    if (day === 7) move(date, 'kurt-chequing', 'kurt-tfsa', cents(150), 'Savings and investing');
    if (day === 28) move(date, 'mia-chequing', 'mia-savings', cents(20), 'Savings and investing');

    /* Mia's allowance, every Friday, and the odd babysitting job paid by e-Transfer. */
    if (day === 4) move(date, 'joint-chequing', 'family', cents(200), 'Transfer');
    if (weekday === 5) move(date, 'family', 'mia-chequing', cents(15), 'Kids');
    /* The family account's own comings and goings: a grandparent's gift by wire, a marketplace sale paid through PayPal, the hockey fees sent by e-Transfer. */
    if (date === '2026-09-19') add({ date, account: 'family', payee: 'Guelph Minor Hockey (Mark, fall season)', category: 'Kids', amount: -cents(385), method: 'e-Transfer' });
    if (date === '2026-10-24') add({ date, account: 'family', payee: 'PayPal: bike sold on Marketplace', category: 'Income', amount: cents(140), method: 'PayPal' });
    if (date === '2026-11-06') add({ date, account: 'family', payee: 'R. Bennett (wire from Halifax, for the children)', category: 'Income', amount: cents(1200), method: 'Wire' });
    if (date === '2026-12-05') add({ date, account: 'family', payee: 'Mark Delaney (cottage weekend share)', category: 'Fun', amount: -cents(260), method: 'e-Transfer' });
    if (date === '2026-10-17' || date === '2026-11-28') add({ date, account: 'mia-chequing', payee: 'Mrs. Okafor (babysitting)', category: 'Income', amount: cents(40), method: 'e-Transfer' });
    if (date === '2026-11-22') charge(date, 'mia-chequing', 'Roblox', 'Games and apps', cents(13.99));

    /* Each card is paid in full on the 25th, from its owner's chequing account. */
    if (day === 25)
      for (const [card, from] of [['vanessa-visa', 'vanessa-chequing'], ['kurt-mastercard', 'kurt-chequing']] as const) {
        move(date, from, card, owed[card], 'Debt payment');
        owed[card] = 0;
      }

    /* Savings interest, on the last day of the month. */
    if (new Date(ms + DAY_MS).getUTCDate() === 1) {
      const interest = Math.round((savings * 0.031) / 12);
      add({ date, account: 'joint-savings', payee: 'Interest paid', category: 'Interest', amount: interest, method: 'Interest' });
      savings += interest;
    }

    /* Everyday spending. */
    for (const [account, habits] of Object.entries(HABITS))
      for (const [payee, category, dollars, perMonth] of habits) if (random() < perMonth / 30.4) charge(date, account, payee, category, cents(dollars * (0.6 + random() * 0.8)));
  }
  return rows.map((row, index) => ({ id: `txn-${String(index + 1).padStart(4, '0')}`, ...row }));
}

/* "Mia's " before an account that is one person's, so a move reads as "To Mia's Youth Savings". */
function memberName(account: Account) {
  return account.owners.length === 1 ? `${memberById(account.owners[0])!.name.split(' ')[0]}’s ` : '';
}

/** Every transaction from LEDGER_START to FAMILY_TODAY, oldest first. */
export const TRANSACTIONS: readonly Transaction[] = buildLedger();

/** The charges that come back, as the ledger shows them now. */
export const RECURRING: readonly Recurring[] = [
  ...BILLS.map(([id, day, account, payee, category, dollars, flag]) => ({ id, payee, category, account, amount: cents(dollars), cadence: 'Monthly' as const, day, ...(flag ? { flag } : {}) })),
  { id: 'netflix', payee: 'Netflix', category: 'Subscriptions', account: 'vanessa-visa', amount: cents(23.99), cadence: 'Monthly', day: 14, flag: { kind: 'price went up', note: 'It was $20.99 until October and has been $23.99 since November.' } },
  { id: 'calm', payee: 'Calm', category: 'Subscriptions', account: 'kurt-mastercard', amount: cents(79.99), cadence: 'Yearly', day: 3, flag: { kind: 'forgotten trial', note: 'A free trial became a year’s charge on October 3. It renews next October.' } },
  { id: 'hydro', payee: 'Alectra Utilities', category: 'Utilities', account: 'joint-chequing', amount: cents(136.9), cadence: 'Monthly', day: 12 },
  { id: 'gas', payee: 'Enbridge Gas', category: 'Utilities', account: 'joint-chequing', amount: cents(148.6), cadence: 'Monthly', day: 18 },
  { id: 'mortgage', payee: 'RBC mortgage payment', category: 'Housing', account: 'joint-chequing', amount: cents(2587.4), cadence: 'Monthly', day: 1 },
  { id: 'car-loan', payee: 'TD auto loan payment', category: 'Transport', account: 'joint-chequing', amount: cents(386.2), cadence: 'Monthly', day: 20 },
];

/* ============================================
   The ledger as a value, and what changes it
   ============================================ */

/** Everything the household's figures are worked out from. */
export interface Ledger {
  accounts: readonly Account[];
  transactions: readonly Transaction[];
  holdings: readonly Holding[];
}

/** The ledger as seeded: where every visit starts. */
export const LEDGER: Ledger = { accounts: ACCOUNTS, transactions: TRANSACTIONS, holdings: HOLDINGS };

export const accountById = (id: string, ledger: Ledger = LEDGER) => ledger.accounts.find((account) => account.id === id);

/** Adds an account, with any history and holdings its institution sent. Every total takes it in at once. */
export function connectAccount(ledger: Ledger, account: Account, transactions: readonly Transaction[] = [], holdings: readonly Holding[] = []): Ledger {
  if (accountById(account.id, ledger)) throw new Error(`An account called ${account.id} is already connected.`);
  return { accounts: [...ledger.accounts, account], transactions: [...ledger.transactions, ...transactions], holdings: [...ledger.holdings, ...holdings] };
}

/** Takes an account away with its own rows and holdings. A move to or from it stays on the other account as a plain payment, since its other half is no longer in view. */
export function removeAccount(ledger: Ledger, id: string): Ledger {
  const gone = new Set(ledger.transactions.filter((row) => row.account === id && row.transfer).map((row) => row.transfer));
  return {
    accounts: ledger.accounts.filter((account) => account.id !== id),
    transactions: ledger.transactions.filter((row) => row.account !== id).map((row) => (row.transfer && gone.has(row.transfer) ? { ...row, transfer: undefined } : row)),
    holdings: ledger.holdings.filter((holding) => holding.account !== id),
  };
}

/**
 * Merges two accounts that are one account seen twice, as when both partners
 * connect the joint account. `into` is kept with the owners of both; a row of
 * `from` that `into` already holds (the same day, payee and amount) is dropped
 * and the rest move over, so nothing is counted twice.
 */
export function mergeAccounts(ledger: Ledger, from: string, into: string): Ledger {
  const [source, target] = [accountById(from, ledger), accountById(into, ledger)];
  if (!source || !target || from === into) throw new Error('Name two different connected accounts to merge.');
  const key = (row: Transaction) => `${row.date}|${row.payee}|${row.amount}`;
  const held = new Set(ledger.transactions.filter((row) => row.account === into).map(key));
  return {
    accounts: ledger.accounts.filter((account) => account.id !== from).map((account) => (account.id === into ? { ...account, owners: [...new Set([...account.owners, ...source.owners])] } : account)),
    transactions: ledger.transactions.filter((row) => row.account !== from || !held.has(key(row))).map((row) => (row.account === from ? { ...row, account: into } : row)),
    holdings: ledger.holdings.filter((holding) => holding.account !== from || !ledger.holdings.some((other) => other.account === into && other.symbol === holding.symbol)).map((holding) => (holding.account === from ? { ...holding, account: into } : holding)),
  };
}

/* ============================================
   What the pages and the assistants read
   ============================================ */

/** Cents as a decimal string, the form money leaves in: "1234.50". */
export const money = (amount: number) => `${amount < 0 ? '-' : ''}${Math.floor(Math.abs(amount) / 100)}.${String(Math.abs(amount) % 100).padStart(2, '0')}`;

const INVESTED: readonly AccountKind[] = ['RRSP', 'TFSA', 'RESP'];
const sum = (amounts: readonly number[]) => amounts.reduce((total, amount) => total + amount, 0);

/** An account's cash on a day: its opening balance and every transaction up to then. For an investment account, the cash not yet invested. */
export const cashOn = (account: Account, date = FAMILY_TODAY, ledger: Ledger = LEDGER) => account.opening + sum(ledger.transactions.filter((row) => row.account === account.id && row.date <= date).map((row) => row.amount));

/** An account's balance on FAMILY_TODAY, in cents: its cash, with its holdings for one that is invested. */
export const balanceOf = (account: Account, ledger: Ledger = LEDGER) =>
  cashOn(account, FAMILY_TODAY, ledger) + (INVESTED.includes(account.kind) ? sum(ledger.holdings.filter((holding) => holding.account === account.id).map(holdingValue)) : 0);

/** Everything the household owns less everything it owes, in cents, with the two halves. */
export function netWorth(ledger: Ledger = LEDGER) {
  const balances = ledger.accounts.map((account) => balanceOf(account, ledger));
  const owned = sum(balances.filter((balance) => balance > 0)) + HOME.value;
  const owes = -sum(balances.filter((balance) => balance < 0));
  return { owned, owes, net: owned - owes };
}

/** What was spent in a month ("2026-11"), by category, in cents: purchases and bills, never a move between the household's own accounts. */
export function spendingIn(month: string, ledger: Ledger = LEDGER): Partial<Record<SpendCategory, number>> {
  const spent: Partial<Record<SpendCategory, number>> = {};
  for (const row of ledger.transactions)
    if (row.date.startsWith(month) && row.amount < 0 && !row.transfer && (SPEND_CATEGORIES as readonly string[]).includes(row.category)) spent[row.category as SpendCategory] = (spent[row.category as SpendCategory] ?? 0) - row.amount;
  return spent;
}

/** What a child's card has spent on a day and in that day's month, in cents, against its limits. */
export function cardSpend(account: Account, date = FAMILY_TODAY, ledger: Ledger = LEDGER) {
  const charges = ledger.transactions.filter((row) => row.account === account.id && row.method === 'Card' && row.amount < 0);
  return { today: -sum(charges.filter((row) => row.date === date).map((row) => row.amount)), month: -sum(charges.filter((row) => row.date.startsWith(date.slice(0, 7)) && row.date <= date).map((row) => row.amount)) };
}

/* ============================================
   Sending and receiving
   ============================================ */

export type RailId = 'between-accounts' | 'e-transfer' | 'bank-transfer' | 'paypal' | 'wire';

/** A way money leaves or arrives, with the terms a person is shown before they send. Amounts in cents. */
export interface Rail {
  id: RailId;
  name: string;
  /** Who it reaches. */
  to: string;
  /** What sending costs. */
  fee: number;
  /** The most one payment may be; none where the balance is the only limit. */
  limit?: number;
  /** The most that may be sent in a day. */
  dailyLimit?: number;
  /** When the money is there. */
  settles: string;
  /** Whether it can be taken back once sent. */
  reversible: string;
}

/** The rails Rift sends over, from an account held here. A connected account at another bank can be moved to and from, by bank transfer. */
export const RAILS: readonly Rail[] = [
  { id: 'between-accounts', name: 'Between Rift accounts', to: 'Another account held here', fee: 0, settles: 'At once', reversible: 'Move it back at any time.' },
  { id: 'e-transfer', name: 'Interac e-Transfer', to: 'Anyone in Canada, by email or phone number', fee: 0, limit: cents(3000), dailyLimit: cents(3000), settles: 'Within 30 minutes', reversible: 'Can be cancelled until it is deposited.' },
  { id: 'bank-transfer', name: 'Bank transfer', to: 'A connected account at another bank', fee: 0, limit: cents(25000), dailyLimit: cents(25000), settles: '1 to 2 business days', reversible: 'Can be cancelled until the end of the day it is sent.' },
  { id: 'paypal', name: 'PayPal', to: 'A PayPal account, by email', fee: 0, limit: cents(5000), dailyLimit: cents(5000), settles: 'At once in PayPal; 1 to 3 business days back to a bank', reversible: 'Cannot be cancelled once it is claimed.' },
  { id: 'wire', name: 'Wire transfer', to: 'A bank account anywhere, by its account details', fee: cents(15), limit: cents(50000), dailyLimit: cents(50000), settles: 'The same day when sent by 3 pm Eastern; 2 to 4 days abroad', reversible: 'Cannot be taken back once sent.' },
];

/* ============================================
   Tax year 2026
   ============================================ */

export interface TaxDocument {
  id: string;
  member: MemberId;
  /** The slip or receipt, as the CRA names it. */
  form: string;
  issuer: string;
  /** What it reports, in a few words. */
  reports: string;
  status: 'received' | 'expected';
  /** The day it arrived, or the day it is due by. */
  date: string;
  /** The amount it reports, in cents, once it has arrived. */
  amount?: number;
}

/** The 2026 tax year's papers: what the connected institutions have already issued, and what is still to come before filing. */
export const TAX_DOCUMENTS: readonly TaxDocument[] = [
  { id: 'vanessa-t4', member: 'vanessa', form: 'T4', issuer: 'Wellington Precision', reports: 'Employment income', status: 'expected', date: '2027-02-28' },
  { id: 'kurt-t4', member: 'kurt', form: 'T4', issuer: 'Speedvale Dental Group', reports: 'Employment income', status: 'expected', date: '2027-02-28' },
  { id: 'vanessa-rrsp-receipt', member: 'vanessa', form: 'RRSP contribution receipt', issuer: 'Wealthsimple', reports: 'Contributions, March to December 2026', status: 'received', date: '2026-12-08', amount: cents(2500) },
  { id: 'vanessa-rrsp-60', member: 'vanessa', form: 'RRSP contribution receipt', issuer: 'Wealthsimple', reports: 'Contributions, first 60 days of 2027', status: 'expected', date: '2027-03-15' },
  { id: 'kurt-rrsp-receipt', member: 'kurt', form: 'RRSP contribution receipt', issuer: 'TD Canada Trust', reports: 'Group plan contributions, 2026', status: 'expected', date: '2027-01-31' },
  { id: 'joint-t5', member: 'vanessa', form: 'T5', issuer: 'Tangerine', reports: 'Savings interest, split between both owners', status: 'expected', date: '2027-02-28' },
  { id: 'after-school-receipt', member: 'kurt', form: 'Child care receipt', issuer: 'YMCA After School', reports: 'Fees paid for Mark, 2026', status: 'received', date: '2026-12-01', amount: cents(5040) },
  { id: 'donation-foodbank', member: 'kurt', form: 'Donation receipt', issuer: 'Guelph Food Bank', reports: 'Charitable donation', status: 'received', date: '2026-11-30', amount: cents(250) },
  { id: 'donation-hospital', member: 'vanessa', form: 'Donation receipt', issuer: 'Guelph General Hospital Foundation', reports: 'Charitable donation', status: 'received', date: '2026-06-18', amount: cents(150) },
  { id: 'property-tax-bill', member: 'vanessa', form: 'Property tax statement', issuer: 'City of Guelph', reports: 'Final 2026 bill, for the Ontario Trillium Benefit', status: 'received', date: '2026-08-14', amount: cents(4944) },
];

/** What has gone into each RESP in 2026, in cents. The grant matches 20% of the first $2,500 a year, and the year closes on December 31. */
export const RESP_YEAR = { 'mia-resp': cents(2499.96), 'mark-resp': cents(1875) } as const;
/** The most of a year's contribution the grant matches, in cents. */
export const RESP_GRANT_ROOM = cents(2500);

/* ============================================
   The two years behind the reports
   ============================================ */

/** One month of the household: what came in, what was spent, what was put into investments, and where everything stood at its end. Cents. */
export interface MonthRow {
  /** "2026-11". */
  month: string;
  income: number;
  spending: number;
  /** Moved into RRSPs, TFSAs and RESPs. */
  contributed: number;
  cash: number;
  invested: number;
  owed: number;
  home: number;
  /** The month FAMILY_TODAY falls in: its figures run to that day. */
  partial: boolean;
}

/** What each month's contributions come to: both RESPs, an RRSP and a TFSA. */
const CONTRIBUTED = cents(208.33 + 156.25 + 250 + 150);
/* Mark was in full-day care until he started after-school care in September 2026: what that cost a month beyond today's fees. */
const CHILDCARE = cents(640);
/* What comes off the mortgage and the car loan in a month, near enough for a month-end figure. */
const PRINCIPAL = cents(1230);
/* How power, gas and the rest move through a year, against their autumn average. January first. */
const SEASON: Partial<Record<SpendCategory, readonly number[]>> = {
  Utilities: [1.45, 1.4, 1.2, 1, 0.8, 0.7, 0.75, 0.75, 0.8, 1, 1.2, 1.4],
  Fun: [0.9, 0.9, 1, 1, 1.1, 1.2, 1.6, 1.3, 1, 1, 1, 1.5],
  Shopping: [0.9, 0.9, 1, 1, 1, 1, 1, 1.3, 1, 1, 1.2, 1.8],
  Kids: [1, 1, 1, 1, 1, 1.1, 1.4, 1.4, 1, 1, 1, 1],
};
/* The months something out of the ordinary happened, which a report should be able to find. */
const ONE_OFFS: Readonly<Record<string, { category: SpendCategory; amount: number } | { income: number }>> = {
  '2025-04': { income: cents(1620) },
  '2025-07': { category: 'Fun', amount: cents(3240) },
  '2025-11': { category: 'Housing', amount: cents(2415) },
  '2026-04': { income: cents(1855) },
  '2026-05': { category: 'Transport', amount: cents(1460) },
};

function buildHistory() {
  const random = mulberry32(20250101);
  const months: string[] = [];
  for (let year = 2025; year <= 2026; year += 1) for (let month = 1; month <= 12; month += 1) months.push(`${year}-${String(month).padStart(2, '0')}`);
  const held = [...new Set(TRANSACTIONS.map((row) => row.date.slice(0, 7)))].sort();
  const full = held.slice(0, -1);
  const incomeIn = (month: string) => sum(TRANSACTIONS.filter((row) => row.date.startsWith(month) && row.category === 'Income').map((row) => row.amount));
  const usual = (category: SpendCategory) => Math.round(sum(full.map((month) => spendingIn(month)[category] ?? 0)) / full.length);
  const usualIncome = Math.round(sum(full.map(incomeIn)) / full.length);

  const spending: { month: string; category: SpendCategory; amount: number }[] = [];
  const flow = new Map<string, { income: number; spending: number }>();
  for (const month of months) {
    const [year, index] = [Number(month.slice(0, 4)), Number(month.slice(5)) - 1];
    const once = ONE_OFFS[month];
    let total = 0;
    for (const category of SPEND_CATEGORIES) {
      const amount = held.includes(month)
        ? (spendingIn(month)[category] ?? 0)
        : Math.round(usual(category) * (year === 2025 ? 0.965 : 1) * (SEASON[category]?.[index] ?? 1) * (0.93 + random() * 0.14)) + (once && 'category' in once && once.category === category ? once.amount : 0) + (category === 'Kids' ? CHILDCARE : 0);
      if (amount > 0) spending.push({ month, category, amount });
      total += amount;
    }
    const income = held.includes(month) ? incomeIn(month) : Math.round(usualIncome * (year === 2025 ? 0.97 : 1) * (0.99 + random() * 0.02)) + (once && 'income' in once ? once.income : 0);
    flow.set(month, { income, spending: total });
  }

  /* Where things stood at each month's end, walked back from today: cash by what was kept, debts by what was paid off, investments by what went in and what the market did. */
  const kindSum = (kinds: readonly AccountKind[], date: string) => sum(ACCOUNTS.filter((account) => kinds.includes(account.kind)).map((account) => cashOn(account, date)));
  const endOf = (month: string) => dateOf(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0));
  const rows: MonthRow[] = [];
  let invested = sum(ACCOUNTS.filter((account) => INVESTED.includes(account.kind)).map((account) => balanceOf(account)));
  let cash = 0;
  let owed = 0;
  let home = HOME.value;
  for (const month of [...months].reverse()) {
    const { income, spending: spent } = flow.get(month)!;
    const partial = month === FAMILY_TODAY.slice(0, 7);
    if (held.includes(month)) {
      const date = partial ? FAMILY_TODAY : endOf(month);
      cash = kindSum(['chequing', 'savings'], date);
      owed = -kindSum(['credit card', 'mortgage', 'loan'], date);
    }
    /* Each February the RRSPs are topped up before the deadline, out of savings. */
    const contributed = CONTRIBUTED + (month.endsWith('-02') ? (month.startsWith('2025') ? cents(3000) : cents(4000)) : 0);
    rows.push({ month, income, spending: spent, contributed, cash, invested, owed, home, partial });
    /* Then back to the end of the month before. */
    cash -= income - spent - contributed;
    owed += PRINCIPAL;
    invested = Math.round((invested - contributed) / (1 + (month === '2025-04' ? -0.046 : 0.006 + (random() - 0.5) * 0.04)));
    home = Math.round(home / 1.0025);
  }
  return { months: rows.reverse(), spending };
}

const HISTORY = buildHistory();
/** Every month of 2025 and 2026, oldest first. Since LEDGER_START a month is its transactions; before that it is the totals the banks keep. */
export const MONTHS: readonly MonthRow[] = HISTORY.months;
/** What each of those months spent, by category. */
export const MONTH_SPENDING: readonly { month: string; category: SpendCategory; amount: number }[] = HISTORY.spending;

/* ============================================
   The mortgage, payment by payment
   ============================================ */

/** The mortgage's terms, oldest first: the rate each was fixed at and how long for. The first was paid down with a lump sum when it renewed. */
export const MORTGAGE = {
  lender: 'rbc' as InstitutionId,
  borrowed: HOME.paid - HOME.downPayment,
  /** How long the loan was first spread over, in years. */
  amortization: 25,
  firstPayment: '2019-07-01',
  terms: [
    { from: '2019-07-01', rate: 2.84, name: '4-year fixed' },
    { from: '2023-07-01', rate: 4.89, name: '5-year fixed' },
  ],
  /** What is paid on the first of each month in the term now running. */
  payment: cents(2587.4),
  renews: '2028-06-01',
} as const;

export interface MortgagePayment {
  /** Its place in the schedule, from 1. */
  number: number;
  date: string;
  /** What was paid, or is to be, in cents. */
  payment: number;
  interest: number;
  principal: number;
  /** A lump sum paid on top, straight off what is owed. */
  extra: number;
  /** What is owed once it is paid. */
  balance: number;
  /** The yearly rate it was charged at, as a percentage. */
  rate: number;
  status: 'paid' | 'scheduled';
}

const monthAfter = (date: string, months: number) => dateOf(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1 + months, 1));

/**
 * Every payment of the mortgage from the first to the last. The payments since
 * LEDGER_START are the ledger's own rows; the ones before are worked back from
 * its opening balance, so the schedule and the account can never disagree; the
 * ones to come run on at today's rate and payment, which a renewal will change.
 */
function buildSchedule(): MortgagePayment[] {
  const [first, second] = MORTGAGE.terms;
  const monthly = (rate: number) => rate / 100 / 12;

  /* The term now running, backwards from the ledger's opening balance to its first payment. */
  const opening = -ACCOUNTS.find((account) => account.id === 'mortgage')!.opening;
  const running: Omit<MortgagePayment, 'number'>[] = [];
  let owed = opening;
  for (let date = monthAfter(LEDGER_START, -1); date >= second.from; date = monthAfter(date, -1)) {
    /* What was owed before this payment: the one balance whose interest, to the cent, leaves what is owed after it. */
    const guess = Math.round((owed + MORTGAGE.payment) / (1 + monthly(second.rate)));
    const before = [0, 1, -1, 2, -2].map((off) => guess + off).find((amount) => amount - (MORTGAGE.payment - Math.round(amount * monthly(second.rate))) === owed) ?? guess;
    const interest = Math.round(before * monthly(second.rate));
    running.unshift({ date, payment: MORTGAGE.payment, interest, principal: MORTGAGE.payment - interest, extra: 0, balance: owed, rate: second.rate, status: 'paid' });
    owed = before;
  }
  const renewedAt = owed;

  /* The first term, forwards from what was borrowed, at the payment that would clear it in 25 years. */
  const rows: Omit<MortgagePayment, 'number'>[] = [];
  const rate = monthly(first.rate);
  const payment = Math.round((MORTGAGE.borrowed * rate) / (1 - (1 + rate) ** (-12 * MORTGAGE.amortization)));
  let balance: number = MORTGAGE.borrowed;
  for (let date: string = first.from; date < second.from; date = monthAfter(date, 1)) {
    const interest = Math.round(balance * rate);
    balance -= payment - interest;
    /* The last payment of the term went in with a lump sum: whatever took the balance to where the next term began. */
    const extra = monthAfter(date, 1) === second.from ? balance - renewedAt : 0;
    balance -= extra;
    rows.push({ date, payment, interest, principal: payment - interest, extra, balance, rate: first.rate, status: 'paid' });
  }
  rows.push(...running);
  balance = opening;

  /* From LEDGER_START on, as the ledger charges it, and then to the end at today's rate. */
  for (let date: string = LEDGER_START; balance > 0; date = monthAfter(date, 1)) {
    const interest = Math.round(balance * monthly(second.rate));
    const paid = Math.min(MORTGAGE.payment, balance + interest);
    balance -= paid - interest;
    rows.push({ date, payment: paid, interest, principal: paid - interest, extra: 0, balance, rate: second.rate, status: date <= FAMILY_TODAY ? 'paid' : 'scheduled' });
  }
  return rows.map((row, index) => ({ number: index + 1, ...row }));
}

/** The mortgage's whole schedule, oldest payment first. */
export const MORTGAGE_SCHEDULE: readonly MortgagePayment[] = buildSchedule();

/* ============================================
   The car loan, payment by payment
   ============================================ */

/** The car and the loan on it. What was borrowed is worked back from the ledger's balance, so the schedule and the account agree. */
export const CAR_LOAN = {
  car: '2021 Toyota RAV4 LE',
  lender: 'td' as InstitutionId,
  bought: '2024-03-20',
  firstPayment: '2024-04-20',
  rate: 6.4,
  payment: cents(386.2),
} as const;

function buildCarSchedule(): MortgagePayment[] {
  const monthly = CAR_LOAN.rate / 100 / 12;
  const dayOfMonth = (date: string, months: number) => dateOf(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1 + months, 20));
  const rows: Omit<MortgagePayment, 'number'>[] = [];
  const opening = -ACCOUNTS.find((account) => account.id === 'car-loan')!.opening;
  /* Backwards from the ledger's opening balance to the first payment. */
  let owed = opening;
  for (let date = dayOfMonth(LEDGER_START, -1); date >= CAR_LOAN.firstPayment; date = dayOfMonth(date, -1)) {
    const guess = Math.round((owed + CAR_LOAN.payment) / (1 + monthly));
    const before = [0, 1, -1, 2, -2].map((off) => guess + off).find((amount) => amount - (CAR_LOAN.payment - Math.round(amount * monthly)) === owed) ?? guess;
    const interest = Math.round(before * monthly);
    rows.unshift({ date, payment: CAR_LOAN.payment, interest, principal: CAR_LOAN.payment - interest, extra: 0, balance: owed, rate: CAR_LOAN.rate, status: 'paid' });
    owed = before;
  }
  /* Then forwards, as the ledger charges it, to the last payment. */
  let balance = opening;
  for (let date = dayOfMonth(LEDGER_START, 0); balance > 0; date = dayOfMonth(date, 1)) {
    const interest = Math.round(balance * monthly);
    const paid = Math.min(CAR_LOAN.payment, balance + interest);
    balance -= paid - interest;
    rows.push({ date, payment: paid, interest, principal: paid - interest, extra: 0, balance, rate: CAR_LOAN.rate, status: date <= FAMILY_TODAY ? 'paid' : 'scheduled' });
  }
  return rows.map((row, index) => ({ number: index + 1, ...row }));
}

/** The car loan's whole schedule, oldest payment first. */
export const CAR_LOAN_SCHEDULE: readonly MortgagePayment[] = buildCarSchedule();
/** What was borrowed for the car, in cents: what was owed before the first payment. */
export const CAR_LOAN_BORROWED = CAR_LOAN_SCHEDULE[0].balance + CAR_LOAN_SCHEDULE[0].principal;
