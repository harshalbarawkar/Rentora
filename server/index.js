import { database, seed } from "./data.js";
import { createApp } from "./app.js";
import { reminders, mailer } from "./services.js";
const demo = process.argv.includes("--demo");
const env = demo ? {} : process.env;
let uri = env.MONGODB_URI;
if (demo) {
  const { MongoMemoryServer } = await import("mongodb-memory-server-core");
  const mongo = await MongoMemoryServer.create({
    instance: { args: process.platform === "win32" ? [] : ["--nounixsocket"] },
    binary: { version: "7.0.14" },
  });
  uri = mongo.getUri("rentora");
}
const { db } = await database(uri);
if (demo) await seed(db);
const send = mailer(db, env);
const app = createApp(db, env, demo, send);
const port = Number(env.PORT || 4000);
app.listen(port, demo ? "127.0.0.1" : "0.0.0.0", () =>
  console.log("Rentora http://127.0.0.1:" + port),
);
const run = () =>
  reminders(db, send).catch(() => console.warn("Reminder check unavailable"));
run();
setInterval(run, 3600000);
