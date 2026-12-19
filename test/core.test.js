import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { createApp } from "../server/app.js";
import { database, seed } from "../server/data.js";
import { quote, days, dateAt, late } from "../rules.js";
import { record, reminders } from "../server/services.js";
test("Discount boundaries, invalid ranges, overdue fees", () => {
  assert.equal(quote(100, 200, 6).total, 800);
  assert.equal(quote(100, 200, 7).total, 830);
  assert.equal(quote(100, 200, 30).rent, 2400);
  assert.equal(days(dateAt(), dateAt(90)).length, 0);
  assert.equal(late({ end: "2026-12-01", rate: 125 }, "2026-12-03"), 250);
});
test("Isolated MongoDB and Express", async (t) => {
  const mongo = await MongoMemoryServer.create({
    instance: { args: process.platform === "win32" ? [] : ["--nounixsocket"] },
    binary: { version: "7.0.14" },
  });
  const { db, client } = await database(mongo.getUri("test"));
  await seed(db);
  const sent = [];
  const send = async (...message) => sent.push(message);
  let amount;
  async function fakeProvider(env, path, body) {
    if (body) {
      amount = body.amount;
      return { id: "order_test" };
    }
    return {
      amount,
      order_id: "order_test",
      currency: "INR",
      status: "captured",
    };
  }
  const server = createApp(
    db,
    {
      GMAIL_USER: "test@example.com",
      GMAIL_APP_PASSWORD: "fake",
      RAZORPAY_KEY_ID: "test",
      RAZORPAY_KEY_SECRET: "secret",
    },
    false,
    send,
    fakeProvider,
  ).listen(0, "127.0.0.1");
  await new Promise((r) => server.once("listening", r));
  t.after(async () => {
    await new Promise((r) => server.close(r));
    await client.close();
    await mongo.stop();
  });
  const request = async (cookie, path, body) => {
    const response = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/" + path,
      {
        method: body ? "POST" : "GET",
        headers: { cookie, "content-type": "application/json" },
        body: JSON.stringify(body),
      },
    );
    return {
      status: response.status,
      data: await response.json(),
      cookie: response.headers.get("set-cookie")?.split(";")[0],
    };
  };
  const login = async (role) =>
    (
      await request("", "auth/login", {
        email: role + "@rentora.test",
        password: "RentoraDemo!",
      })
    ).cookie;
  const customer = await login("customer"),
    owner = await login("owner"),
    admin = await login("admin");
  const product = (await request("", "state")).data.items[0]._id;
  const input = { product, start: dateAt(), end: dateAt(1) };
  await t.test("Role boundaries and validation", async () => {
    assert.equal((await request("", "pulse")).status, 401);
    assert.equal((await request(customer, "pulse")).status, 403);
    assert.equal((await request(admin, "pulse")).status, 200);
    assert.equal((await request(customer, "products", {})).status, 403);
    assert.equal(
      (await request(customer, "book", { ...input, start: dateAt(-1) })).status,
      400,
    );
    assert.equal(
      (
        await request("", "auth/register", {
          name: "A",
          email: "test@example.com",
          role: "admin",
          password: "longpassword",
        })
      ).status,
      400,
    );
  });
  await t.test(
    "Register, verify email once, create and edit a listing, enforce ownership",
    async () => {
      const { cookie } = await request("", "auth/register", {
        name: "New owner",
        email: "other@example.com",
        role: "owner",
        password: "longpassword",
      });
      const code = sent
        .find(
          (m) => m[0] === "other@example.com" && m[1] === "Verify your email",
        )[2]
        .split(": ")
        .pop();
      assert.equal((await request(cookie, "confirm", { code })).status, 200);
      assert.equal((await request(cookie, "confirm", { code })).status, 400);
      const listing = {
        title: "Test item",
        description: "Test description",
        city: "Pune",
        image: "/3.webp",
        active: true,
        category: "Cameras",
        rate: 250,
        deposit: 500,
      };
      assert.equal((await request(cookie, "products", listing)).status, 200);
      const item = await db
        .collection("products")
        .findOne({ title: listing.title });
      assert.equal((await request(owner, "products", item)).status, 404);
      assert.equal(
        (await request(cookie, "products", { ...item, rate: 320 })).status,
        200,
      );
      assert.equal(
        (await request(cookie, "remove/" + item._id, {})).status,
        200,
      );
    },
  );
  const ids = await Promise.all(
    [1, 2].map(async () => (await request(customer, "book", input)).data.id),
  );
  let path;
  await t.test(
    "Concurrent overlapping approvals: one winner, one 409",
    async () => {
      const results = await Promise.all(
        ids.map((id) => request(owner, "booking/" + id + "/approve", {})),
      );
      assert.deepEqual(results.map((x) => x.status).sort(), [200, 409]);
      path = "booking/" + ids[results.findIndex((x) => x.status === 200)] + "/";
      assert.equal((await request(customer, "book", input)).status, 409);
    },
  );
  await t.test(
    "Reject forgery and duplicate capture, verify signed checkout with fake provider",
    async () => {
      assert.equal(
        (await request(customer, path + "order", {})).data.order,
        "order_test",
      );
      const payload = {
        razorpay_payment_id: "pay_test",
        razorpay_signature: "wrong",
      };
      assert.equal(
        (await request(customer, path + "verify", payload)).status,
        403,
      );
      payload.razorpay_signature = createHmac("sha256", "secret")
        .update("order_test|pay_test")
        .digest("hex");
      assert.equal(
        (await request(customer, path + "verify", payload)).status,
        200,
      );
      assert.equal(
        (await request(customer, path + "verify", payload)).status,
        409,
      );
    },
  );
  await t.test(
    "Pickup, reminders, extension, return, deduction rules and review",
    async () => {
      const act = async (who, name, data = {}, status = 200) =>
        assert.equal(
          (await request(who, path + name, data)).status,
          status,
          name,
        );
      const photo = "data:image/jpeg;base64,/9j/2Q==";
      await act(customer, "before", { photo, note: "good" }, 403);
      await act(owner, "before", { photo, note: "good" });
      await act(owner, "before", { photo, note: "changed" }, 409);
      await act(customer, "confirmCondition", {
        phase: "before",
        response: "Confirmed",
      });
      await act(owner, "collect");
      const report = {
        category: "Damaged product",
        title: "Broken cap",
        note: "Cap is split",
        photos: [photo, photo],
      };
      await act(customer, "complain", { ...report, photos: [] }, 400);
      await act(
        customer,
        "complain",
        { ...report, photos: Array(4).fill(photo) },
        400,
      );
      await act(customer, "complain", report);
      await act(owner, "complain", {
        ...report,
        category: "Other",
        photos: [],
      });
      await act(customer, "complain", report, 409);
      const field = "complaint";
      await act(owner, "resolveComplaint", { field, stage: 1 }, 403);
      await act(admin, "resolveComplaint", { field, stage: 3 }, 409);
      for (let stage = 1; stage <= 4; stage++)
        await act(admin, "resolveComplaint", {
          field,
          stage,
          reply: "Replaced",
        });
      await act(admin, "resolveComplaint", { field, stage: 4 }, 409);
      const updated = (await request(customer, "state")).data.mine.find(
        (x) => x.complaint,
      );
      assert.equal(updated.complaint.reply, "Replaced");
      assert.equal(updated.ownerComplaint.stage, 0);
      assert.equal(updated.complaint.history.length, 5);
      const n = sent.length;
      await reminders(db, send);
      await reminders(db, send);
      assert.equal(sent.length, n + 1);
      await act(customer, "extend", { until: dateAt(3) });
      await act(owner, "acceptExtension");
      await act(owner, "complete");
      await act(owner, "after", { photo, note: "Dent" });
      await act(customer, "confirmCondition", {
        phase: "after",
        response: "Disputed",
      });
      await act(
        customer,
        "confirmCondition",
        { phase: "after", response: "Confirmed" },
        409,
      );
      await act(owner, "settle", { deduction: 20 }, 400);
      await act(owner, "settle", { deduction: 0 });
      await act(customer, "review", { stars: 5, comment: "Great" });
      await act(customer, "review", { stars: 5, comment: "Again" }, 400);
    },
  );
  await t.test(
    "One incident per route after repeated server errors",
    async () => {
      for (let i = 0; i < 4; i++)
        await record(
          db,
          { at: new Date(), route: "GET /example", status: 500, ms: 100 },
          send,
          "admin@example.com",
        );
      assert.equal(await db.collection("incidents").countDocuments(), 1);
      const incident = await db.collection("incidents").findOne();
      assert.equal(
        (await request(admin, "resolve/" + incident._id, {})).status,
        200,
      );
      assert.equal(
        await db.collection("incidents").countDocuments({ open: true }),
        0,
      );
    },
  );

  // A new product per scenario keeps existing reservations and pending requests
  // from affecting these assertions. Use the same API and database indexes.
  const bookings = db.collection("bookings");
  async function freshProduct(name) {
    const template = await db.collection("products").findOne({ _id: product });
    const item = { ...template, _id: "test-" + name, title: "Test " + name };
    await db.collection("products").insertOne(item);
    return item._id;
  }

  async function book(item, from, to) {
    const result = await request(customer, "book", {
      product: item,
      start: dateAt(from),
      end: dateAt(to),
    });
    assert.equal(result.status, 200, result.data.error);
    assert.ok(result.data.id);
    return result.data.id;
  }

  async function action(who, id, verb, body = {}, expected = 200) {
    const result = await request(who, "booking/" + id + "/" + verb, body);
    assert.equal(result.status, expected, verb + " returned " + result.status);
    return result.data;
  }
  const read = (_id) => bookings.findOne({ _id });

  await t.test("Prevent overlapping booking extensions", async () => {
    const item = await freshProduct("extension");
    const first = await book(item, 0, 1);
    await action(owner, first, "approve");
    const { order } = await action(customer, first, "order");
    const payment = "pay_extension";
    await action(customer, first, "verify", {
      razorpay_payment_id: payment,
      razorpay_signature: createHmac("sha256", "secret")
        .update(order + "|" + payment)
        .digest("hex"),
    });
    await action(owner, first, "collect");
    const second = await book(item, 2, 4);
    await action(owner, second, "approve");

    // Requests do not reserve extra days. Owner acceptance is the conflict point.
    await action(customer, first, "extend", { until: dateAt(2) });
    const before = await read(first);
    const other = await read(second);
    assert.equal(before.status, "Active");
    assert.equal(before.extension, other.start);
    assert.equal(other.reserved, true);
    const result = await action(owner, first, "acceptExtension", {}, 409);
    assert.equal(result.error, "Dates already reserved");
    assert.deepEqual(await read(first), before);
    assert.deepEqual(await read(second), other);
  });

  await t.test("Allow non-overlapping consecutive bookings", async () => {
    const item = await freshProduct("consecutive");
    const first = await book(item, 1, 3);
    await action(owner, first, "approve");
    // Rental dates are inclusive, so day 4 is the first free day.
    const second = await book(item, 4, 6);
    await action(owner, second, "approve");
    const a = await read(first);
    const b = await read(second);
    assert.equal(a.status, "Approved");
    assert.equal(b.status, "Approved");
    assert.deepEqual(a.slots, [dateAt(1), dateAt(2), dateAt(3)]);
    assert.deepEqual(b.slots, [dateAt(4), dateAt(5), dateAt(6)]);
    assert.equal(
      await bookings.countDocuments({ product: item, reserved: true }),
      2,
    );
  });

  await t.test("Reject invalid rental date ranges", async () => {
    const item = await freshProduct("invalid-dates");
    const count = () => bookings.countDocuments({ product: item });
    const before = await count();
    for (const [start, end] of [
      [dateAt(-1), dateAt(1)],
      [dateAt(3), dateAt(2)],
      [dateAt(), dateAt(90)], // 91 inclusive days
      ["bad-date", dateAt(2)],
    ]) {
      const result = await request(customer, "book", {
        product: item,
        start,
        end,
      });
      assert.equal(result.status, 400, start + " to " + end);
      assert.equal(await count(), before);
    }
    await book(item, 0, 89); // exactly 90 days must still be accepted
    assert.equal(await count(), before + 1);
  });

  await t.test("Prevent unauthorized booking approval", async () => {
    const item = await freshProduct("authorization");
    const id = await book(item, 1, 2);
    const before = await read(id);
    const other = await request("", "auth/register", {
      name: "Independent owner",
      email: "another-owner@example.com",
      role: "owner",
      password: "TestAccount42!",
    });
    assert.equal(other.status, 200);
    assert.ok(other.cookie);
    await action("", id, "approve", {}, 401);
    await action(customer, id, "approve", {}, 403);
    await action(other.cookie, id, "approve", {}, 403);
    assert.deepEqual(await read(id), before);
    await action(owner, id, "approve");
    assert.equal((await read(id)).status, "Approved");
  });

  await t.test("Rejected operations do not modify booking data", async () => {
    const item = await freshProduct("state");
    const id = await book(item, 2, 3);
    const before = await read(id);
    assert.equal(before.status, "Pending");
    // A valid owner with an invalid state exercises the 409 branch, not the
    // 403 permission guard that would reject a customer first.
    await action(owner, id, "complete", {}, 409);
    assert.deepEqual(await read(id), before);
    await action(customer, id, "extend", { until: dateAt(4) }, 409);
    assert.deepEqual(await read(id), before);
  });
});
