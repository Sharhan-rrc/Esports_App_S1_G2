import "dotenv/config";
import { refreshUserReport, userReportFile } from "../logging/userReport.js";
import { prisma } from "../db.js";

try {
  console.log(await refreshUserReport());
  console.log("Saved:", userReportFile);
} catch {
  console.error("Cannot refresh user logs. Check the Clerk keys in apps/backend/.env and your connection.");
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
