import React, { useEffect, useRef, useState } from "react";
import {
  PackageOpen,
  CalendarRange,
  Wallet,
  ArrowUpRight,
  Search,
  MapPin,
  Pencil,
  Trash2,
  Box,
  Activity,
} from "lucide-react";
import { rs } from "./utils";
import "./sky.css";
// The licensed component is optional. Nothing private ships with the demo.
const pro = import.meta.glob("./components/**/*.{jsx,js,tsx,ts}", {
  eager: true,
});
const entry = Object.entries(pro).find(([path]) =>
  /fading[-_]?stars/i.test(path),
)?.[1];
const Licensed = entry?.FadingStars || entry?.default;
import "rentora-pro-styles";
export function Sky({ rays = false }) {
  const canvas = useRef();
  const [reduce, set] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const m = matchMedia("(prefers-reduced-motion: reduce)"),
      fn = () => set(m.matches);
    m.addEventListener("change", fn);
    return () => m.removeEventListener("change", fn);
  }, []);
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    let w,
      h,
      frame,
      last = -100,
      visible = false,
      px = -1,
      py = -1;
    const dots = Array.from({ length: rays ? 1100 : 85 }, (_, i) => [
      Math.random(),
      Math.random(),
      Math.random(),
      i % 12,
    ]);
    const resize = () => {
      const r = c.getBoundingClientRect(),
        d = Math.min(1.5, devicePixelRatio);
      w = r.width;
      h = r.height;
      c.width = w * d;
      c.height = h * d;
      ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    const move = (e) => {
      const r = c.getBoundingClientRect();
      px = e.clientX - r.x;
      py = e.clientY - r.y;
    };
    const leave = () => {
      px = py = -1000;
    };
    const host = c.parentNode;
    function draw(now) {
      if (!visible) return;
      if (!reduce) frame = requestAnimationFrame(draw);
      if (now - last < 32 && !reduce) return;
      last = now;
      ctx.clearRect(0, 0, w, h);
      const time = reduce ? 1000 : now;
      ctx.globalCompositeOperation = "lighter";
      for (const [a, b, z, k] of dots) {
        const p = (a + time * (rays ? 0.00004 : 0.00008) * (0.55 + z)) % 1;
        let x, y;
        if (rays) {
          const angle =
            (k - 5.5) * 0.162 +
            (b - 0.5) * 0.1 +
            0.05 * Math.sin(time * 0.00045 + k);
          const len = p * h * 2.55;
          x = w * 0.8 + Math.sin(angle) * len;
          y = h * 1.14 - Math.cos(angle) * len;
          const dist = Math.hypot(x - px, y - py);
          if (dist < 120) {
            const push =
              (1 - dist / 120) * Math.sin(dist * 0.07 - time * 0.004) * 0.38;
            x += (x - px) * push;
            y += (y - py) * push;
          }
          ctx.globalAlpha = Math.sin(p * Math.PI) * (0.25 + z * 0.7);
          ctx.fillStyle = k % 3 ? "#e7804e" : "#77cdb4";
          ctx.fillRect(x, y, 0.65 + z, 1 + z * 1.5);
        } else {
          x = (b * 0.97 + 0.02) * w + Math.sin(a * 5) * p * 48;
          y = h + 14 - p * (h + 65);
          ctx.globalAlpha =
            Math.min(1, Math.sin(p * Math.PI) * 1.6) * (0.28 + 0.6 * z);
          const l = 18 + z * 64,
            dx = -Math.sin(a * 5) * l * 0.1;
          const fade = ctx.createLinearGradient(x, y, x + dx, y + l);
          fade.addColorStop(0, "#ffdda3");
          fade.addColorStop(1, "#ffcb7800");
          ctx.strokeStyle = fade;
          ctx.lineWidth = 0.5 + z * 0.65;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + dx, y + l);
          ctx.stroke();
          ctx.fillStyle = "#ffffe4";
          ctx.beginPath();
          ctx.arc(x, y, 0.65 + 1.3 * z, 0, Math.PI * 2);
          ctx.fill();
          if (z > 0.72) {
            ctx.fillRect(x - 4, y - 0.4, 8, 0.8);
            ctx.fillRect(x - 0.4, y - 4, 0.8, 8);
          }
        }
      }
    }
    const ro = new ResizeObserver(() => {
      resize();
      if (reduce && visible) draw(0);
    });
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible) frame = requestAnimationFrame(draw);
    });
    resize();
    ro.observe(host);
    io.observe(c);
    host.addEventListener("pointermove", move);
    host.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      host.removeEventListener("pointermove", move);
      host.removeEventListener("pointerleave", leave);
    };
  }, [rays, reduce]);
  if (!rays && Licensed && !reduce)
    return (
      <div className="licensedSky" aria-hidden="true">
        <Licensed className="absolute inset-0 h-full w-full" color="#ffe4b5" />
      </div>
    );
  return (
    <canvas
      className={rays ? "rayCanvas" : "starCanvas"}
      ref={canvas}
      aria-hidden="true"
    />
  );
}
const descriptions = {
  Listings: [
    "My listings",
    "Manage availability, daily rates and item details.",
  ],
  Requests: [
    "Rental requests",
    "Review bookings, record handovers and track returns.",
  ],
  "My rentals": [
    "My rentals",
    "Check your dates, payments and pickup records.",
  ],
  Saved: ["Wishlist", "Compare your saved items and choose your dates."],
  CloudPulse: [
    "CloudPulse",
    "API response times and incidents from your latest requests.",
  ],
  Manage: [
    "Platform overview",
    "Review accounts, bookings and active listings.",
  ],
  Deals: [
    "Longer rentals, lower rates",
    "Choose a rental period to compare discounted prices.",
  ],
  "Rentora Care": [
    "Rentora Care",
    "Report a problem, share photos and track a resolution.",
  ],
};
export function Banner({ page, u, add }) {
  const [title, subtitle] = descriptions[page] || [page, ""];
  return (
    <section className="workspaceSky">
      <Sky rays />
      <div>
        <small>
          <Activity size={16} /> Rentora &nbsp; / &nbsp;{" "}
          {u?.role || "Marketplace"}
        </small>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      {page === "Listings" && (
        <button className="accent" onClick={add}>
          + Add listing
        </button>
      )}
    </section>
  );
}
export function Metrics({ groups }) {
  return (
    <div className="numbers">
      {groups.map(([label, value, Icon], i) => (
        <div key={label}>
          <i>
            <Icon size={22} />
          </i>
          <span>
            {label}
            <b>{value}</b>
          </span>
        </div>
      ))}
    </div>
  );
}
export function Inventory({ items, mine, edit, remove, add }) {
  const [filter, F] = useState("All"),
    [q, Q] = useState("");
  const list = items.filter((p) => !p.removed);
  const shown = list.filter(
    (p) =>
      (filter === "All" || p.active === (filter === "Listed")) &&
      [p.title, p.category, p.city]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <>
      <Metrics
        groups={[
          ["Listed items", list.filter((p) => p.active).length, PackageOpen],
          [
            "Active rentals",
            mine.filter((b) => b.status === "Active").length,
            CalendarRange,
          ],
          [
            "Completed rental value",
            rs(
              mine
                .filter((b) => b.status === "Completed")
                .reduce((s, b) => s + b.rent, 0),
            ),
            Wallet,
          ],
        ]}
      />
      <div className="row inventoryBar">
        <div className="actions">
          {["All", "Listed", "Paused"].map((x) => (
            <button
              key={x}
              onClick={() => F(x)}
              className={x === filter ? "primary" : ""}
            >
              {x}
            </button>
          ))}
        </div>
        <label>
          <Search size={18} />
          <input
            placeholder="Search your listings"
            value={q}
            onChange={(e) => Q(e.target.value)}
          />
        </label>
      </div>
      <div className="inventory">
        {shown.map((p) => (
          <section key={p._id}>
            <img src={p.image} alt={p.title} />
            <div>
              <div className="row">
                <small>
                  <MapPin size={14} />
                  {p.city}
                </small>
                <mark>{p.active ? "Listed" : "Paused"}</mark>
              </div>
              <h3>{p.title}</h3>
              <strong>{rs(p.rate)}</strong> / day
              <div className="actions">
                <button onClick={() => edit(p)}>
                  <Pencil size={16} /> Edit
                </button>
                <button
                  aria-label={"Remove " + p.title}
                  onClick={() => remove(p)}
                >
                  <Trash2 size={16} /> Remove
                </button>
              </div>
            </div>
          </section>
        ))}
      </div>
      {!shown.length && (
        <Empty
          title={list.length ? "No matching listings" : "List your first item"}
          text={
            list.length
              ? "Try another search or availability filter."
              : "Add a photo, daily price and pickup city."
          }
          label={list.length ? "Clear filters" : "Add listing"}
          onClick={
            list.length
              ? () => {
                  F("All");
                  Q("");
                }
              : add
          }
        />
      )}
    </>
  );
}
export function Empty({ title, text, label, onClick }) {
  return (
    <section className="emptySky">
      <i>
        <Box size={34} />
      </i>
      <div>
        <h3>{title}</h3>
        <p>{text}</p>
        <button className="primary" onClick={onClick}>
          {label}
          <ArrowUpRight size={17} />
        </button>
      </div>
    </section>
  );
}
