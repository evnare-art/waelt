import type { Config } from "@netlify/functions";

export default async (req: Request) => {
  const { next_run } = await req.json().catch(() => ({ next_run: null }));
  const cronSecret = Netlify.env.get("CRON_SECRET");

  if (!cronSecret) {
    console.error("[review-requests-cron] CRON_SECRET is not configured; skipping run.");
    return;
  }

  const baseUrl = (
    Netlify.env.get("URL") ||
    Netlify.env.get("NEXT_PUBLIC_SITE_URL") ||
    "https://waeltishop.com"
  ).replace(/\/+$/, "");

  const endpoint = `${baseUrl}/api/cron/review-requests`;
  const response = await fetch(endpoint, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${cronSecret}`,
    },
  });

  const body = await response.text();
  if (!response.ok) {
    console.error(
      `[review-requests-cron] Failed (${response.status}): ${body} (next_run: ${next_run})`
    );
    throw new Error(`Review requests cron failed with status ${response.status}`);
  }

  console.log(`[review-requests-cron] Completed: ${body} (next_run: ${next_run})`);
};

export const config: Config = {
  // 09:00 UTC daily (10:00 CET / 11:00 CEST in Switzerland)
  schedule: "0 9 * * *",
};
