// Pull urls.txt from the repo's main branch — single source of truth.
// Edit urls.txt, commit, push. Next cron tick uses the new list. No redeploy.
const URLS_RAW =
  "https://raw.githubusercontent.com/roeimichael/uptimerobot-keepalive/main/urls.txt";

export default {
  async scheduled(_event: ScheduledEvent, _env: unknown, ctx: ExecutionContext) {
    ctx.waitUntil(pingAll());
  },
  async fetch(): Promise<Response> {
    const lines = await pingAll();
    return new Response(lines.join("\n") + "\n", {
      headers: { "content-type": "text/plain" },
    });
  },
};

async function pingAll(): Promise<string[]> {
  const res = await fetch(URLS_RAW, { cf: { cacheTtl: 60 } as any });
  if (!res.ok) {
    const msg = `FAIL fetch_urls ${res.status}`;
    console.log(msg);
    return [msg];
  }
  const urls = (await res.text())
    .split("\n")
    .map((l) => l.split("#")[0].trim())
    .filter((l) => l.length > 0);

  const results = await Promise.all(urls.map(pingOne));
  results.forEach((line) => console.log(line));
  return results;
}

async function pingOne(url: string): Promise<string> {
  try {
    const r = await fetch(url, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(10_000),
      headers: { "user-agent": "keepalive-pinger/1.0 (cf-worker)" },
    });
    const healthy = r.status >= 200 && r.status < 400;
    return `${healthy ? "OK" : "FAIL"} ${r.status} ${url}`;
  } catch (e) {
    return `FAIL 000 ${url} ${(e as Error).message}`;
  }
}
