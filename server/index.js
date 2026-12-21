import { MongoClient } from "mongodb";
import { createApp } from "./app.js";
import { seed } from "./seed.js";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

let local, client;
async function shutdown() {
  await client?.close();
  await local?.stop({ doCleanup: false });
}
async function start() {
  let uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/relay";
  const demo = process.argv.includes("--demo");
  if (demo) {
    const { MongoMemoryServer } = await import("mongodb-memory-server-core");
    const dbPath = resolve(".data");
    await mkdir(dbPath, { recursive: true });
    local = await MongoMemoryServer.create({
      binary: { version: "7.0.24" },
      instance: { dbPath, storageEngine: "wiredTiger" },
    });
    uri = local.getUri("relay");
  }
  client = new MongoClient(uri, { serverSelectionTimeoutMS: 5000 });
  await client.connect();
  const records = client.db().collection("incidents");
  if (demo || process.argv.includes("--seed")) await seed(records);
  const port = Number(process.env.PORT || 4000);
  const server = createApp(records).listen(port, "127.0.0.1", (err) => {
    if (err) {
      console.error("Cannot bind port", port);
      return shutdown();
    }
    console.log("Relay ready at http://127.0.0.1:" + port);
  });
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, () => server.close(shutdown));
}
start().catch(async (err) => {
  console.error(
    "Startup failed. Check MongoDB or the demo binary download.",
    err.name,
  );
  await shutdown();
  process.exitCode = 1;
});
