"use client";

/**
 * The sketchbook lab's page: a people dashboard drawn on notebook paper.
 * Library components throughout; Sketchbook.module.css holds the token
 * overrides that re-skin them and the few marks tokens cannot draw.
 */

import { useMemo, useState } from "react";
import { Avatar } from "rift-ds/components/Avatar/Avatar";
import { Badge } from "rift-ds/components/Badge/Badge";
import { Breadcrumb } from "rift-ds/components/Breadcrumb/Breadcrumb";
import { Button } from "rift-ds/components/Button/Button";
import { Dropdown } from "rift-ds/components/Dropdown/Dropdown";
import { IconButton } from "rift-ds/components/IconButton/IconButton";
import { Input } from "rift-ds/components/Input/Input";
import { SegmentedControl } from "rift-ds/components/SegmentedControl/SegmentedControl";
import { SideNav } from "rift-ds/components/SideNav/SideNav";
import { Stat } from "rift-ds/components/Stat/Stat";
import { Table } from "rift-ds/components/Table/Table";
import { SketchTheme } from "./_theme/SketchTheme";
import styles from "./Sketchbook.module.css";

type Person = { id: string; name: string; email: string; role: string; type: string };

const PEOPLE: Person[] = [
  { id: "#4586936", name: "Juniper Hale", email: "juniper@doodle.co", role: "Product manager", type: "Employee" },
  { id: "#4586937", name: "Otis Marlowe", email: "otis@doodle.co", role: "Senior designer", type: "Employee" },
  { id: "#4586933", name: "Wren Okafor", email: "wren@doodle.co", role: "Chief technology officer", type: "Employee" },
  { id: "#4586941", name: "Pip Castellano", email: "pip@doodle.co", role: "Illustrator", type: "Contractor" },
  { id: "#4586944", name: "Moss Lindqvist", email: "moss@doodle.co", role: "Frontend engineer", type: "Employee" },
  { id: "#4586950", name: "Clementine Ruiz", email: "clem@doodle.co", role: "Researcher", type: "Intern" },
];

const STATS = [
  { label: "Revenue", value: "$228,441", delta: "3.3%", trend: "up" as const, tint: styles.notePink },
  { label: "Expenses", value: "$25,108", delta: "3.3%", trend: "down" as const, tint: styles.noteBlue },
  { label: "Sales", value: "458", delta: "3.3%", trend: "up" as const, tint: styles.noteYellow },
  { label: "Profit", value: "$203,133", delta: "4.1%", trend: "up" as const, tint: styles.noteMint },
];

const NAV = [
  {
    type: "section" as const,
    label: "Notebook",
    items: [
      { label: "Sketches", href: "#sketches", icon: "draw" },
      { label: "Palettes", href: "#palettes", icon: "palette" },
      { label: "People", href: "#people", icon: "group" },
      { label: "Doodles", href: "#doodles", icon: "brush" },
    ],
  },
  {
    type: "section" as const,
    label: "Workshop",
    items: [
      { label: "Supplies", href: "#supplies", icon: "inventory_2" },
      { label: "Settings", href: "#settings", icon: "settings" },
    ],
  },
];

/** Margin doodles: drawings that are their own subject, never content. */
function Doodles() {
  return (
    <div className={styles.doodles} aria-hidden="true">
      <svg className={`${styles.doodle} ${styles.doodleStar}`} viewBox="0 0 64 64">
        <path d="M32 6 L39 24 L58 25 L43 37 L48 56 L32 45 L16 56 L21 37 L6 25 L25 24 Z" />
      </svg>
      <svg className={`${styles.doodle} ${styles.doodleSpiral}`} viewBox="0 0 64 64">
        <path d="M32 32 m0 -2 a2 2 0 1 1 -3 3 a6 6 0 1 1 9 -7 a11 11 0 1 1 -16 13 a16 16 0 1 1 25 -19 a21 21 0 1 1 -32 24" />
      </svg>
      <svg className={`${styles.doodle} ${styles.doodlePlane}`} viewBox="0 0 80 64">
        <path d="M4 30 L76 6 L52 58 L38 38 Z M38 38 L76 6 M38 38 L34 54 L44 44" />
        <path className={styles.doodleTrail} d="M4 44 q8 -10 16 0 t16 0" />
      </svg>
      <svg className={`${styles.doodle} ${styles.doodleHeart}`} viewBox="0 0 64 64">
        <path d="M32 54 C10 40 6 26 14 17 C21 10 29 13 32 21 C35 13 43 10 50 17 C58 26 54 40 32 54 Z" />
      </svg>
      <svg className={`${styles.doodle} ${styles.doodleSquiggle}`} viewBox="0 0 120 30">
        <path d="M4 15 q10 -14 20 0 t20 0 t20 0 t20 0 t20 0 t20 0" />
      </svg>
      <svg className={`${styles.doodle} ${styles.doodleSun}`} viewBox="0 0 64 64">
        <circle cx="32" cy="32" r="11" />
        <path d="M32 6 v8 M32 50 v8 M6 32 h8 M50 32 h8 M13 13 l6 6 M45 45 l6 6 M51 13 l-6 6 M19 45 l-6 6" />
      </svg>
    </div>
  );
}

export default function Sketchbook() {
  const [view, setView] = useState("overview");
  const [period, setPeriod] = useState("monthly");
  const [query, setQuery] = useState("");

  const people = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return PEOPLE;
    return PEOPLE.filter((person) =>
      [person.name, person.email, person.role, person.type].some((field) =>
        field.toLowerCase().includes(needle),
      ),
    );
  }, [query]);

  const rows = people.map((person) => ({
    id: person.id,
    cells: {
      id: <span className={styles.workerId}>{person.id}</span>,
      member: (
        <span className={styles.member}>
          <Avatar name={person.name} size="md" round />
          <span className={styles.memberText}>
            <span className={styles.memberName}>{person.name}</span>
            <span className={styles.memberEmail}>{person.email}</span>
          </span>
        </span>
      ),
      role: person.role,
      type: person.type,
      actions: (
        <span className={styles.actions}>
          <IconButton icon="visibility" label={`View ${person.name}`} variant="secondary" size="compact" />
          <IconButton icon="edit" label={`Edit ${person.name}`} variant="secondary" size="compact" />
          <IconButton
            icon="delete"
            label={`Remove ${person.name}`}
            variant="secondary"
            tone="destructive"
            size="compact"
          />
        </span>
      ),
    },
  }));

  return (
    <SketchTheme className={styles.sketch}>
      <Doodles />

      <div className={styles.window}>
        <header className={styles.topBar}>
          <div className={styles.brand}>
            <svg className={styles.logo} viewBox="0 0 48 48" aria-hidden="true">
              <path d="M24 4 L44 24 L24 44 L4 24 Z" />
              <circle cx="24" cy="24" r="6" />
            </svg>
            <span className={styles.brandName}>Doodle Desk</span>
          </div>
          <div className={styles.topActions}>
            <IconButton icon="notifications" label="Notifications" variant="tertiary" badge={3} />
            <IconButton icon="help" label="Help" variant="tertiary" />
            <Avatar name="Sam Ink" size="sm" round />
          </div>
        </header>

        <div className={styles.body}>
          <aside className={styles.sidebar}>
            <SideNav items={NAV} currentHref="#people" />
          </aside>

          <main className={styles.main}>
            <Breadcrumb
              items={[
                { label: "Notebook", href: "#notebook" },
                { label: "People" },
              ]}
            />

            <div className={styles.toolbar}>
              <SegmentedControl
                ariaLabel="Dashboard view"
                value={view}
                onValueChange={setView}
                segments={[
                  { value: "overview", label: "Overview" },
                  { value: "sales", label: "Sales" },
                  { value: "expenses", label: "Expenses" },
                ]}
              />
              <div className={styles.toolbarEnd}>
                <IconButton icon="refresh" label="Refresh" variant="secondary" />
                <Dropdown
                  ariaLabel="Period"
                  className={styles.period}
                  value={period}
                  onValueChange={setPeriod}
                  options={[
                    { value: "weekly", label: "Weekly", icon: "date_range" },
                    { value: "monthly", label: "Monthly", icon: "calendar_month" },
                    { value: "yearly", label: "Yearly", icon: "event" },
                  ]}
                />
                <Button variant="primary" iconLeft="download">
                  Download
                </Button>
              </div>
            </div>

            <section className={styles.stats} aria-label="This month">
              {STATS.map((stat) => (
                <div key={stat.label} className={`${styles.note} ${stat.tint}`}>
                  <Stat
                    label={stat.label}
                    value={stat.value}
                    delta={stat.delta}
                    trend={stat.trend}
                    sentiment={stat.label === "Expenses" ? "positive" : undefined}
                  />
                </div>
              ))}
            </section>

            <section className={styles.sheet} aria-labelledby="sketch-people">
              <span className={`${styles.tape} ${styles.tapeStart}`} aria-hidden="true" />
              <span className={`${styles.tape} ${styles.tapeEnd}`} aria-hidden="true" />

              <div className={styles.sheetHead}>
                <h1 id="sketch-people" className={styles.sheetTitle}>
                  All the people
                  <svg className={styles.scribble} viewBox="0 0 200 14" aria-hidden="true">
                    <path d="M2 9 C40 3 70 12 104 6 S170 4 198 8" />
                  </svg>
                </h1>
                <Badge label={String(people.length)} variant="neutral" />
                <Input
                  className={styles.search}
                  type="search"
                  ariaLabel="Search people"
                  placeholder="Search…"
                  iconLeft="search"
                  value={query}
                  onValueChange={setQuery}
                  clearable
                  onClear={() => setQuery("")}
                />
              </div>

              <div className={styles.tools}>
                <Button variant="secondary" iconLeft="filter_alt" size="compact">
                  Filter
                </Button>
                <Button variant="secondary" iconLeft="swap_vert" size="compact">
                  Sort
                </Button>
                <Button variant="secondary" iconLeft="view_column" size="compact">
                  Columns
                </Button>
              </div>

              <Table
                className={styles.table}
                caption="People"
                captionHidden
                frameless
                columns={[
                  { key: "id", header: "Worker ID", width: "8rem" },
                  { key: "member", header: "Member", rowHeader: true },
                  { key: "role", header: "Role" },
                  { key: "type", header: "Worker type" },
                  { key: "actions", header: "Actions", align: "end", width: "10rem" },
                ]}
                rows={rows}
              />
              {people.length === 0 && (
                <p className={styles.empty}>Nobody here by that name. Try another scribble.</p>
              )}
            </section>
          </main>
        </div>
      </div>
    </SketchTheme>
  );
}
