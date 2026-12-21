"use client";

/**
 * The stage, read from the address in the browser, so the page itself is
 * prerendered: the query only picks which shell is drawn.
 */

import { useSearchParams } from "next/navigation";
import ShellStage from "./ShellStage";
import { stageFromQuery } from "./stage";

export default function QueryStage() {
  const params = useSearchParams();
  const stage = stageFromQuery(Object.fromEntries(params.entries()));
  /* Keyed, so a new query mounts a fresh shell with its own open panel and chat. */
  return <ShellStage key={params.toString()} {...stage} />;
}
