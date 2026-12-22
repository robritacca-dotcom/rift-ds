"use client";

/* The app a block that reads one needs: the sample studio (lib/sample-app.ts), run
   in this page with its chat on a script, so the block's preview is the block over a
   working app. In a consumer's project the same block reads its own route. */

import { useEffect, useRef, useState, type ReactNode } from "react";
import { AppLive, AppProvider, createAppScript } from "rift-ds/app/client";
import { ChatLauncher } from "rift-ds/chat";
import "rift-ds/chat/chat.css";
import { SiteChatProvider } from "@/components/SiteChat/SiteChatProvider";
import { SAMPLE_LINES, connectSampleAgents, sampleApp, startSampleApp } from "@/lib/sample-app";

const WIDGET = {
  title: sampleApp.assistant,
  tagline: "What should change?",
  starters: SAMPLE_LINES.map(({ prompt }) => ({ id: prompt, label: prompt })),
  disclaimer: "Scripted. No model is called.",
};

export function SampleApp({ children }: { children: ReactNode }) {
  const [{ connection, transport }] = useState(() => {
    const app = startSampleApp().connection;
    return { connection: app, transport: createAppScript(app, SAMPLE_LINES) };
  });
  const asked = useRef(false);
  useEffect(() => {
    /* Once, though development mounts it twice. */
    if (asked.current) return;
    asked.current = true;
    void connectSampleAgents(connection);
  }, [connection]);
  return (
    <AppProvider connection={connection}>
      <SiteChatProvider transport={transport}>
        {children}
        <ChatLauncher label="Ask the assistant" widget={WIDGET} />
        <AppLive />
      </SiteChatProvider>
    </AppProvider>
  );
}
