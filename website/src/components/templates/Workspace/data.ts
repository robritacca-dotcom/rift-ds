/**
 * The workspace template's schedule: Tally, a fictional product team of six
 * over two weeks of December 2026. Every name, event and place is invented,
 * and the portraits come from the sample set (two adults; the rest show
 * initials). It began as the scheduling lab's fixtures.
 *
 * "Now" is pinned, so the prerendered page and the browser agree and every
 * view lands on the same moment. The week is staged to show what the
 * calendar does: a crowded Wednesday (three-way and chained overlaps), a
 * two-day offsite in the all-day lane, a deploy that runs past midnight, a
 * tentative hold, a declined invitation, people with different working
 * hours, and holidays that never block anyone's time.
 */

import { PORTRAITS } from "@/lib/attachment-demo";
import type { ScheduleCalendar, ScheduleEvent, SchedulePerson } from "rift-ds/schedule";

export const LOCALE = "en-US";
export const WEEK_STARTS_ON = 0 as const;


/** The pinned moment every view treats as now. */
export const NOW = "2026-12-08T12:15";
export const TODAY = NOW.slice(0, 10);

export const PEOPLE: SchedulePerson[] = [
  { id: "maya", name: "Maya Lindqvist", avatar: PORTRAITS.woman, role: "Design lead", team: "Design", workingHours: { start: "09:00", end: "17:00" } },
  { id: "jonah", name: "Jonah Achebe", role: "Product designer", team: "Design", workingHours: { start: "10:00", end: "18:00" } },
  { id: "daniel", name: "Daniel Moreau", avatar: PORTRAITS.man, role: "Engineering lead", team: "Engineering", workingHours: { start: "08:00", end: "16:00" } },
  { id: "priya", name: "Priya Natarajan", role: "Frontend engineer", team: "Engineering", workingHours: { start: "09:00", end: "17:30" } },
  { id: "tomas", name: "Tomás Ferreira", role: "Platform engineer", team: "Engineering", workingHours: { start: "11:00", end: "19:00" } },
  { id: "ines", name: "Ines Varga", role: "Product manager", team: "Product", workingHours: { start: "09:00", end: "17:00" } },
];

export const CALENDARS: ScheduleCalendar[] = [
  { id: "maya", label: "Maya Lindqvist", color: "cobalt", ownerId: "maya" },
  { id: "jonah", label: "Jonah Achebe", color: "violet", ownerId: "jonah" },
  { id: "daniel", label: "Daniel Moreau", color: "mint", ownerId: "daniel" },
  { id: "priya", label: "Priya Natarajan", color: "amber", ownerId: "priya" },
  { id: "tomas", label: "Tomás Ferreira", color: "coral", ownerId: "tomas" },
  { id: "ines", label: "Ines Varga", color: "gold", ownerId: "ines" },
  { id: "team", label: "Team rituals", color: "cobalt" },
  { id: "holidays", label: "Office holidays", color: "neutral" },
];

const everyone = (organizer: string) =>
  PEOPLE.map((p) => ({ personId: p.id, response: "yes" as const, organizer: p.id === organizer }));

export const EVENTS: ScheduleEvent[] = [
  // Monday 7
  { id: "standup-07", title: "Stand-up", start: "2026-12-07T09:30", end: "2026-12-07T09:45", calendarId: "team", guests: everyone("ines") },
  { id: "plan", title: "Sprint planning", start: "2026-12-07T10:00", end: "2026-12-07T11:30", calendarId: "team", location: "Room 4", guests: everyone("ines") },
  { id: "maya-focus-07", title: "Focus: onboarding flows", start: "2026-12-07T13:00", end: "2026-12-07T16:00", calendarId: "maya" },
  { id: "daniel-hiring", title: "Interview: backend", start: "2026-12-07T14:00", end: "2026-12-07T15:00", calendarId: "daniel", location: "Video call", description: "Second round. Systems design, then questions from the candidate." },

  // Tuesday 8 (today)
  { id: "standup-08", title: "Stand-up", start: "2026-12-08T09:30", end: "2026-12-08T09:45", calendarId: "team", guests: everyone("ines") },
  { id: "one-one", title: "Maya / Jonah 1:1", start: "2026-12-08T11:00", end: "2026-12-08T11:30", calendarId: "maya", guests: [{ personId: "maya", response: "yes", organizer: true }, { personId: "jonah", response: "yes" }] },
  { id: "lunch", title: "Team lunch", start: "2026-12-08T12:00", end: "2026-12-08T13:00", calendarId: "team", location: "Harbour Café", guests: everyone("priya") },
  { id: "tomas-oncall", title: "On call", start: "2026-12-08T11:00", end: "2026-12-08T19:00", calendarId: "tomas", tentative: true },
  { id: "priya-pair", title: "Pairing: date grid", start: "2026-12-08T14:00", end: "2026-12-08T16:00", calendarId: "priya", guests: [{ personId: "priya", response: "yes", organizer: true }, { personId: "daniel", response: "maybe" }] },

  // Wednesday 9: the crowded day
  { id: "standup-09", title: "Stand-up", start: "2026-12-09T09:30", end: "2026-12-09T09:45", calendarId: "team", guests: everyone("ines") },
  { id: "crit", title: "Design crit", start: "2026-12-09T10:00", end: "2026-12-09T11:30", calendarId: "maya", location: "Room 2", guests: [{ personId: "maya", response: "yes", organizer: true }, { personId: "jonah", response: "yes" }, { personId: "ines", response: "awaiting" }] },
  { id: "roadmap", title: "Roadmap review", start: "2026-12-09T10:30", end: "2026-12-09T12:00", calendarId: "ines", guests: [{ personId: "ines", response: "yes", organizer: true }, { personId: "daniel", response: "yes" }, { personId: "maya", response: "no" }] },
  { id: "vendor", title: "Vendor call", start: "2026-12-09T11:00", end: "2026-12-09T11:30", calendarId: "daniel" },
  { id: "jonah-research", title: "User interviews", start: "2026-12-09T11:15", end: "2026-12-09T13:15", calendarId: "jonah", location: "Research room" },
  { id: "priya-review", title: "Code review", start: "2026-12-09T15:00", end: "2026-12-09T15:30", calendarId: "priya" },
  { id: "deploy", title: "Release window", start: "2026-12-09T22:00", end: "2026-12-10T01:00", calendarId: "tomas", description: "Database migration first, then the web tier." },

  // Thursday 10
  { id: "standup-10", title: "Stand-up", start: "2026-12-10T09:30", end: "2026-12-10T09:45", calendarId: "team", guests: everyone("ines") },
  { id: "ines-stakeholders", title: "Stakeholder sync", start: "2026-12-10T13:00", end: "2026-12-10T14:00", calendarId: "ines" },
  { id: "hold", title: "Hold: usability test", start: "2026-12-10T15:00", end: "2026-12-10T16:30", calendarId: "jonah", tentative: true },

  // Friday 11
  { id: "standup-11", title: "Stand-up", start: "2026-12-11T09:30", end: "2026-12-11T09:45", calendarId: "team", guests: everyone("ines") },
  { id: "demo", title: "Demo day", start: "2026-12-11T15:00", end: "2026-12-11T16:00", calendarId: "team", location: "Main hall", guests: everyone("ines") },
  { id: "birthday", title: "Priya’s birthday", start: "2026-12-11", end: "2026-12-11", allDay: true, calendarId: "priya" },

  // The week after
  { id: "offsite", title: "Team offsite", start: "2026-12-15", end: "2026-12-16", allDay: true, calendarId: "team", location: "Lakeside lodge" },
  { id: "retro", title: "Retro", start: "2026-12-17T15:00", end: "2026-12-17T16:00", calendarId: "team", guests: everyone("ines") },
  { id: "break", title: "Winter break", start: "2026-12-24", end: "2027-01-01", allDay: true, calendarId: "holidays" },
];

/** How the calendar sidebar groups the calendars: the viewer's own and the team's first, then everyone else's. */
export const CALENDAR_GROUPS: { id: string; label: string; calendarIds: string[] }[] = [
  { id: "mine", label: "My calendars", calendarIds: ["maya", "team"] },
  { id: "other", label: "Other calendars", calendarIds: ["jonah", "daniel", "priya", "tomas", "ines", "holidays"] },
];

/** The person the screen is seen as: whose reply the panel sets, whose calendar a new event lands on. */
export const VIEWER = "maya";
