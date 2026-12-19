import React, { useState } from "react";
import { dateAt, days, quote } from "../rules";
import { rs } from "./utils";
export default function Calendar({ item, blocked, book }) {
  const today = dateAt();
  const [month, setMonth] = useState(today.slice(0, 7)),
    [start, S] = useState(""),
    [end, E] = useState("");
  const first = new Date(month + "-01T00:00:00Z"),
    offset = first.getUTCDay();
  function move(n) {
    first.setUTCMonth(first.getUTCMonth() + n);
    setMonth(first.toISOString().slice(0, 7));
  }
  const list = days(start, end || start),
    valid = list.length && !list.some((d) => blocked.includes(d));
  const q = quote(item.rate, item.deposit, list.length);
  return (
    <div className="panel stack">
      <div className="row">
        <button disabled={month <= today.slice(0, 7)} onClick={() => move(-1)}>
          ‹
        </button>
        <b>
          {first.toLocaleDateString("en-IN", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })}
        </b>
        <button onClick={() => move(1)}>›</button>
      </div>
      <div className="calendar">
        {"SMTWTFS".split("").map((x, i) => (
          <small key={i}>{x}</small>
        ))}
        {Array.from({ length: offset }, (_, i) => (
          <i key={i} />
        ))}
        {Array.from(
          {
            length: new Date(
              Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0),
            ).getUTCDate(),
          },
          (_, i) => {
            const d = month + "-" + String(i + 1).padStart(2, "0");
            return (
              <button
                key={d}
                aria-label={d}
                disabled={d < today || blocked.includes(d)}
                className={list.includes(d) ? "primary" : ""}
                onClick={() => {
                  if (!start || end || d < start) {
                    S(d);
                    E("");
                  } else E(d);
                }}
              >
                {i + 1}
              </button>
            );
          },
        )}
      </div>
      <small>
        {!start
          ? "Choose the first day, then the last."
          : valid
            ? start + " → " + (end || start)
            : "Select up to 90 consecutive available days."}
      </small>
      {!!valid && (
        <>
          <span>
            {list.length} days · {q.discount}% off · Rent {rs(q.rent)}
          </span>
          <span>Refundable deposit {rs(q.deposit)}</span>
          <b>Total {rs(q.total)}</b>
        </>
      )}
      <button
        className="primary"
        disabled={!valid}
        onClick={() => book({ product: item._id, start, end: end || start })}
      >
        Request rental
      </button>
      <small>Pay after owner approval. Dates include pickup and return.</small>
    </div>
  );
}
