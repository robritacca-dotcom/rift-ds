import type { ReactNode } from "react";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Text } from "rift-ds/components/Text/Text";
import styles from "./Under.module.css";

/** A value with a quieter line under it, everywhere the demos stack the two: what a page's table gives a column of its own, kept in the panel's narrower one, or what a name is. */
export function Under({ children, line, end = false }: { children: ReactNode; line?: ReactNode; /** In a column that aligns to the end. */ end?: boolean }) {
  return (
    <Stack as="span" gap="050" align={end ? "end" : "start"} className={styles.under}>
      <span className={styles.line}>{children}</span>
      {line ? (
        <Text as="span" tier="paragraph-sm" tone="neutral" className={styles.line}>
          {line}
        </Text>
      ) : null}
    </Stack>
  );
}
