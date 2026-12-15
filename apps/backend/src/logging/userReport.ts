import { clerkClient } from "@clerk/express";
import { existsSync, readFileSync } from "node:fs";
import { appendFile, mkdir, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { prisma } from "../db.js";

function projectDirectory() {
  let directory = dirname(fileURLToPath(import.meta.url));
  while (true) {
    const manifest = join(directory, "package.json");
    if (existsSync(manifest) && JSON.parse(readFileSync(manifest, "utf8")).name === "esports-app") return directory;
    const parent = dirname(directory);
    if (parent === directory) throw new Error("Cannot find the esports project directory.");
    directory = parent;
  }
}

export const userReportFile = join(process.env.VERCEL ? process.cwd() : projectDirectory(), "logs", "esports-users.log");
const eventsFile = join(dirname(userReportFile), "user-events.log");
type Account = { type: string; email: string; clerkId: string; databaseId: number | null };
let previousAccounts = new Map<string, Account>();
let pending: Promise<string> | undefined;
let started = false;
let scheduled: ReturnType<typeof setTimeout> | undefined;

async function writeReport() {
  const users = [];
  for (let offset = 0; ; offset += 100) {
    const page = await clerkClient.users.getUserList({ limit: 100, offset });
    users.push(...page.data);
    if (users.length >= page.totalCount || !page.data.length) break;
  }
  let databaseUsers: { id: number; clerkId: string }[] | null = null;
  try { databaseUsers = await prisma.user.findMany({ select: { id: true, clerkId: true } }); }
  catch { /* Account reporting remains available when local PostgreSQL is stopped. */ }
  const accounts = users.map(user => {
    const email = user.emailAddresses.find(address => address.id === user.primaryEmailAddressId)?.emailAddress
      ?? user.emailAddresses[0]?.emailAddress ?? "(no email)";
    return {
      type: user.emailAddresses.some(address => address.emailAddress.includes("+clerk_test")) ? "TEST" : "USER",
      email, clerkId: user.id,
      databaseId: databaseUsers?.find(row => row.clerkId === user.id)?.id ?? null,
    };
  });
  const url = new URL(process.env.DATABASE_URL ?? "postgresql://localhost/unknown");
  const timestamp = new Date().toISOString();
  const report = [
    "E-SPORTS USER REPORT", "Updated: " + timestamp,
    "Source: Clerk accounts | Database: " + url.hostname + (url.port ? ":" + url.port : "") + url.pathname,
    "Database status: " + (databaseUsers ? "Connected" : "Unavailable; database IDs not checked"), "",
    "TYPE   | EMAIL                                            | CLERK USER ID                     | DATABASE ID",
    "-".repeat(113),
    ...accounts.map(row => [row.type.padEnd(6), row.email.padEnd(48), row.clerkId.padEnd(33),
      databaseUsers ? String(row.databaseId ?? "NO ROW YET") : "NOT CHECKED"].join(" | ")),
    "", "Total Clerk accounts: " + accounts.length,
    "NO ROW YET: Registered in Clerk, but no User row in this database yet.",
    "Local sign-ins use local PostgreSQL. Vercel sign-ins use the separate Neon database.",
    "Updates automatically while the local backend runs. Refresh manually: npm run users:list",
    "Account changes are recorded in logs/user-events.log. Passwords and session tokens are excluded.", "",
  ].join("\n");
  await mkdir(dirname(userReportFile), { recursive: true });
  await writeFile(userReportFile + ".tmp", report, "utf8");
  await rename(userReportFile + ".tmp", userReportFile);
  const events: string[] = [];
  for (const account of accounts) {
    const old = previousAccounts.get(account.clerkId);
    const event = !old ? "ACCOUNT_FIRST_SEEN"
      : old.email !== account.email ? "ACCOUNT_EMAIL_CHANGED"
      : databaseUsers && old.databaseId !== account.databaseId ? "DATABASE_LINK_CHANGED" : null;
    if (event) {
      events.push(JSON.stringify({ timestamp, event, ...account, databaseChecked: databaseUsers !== null }));
      console.log("[users]", event, account.email, account.clerkId);
    }
  }
  if (events.length) await appendFile(eventsFile, events.join("\n") + "\n", "utf8");
  previousAccounts = new Map(accounts.map(account => [account.clerkId, databaseUsers ? account
    : { ...account, databaseId: previousAccounts.get(account.clerkId)?.databaseId ?? null }]));
  return report;
}

/** One shared refresh prevents polling and authenticated requests from overlapping. */
export function refreshUserReport(): Promise<string> {
  if (!pending) pending = writeReport().finally(() => { pending = undefined; });
  return pending;
}

function refreshInBackground() {
  void refreshUserReport().catch(() => {
    console.warn("[users] Could not refresh account logs. Check Clerk keys/network; the previous report is retained.");
  });
}

export function scheduleUserReportRefresh() {
  if (!started || scheduled) return;
  scheduled = setTimeout(() => { scheduled = undefined; refreshInBackground(); }, 1000);
  scheduled.unref();
}

/** Local startup only: Vercel has no durable filesystem on this laptop. */
export function startUserReports() {
  if (process.env.VERCEL || process.env.NODE_ENV === "production" || process.env.USER_REPORT_LOGGING === "false") {
    return async () => {};
  }
  started = true;
  const configured = Number(process.env.USER_REPORT_INTERVAL_MS || 30000);
  const intervalMs = Number.isFinite(configured) ? Math.max(10000, configured) : 30000;
  console.log("[users] Automatic account report:", userReportFile);
  refreshInBackground();
  const interval = setInterval(refreshInBackground, intervalMs);
  interval.unref();
  return async () => {
    started = false;
    clearInterval(interval);
    if (scheduled) { clearTimeout(scheduled); scheduled = undefined; }
    await pending?.catch(() => undefined);
  };
}
