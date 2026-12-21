// Throwaway mock: screens and wiring. Not the real build.
import { createScene } from "./scene.js";
import * as D from "./data.js";

const $ = (s, el = document) => el.querySelector(s);
const view = $("#view"), screen = $("#screen"), stage = $("#stage"), pins = $("#pins");
const mid = $("#topbarMid"), end = $("#topbarEnd");
const scene = createScene($("#scene"));

const state = { layout: "card", compare: "Yesterday", issueKind: "All", selectedIssue: "is1", panel: true, look: "iso", hour: null, playing: false, lot: null };

const fmtDelta = (n, unit = "%") => `${n > 0 ? "+" : ""}${n.toFixed(1)}${unit}`;
const tone = (n, goodUp = true) => (n === 0 ? "faint" : (n > 0) === goodUp ? "up" : "down");
const statusOf = (l) => D.STATUS(l.occ);
const seg = (items, cur, attr) => `<div class="seg" role="group">${items.map((i) => `<button data-${attr}="${i}" aria-pressed="${i === cur}">${i}</button>`).join("")}</div>`;
const icon = (n, cls = "") => `<span class="ms ${cls}" aria-hidden="true">${n}</span>`;
const sevIcon = { error: "error", warning: "warning", info: "info" };
const SENSE_ICON = { sensors: "sensors", gates: "swap_vert", plates: "photo_camera", estimate: "help", mixed: "sensors" };
const occText = (l) => l.sensing === "estimate" ? `~${Math.round(l.range[0] * 100)} to ${Math.round(l.range[1] * 100)}%` : `${Math.round(l.occ * 100)}%`;

// ---------- pins and labels over the model ----------
let pinItems = [];
function setPins(items) {
  pins.innerHTML = "";
  pinItems = items.map((it) => {
    const el = document.createElement(it.kind === "label" ? "button" : "button");
    el.className = it.className; el.innerHTML = it.html; el.type = "button";
    if (it.onClick) el.addEventListener("click", it.onClick); else el.style.pointerEvents = "none";
    pins.appendChild(el);
    return { ...it, el };
  });
  placePins();
}
function placePins() {
  for (const it of pinItems) {
    const p = scene.project(...it.at);
    it.el.style.left = `${p.x}px`; it.el.style.top = `${p.y}px`;
    it.el.style.display = p.behind ? "none" : "";
  }
}
scene.onFrame(placePins);

function lotLabels(dimOthers) {
  return D.LOTS.map((l) => ({
    kind: "label", at: scene.lotTop(l.id),
    className: `lot-label${dimOthers && state.lot && state.lot !== l.id ? " dim" : ""}`,
    html: `<span class="dot ${D.STATUS_ROLE[statusOf(l)]}"></span>${l.id} · ${occText(l)} ${icon(SENSE_ICON[l.sensing], "lbl-ic")}`,
    onClick: () => { location.hash = hrefFor(l.id, state.route?.section === "ops" ? "ops" : "overview"); },
  }));
}

function selectLot(id) {
  state.lot = id; scene.selectLot(id);
  render();
}

// ---------- scope and sections ----------
const HOME_SECTIONS = [["overview", "Overview"], ["ops", "Operations"], ["money", "Money"], ["enforcement", "Enforcement"], ["people", "People"], ["trends", "Trends"], ["reports", "Reports"]];
const lotSections = (l) => [["overview", "Overview"], ["spaces", "Spaces"], ["money", "Money"], ["ops", "Issues"],
  ...(["pnd", "lpr", "valet"].includes(l.techKind) ? [["enforcement", "Enforcement"]] : []), ["rates", "Rates and hours"],
  ...(l.id === "C" || l.id === "B" ? [["passes", "Passes"]] : []), ["people", "People"], ["setup", "Setup"]];
const lotById = (id) => D.LOTS.find((l) => l.id === id);
function parseRoute() {
  const h = (location.hash || "#home/overview").slice(1);
  const alias = { overview: "home/overview", ops: "home/ops", "ops-list": "home/ops-list", money: "home/money", enforcement: "home/enforcement" };
  const parts = (alias[h] || h).split("/");
  if (parts[0] === "lot") return { scope: parts[1], section: parts[2] || "overview" };
  if (parts[0] === "issue") return { scope: "home", section: "issue" };
  return { scope: "home", section: parts[1] || "overview" };
}
const hrefFor = (scope, section) => scope === "home" ? `#home/${section}` : `#lot/${scope}/${section}`;
function renderChrome(r) {
  const lot = r.scope !== "home" && lotById(r.scope);
  $("#lotCrumb").innerHTML = `${lot ? `Lot ${lot.id}, ${lot.name}` : "All lots"} ${icon("expand_more", "sm")}`;
  const secs = lot ? lotSections(lot) : HOME_SECTIONS;
  const cur = r.section === "ops-list" ? "ops" : r.section;
  mid.innerHTML = `<nav class="tabs" aria-label="Sections">${secs.map(([id, label]) => `<a class="tab" href="${hrefFor(r.scope, id)}" aria-current="${id === cur ? "page" : "false"}">${label}</a>`).join("")}</nav>`;
  $("#railLots").innerHTML = D.LOTS.map((l) => `<a class="rail-item rail-lot" href="${hrefFor(l.id, "overview")}" title="Lot ${l.id}, ${l.name}" aria-current="${r.scope === l.id ? "page" : "false"}">${l.id}<span class="dot ${D.STATUS_ROLE[statusOf(l)]}"></span></a>`).join("");
  document.querySelector('[data-scope="home"]').setAttribute("aria-current", r.scope === "home" ? "page" : "false");
}
const cmpButton = () => `<button class="btn" data-cmpcycle>${icon("compare_arrows", "sm")} vs ${state.compare.toLowerCase()}</button>`;
$("#lotCrumb").onclick = (e) => {
  e.stopPropagation();
  const m = $("#lotMenu"), r = parseRoute();
  const keep = (scope) => { const secs = scope === "home" ? HOME_SECTIONS : lotSections(lotById(scope)); return secs.some(([id]) => id === r.section) ? r.section : "overview"; };
  m.innerHTML = [`<a href="${hrefFor("home", keep("home"))}">${icon("home", "sm")} All lots</a>`, ...D.LOTS.map((l) => `<a href="${hrefFor(l.id, keep(l.id))}"><span class="dot ${D.STATUS_ROLE[statusOf(l)]}"></span> Lot ${l.id}, ${l.name}<span class="faint">${l.tier}</span></a>`)].join("");
  m.hidden = !m.hidden;
};
document.addEventListener("click", () => { $("#lotMenu").hidden = true; });

// ---------- routes ----------
function render() {
  const r = parseRoute();
  state.route = r;
  const routeKey = r.section === "overview" ? "overview" : r.section;
  document.body.dataset.route = routeKey;
  view.dataset.route = routeKey;
  stage.removeAttribute("style"); stage.classList.remove("contained");
  screen.className = "screen";
  renderChrome(r);
  if (r.scope !== "home") {
    if (state.lot !== r.scope) { state.lot = r.scope; scene.selectLot(r.scope); }
    const lot = lotById(r.scope);
    ({ overview: lotOverview, spaces: lotSpaces, money: lotMoney, ops, enforcement }[r.section] || ((l) => stub(l, r.section)))(lot);
    return;
  }
  if (state.lot && ["overview", "ops"].includes(r.section) && state.cameFromLot) { state.lot = null; scene.selectLot(null); }
  ({ overview, ops, "ops-list": opsList, issue, money, enforcement }[r.section] || (() => stub(null, r.section)))();
}
window.addEventListener("hashchange", render);

// ---------- Overview ----------
function overview() {
  view.dataset.stage = "on";
  if (state.lot) { state.lot = null; scene.selectLot(null); }
  end.innerHTML = cmpButton();
  const lot = state.lot && D.LOTS.find((l) => l.id === state.lot);
  const m = D.MONEY;
  screen.innerHTML = `
  <div class="ov" data-layout="${state.layout}"><div class="model-slot"></div>
    <div class="ov-left">
      <section class="panel">
        <h3>Revenue today ${lot ? `· Lot ${lot.id}` : ""}<span class="faint">vs ${state.compare.toLowerCase()}</span></h3>
        <div class="money-row"><div class="big">$${lot ? lot.rev : m.revenue.now}</div><div class="delta ${tone(lot ? lot.revDelta : m.revenue.delta)}">${fmtDelta(lot ? lot.revDelta : m.revenue.delta)}</div></div>
        <div class="faint" style="font-size:12px">$${lot ? lot.revY : m.revenue.cmp} by this time ${state.compare.toLowerCase()}</div>
        <div class="money-sub">
          <div class="mini"><div class="v">$${m.net.now}</div><div class="l">Net today <span class="down">${fmtDelta(m.net.delta)}</span></div></div>
          <div class="mini"><div class="v">$${m.forecastMonth.now}</div><div class="l">Month forecast, budget $${m.forecastMonth.budget}</div></div>
        </div>
        <div class="meter warning"><i style="width:${m.budget.pct * 100}%"></i></div>
        <div class="faint" style="font-size:11px;margin-top:4px">${m.budget.label}</div>
        <div class="leak">${icon("water_drop", "sm")} <b>Top leak: Lot ${m.topLeak.lot}, $${m.topLeak.amount} today.</b> ${m.topLeak.why}</div>
      </section>
      <section class="panel">
        <h3>Right now <span class="faint">vs ${state.compare.toLowerCase()}</span></h3>
        <div class="stats">${D.NOW_STATS.map((s) => `<div class="stat"><div class="v">${s.value}</div><div class="l">${s.label} <span class="${s.good === false ? "down" : "faint"}">${s.delta}</span></div><div class="s">${s.sub}</div></div>`).join("")}</div>
      </section>
    </div>
    <section class="panel summary ov-mid">
      <div class="h3">${icon("auto_awesome", "sm")} Today so far</div>
      ${D.DAY_SUMMARY}
    </section>
    <div class="ov-right">
      <section class="panel">
        <h3>Anomalies <span class="faint">${D.ANOMALIES.length} open</span></h3>
        <div class="list">${D.ANOMALIES.map((a) => `
          <button class="row-btn" data-anom="${a.lot}"><span class="dot ${a.sev}"></span>
            <span><span class="t">${a.title}</span><div class="d">${a.detail}</div><div class="d" style="margin-top:4px"><span class="faint">Suggested:</span> ${a.action}</div></span>
            <span class="sure">${Math.round(a.sure * 100)}% sure</span></button>`).join("")}</div>
      </section>
      <section class="panel">
        <h3>On duty <span class="faint">${D.PEOPLE.length} people</span></h3>
        ${D.PEOPLE.map((p) => `<div class="person"><span class="avatar ${p.kind}">${p.name.split(" ").map((s) => s[0]).join("")}</span><span><b>${p.name}</b> <span class="faint">${p.role}</span><div class="muted" style="font-size:12px">${p.place}</div></span><span class="faint" style="font-size:11px">to ${p.until}</span></div>`).join("")}
        <div class="gap-note">${icon("warning", "sm")} ${D.COVERAGE_GAP}</div>
      </section>
    </div>
    <div class="ov-lots">${D.LOTS.map((l) => {
      const st = statusOf(l);
      return `<button class="lot-card" data-lot="${l.id}" aria-pressed="${state.lot === l.id}">
        <div class="top"><span class="name">${l.id} · ${l.name}</span><span class="badge ${D.STATUS_ROLE[st]}">${D.STATUS_LABEL[st]}</span></div>
        <div class="tech"><span class="tier tier-${l.tier.split(" ")[0].toLowerCase()}">${l.tier}</span> ${l.tech}</div>
        <div class="tech">${icon(SENSE_ICON[l.sensing], "lbl-ic")} ${l.counted}</div>
        <div class="meter ${D.STATUS_ROLE[st]}"><i style="width:${l.occ * 100}%"></i></div>
        <div class="nums"><span><b>${occText(l)}</b>${l.sensing === "estimate" ? "" : " full"}</span><span><b>$${l.rev}</b> <span class="${tone(l.revDelta)}">${fmtDelta(l.revDelta)}</span></span></div>
      </button>`;
    }).join("")}</div>
  </div>`;
  setPins([...lotLabels(true), ...D.ANOMALIES.map((a) => ({
    at: [...scene.lotTop(a.lot)].map((v, i) => (i === 1 ? v + 6 : v + (i === 0 ? 8 : 0))),
    className: `pin ${a.sev}`, html: `${icon("troubleshoot")}`, onClick: () => { state.selectedIssue = a.id; state.panel = true; location.hash = hrefFor(a.lot, "ops"); },
  }))]);
  wire();
  requestAnimationFrame(frameOverview);
}
function applyLayout() {
  const ov = $(".ov"); if (!ov) return;
  if (state.layout === "split" && !$(".ov-side")) {
    const side = document.createElement("div"); side.className = "ov-side";
    [".ov-mid", ".ov-left", ".ov-right"].forEach((sel) => { const el = $(sel, ov); if (el) side.appendChild(el); });
    ov.appendChild(side);
  }
}
function frameOverview() {
  if (view.dataset.route !== "overview") return;
  applyLayout();
  const contained = state.layout !== "backdrop" && window.innerWidth > 767;
  stage.classList.toggle("contained", contained);
  if (contained) {
    const v = view.getBoundingClientRect(), r = $(".model-slot").getBoundingClientRect();
    Object.assign(stage.style, { inset: "auto", top: `${r.top - v.top}px`, left: `${r.left - v.left}px`, width: `${r.width}px`, height: `${r.height}px` });
    scene.setInsets({});
    return;
  }
  stage.removeAttribute("style");
  const st = stage.getBoundingClientRect();
  if (window.innerWidth <= 767) { scene.setInsets({}); return; }
  const L = $(".ov-left").getBoundingClientRect(), R = $(".ov-right").getBoundingClientRect();
  const B = $(".ov-lots").getBoundingClientRect().top;
  scene.setInsets({ left: L.right - st.left, right: st.right - R.left, bottom: st.bottom - B });
}
window.addEventListener("resize", () => { frameOverview(); if (view.dataset.route === "ops") scene.setInsets({ bottom: 110 }); });

// ---------- Operations ----------
function ops() {
  view.dataset.stage = "on";
  const counts = Object.fromEntries(D.ISSUE_KINDS.map((k) => [k, k === "All" ? D.ISSUES.length : D.ISSUES.filter((i) => i.kind === k).length]));
  const chipsHtml = D.ISSUE_KINDS.map((k) => {
    const sev = D.ISSUES.find((i) => i.kind === k)?.sev;
    return `<button class="chip" data-kind="${k}" aria-pressed="${state.issueKind === k}">${k !== "All" && sev ? `<span class="dot ${sev}"></span>` : ""}${k} <span class="count">${counts[k]}</span></button>`;
  }).join("");
  end.innerHTML = seg(["Map", "List"], "Map", "ml");
  const inScope = (i) => state.route.scope === "home" || i.lot === state.route.scope;
  const shown = D.ISSUES.filter((i) => inScope(i) && (state.issueKind === "All" || i.kind === state.issueKind));
  if (state.route.scope !== "home" && !shown.some((i) => i.id === state.selectedIssue)) state.selectedIssue = shown[0]?.id;
  const sel = shown.find((i) => i.id === state.selectedIssue);
  const hasPanel = state.panel && !!sel;
  if (hasPanel && window.innerWidth > 767) stage.style.right = "400px";
  scene.setInsets(window.innerWidth <= 767 ? {} : { bottom: 110 });
  screen.innerHTML = `
  <div class="ops ${hasPanel ? "" : "no-panel"}">
    <div class="ops-stage">
      <div class="tools">
        <button class="icon-btn" data-zoom="in" title="Zoom in">${icon("add", "sm")}</button>
        <button class="icon-btn" data-zoom="out" title="Zoom out">${icon("remove", "sm")}</button>
        <button class="icon-btn" data-zoom="home" title="Back to the campus">${icon("home", "sm")}</button>
      </div>
      <div class="stage-top"><div class="chips-row">${chipsHtml}</div><div class="cond">${icon("ac_unit", "sm")} Snow from 15:00, expect slow exits · Clinic day</div></div>
      ${timeline()}
    </div>
    ${hasPanel ? drawer(sel) : ""}
  </div>`;
  const items = [...lotLabels(true)];
  for (const i of shown) {
    items.push({ at: [i.x, issueY(i), i.z], className: `pin ${i.sev}${i.id === state.selectedIssue ? " selected" : ""}`, html: `${icon(sevIcon[i.sev] || "info")}${i.title}`,
      onClick: () => { state.selectedIssue = i.id; state.panel = true; if (state.route.scope === "home") { scene.selectLot(i.lot); state.lot = i.lot; } render(); } });
    if (i.id === state.selectedIssue && i.id === "is1") items.push({ at: [i.x, issueY(i) - 3, i.z], className: "callout", html: `6 min<small>exit queue</small>` });
  }
  setPins(items);
  wire();
}
const issueY = (i) => scene.lotTop(i.lot)[1] + 4;

function drawer(sel) {
  if (!sel) return "";
  if (sel.id !== "is1") {
    return `<aside class="drawer"><div class="drawer-head"><div><h2>${sel.title}</h2><div class="where">${sel.where}</div></div><button class="icon-btn" data-close>${icon("close", "sm")}</button></div>
      <div class="figs"><div class="fig"><div class="v">${sel.age}</div><div class="l">Open for</div></div><div class="fig"><div class="v">Lot ${sel.lot}</div><div class="l">Where</div></div><div class="fig"><div class="v">${sel.kind}</div><div class="l">Kind</div></div></div>
      <p class="muted">In the real build every issue gets the full panel. The mock fills in only the gate-down issue.</p>
      <div class="sec"><button class="btn" data-goissue="is1">Open the gate-down issue</button></div></aside>`;
  }
  const g = D.GATE_ISSUE;
  return `<aside class="drawer">
    <div class="drawer-head"><div><h2>${g.title}</h2><div class="where">${g.where}</div></div>
      <div style="display:flex;gap:6px"><button class="icon-btn" title="Open as a page" data-goissue="is1">${icon("open_in_full", "sm")}</button><button class="icon-btn" data-close title="Close">${icon("close", "sm")}</button></div></div>
    <div class="figs">${g.figures.map((f) => `<div class="fig"><div class="v ${f.tone || ""}">${f.value}</div><div class="l">${f.label}</div></div>`).join("")}</div>
    <p>${g.what}</p>
    <div class="sec"><div class="sec-h"><span>Evidence</span><span class="faint">Exits per 10 min, Gate 1 and 2</span></div>
      <div class="evidence">${evidenceChart()}<div class="legend"><span><i style="background:var(--color-text-primary)"></i>Today</span><span><i style="background:var(--color-text-tertiary)"></i>A typical Wednesday</span></div></div></div>
    <div class="sec"><div class="sec-h"><span>Impact</span></div>
      <div class="impact"><span class="dot error" style="margin-top:6px"></span><div><b>${g.impact.title}</b><span>${g.impact.sub}</span></div></div></div>
    <div class="sec"><div class="sec-h"><span>Suggested actions</span><span class="faint">${g.deadline}</span></div>
      <div class="actions">${g.actions.map((a, i) => `<div class="act">${icon(a.icon)}<div><b>${a.title}</b><div class="d">${a.detail}</div><button class="btn ${i === 0 ? "primary" : ""}" data-propose="${a.title}">${a.button}</button></div></div>`).join("")}</div>
      <div class="faint" style="font-size:11px;margin-top:8px">Each opens a card to confirm, then a toast with Undo.</div></div>
  </aside>`;
}

function evidenceChart() {
  const today = [6, 7, 9, 8, 10, 12, 11, 14, 3, 2];
  const typ = [6, 7, 8, 8, 9, 10, 11, 12, 13, 14];
  const pts = (a) => a.map((v, i) => `${(i / (a.length - 1)) * 300},${90 - v * 5.5}`).join(" ");
  return `<svg viewBox="0 0 300 90" preserveAspectRatio="none"><polyline points="${pts(typ)}" fill="none" stroke="var(--color-text-tertiary)" stroke-width="1.5" stroke-dasharray="4 3"/>
    <polyline points="${pts(today)}" fill="none" stroke="var(--color-text-primary)" stroke-width="2"/>
    <line x1="${(8 / 9) * 300 - 16}" x2="${(8 / 9) * 300 - 16}" y1="0" y2="90" stroke="var(--color-status-error-icon)" stroke-width="1"/></svg>`;
}

function timeline() {
  const hours = Array.from({ length: 48 }, (_, i) => i / 2);
  const camp = (h) => D.LOTS.reduce((s, l) => s + D.occAt(l, h), 0) / D.LOTS.length;
  const nowH = D.NOW.hour, h = state.hour ?? nowH;
  const marks = [[11.1, "warning"], [11.67, "error"], [13.9, "warning"], [14.1, "error"], [14.27, "info"], [15, "info"], [17.5, "warning"]];
  return `<div class="timeline">
    <div class="tl-top">
      <button class="tl-play" data-play title="${state.playing ? "Pause" : "Play the day"}">${icon(state.playing ? "pause" : "play_arrow", "sm")}</button>
      <div class="tl-when"><b>${state.hour == null ? "Now" : fmtHour(h)}</b><span>${D.NOW.day}, ${state.hour == null ? D.NOW.time : fmtHour(h)}</span></div>
      <div class="tl-fill"></div>
      ${seg(["Now", "24 h", "3 days", "7 days", "30 days"], "24 h", "range")}
      <span class="forecast"><span class="dot error"></span>Next: Lot B full at 15:40</span>
    </div>
    <div class="tl-strip" data-strip>
      <div class="tl-bars">${hours.map((x) => `<i class="${x > nowH ? "future" : ""}" style="height:${Math.round(camp(x) * 100)}%"></i>`).join("")}</div>
      ${marks.map(([x, s]) => `<span class="tl-mark ${s}" style="left:${(x / 24) * 100}%"></span>`).join("")}
      <span class="tl-now" style="left:${(h / 24) * 100}%"></span>
      <div class="tl-axis">${["00", "03", "06", "09", "12", "15", "18", "21", "24"].map((t) => `<span>${t}:00</span>`).join("")}</div>
    </div>
  </div>`;
}
const fmtHour = (h) => `${String(Math.floor(h)).padStart(2, "0")}:${String(Math.round((h % 1) * 60) % 60).padStart(2, "0")}`;

// ---------- Operations, List ----------
function opsList() {
  view.dataset.stage = "off"; scene.setInsets({});
  screen.className = "screen solid";
  end.innerHTML = seg(["Map", "List"], "List", "ml");
  screen.innerHTML = `<div class="page">
    <div class="page-head"><h1>Lots</h1><span class="muted">Live, ${D.NOW.time}</span></div>
    <div class="panel" style="padding:4px 8px"><table><thead><tr><th>Lot</th><th>How it's run</th><th>Status</th><th class="num">Full</th><th class="num">Free</th><th class="num">Revenue today</th><th class="num">vs ${state.compare.toLowerCase()}</th><th class="num">Compliance</th><th>Counting</th><th>At the booth</th></tr></thead><tbody>
    ${D.LOTS.map((l) => { const st = statusOf(l); const cap = l.rows * l.cols * l.levels; return `<tr class="click" data-lotrow="${l.id}"><td><b>${l.id}</b> ${l.name}</td><td class="muted"><span class="tier tier-${l.tier.split(" ")[0].toLowerCase()}">${l.tier}</span> ${l.tech}</td><td><span class="badge ${D.STATUS_ROLE[st]}">${D.STATUS_LABEL[st]}</span></td><td class="num">${occText(l)}</td><td class="num">${l.sensing === "estimate" ? "~" + Math.round(cap * (1 - (l.range[0] + l.range[1]) / 2)) : Math.round(cap * (1 - l.occ))}</td><td class="num">$${l.rev}</td><td class="num ${tone(l.revDelta)}">${fmtDelta(l.revDelta)}</td><td class="num">${l.compliance ? Math.round(l.compliance * 100) + "%" : "<span class='faint'>Gated</span>"}</td><td><div>${l.counted}</div><div class="faint" style="font-size:11px">${l.sure}</div></td><td class="muted">${l.booth}</td></tr>`; }).join("")}
    </tbody></table></div>
    <div class="page-head" style="margin-top:28px"><h1 style="font-size:18px">Issues</h1></div>
    <div class="panel" style="padding:4px 8px"><table><thead><tr><th>Issue</th><th>Kind</th><th>Where</th><th class="num">Open for</th><th></th></tr></thead><tbody>
    ${D.ISSUES.map((i) => `<tr class="click" data-issuerow="${i.id}"><td><span class="dot ${i.sev}"></span>&nbsp; <b>${i.title}</b></td><td class="muted">${i.kind}</td><td class="muted">${i.where}</td><td class="num">${i.age}</td><td class="num">${icon("chevron_right", "sm")}</td></tr>`).join("")}
    </tbody></table></div></div>`;
  setPins([]);
  wire();
}

// ---------- an issue's page ----------
function issue() {
  view.dataset.stage = "off";
  screen.className = "screen solid";
  end.innerHTML = `<button class="btn">${icon("ios_share", "sm")} Share</button>`;
  const g = D.GATE_ISSUE;
  screen.innerHTML = `<div class="issue-page">
    <div class="issue-main">
      <div class="issue-body">
        <div class="issue-crumb"><a href="#ops">${icon("chevron_left", "sm")} Operations</a> <span class="faint">/</span> <b style="color:var(--color-text-primary)">${g.title}</b></div>
        <div class="figs" style="margin-top:4px">${g.figures.map((f) => `<div class="fig"><div class="v ${f.tone || ""}">${f.value}</div><div class="l">${f.label}</div></div>`).join("")}</div>
        <p style="line-height:1.6">${g.what}</p>
        <div class="sec"><div class="sec-h"><span>Evidence</span><span class="faint">Exits per 10 min</span></div><div class="evidence">${evidenceChart()}</div></div>
        <div class="sec"><div class="sec-h"><span>Impact</span></div><div class="impact"><span class="dot error" style="margin-top:6px"></span><div><b>${g.impact.title}</b><span>${g.impact.sub}</span></div></div></div>
        <div class="sec"><div class="sec-h"><span>Suggested actions</span><span class="faint">${g.deadline}</span></div>
          <div class="actions">${g.actions.map((a, i) => `<div class="act" style="grid-template-columns:22px 1fr auto;align-items:center">${icon(a.icon)}<div><b>${a.title}</b><div class="d" style="margin-bottom:0">${a.detail}</div></div><button class="btn ${i === 0 ? "primary" : ""}">${a.button}</button></div>`).join("")}</div></div>
        <div class="sec" style="display:flex;flex-direction:column;gap:10px">
          <div style="align-self:flex-end;max-width:70%;padding:10px 14px;border-radius:var(--radius-400);background:var(--color-chat-bubble-sent-bg);color:var(--color-chat-bubble-sent-text)">How bad does this get if nobody fixes it before 3?</div>
          <div style="max-width:90%;line-height:1.55">At the 15:00 shift change about 140 cars leave Garage B in 40 minutes. With one exit lane that queue reaches Kestrel Road by about 15:10 and stays there until roughly 15:50. Sending Jonah now has the gate back in about 20 minutes, before the peak.</div>
        </div>
      </div>
      <div class="composer"><div class="composer-box">Ask about this issue, or tell Rift AI what to do <span style="flex:1"></span><button class="icon-btn">${icon("arrow_upward", "sm")}</button></div></div>
    </div>
    <aside class="session">
      <div class="sec-h"><span>In this session</span><span class="faint">Started 14:08</span></div>
      <div class="card"><div style="display:flex;gap:8px;align-items:center"><span class="dot error"></span><b>${g.title}</b></div><div class="muted" style="font-size:12px">${g.where}</div>
        <div class="chips"><span class="badge error">6 min queue</span><span class="badge neutral">14 min down</span><span class="badge error">High risk</span></div></div>
      <div class="sec"><div class="sec-h"><span>Made in this session</span><span class="faint">2</span></div>
        <div class="srow"><div><b>${icon("build", "sm")} Work order, Gate 2 barrier</b><span>For Jonah T.</span></div><span class="badge neutral">Draft</span></div>
        <div class="srow"><div><b>${icon("signpost", "sm")} Sign change, Garage B exits</b><span>Gate 1 and 3</span></div><span class="badge neutral">Proposed</span></div></div>
      <div class="sec"><div class="sec-h"><span>Who has it</span></div>
        <div class="srow"><div><b>Operations supervisor</b><span>Marcus O.</span></div><span class="faint" style="font-size:12px">Owner</span></div>
        <div class="srow"><div><b>Technicians</b><span>Not sent yet</span></div></div></div>
    </aside>
  </div>`;
  setPins([]); wire();
}

// ---------- Money ----------
function money() {
  view.dataset.stage = "off";
  screen.className = "screen solid";
  end.innerHTML = cmpButton() + seg(["Today", "Week", "Month", "Year"], "Today", "period");
  const m = D.MONEY;
  const maxLeak = Math.max(...D.LEAKS.map((l) => l.total));
  const leakCols = { "No ticket": "--color-status-warning-icon", "Overstay": "--color-core-accent-amber", "Machine offline": "--color-status-error-icon", "Raised, no payment": "--color-status-error-icon", "Lost ticket": "--color-status-neutral-icon", "Unpaid space": "--color-core-accent-violet", "Cash short": "--color-core-accent-coral", "Wrong lot pass": "--color-status-info-icon" };
  screen.innerHTML = `<div class="page">
    <div class="page-head"><h1>Money</h1><span class="muted">Today, ${D.NOW.day}, to ${D.NOW.time}</span></div>
    <div class="grid g4">
      ${[["Revenue", "$" + m.revenue.now, m.revenue.delta], ["Net", "$" + m.net.now, m.net.delta], ["Lost to leaks", "$2,360", 31.0, false], ["Fines collected", "$1,940", 12.4]].map(([l, v, d, goodUp = true]) => `<div class="panel tile"><div class="l">${l}</div><div class="v">${v}</div><div class="c ${tone(d, goodUp)}">${fmtDelta(d)} vs ${state.compare.toLowerCase()}</div></div>`).join("")}
    </div>
    <div class="grid g2" style="margin-top:12px">
      <div class="panel chart"><h3>Revenue by hour <span class="faint">Today and ${state.compare.toLowerCase()}</span></h3>${hourChart()}<div class="legend"><span><i style="background:var(--color-text-primary)"></i>Today</span><span><i style="background:var(--color-text-tertiary)"></i>${state.compare}</span></div></div>
      <div class="panel"><h3>Against budget <span class="faint">December</span></h3>
        <div class="big">96%</div><div class="muted" style="font-size:12px">of today's budget so far</div>
        <div class="meter warning" style="margin-top:12px"><i style="width:96%"></i></div>
        <div class="money-sub"><div class="mini"><div class="v">$${m.forecastMonth.now}</div><div class="l">Month end forecast</div></div><div class="mini"><div class="v">$${m.forecastMonth.budget}</div><div class="l">Budget</div></div></div>
        <div class="leak" style="margin-top:14px">The gap is mostly Lot D's leak and Garage B's outage.</div></div>
    </div>
    <div class="panel" style="margin-top:12px"><h3>Where it leaks <span class="faint">Today, by lot</span></h3>
      <table><tbody>${D.LEAKS.map((l) => { const lot = D.LOTS.find((x) => x.id === l.lot); return `<tr><td style="width:220px"><b>${l.lot}</b> ${lot.name}<div class="faint" style="font-size:11px">${lot.tech}</div></td>
        <td><div class="stack" style="width:${(l.total / maxLeak) * 100}%">${Object.entries(l.parts).map(([k, v]) => `<i title="${k}" style="width:${(v / l.total) * 100}%;background:var(${leakCols[k]})"></i>`).join("")}</div>
        <div class="faint" style="font-size:11px;margin-top:4px">${Object.entries(l.parts).map(([k, v]) => `${k} $${v}`).join(" · ")}</div></td><td class="num" style="width:90px"><b>$${l.total.toLocaleString()}</b></td></tr>`; }).join("")}</tbody></table></div>
    <div class="panel" style="margin-top:12px;padding:4px 8px"><table><thead><tr><th>Lot</th><th class="num">Revenue</th><th class="num">vs ${state.compare.toLowerCase()}</th><th class="num">Per space</th><th class="num">Passes</th><th class="num">Fines</th></tr></thead><tbody>
      ${D.LOTS.map((l) => { const cap = l.rows * l.cols * l.levels; const rev = Number(l.rev.replace(",", "")); return `<tr><td><b>${l.id}</b> ${l.name}</td><td class="num">$${l.rev}</td><td class="num ${tone(l.revDelta)}">${fmtDelta(l.revDelta)}</td><td class="num">$${(rev / cap).toFixed(2)}</td><td class="num">${l.id === "C" ? "$6,120" : l.id === "B" ? "$880" : "<span class='faint'>None</span>"}</td><td class="num">${l.compliance ? "$" + Math.round((1 - l.compliance) * 4000) : "<span class='faint'>None</span>"}</td></tr>`; }).join("")}
    </tbody></table></div>
  </div>`;
  setPins([]); wire();
}
function hourChart() {
  const W = 600, H = 180, max = 34;
  const x = (i) => (i / 23) * W, y = (v) => H - (v / max) * H;
  const yd = D.REV_HOURS.yday.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const td = D.REV_HOURS.today.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  return `<svg viewBox="0 0 ${W} ${H + 16}" preserveAspectRatio="none" style="height:200px">
    <polyline points="${yd}" fill="none" stroke="var(--color-text-tertiary)" stroke-width="2" stroke-dasharray="5 4"/>
    <polyline points="${td} ${x(14)},${H} 0,${H}" fill="var(--color-bg-container-tertiary)" stroke="none" opacity="0.6"/>
    <polyline points="${td}" fill="none" stroke="var(--color-text-primary)" stroke-width="2.5"/>
    <circle cx="${x(14)}" cy="${y(18)}" r="4" fill="var(--color-text-primary)"/>
    ${[0, 6, 12, 18, 23].map((i) => `<text x="${x(i)}" y="${H + 14}" font-size="10" fill="var(--color-text-tertiary)" text-anchor="${i === 0 ? "start" : i === 23 ? "end" : "middle"}">${String(i).padStart(2, "0")}:00</text>`).join("")}
  </svg>`;
}

// ---------- Enforcement ----------
function enforcement() {
  view.dataset.stage = "off";
  screen.className = "screen solid";
  end.innerHTML = cmpButton() + seg(["Today", "Week", "Month"], "Today", "period");
  const C = D.CITATIONS;
  const maxKind = Math.max(...C.byKind.map((k) => k[1]));
  screen.innerHTML = `<div class="page">
    <div class="page-head"><h1>Enforcement</h1><span class="muted">Pay and display, pay by space and valet lots</span></div>
    <div class="grid g4">
      <div class="panel tile"><div class="l">Compliance, open lots</div><div class="v">88%</div><div class="c down">-6 pts vs last week</div></div>
      <div class="panel tile"><div class="l">Citations today</div><div class="v">${C.today}</div><div class="c faint">${C.cmp} by this time last week</div></div>
      <div class="panel tile"><div class="l">Appeals upheld</div><div class="v">18%</div><div class="c faint">Lot D 31%, others 9%</div></div>
      <div class="panel tile"><div class="l">Unpaid, in collections</div><div class="v">$21,400</div><div class="c down">+$1,900 this month</div></div>
    </div>
    <div class="grid g3" style="margin-top:12px">
      <div class="panel"><h3>Compliance by lot <span class="faint">vs last week</span></h3>
        ${D.COMPLIANCE.map((c) => `<div style="margin:10px 0"><div style="display:flex;justify-content:space-between"><b>Lot ${c.lot}</b><span><b>${Math.round(c.now * 100)}%</b> <span class="${c.now < c.cmp ? "down" : "up"}">${Math.round((c.now - c.cmp) * 100)} pts</span></span></div>
          <div class="meter ${c.now < 0.85 ? "error" : "positive"}"><i style="width:${c.now * 100}%"></i></div></div>`).join("")}
        <div class="leak">Lot D fell when pay machine 2 went offline at 11:05.</div></div>
      <div class="panel"><h3>Citations by kind <span class="faint">Today</span></h3>
        ${C.byKind.map(([k, n]) => `<div style="display:grid;grid-template-columns:130px 1fr 28px;gap:8px;align-items:center;margin:8px 0;font-size:12px"><span>${k}</span><div class="meter"><i style="width:${(n / maxKind) * 100}%"></i></div><span class="num">${n}</span></div>`).join("")}</div>
      <div class="panel"><h3>Patrols <span class="faint">Last check</span></h3>
        ${D.PATROL.map((p) => `<div class="srow"><div><b>Lot ${p.lot}</b><span>Next round ${p.next}</span></div><span class="${p.last.includes("h") ? "down" : "muted"}" style="font-size:12px">${p.last}</span></div>`).join("")}
        <div style="margin-top:10px">${C.officers.map(([n, c, w]) => `<div class="person"><span class="avatar enforce">${n.split(" ").map((s) => s[0]).join("")}</span><span><b>${n}</b><div class="muted" style="font-size:12px">${w}</div></span><span class="faint" style="font-size:11px">${c} today</span></div>`).join("")}</div></div>
    </div>
    <div class="grid g2" style="margin-top:12px">
      <div class="panel" style="padding:4px 8px"><table><thead><tr><th>Citation status</th><th class="num">This month</th></tr></thead><tbody>${C.status.map(([s, n]) => `<tr><td>${s}</td><td class="num">${n.toLocaleString()}</td></tr>`).join("")}</tbody></table></div>
      <div class="panel"><h3>Unpaid spaces now <span class="faint">Sensor lots</span></h3><div class="srow"><div><b>Lot E</b><span>7 occupied spaces with no payment</span></div><button class="btn">Send Lee</button></div><div class="srow"><div><b>Lot F, accessible</b><span>1 space past its time limit</span></div><button class="btn">Send Lee</button></div></div>
    </div>
  </div>`;
  setPins([]); wire();
}

// ---------- a lot's own sections ----------
const capOf = (l) => l.rows * l.cols * l.levels;
const freeText = (l) => l.sensing === "estimate" ? `~${Math.round(capOf(l) * (1 - l.range[1]))} to ${Math.round(capOf(l) * (1 - l.range[0]))}` : `${Math.round(capOf(l) * (1 - l.occ))}`;
const LOT_FACTS = {
  A: { arrivals: 64, stay: "48 min", queue: "1 min", band: "Day", first: "$4.00", max: "$18", hours: "Open all day", note: "Full since 11:40 and turning cars away. The card reader in the exit lane is declining some cards. The free first 30 minutes keeps turnover high." },
  B: { arrivals: 141, stay: "2 h 10 min", queue: "6 min", band: "Day", first: "$4.50", max: "$22", hours: "05:00 to 01:00", note: "Busy as usual for a Wednesday, but the north exit gate has been down since 14:06 and exits are queuing. 14 barrier raises with no payment since 12:30. Revenue is 5.6% behind yesterday." },
  C: { arrivals: 22, stay: "7 h 40 min", queue: "None", band: "Staff permits", first: "Pass", max: "Pass", hours: "Open all day", note: "Steady between shift changes. The gate count has drifted 6 cars high since 07:00 and needs a manual count. The booth is unstaffed from 15:00." },
  D: { arrivals: null, stay: "Not known", queue: "No gates", band: "Day", first: "$3.00", max: "$14", hours: "06:00 to 22:00", note: "No count here: about 70 to 85% full by the 13:50 patrol count. Tickets sold are 38% below a typical Wednesday since pay machine 2 went offline at 11:05, so most of today's leak is here." },
  E: { arrivals: 18, stay: "3 h 05 min", queue: "No gates", band: "Day", first: "$2.00", max: "$9", hours: "Open all day", note: "Quiet, as the overflow should be. 7 occupied spaces have no payment. Ready to take overflow from A if the ER lot stays full." },
  F: { arrivals: 27, stay: "1 h 20 min", queue: "None", band: "Valet", first: "$12 flat", max: "$12 flat", hours: "07:00 to 19:00", note: "Valet steady, accessible spaces 8 of 10 taken. One accessible space is past its time limit." },
};
const LEVELS = {
  B: [["Level 1", 108, 4, 1], ["Level 2", 108, 9, 0], ["Level 3", 108, 12, 2], ["Level 4", 108, 14, 0]],
  E: [["Row A", 20, 9, 0], ["Row B", 20, 12, 0], ["Row C", 20, 15, 0], ["Row D", 20, 18, 0], ["Row E", 20, 17, 0], ["Row F", 20, 12, 0]],
};

function lotOverview(lot) {
  view.dataset.stage = "on";
  end.innerHTML = cmpButton();
  const f = LOT_FACTS[lot.id], st = statusOf(lot), issues = D.ISSUES.filter((i) => i.lot === lot.id);
  const people = D.PEOPLE.filter((p) => p.lot === lot.id);
  const leak = D.LEAKS.find((x) => x.lot === lot.id);
  const levels = LEVELS[lot.id];
  const strip = levels ? levels.map(([n, cap, free, off]) => `<div class="lot-card"><div class="top"><span class="name">${n}</span><span class="faint" style="font-size:11px">${off ? `${off} sensors off` : "Sensors OK"}</span></div><div class="meter ${free / cap < 0.05 ? "error" : free / cap < 0.3 ? "warning" : "positive"}"><i style="width:${(1 - free / cap) * 100}%"></i></div><div class="nums"><span><b>${free}</b> free</span><span class="faint">of ${cap}</span></div></div>`).join("")
    : `<div class="lot-card" style="grid-column:1/-1"><div class="top"><span class="name">${icon(SENSE_ICON[lot.sensing], "lbl-ic")} ${lot.counted}</span><span class="faint" style="font-size:12px">${lot.sure}</span></div>
       <div class="muted" style="font-size:12px;margin-top:6px">${lot.sensing === "estimate" ? "No count by level or space here. Only a range from tickets sold and the last patrol count." : lot.sensing === "gates" ? "Gate counts know how many cars are inside, not where. No count by level." : "Accessible spaces by sensor; the valet area is not counted."}</div></div>`;
  screen.innerHTML = `<div class="ov" data-layout="${state.layout}"><div class="model-slot"></div>
    <div class="ov-left">
      <section class="panel">
        <h3>Lot ${lot.id} revenue today <span class="faint">vs ${state.compare.toLowerCase()}</span></h3>
        <div class="money-row"><div class="big">$${lot.rev}</div><div class="delta ${tone(lot.revDelta)}">${fmtDelta(lot.revDelta)}</div></div>
        <div class="faint" style="font-size:12px">$${lot.revY} by this time ${state.compare.toLowerCase()}</div>
        <div class="meter ${lot.revDelta < -5 ? "warning" : "positive"}" style="margin-top:12px"><i style="width:${Math.min(100, 92 + lot.revDelta / 2)}%"></i></div>
        <div class="faint" style="font-size:11px;margin-top:4px">${Math.round(Math.min(100, 92 + lot.revDelta / 2))}% of today's budget for this lot</div>
        ${leak && leak.total > 50 ? `<div class="leak">${icon("water_drop", "sm")} <b>Leaking $${leak.total.toLocaleString()} today.</b> ${Object.entries(leak.parts).map(([k, v]) => `${k} $${v}`).join(", ")}.</div>` : ""}
      </section>
      <section class="panel">
        <h3>Right now <span class="faint">${icon(SENSE_ICON[lot.sensing], "lbl-ic")} ${lot.counted}</span></h3>
        <div class="stats">
          <div class="stat"><div class="v">${freeText(lot)}</div><div class="l">Spaces free</div><div class="s">of ${capOf(lot)}</div></div>
          <div class="stat"><div class="v">${occText(lot)}</div><div class="l">Full <span class="badge ${D.STATUS_ROLE[st]}">${D.STATUS_LABEL[st]}</span></div></div>
          <div class="stat"><div class="v">${f.arrivals ?? "Not known"}</div><div class="l">Arrivals, last hour</div></div>
          <div class="stat"><div class="v">${f.stay}</div><div class="l">Average stay today</div></div>
          <div class="stat"><div class="v">${f.queue}</div><div class="l">Exit queue</div></div>
          <div class="stat"><div class="v" style="font-size:14px">${lot.sure}</div><div class="l">How sure</div></div>
        </div>
      </section>
    </div>
    <section class="panel summary ov-mid"><div class="h3">${icon("auto_awesome", "sm")} Lot ${lot.id} today</div>${f.note}</section>
    <div class="ov-right">
      <section class="panel"><h3>Issues here <span class="faint">${issues.length} open</span></h3>
        <div class="list">${issues.length ? issues.map((i) => `<button class="row-btn" data-issuerow="${i.id}"><span class="dot ${i.sev}"></span><span><span class="t">${i.title}</span><div class="d">${i.where}</div></span><span class="sure">${i.age}</span></button>`).join("") : `<div class="muted">Nothing open.</div>`}</div></section>
      <section class="panel"><h3>Rates and hours now</h3>
        <div class="srow"><div><b>${f.band} band</b><span>First hour ${f.first}, daily max ${f.max}</span></div><a class="btn ghost" href="${hrefFor(lot.id, "rates")}">Rates</a></div>
        <div class="srow"><div><b>${f.hours}</b><span>${lot.tech}</span></div></div></section>
      <section class="panel"><h3>Posted here <span class="faint">from the rota</span></h3>
        ${people.length ? people.map((p) => `<div class="person"><span class="avatar ${p.kind}">${p.name.split(" ").map((x) => x[0]).join("")}</span><span><b>${p.name}</b> <span class="faint">${p.role}</span><div class="muted" style="font-size:12px">${p.place}</div></span><span class="faint" style="font-size:11px">to ${p.until}</span></div>`).join("") : `<div class="muted">No one posted here now.</div>`}
        ${lot.id === "C" ? `<div class="gap-note">${icon("warning", "sm")} ${D.COVERAGE_GAP}</div>` : ""}</section>
    </div>
    <div class="ov-lots" style="grid-template-columns:repeat(${levels ? levels.length : 1}, minmax(120px, 1fr))">${strip}</div>
  </div>`;
  setPins([...lotLabels(true), ...D.ISSUES.filter((i) => i.lot === lot.id).map((i) => ({ at: [i.x, issueY(i), i.z], className: `pin ${i.sev}`, html: `${icon(sevIcon[i.sev] || "info")}${i.title}`, onClick: () => { state.selectedIssue = i.id; state.panel = true; location.hash = hrefFor(lot.id, "ops"); } }))]);
  wire();
  requestAnimationFrame(frameOverview);
}

function lotSpaces(lot) {
  view.dataset.stage = "off"; scene.setInsets({});
  screen.className = "screen solid";
  end.innerHTML = "";
  const levels = LEVELS[lot.id];
  const health = { sensors: [["Sensors working", lot.id === "B" ? "429 of 432" : "120 of 120"], ["Offline", lot.id === "B" ? "3 (Level 1 and 3)" : "None"], ["Last full check", "Today 06:00"]],
    gates: [["Gate count now", `${Math.round(capOf(lot) * lot.occ)} cars`], ["Last corrected", lot.id === "C" ? "07:00, drifted +6 since" : "13:40 by Priya N."], ["Gates counting", "2 of 2"]],
    estimate: [["Estimate now", occText(lot)], ["From", "Tickets sold, and patrol counts"], ["Last patrol count", "13:50, 71 cars, Dana K."], ["Misses", "Every car that never paid"]],
    mixed: [["Accessible spaces", "8 of 10 taken, by sensor"], ["Valet area", "Not counted, key log only"]],
  }[lot.sensing];
  screen.innerHTML = `<div class="page">
    <div class="page-head"><h1>Lot ${lot.id} spaces</h1><span class="muted"><span class="tier tier-${lot.tier.split(" ")[0].toLowerCase()}">${lot.tier}</span> ${lot.counted}</span></div>
    <div class="grid g3">
      <div class="panel tile"><div class="l">Spaces free</div><div class="v">${freeText(lot)}</div><div class="c faint">of ${capOf(lot)}</div></div>
      <div class="panel tile"><div class="l">Full</div><div class="v">${occText(lot)}</div><div class="c faint">${lot.sure}</div></div>
      <div class="panel tile"><div class="l">Out of service</div><div class="v">${lot.id === "D" ? 0 : lot.id === "B" ? 6 : 2}</div><div class="c faint">${lot.id === "B" ? "Level 2 resealing, 6 spaces" : "Marked by the team"}</div></div>
    </div>
    <div class="grid g2" style="margin-top:12px">
      <div class="panel" style="padding:4px 8px">${levels ? `<table><thead><tr><th>${lot.levels > 1 ? "Level" : "Row"}</th><th class="num">Spaces</th><th class="num">Free</th><th class="num">Full</th><th class="num">Sensors off</th></tr></thead><tbody>${levels.map(([n, cap, free, off]) => `<tr><td><b>${n}</b></td><td class="num">${cap}</td><td class="num">${free}</td><td class="num">${Math.round((1 - free / cap) * 100)}%</td><td class="num">${off || "None"}</td></tr>`).join("")}</tbody></table>`
        : lot.sensing === "estimate" ? `<table><thead><tr><th>Patrol count</th><th>Officer</th><th class="num">Cars counted</th><th class="num">Tickets valid</th><th class="num">No ticket</th></tr></thead><tbody>${[["13:50", 71, 52], ["12:05", 68, 55], ["10:20", 54, 49], ["08:40", 31, 30]].map(([t, c, v]) => `<tr><td><b>${t}</b></td><td class="muted">Dana K.</td><td class="num">${c}</td><td class="num">${v}</td><td class="num ${c - v > 10 ? "down" : ""}">${c - v}</td></tr>`).join("")}</tbody></table>`
        : `<table><thead><tr><th>Gate</th><th class="num">In today</th><th class="num">Out today</th><th class="num">Raised by hand</th></tr></thead><tbody><tr><td><b>Entry</b></td><td class="num">412</td><td class="num">None</td><td class="num">2</td></tr><tr><td><b>Exit</b></td><td class="num">None</td><td class="num">${Math.round(412 - capOf(lot) * lot.occ)}</td><td class="num">5</td></tr></tbody></table>`}</div>
      <div class="panel"><h3>How this lot counts</h3>${health.map(([k, v]) => `<div class="srow"><div><b>${k}</b></div><span class="muted" style="font-size:12px;text-align:end">${v}</span></div>`).join("")}
        <div style="margin-top:12px;display:flex;gap:6px;flex-wrap:wrap">${lot.sensing === "gates" ? `<button class="btn" data-propose="Correct the gate count">Correct the count</button>` : ""}${lot.sensing === "estimate" ? `<button class="btn" data-propose="Ask for a patrol count">Ask for a count</button>` : ""}<button class="btn" data-propose="Log a manual count">Log a manual count</button></div>
        ${lot.tier !== "High tech" ? `<div class="leak" style="margin-top:12px">${icon("tips_and_updates", "sm")} <b>What if:</b> sensors over every space here would show each space live and find the unpaid ones. Preview it, nothing changes.</div>` : ""}</div>
    </div></div>`;
  setPins([]); wire();
}

function lotMoney(lot) {
  view.dataset.stage = "off"; scene.setInsets({});
  screen.className = "screen solid";
  end.innerHTML = cmpButton() + seg(["Today", "Week", "Month", "Year"], "Today", "period");
  const leak = D.LEAKS.find((x) => x.lot === lot.id), rev = Number(lot.rev.replace(",", ""));
  const bands = lot.id === "C" ? [["Staff permits", 0.88], ["Monthly passes", 0.12]] : [["Day", 0.7], ["Evening", 0.18], ["Overnight", 0.07], ["Validations given", 0.05]];
  const pays = lot.techKind === "pnd" ? [["Card at machine", 0.58], ["Coins at machine", 0.27], ["App", 0.15]] : lot.id === "C" ? [["Payroll deduction", 0.88], ["Card each month", 0.12]] : [["Card", 0.52], ["App", 0.33], ["Cash", 0.08], ["Validation", 0.07]];
  const row = ([k, share]) => `<tr><td>${k}</td><td><div class="meter"><i style="width:${share * 100}%"></i></div></td><td class="num">$${Math.round(rev * share).toLocaleString()}</td></tr>`;
  screen.innerHTML = `<div class="page">
    <div class="page-head"><h1>Lot ${lot.id} money</h1><span class="muted">Today, to ${D.NOW.time} · <a class="muted" href="#home/money">All lots</a></span></div>
    <div class="grid g4">
      ${[["Revenue", "$" + lot.rev, lot.revDelta], ["Net", "$" + Math.round(rev * 0.76).toLocaleString(), lot.revDelta - 1.2], ["Lost to leaks", "$" + (leak ? leak.total.toLocaleString() : 0), lot.id === "D" ? 64 : 8, false], ["Per space", "$" + (rev / capOf(lot)).toFixed(2), lot.revDelta]].map(([l, v, d, goodUp = true]) => `<div class="panel tile"><div class="l">${l}</div><div class="v">${v}</div><div class="c ${tone(d, goodUp)}">${fmtDelta(d)} vs ${state.compare.toLowerCase()}</div></div>`).join("")}
    </div>
    <div class="grid g2" style="margin-top:12px">
      <div class="panel chart"><h3>Revenue by hour <span class="faint">Today and ${state.compare.toLowerCase()}</span></h3>${hourChart()}</div>
      <div class="panel"><h3>Where it leaks</h3>${leak ? Object.entries(leak.parts).map(([k, v]) => `<div class="srow"><div><b>${k}</b></div><b>$${v}</b></div>`).join("") : `<div class="muted">No leaks today.</div>`}
        ${lot.sensing === "estimate" ? `<div class="leak" style="margin-top:12px">With no count here, the leak is estimated from patrol counts against tickets sold.</div>` : ""}</div>
    </div>
    <div class="grid" style="grid-template-columns:1fr 1fr;margin-top:12px">
      <div class="panel" style="padding:12px 12px 4px"><h3>By rate band</h3><table><tbody>${bands.map(row).join("")}</tbody></table></div>
      <div class="panel" style="padding:12px 12px 4px"><h3>By payment</h3><table><tbody>${pays.map(row).join("")}</tbody></table></div>
    </div></div>`;
  setPins([]); wire();
}

const STUBS = {
  rates: "The rate card and its bands, its history on a timeline, scheduled changes, promotions, weekly and holiday hours, planned closures.",
  passes: "The pass products valid here, holders, usage against capacity, how far it is oversold, the waiting list.",
  people: "This lot's posts on the rota, today's shifts and any coverage gap, rounds logged.",
  setup: "Levels, zones, space types, gates and equipment, payment methods and counting, with the model beside the form.",
  trends: "Measures over years, the lots side by side, service beside money.",
  reports: "The monthly report for leadership, drafted by Rift AI, every figure linked to its source.",
  enforcement: "Compliance, citations, rounds logged, unpaid spaces.",
};
function stub(lot, section) {
  view.dataset.stage = "off"; scene.setInsets({});
  screen.className = "screen solid"; end.innerHTML = "";
  const name = (lot ? lotSections(lot) : HOME_SECTIONS).find(([id]) => id === section)?.[1] || section;
  screen.innerHTML = `<div class="page"><div class="page-head"><h1>${lot ? `Lot ${lot.id} ` : ""}${name.toLowerCase()}</h1></div>
    <div class="panel" style="max-width:640px"><h3>Not in the mock</h3><p style="margin:0;line-height:1.55">${STUBS[section] || ""}</p></div></div>`;
  setPins([]); wire();
}

// ---------- wiring ----------
function wire() {
  document.querySelectorAll("[data-cmp]").forEach((b) => b.onclick = () => { state.compare = b.dataset.cmp; render(); });
  document.querySelectorAll("[data-cmpcycle]").forEach((b) => b.onclick = () => { state.compare = D.COMPARE[(D.COMPARE.indexOf(state.compare) + 1) % D.COMPARE.length]; render(); });
  document.querySelectorAll("[data-lvl]").forEach((b) => b.onclick = () => { location.hash = b.dataset.lvl === "Overview" ? "#overview" : "#ops"; });
  document.querySelectorAll("[data-ml]").forEach((b) => b.onclick = () => { location.hash = b.dataset.ml === "Map" ? hrefFor(state.route.scope, "ops") : "#home/ops-list"; });
  document.querySelectorAll("[data-kind]").forEach((b) => b.onclick = () => { state.issueKind = b.dataset.kind; render(); });
  document.querySelectorAll("[data-lot]").forEach((b) => b.onclick = () => { location.hash = hrefFor(b.dataset.lot, "overview"); });
  document.querySelectorAll("[data-anom]").forEach((b) => b.onclick = () => { const i = D.ISSUES.find((x) => x.lot === b.dataset.anom && x.kind === "Anomaly"); if (i) state.selectedIssue = i.id; state.panel = true; location.hash = hrefFor(b.dataset.anom, "ops"); });
  document.querySelectorAll("[data-close]").forEach((b) => b.onclick = () => { state.panel = false; render(); });
  document.querySelectorAll("[data-goissue]").forEach((b) => b.onclick = () => { location.hash = "#issue"; });
  document.querySelectorAll("[data-lotrow]").forEach((r) => r.onclick = () => { location.hash = hrefFor(r.dataset.lotrow, "overview"); });
  document.querySelectorAll("[data-issuerow]").forEach((r) => r.onclick = () => { const i = D.ISSUES.find((x) => x.id === r.dataset.issuerow); state.selectedIssue = i.id; state.panel = true; location.hash = hrefFor(i.lot, "ops"); });
  document.querySelectorAll("[data-zoom]").forEach((b) => b.onclick = () => { const z = b.dataset.zoom; if (z === "home") { state.lot = null; scene.home(); render(); } else scene.zoomBy(z === "in" ? 0.75 : 1.33); });
  document.querySelectorAll("[data-propose]").forEach((b) => b.onclick = () => toast(`Proposed: ${b.dataset.propose}. Confirm on the card.`));
  const strip = $("[data-strip]");
  if (strip) {
    const setFrom = (e) => { const r = strip.getBoundingClientRect(); const h = Math.max(0, Math.min(23.99, ((e.clientX - r.left) / r.width) * 24)); state.hour = h; scene.setHour(h); updateTimeline(); };
    strip.onpointerdown = (e) => { strip.setPointerCapture(e.pointerId); setFrom(e); strip.onpointermove = setFrom; };
    strip.onpointerup = () => { strip.onpointermove = null; };
  }
  const play = $("[data-play]");
  if (play) play.onclick = togglePlay;
  document.querySelectorAll("[data-range]").forEach((b) => b.onclick = () => { if (b.dataset.range === "Now") { state.hour = null; stopPlay(); scene.setLive(); updateTimeline(); } });
}

function updateTimeline() {
  const tl = $(".timeline"); if (!tl) return;
  const tmp = document.createElement("div"); tmp.innerHTML = timeline();
  tl.replaceWith(tmp.firstElementChild); wire();
}

let playRaf = 0;
function togglePlay() { state.playing ? stopPlay() : startPlay(); }
function startPlay() {
  state.playing = true; scene.setPlaying(true);
  let h = state.hour == null || state.hour > 23.5 ? 0 : state.hour, last = performance.now();
  const motion = $("#motionChk").checked;
  const step = (t) => {
    if (!state.playing) return;
    const dt = (t - last) / 1000; last = t;
    h += motion ? dt * 2 : 1; if (h >= 24) { stopPlay(); return; }
    state.hour = h; scene.setHour(h); updateTimeline();
    playRaf = motion ? requestAnimationFrame(step) : setTimeout(() => step(performance.now()), 250);
  };
  updateTimeline(); playRaf = requestAnimationFrame(step);
}
function stopPlay() { state.playing = false; scene.setPlaying(false); cancelAnimationFrame(playRaf); clearTimeout(playRaf); updateTimeline(); }

let toastEl;
function toast(msg) {
  toastEl?.remove();
  toastEl = document.createElement("div");
  toastEl.className = "panel";
  toastEl.style.cssText = "position:fixed;right:20px;bottom:20px;z-index:60;display:flex;gap:10px;align-items:center;padding:10px 14px";
  toastEl.innerHTML = `${icon("check_circle", "sm")}<span>${msg}</span><button class="btn ghost">Undo</button>`;
  document.body.appendChild(toastEl);
  setTimeout(() => toastEl?.remove(), 3500);
}

// dev bar
document.querySelectorAll("[data-layout-pick]").forEach((b) => b.onclick = () => {
  document.querySelectorAll("[data-layout-pick]").forEach((x) => x.setAttribute("aria-pressed", x === b));
  state.layout = b.dataset.layoutPick; render();
});
document.querySelectorAll("[data-look]").forEach((b) => b.onclick = () => {
  document.querySelectorAll("[data-look]").forEach((x) => x.setAttribute("aria-pressed", x === b));
  state.look = b.dataset.look; scene.setLook(b.dataset.look);
});
$("#motionChk").onchange = (e) => scene.setMotion(e.target.checked);
scene.setPeople(false);
$("#themeBtn").onclick = () => { const r = document.documentElement; r.dataset.theme = r.dataset.theme === "dark" ? "light" : "dark"; };
if (matchMedia("(prefers-reduced-motion: reduce)").matches) { $("#motionChk").checked = false; scene.setMotion(false); }

render();
