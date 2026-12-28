/**
 * "Make it live" on each block's page: what to connect, in the order a
 * reader does it. Each step names the function or constant in the block's
 * own page that holds the sample, so it is followed by editing that line.
 * scripts/validate-blocks.mjs holds the keys to the catalogue and every
 * `names` to the block's source.
 */

export interface BlockStep {
  /** The identifiers in the block's files the step is about. */
  names: string[];
  text: string;
}

export const BLOCK_GUIDES: Record<string, BlockStep[]> = {
  "app-shell": [
    { names: ["navFor"], text: "Write your own pages into the sidebar, each with the address it goes to." },
    { names: ["onSearch", "onHelp", "onChat"], text: "Pass a function for each button you want in the top bar. A button is drawn only once it has something to open." },
    { names: ["SHELL_LAYOUT"], text: "Pick the shell: flush, floating or inset." },
  ],
  dashboard: [
    { names: ["STATS", "PROGRESS", "ACTIVITY", "PROJECTS"], text: "Read these from your server and pass them to the dashboard in their place." },
    { names: ["addProject", "editProject"], text: "Send each change to your server. Both keep it for the visit until you do." },
    { names: ["TRANSPORT"], text: "Connect a model here. Run init chat for the route, then remove the script and the line that passes it: the chat posts to /api/chat on its own." },
    { names: ["STARTERS", "ASSISTANT", "DashboardAssistant"], text: "Write your own starters, name your assistant and greet the reader in your words. Pass the greeting a scene to draw one behind it, and your models for a picker." },
  ],
  analytics: [
    { names: ["CITIES", "SOURCES", "MINUTES", "FIGURES", "DAYS"], text: "Read these from your analytics and pass them in. The totals are added up from the rows, so they always agree." },
    { names: ["renderHeader"], text: "Put another picture behind the page header, or leave it out for a plain one." },
  ],
  list: [
    { names: ["CUSTOMERS", "CURRENCY"], text: "Read your own rows, and set the currency they are in. Money is a decimal string." },
    { names: ["addCustomer", "editCustomer", "removeCustomer"], text: "Send each change to your server. The page keeps it for the visit until you do." },
    { names: ["columnsFor", "Customer"], text: "To list something other than customers, change the type and the columns." },
  ],
  calendar: [
    { names: ["EVENTS", "CALENDARS", "PEOPLE"], text: "Read these from your calendar. Times are written YYYY-MM-DDTHH:mm, with no time zone." },
    { names: ["changeEvents"], text: "Send the events to your server after a change. Undo puts back the ones before it." },
    { names: ["NOW", "VIEWER"], text: "Pass your own clock and the person who is signed in." },
  ],
  roadmap: [
    { names: ["ITEMS", "MILESTONES", "TEAMS", "WINDOWS"], text: "Read your own plan, and list the stretches of time a reader can pick." },
    { names: ["addItem", "changeStatus"], text: "Send each change to your server. The page keeps it for the visit until you do." },
    { names: ["TODAY"], text: "Pass today's date, which draws the line across the timeline." },
  ],
  chat: [
    { names: ["TRANSPORT"], text: "Connect a model here. Run init chat for the route, then remove this line and its use: the chat posts to /api/chat on its own." },
    { names: ["DEMO_THREADS", "DEMO_MENTIONS", "MODELS"], text: "Swap the sample history, mentions and models for yours." },
    { names: ["DemoBoard"], text: "Put your own tiles on the first screen." },
  ],
  notifications: [
    { names: ["useNotifications"], text: "Swap this record for your own. The bell in the top bar and this page both read it, so they always agree." },
    { names: ["onRead"], text: "Take the reader to what a notification is about when they open it." },
  ],
  settings: [
    { names: ["save", "set"], text: "Send each value to your server. The page keeps it for the visit until you do." },
    { names: ["check"], text: "Return your own rules, or the error your server sends back, and it shows under the field." },
    { names: ["pick"], text: "Upload the picture a reader picks, and keep the address it comes back with." },
  ],
  "sign-in": [
    { names: ["signIn", "signUp"], text: "Hand the details to your auth provider, then take the reader into the app." },
    { names: ["singleSignOn"], text: "Start single sign-on, or leave it out and the button goes." },
    { names: ["error", "pending"], text: "Pass what your provider answers: a problem shows over the fields, and the button waits while it works." },
  ],
  "sign-in-split": [
    { names: ["PROVIDERS", "signInWith"], text: "List the providers your app takes, and start each one's sign-in." },
    { names: ["signIn"], text: "Hand the email and the password to your auth provider, then take the reader into the app." },
    { names: ["error", "pending"], text: "Pass what your provider answers: a problem shows over the fields, and the button waits while it works." },
    { names: ["FIELD_COLOURS", "panel"], text: "Move the field's colours, or put your own picture in its place." },
  ],
  landing: [
    { names: ["CUSTOMERS", "FEATURES", "STATS", "QUOTES"], text: "Write your own product into the page's sections." },
    { names: ["SECTIONS", "FOOTER_COLUMNS"], text: "Point the header and the footer at your own pages." },
    { names: ["SHIPPED", "HOURS_SAVED", "CHECKS", "SNIPPET"], text: "Show your own product in the tiles and the code sample, with figures you can stand behind." },
    { names: ["backdrop"], text: "Pass a scene or a picture of your own to go behind the top of the page, or leave it out." },
  ],
  pricing: [
    { names: ["PLANS", "COMPARED"], text: "Write your plans and what each one includes. Prices are decimal strings." },
    { names: ["CURRENCY"], text: "Set the currency every price is written in." },
  ],
  docs: [
    { names: ["DOCS_ROUTES", "COMPONENT_PAGES"], text: "Set where the section lives, and list your own articles in the sidebar." },
    { names: ["send"], text: "Send a reader's answer to \u201cWas this page helpful?\u201d to wherever you keep them." },
  ],
};
