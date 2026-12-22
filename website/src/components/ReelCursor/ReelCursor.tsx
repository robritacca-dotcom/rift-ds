import styles from "./ReelCursor.module.css";

/** The staged pointer, dressed as a collaborator's cursor so it never reads
    as the visitor's own: a rounded arrow, or an I-beam while it types, with
    a name tag trailing it and a ring that pulses on a click. On the phone
    it is a fingertip instead, a soft disc with the same ring on a tap.
    Positioned by the reel that drives it (HomeDemoFrame, HomeChatFrame), never by React state. */
export function ReelCursor({ ref, touch, name }: { ref: React.Ref<HTMLDivElement>; touch: boolean; name: string }) {
  return (
    <div ref={ref} className={styles.cursor} data-mode="pointer" data-touch={touch || undefined}>
      <span className={styles.ring} />
      <span className={styles.finger} />
      <svg className={styles.arrow} viewBox="0 0 28 28" width="30" height="30">
        <path d="M4.2 3.1 24.5 10.6c1.2.45 1.15 2.15-.07 2.52l-8.6 2.62-2.66 8.6c-.37 1.22-2.07 1.27-2.52.07L3.1 4.2c-.33-.88.22-1.43 1.1-1.1Z" />
      </svg>
      <svg className={styles.beam} viewBox="0 0 16 28" width="16" height="28">
        <path d="M3 2h4l1 1 1-1h4v2.5h-3V23.5h3V26H9l-1-1-1 1H3v-2.5h3V4.5H3z" />
      </svg>
      <span className={styles.tag}>{name}</span>
    </div>
  );
}
