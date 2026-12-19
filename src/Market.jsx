import React, { useState, useEffect } from "react";
import {
  Tag,
  Store,
  MapPin,
  ChevronDown,
  Layers,
  ArrowUpRight,
  Pause,
  Play,
  Sparkles,
  CalendarDays,
  PackageCheck,
  Search,
  LifeBuoy,
} from "lucide-react";
import { GlitchText, SpecularButton, NavIcon } from "./Motion";
import { rs } from "./utils";
import { quote } from "../rules";
import { caseFields, stageOf } from "../care";
import "./market.css";
const messages = [
  "Save 10% on rentals of 7 days or more",
  "Rent for 30 days or more and save 20%",
  "List your unused gear and earn from local rentals",
  "Share photos and track issues with Rentora Care",
];
function Strip() {
  const [n, N] = useState(0),
    [paused, T] = useState(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => N((x) => (x + 1) % messages.length), 6500);
    return () => clearInterval(id);
  }, [paused]);
  return (
    <div className="strip">
      <span key={n}>
        <Sparkles size={14} />
        {messages[n]}
      </span>
      <button
        aria-label={paused ? "Play offers" : "Pause offers"}
        onClick={() => T(!paused)}
      >
        {paused ? <Play size={13} /> : <Pause size={13} />}
      </button>
    </div>
  );
}
export function Header({
  nav,
  go,
  page,
  u,
  mine,
  saved,
  city,
  M,
  logout,
  list,
  signup,
}) {
  const [idx, setIndex] = useState(null);
  const bar = React.useRef(null);
  React.useLayoutEffect(() => {
    const root = bar.current;
    const update = () => {
      const el = root.querySelector("[aria-current]");
      if (el)
        setIndex({
          width: el.offsetWidth,
          transform: "translateX(" + el.offsetLeft + "px)",
        });
    };
    update();
    const obs = new ResizeObserver(update);
    obs.observe(root);
    return () => obs.disconnect();
  }, [page, u?.role, city, saved.length, mine.length]);
  return (
    <>
      <Strip />
      <header className="top">
        <nav>
          <button className="logo" onClick={() => go("Explore")}>
            <Layers color="#e5552b" size={29} strokeWidth={2.8} />
            <GlitchText />
          </button>
          <div className="rail">
            <div className="capsule" ref={bar}>
              <i className="slide" style={idx || { opacity: 0 }} />
              {nav.map((n) => (
                <button
                  key={n}
                  aria-current={page === n ? "page" : undefined}
                  onClick={() => (n === "List your item" ? list() : go(n))}
                >
                  {n === "Deals" ? (
                    <Tag />
                  ) : n === "List your item" ? (
                    <Store />
                  ) : n === "Rentora Care" ? (
                    <LifeBuoy />
                  ) : (
                    <NavIcon name={n} />
                  )}
                  <span>{n}</span>
                  {n === "Saved" && saved.length > 0 && <em>{saved.length}</em>}
                  {n === "Rentora Care" &&
                    mine.some((b) =>
                      caseFields.some((k) => b[k] && stageOf(b[k]) < 4),
                    ) && <i className="unread" />}
                </button>
              ))}
              <button className="where" onClick={() => M("Choose location")}>
                <MapPin />
                <span>{city || "Location"}</span>
                <ChevronDown />
              </button>
            </div>
          </div>
          <div className="userTools">
            {u ? (
              <>
                <small className="account" title={u.name}>
                  <b>{u.name[0].toUpperCase()}</b>
                  {u.role}
                </small>
                <button onClick={logout}>Sign out</button>
              </>
            ) : (
              <>
                <button onClick={() => M("Sign in")}>Sign in</button>
                <SpecularButton onClick={signup}>
                  Get started <ArrowUpRight size={17} />
                </SpecularButton>
              </>
            )}
          </div>
        </nav>
      </header>
    </>
  );
}
export function Cities({ items, city, choose }) {
  const [q, Q] = useState("");
  const cities = ["", ...new Set(items.map((p) => p.city))];
  return (
    <div className="stack">
      <input
        placeholder="Find a city"
        value={q}
        onChange={(e) => Q(e.target.value)}
      />
      {cities
        .filter((c) => !c || c.toLowerCase().includes(q.toLowerCase()))
        .map((c) => (
          <button
            className={"row " + (city === c ? "primary" : "")}
            key={c}
            onClick={() => choose(c)}
          >
            <MapPin size={17} />
            {c || "All cities"}{" "}
            <span>
              {items.filter((x) => !c || x.city === c).length} rentals
            </span>
          </button>
        ))}
    </div>
  );
}
export function Deals({ items, detail, city, change }) {
  const [n, N] = useState(7);
  return (
    <section className="deals">
      <div className="row">
        <h3>Choose your rental period</h3>
        <button onClick={change}>
          <MapPin size={16} />
          {city || "All cities"}
        </button>
      </div>
      <div className="pair">
        {[7, 30].map((day) => (
          <button
            key={day}
            className={n === day ? "selected" : ""}
            onClick={() => N(day)}
            aria-pressed={n === day}
          >
            <Tag />
            <b>{day === 7 ? "Weekly · 10% off" : "Monthly · 20% off"}</b>
            <span>{day === 7 ? "7–29 days" : "30–90 days"}</span>
          </button>
        ))}
      </div>
      <h3>{n}-day rental prices</h3>
      <p>
        Discounts apply automatically to eligible dates. Refundable deposits are
        separate.
      </p>
      <div className="grid">
        {items.map((p) => {
          const price = quote(p.rate, 0, n);
          return (
            <article key={p._id}>
              <button className="dealItem" onClick={() => detail(p)}>
                <img src={p.image} alt="" />
                <small>{p.city}</small>
                <b>{p.title}</b>
                <span>
                  {rs(price.rent)} <s>{rs(p.rate * n)}</s>
                </span>
                <mark>Save {rs(p.rate * n - price.rent)}</mark>
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}
export function Steps({ list, openCare, guest }) {
  return (
    <section className="steps">
      <h2>How renting works</h2>
      <div>
        {[
          [Search, "Find your gear", "Pick your city and compare daily rates."],
          [
            CalendarDays,
            "Choose your dates",
            "Request a rental and pay once the owner approves.",
          ],
          [
            PackageCheck,
            "Collect and return",
            "Check the condition together and record photos.",
          ],
        ].map(([Icon, title, copy]) => (
          <section key={title}>
            <Icon />
            <h3>{title}</h3>
            <p>{copy}</p>
          </section>
        ))}
      </div>
      {guest && (
        <div className="earn">
          <div>
            <h2>Earn with Rentora</h2>
            <p>Set a daily price and approve the requests that work for you.</p>
          </div>
          <button onClick={list}>
            List your item <ArrowUpRight size={18} />
          </button>
        </div>
      )}
    </section>
  );
}
