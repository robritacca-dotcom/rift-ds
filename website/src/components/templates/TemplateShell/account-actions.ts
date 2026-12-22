import type { EntitySwitcherAction } from "rift-ds/components/EntitySwitcher/EntitySwitcher";

/**
 * The demo account's menu on every app rail the site draws (TemplateShell's
 * rail, the chat home's and the playground's chat history rail): its
 * settings and signing out, leading to the blocks where those pages land,
 * as the bar's gear and bell do. AppSidebar's profile `actions`, so the
 * profile row is the account card.
 */
export const ACCOUNT_ACTIONS: EntitySwitcherAction[] = [
  { id: "settings", label: "Account settings", icon: "manage_accounts", href: "/blocks/settings/preview" },
  { id: "sign-out", label: "Log out", icon: "logout", destructive: true, href: "/blocks/sign-in/preview" },
];
