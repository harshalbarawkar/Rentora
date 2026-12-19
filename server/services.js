import nodemailer from "nodemailer";
import { createHmac } from "node:crypto";
import { matches } from "./data.js";
import { dateAt } from "../rules.js";
export function mailer(db, env) {
  const smtp =
    env.GMAIL_USER && env.GMAIL_APP_PASSWORD
      ? nodemailer.createTransport({
          service: "gmail",
          auth: { user: env.GMAIL_USER, pass: env.GMAIL_APP_PASSWORD },
        })
      : null;
  return async function notify(to, subject, text) {
    if (!to) return;
    try {
      if (smtp)
        await smtp.sendMail({
          from: env.GMAIL_USER,
          to,
          subject: "Rentora • " + subject,
          text,
        });
      else console.log("[mail preview]", subject);
    } catch {
      console.warn("Mail delivery failed:", subject);
    }
  };
}
export async function reminders(db, send) {
  const today = dateAt();
  const jobs = db.collection("bookings");
  for await (const b of jobs.find({
    status: "Active",
    end: { $lte: dateAt(1) },
    lastReminder: { $ne: today },
  })) {
    const result = await jobs.updateOne(
      { _id: b._id, lastReminder: { $ne: today } },
      { $set: { lastReminder: today } },
    );
    if (result.modifiedCount)
      await send(
        b.email,
        b.end < today ? "Rental overdue" : "Return reminder",
        b.title +
          " is due on " +
          b.end +
          ". Contact the owner to arrange return.",
      );
  }
}
export function validPayment(secret, order, payment, signature) {
  return matches(
    signature,
    createHmac("sha256", secret)
      .update(order + "|" + payment)
      .digest("hex"),
  );
}
export async function gateway(env, path, body) {
  const response = await fetch("https://api.razorpay.com/v1/" + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization:
        "Basic " +
        Buffer.from(
          env.RAZORPAY_KEY_ID + ":" + env.RAZORPAY_KEY_SECRET,
        ).toString("base64"),
      "Content-Type": "application/json",
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok)
    throw Object.assign(Error("Payment provider request failed"), {
      status: 502,
    });
  return response.json();
}
export async function record(db, entry, send, admin) {
  const logs = db.collection("logs");
  await logs.insertOne(entry);
  if (entry.status < 500) return;
  const { route } = entry;
  const count = await logs.countDocuments({
    route,
    status: { $gte: 500 },
    at: { $gte: new Date(Date.now() - 300000) },
  });
  if (count >= 3) {
    const result = await db
      .collection("incidents")
      .updateOne(
        { route, open: true },
        { $setOnInsert: { at: new Date(), route, open: true } },
        { upsert: true },
      );
    if (result.upsertedCount)
      await send(
        admin,
        "Critical incident",
        route + " returned at least three server errors in five minutes.",
      );
  }
}
