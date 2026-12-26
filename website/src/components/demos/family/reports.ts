import { FAMILY_PATH } from "@/lib/demos/family/features";

/** The family's reports, in the order the rail's panel and the Reports page list them. */
export const FAMILY_REPORTS = [
  { id: "year-over-year", title: "Year over year", icon: "calendar_month", description: "2026 against 2025: money in, money out, what was kept, and where each category moved.", covers: "2025 and 2026" },
  { id: "month-to-month", title: "Month to month", icon: "bar_chart", description: "The last twelve months side by side, and net worth at each month's end.", covers: "Last 12 months" },
  { id: "investments", title: "Investments", icon: "trending_up", description: "What the RRSPs, TFSAs and RESPs hold, what it cost, and how it has grown.", covers: "Today, and two years back" },
  { id: "mortgage", title: "Mortgage", icon: "home_work", description: "The mortgage year by year: what was paid, how much of it was interest, and what was still owed.", covers: "2019 to 2048" },
  { id: "car-loan", title: "Car loan", icon: "directions_car", description: "The car loan year by year, from the day it was taken to its last payment.", covers: "2024 to 2029" },
] as const;

export const REPORTS_PATH = `${FAMILY_PATH}/reports`;
export const reportPath = (id: string) => `${REPORTS_PATH}/${id}`;
