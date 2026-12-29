import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import next from "next";

test("production HTTP sign-in boundary", async t => {
  process.env.NODE_ENV = "production";
  const app = next({ dev: false, hostname: "localhost" });
  await app.prepare();
  const server = createServer(app.getRequestHandler());
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(async () => {
    server.close();
    await app.close();
  });
  const origin = "http://127.0.0.1:" + server.address().port;
  const visit = (path, opts) => fetch(origin + path, { redirect: "manual", ...opts });
  for (const path of ["/sign-in", "/sign-up", "/hub/pricing"]) {
    const response = await visit(path);
    assert.equal(response.status, 200, path);
    const html = await response.text();
    assert.match(html, /KnowGrow/);
  }
  for (const path of ["/course/demo/roadmap", "/workspace/profile", "/course/sample", "/admin/dashboard", "/workspace/billing"]) {
    const response = await visit(path);
    assert.equal(response.status, 307, path);
    assert.match(response.headers.get("location"), /sign-in\?next=/);
  }
  assert.equal((await visit("/api/user")).status, 401);
  for (const path of ["/api/garden","/api/html-lab","/api/notifications","/api/notifications/stream","/api/achievements"]) {
    assert.equal((await visit(path)).status,401,path);
  }
  const post = (action, source = origin) => visit("/api/auth", {
    method: "POST", headers: { origin: source, "content-type": "application/json" },
    body: JSON.stringify({ action }),
  });
  assert.equal((await post("logout", "https://untrusted.invalid")).status, 403);
  assert.equal((await post("profile")).status, 401);
  assert.deepEqual(await (await post("session")).json(), { user: null });
  const logout = await post("logout");
  assert.equal(logout.status, 200);
  const header = logout.headers.get("set-cookie");
  for (const flag of ["__Host-kg_session=", "Secure", "HttpOnly", "SameSite=lax", "Max-Age=0"]) assert.ok(header.includes(flag),flag);
});
