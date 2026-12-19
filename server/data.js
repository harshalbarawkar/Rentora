import { MongoClient } from "mongodb";
import {
  randomBytes,
  scryptSync,
  timingSafeEqual,
  randomUUID,
} from "node:crypto";
export const id = randomUUID;
export function hash(password, salt = randomBytes(16).toString("hex")) {
  return salt + ":" + scryptSync(password, salt, 64).toString("hex");
}
export const matches = (a, b) =>
  typeof a === "string" &&
  Buffer.byteLength(a) === Buffer.byteLength(b) &&
  timingSafeEqual(Buffer.from(a), Buffer.from(b));
export async function database(uri) {
  if (!uri) throw Error("Set MONGODB_URI in .env or use npm run demo");
  const client = await new MongoClient(uri, {
    serverSelectionTimeoutMS: 5000,
  }).connect();
  const db = client.db();
  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db
      .collection("sessions")
      .createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
    db
      .collection("logs")
      .createIndex({ at: 1 }, { expireAfterSeconds: 604800 }),
    db
      .collection("bookings")
      .createIndex(
        { product: 1, slots: 1 },
        { unique: true, partialFilterExpression: { reserved: true } },
      ),
    db
      .collection("incidents")
      .createIndex(
        { route: 1 },
        { unique: true, partialFilterExpression: { open: true } },
      ),
  ]);
  return { client, db };
}
export async function seed(db) {
  for (const role of ["customer", "owner", "admin"]) {
    await db.collection("users").insertOne({
      _id: role,
      role,
      email: role + "@rentora.test",
      name: { owner: "Meera", customer: "Harshal", admin: "Dev" }[role],
      hash: hash("RentoraDemo!"),
      saved: [],
    });
  }
  const items = [
    [
      3,
      "DSLR camera kit",
      "Cameras",
      850,
      "Pune",
      "Camera body, prime lens, charger and travel case. Ideal for portraits and weekend shoots.",
    ],
    [
      4,
      "Wireless headphones",
      "Electronics",
      180,
      "Baramati",
      "Over-ear headphones with a padded case and charging cable.",
    ],
    [
      5,
      "City road bike",
      "Sports",
      350,
      "Pune",
      "Lightweight frame with lock and helmet. Check the fit at pickup.",
    ],
    [
      11,
      "Two-person trail tent",
      "Outdoors",
      420,
      "Pune",
      "Includes rain cover, poles, pegs and a carry bag.",
    ],
    [
      6,
      "Acoustic guitar",
      "Music",
      250,
      "Baramati",
      "Steel strings, picks and a soft gig bag.",
    ],
    [
      10,
      "Game console + controller",
      "Gaming",
      550,
      "Mumbai",
      "Includes one wireless controller, HDMI and power cables.",
    ],
    [
      7,
      "Laptop for creators",
      "Electronics",
      950,
      "Pune",
      "Portable laptop with charger for workshops and presentations.",
    ],
    [
      9,
      "Velvet event sofa",
      "Furniture",
      1200,
      "Mumbai",
      "Green three-seat sofa for shoots or indoor events. Pickup only.",
    ],
    [
      1,
      "Weekend camping kit",
      "Outdoors",
      690,
      "Baramati",
      "Tent, groundsheet, lantern and sleeping mats for two.",
    ],
    [
      21,
      "Travel camera body",
      "Cameras",
      720,
      "Pune",
      "Compact camera with battery and SD card.",
    ],
    [
      22,
      "Fitness watch",
      "Electronics",
      190,
      "Pune",
      "Circular display with strap and charger.",
    ],
    [
      23,
      "Instant film camera",
      "Cameras",
      320,
      "Pune",
      "Includes a wrist strap. Bring your own film.",
    ],
    [
      25,
      "Gaming headset kit",
      "Gaming",
      210,
      "Mumbai",
      "Headset, mouse and desk mat.",
    ],
    [
      26,
      "Cordless power drill",
      "Tools",
      240,
      "Pune",
      "Battery pack, charger and bit set.",
    ],
    [
      27,
      "Event lighting package",
      "Events",
      1100,
      "Pune",
      "Warm party lights for a small gathering.",
    ],
    [
      28,
      "City daypack",
      "Travel",
      120,
      "Pune",
      "Lightweight backpack for day trips.",
    ],
    [
      29,
      "Statement jacket",
      "Fashion",
      350,
      "Mumbai",
      "Oversized outerwear for editorial shoots.",
    ],
    [
      30,
      "Sports car for shoots",
      "Vehicles",
      3800,
      "Pune",
      "Stationary photo prop for studio bookings only.",
    ],
    [
      31,
      "Studio guitar pair",
      "Music",
      580,
      "Pune",
      "Two acoustic instruments for recording sessions.",
    ],
    [
      32,
      "Gaming workstation",
      "Gaming",
      1050,
      "Baramati",
      "Desktop gaming setup with keyboard and screen.",
    ],
    [
      33,
      "Round sunglasses",
      "Fashion",
      95,
      "Pune",
      "Retro frames with case for portrait sessions.",
    ],
    [
      34,
      "Workshop space",
      "Events",
      2500,
      "Pune",
      "Indoor space for small workshops and meetups.",
    ],
    [
      35,
      "Weekend road bike",
      "Sports",
      460,
      "Pune",
      "Drop bars, road tyres and spare tube.",
    ],
    [
      37,
      "Workspace furniture set",
      "Furniture",
      900,
      "Baramati",
      "Desk and seating package for temporary offices.",
    ],
    [
      38,
      "Book club collection",
      "Other",
      85,
      "Pune",
      "Mixed reading set for group discussions.",
    ],
  ];
  await db.collection("products").insertMany(
    items.map(([n, title, category, rate, city, description]) => ({
      _id: id(),
      title,
      category,
      rate,
      city,
      description,
      image: "/" + n + ".webp",
      owner: "owner",
      deposit: rate * 2,
      active: true,
    })),
  );
}
