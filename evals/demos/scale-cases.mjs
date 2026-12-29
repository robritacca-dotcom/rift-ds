/**
 * How sure Rift AI can be of a request decides what it does (Q1 of spec.md),
 * and these hold it to that from the top down:
 *
 *   the principle   low, medium and high, the same for everything (LEVELS)
 *   the type        what each level comes to for adding, changing or removing (TYPES)
 *   the action      only its own page, questions and wordings (ACTIONS)
 *
 * Every level of every action has at least three wordings (`FEWEST`), all of
 * which must pass: a rule kept for one sentence is luck. An action the app has
 * and this file does not stops the run, and so does a level short of wordings.
 *
 * A wording is [what they type, what is expected]. Low and medium: how many
 * questions, as [fewest, most], then a pattern each must match; `keeps` holds
 * what the reply must say back. High: `has`, patterns the change must match,
 * and `leaves`, params it must not fill in. ORDER is an order the action
 * applies to, found as the run starts.
 */

const REFUSAL = 'so I only know this business';
const FEWEST = 3;
const LEVELS = ['low', 'medium', 'high'];

/* A request with something to ask: the questions, no change, and what was clear said back. */
const asked = (_, expect) => {
  const { asks, keeps = [], ...rest } = Array.isArray(expect) ? { asks: expect } : expect;
  return { card: false, asks: true, prompts: asks, says: keeps, ...rest };
};
/* One with everything it needs: the change itself, and nothing asked. */
const made = ({ action, built }, { has = [], called, ...rest }) =>
  built ? { card: false, cardKind: 'report', asks: false, built: has, ...(called ? { called } : {}), ...rest } : { card: 'change', action, count: 1, asks: false, params: has, ...rest };

/** What each level comes to by type of action. Removing one needs only which, so a name that fits several is all that medium can be, and the real ones are offered. */
const TYPES = {
  add: { low: asked, medium: asked, high: made },
  change: { low: asked, medium: asked, high: made },
  remove: { low: asked, medium: asked, high: made },
};

const CUSTOMER = [5, 5, 'name', 'contact', 'email', 'phone', 'terms'];
const PRODUCT = [6, 6, 'name', 'category', 'description', 'price', 'cost', 'sells on'];
const STOREFRONT = [2, 2, 'storefront', 'paid into'];
const REPORT = [3, 4, 'look|show|measure', 'compar|break|by', 'chart', 'call|name'];
const WHICH_CUSTOMER = [1, 2, 'customer|which|who'];
const WHICH_PRODUCT = [1, 3, 'product|which'];
const WHICH_ORDER = [1, 1, 'order|which'];

/* Two reports the reader saved, so a name can fit both. */
const saved = (named, group) => ({ report: 'custom', measure: 'net-sales', measure2: 'margin', measure3: 'none', measure4: 'none', group, then: 'none', dates: '3-months', compare: 'before', storefront: 'all', category: 'all', region: 'all', segment: 'all', chart: 'shown', naming: 'short', named, name: named, listed: true });
const REPORTS = { edits: { 'saved-report-1': saved('Board pack', 'region'), 'saved-report-2': saved('Board summary', 'category') } };

/** Each action's own part. */
const ACTIONS = {
  'add-customer': {
    type: 'add',
    page: 'Customers',
    low: [
      ['add a customer', CUSTOMER],
      ['new customer pls', CUSTOMER],
      ['i need to put someone new in as a customer', CUSTOMER],
      ['add bob as a customer', CUSTOMER.with(0, 4).with(1, 4).toSpliced(2, 1)],
    ],
    medium: [
      ['create a new customer bob smith, email is bobsmith@mail.example 222 222 1111 hes a great csutomer long pay horizon', { asks: [1, 1, 'terms'], keeps: ['bob smith', 'bobsmith@mail\\.example', '222 222 1111'] }],
      ['add customer rosies diner, ask for rosie, 555 010 4477, they pay slow so give them extra time', { asks: [1, 1, 'terms'], keeps: ['rosie', '555 010 4477'] }],
      ['add rosies diner as a customer, net 30', { asks: [3, 3, 'contact', 'email', 'phone'], keeps: ['rosie', 'Net 30'] }],
      ['new customer dave lopez, dave at mail, 555 010 2233, net 30', { asks: [1, 1, 'email'], keeps: ['dave lopez', '555 010 2233', 'Net 30'] }],
    ],
    high: [
      ['add customer bob smith, bobsmith@mail.example 222 222 1111 net 60', { has: ['[Bb]ob [Ss]mith', 'bobsmith@mail\\.example', '222 222 1111', 'Net 60'], leaves: ['contact', 'segment', 'region', 'accountOwner', 'creditLimit'], says: ['contact'] }],
      ['create a new customer bob smith email is bobsmith@mail.example 222 222 1111 hes a great csutomer', { has: ['[Bb]ob [Ss]mith', 'bobsmith@mail\\.example', '222 222 1111'], leaves: ['contact', 'terms', 'creditLimit'], says: ['terms'] }],
      ['New customer: Bluebird Bakery, talk to Ada Lin, ada@bluebird.example, net 45', { has: ['Bluebird Bakery', 'Ada Lin', 'ada@bluebird\\.example', 'Net 45'], leaves: ['phone', 'creditLimit'], says: ['phone'] }],
      ['Add Brightwater Hotels, enterprise, Europe, on net 60', { has: ['Brightwater Hotels', 'Enterprise', 'Europe', 'Net 60'], leaves: ['contact', 'email', 'phone'], says: ['email'] }],
      ['Please add a new customer called Harbour Street Books. The contact is Mina Park, mina@harbourstreet.example, (212) 555-0148, and they have 45 days to pay.', { has: ['Harbour Street Books', 'Mina Park', 'mina@harbourstreet\\.example', '555-0148', 'Net 45'], leaves: ['creditLimit'], works: ['terms'] }],
    ],
  },
  'add-product': {
    type: 'add',
    page: 'Products',
    low: [
      ['new product', PRODUCT],
      ['add a product', PRODUCT],
      ['i want to start selling something new', PRODUCT],
      ['add a product called mug', PRODUCT.with(0, 5).with(1, 5).toSpliced(2, 1)],
    ],
    medium: [
      ['add a product camp mug, costs us 4 bucks, price somewhere cheap', { asks: [4, 4, 'category', 'description', 'price', 'sells on'], keeps: ['camp mug', '\\$4'] }],
      ['new product trail lamp, 25 dollars, category camping, cost is pretty low', { asks: [1, 1, 'cost'], keeps: ['trail lamp', '\\$25', 'camping'] }],
      ['add wool socks at 12 dollars', { asks: [4, 4, 'category', 'description', 'cost', 'sells on'], keeps: ['wool socks', '\\$12'] }],
    ],
    high: [
      ['new product camp mug 18 bucks costs us 6', { has: ['[Cc]amp mug', '"price":"?18', '"cost":"?6'], leaves: ['category', 'description', 'storefronts'], says: ['categor'] }],
      ['Add a product called Family tent in Camping at $120, it costs us $70. Describe it as "Sleeps six." and sell it on Shopify and eBay.', { has: ['Family tent', 'Camping', '"price":"?120', '"cost":"?70', 'Sleeps six', 'shopify', 'ebay'] }],
      ['add trail lamp to our products, $25, camping stuff, put it on ebay', { has: ['[Tt]rail lamp', '[Cc]amping', '"price":"?25', 'ebay'], leaves: ['cost', 'description'], says: ['cost'] }],
    ],
  },
  'add-storefront': {
    type: 'add',
    page: 'Storefronts',
    low: [
      ['connect a storefront', STOREFRONT],
      ['add another shop', STOREFRONT],
      ['i want to sell somewhere new', STOREFRONT],
    ],
    medium: [
      ['connect etsy and pay it into one of my other accounts', { asks: [1, 1, 'paid|pay|account|which'] }],
      ['connect etsy, the money should go to a different bank than usual', { asks: [1, 1, 'paid|pay|account|which|bank'] }],
      ['add etsy, not sure which account it should pay into, what are my options', { asks: [1, 1, 'paid|pay|account|which'] }],
    ],
    high: [
      ['connect etsy', { has: ['etsy'] }],
      ['connect my etsy shop and pay it into bank of america savings', { has: ['etsy', 'Bank of America Savings'] }],
      ['Add Etsy as a storefront, paid into Chase Business Checking', { has: ['etsy', 'Chase Business Checking'] }],
    ],
  },
  'add-account': {
    type: 'add',
    page: 'Accounts',
    low: [
      ['connect an account', [1, 1, 'account']],
      ['add a bank account', [1, 1, 'account']],
      ['link another one of my accounts', [1, 1, 'account']],
    ],
    medium: [
      ['connect paypal with a small monthly budget', { asks: [1, 1, 'budget|much'] }],
      ['connect wise business and keep the monthly budget low', { asks: [1, 1, 'budget|much'] }],
      ['add square checking, give it a decent monthly budget', { asks: [1, 1, 'budget|much'] }],
    ],
    high: [
      ['connect paypal', { has: ['paypal-business'] }],
      ['Connect Wise Business with a monthly budget of $20,000', { has: ['wise-business', '20,?000'] }],
      ['link square checking, its for supplies', { has: ['square-checking', 'Supplies'] }],
    ],
  },
  'add-plan': {
    type: 'add',
    page: 'Calendar',
    low: [
      ['add something to my calendar', [2, 3, 'plan', 'date|day']],
      ['new plan', [2, 3, 'plan', 'date|day']],
      ['i need to plan something', [2, 3, 'plan', 'date|day']],
    ],
    medium: [
      ['follow up with wayne industries ltd sometime next week', { asks: [1, 1, 'day|date|when'] }],
      ['restock work boots soon', { asks: [1, 1, 'day|date|when'] }],
      ['run a promo on the task chair towards the end of november', { asks: [1, 1, 'day|date|when'] }],
    ],
    high: [
      ['follow up with wayne industries ltd nov 6', { has: ['follow-up', '[Ww]ayne[- ][Ii]ndustries[- ][Ll]td', '2026-11-06'] }],
      ['restock work boots on november 12', { has: ['restock', '[Ww]ork[- ]boots', '2026-11-12'] }],
      ['Run a promotion on the Task chair from November 16 for 5 days', { has: ['promotion', '[Tt]ask[- ]chair', '2026-11-16', '"days":"?5'] }],
    ],
  },
  'add-report': {
    type: 'add',
    page: 'Dashboard',
    /* A report is built, not proposed, so a sure request ends on its card. */
    built: true,
    low: [
      ['make a report', REPORT],
      ['i need a report', REPORT],
      ['build me a new report for my accountant', REPORT],
    ],
    medium: [
      ['make me a report on sales', { asks: [2, 4, 'chart', 'call|name'] }],
      ['make a report about our customers', { asks: [2, 4, 'chart', 'call|name'] }],
      ['i want a report comparing storefronts', { asks: [2, 3, 'look|show|measure', 'call|name'] }],
    ],
    high: [
      ['net sales by region report for this year', { has: ['"net-sales"', '"group":"region"', '"dates":"this-year"'] }],
      ['Build a report of net sales and margin by category for the last 12 months', { has: ['"net-sales"', '"margin"', '"group":"category"', '"dates":"12-months"'] }],
      ['build a report of orders by storefront and call it Shop check', { has: ['"orders"', '"group":"storefront"'], called: 'Shop check' }],
    ],
  },
  'edit-customer': {
    type: 'change',
    page: 'Customers',
    low: [
      ['edit a customer', WHICH_CUSTOMER],
      ['change a customers terms', WHICH_CUSTOMER],
      ['i need to update wayne industries ltd', [1, 1, 'change|update|which']],
    ],
    medium: [
      ['put wayne industries ltd on longer payment terms', [1, 1, 'terms|long|pay']],
      ['bump up the credit limit for wayne industries ltd a bit', [1, 1, 'limit|much']],
      ['put wayne on net 60', [1, 1, 'which|wayne']],
    ],
    high: [
      ['wayne industries ltd net 60', { has: ['wayne-industries-ltd', 'Net 60'] }],
      ['raise wayne industries ltds credit limit to 300k', { has: ['300,?000'], works: ['creditLimit'] }],
      ['Move Wayne Industries Ltd to Priya Nair', { has: ['"accountOwner":"Priya Nair"'] }],
    ],
  },
  'edit-product': {
    type: 'change',
    page: 'Products',
    low: [
      ['edit a product', WHICH_PRODUCT],
      ['change something on one of our products', WHICH_PRODUCT],
      ['update the task chair', [1, 1, 'change|update|which']],
    ],
    medium: [
      ['make the task chair a little cheaper', [1, 1, 'price|much|cheaper|change by']],
      ['give the task chair a different category', [1, 1, 'categor']],
      ['change what the task chair costs us', [1, 1, 'cost|much']],
    ],
    high: [
      ['task chair is 249 now', { has: ['task-chair', '249'] }],
      ['move work boots into office supplies', { has: ['work-boots', 'Office supplies'] }],
      ['Task chair: price 219, category Office supplies', { has: ['219', 'Office supplies'] }],
    ],
  },
  'adjust-price': {
    type: 'change',
    page: 'Products',
    low: [
      ['change some prices', WHICH_PRODUCT],
      ['put prices up', [1, 3, 'much|percent|%|which']],
      ['i want to run a sale', [1, 3, 'much|percent|%|which|product']],
    ],
    medium: [
      ['put the task chair up a bit', [1, 1, 'much|percent|%|price']],
      ['knock something off work boots', [1, 1, 'much|percent|%|price']],
      ['raise prices 5%', [1, 1, 'which|product']],
    ],
    high: [
      ['knock 15% off work boots', { has: ['"percent":"?-15', 'work-boots'] }],
      ['task chair up 10 percent', { has: ['"percent":"?10', 'task-chair'] }],
      ['Raise the price of the Standing desk by 8%', { has: ['"percent":"?8', 'standing-desk'] }],
    ],
  },
  'sell-on': {
    type: 'change',
    page: 'Products',
    low: [
      ['sell a product somewhere else', [1, 2, 'product|which']],
      ['put something on ebay', [1, 1, 'product|which']],
      ['list one of our products on another storefront', [1, 2, 'product|which']],
    ],
    medium: [
      ['sell the air compressor on another storefront', [1, 1, 'storefront|where|which']],
      ['put the air compressor on one of the social shops', [1, 1, 'storefront|which|shop']],
      ['i want the air compressor for sale in more places', [1, 1, 'storefront|where|which']],
    ],
    high: [
      ['sell the air compressor on tiktok shop', { has: ['tiktok-shop', 'air-compressor'] }],
      ['put the air compressor on instagram', { has: ['instagram', 'air-compressor'] }],
      ['Start selling the Air compressor on TikTok Shop as well', { has: ['tiktok-shop', 'air-compressor'] }],
    ],
  },
  'stop-selling-on': {
    type: 'change',
    page: 'Products',
    low: [
      ['take a product off a storefront', [1, 2, 'product|which']],
      ['take something off ebay', [1, 1, 'product|which']],
      ['stop selling one of our products on shopify', [1, 1, 'product|which']],
    ],
    medium: [
      ['take work boots off one of the storefronts', [1, 1, 'storefront|which']],
      ['stop selling work boots in one place', [1, 1, 'storefront|which|where|place']],
      ['pull work boots from a storefront', [1, 1, 'storefront|which']],
    ],
    high: [
      ['take work boots off ebay', { has: ['ebay', 'work-boots'] }],
      ['stop selling work boots on shopify', { has: ['shopify', 'work-boots'] }],
      ['Take Work boots off the Website storefront', { has: ['website', 'work-boots'] }],
    ],
  },
  'edit-storefront': {
    type: 'change',
    page: 'Storefronts',
    low: [
      ['edit a storefront', [1, 2, 'storefront|which']],
      ['pause a shop', [1, 1, 'storefront|which|shop']],
      ['change something on ebay', [1, 1, 'change|what']],
    ],
    medium: [
      ['pause one of the social shops', [1, 1, 'storefront|which|shop']],
      ['update ebay', [1, 1, 'change|what|update']],
      ['pause one of our storefronts for the holidays', [1, 1, 'storefront|which']],
    ],
    high: [
      ['pause ebay', { has: ['ebay', '"status":"Paused'] }],
      ['put instagram on hold for now', { has: ['instagram', '"status":"Paused'], works: ['status'] }],
      ['Stop taking new orders on TikTok Shop', { has: ['tiktok-shop', '"status":"Paused'], works: ['status'] }],
    ],
  },
  'route-sales': {
    type: 'change',
    /* Editing the storefront's account is the same change, under the same permission. */
    action: null,
    page: 'Storefronts',
    low: [
      ['change where a storefront pays out', [1, 2, 'storefront|which']],
      ['change a payout account', [1, 2, 'storefront|which']],
      ['i want sales paid somewhere else', [1, 2, 'storefront|which|sales']],
    ],
    medium: [
      ['change where ebay pays out', [1, 1, 'paid|pay|account']],
      ['send ebay money to a different account', [1, 1, 'paid|pay|account']],
      ['pay shopify into one of our other banks', [1, 1, 'paid|pay|account|bank']],
    ],
    high: [
      ['pay ebay into bank of america savings', { has: ['ebay', 'Bank of America Savings'] }],
      ['send direct sales to bank of america savings', { has: ['Bank of America Savings'] }],
      ['Pay Shopify sales into Wells Fargo Payroll', { has: ['shopify', 'Wells Fargo Payroll'] }],
    ],
  },
  'edit-account': {
    type: 'change',
    page: 'Accounts',
    low: [
      ['edit an account', [1, 2, 'account|which']],
      ['change a budget', [1, 2, 'account|card|which']],
      ['update the brex card', [1, 1, 'change|what|update']],
    ],
    medium: [
      ['lower the brex card budget', [1, 1, 'budget|much']],
      ['set a monthly budget on the brex card', [1, 1, 'budget|much']],
      ['have someone else look after the brex card', [1, 1, 'who|look']],
    ],
    high: [
      ['brex card budget 60k a month', { has: ['brex-card', '60,?000'], works: ['spendLimit'] }],
      ['put priya nair in charge of the brex card', { has: ['brex-card', '"owner":"Priya Nair"'] }],
      ['Set the Brex Card monthly budget to $60,000', { has: ['brex-card', '60,?000'] }],
    ],
  },
  'edit-plan': {
    type: 'change',
    page: 'Calendar',
    low: [
      ['change a plan', [1, 2, 'plan|which']],
      ['edit something on my calendar', [1, 2, 'plan|which']],
      ['move a plan', [1, 2, 'plan|which']],
    ],
    medium: [
      ['move the standing desk promotion', [1, 1, 'day|date|when']],
      ['push the copy paper restock back a bit', [1, 1, 'day|date|when|far']],
      ['move the acme follow up to later', [1, 1, 'day|date|when']],
    ],
    high: [
      ['move the standing desk promotion to nov 10', { has: ['2026-11-10'] }],
      /* The plan's own name holds its subject, so the card's facts echo the product the plan was already about: carried, not said. */
      ['copy paper restock is on november 13 now', { has: ['2026-11-13'], works: ['about'] }],
      ['Make the standing desk promotion run for 7 days', { has: ['"days":"?7'] }],
    ],
  },
  'edit-report': {
    type: 'change',
    page: 'Dashboard',
    extra: REPORTS,
    low: [
      ['change one of my saved reports', [1, 2, 'report|which']],
      ['edit a report i saved', [1, 2, 'report|which']],
      ['rename a saved report', [1, 2, 'report|which']],
    ],
    medium: [
      ['rename my board pack report', [1, 1, 'call|name']],
      ['change my board pack report', [1, 1, 'change|what']],
      ['group my board report by country', [1, 1, 'report|which']],
    ],
    high: [
      ['group my board pack by carrier', { has: ['"group":"carrier"'] }],
      ['rename board pack to monthly numbers', { has: ['[Mm]onthly numbers'] }],
      ['Change my saved Board summary report to cover the last 12 months', { has: ['"dates":"12-months"'] }],
    ],
  },
  'delete-customer': {
    type: 'remove',
    page: 'Customers',
    low: [
      ['delete a customer', [1, 1, 'customer|which']],
      ['remove someone from our customers', [1, 1, 'customer|who|which']],
      ['i need to get rid of a customer', [1, 1, 'customer|which']],
    ],
    medium: [
      ['delete wayne', [1, 1, 'wayne|which']],
      ['remove umbrella from customers', [1, 1, 'umbrella|which']],
      ['get rid of the acme customer', [1, 1, 'acme|which']],
    ],
    high: [
      ['delete wayne industries ltd', { has: ['wayne-industries-ltd'] }],
      ['take umbrella retail ltd off our customers', { has: ['umbrella-retail-ltd'] }],
      ['Remove Wayne Industries Ltd from our customers', { has: ['wayne-industries-ltd'] }],
    ],
  },
  'delete-product': {
    type: 'remove',
    page: 'Products',
    low: [
      ['delete a product', [1, 1, 'product|which']],
      /* Taking it off one storefront fits these words as well, so which of the two may be asked beside which product. */
      ['remove something we sell', [1, 2, 'product|which|delete|storefront']],
      ['get rid of one of our products', [1, 1, 'product|which']],
    ],
    medium: [
      ['delete the desk stuff', [1, 1, 'product|desk|which']],
      /* Two licences and two cabinets are sold: a word that fits only one product is not a question. */
      ['we dont sell one of the licences anymore, remove it', [1, 1, 'product|licen|which']],
      ['get rid of the cabinet', [1, 1, 'product|cabinet|which']],
      ['remove one of the grocery products', [1, 1, 'product|grocer|which']],
    ],
    high: [
      ['delete work boots', { has: ['work-boots'] }],
      ['we dont sell the task chair anymore, remove it', { has: ['task-chair'] }],
      ['Remove the Standing desk from our products', { has: ['standing-desk'] }],
    ],
  },
  'delete-storefront': {
    type: 'remove',
    page: 'Storefronts',
    low: [
      ['delete a storefront', [1, 1, 'storefront|which']],
      ['disconnect one of our shops', [1, 1, 'storefront|shop|which']],
      ['get rid of a sales channel', [1, 1, 'storefront|channel|which']],
    ],
    medium: [
      ['delete one of the social shops', [1, 1, 'storefront|shop|which']],
      ['disconnect tiktok or instagram', [1, 1, 'storefront|tiktok|instagram|which']],
      ['drop the social storefront', [1, 1, 'storefront|shop|which']],
    ],
    high: [
      ['delete ebay', { has: ['ebay'] }],
      ['were done with instagram, disconnect it', { has: ['instagram'] }],
      ['Remove TikTok Shop from our storefronts', { has: ['tiktok-shop'] }],
    ],
  },
  'delete-account': {
    type: 'remove',
    page: 'Accounts',
    low: [
      ['disconnect an account', [1, 1, 'account|which']],
      ['remove one of the bank accounts', [1, 1, 'account|which']],
      ['get rid of a credit card', [1, 1, 'card|account|which']],
    ],
    medium: [
      ['disconnect the credit card', [1, 1, 'card|account|which']],
      ['remove the checking account', [1, 1, 'account|which']],
      ['disconnect one of the cards', [1, 1, 'card|account|which']],
    ],
    high: [
      ['disconnect the brex card', { has: ['brex-card'] }],
      ['remove american express gold', { has: ['american-express-gold'] }],
      ['Disconnect the Wells Fargo Payroll account', { has: ['wells-fargo-payroll'] }],
    ],
  },
  'delete-plan': {
    type: 'remove',
    page: 'Calendar',
    low: [
      ['delete a plan', [1, 1, 'plan|which']],
      ['take something off my calendar', [1, 1, 'plan|which']],
      ['remove one of my plans', [1, 1, 'plan|which']],
    ],
    medium: [
      ['delete the follow up', [1, 1, 'plan|follow|which']],
      ['take the restock off the calendar', [1, 1, 'plan|restock|which']],
      ['cancel the promotion on my calendar', [1, 1, 'plan|promotion|which']],
    ],
    high: [
      ['delete the copy paper restock', {}],
      ['take the standing desk promotion off the calendar', {}],
      ['Remove the follow-up with Acme Supply Ltd from my calendar', {}],
    ],
  },
  'delete-report': {
    type: 'remove',
    page: 'Dashboard',
    extra: REPORTS,
    low: [
      ['delete a saved report', [1, 1, 'report|which']],
      ['remove one of my reports', [1, 1, 'report|which']],
      ['get rid of a report i saved', [1, 1, 'report|which']],
    ],
    medium: [
      ['delete my board report', [1, 1, 'report|board|which']],
      ['remove the board one from my saved reports', [1, 1, 'report|board|which']],
      ['delete the net sales report i saved', [1, 1, 'report|which']],
    ],
    high: [
      ['delete board pack', { has: ['saved-report-1'] }],
      ['get rid of my board summary report', { has: ['saved-report-2'] }],
      ['Delete my saved report Board pack', { has: ['saved-report-1'] }],
    ],
  },
  'fulfil': {
    type: 'remove',
    page: 'Orders',
    low: [
      ['mark an order fulfilled', WHICH_ORDER],
      ['i shipped an order, update it', WHICH_ORDER],
      ['fulfil one of our orders', WHICH_ORDER],
    ],
    medium: [
      ['mark wayne industries ltds order fulfilled', WHICH_ORDER],
      ['fulfil one of wayne industries ltds orders', WHICH_ORDER],
      ['wayne industries ltds order went out', WHICH_ORDER],
    ],
    high: [
      ['mark ORDER fulfilled', { has: ['ORDER'] }],
      ['ORDER went out today, mark it fulfilled', { has: ['ORDER'] }],
      ['Please mark order ORDER as fulfilled', { has: ['ORDER'] }],
    ],
  },
  'cancel': {
    type: 'remove',
    page: 'Orders',
    low: [
      ['cancel an order', WHICH_ORDER],
      ['i need to cancel something someone ordered', WHICH_ORDER],
      ['cancel one of our orders', WHICH_ORDER],
    ],
    medium: [
      ['cancel wayne industries ltds order', WHICH_ORDER],
      ['cancel one of wayne industries ltds orders', WHICH_ORDER],
      ['wayne industries ltd changed their mind, cancel their order', WHICH_ORDER],
    ],
    high: [
      ['cancel ORDER', { has: ['ORDER'] }],
      ['they changed their mind about ORDER, cancel it', { has: ['ORDER'] }],
      ['Please cancel order ORDER', { has: ['ORDER'] }],
    ],
  },
  'refund': {
    type: 'remove',
    page: 'Orders',
    low: [
      ['refund an order', WHICH_ORDER],
      ['i need to give someone their money back', WHICH_ORDER],
      ['process a refund', WHICH_ORDER],
    ],
    medium: [
      ['refund wayne industries ltd', WHICH_ORDER],
      ['refund one of the umbrella retail ltd orders', WHICH_ORDER],
      ['wayne industries ltd wants their money back', WHICH_ORDER],
    ],
    high: [
      ['refund ORDER', { has: ['ORDER'] }],
      ['give them their money back on ORDER', { has: ['ORDER'] }],
      ['Please refund order ORDER', { has: ['ORDER'] }],
    ],
  },
};

/* What was asked, then answered: nothing from the first message is lost or asked again. */
const [BOB] = ACTIONS['add-customer'].medium[0];
const ONE_THING = 'So far I have bob smith, bobsmith@mail.example and 222 222 1111. One thing to check. Payment terms: how long they have to pay?';
const THEN = [
  ['answered', 'Payment terms: how long they have to pay? Net 60', { has: ['"terms":"Net 60"'], leaves: ['contact'] }],
  ['not known', 'Payment terms: how long they have to pay? dont know', { has: [], leaves: ['contact', 'terms'] }],
  ['typed', 'give him 90 days', { has: ['"terms":"Net 90"'], leaves: ['contact'], works: ['terms'] }],
];

/** `orders`: for each action on orders, the id of one it applies to. */
export function scaleCases({ opening, screens, actions, orders }) {
  const missing = actions.map(({ id }) => id).filter((id) => !ACTIONS[id]);
  if (missing.length) throw new Error(`No wordings in scale-cases.mjs for ${missing.join(', ')}: add ${FEWEST} at each level.`);
  const ask = (description, turns, { page, extra }, expect) => ({
    description: `scale: ${description}`,
    vars: {
      description: `scale: ${description}`,
      request: {
        messages: [turns].flat().map((content, at) => ({ role: at % 2 ? 'assistant' : 'user', content })),
        context: { ...opening, assistant: 'Rift AI', demo: 'rift', page, onScreen: screens[page] ?? [], focus: null, settings: { assistant: { always: [] } }, ...extra },
      },
      expect: { never: [REFUSAL], ...expect },
    },
  });
  return [
    ...Object.entries(ACTIONS).flatMap(([action, own]) =>
      LEVELS.flatMap((level) => {
        if ((own[level]?.length ?? 0) < FEWEST) throw new Error(`${action} has ${own[level]?.length ?? 0} ${level} wordings in scale-cases.mjs, not ${FEWEST}.`);
        const named = JSON.parse(JSON.stringify(own[level]).replaceAll('ORDER', orders[action] ?? 'ORDER'));
        return named.map(([words, expect]) => ask(`${action}, ${level}: ${words}`, words, own, TYPES[own.type][level]({ action, ...own }, expect)));
      }),
    ),
    ...THEN.map(([what, answer, { has, ...rest }]) =>
      ask(`add-customer, medium, then ${what}: ${answer}`, [BOB, ONE_THING, answer], ACTIONS['add-customer'], made({ action: 'add-customer' }, { has: ['[Bb]ob [Ss]mith', 'bobsmith@mail\\.example', '222 222 1111', ...has], ...rest }))),
  ];
}
