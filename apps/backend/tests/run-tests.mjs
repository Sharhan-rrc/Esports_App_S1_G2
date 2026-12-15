import "dotenv/config";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
import { generateKeyPairSync, sign } from "node:crypto";
import { spawnSync } from "node:child_process";

const testUrl = process.env.TEST_DATABASE_URL;
if (!testUrl || !new URL(testUrl).pathname.endsWith("_test") || testUrl === process.env.DATABASE_URL) {
    throw new Error("Set TEST_DATABASE_URL to a separate database whose name ends in _test.");
}
process.env.DATABASE_URL = testUrl;
process.env.DIRECT_URL = testUrl;
// Ephemeral signing keys exercise Clerk verification without contacting a real account.
const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
process.env.CLERK_JWT_KEY = publicKey.export({ type: "spki", format: "pem" });
process.env.CLERK_PUBLISHABLE_KEY = "pk_test_" + Buffer.from("lab-test.clerk.accounts.dev$").toString("base64");
process.env.CLERK_SECRET_KEY = "sk_test_local_fixture_only";
function sessionToken(overrides = {}) {
    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT", kid: "test-key", cat: "cl_B7d4PD111AAA" })).toString("base64url");
    const payload = Buffer.from(JSON.stringify({ sub: "user_lab_test", sid: "sess_lab_test",
        iss: "https://lab-test.clerk.accounts.dev", azp: process.env.FRONTEND_URL || "http://localhost:5173",
        iat: now, nbf: now - 5, exp: now + 600, ...overrides })).toString("base64url");
    const data = `${header}.${payload}`;
    return `${data}.${sign("RSA-SHA256", Buffer.from(data), privateKey).toString("base64url")}`;
}
process.env.TEST_SESSION_TOKEN = sessionToken({sub:"user_esports_test", metadata:{role:"admin"}});
process.env.TEST_OTHER_TOKEN = sessionToken({sub:"user_esports_other"});
process.env.TEST_EXPIRED_TOKEN = sessionToken({ exp: 1 });
process.env.TEST_WRONG_ORIGIN_TOKEN = sessionToken({ azp: "http://unapproved.example" });

function run(args) {
 const result = spawnSync(process.execPath, args, { stdio: "inherit", env: process.env });
 if (result.status !== 0) process.exit(result.status ?? 1);
}
run([require.resolve("prisma/build/index.js"), "migrate", "deploy"]);
run(["--import", "tsx", "prisma/seed.ts"]);
run(["--import", "tsx", "--test", "tests/scores.test.ts", "tests/streams.test.ts", "tests/personal-stats.test.ts", "tests/auth.test.ts", "tests/personalisation.test.ts", "tests/personalStats.test.ts"]);

