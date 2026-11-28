import Link from "next/link";
import { Panel } from "rift-ds/components/Panel/Panel";
import { DISCORD_URL } from "@/config/brand.generated";
import FeedbackForm from "./FeedbackForm";
import styles from "./page.module.css";

export default function FeedbackPage() {
  return (
    <div className={styles.container}>
      <div className={`${styles.heading} animate-in`}>
        <h1 className={styles.title}>Feedback</h1>
        <p className={styles.subtitle}>
          What works, what doesn&apos;t, and what&apos;s missing.
        </p>
      </div>

      <Panel bordered className={`${styles.card} animate-in animate-delay-1`}>
        <FeedbackForm discordUrl={DISCORD_URL} />
      </Panel>

      <div className={`${styles.notes} animate-in animate-delay-2`}>
        <p className={styles.note}>
          Rather talk it through?{" "}
          <a href={DISCORD_URL} target="_blank" rel="noreferrer">
            Join the Discord
          </a>
          .
        </p>
        <p className={styles.note}>
          Every note is kept for up to a year and read by the site&apos;s author,
          who uses Claude to sort them. The <Link href="/privacy">privacy page</Link>{" "}
          has the details.
        </p>
      </div>
    </div>
  );
}
