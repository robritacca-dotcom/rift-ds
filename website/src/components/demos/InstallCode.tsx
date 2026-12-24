"use client";

/** An install line on the demo's Get started page: a CodeBlock whose copy is counted under the same name as the get started guide's (lib/analytics.ts). */
import { CodeBlock } from "rift-ds/components/CodeBlock/CodeBlock";
import { SITE_EVENTS, trackEvent } from "@/lib/analytics";

export function InstallCode({ code, snippet }: { code: string; /** The name the copy is counted under. */ snippet: string }) {
  return <CodeBlock code={code} language="bash" showCopy onCopied={() => trackEvent(SITE_EVENTS.copyInstall, { snippet })} />;
}
