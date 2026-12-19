import React, { useState } from "react";
import { Camera, LifeBuoy, Check, Plus } from "lucide-react";
import { fields, photo } from "./utils";
import { issues, stages, stageOf, reportable, caseFields } from "../care";
const stamp = (d) =>
  new Date(d).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
function Attachment({ src, alt }) {
  return (
    <details className="proof">
      <summary>
        <img src={src} alt={alt} />
        <small>Enlarge photo</small>
      </summary>
      <img src={src} alt={alt} />
    </details>
  );
}
export function Condition({ b, role, action, err, openCare }) {
  if (!reportable(b)) return null;
  const owner = role === "owner";
  return (
    <details className="condition" open={role === "admin" || undefined}>
      <summary>
        <Camera size={18} /> Pickup & return photos
      </summary>
      <div className="pair">
        {["before", "after"].map((phase, i) => {
          const data = b[phase],
            canUpload = i ? b.status === "Completed" : b.status === "Paid";
          return (
            <section key={phase} className="stack">
              <b>{i ? "After return" : "Before pickup"}</b>
              {data ? (
                <>
                  <Attachment src={data.photo} alt={phase + " condition"} />
                  <small>{stamp(data.created)}</small>
                  <span>{data.note}</span>
                  {data.response ? (
                    <small>
                      {data.response} · {stamp(data.responded)}
                    </small>
                  ) : role === "customer" && (i || b.status !== "Completed") ? (
                    <div className="actions">
                      {["Confirmed", "Disputed"].map((response, j) => (
                        <button
                          key={response}
                          onClick={() =>
                            action(b, "confirmCondition", { phase, response })
                          }
                        >
                          {j ? "Dispute" : "Confirm"}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <small>No customer response</small>
                  )}
                  {data.response === "Disputed" && openCare && (
                    <button onClick={openCare}>Open Rentora Care</button>
                  )}
                </>
              ) : owner && canUpload ? (
                <form
                  className="stack"
                  onSubmit={async (e) => {
                    const values = fields(e);
                    try {
                      const img = await photo(values.image);
                      if (!img || img.length > 750000)
                        throw Error("Choose a smaller photo");
                      action(b, phase, { photo: img, note: values.note });
                    } catch (ex) {
                      err(ex.message);
                    }
                  }}
                >
                  <input type="file" name="image" required accept="image/*" />
                  <input
                    placeholder="Condition notes"
                    required
                    name="note"
                    maxLength="300"
                  />
                  <small>Once saved, this record cannot be edited.</small>
                  <button>Save {i ? "return" : "pickup"} photo</button>
                </form>
              ) : (
                <small>
                  {i && b.status !== "Completed"
                    ? "Available after return"
                    : "No photo recorded"}
                </small>
              )}
            </section>
          );
        })}
      </div>
    </details>
  );
}
function Report({ eligible, action, err, initial }) {
  const [photos, set] = useState([]),
    [loading, busy] = useState(false),
    [category, K] = useState(issues[0]);
  const required = [issues[0], issues[2], issues[6]].includes(category);
  async function add(e) {
    const files = Array.from(e.target.files);
    e.target.value = "";
    if (photos.length + files.length > 3)
      return err("Attach up to three photos.");
    busy(true);
    try {
      const list = await Promise.all(files.map(photo));
      if (list.some((x) => !x || x.length > 750000))
        throw Error("Please choose a smaller image.");
      set([...photos, ...list]);
    } catch (ex) {
      err(ex.message);
    } finally {
      busy(false);
    }
  }
  return (
    <form
      className="careBox stack"
      onSubmit={(e) => {
        const { booking, ...v } = fields(e);
        action({ _id: booking }, "complain", { ...v, photos });
      }}
    >
      <h3>Report an issue</h3>
      <label>
        Rental
        <select name="booking" defaultValue={initial}>
          {eligible.map((b) => (
            <option key={b._id} value={b._id}>
              {b.title} · {b.start} · {b._id.slice(0, 6)}
            </option>
          ))}
        </select>
      </label>
      <label>
        Category
        <select
          name="category"
          value={category}
          onChange={(e) => K(e.target.value)}
        >
          {issues.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      <label>
        Title
        <input
          name="title"
          required
          maxLength={120}
          placeholder="What went wrong?"
        />
      </label>
      <label>
        Description
        <textarea
          name="note"
          required
          maxLength={600}
          rows={4}
          placeholder="Describe what happened and when."
        />
      </label>
      <label className="drop">
        <Camera />{" "}
        {loading ? "Processing…" : "Add photos (" + photos.length + "/3)"}
        {required ? " · Required" : " · Optional"}
        <input
          disabled={loading || photos.length === 3}
          type="file"
          accept="image/*"
          multiple
          onChange={add}
        />
      </label>
      <div className="actions">
        {photos.map((src, i) => (
          <button
            type="button"
            key={i}
            disabled={loading}
            aria-label={"Remove photo " + (i + 1)}
            onClick={() => set(photos.filter((_, j) => i !== j))}
          >
            <img className="thumb" src={src} alt="Preview" /> ×
          </button>
        ))}
      </div>
      <small>
        Visible to the renter, owner and admin. Keep personal information out of
        your photos.
      </small>
      <button
        className="primary"
        disabled={loading || (required && !photos.length)}
      >
        Send complaint
      </button>
    </form>
  );
}
function Case({ b, field, user, action, err }) {
  const t = b[field],
    stage = stageOf(t),
    photos = t.photos || (t.photo ? [t.photo] : []);
  return (
    <section className="careBox stack">
      <div className="row">
        <small>
          {t.id || "RC-" + b._id.slice(0, 8)} ·{" "}
          {field === "complaint" ? "Customer" : "Owner"}
        </small>
        <mark>{stages[stage]}</mark>
      </div>
      <h3>{t.title || b.title}</h3>
      <small>
        {b.title} · {t.category || "Other"} · {stamp(t.created)}
      </small>
      <span>{t.note}</span>
      <div className="proofs">
        {photos.map((src, i) => (
          <Attachment key={i} src={src} alt={"Evidence " + (i + 1)} />
        ))}
      </div>
      <ol className="timeline">
        {stages.map((s, i) => (
          <li key={s} className={i <= stage ? "reached" : ""}>
            <i>{i <= stage ? <Check size={13} /> : i + 1}</i>
            {s}
            <small>{t.history?.[i] && stamp(t.history[i])}</small>
          </li>
        ))}
      </ol>
      {t.reply && <div className="response">Admin response · {t.reply}</div>}
      {user.role === "admin" && (
        <>
          <Condition {...{ b, action, err }} role="admin" />
          {b.damage && (
            <>
              <b>Owner damage report · {b.damage.note}</b>
              <Attachment src={b.damage.photo} alt="Damage report" />
            </>
          )}
          {stage < 4 && (
            <form
              key={stage}
              className="stack"
              onSubmit={(e) =>
                action(b, "resolveComplaint", {
                  ...fields(e),
                  field,
                  stage: stage + 1,
                })
              }
            >
              {stage === 2 && (
                <textarea
                  name="reply"
                  required
                  placeholder="Describe the resolution"
                  maxLength="600"
                />
              )}
              <button className="primary">
                {
                  [
                    "Start review",
                    "Verify evidence",
                    "Send resolution",
                    "Close complaint",
                  ][stage]
                }
              </button>
            </form>
          )}
        </>
      )}
    </section>
  );
}
export default function Support({ mine, user, action, err, signIn, initial }) {
  const role = user?.role,
    field = role === "owner" ? "ownerComplaint" : "complaint";
  const eligible = mine.filter((b) => reportable(b) && !b[field]);
  const reports = mine.flatMap((b) =>
    caseFields.filter((f) => b[f]).map((f) => ({ b, field: f })),
  );
  return (
    <section className="carePage">
      <div className="careGrid">
        <div className="stack">
          {!user ? (
            <div className="careBox stack">
              <h3>Need help with a rental?</h3>
              <span>
                Sign in to submit photos, report an issue or track a previous
                complaint.
              </span>
              <button className="primary" onClick={signIn}>
                Sign in for support
              </button>
            </div>
          ) : role !== "admin" && eligible.length ? (
            <Report {...{ eligible, action, err, initial }} />
          ) : (
            role !== "admin" && (
              <div className="careBox">
                You can file one report per paid, active or completed rental.
                Existing reports appear below.
              </div>
            )
          )}
          {user && (
            <>
              <h3>Case history · {reports.length}</h3>
              {reports.map((r) => (
                <Case
                  key={r.b._id + r.field}
                  {...r}
                  {...{ user, action, err }}
                />
              ))}
            </>
          )}
        </div>
        <aside className="careBox">
          <h3>FAQs & rental policies</h3>
          {[
            [
              "When do I pay?",
              "Select dates and request an item. Pay after the owner approves. Pickup and return days both count.",
            ],
            [
              "How do discounts work?",
              "Rent for 7–29 days for 10% off or 30–90 days for 20% off. Deposits are separate.",
            ],
            [
              "Can I cancel or extend?",
              "Cancel pending requests in My rentals. For an active booking, request an extension for owner approval. Late days cost the daily rate.",
            ],
            [
              "How do I document damage?",
              "Owners can record a photo before collection and after return in Requests. Renters can confirm or dispute each record in My rentals. Submit a complaint here for admin review.",
            ],
            [
              "What happens to my deposit?",
              "The owner records the refund manually after return. Damage deductions require a report. Dispute deductions here before settling directly.",
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus size={16} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </aside>
      </div>
    </section>
  );
}
