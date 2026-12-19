import { Metrics, Empty } from "./Sky";
import {
  Clock,
  CalendarDays,
  Wallet,
  CheckCheck,
  Activity,
  Database,
  TriangleAlert,
  Users,
  Box,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { api, agreement, rs, fields, photo } from "./utils";
import { late, dateAt } from "../rules";
import { Condition } from "./Support";
import { reportable } from "../care";
export function Rentals({ go, mine, owner, action, err, demo, care }) {
  return (
    <>
      <Metrics
        groups={[
          [
            "Pending requests",
            mine.filter((b) => b.status === "Pending").length,
            Clock,
          ],
          [
            "Active rentals",
            mine.filter((b) => b.status === "Active").length,
            CalendarDays,
          ],
          owner
            ? [
                "Completed rental value",
                rs(
                  mine
                    .filter((b) => b.status === "Completed")
                    .reduce((n, b) => n + b.rent, 0),
                ),
                Wallet,
              ]
            : [
                "Completed",
                mine.filter((b) => b.status === "Completed").length,
                CheckCheck,
              ],
        ]}
      />
      {!mine.length && (
        <Empty
          title={owner ? "No requests yet" : "No bookings yet"}
          text={
            owner
              ? "When someone requests your gear, you can approve it here. Check that your listings are available."
              : "Find a rental, choose your dates and send a request."
          }
          label={owner ? "Manage listings" : "Explore rentals"}
          onClick={() => go(owner ? "Listings" : "Explore")}
        />
      )}
      {mine.map((b) => {
        const s = b.status;
        const button = (verb, label) => (
          <button onClick={() => action(b, verb)}>{label}</button>
        );
        return (
          <div key={b._id} className="panel stack">
            <div className="row">
              <b>{b.title}</b>
              <mark>{s}</mark>
            </div>
            <span>
              {b.start} → {b.end} · {owner ? b.email : b.ownerEmail}
            </span>
            <span>
              Rent {rs(b.rent)} + deposit {rs(b.deposit)} · Total {rs(b.total)}
            </span>
            {b.payment && (
              <small>
                Receipt {b.payment} · Paid {rs(b.paid)}
              </small>
            )}
            {["Active", "Completed"].includes(s) && (
              <span>
                Late charge {rs(late(b))} · Balance outside checkout{" "}
                {rs(b.total - b.paid + late(b))}
              </span>
            )}
            <Condition
              b={b}
              role={owner ? "owner" : "customer"}
              action={action}
              err={err}
              openCare={() => care(b._id)}
            />
            {b.damage && (
              <details>
                <summary>Damage report · {b.damage.note}</summary>
                <img className="large" src={b.damage.photo} />
              </details>
            )}
            <div className="actions">
              {reportable(b) && (
                <button onClick={() => care(b._id)}>Rentora Care</button>
              )}
              {s === "Pending" &&
                (owner ? (
                  <>
                    {button("approve", "Approve")}
                    {button("reject", "Reject")}
                  </>
                ) : (
                  button("cancel", "Cancel")
                ))}
              {s === "Approved" &&
                !owner &&
                button("order", demo ? "Pay in demo" : "Pay with Razorpay")}
              {b.reserved && (
                <button onClick={() => agreement(b)}>Agreement PDF ↓</button>
              )}
              {s === "Paid" && owner && button("collect", "Mark collected")}
              {s === "Active" && (
                <>
                  {b.extension ? (
                    <>
                      <span>Requested until {b.extension}</span>
                      {owner && (
                        <>
                          {button("acceptExtension", "Approve extension")}
                          {button("denyExtension", "Deny")}
                        </>
                      )}
                    </>
                  ) : (
                    !owner && (
                      <form onSubmit={(e) => action(b, "extend", fields(e))}>
                        <input type="date" required min={b.end} name="until" />
                        <button>Request extension</button>
                      </form>
                    )
                  )}
                  {owner && (
                    <>
                      <details>
                        <summary>Report damage</summary>
                        <form
                          onSubmit={async (e) => {
                            const v = fields(e);
                            try {
                              action(b, "damage", {
                                note: v.note,
                                photo: await photo(v.photo),
                              });
                            } catch (e) {
                              err(e.message);
                            }
                          }}
                        >
                          <input
                            required
                            name="note"
                            placeholder="Describe damage"
                          />
                          <input
                            type="file"
                            name="photo"
                            required
                            accept="image/*"
                          />
                          <button>Save report</button>
                        </form>
                      </details>
                      {button("complete", "Mark returned")}
                    </>
                  )}
                </>
              )}
              {s === "Completed" && (
                <>
                  {b.refund !== undefined ? (
                    <span>Manual refund recorded · {rs(b.refund)}</span>
                  ) : owner ? (
                    <form
                      onSubmit={(e) =>
                        action(b, "settle", { deduction: +fields(e).deduction })
                      }
                    >
                      <label>
                        Damage deduction ₹
                        <input
                          type="number"
                          min="0"
                          max={b.damage ? b.deposit : 0}
                          defaultValue="0"
                          required
                          name="deduction"
                        />
                      </label>
                      <button>Record manual deposit refund</button>
                    </form>
                  ) : (
                    "Deposit settlement pending"
                  )}
                  {!owner && !b.review && (
                    <form
                      onSubmit={(e) => {
                        const v = fields(e);
                        action(b, "review", { ...v, stars: +v.stars });
                      }}
                    >
                      <select name="stars">
                        {[5, 4, 3, 2, 1].map((x) => (
                          <option key={x} value={x}>
                            {x} ★
                          </option>
                        ))}
                      </select>
                      <input
                        required
                        name="comment"
                        maxLength="120"
                        placeholder="Your experience"
                      />
                      <button>Post review</button>
                    </form>
                  )}
                </>
              )}
            </div>
          </div>
        );
      })}
    </>
  );
}
export function Admin({ state: { members, items, mine }, post }) {
  return (
    <>
      <Metrics
        groups={[
          ["Accounts", members.length, Users],
          ["Active listings", items.filter((p) => p.active).length, Box],
          ["Bookings", mine.length, CalendarDays],
        ]}
      />
      <h3>Accounts</h3>
      {members.map((m) => (
        <div className="row panel" key={m._id}>
          {m.email} · {m.role}
          {m.role !== "admin" && (
            <button
              onClick={() => post("users/" + m._id, { blocked: !m.blocked })}
            >
              {m.blocked ? "Unblock" : "Block"}
            </button>
          )}
        </div>
      ))}
      <h3>Bookings</h3>
      {mine.map((b) => (
        <div className="row panel" key={b._id}>
          {b.title} · {b.email} · {rs(b.total)}
          <mark>{b.status}</mark>
        </div>
      ))}
      <h3>Listings</h3>
      {items
        .filter((p) => !p.removed)
        .map((p) => (
          <div className="row panel" key={p._id}>
            {p.title}
            <button
              onClick={() =>
                confirm("Remove listing?") && post("remove/" + p._id)
              }
            >
              Remove
            </button>
          </div>
        ))}
    </>
  );
}
export function Pulse() {
  const [metrics, set] = useState(null),
    [error, E] = useState("");
  async function load() {
    try {
      set(await api("pulse"));
      E("");
    } catch (e) {
      E(e.message);
    }
  }
  useEffect(() => {
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, []);
  if (error) return <p>Monitoring unavailable · {error}</p>;
  if (!metrics) return <p>Checking database…</p>;
  const { logs, incidents } = metrics;
  const high = Math.max(1, ...logs.map((l) => l.ms)),
    errors = logs.filter((l) => l.status >= 400);
  return (
    <>
      <div className="row">
        <h3>Service health</h3>
        <button onClick={load}>Refresh</button>
      </div>
      <Metrics
        groups={[
          ["MongoDB", "Online", Database],
          ["Recent requests", logs.length, Activity],
          ["Errors", errors.length, TriangleAlert],
        ]}
      />
      <div className="panel plot">
        <b>Response time · peak {high} ms</b>
        <div className="bars">
          {logs
            .slice()
            .reverse()
            .map((l) => (
              <div
                key={l._id}
                title={l.route + " · " + l.ms + " ms"}
                style={{
                  height: Math.max(3, (100 * l.ms) / high) + "%",
                  background:
                    l.status >= 400
                      ? "#ff986f"
                      : "linear-gradient(#c1f6cb,#318e82)",
                }}
              />
            ))}
        </div>
        <small>Oldest to newest · orange indicates errors</small>
      </div>
      <h3>Incidents</h3>
      {!incidents.length && <p>No incidents recorded.</p>}
      {incidents.map((i) => (
        <div key={i._id} className="row panel">
          {i.route} · {new Date(i.at).toLocaleString()}
          {i.open ? (
            <button
              onClick={async () => {
                try {
                  await api("resolve/" + i._id, {});
                  load();
                } catch (e) {
                  E(e.message);
                }
              }}
            >
              Resolve
            </button>
          ) : (
            "Resolved"
          )}
        </div>
      ))}
      <h3>Error log</h3>
      {!errors.length && <p>No recent errors.</p>}
      {errors.map((l) => (
        <div key={l._id} className="row panel">
          {l.status} · {l.route} · {l.ms} ms{" "}
          <small>{new Date(l.at).toLocaleString()}</small>
        </div>
      ))}
    </>
  );
}
