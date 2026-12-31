"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MOTION_AUTOPLAY_INTERVAL_MS } from "rift-ds/tokens/motion";
import { ReelCursor } from "@/components/ReelCursor/ReelCursor";
import { syncTemplateFrame } from "@/components/TemplateFrame/TemplateFrame";
import { BACKGROUND_ATTR, NO_BACKGROUND } from "@/lib/shaders/background-storage";
import { REEL_FRAME_NAME, REEL_RESET_EVENT } from "@/lib/demos/reel";
import { useTouchFirst } from "@/lib/use-touch-first";
import styles from "./HomeDemoFrame.module.css";
import { replayReplies, replyTo } from "./replay";
import { ALLOW_SAYS, CANCELS, HOME_QUESTION, PICKED, PICKED_ASK, SHIPS, SHOW_SAYS } from "./script";

/* ============================================
   The home page's window onto the Rift demo: its Dashboard, live in a
   same-origin iframe (it sizes itself from the viewport, so it needs one of
   its own) and scaled to the frame's width. A collaborator's cursor drives
   it, through one simple story (owner, 2026-12-25): Rift AI is asked what
   could go wrong from the Dashboard's own composer, which opens the chat full
   screen; its chart leads to the Orders page, with the chat beside it; the
   orders are ticked and Rift AI is asked to sort them out; it finds the ones that
   should not go out, cancels two, holds one, clears the rest, says why, and is
   allowed once; it says it is done and the rows show it; the chat is closed and the rail leads home, where the demo starts over for the next time round. It is
   the demo itself, so a change to the demo shows here with nothing to redo, and
   the script presses its controls by the names a reader hears.

   The script never runs ahead of the page: it goes on only once Rift AI's
   reply is on screen in full and the table shows what the reply says.

   Rift AI answers from saved replies (replay.ts), so no visit calls a model.
   The page knows it is being shown (lib/demos/reel.ts), so it never touches a
   store the visitor paired.

   It holds its shape on a narrow screen, a miniature of the desktop. The
   card is a picture to the visitor: inert, hidden from assistive tech, and
   covered by one link to the demo.

   The document loads only as the frame nears the viewport, the script starts
   when it is in view, and out of view it waits at its next beat with the
   page's own loops paused. A touch-first device loads it only on screen and
   lets it go off screen, to start over on the way back, because a phone's tab
   has no memory to spare for a page nobody sees. Under
   reduced motion there is no script, only the page at rest. If the script
   loses a control it stops, and the page stays as it is.
   ============================================ */

const HREF = "/demo";
const PAGE = "/demo/dashboard";
const TITLE = "Rift demo";
const CURSOR_NAME = "Ines";

/* The window the page is laid out in: wide enough for the chat to dock. */
const PAGE_W = 1440;
const PAGE_H = 940;

/* Holds every CSS loop in the page while the frame is out of view. */
const PAUSED_ATTR = "data-frame-paused";
const PAUSE_STYLE_ID = "frame-pause";
const PAUSE_STYLE = `[${PAUSED_ATTR}] *, [${PAUSED_ATTR}] *::before, [${PAUSED_ATTR}] *::after { animation-play-state: paused !important; }`;

function dressPage(doc: Document) {
  syncTemplateFrame(doc, PAGE_H, false);
  doc.documentElement.setAttribute(BACKGROUND_ATTR, NO_BACKGROUND);
  if (doc.getElementById(PAUSE_STYLE_ID)) return;
  const style = doc.createElement("style");
  style.id = PAUSE_STYLE_ID;
  style.textContent = PAUSE_STYLE;
  doc.head.appendChild(style);
}

/* How far past the viewport the frame counts as near enough to load. */
const LOAD_MARGIN = "25%";

/* The script's beats and its cursor staging, the chat reel's. */
const READ_BEAT_MS = MOTION_AUTOPLAY_INTERVAL_MS;
const SHORT_BEAT_MS = MOTION_AUTOPLAY_INTERVAL_MS / 2;
const POLL_MS = SHORT_BEAT_MS / 10;
const MOVE_MIN_MS = 450;
const MOVE_MAX_MS = 1100;
const MOVE_MS_PER_PX = 0.7;
const CLICK_MS = 260;
const TYPE_CHAR_MS = 55;
const TYPE_SPACE_MS = 120;
const SCROLL_MS_PER_PX = 0.9;
const SCROLL_MAX_MS = 1400;
const GIVE_UP_MS = 15000;
/* The room a scrolled-to heading leaves above it for the page's bar. */
const SCROLL_CLEARANCE = 88;

/* What the script looks for, by the names on the page. */
const RAIL_LABEL = "Collapse sidebar";
const HOME_COMPOSER = 'section[aria-label="Ask Rift AI"]';
const HOME_SEND_LABEL = "Send message";
const SHOW_LABEL = "Show orders";
const HOME_LINK = `nav a[href="${PAGE}"], aside a[href="${PAGE}"]`;
const CLOSE_LABEL = "Close chat";
/* The library's composer shell, and what its `focused` prop writes on it. */
const COMPOSER = ".ds-composer";
const FOCUSED_ATTR = "data-focused";
/* The chat's own buttons, never the page's. */
const IN_CHAT = ".ds-chat-widget button";
const TABLE_HEADING = "All orders";
const SEND_LABEL = "Send";
const ALLOW_LABEL = "Allow once";
const JUMP_LABEL = "Scroll to the latest message";

const plain = (text: string | null | undefined) => (text ?? "").replace(/\s+/g, " ");

/** Thrown into the script when the frame unmounts, to unwind it quietly. */
const CANCELLED = Symbol("cancelled");

/** The Dashboard in outline, holding its place until the page is set: the icon
    rail, the greeting over its composer and starters, and the key figures. */
function Skeleton() {
  const bones = (n: number, className: string) => Array.from({ length: n }, (_, i) => <span key={i} className={`${styles.bone} ${className}`} />);
  return (
    <div className={styles.skeleton} aria-hidden="true">
      <div className={styles.rail}>{bones(12, styles.icon)}</div>
      <div className={styles.panel}>
        <div className={styles.bar}>{bones(1, styles.label)}</div>
        <div className={styles.greeting}>
          {bones(1, styles.mark)}
          {bones(1, styles.title)}
          {bones(1, styles.line)}
          {bones(1, styles.composer)}
          <div className={styles.starters}>{bones(3, styles.starter)}</div>
        </div>
        <div className={styles.figures}>
          {bones(1, styles.heading)}
          <div className={styles.stats}>{bones(4, styles.stat)}</div>
          <div className={styles.charts}>{bones(2, styles.stat)}</div>
        </div>
      </div>
    </div>
  );
}

export default function HomeDemoFrame() {
  const frameRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const visible = useRef(false);
  const [width, setWidth] = useState(0);
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  /* Which load of the page is up, counted, so one that reloads starts the script over; 0 before the first. */
  const [loaded, setLoaded] = useState(0);
  const [ready, setReady] = useState(false);
  /* No script to play: motion is reduced, or a control was lost. */
  const [stopped, setStopped] = useState(false);

  const touch = useTouchFirst();

  const scale = width / PAGE_W;

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const resize = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    resize.observe(el);
    const load = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setNear(true);
      else if (touch) {
        setNear(false);
        setLoaded(0);
        setReady(false);
      }
    }, { rootMargin: touch ? "0px" : LOAD_MARGIN });
    load.observe(el);
    const view = new IntersectionObserver(
      ([entry]) => {
        visible.current = entry.isIntersecting;
        iframeRef.current?.contentDocument?.documentElement.toggleAttribute(PAUSED_ATTR, !entry.isIntersecting);
        if (entry.isIntersecting) setSeen(true);
      },
      { threshold: 0.3 }
    );
    view.observe(el);
    return () => {
      resize.disconnect();
      load.disconnect();
      view.disconnect();
    };
  }, [touch]);

  /* The page inside follows the site's theme and preset, live, and is put back
     if it sets its own, as its scripts do on the way up. */
  useEffect(() => {
    const doc = iframeRef.current?.contentDocument;
    if (!loaded || !doc) return;
    const shown = ["data-theme", "data-brand"];
    const site = document.documentElement;
    const sync = () => {
      if (shown.some((name) => site.getAttribute(name) !== doc.documentElement.getAttribute(name))) dressPage(doc);
    };
    sync();
    const observer = new MutationObserver(sync);
    for (const root of [site, doc.documentElement]) observer.observe(root, { attributes: true, attributeFilter: shown });
    return () => observer.disconnect();
  }, [loaded]);

  useEffect(() => {
    if (!loaded) return;
    const iframe = iframeRef.current;
    const doc = iframe?.contentDocument;
    const win = doc?.defaultView as (Window & typeof globalThis) | null | undefined;
    if (!iframe || !doc || !win) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let alive = true;
    const timers = new Set<number>();
    /* Where the cursor is, in the page's pixels; it enters from the lower middle. */
    const at = { x: PAGE_W * 0.5, y: PAGE_H * 0.9 };
    let swing = 1;

    const waitFor = <T,>(check: () => T | null | undefined | false, limit = GIVE_UP_MS) =>
      new Promise<T>((resolve, reject) => {
        const start = performance.now();
        const tick = () => {
          if (!alive) return reject(CANCELLED);
          const found = check();
          if (found) return resolve(found);
          /* A hidden tab or a frame scrolled away is not a lost control. */
          if (performance.now() - start > limit && visible.current && !document.hidden) {
            return reject(new Error(`reel: gave up waiting for ${check}`));
          }
          timers.add(window.setTimeout(tick, POLL_MS));
        };
        tick();
      });

    /* A beat, held until the frame is back in view. */
    const sleep = async (ms: number) => {
      await new Promise<void>((resolve) => timers.add(window.setTimeout(resolve, ms)));
      if (!alive) throw CANCELLED;
      await waitFor(() => visible.current, Infinity);
    };

    /** Calls `step` with eased progress from 0 to 1 over `duration`. */
    const animate = (duration: number, step: (eased: number) => void) =>
      new Promise<void>((resolve, reject) => {
        const start = performance.now();
        const frame = (now: number) => {
          if (!alive) return reject(CANCELLED);
          const t = Math.min(1, Math.max(0, now - start) / duration);
          step(t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
          if (t < 1) requestAnimationFrame(frame);
          else resolve();
        };
        requestAnimationFrame(frame);
      });

    const place = () => {
      if (cursorRef.current) cursorRef.current.style.transform = `translate(${at.x}px, ${at.y}px)`;
    };
    place();

    /** Swoops the cursor to an element along a curve, as the chat reel's does. */
    const moveTo = async (el: Element) => {
      const r = el.getBoundingClientRect();
      const to = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      const from = { ...at };
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 1) return;
      swing = -swing;
      const bow = Math.min(dist * 0.22, 140) * swing;
      const ctrl = { x: from.x + dx / 2 - (dy / dist) * bow, y: from.y + dy / 2 + (dx / dist) * bow };
      await animate(Math.min(MOVE_MAX_MS, Math.max(MOVE_MIN_MS, dist * MOVE_MS_PER_PX)), (e) => {
        const u = 1 - e;
        at.x = u * u * from.x + 2 * u * e * ctrl.x + e * e * to.x;
        at.y = u * u * from.y + 2 * u * e * ctrl.y + e * e * to.y;
        place();
      });
    };

    const click = async (el: HTMLElement) => {
      await moveTo(el);
      const cursor = cursorRef.current;
      cursor?.removeAttribute("data-pressed");
      /* Read layout so the ring's animation restarts on a repeat click. */
      void cursor?.offsetWidth;
      cursor?.setAttribute("data-pressed", "");
      await sleep(CLICK_MS);
      el.click();
    };

    /** A control by the name a reader hears, once it is on screen. */
    const find = (name: string, scope = "button") =>
      Array.from(doc.querySelectorAll<HTMLElement>(scope)).find((el) => {
        const label = el.getAttribute("aria-label") ?? Array.from(el.childNodes, (node) => ((node as Element).ariaHidden === "true" ? "" : node.textContent)).join("");
        return label.trim() === name && el.getBoundingClientRect().width > 0;
      });
    const control = (name: string, scope?: string) => waitFor(() => find(name, scope));
    const cellsWith = (word: string) => Array.from(doc.querySelectorAll("tbody td")).filter((cell) => cell.textContent?.includes(word));
    const inTable = (word: string) => cellsWith(word).length;

    /** Types into a field the way a person does, through React's own setter. */
    const type = async (field: HTMLTextAreaElement, sentence: string) => {
      const setValue = Object.getOwnPropertyDescriptor(win.HTMLTextAreaElement.prototype, "value")!.set!;
      cursorRef.current?.setAttribute("data-mode", "text");
      for (let i = 1; i <= sentence.length; i += 1) {
        setValue.call(field, sentence.slice(0, i));
        field.dispatchEvent(new win.Event("input", { bubbles: true }));
        await sleep(sentence[i - 1] === " " ? TYPE_SPACE_MS : TYPE_CHAR_MS);
      }
      cursorRef.current?.setAttribute("data-mode", "pointer");
    };

    /** Glides the page so its table sits under the bar. */
    const scrollToTable = async () => {
      const heading = await waitFor(() => Array.from(doc.querySelectorAll("h2, h3")).find((el) => el.textContent === TABLE_HEADING));
      let scroller: Element = heading;
      while (scroller.parentElement && !(/auto|scroll/.test(win.getComputedStyle(scroller).overflowY) && scroller.scrollHeight > scroller.clientHeight)) {
        scroller = scroller.parentElement;
      }
      const from = scroller.scrollTop;
      const far = heading.getBoundingClientRect().top - SCROLL_CLEARANCE;
      await animate(Math.min(SCROLL_MAX_MS, Math.abs(far) * SCROLL_MS_PER_PX) || 1, (e) => {
        scroller.scrollTop = from + far * e;
      });
    };

    /** Sets the stage behind the skeleton: the rail folded. */
    const setUp = async () => {
      await waitFor(() => find(RAIL_LABEL));
      /* The page is drawn before it answers, so the press is repeated until the rail folds. */
      await waitFor(() => {
        find(RAIL_LABEL)?.click();
        return !find(RAIL_LABEL);
      });
    };

    /* The frame is inert, so the press that would focus a field moves no focus.
       The composer is shown focused instead, by its own `focused` look (the
       library's `data-focused`), from the press into it until the message is
       sent, when a person's focus would leave it too. */
    const ask = async (scope: string, question: string, send: string) => {
      const field = await waitFor(() => doc.querySelector<HTMLTextAreaElement>(`${scope} textarea`));
      await click(field);
      const shell = field.closest(COMPOSER);
      shell?.setAttribute(FOCUSED_ATTR, "");
      try {
        await type(field, question);
        await sleep(SHORT_BEAT_MS / 2);
        await click(await control(send, `${scope} button`));
      } finally {
        shell?.removeAttribute(FOCUSED_ATTR);
      }
    };

    /** Waits until the reply to a message is on screen, every word of it. */
    const answered = (message: string) => {
      const reply = replyTo(message);
      if (!reply) throw new Error(`reel: no saved reply to ${message}`);
      return waitFor(() => plain(doc.querySelector(".ds-chat-widget")?.textContent).includes(plain(reply.text)));
    };

    /** Once round the story, from the Dashboard and back to it. */
    const tell = async () => {
      await sleep(READ_BEAT_MS);

      /* A question about the Dashboard, from its own composer into the chat, full screen. */
      await ask(HOME_COMPOSER, HOME_QUESTION, HOME_SEND_LABEL);
      await answered(HOME_QUESTION);
      await sleep(READ_BEAT_MS * 2);

      /* To the orders it counted, the chat beside them. */
      await click(await control(SHOW_LABEL, IN_CHAT));
      await waitFor(() => find(TABLE_HEADING, "h2, h3") && doc.querySelectorAll("tbody tr").length === PICKED && inTable("Shipped") === 0);
      await answered(SHOW_SAYS);
      await sleep(SHORT_BEAT_MS);
      await scrollToTable();
      await sleep(READ_BEAT_MS);

      /* All of them ticked, and Rift AI left to decide. */
      await click(await waitFor(() => doc.querySelector<HTMLElement>('thead input[type="checkbox"], thead [role="checkbox"]')));
      await sleep(SHORT_BEAT_MS);
      await ask(".ds-chat-widget", PICKED_ASK, SEND_LABEL);
      await answered(PICKED_ASK);
      await sleep(READ_BEAT_MS);
      /* Down to why, under the card. */
      await click(await control(JUMP_LABEL, ".ds-chat-widget button"));
      await sleep(READ_BEAT_MS * 3);

      /* Allowed once: the rows change, and Rift AI says so. */
      await click(await control(ALLOW_LABEL, IN_CHAT));
      await waitFor(() => inTable("Shipped") === SHIPS && inTable("Cancelled") === CANCELS);
      /* The cursor goes to what changed, clear of the reply. */
      await moveTo(cellsWith("Cancelled").at(-1)!);
      await answered(ALLOW_SAYS);
      await sleep(READ_BEAT_MS * 3);

      /* Home, where the demo starts over with nothing of this round left. */
      await click(await control(CLOSE_LABEL, IN_CHAT));
      await sleep(SHORT_BEAT_MS);
      await click(await waitFor(() => doc.querySelector<HTMLElement>(HOME_LINK)));
      await waitFor(() => doc.querySelector(`${HOME_COMPOSER}:not([hidden])`));
      win.dispatchEvent(new win.Event(REEL_RESET_EVENT));
    };

    const run = async () => {
      await setUp();
      setReady(true);
      if (still) return setStopped(true);
      await waitFor(() => visible.current, Infinity);
      while (alive) await tell();
    };

    const restore = replayReplies(win);
    run().catch((error) => {
      if (error === CANCELLED) return;
      console.warn("The home page demo stopped", error);
      setStopped(true);
      setReady(true);
    });

    return () => {
      alive = false;
      restore();
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [loaded]);

  /* The page and the cursor each sit on one, at the same scale. */
  const stage = {
    className: styles.stage,
    "data-ready": ready || undefined,
    style: { width: PAGE_W, height: PAGE_H, transform: `scale(${scale})` },
    "aria-hidden": true,
    inert: true,
  };

  return (
    <div ref={frameRef} className={styles.frame} style={{ aspectRatio: `${PAGE_W} / ${PAGE_H}`, "--page-w": PAGE_W } as React.CSSProperties}>
      <div className={styles.clip}>
        <Skeleton />
        {near && scale > 0 && (
        <div {...stage}>
          <iframe
            ref={iframeRef}
            name={REEL_FRAME_NAME}
            src={PAGE}
            title={TITLE}
            className={styles.page}
            tabIndex={-1}
            onLoad={(event) => {
              const doc = event.currentTarget.contentDocument;
              if (!doc) return;
              dressPage(doc);
              doc.documentElement.toggleAttribute(PAUSED_ATTR, !visible.current);
              setLoaded((count) => count + 1);
            }}
          />
        </div>
        )}
      </div>
      {near && scale > 0 && seen && !stopped && (
        <div className={styles.over}>
          <div {...stage}>
            <ReelCursor ref={cursorRef} touch={false} name={CURSOR_NAME} />
          </div>
        </div>
      )}
      <Link href={HREF} className={styles.hit} aria-label="Go to the Rift demo" />
    </div>
  );
}
