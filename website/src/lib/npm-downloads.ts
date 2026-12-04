import { PACKAGE_NAME } from "@/config/brand.generated";

/* The package's npm installs to date, for the home page's counts band.
   npm's public downloads API answers a range of at most 18 months, so the
   count from first publish (the registry's `time.created`) is summed one
   year at a time. The home page is static, so both reads happen once, when
   the site builds, never per visit (app/page.tsx says why it is never
   revalidated).

   It fails closed: any failure, timeout or unexpected shape returns null,
   and the band leaves the figure out rather than show a wrong one. */

const DAY_MS = 86400000;
const WINDOW_DAYS = 365;

const day = (date: Date) => date.toISOString().slice(0, 10);

async function readJson(url: string): Promise<unknown> {
  // No cache option: Vercel's data cache outlives a deploy, so a cached
  // response would freeze the figure; uncached, each build reads it fresh.
  const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response.json();
}

export async function getNpmDownloads(): Promise<number | null> {
  try {
    const name = encodeURIComponent(PACKAGE_NAME);
    const meta = (await readJson(`https://registry.npmjs.org/${name}`)) as {
      time?: { created?: unknown };
    };
    const created = typeof meta?.time?.created === "string" ? new Date(meta.time.created) : null;
    if (!created || Number.isNaN(created.getTime())) return null;

    const end = new Date();
    const windows: [string, string][] = [];
    for (let start = created; start <= end; start = new Date(start.getTime() + WINDOW_DAYS * DAY_MS)) {
      const stop = new Date(Math.min(start.getTime() + (WINDOW_DAYS - 1) * DAY_MS, end.getTime()));
      windows.push([day(start), day(stop)]);
    }

    const counts = await Promise.all(
      windows.map(async ([from, to]) => {
        const data = (await readJson(`https://api.npmjs.org/downloads/point/${from}:${to}/${name}`)) as {
          downloads?: unknown;
        };
        if (typeof data?.downloads !== "number") throw new Error("Unexpected downloads response");
        return data.downloads;
      })
    );
    return counts.reduce((sum, count) => sum + count, 0);
  } catch {
    return null;
  }
}
