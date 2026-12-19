import { database } from "./data.js";
const { client, db } = await database(process.env.MONGODB_URI);
try {
  const email = process.argv[2]?.toLowerCase();
  if (!email) throw Error("Supply a registered email");
  const result = await db
    .collection("users")
    .updateOne({ email }, { $set: { role: "admin" } });
  if (!result.matchedCount) throw Error("Account missing");
  console.log("Admin role granted. Refresh the app.");
} finally {
  await client.close();
}
