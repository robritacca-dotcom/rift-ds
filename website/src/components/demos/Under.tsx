import type { ReactNode } from "react";
import { Stack } from "rift-ds/components/Stack/Stack";
import { Text } from "rift-ds/components/Text/Text";

/** A value with a quieter line under it, everywhere the demos stack the two: what a page's table gives a column of its own, kept in the panel's narrower one, or what a name is. */
export function Under({ children, line, end = false }: { children: ReactNode; line?: ReactNode; /** In a column that aligns to the end. */ end?: boolean }) {
  return (
    <Stack as="span" gap="050" align={end ? "end" : "start"}>
      <span>{children}</span>
      {line ? (
        <Text as="span" tier="paragraph-sm" tone="neutral">
          {line}
        </Text>
      ) : null}
    </Stack>
  );
}
