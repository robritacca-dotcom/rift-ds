"use client";

/**
 * The scheduling lab as an app screen: Tally, a fictional team calendar.
 * TemplateShell lays out the rail, the bar and the assistant; the main area
 * is one of the lab's stations, filling it (the stations' `fill`). Both
 * read one schedule (useLabSchedule), so a change made in the calendar
 * shows in the people timeline.
 */

import React, { useState } from "react";
import type { AppSidebarSection } from "rift-ds/components/AppSidebar/AppSidebar";
import { ToastProvider } from "rift-ds/components/Toast/Toast";
import TemplateAssistant from "@/components/templates/TemplateAssistant/TemplateAssistant";
import TemplateShell from "@/components/templates/TemplateShell/TemplateShell";
import TemplateToolbar from "@/components/templates/TemplateShell/TemplateToolbar";
import { AppFrameTabBar, useAppFrame } from "@/components/templates/AppFrame/AppFrame";
import { ProductMark } from "@/components/templates/ProductMark/ProductMark";
import { CalendarStation } from "../CalendarStation";
import { TimelineStation } from "../TimelineStation";
import { LAB_FORMAT, useLabSchedule } from "../useLabSchedule";
import styles from "./SchedulingApp.module.css";

type Screen = "calendar" | "people";

const NAV_SECTIONS: AppSidebarSection[] = [
  {
    items: [
      { key: "home", icon: "home", label: "Home" },
      { key: "calendar", icon: "calendar_month", label: "Calendar" },
      { key: "people", icon: "group", label: "People" },
      { key: "rooms", icon: "meeting_room", label: "Rooms" },
    ],
  },
  {
    category: "Workspace",
    items: [
      { key: "settings", icon: "settings", label: "Settings" },
      { key: "help", icon: "help", label: "Help" },
    ],
  },
];

const CHAT_SUGGESTIONS = [
  { id: "today", label: "What's on today?" },
  { id: "offsite", label: "When is the offsite?" },
  { id: "free", label: "When is everyone free?" },
];

const CHAT_REPLIES: Record<string, string> = {
  today:
    "Today has the stand-up at 9:30, your 1:1 with Jonah at 11, team lunch at Harbour Café at noon, and Priya's pairing session from 2 to 4. Tomás holds an on-call block from 11 to 7.",
  offsite:
    "The team offsite takes Tuesday the 15th and Wednesday the 16th at Lakeside lodge, both held as all-day events.",
  free:
    "Open People and tick the people you need: the timeline marks the times they are all free, and pressing one books it.",
};

const CHAT_FALLBACK =
  "This assistant is a mock, so only the suggested questions have answers. In a real product this reply would come from the calendar behind this screen.";

export function SchedulingApp() {
  return (
    <ToastProvider position="bottom-center">
      <App />
    </ToastProvider>
  );
}

function App() {
  const [screen, setScreen] = useState<Screen>("calendar");
  const [chatOpen, setChatOpen] = useState(false);
  const appFrame = useAppFrame();
  const { now, calendars, schedule, feed } = useLabSchedule();

  const pick = (key: string) => {
    if (key === "calendar" || key === "people") setScreen(key);
  };
  const sections = NAV_SECTIONS.map((section) => ({
    ...section,
    items: section.items.map((item) => ({ ...item, onClick: () => pick(item.key) })),
  }));

  return (
    <TemplateShell
      sidebar={{
        sections,
        profile: { name: "Maya Lindqvist", email: "maya@tally.example" },
        activeKey: screen,
        logo: <ProductMark />,
        logoText: "Tally",
      }}
      chatOpen={chatOpen}
      frame={{ title: screen === "calendar" ? "Calendar" : "People" }}
      fill="viewport"
      width="full"
      contentClassName={styles.content}
      tabBar={
        <AppFrameTabBar sections={sections} activeKey={screen} productName="Tally" onAsk={() => setChatOpen(true)} />
      }
      assistant={
        <TemplateAssistant
          open={chatOpen}
          onClose={() => setChatOpen(false)}
          title="Tally AI"
          askLine="Ask about the schedule or when people are free"
          suggestions={CHAT_SUGGESTIONS}
          replies={CHAT_REPLIES}
          fallback={CHAT_FALLBACK}
          disclaimer="A mock assistant with canned answers over this week's schedule."
        />
      }
    >
      {!appFrame && <TemplateToolbar onChat={() => setChatOpen(true)} chatExpanded={chatOpen} />}
      <div className={styles.main}>
        {screen === "calendar" ? (
          <CalendarStation schedule={schedule} now={now} format={LAB_FORMAT} calendars={calendars} feed={feed} fill />
        ) : (
          <TimelineStation schedule={schedule} now={now} format={LAB_FORMAT} fill />
        )}
      </div>
    </TemplateShell>
  );
}
