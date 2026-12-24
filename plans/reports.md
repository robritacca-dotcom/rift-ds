# Reports, for the Rift demo

Status: 2026-12-23, built, R1 to R4, with the six reports the owner asked it be cut to. A person can type a saved report's name (decision 2 below). It is the detail behind the "Reports" line of the master plan's Phase 4 (`master-plan.md`), and it follows `ai-layer.md`: every change is one action the page, Rift AI and an agent share.

## What it is

A **Reports** page under Accounts in the rail's Money section, with its own section on the Dashboard. It opens with a sub nav of reports beside the rail, and the report picked fills the page. Reports come seeded, a person can save their own, and Rift AI can build one from a sentence.

**A report is a definition, never a set of numbers.** It says which records, which measures, what they are grouped by, which dates, what they are compared with, and how it is drawn. The figures are worked out from the orders each time it opens. So a refunded order moves the profit and loss at once, a saved report never goes stale, and Rift AI cannot invent a figure: it writes the definition, and the page does the sums. This is how its charts already work (`website/src/lib/demos/engine/chart.ts`).

## The page

- **Sub nav:** the library's `SubNavPanel`, in groups: Saved (only once there is one), Financial, Sales, Operations. "All reports" sits at its head: the index, a table of every report with New report in its bar (2026-12-23). On a phone it is the first screen, and a report opens over it, as the site's menus do.
- **Report head:** the name, one line saying what it answers, a dates filter (the demo's own periods, `STATS_PERIODS`), a comparison (the period before, the year before, none), a storefront filter that takes several (category, product, region and segment do too, under Customise), and Customise, Export CSV and Save.
- **Report body:** up to four key figures, one chart where a chart helps, then the table with totals. A line's number opens the orders behind it.
- **Address:** `/demo/reports/<report>`, so each is a link. `/demo/reports` opens All reports, the index.

## The seeded reports

Six, two to a group (owner, 2026-12-23). All six can be worked out from the orders, the records and the accounts as they are.

| Group | Report | What it shows |
|---|---|---|
| Financial | **Profit and loss** | Gross sales, discounts, refunds, net sales, cost of goods, gross profit, shipping, operating expenses, net profit; a column per month, and share of sales |
| Financial | **Receivables aging** | Money owed by customer: current, 1 to 30, 31 to 60, 61 to 90 and over 90 days, by each customer's payment terms |
| Sales | **Sales by product** | Units, net sales, margin and returns, with category subtotals |
| Sales | **Sales by storefront** | The same measures per storefront, with its fee and what is left, and direct sales as a line of their own |
| Operations | **Returns** | Rate and value by product and category |
| Operations | **Delivery** | On time rate, days to ship, days late, by carrier and warehouse |

Left out for now, and a sentence to Rift AI away once it can build one: cash collected, sales tax, sales over time, by region and by rep, discounts and promos, top customers, new and returning.

There is no balance sheet or full cash flow statement: the demo holds no assets or loans, and a report of made-up lines would break the rule that every number comes from a record.

**Operating expenses** come from what already leaves the accounts (payroll, rent, marketing, software and the rest, `website/src/lib/demos/rift-money.ts`), so the profit and loss and the Accounts page never disagree. Stock paid for, transfers, taxes and dividends are not operating expenses.

Two rules the figures keep: cancelled orders count for nothing, as everywhere in the demo, and refunds are taken off once, in the refunds line. The Dashboard's net revenue does not take refunds off, so net sales here is lower; the report names the difference in one line under the figure.

## Saving

- **Save** keeps the report as it is set (dates, filters, columns, grouping) under Saved. A seeded report can never be overwritten, so saving a changed one makes a copy.
- Actions, each with Undo and a line in Activity: `add-report`, `edit-report`, `delete-report`. Pinning a report to the Dashboard comes later.
- They live where the demo's other changes live: for the visit, or for a day once an agent is connected.
- **Shaped by questions:** asked for a report without being told what it shows ("make a report"), Rift AI asks first, on one question card (owner, 2026-12-23): what to look at, what to compare, a chart or not, and what to call it, leaving out what was already said. A request that names a report, or a measure and a breakdown, is built at once.
- **Its name:** told to Rift AI when the report is made, it stays with the report and Save uses it. Otherwise Save asks for it, from the page, the card or the chat, filled in with one written from the definition ("Net sales by region", with its dates when that is taken). Left alone, the name follows the settings; typed, it stays until it is changed (Rename). It is one line of up to 60 characters with no link, email address or markup, and no two reports share one (`REPORT_NAME` in `website/src/lib/demos/report-settings.ts`).

## Building one with AI

"Build me a report of margin by storefront for the last quarter, by month."

1. Rift AI sends a definition through one new tool, `build_report`. The same check that guards charts refuses a column, measure or date that does not exist and says what does.
2. The reader stays where they are (owner, 2026-12-23): the reply says in a sentence what it shows, and the chat card holds its name, what it covers, Save report and **Go to report**, which opens it on its page, marked as not saved. Saving moves nobody either: the saved card ends on Go to report. Only asking to open one ("open the profit and loss") goes straight to it.
3. "Add last year", "only Shopify" or "group it by category" changes the report on screen in place, or the one just built in the chat, instead of starting again.
4. Nothing is kept until the person confirms the save. An agent over MCP builds, reads and saves the same way.

"New report" on the page opens the same choices as a form: records, measures, group by, dates, chart. The form and Rift AI fill in one definition, so neither can do something the other can't.

## Order of work

| Step | What lands | What you check |
|---|---|---|
| R1 | The definition and the sums behind it, the page with its sub nav, and Profit and loss, Sales by product, Sales by storefront | The page's look, and that its totals agree with the Dashboard and Orders |
| R2 | The other three reports, comparison, drill to orders, Export CSV | Each report reads true |
| R3 | Save, update and delete, from the page, Rift AI and an agent | Save from each, Undo from another |
| R4 | `build_report` in the chat and over MCP, the New report form, follow-up changes | Ten plain-English asks, on Haiku |

It builds on the record editing and the accounts, both of which are in place.

**What the library gained for it:** `Table`'s `pinFirstColumn`, so a statement of twelve months keeps its line names in view, and `StackedBarChart`'s `stacked={false}`, two measures side by side.

## Decisions for the owner

1. **Which side the sub nav sits on.** Built on the left, for the owner to confirm: beside the rail, where the library's own second level goes. The right is where a record and Rift AI open, so a sub nav there would be pushed around or covered.
2. **Typed names.** Decided 2026-12-23: allowed for saved reports, kept for a day with the rest of the demo store, and /privacy says so. Products, customers and storefronts are still added from the lists the demo has.
