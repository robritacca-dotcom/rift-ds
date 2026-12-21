# Parking demo: Kestrel Valley General's six lots

Status: 2026-12-20, rewritten around the head of parking's needs. Nothing is built. The owner chose this demo over the Freshbos fork on 2026-12-20, so it is step 6 of [`master-plan.md`](master-plan.md)'s sequence. This file owns the demo's order of work, its status and its open decisions; [`ai-layer.md`](ai-layer.md) owns the design it keeps, word for word: one declaration of the app, every capability written once and shared by Rift AI and an agent over MCP, every change on a card, confirmed, toasted and undoable. Read all three before working on it.

**Phase 1 is a throwaway HTML and CSS mock, and nothing else starts until the owner calls it good.**

## The goal

The master plan's three goals, proved on a third business:

1. **First-party AI and MCP AI read and write consistently**, now over data that changes on its own (cars arrive and leave) as well as through actions.
2. **Building makes it true.** Every page, action and workflow lands through the `new-demo-*` recipes; plumbing a recipe cannot reach is fixed in the framework first.
3. **The recipe stays consumable.** Built on public `rift-ds` exports and `rift-ds/app`; what it teaches lands in the package.

And one of its own: **show that a Rift app can be a premium, spatial executive product**, by adding a 3D view and perhaps a layout or two, without leaving the system.

**Fully Rift** (owner, 2026-12-20): every screen is Rift's components on Rift's tokens in the one `AppLayout` shell. Only two things are new: **the 3D view**, which lives in the website, and **any layout Rift lacks**, which is added to the library (a component, a block or a layout mode), never drawn as a one-off. Anything else the demo finds missing is a library gap, fixed in the library.

## The person, and what they need

**The head of parking at Kestrel Valley General**, an executive. They run parking as a business and a service at once: it earns money and costs money, and it is often the first and last thing a patient sees of the hospital. They want **big-picture parking management**: one place to see everything, compare it, notice what is wrong and act.

In the owner's words, as that person:
- "I want to know the financials of my lot."
- "The current status of it, all current stats, but also understanding how it's doing today vs yesterday."
- "I want full control over the lot."
- "See who's there: attendants, security guards."
- "Spot anomalies."

Six needs follow. Each is a part of the app, not a page: most appear on the Overview in summary and have a page of their own in full.

### 1. The money

- **Revenue:** today so far, this week, month, quarter and year; by lot, rate band, payment type (card, app, cash, permit deduction, validation) and kind of visitor (patient, visitor, staff, contractor).
- **Cost:** staff hours and overtime, equipment and maintenance, card fees, cleaning, snow clearing, utilities, so every lot has a **net** figure.
- **Revenue per space per day**, the measure that compares a small lot with a big garage.
- **Against plan:** a budget per lot per month, actual against budget, and the forecast to month end and year end.
- **What it gives away:** validations, free oncology and dialysis parking, compassionate exits, write-offs: a cost the hospital chooses, with its trend.
- **What it loses, lot by lot:** the leaks differ with each lot's technology (see "How each lot is run"): exits with no payment and gates left up in a gated lot; cars parked without a ticket or past their time in a pay-and-display lot; plate sessions never paid in a plate-reading lot; lost tickets, cash short at a booth, and what each outage cost. One **leak table** ranks the lots by money lost and says why.
- **Passes and permits:** monthly pass and permit income, how many are active, how often holders actually park, the waiting list.
- **Fines:** citations written, paid, appealed, cancelled and sent to collections, and the income from them, by lot.

### 2. Status now, and how it compares

- **Every current figure,** for the campus and each lot: spaces free, occupancy, arrivals and departures in the last hour, cars queued at each gate and the wait, average stay so far, turnover (cars per space per day), cars turned away from a full lot, EV chargers in use, accessible spaces free, gates online, open issues, staff on duty. And by how each lot is run: **compliance** (the share of parked cars that have paid or hold a pass) in a pay-and-display or plate-reading lot, unpaid plate sessions, pay machines working, pass holders parked against the passes sold, citations written today.
- **Comparison is a control on every figure and chart,** not a feature of one page: against yesterday (the default), the same day last week, the same day last year, a typical day for this weekday and season, the budget, or the forecast. A figure shows its delta; a chart overlays the comparison's curve.
- **Each figure says which way it is going,** whether that is good, and why where the data knows (a gate was down, a clinic day, snow).
- **The day so far, in words:** the short paragraph a manager would write at 3pm, worked out from the data.
- **Peaks:** when each lot filled today, how long it stayed full, when it will empty.

### 3. Full control

Everything a person can set in the real operation, each a catalogue action with a preview, Confirm and Undo, from the page, Rift AI or an agent (the list is under "Actions"):
- **Prices:** rates, bands, promotions, event rates, concessions; now or scheduled.
- **Opening:** hours, holiday hours, closures of a lot, level or zone; opening and closing now.
- **Capacity:** holds, spaces out of service, space types, overflow.
- **Traffic:** where the signs point, opening a gate.
- **People:** the rota, cover, who is on which booth, patrol routes.
- **Passes and permits:** the pass products and their prices, issue, suspend, move, the waiting list.
- **Enforcement:** the fine schedule, patrol plans, citations cancelled or upheld on appeal, sending unpaid fines to collections, appeals.
- **How a lot is run:** which payment methods it takes, and a what-if for changing its technology (turning D from pay-and-display into a gated lot: what it would cost and what it would stop leaking).
- **Issues:** assign, escalate, resolve, draft a work order.
- **Standing rules** (decision 1): "when Lot A is 95% full, point its signs to E", turned on and off by the person.

### 4. Who is there

- **On duty now:** every attendant, supervisor, valet, technician and security officer on shift, the post the rota gives them (a booth, a lot, a patrol round, a break), and until when. Never where they actually are: the app does not track people (decision below).
- **Coverage:** booths unstaffed now, a gap in a shift later today, overtime building this week.
- **Enforcement:** officers on foot, the rounds they have logged (each lot's last check), and citations each has written today.
- **Security:** patrol rounds done and missed, each lot's last check, the issues they are on, response times.
- **Performance:** transactions per attendant, cash variance per booth, response time per officer, behind a sensitive-read permission.
- **All fake:** names from a fixed fictional list, no photos (initials or `PixelAvatar`).

### 5. Anomalies

What the system notices before a person would. Each is an issue of its own kind, worked out from the data, with **how sure** it is, **why** (today's line against the expected curve, the before and after) and suggested actions:
- **Occupancy off its curve:** a lot far fuller or emptier than usual at this hour (an unlogged closure, an event, a sensor drifting).
- **Money off its line:** revenue below what occupancy implies (leakage), a booth's cash short, a spike in write-offs or validations at one clinic.
- **Counting off its line:** a space sensor stuck on taken, a gate count that has drifted from a patrol's count, sensors and gate counts that disagree, an estimated lot not counted for hours.
- **Compliance off its line:** a pay-and-display lot where paid tickets fall while occupancy holds (a pay machine down, or a patrol skipped), citations falling to nothing in a lot no one has checked, a pay-by-space lot whose occupied but unpaid spaces climb.
- **Passes:** more pass holders parked than the lot can hold (oversold), a pass used in a lot it is not valid for, a pass holder who never parks.
- **Fines:** appeals upheld far more often in one lot (bad signs or a faulty machine), one officer's cancellations far above the others.
- **Gates:** a barrier raised with no transaction, a gate that keeps faulting, an exit queue building.
- **Spaces:** a sensored space occupied for days (stuck sensor or an abandoned car, either way worth a look), a pass-only area holding more cars than the passes in use.
- **People:** a missed patrol round, a booth unstaffed in its shift, a slow response.
- **Capacity:** a lot that will fill before its usual time today.

### 6. The big picture

- **Trends** over months and years: volume, revenue, net, utilisation, turnover, service, by lot.
- **Lots side by side** on the same measures.
- **What if:** what a rate change, a closure, a new lot or better counting in a lot would do, as a preview that changes nothing.
- **The monthly report** for the hospital's leadership, drafted by Rift AI from the data, every figure linked to its source.
- **Service beside money:** time from arrival to a space, gate wait, accessible spaces free near the entrance, complaints. A hospital is judged on both.

## Organised by lot: Home rolls it up (owner, 2026-12-20)

**Data is organised by lot.** Each lot is a place of its own in the app, with its own sections, and **Home** is what rolls every lot up into the campus. The two are the same sections at two scopes, so a figure on Home always breaks down into the lots, and a lot's figure always adds up into Home.

**The scope is the first choice, the section the second:**
- **The navigation:** Home, then the six lots (each with its status at a glance), in the app's sidebar (`AppSidebar`).
- **The breadcrumb switcher** ("Kestrel Valley General / Lot B") changes the scope and keeps the section: from Lot B's Money, picking Lot D opens Lot D's Money; picking All lots opens Home's Money.
- **The sections** are tabs along the top of the page, the same names at both scopes where they apply.

**Home's sections** (the roll-up):

| Section | What it holds |
|---|---|
| **Overview** | The executive summary over the campus model: money, status against the comparison, the day in words, anomalies, who is on duty, and the six lots as rows that open each lot |
| **Operations** | The reference's map-first view across every lot: issue chips, pins, the detail panel with suggested actions, the timeline, and an issue's session page |
| **Money** | Revenue, cost and net for the campus and by lot, against the comparison and the budget; the leak table ranking the lots; given away and lost; pass and fine income |
| **Enforcement** | Compliance and citations across the lots that are enforced, lot against lot; appeals, collections, the fine schedule |
| **People** | The whole rota, coverage gaps, rounds logged, performance (sensitive) |
| **Trends** | The big picture: measures over years, the lots side by side, service beside money |
| **Reports** | The monthly report, drafted by Rift AI, with sources |
| **Rules**, **Activity** and **Permissions** | Standing rules (decision 1) and the `activity` and `permissions` blocks |

**A lot's sections** (each lot's own; a section a lot has no use for is not shown):

| Section | What it holds | Which lots |
|---|---|---|
| **Overview** | That lot's summary with the model eased to it: its money, its live status within what it can count, its issues and anomalies, who is posted there, its rates and hours now, and its levels or zones as a strip | All |
| **Spaces** | How it counts and how sure it is (sensors offline, a gate count drifting, when it was last counted), free and taken by level or zone, space types, the spaces out of service | All; the detail depends on how the lot counts |
| **Money** | The lot's revenue, cost and net against the comparison and its budget, by rate band and payment type, its leaks by cause | All |
| **Issues** | The lot's issues and anomalies, and its own map-first operations view | All |
| **Enforcement** | Compliance, citations, rounds logged, unpaid spaces | D, E, F (the lots not held by a gate) |
| **Rates and hours** | The rate card, its history, scheduled changes, promotions, weekly and holiday hours, planned closures | All |
| **Passes** | The pass products valid here, holders, usage against capacity, oversell | C, and B's monthly passes |
| **People** | The lot's posts on the rota, today's shifts, coverage gaps | All |
| **Setup** | Levels, zones, space types, gates and equipment, payment methods, with the model beside the form | All |

**The model follows the scope:** on Home it shows the campus; inside a lot it eases to that lot and dims the rest. Operations is a section at both scopes, so working an issue never leaves the lot it belongs to.

## The look

**The reference** (owner, 2026-12-20) sets the layout and feel only. No name, wording, imagery or code of theirs comes into the demo.

**The feel:** a car's dashboard, as in Tesla's. A clean UI over a model of the place. Dark, calm and spatial; thin chrome; colour kept for what is wrong. The demo opens in dark mode and works in light.

### The Overview

- **The top bar:** "Kestrel Valley General / All lots" as the breadcrumb switcher, Home's section tabs, and the **comparison picker** (vs yesterday by default) with the period.
- **The model** as the backdrop, the campus coloured by status, anomalies as pins.
- **Over it, in panels:**
  - **The money:** revenue today against the comparison, net, against budget, the month's forecast, and the top leak.
  - **Now:** spaces free, occupancy, queues, cars turned away, gates online, each with its delta.
  - **The day so far,** in words.
  - **Anomalies,** most serious first, each with its confidence and one suggested action.
  - **On duty:** who is where, and any gap.
  - **The six lots** as compact rows: status, occupancy as far as each lot can count, revenue today and its delta, issues. Each opens that lot.
- Every figure and row opens the page or lot behind it.

### Operations

- **The top bar:** the breadcrumb switcher, **filter chips by kind of issue, each with a count** (All, Anomaly, Lot full, Gate down, Payment, Lost ticket, Intercom, Blocked space), and **Map / List**.
- **The model**, edge to edge, with a **conditions pill** ("Snow from 3pm, expect slow exits"; "Clinic day: Lot D fills by 9:30"), **pins** for open issues, a **callout** on the selected one ("Gate 2 down 14 min"), and perhaps three small buttons: zoom in, zoom out, back to the campus (decision 5).
- **The detail panel** on the right, for the selected issue or lot:
  1. a title and where it is ("Gate 2, north exit, Lot B")
  2. three figures (how full, how long, the risk now)
  3. what happened, in plain words
  4. the evidence: today against a typical day, the fault log, a before and after
  5. the impact, in an error callout ("Exits queue onto Kestrel Road; ER drop-offs blocked")
  6. **suggested actions**, each a catalogue action with its own button, and a deadline line where one applies ("Before the 3pm shift change")
- **The timeline** along the bottom: play, the moment shown, the ranges (Now, 24 h, 3 days, 7 days, 30 days), an activity strip with incidents as markers, the future as well as the past, and **a forecast chip** ("Next: Lot B full at 11:40"). It drives the model and the panel.
- **An issue's page, a working session:** the panel's content at full width, Rift AI's composer at the foot scoped to the issue, and a rail of what the session produced: figures, evidence, drafts (templates; nothing is sent) and which team has it. The panel is the docked `Drawer`, and its header opens this page.

### The other sections

Ordinary 2D Rift, laid out as "Organised by lot" lists them: Home's sections roll up, each lot's sections hold its own detail, and every table of lots on Home opens the lot.

**Lot status** uses the five status roles: open (positive, under 70%), busy (warning, 70 to 95%), full (error, 95% or more), closed by an action (neutral, with its reason), offline (a gate or sensor down; neutral, with an issue pin). The action colour marks only what is selected.

**A phone** gets the Overview as a list of panels with a short model band, Operations as the List with the panel as a sheet, and every page in its phone form. No control goes missing.

### More references (owner, 2026-12-20)

A second set of screens, mostly map-first and 3D operations products (power lines, mines, a city watch desk, a power grid, a factory yard, an airport, a financial network, open-source intelligence). As before, they set direction only: no name, wording, imagery or code comes in. What each teaches the parking demo, in the order recommended for the next mock round:

1. **A question page with numbers you can trust.** A page that opens on one big line ("Ask anything about…"), a composer and six suggested questions; each answer shows the figure, a chart, where every number came from, and follow-up chips. For parking: **Ask** at both scopes, where every figure in an answer is tagged by how it was counted: **Measured** (a sensor, a gate count), **Estimated** (D, with its range) or **Worked out** (a forecast, a total). This is the counting rule made visible in Rift AI, and the strongest idea in the set.
2. **Live measures on a lot's card, each with its source.** An asset card ("3 of 6", with previous and next) listing its live measures, each with a sparkline, its value, its source and whether it was measured or derived. For parking: a lot's card on the model and in its Overview, with "Lot 2 of 6" stepping between lots, and each measure naming its source ("Gate counter, north entry", "Patrol count, Dana K., 13:50").
3. **Figures written on the model.** Labels pinned to the place, each a name in capitals over its live figure, a status word and sometimes a sparkline ("WESTFIELD PEAKERS 464 MW · FUEL LIMITED"). For parking: each lot's label becomes "LOT B · 39 FREE · BUSY" with its curve, and a gate's "NORTH EXIT · DOWN 14 MIN". `MapCallout` already draws this shape.
4. **A right rail ordered Conditions, Alerts, Recommended, Plans.** Each recommended item has its own Plan button; plans in progress show time left. For parking, on Home and in each lot: Conditions (weather, clinic day, events), Alerts, Recommended (catalogue actions), and **Jobs** (a technician sent, a closure under way, a patrol round), with a jobs timeline of the day beneath the model.
5. **A forecast drawn on the model.** The reference drew a wildfire's front at +1 h, +3 h and +6 h. For parking: a lot's fill drawn ahead in time ("full at 11:40", "+1 h: 96%"), and an exit queue drawn growing along its road, from the same forecast function as the timeline.
6. **A what-if knob with one question.** A slider for tonight's low and a question beneath it ("What runs out first tonight?") with the answers as choices. For parking: "Snow from 15:00, how much?" or "Cut Lot B's rate by…", answering "Which lot fills first?" on the model and in the figures, changing nothing.
7. **Data as height on the model.** Columns rising from each region, height for a measure. For parking: a Money layer where each lot's revenue today (or its leak) rises as a column, which turns the leak table into something you see at a glance.
8. **A bottom strip of three working charts.** A city desk's grid load by district, calls per five minutes with what callers report, and field units by state. For parking: occupancy by lot as bars, intercom and phone calls per 15 minutes with what callers report, and staff by assignment (on post, on a job, free) from the rota, never by location.
9. **Hazard zones with a likelihood.** Rings and dashed zones over the map, each labelled with a percentage ("Dust at fence line, 95%"). For parking: snow load on the open lots, a construction zone in D, the queue risk on Kestrel Road, each as a zone with its likelihood.
10. **A speed control on the replay.** Live, or 60×, 300×, 900×, beside play. The timeline gets it.
11. **Calm light mode works too.** A factory yard shown in light mode, with a process stepper and a dock schedule against a now line, reads just as well. The demo keeps working in light, and a lot's gate or closure schedule can borrow the schedule-against-now shape.
12. **Depth of field.** A tilt-shift blur at the edges makes a model feel like a miniature. Cheap to try in the mock; in the build it needs an MIT post-processing package and a cost check.

**What to leave out:**
- **Tracking and surveillance:** live camera feeds, aircraft and vehicle positions, anything that follows a car or a person. Out by the no-tracking rule.
- **The military heads-up look:** all-caps monospace everywhere, scanlines, coordinates in the corners. The demo stays calm Rift: capitals only for labels on the model, and the rest in Rift's type.
- **Satellite imagery and real maps:** licensed, and the campus is fictional. The model stays stylised.

## The 3D view

### A dashboard model, not a viewer (owner, 2026-12-20)

- **It shows; nobody steers it.** No orbit, dragging, NavCube or layers. The camera moves itself, eased. At most three buttons (decision 5).
- **It follows the app:**
  - Pick a lot anywhere (a row, a card, the panel, Rift AI, an agent) and the camera eases to it while the others dim; pick none and it eases back.
  - Spaces fill and empty with the live count, as far as the lot knows it: each space where there are sensors, the lot filled to its count where it counts at gates, faded with a range where it is estimated, greyed where it is not counted.
  - A closed lot greys out and its barrier drops; an offline gate pulses softly; held spaces take the held colour; a rate cut shows a short-lived tag.
  - Anomalies and issues are pins.
  - The timeline replays any moment on it.
  - A preview shows on it before Confirm; Undo puts it back.
- **Optional:** tapping a lot or a pin selects it, as its row would.
- **Nothing extra for the assistants:** "show me Lot B" is the app's select-a-lot control; the model follows.

### Where the model sits on the page (owner, 2026-12-20)

**The owner's concern:** a model behind the content can bleed into it and make it hard to read. So at least one layout keeps the 3D in a defined section of its own, with every panel on a solid surface and nothing drawn over the model but its own pins. The mock offers four, switchable in its mock bar, on Home's Overview and every lot's Overview:

| Layout | The model | The content | Good for |
|---|---|---|---|
| **Backdrop** | Behind everything, edge to edge | Panels float over it | The most immersive; the hardest to read, and what raised the concern |
| **Card** (the mock's default) | A bordered section in the centre column | Panels left and right, the day in words under the model, the lots along the bottom | A dashboard first, with the model as its centrepiece |
| **Split** | The left side, full height, with the lots beneath it | One scrolling column on the right: the day in words, money, now, anomalies, on duty | Reading and acting; the model always in view |
| **Band** | A wide strip across the top | A three-column dashboard below, the lots along the bottom | The most conventional dashboard; the model as a header |

In every contained layout the model is framed to its section's shape, so the whole campus fits whatever the section's size, and a selected lot still eases into view. Operations stays map-first for now (decision 11).

### The scene

- **Stylised, not photographic.** The reference uses satellite imagery and terrain, which carry their providers' licences. The campus is drawn from its own geometry: a dark ground, faint roads and paths, trees as simple shapes.
- **The hospital block** in the middle in an x-ray look (edges over a faint fill), so the lots are the subject.
- **Six lots:** surface lots as slabs, garages as stacked levels, about 1,800 spaces as instanced tiles. No people and no individual cars: the model shows spaces, counts and equipment only. Each lot's technology is visible at a glance: barriers and booths at a gated lot, pay machines in a pay-and-display lot, the pay-by-space signs and sensors at E, the valet stand. In a pay-and-display or plate-reading lot, a space can show unpaid, and today's citations as faint dots.
- **Soft light, a contact shadow, one neutral material.** Colour only where it means something, read from the tokens and repainted when the theme or mode changes.
- **Pins and callouts are HTML over the canvas,** crisp and themed, using Rift's parts (`MapCallout`, `Badge`, `StatusDot`) where they fit.

### The engine: three.js, MIT only

**MIT packages only** (owner, 2026-12-20). That rules out xeokit, tried in `/labs/raceway-chat`: 2.x (`@xeokit/xeokit-sdk`) is AGPL-3.0, and V3 (`@xeokit/sdk`) is `0.1.5-alpha`, last published 2025-04-23, with no code or licence in its package.

| Package (checked 2026-12-20) | Licence | What it gives |
|---|---|---|
| `three` 0.187 | MIT | The renderer, instanced meshes, materials |
| `@react-three/fiber` 9.x | MIT | The scene as React 19, inside the page's providers |
| `@react-three/drei` 10.x | MIT | `Instances`, `Edges`, `ContactShadows`, `Html` |

From the raceway lab, ideas only: geometry from code with nothing downloaded, token colours read live (`MepViewer.tsx`'s `readToken`), the x-ray look, a short build animation. Everything 3D stays in the website, never in the `rift-ds` package.

### Cost, motion and access

- **Cost:** loaded through `deferComponent`, preloaded once the page is interactive; rendered on demand (a frame only while easing or after a change), so a resting page costs nothing; stopped off screen and in a hidden tab; a row in `scripts/route-budget.json`.
- **Motion:** still between changes (decision 4); with reduced motion, no build animation and every ease is instant.
- **Access:** the canvas is decoration (`aria-hidden`). The panels, rows and pins (real buttons) carry everything. A still picture stands in without WebGL.

## The business and its data

**Kestrel Valley General Hospital** is made up, in a made-up town. Every person, figure and event is invented and seeded the same way every time, with dates relative to today.

### The six lots

| Lot | Shape | How it is run | Its character |
|---|---|---|---|
| A, Emergency | Small surface lot by the ER doors | **Gated, ticket:** a ticket on entry, pay at a machine or the exit lane, first 30 minutes free at the barrier | Short stays, fills first |
| B, Main visitor garage | Four levels | **Gated, ticketless:** a card tapped in and out, a sensor and bay light over every space, pay stations and the app | The revenue engine, busy 10am to 3pm |
| C, Staff garage | Three levels | **Gated, pass only:** staff permits and monthly passes by access card, a staffed booth at shift change | Full at shift change |
| D, Outpatient | Surface lot | **Pay and display:** free in and out; buy time at a machine or the app and show it; enforced on foot | Arrivals on the hour |
| E, Overflow | Far surface lot | **Pay by space, open:** free in and out, a sensor over every space, and the visitor pays for their space number by app or at a pay station; enforced on foot | Quiet, the surge valve |
| F, Accessible and valet | Small lot at the main entrance | **Mixed:** valet at a flat fee by ticket and key log, plus free time-limited accessible spaces, enforced on foot | Steady by day |

### How each lot is run

The six lots use four ways of controlling entry and taking payment, so the head of parking can compare them, and the data each produces differs:

| Kind | Entry and exit | What it knows exactly | Where it leaks | How it is enforced |
|---|---|---|---|---|
| **Gated, ticket or ticketless** (A, B, C) | No way in or out without a ticket, card or pass | Every entry, exit and stay; queues at each lane | Gates raised by hand with no transaction, tailgating, lost tickets at the minimum fee, cash short at a booth, a gate left up in an outage | Rarely needed: the barrier is the control |
| **Pay and display** (D) | Free in and out | Tickets sold; occupancy only from sensors or a patrol's count | Cars with no ticket or past their time, a broken pay machine | Officers on foot check displays and write citations |
| **Pay by space, open** (E) | Free in and out; each space sensored and paid for by its number | Which spaces are occupied and which are paid, never which car | Occupied spaces with no payment | Officers are sent to the unpaid spaces |
| **Valet and mixed** (F) | Valet takes the keys; accessible spaces are free and timed | Every valet ticket and key; accessible stays only by patrol | A valet ticket never charged, overstays in accessible spaces | Officers on foot |

**Payment methods,** per lot: card at the gate or a machine, cash at a staffed booth or machine, the app, a monthly pass or staff permit, a clinic's validation. Each lot takes a subset, which the exec can change.

### How each lot counts its spaces (owner, 2026-12-20)

**The campus is deliberately uneven, to show the range** (owner, 2026-12-20): at least one lot is high tech and at least one is very low tech.
- **High tech:** Garage B (a sensor and bay light over every space, free counts per level, ticketless, the app) and Overflow E (a sensor over every space, paid by space number through the app).
- **Middle:** A and C, gated, counting cars at the gates.
- **Low tech:** Outpatient D, pay and display. Free in and out, paper tickets on the dashboard from two machines, no counting of any kind. Nobody can know its exact count: only an estimate from tickets sold and the last foot patrol's count, which misses every car that never paid.

Every page shows the tier, so the head of parking sees what each lot can and cannot tell them, and what upgrading it would reveal.

Counting is separate from payment, and the lots differ in what they know. Some have a sensor over every space and know exactly which spaces are taken; some count cars at the gates and know how many but not which; some only estimate; one does not count at all. **The app never claims more than a lot knows:** every figure carries how it was counted, and the model draws only what is known.

| How it counts | Lots | What it knows | How sure | How it shows on the model |
|---|---|---|---|---|
| **A sensor over every space** | B (with a bay light over each space and free counts per level), E (matched to payments by space number), F's accessible spaces | Which spaces are taken, since when, and each level's free count | Exact, except a sensor that is offline or has drifted | Each space in its state |
| **Gate counts** (in minus out) | A, C (by access card) | How many cars are inside, not where | Exact at the gate; drifts when a gate is raised by hand or a car tailgates, until someone corrects it | The lot filled to its count as a level, with no space picked out |
| **Estimated** | D | Roughly how many, worked out from tickets sold plus the last patrol's count | A range, wider the longer since the last count, and it undercounts the cars that never paid | The lot faded, with the estimate as a range ("about 70 to 85%") and when it was last counted |
| **Not counted** | F's valet area (only the key log) and any lot whose counting is down | Nothing live | None | The lot greyed out and marked "Not counted" |

**What follows from it:**
- **Campus figures say what they include:** "312 free in counted lots, about 40 more estimated in D". A figure built on an estimate shows its range.
- **Leaks depend on counting:** a lot that does not count cannot see the cars that never paid. D's leak is found by comparing the patrol's counts with tickets sold, which is why a missed patrol is an anomaly.
- **Counting has its own health:** sensors offline, gate counts that need correcting, how long since an estimated lot was last counted. It shows beside each lot's status.
- **Upgrades are a what-if:** "Add sensors to D" or "add gate counts to F" as a preview of what it would cost and what it would reveal, which changes nothing.
- **It changes over time** and is part of the history: B's bay sensors were added when it went ticketless in year four; before that B counted at its gates.

**Technology changes over time** and is part of the history: B became ticketless with bay sensors in year four, E was opened as pay by space in year two, and D's machines were replaced in year three (card added; cash kept).

### The records

- **Lots, levels, zones and spaces** (about 1,800, each typed: standard, accessible, EV, staff, motorcycle, reserved), with opening hours, height limits, payment methods, entrances and exits.
- **Counting:** each lot's counting method; each space sensor with its state (working, offline, drifting) and its readings; gate counts and every correction made to them; patrol counts with their time and officer; the estimates and their ranges.
- **Gates, booths and machines,** each with its equipment (barrier, ticket machine, card reader, space sensor, pay station, pay-and-display machine, intercom) and a status (online, degraded, offline); booths staffed or unattended; each lot's payment methods.
- **Rate cards:** bands (day, evening, overnight, weekend, holiday), each with a first-hour price, a price per hour after, a daily maximum and a grace period, with the full history of what applied when.
- **Concessions:** patient and visitor validations, long-stay family passes, free oncology and dialysis parking, compassionate exits, staff permit tiers, volunteer passes.
- **Pass products:** the monthly pass (public, for long-stay families, contractors and regular outpatients), the multi-day pass, and staff permits by tier (day, night, resident, volunteer), each with a price, the lots it is valid in, a cap and how far it may be oversold (passes sold against spaces, since not every holder parks every day).
- **Passes and permits:** about 2,500 staff permits and about 400 monthly passes, each with its product, holder (fictional), access card, status (active, suspended, lapsed, cancelled), start, renewal and how it is paid (payroll deduction, card each month); every use of a pass; renewals, cancellations and the waiting list.
- **Citations:** each with a lot, a space or zone, a kind (no payment, expired display, overstay, wrong lot for a pass, no pass in a pass-only area, accessible space without a badge, EV space not charging, fire lane, tailgating a gate, unpaid space), who wrote it (an officer, the patrol car), a fine from the fine schedule, and a status (warning, issued, paid, appealed, upheld, cancelled, in collections, written off) with dates.
- **Patrols:** each round an officer logs, the lots covered and when.
- **The fine schedule** and its history.
- **Sessions:** every visit (entry, exit, the ticket, card tap or space paid for, lot, band, concession, amount, payment method), in full for the last 90 days and rolled up hourly behind that.
- **Costs:** staff hours and overtime from the rota, maintenance from the fault log, card fees from the payments, and monthly fixed costs per lot (cleaning, utilities, snow clearing in winter).
- **Budgets:** a monthly budget per lot for revenue and cost, set at the start of each fiscal year.
- **People:** about 40 attendants, supervisors, technicians, valets and security officers, each with a role, a home lot and certifications; the rota (three shifts a day, swaps, sick days, overtime); each shift's post; patrol plans and the rounds logged.
- **Issues:** incidents and calls (gate stuck, lost ticket, payment failed, lot full, accident, damage claim, intercom call, sensor fault, blocked accessible space, a space occupied for days) with lot, gate or space, source, priority, state, owner and timings.
- **Anomalies:** raised by rules over the data (next section), not seeded by hand, except a few planted in the history so there is always something to find.
- **Faults and maintenance,** **events and closures,** and **conditions** (weather, clinic days, holidays, flu season).

### Five years of history, made believable

**Five years, ending today**: any question the head of parking would ask has an honest answer, and the charts look like a real operation. About 1.6 million visits a year; the last 90 days as single sessions, the rest as hourly rollups, a few MB in all. A script writes it once, deterministically, to a compressed file that is checked and never hand-edited.

**What shapes the numbers:**
- **Time of day per lot:** A's two humps; B's 10am to 3pm plateau; C's spikes at 7am, 3pm and 11pm; D on the hour; E quiet unless something overflows; F steady by day.
- **Day of week:** Tuesday and Thursday clinic peaks, quiet Sundays, Monday's backlog.
- **Seasons:** flu season lifts A and B from December to February; summer dips; snow slows exits and costs clearing.
- **Holidays,** each with its own curve.
- **Change over five years:** volume rising gently; two rate rises; Lot E opened in year two; a new EV zone in year three; Garage B ticketless in year four, after which lost tickets fall; costs rising with wages.
- **One-off events you can see:** a gate replacement closing B's north entrance for two weeks, a snowstorm, a health fair, a payment outage that wrote off an afternoon, a construction season halving Lot D.
- **Issues follow the load,** gate faults cluster on old equipment until it is replaced, and people join and leave.
- **Enforcement follows the lot:** D's compliance near 88% with dips when a machine is down or a patrol is short; E's occupied but unpaid spaces near 6%; appeals upheld more often after a sign was missing in D's construction season; a fine rise in year three.
- **Passes:** sold up to about 120% of C's pass spaces, with holders parking about four days in five; families' monthly passes rising in flu season; a waiting list that grows each autumn.
- **Planted anomalies:** a booth whose cash runs short on one person's shifts for a month, a sensor that drifted in C for a week, a run of barrier raises with no transaction at night, a space in E occupied for nine days, a week in D when citations fell to nothing because a patrol was never rostered, and passes in C oversold past what the garage holds on clinic days.

**Words are closed lists:** notes, outcomes, sign messages, reasons and drafts are picked by id, never typed. A store keeps ids, action names, enum values, numbers and dates. Money is a decimal string through `rift-ds/format`, in one currency.

### Live without a feed

The page, Rift AI and an agent must see the same number at the same minute. Nothing streams:
- **Occupancy is a function:** the seed curve (time of day, weekday, season, the lot's character, today's conditions) plus the visit's changes. A closure stops arrivals, a rate cut lifts the curve by a set factor, a hold takes spaces out.
- **Which spaces are taken** comes from seeded functions of the minute, so the model is stable and only the edges change.
- **Compliance, citations and pass use** come from seeded functions of the minute too, per lot and by its technology.
- **Arrivals are not actions:** no log line, no toast.
- **A window, not a timer:** "until 6pm" is a rule with an end, worked out from the clock; Undo removes the rule.
- **What a lot reports** is worked out from the true occupancy through its counting method: exact per space where there are sensors, a count that drifts between corrections at a gate, a range from tickets and the last patrol where it is estimated, nothing where it is not counted. So the gap between what is true and what is known exists in the data, and an anomaly can find it.
- **Comparisons** are the same functions at another day; **the forecast** is the same function forward.
- **Anomalies** are rules run over these functions at the current minute: the same rules for the page, Rift AI and an agent.

## What Rift AI and an agent can do

### Read and analyse

- **Now:** "How is today going?", "What's happening at Lot B?", "Who's on duty, and where?", "Any booths unstaffed?"
- **Against something:** "How's revenue against yesterday?", "Are we on budget this month?", "Is this flu season busier than last?"
- **Leaks:** "Which lot leaks the most, and why?", "How's compliance in D against last week?", "Are we overselling passes in C?"
- **Why:** "Why is Lot C's revenue down today?", "What does this anomaly mean?", "What did the year-four rate rise do to Garage B?"
- **Ahead:** "Which lot fills next?", "Where will we be at month end?", "If we close B's top level next Tuesday, where do the cars go?" (a what-if, which changes nothing)
- **The big picture:** "Which lot earns most per space?", "Which gate fails most, and what has it cost?", "Draft this month's report."
- Figure-heavy answers carry a chart or a table in the card's body (ai-layer principle 7).

### Actions (each on a card: preview, Confirm, toast, Undo)

**Operate now**

| Action | Params (closed) | From → to on the card |
|---|---|---|
| **Change a rate** | lot; band or now; a cut (10, 25, 50%, free) or a listed rate; until | the rate, and the estimated revenue effect, marked as an estimate |
| **Close or reopen** a lot or level | lot, level, reason | status, spaces available |
| **Point the signs elsewhere** | from lot, to lot, message | each entrance sign |
| **Hold spaces** | lot, count, for, until | spaces available |
| **Take a space out of service**, or back | space, reason | the space's state |
| **Assign, swap or cover** an attendant | booth, person, shift | who is on the booth |
| **Send someone** to a lot or gate | person, place, reason | their assignment |
| **Handle an issue or anomaly:** acknowledge, assign, resolve, dismiss, escalate | issue, person, outcome | its state and owner |
| **Open a gate** | gate, reason | the gate, and the session written off |
| **Send a patrol** to a lot | officer, lot | the lot's next check |
| **Decide an appeal**, cancel a citation, send one to collections | citation, outcome, reason | its status and what is owed |
| **Draft a work order, notice or report** | template | the session's drafts (nothing is sent) |

**Set up and edit** (★ in the first build; the rest wait for the owner's pick)
- **Prices:** ★ edit a rate band now or from a date (a new dated row in the history); ★ schedule a rate change; ★ a time-boxed promotion; add or retire a band; edit a concession; an event's flat rate.
- **Hours and closures:** ★ weekly hours with an overnight rule; ★ holiday hours; ★ plan a closure with its overflow preview.
- **Lots:** ★ edit a lot; ★ change space types in bulk, shown on the model; add a level or zone from fixed shapes; add a lot from prepared sites; retire a lot.
- **Gates:** ★ set a gate's state; plan maintenance; make a booth unattended.
- **Counting:** ★ log a manual count for a lot or level; ★ correct a gate count; mark a space sensor out of service; ask for a patrol count.
- **People:** ★ edit the rota; ★ cover a sick day (the preview lists who is free and certified); edit a patrol route; add a staff member from a fictional list; approve overtime.
- **Permits:** ★ issue, suspend or reinstate a staff permit; bulk move a department.
- **Money:** ★ set a lot's monthly budget; write off a session.
- **Passes:** ★ edit a pass product (price, lots, cap, how far it may be oversold); ★ issue, suspend or cancel a pass; offer a waiting-list place; add a pass product.
- **Enforcement:** ★ edit the fine schedule; ★ plan patrols (which lots, how often); set how long a warning lasts before a fine.
- **How a lot is run:** ★ turn a payment method on or off for a lot (the app, cash, card); change a lot's technology only as a what-if, since it is a building project.
- **Issues:** ★ log one by hand; merge duplicates.

**Closed by design:** no free text, no plates and no tracking of any car or person, nothing sent anywhere, no refunds to a card (a write-off is a ledger line).

### Workflows (several actions, one Confirm, one Undo)

- **Surge:** the ER lot is full. Make Lot E free for 2 hours, point A's and B's signs to E, hold 40 spaces in C for the incoming shift.
- **Gate down:** mark the gate offline, point its lot's signs to the next lot, send a technician, let exits through free.
- **Quiet night:** close B's top two levels, move to the overnight rate, put one attendant on two booths.
- **Plug a leak:** D's compliance has fallen. Send an officer now, add a round each afternoon this week, and turn on app payment reminders for the lot.
- **Cover a gap:** a booth unstaffed for the next shift; move the nearest certified attendant and approve their overtime.

### Standing rules (decision 1)

"When Lot A is 95% full, point its signs to E", "When a gate is offline for 10 minutes, send the nearest technician". The person sets each rule up through a card and confirms it once; while it is on, every firing is logged and toasted and can be undone, and the rule can be paused. This needs the framework to run an action under a rule the person confirmed, which ai-layer.md's principles do not yet cover.

### Permissions and roles

Features: Money, Lots, Rates, People, Passes, Enforcement, Issues, Rules. Roles, each with a level per feature: **Head of parking** (everything; the default "you"), **Operations supervisor** (lots, people, issues, gates; reads money), **Finance** (money and rates), **Security lead** (people on patrol, issues), **Enforcement lead** (enforcement, appeals; reads passes and lots). Per-person performance and cash variance are sensitive reads. Each agent starts on Ask first, as in both demos.

## What it adds to Rift

The demo is Rift. Each gap is filled in the library or the framework, with its story, docs page and checks, never in the demo. Phase 1 confirms which are real.

**Layouts:**
1. **A stage layout:** a full-bleed view (the model, or any canvas or map) under thin chrome, with panels, the docked `Drawer`, a top bar and a bottom dock over and beside it. Likely an `AppLayout` mode or a block.
2. **The session page:** a record's content in the middle, a chat composer at its foot, a rail of what the session produced. Likely a block.

**Components (assemble first):**
3. **A comparison control and delta:** the picker (vs yesterday, last week, last year, typical, budget, forecast) and a figure's delta with its direction and whether it is good. Check `Stat` and the charts first.
4. **The timeline scrubber:** play, moment, ranges, activity strip with markers, the future shaded, a forecast chip. Assemble from `BarChart` or `Sparkline`, `Slider`, `SegmentedControl` and `Chip`.
5. **A count on a filter chip.**
6. **Suggested action rows:** icon, title, detail and one button, with a deadline line above. Check `DecisionRow` and `List`.
7. **Stat tiles with a tone,** and a floating conditions pill.
8. **An anomaly's evidence:** today's line against its expected band, with the gap marked. Check `AreaChart` and `LineChart` first.

9. **A league table** (the leak table): lots ranked on one measure with its causes split out. Check `BarChart`, `StackedBarChart` and `DataTable` first.

**Framework (`rift-ds/app`):**
10. **Derived, time-varying state:** values worked out from records and the clock that the context, the overview, the previews and the comparisons all read.
11. **Effects with an end:** a rule that lapses, shown, listed and undoable before and after.
12. **An estimate on a card:** a forecast fact says so.
13. **A chart in a card's body,** if the body slot does not take one yet.
14. **Raised findings:** anomalies as a kind of record the app works out, with confidence and evidence, that the context and an agent's overview list.
15. **Standing rules,** if decision 1 brings them in.
16. **A what-if:** a preview with no apply, for planning.

## The order of work

Each phase ends with something the owner tries; the next starts only on the owner's word.

### Phase 1: the mock (throwaway HTML and CSS, until it is good)

Find the look and the feel cheaply, before any React, data or plumbing.

- **Where:** `parking-mock.local/` at the repo root, kept out of git by `.gitignore`'s `*.local`, opened in the browser pane through a one-line local static server.
- **What:** plain HTML and CSS and a few small scripts; no build, no React, no package. It links Rift's token CSS from `src/tokens/`, so the colours, type and spacing are Rift's, and redraws a few Rift shapes by hand. Fake data inline.
- **Screens,** at desktop and phone widths:
  1. **Home's Overview**, the executive's summary over the model, with "vs yesterday" on, and **a lot's Overview** (Garage B and Lot D, to show the high and low tech side by side)
  2. **Operations** with the panel open on a gate-down issue and the timeline
  3. **Operations' List**
  4. an **issue's page**
  5. a rough **Money** page with the leak table, and a rough **Enforcement** page
- **Light 3D to experiment with:** three.js only (MIT, vendored as one module file from its npm package with its licence), drawing the campus a few ways behind a small switch: a low-poly isometric campus with soft light; a tilted top-down map look closer to the reference; an x-ray, outline-only look; spaces as dots. And the motion: easing to a lot, a day replaying, a lot greying out, a pin appearing.
- **The owner judges:** the feel, which 3D look, how much motion, the two levels and how they connect, how the panels sit over the model, the phone form. We iterate on the owner's notes for as many rounds as it takes.
- **Done when** the owner calls it good. The chosen look, the layouts and the decisions it settles go back into this plan. The mock is never ported; only its decisions are.

### Phase 2: the data and the engine

The seed generator, with a test that the charts have the shapes above and the planted anomalies are found; the occupancy, comparison and forecast functions, with a test that the page, the route and MCP get the same figure at the same minute; the anomaly rules; the records; the registry row, catalogue and app row through `new-demo`, declared on `rift-ds/app` (decision 2). Framework gaps 10 to 14 are built here, in the framework.

### Phase 3: the layouts and component gaps, in the library

The gaps Phase 1 confirmed (1 to 9), each through `new-component` or as a block or layout mode, with stories, a docs page, the keyboard and focus contracts and a release note. They touch the library, not the demo, so they can run in their own sessions beside Phase 2.

### Phase 4: the 2D app

Every page through `new-demo-page`, so the nav, the search, Rift AI's page awareness and the agent's overview know them with no prompt written, on Phase 3's layouts, with a still picture holding the model's place.

### Phase 5: the 3D view in the app

The chosen look rebuilt in `@react-three/fiber` and drei, following the selected lot, the live counts, the pins, the timeline and the previews; deferred, budgeted, on demand, reduced-motion safe.

### Phase 6: the actions, workflows and AI

The operational actions and the starred edits first, then the owner's picks; the workflows; the issue page's session chat; the what-ifs and the report draft; standing rules if decision 1 brings them in. One `new-demo-action` per row and one `new-demo-workflow` per workflow, each with a round trip from the page, Rift AI and an agent.

### Phase 7: the checks, then ship

A round-trip test file like each demo's; `eval:demos` cases (Haiku, changed cases once while building, the full run only before a ship); axe, a focus walk and the phone layout on every page; both modes and every core theme; the route budget. Then the owner's pass: pair Claude, ask how today is going against yesterday, open the top anomaly, cut Lot B's rate for an hour from the agent, watch the model and the toast, undo it from the page. Then `send`.

## Rules that hold throughout

- **Fully Rift.** A gap is fixed in the library, never worked around in the demo.
- **MIT packages only.**
- **Everything fake,** and every word on screen picked from a list.
- **The action cycle on every write:** a card, Confirm, the toast, Undo. A typed "yes" never applies a change.
- **What Rift AI can do, an agent can do,** with the same result and the same toast.
- **The model is never the only way to see or do anything.**

## Decided

- **It replaces the Freshbos fork** as step 6 of the master plan (owner, 2026-12-20).
- **MIT packages only:** three.js with `@react-three/fiber` and drei; xeokit is out.
- **The hospital** is Kestrel Valley General, all fake.
- **The 3D is a dashboard model,** Tesla-style: it shows and follows, and is not steered.
- **The vibe** is the owner's dark, map-first reference, for layout and feel only.
- **Fully Rift:** only the 3D view and missing layouts are new, and the layouts go into the library.
- **The second set of references** (2026-12-20) is captured under "More references", with what to take and what to leave out.
- **Organised by lot:** each lot has its own sections; Home rolls them up (owner, 2026-12-20).
- **It is for the head of parking:** money, status against a comparison, full control, who is there, anomalies, the big picture.
- **No tracking of cars or people** (owner, 2026-12-20): assume it cannot be done. Lots know counts, spaces, payments, passes and citations; people are known by the rota and the rounds they log. No plates, no live positions, no stays followed car by car.
- **The campus spans the tiers:** high tech (B, E), middle (A, C, F) and very low tech (D, pay and display, unable to know its exact count) (owner, 2026-12-20).
- **Each lot counts its own way** (sensors per space, gate counts, estimated, not counted), and the app never claims more than a lot knows (owner, 2026-12-20).
- **Each lot is run its own way** (gated, pay and display, pay by space, valet), with **monthly passes** beside staff permits and **infractions** tracked per lot, so leaks show lot by lot (owner, 2026-12-20).
- **Phase 1 is a throwaway HTML and CSS mock,** and nothing progresses until the owner calls it good.

## Decisions waiting on the owner

1. **Standing rules:** in scope or not. Recommended: in, after the operational actions, since "full control" for an executive means setting a rule once rather than acting each time.
2. **On `rift-ds/app` or the demo engine.** Recommended: `rift-ds/app`, so `engine/` gains no third user.
3. **Which edits** make the first build, beyond the starred ones.
4. **How much the model moves.** Recommended: still between changes.
5. **Buttons on the model:** none, or zoom in, zoom out and back to the campus. Recommended: the three, in Operations only.
6. **Where the model appears.** Recommended: the Overview (in the layout decision 10 picks), Operations and Lot setup.
7. **How deep the seed goes.** Proposed: five years, single sessions for the last 90 days.
8. **The raceway lab's xeokit,** still a website dependency under the AGPL. Recommended: port its viewer to three.js once this demo's exists.
9. **When Phase 2 may start** against the master plan's step 1, which still has open checks. Phase 1 touches nothing, so it can start now.
10. **Which layout the Overview uses:** Backdrop, Card, Split or Band (the mock offers all four). Recommended: Card or Split, which answer the readability concern; to be judged in the mock.
11. **Operations' layout:** keep it map-first as the reference does, or give it a contained version too.
