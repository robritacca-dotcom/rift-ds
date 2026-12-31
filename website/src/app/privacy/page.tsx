import styles from "./page.module.css";
import { AUTHOR_NAME, AUTHOR_URL } from "@/config/brand.generated";

export default function PrivacyPage() {
  return (
    <>
      <div className={styles.privacyContainer}>
        <div className={`${styles.heading} animate-in`}>
          <h1 className={styles.title}>Privacy</h1>
          <p className={styles.subtitle}>What this site collects, and what it does not.</p>
        </div>

        <div className={`${styles.section} animate-in animate-delay-1`}>
          <h2 className={styles.sectionTitle}>Analytics</h2>
          <p className={styles.body}>
            This site uses Google Analytics. It counts visits, pages read,
            a few interactions such as scrolling, outbound link clicks and
            file downloads, and these actions of the site&apos;s own: copying
            an install snippet, copying the agent starter, copying a
            component&apos;s markdown, opening a component&apos;s schema, and
            opening the chat. All of it sits
            under a random identifier, not your name. It sets cookies to
            tell one visit from the next. To opt out, install
            Google&apos;s opt-out add-on. Blocking cookies in your browser
            stops your visits being linked together, though each page view
            is still counted.
          </p>
        </div>

        <div className={`${styles.section} animate-in animate-delay-2`}>
          <h2 className={styles.sectionTitle}>Your picks</h2>
          <p className={styles.body}>
            The site remembers what you pick for it: light or dark, the
            theme, the background, and a demo&apos;s
            shell, density, width and backdrop.
            They are kept in your browser&apos;s local storage, on this device.
            They leave it only as described below: the site chat records the theme and colour mode with each exchange and sends your picks and its own panel&apos;s settings with a message, unrecorded, so it can change one when you ask, and the demos send their
            page&apos;s settings with your messages and, while an agent is
            connected, keep them for half a minute at a time so the agent can
            read them.
          </p>
        </div>

        <div className={`${styles.section} animate-in animate-delay-2`}>
          <h2 className={styles.sectionTitle}>The site chat</h2>
          <p className={styles.body}>
            The chat answers questions about this design system and its site.
            Messages go to Anthropic, whose model writes the replies. For each
            exchange the site keeps the question, the answer, the page it was
            asked from, any text you had highlighted on it, the theme and colour mode you were reading it in and where the chat sat on the screen, which model answered, timing and token counts, and a
            thumbs verdict if you leave one. Each entry carries a scrambled,
            one-way stand-in for your network address so abuse can be
            spotted; it is not your name, and it cannot be turned back into
            an address. Everything is deleted after
            30 days. Do not type anything private into it.
          </p>
          <p className={styles.body}>
            The table command (Describe) on the Rift demo&apos;s tables and the labs bench works the same way, with less
            kept: what you type and the table&apos;s current setup go to
            Anthropic, whose model picks the new setup. Its rate limit and
            budget share the chat&apos;s, and the commands themselves are not
            stored. The assistant on the Rift demo is the same: your
            messages in that conversation, the table&apos;s setup, the changes
            you make to its demo records, and the text you highlight or the
            rows you tick on that page go to Anthropic, and the messages
            themselves are not stored. The Rift demo&apos;s own section below covers
            what the demo itself keeps, your first message to the assistant included. While the assistant is open, a highlight,
            a tick or a record you open is sent as you make it, before you type anything, so it can
            suggest questions about it.
          </p>
          <p className={styles.body}>
            The assistant in the raceway chat lab works the same way: your
            messages in that conversation, what its 3D model shows, and the
            names, kinds and sizes of any files you attach go to Anthropic,
            and none of it is stored. The files themselves never leave your
            browser. Its rate limit and budget share the chat&apos;s.
          </p>
        </div>

        <div className={`${styles.section} animate-in animate-delay-3`}>
          <h2 className={styles.sectionTitle}>Feedback</h2>
          <p className={styles.body}>
            The feedback page keeps what you send, and so does the site
            chat when it drafts a note for you and you press Send on it: whether it is feedback or
            a request, the components and blocks you picked, your message,
            and your star rating, name and email if you give them. It carries the same
            scrambled stand-in for your network address the chat uses, so
            abuse can be spotted. The site&apos;s author reads every note and
            uses Claude, Anthropic&apos;s model, to sort and summarise them,
            so the notes are sent to Anthropic for that. An email is used
            only to reply to that note, never added to a list. Everything is
            deleted within a year.
          </p>
        </div>

        <div className={`${styles.section} animate-in animate-delay-3`}>
          <h2 className={styles.sectionTitle}>The Rift demo</h2>
          <p className={styles.body}>
            The Rift demo&apos;s orders, products, customers, storefronts,
            bank accounts, reports and calendar plans are fictional, and no bank is connected. Looking around keeps nothing. From your first change, or your first message to its assistant, the site keeps a Shop of your own, so your
            changes are still there when you come back: it sets a cookie holding a random id that says nothing
            about you, and under it keeps your changes (as listed below) and what you let the
            assistant and each agent do. If that first message comes before the site has kept anything,
            the changes your page was holding and what you had let the assistant do go into your Shop with it.
            Your Shop is deleted a day after its last use; the cookie lasts thirty days and by then points at
            nothing. Reset demo gives you a new one at once.
            Your messages to its assistant go to Anthropic and are not
            stored. With your messages it sends the page you are on, the changes made on it, the record you have open (an order, a customer, a product, a
            storefront, an account or a report), the plan or day open on the calendar, the title of anything else open beside the page,
            the latest lines of your Activity list (what waits for your answer, what was changed, turned down
            or left unanswered, when, and the name of the agent that asked), the text you highlight, the
            rows you tick, the settings of the
            page&apos;s controls (such as its theme, its density and which
            panels are open) and what you have let the assistant do. None of
            that is stored either, apart from what goes into your Shop on a first message, as above,
            and a change the assistant makes for you, which your Shop keeps like any other.
          </p>
          <p className={styles.body}>
            Connecting an agent gives your Shop a short code, so the page, its
            assistant and your agent change the same records. Your Shop keeps
            the records you changed as they now stand, the list of changes (which
            records, which action, the amounts, dates, percentages and options you set, when, and whether it came from the page, the
            assistant or an agent, by the name the agent gives), a change that
            is waiting for your answer, the agents that have joined, by the
            name each gives, whether you have disconnected one, when each last
            called, and what you have allowed each of them and the assistant to
            do. While an agent is connected, what your page shows (which page,
            and the settings of its controls, such as its theme, its density, a
            table&apos;s search, sort and filters, and whether a panel is open)
            is kept for half a minute at a time, so the agent can read it, and
            what the agent asks your page to show (a page to open or a control
            to set, a message for the page&apos;s assistant among them) is
            kept for about two minutes. Your browser also sends its time zone
            with the page&apos;s requests to this site, which does not use it
            or keep it. Beyond that half minute, the
            only words you type that your Shop keeps are the names you give
            reports, and the name, contact, email address and phone number
            you give a customer you add or edit, the name and description
            you give a product, and any answer of your own you type instead of
            picking from a list (a product&apos;s category; a customer&apos;s
            segment, region, account owner or payment terms; what an account is
            for and who looks after it; what a plan is), each one short line. The
            business is fictional and nothing is ever sent to a contact, so
            please make these up rather than enter a real person&apos;s
            details.
            The code is the only key to your Shop, so anyone you give it to
            can see and change its fictional records. A code stops working
            within a day of your page last asking for it, and the Shop is
            deleted a day after it was last used.
            To keep the demo up for everyone, each request is counted against a
            limit using the same scrambled stand-in for your network address
            the chat uses, and an agent&apos;s requests are also counted against
            the code it joined by. Those counts are deleted within about two
            days. What you say to your agent stays with your agent and its provider.
          </p>
        </div>

        <div className={`${styles.section} animate-in animate-delay-3`}>
          <h2 className={styles.sectionTitle}>The Hospital demo</h2>
          <p className={styles.body}>
            The Hospital demo, reached from the Rift demo&apos;s switcher, is
            the front desk of an emergency department at a hospital that does
            not exist. Its patients, health numbers, phone numbers, addresses
            and visits are made up, no health card is checked with anyone, and
            nothing you do there reaches a hospital or a person.
          </p>
          <p className={styles.body}>
            It keeps a department for you the way the Family demo keeps a
            household: one cookie of its own, a random identifier that says
            nothing about you, and under it the records you changed, the list
            of changes, what you have allowed the assistant and each agent to
            do, the agents you connected, by name, and a change that is
            waiting for your answer. The words you type that it keeps are the
            ones a change takes: a new patient&apos;s name, date of birth,
            health number and version code, and a patient&apos;s phone,
            address, family doctor, emergency contact and their phone number, allergies
            and the language they speak, and a complaint written in your own
            words where the department&apos;s list has none that fits. Please
            make all of these up: never enter a real person&apos;s details or
            a real health number. A department is deleted a day after it was
            last used; the cookie lasts thirty days and by then points at
            nothing. Reset demo, in its Settings, gives you a new one at once.
          </p>
          <p className={styles.body}>
            Your messages to its assistant go to Anthropic and are not stored,
            with the same page, open record, ticked rows, highlighted text and
            on-screen controls the Family demo sends. A connected agent reads
            and acts in your department alone, by the same code or key, and
            each request is counted against the same limits.
          </p>
        </div>

        <div className={`${styles.section} animate-in animate-delay-3`}>
          <h2 className={styles.sectionTitle}>The Family demo</h2>
          <p className={styles.body}>
            The Family demo, reached from the Rift demo&apos;s switcher, is a
            fictional family&apos;s bank. Its people, accounts, transactions
            and bills are made up, the banks it names hold none of them, and
            no bank is connected: nothing you do there moves money or reaches
            anyone.
          </p>
          <p className={styles.body}>
            So that the page, its assistant and an agent you connect all
            change the same records, the site keeps a household for you. It
            sets one cookie, a random identifier that says nothing about
            you, to tell your household from another visitor&apos;s. Under
            it the site keeps the records you changed as they now stand, the
            list of changes (which records, which action, the amounts,
            dates and options you set, when, and whether it came from the
            page, the assistant or an agent, by the name the agent gives),
            what you have allowed the assistant and each agent to do, the
            agents you have connected, by name, and a change that is waiting
            for your answer. The only words you type that it keeps are the
            short ones a change takes: a nickname for an account, a
            recipient&apos;s name, what they are to the family and the email
            address or phone number money would go to, a memo on a
            transfer, the name of a scheduled transfer, the name you give a
            report and who a wire is for. Nothing is ever sent to anyone, so please make these up
            rather than enter a real person&apos;s details. A household is
            deleted a day after it was last used; the cookie lasts thirty
            days and by then points at nothing. Reset demo, in its
            Settings, gives you a new household at once.
          </p>
          <p className={styles.body}>
            Your messages to its assistant, and the sentence you give its
            tables&apos; Describe, go to Anthropic and are not stored. With a
            message the site sends the page you are on, the record you have
            open, the rows you tick, the text you highlight, the controls on
            your screen with their settings (a table&apos;s search and
            filters among them) and the latest changes in your household.
            While an agent is connected, the same page and controls are kept
            for half a minute at a time, and the agent can read them, so it
            can open a page or set a control for you. What it asked your page
            to show is kept for about two minutes. An agent you connect joins by a short
            code your page shows, or by a key shown once, and acts in your
            household alone, within what you allow it; anyone you give the
            code or the key to can do the same. A picture
            you choose for a family member stays in your browser and is
            never uploaded. To keep the demo up for everyone, each request
            is counted against a limit using the same scrambled stand-in for
            your network address the chat uses, and those counts are deleted
            within about two days.
          </p>
        </div>

        <div className={`${styles.section} animate-in animate-delay-3`}>
          <h2 className={styles.sectionTitle}>Registry downloads</h2>
          <p className={styles.body}>
            When a tool fetches a component from the shadcn registry, the
            site adds one to that day&apos;s tally for that component, along
            with the kind of client that asked: the shadcn CLI, another
            script, a browser, or a crawler. Nothing else is recorded. No
            network address, no identifier and no cookie is kept with the
            count, so it cannot be traced to you, and it is kept without an
            end date.
          </p>
        </div>

        <div className={`${styles.section} animate-in animate-delay-3`}>
          <h2 className={styles.sectionTitle}>What this site does not do</h2>
          <p className={styles.body}>
            No accounts. No advertising. Nothing is sold or shared for
            marketing. The only data collected is the analytics, the chat logs,
            the feedback, the registry tally and what the demos keep, described
            above, and all of it is used only to run and improve the site. The
            machine-readable endpoint at /api/mcp keeps nothing of its own: its
            documentation tools read published data and answer, its demo tools
            write only to a visitor&apos;s demo as described above, and code sent to its checker is
            read for that one answer and kept nowhere. An image or a DESIGN.md you drop on
            the playground never leaves your browser: it is read there to
            sample its colours or read its tokens, and nothing about it is
            uploaded or kept. A DESIGN.md you drop on the Rift demo&apos;s
            Theme page is read the same way, and the theme made from it,
            with the report of how it was matched, is kept in your browser alone, until you replace it, remove it,
            reset the demo or clear your browser&apos;s storage. While you wear it, what it sets (its colours, sizes
            and typefaces, never the file&apos;s name or its words) goes with a message you send Rift AI and to an agent you
            connect, so either can answer about it. If a file names a
            font that Google Fonts carries, your browser fetches that font from
            Google, which sees the font&apos;s name and your network address, not
            the file. The same
            goes for files you attach in a scripted chat, on the
            playground, the chat block or the chat widget&apos;s own
            page: they are read in your browser to draw their previews, and
            are never uploaded or kept. The site’s own chat takes text
            only.
          </p>
        </div>

        <div className={`${styles.section} animate-in animate-delay-3`}>
          <h2 className={styles.sectionTitle}>Questions</h2>
          <p className={styles.body}>
            {/* Who runs the site; AUTHOR_NAME/AUTHOR_URL own the values. */}
            This site is designed, built and run by{" "}
            <a href={AUTHOR_URL} target="_blank" rel="noopener noreferrer">{AUTHOR_NAME}</a>.
            Open an issue on the project&apos;s GitHub repository.
          </p>
        </div>
      </div>
    </>
  );
}
