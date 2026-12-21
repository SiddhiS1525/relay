import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { MongoClient } from "mongodb";
import { createApp } from "../server/app.js";
import { once } from "node:events";

let mongo, client, records, server, url;
const sample = {
  title: "Database timeout",
  service: "Checkout",
  status: "Open",
  severity: "High",
  details: "Slow responses",
  resolution: "",
  owner: "",
};
before(async () => {
  mongo = await MongoMemoryServer.create({ binary: { version: "7.0.24" } });
  client = await new MongoClient(mongo.getUri()).connect();
  records = client.db("test").collection("incidents");
  server = createApp(records).listen(0, "127.0.0.1");
  await once(server, "listening");
  url = "http://127.0.0.1:" + server.address().port + "/api/incidents";
});
after(async () => {
  server?.close();
  await client?.close();
  await mongo?.stop();
});
function send(method, data, suffix = "") {
  return fetch(url + suffix, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}
test("create, reject incomplete resolution, resolve, list, delete and repeat delete", async () => {
  const response = await send("POST", sample);
  assert.equal(response.status, 201);
  const record = await response.json();
  const path = "/" + record._id;
  const resolved = { ...sample, status: "Resolved" };
  assert.equal((await send("PUT", resolved, path)).status, 400);
  assert.equal((await records.findOne()).status, "Open");
  const fix = { ...resolved, resolution: "Restored connection pool" };
  assert.equal((await send("PUT", fix, path)).status, 200);
  assert.equal((await records.findOne()).resolution, fix.resolution);
  assert.equal((await (await fetch(url)).json())[0].status, "Resolved");
  assert.equal((await send("DELETE", undefined, path)).status, 204);
  assert.equal(await records.countDocuments(), 0);
  assert.equal((await send("DELETE", undefined, path)).status, 404);
});
test("invalid fields never reach storage", async () => {
  for (const change of [
    { title: "     " },
    { severity: "Urgent" },
    { service: 12 },
    { extra: true },
    { details: "x".repeat(1001) },
  ]) {
    assert.equal((await send("POST", { ...sample, ...change })).status, 400);
  }
  assert.equal(await records.countDocuments(), 0);
});
test("bad IDs and malformed JSON return 400", async () => {
  assert.equal((await send("PUT", sample, "/abc")).status, 400);
  assert.equal(
    (
      await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{",
      })
    ).status,
    400,
  );
});
