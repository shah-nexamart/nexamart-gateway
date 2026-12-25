import { test } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
process.env.JWT_ACCESS_SECRET = randomBytes(32).toString("hex");
process.env.JWT_REFRESH_SECRET = randomBytes(32).toString("hex");
const { createApp } = await import("../dist/app.js");
const { signAccessToken } = await import("nexamart-security");

test("gateway enforces sign-in and origin and sets correlation headers", async (t) => {
  const server = createApp().listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  t.after(() => server.close());
  const url = "http://127.0.0.1:" + server.address().port;
  const health = await fetch(url + "/health");
  assert.equal(health.status, 200);
  assert.ok(health.headers.get("x-request-id"));
  assert.equal((await fetch(url + "/protected")).status, 401);
  const denied = await fetch(url + "/api/orders");
  assert.equal(denied.status, 401);
  assert.match(denied.headers.get("cache-control"), /no-store/);
  assert.equal(
    (
      await fetch(url + "/api/auth/refresh", {
        method: "POST",
        headers: { origin: "https://example.org" },
      })
    ).status,
    403,
  );
  const token = signAccessToken({
    sub: "sample",
    role: "buyer",
    email: "test@example.org",
  });
  const response = await fetch(url + "/protected", {
    headers: { Authorization: "Bearer " + token },
  });
  assert.equal((await response.json()).user.role, "buyer");
});
