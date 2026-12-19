import { issues, stages, caseFields, stageOf, reportable } from "../care.js";
import express from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { id, hash, matches } from "./data.js";
import { gateway, record, validPayment } from "./services.js";
import { dateAt, days, quote, categories, late } from "../rules.js";
const check = (condition, message, status = 400) => {
  if (!condition) throw Object.assign(Error(message), { status });
};
const text = z.string().trim().min(1).max(120);
const image = z
  .string()
  .max(750000)
  .regex(/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/);
const money = z.number().int().min(0).max(100000);
const productSchema = z.object({
  title: text,
  city: text,
  category: z.enum(categories),
  description: text.max(1000),
  rate: money.min(1),
  deposit: money,
  active: z.boolean(),
  image: z.union([image, z.string().regex(/^\/\d+\.webp$/)]),
});
const credentials = z.object({
  email: z.email().max(200).toLowerCase(),
  password: z.string().min(8).max(128),
});
export function createApp(db, env, demo, send, pay = gateway) {
  const app = express(),
    api = express.Router();
  const [users, sessions, products, bookings, logs, incidents] = [
    "users",
    "sessions",
    "products",
    "bookings",
    "logs",
    "incidents",
  ].map((n) => db.collection(n));
  const publicUser = { projection: { hash: 0, verification: 0 } };
  app.disable("x-powered-by");
  app.use("/api", api);
  api.use(
    (req, res, next) => {
      res.set("Cache-Control", "no-store");
      const start = performance.now();
      res.on("finish", () => {
        const route = req.method + " " + (req.route?.path || "unknown");
        record(
          db,
          {
            at: new Date(),
            route,
            status: res.statusCode,
            ms: Math.round(performance.now() - start),
          },
          send,
          env.ADMIN_EMAIL,
        ).catch(() => console.warn("Metrics unavailable"));
      });
      if (req.method === "POST")
        check(req.is("application/json"), "JSON required", 415);
      next();
    },
    express.json({ limit: "3mb" }),
  );
  api.use(async (req, res, next) => {
    req.sid = req.headers.cookie?.match(
      /(?:^|; *)rentora=([a-f0-9-]{36})/,
    )?.[1];
    const session =
      req.sid &&
      (await sessions.findOne({ _id: req.sid, expires: { $gt: new Date() } }));
    if (session)
      req.user = await users.findOne(
        { _id: session.user, blocked: { $ne: true } },
        publicUser,
      );
    next();
  });
  const allow =
    (...roles) =>
    (req, res, next) => {
      check(req.user, "Please sign in", 401);
      check(
        !roles.length || roles.includes(req.user.role),
        "Access denied",
        403,
      );
      next();
    };
  async function verification(user) {
    const verification = id();
    await users.updateOne(
      { _id: user._id },
      { $set: { verification, validUntil: new Date(Date.now() + 1800000) } },
    );
    await send(
      user.email,
      "Verify your email",
      "Enter this code in Rentora within 30 minutes: " + verification,
    );
  }
  const verifyLimit = rateLimit({
    windowMs: 60000,
    limit: 5,
    message: { error: "Please wait a minute" },
  });
  api.post("/resend", allow(), verifyLimit, async ({ user }, res) => {
    check(
      !user.verified && env.GMAIL_USER && env.GMAIL_APP_PASSWORD,
      "Configure Gmail first",
    );
    await verification(user);
    res.json({ ok: true });
  });
  api.post("/confirm", allow(), verifyLimit, async ({ user, body }, res) => {
    const result = await users.updateOne(
      {
        _id: user._id,
        verification: text.parse(body.code),
        validUntil: { $gt: new Date() },
      },
      {
        $set: { verified: true },
        $unset: { verification: "", validUntil: "" },
      },
    );
    check(result.modifiedCount, "Invalid or expired code");
    res.json({ ok: true });
  });
  api.post(
    "/auth/:mode",
    rateLimit({
      windowMs: 60000,
      limit: 25,
      message: { error: "Please wait a minute" },
    }),
    async (req, res) => {
      const { email, password } = credentials.parse(req.body);
      if (req.params.mode === "register") {
        const { name, role } = z
          .object({ name: text, role: z.enum(["customer", "owner"]) })
          .parse(req.body);
        await users.insertOne({
          _id: id(),
          name,
          email,
          role,
          hash: hash(password),
          saved: [],
        });
        void send(
          email,
          "Welcome to Rentora",
          "Your " + role + " account is ready.",
        );
      }
      const user = await users.findOne({ email });
      check(
        user &&
          !user.blocked &&
          matches(user.hash, hash(password, user.hash.split(":")[0])),
        "Invalid credentials or disabled account",
        401,
      );
      if (
        req.params.mode === "register" &&
        env.GMAIL_USER &&
        env.GMAIL_APP_PASSWORD
      )
        await verification(user);
      const token = id(),
        expires = new Date(Date.now() + 86400000);
      await sessions.insertOne({ _id: token, user: user._id, expires });
      res
        .cookie("rentora", token, {
          expires,
          httpOnly: true,
          sameSite: "strict",
          secure: env.SECURE_COOKIE === "true",
        })
        .json({ ok: true });
    },
  );
  api.post("/logout", async (req, res) => {
    if (req.sid) await sessions.deleteOne({ _id: req.sid });
    res.clearCookie("rentora").json({ ok: true });
  });
  api.get("/state", async ({ user }, res) => {
    const admin = user?.role === "admin";
    const [items, mine, slots, reviews, members] = await Promise.all([
      products
        .find(
          admin ? {} : { $or: [{ active: true }, { owner: user?._id || "" }] },
        )
        .limit(100)
        .toArray(),
      user
        ? bookings
            .find(
              admin
                ? {}
                : { $or: [{ customer: user._id }, { owner: user._id }] },
            )
            .sort({ created: -1 })
            .toArray()
        : [],
      bookings
        .find(
          { reserved: true },
          { projection: { _id: 0, product: 1, slots: 1 } },
        )
        .toArray(),
      bookings
        .find(
          { review: { $exists: true } },
          { projection: { _id: 0, product: 1, review: 1 } },
        )
        .toArray(),
      admin ? users.find({}, publicUser).toArray() : [],
    ]);
    res.json({
      mailEnabled: !!(env.GMAIL_USER && env.GMAIL_APP_PASSWORD),
      user,
      items,
      mine,
      slots,
      reviews,
      members,
      demo,
      configured: !!(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET),
    });
  });
  api.post("/saved/:id", allow("customer"), async ({ user, params }, res) => {
    await users.updateOne(
      { _id: user._id },
      {
        [user.saved.includes(params.id) ? "$pull" : "$addToSet"]: {
          saved: params.id,
        },
      },
    );
    res.json({ ok: true });
  });
  api.post("/products", allow("owner"), async ({ body, user }, res) => {
    const item = productSchema.parse(body);
    if (body._id) {
      const r = await products.updateOne(
        { _id: text.parse(body._id), owner: user._id, removed: { $ne: true } },
        { $set: item },
      );
      check(r.matchedCount, "Listing unavailable", 404);
    } else
      await products.insertOne({
        ...item,
        created: new Date(),
        _id: id(),
        owner: user._id,
      });
    res.json({ ok: true });
  });
  api.post(
    "/remove/:id",
    allow("owner", "admin"),
    async ({ user, params }, res) => {
      const result = await products.updateOne(
        {
          _id: params.id,
          ...(user.role === "admin" ? {} : { owner: user._id }),
        },
        { $set: { removed: true, active: false } },
      );
      check(result.matchedCount, "Not found", 404);
      res.json({ ok: true });
    },
  );
  api.post("/users/:id", allow("admin"), async ({ params, body }, res) => {
    await users.updateOne(
      { _id: params.id, role: { $ne: "admin" } },
      { $set: { blocked: z.boolean().parse(body.blocked) } },
    );
    if (body.blocked) await sessions.deleteMany({ user: params.id });
    res.json({ ok: true });
  });
  api.post("/book", allow("customer"), async ({ body, user }, res) => {
    const { product, start, end } = z
      .object({ product: text, start: z.iso.date(), end: z.iso.date() })
      .parse(body);
    const p = await products.findOne({ _id: product, active: true });
    check(p, "Listing unavailable", 404);
    const slots = days(start, end);
    check(start >= dateAt() && slots.length, "Choose 1–90 days from today");
    check(
      !(await bookings.findOne({
        product,
        reserved: true,
        slots: { $in: slots },
      })),
      "Dates unavailable",
      409,
    );
    const owner = await users.findOne({ _id: p.owner, blocked: { $ne: true } });
    check(owner, "Owner unavailable");
    const b = {
      _id: id(),
      created: new Date(),
      version: 0,
      customer: user._id,
      email: user.email,
      owner: p.owner,
      ownerEmail: owner.email,
      title: p.title,
      product,
      start,
      end,
      slots,
      rate: p.rate,
      ...quote(p.rate, p.deposit, slots.length),
      status: "Pending",
      reserved: false,
    };
    await bookings.insertOne(b);
    notify(b, "Booking requested");
    res.json({ id: b._id });
  });
  function notify(b, event) {
    for (const email of [b.email, b.ownerEmail])
      void send(
        email,
        event,
        b.title +
          " | " +
          b.start +
          " to " +
          b.end +
          " | INR " +
          b.total +
          " | " +
          b._id +
          " | " +
          (b.payment || ""),
      );
  }
  api.post(
    "/booking/:id/:action",
    allow(),
    async ({ params, user, body }, res) => {
      const b = await bookings.findOne({ _id: params.id });
      check(b, "Unknown booking", 404);
      const owner = b.owner === user._id,
        customer = b.customer === user._id;
      const action = params.action;
      const admin = user.role === "admin";
      const rules = {
        complain: [(owner || customer) && reportable(b), b.status],
        resolveComplaint: [admin, b.status],
        before: [owner, "Paid"],
        after: [owner, "Completed"],
        confirmCondition: [customer, b.status],
        approve: [owner, "Pending"],
        reject: [owner, "Pending"],
        cancel: [customer, "Pending"],
        order: [customer, "Approved"],
        verify: [customer, "Approved"],
        collect: [owner, "Paid"],
        complete: [owner, "Active"],
        extend: [customer, "Active"],
        acceptExtension: [owner, "Active"],
        denyExtension: [owner, "Active"],
        damage: [owner, "Active"],
        settle: [owner, "Completed"],
        review: [customer, "Completed"],
      };
      const rule = Object.hasOwn(rules, action) && rules[action];
      check(rule && rule[0], "Access denied", 403);
      check(b.status === rule[1], "Booking state changed", 409);
      let patch = {},
        event = action;
      switch (action) {
        case "before":
        case "after": {
          check(!b[action], "Condition already recorded", 409);
          patch = {
            [action]: {
              photo: image.parse(body.photo),
              note: text.max(300).parse(body.note),
              created: new Date(),
            },
          };
          event =
            action === "before"
              ? "Pickup condition recorded"
              : "Return condition recorded";
          break;
        }
        case "confirmCondition": {
          const phase = z.enum(["before", "after"]).parse(body.phase);
          check(
            b[phase] && !b[phase].response,
            "Condition unavailable or already confirmed",
            409,
          );
          check(
            phase === "after" || ["Paid", "Active"].includes(b.status),
            "Pickup has ended",
            409,
          );
          patch = {
            [phase]: {
              ...b[phase],
              response: z.enum(["Confirmed", "Disputed"]).parse(body.response),
              responded: new Date(),
            },
          };
          event = "Condition " + body.response.toLowerCase();
          break;
        }
        case "complain": {
          const field = customer ? "complaint" : "ownerComplaint";
          check(!b[field], "A report already exists", 409);
          const category = z.enum(issues).parse(body.category);
          const photos = z
            .array(image)
            .max(3)
            .min(
              ["Damaged product", "Wrong product", "Listing mismatch"].includes(
                category,
              )
                ? 1
                : 0,
            )
            .parse(body.photos);
          patch = {
            [field]: {
              id: "RC-" + id().slice(0, 12).toUpperCase(),
              category,
              title: text.parse(body.title),
              note: text.max(600).parse(body.note),
              photos,
              created: new Date(),
              stage: 0,
              history: [new Date()],
            },
          };
          event = "Complaint submitted";
          break;
        }
        case "resolveComplaint": {
          const field = z.enum(caseFields).parse(body.field);
          const ticket = b[field];
          check(ticket && stageOf(ticket) < 4, "No open report", 409);
          const stage = stageOf(ticket) + 1;
          check(
            stage === body.stage,
            "Refresh the complaint before updating",
            409,
          );
          const reply =
            stage === 3 ? text.max(600).parse(body.reply) : ticket.reply;
          patch = {
            [field]: {
              ...ticket,
              stage,
              reply,
              history: [...(ticket.history || [ticket.created]), new Date()],
            },
          };
          event = "Complaint · " + stages[stage];
          break;
        }
        case "approve":
          check(
            b.start >= dateAt() &&
              (await products.findOne({ _id: b.product, active: true })),
            "Expired request or unavailable listing",
          );
          patch = { status: "Approved", reserved: true };
          break;
        case "reject":
        case "cancel":
          patch = { status: action === "reject" ? "Rejected" : "Cancelled" };
          break;
        case "order": {
          check(b.start >= dateAt(), "Rental expired");
          if (!demo)
            check(
              env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET,
              "Configure Razorpay in .env",
              503,
            );
          if (b.order)
            return res.json({ order: b.order, key: env.RAZORPAY_KEY_ID });
          const order = demo
            ? { id: "demo_" + id() }
            : await pay(env, "orders", {
                amount: b.total * 100,
                currency: "INR",
                receipt: b._id,
              });
          patch = { order: order.id };
          break;
        }
        case "verify": {
          check(b.order, "Create an order first");
          let payment = "DEMO-" + id();
          if (!demo) {
            payment = z
              .string()
              .regex(/^pay_[A-Za-z0-9]+$/)
              .parse(body.razorpay_payment_id);
            check(
              validPayment(
                env.RAZORPAY_KEY_SECRET,
                b.order,
                payment,
                body.razorpay_signature,
              ),
              "Invalid signature",
              403,
            );
            const actual = await pay(env, "payments/" + payment);
            check(
              actual.order_id === b.order &&
                actual.amount === b.total * 100 &&
                actual.currency === "INR" &&
                actual.status === "captured",
              "Capture pending or payment mismatch",
              409,
            );
          }
          patch = { status: "Paid", payment, paid: b.total };
          event = "Payment receipt";
          break;
        }
        case "collect":
          check(
            b.start <= dateAt() && b.end >= dateAt(),
            "Outside rental dates",
          );
          patch = { status: "Active" };
          break;
        case "extend": {
          const until = z.iso.date().parse(body.until);
          check(
            until > b.end && days(b.start, until).length && !b.extension,
            "Invalid extension",
          );
          patch = { extension: until };
          break;
        }
        case "acceptExtension":
        case "denyExtension": {
          check(b.extension, "No pending extension");
          patch = { extension: null };
          if (action === "acceptExtension") {
            const slots = days(b.start, b.extension);
            const price = quote(b.rate, b.deposit, slots.length);
            patch = { ...patch, slots, end: b.extension, ...price };
          }
          break;
        }
        case "damage":
          patch = {
            damage: {
              photo: image.parse(body.photo),
              note: text.parse(body.note),
            },
          };
          break;
        case "complete":
          patch = {
            status: "Completed",
            returned: dateAt(),
            fee: late(b),
            extension: null,
          };
          break;
        case "settle": {
          const deduction = money.parse(body.deduction);
          check(
            b.refund === undefined &&
              deduction <= b.deposit &&
              (!deduction || b.damage),
            "Invalid deduction or already settled",
          );
          patch = { deduction, refund: b.deposit - deduction };
          break;
        }
        case "review":
          check(!b.review, "Already reviewed");
          patch = {
            review: {
              stars: z.number().int().min(1).max(5).parse(body.stars),
              comment: text.parse(body.comment),
            },
          };
          break;
      }
      const r = await bookings.updateOne(
        { _id: b._id, version: b.version },
        { $set: patch, $inc: { version: 1 } },
      );
      check(r.modifiedCount, "Concurrent update, refresh and retry", 409);
      if (action === "order")
        return res.json({ order: patch.order, key: env.RAZORPAY_KEY_ID });
      if (action === "complain")
        void send(
          env.ADMIN_EMAIL,
          event,
          "Open Rentora Care for booking " + b._id,
        );
      notify(
        { ...b, ...patch },
        patch.status && action !== "verify" ? patch.status : event,
      );
      res.json({ ok: true });
    },
  );
  api.get("/pulse", allow("admin"), async (req, res) => {
    await db.command({ ping: 1 });
    res.json({
      logs: await logs.find().sort({ at: -1 }).limit(150).toArray(),
      incidents: await incidents.find().sort({ at: -1 }).limit(50).toArray(),
    });
  });
  api.post("/resolve/:id", allow("admin"), async ({ params }, res) => {
    await incidents.updateOne(
      {
        _id: (await import("mongodb")).ObjectId.createFromHexString(params.id),
      },
      { $set: { open: false, resolved: new Date() } },
    );
    res.json({ ok: true });
  });
  api.use((req, res) => res.status(404).json({ error: "Unknown endpoint" }));
  api.use((err, req, res, next) => {
    if (err.code === 11000)
      return res.status(409).json({
        error: err.keyPattern?.email
          ? "Email already registered"
          : "Dates already reserved",
      });
    if (err instanceof z.ZodError)
      return res.status(400).json({
        error: err.issues[0].path.join(".") + " " + err.issues[0].message,
      });
    res.status(err.status || 500).json({
      error: err.status ? err.message : "Server error. Please retry.",
    });
  });
  app.use(express.static("dist"));
  return app;
}
