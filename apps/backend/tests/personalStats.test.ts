import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import app from "../src/app.js";

test("profile stats require sign-in for every operation", async () => {
  const server = app.listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    const address = server.address();
    assert(address && typeof address !== "string");
    const url = `http://127.0.0.1:${address.port}/api/v1/personal-stats`;
    for (const [method, path] of [["GET", ""], ["POST", ""], ["PUT", "/1"], ["DELETE", "/1"]]) {
      const response = await fetch(url + path, { method });
      assert.equal(response.status, 401, method);
      assert.equal(response.headers.get("cache-control"), "private, no-store");
      assert.deepEqual(await response.json(), { message: "Sign in to access your profile." });
    }
  } finally {
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
