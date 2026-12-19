import { Banner, Sky, Empty, Inventory } from "./Sky";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Heart,
  Search,
  MapPin,
  ArrowUpRight,
  Camera,
  Headphones,
  Tent,
  Bike,
  Guitar,
  Gamepad2,
  LayoutGrid,
  Armchair,
  GitCompare,
  Layers,
  ChevronRight,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "./style.css";
import { api, rs, fields, photo, checkout } from "./utils";
import { categories } from "../rules";
import Calendar from "./Calendar";
import { Rentals, Pulse, Admin } from "./Workspace";
const icons = [Camera, Headphones, Tent, Bike, Guitar, Gamepad2, Armchair];
import Support from "./Support";
import { Header, Cities, Deals, Steps } from "./Market";
import { caseFields } from "../care";
import {
  GlitchText,
  NavIcon,
  Transition,
  JellyRadio,
  HoloCard,
  SpecularButton,
} from "./Motion";
function App() {
  const [layout, setLayout] = useState(0);
  const [state, set] = useState(null),
    [page, P] = useState("Explore"),
    [modal, M] = useState(""),
    [selected, I] = useState(null),
    [error, err] = useState(""),
    [busy, B] = useState(false),
    [query, Q] = useState(""),
    [city, C] = useState(() => localStorage.getItem("rentora-city") || ""),
    [signupRole, chooseRole] = useState("customer"),
    [expanded, expand] = useState(false),
    [initial, selectBooking] = useState(""),
    [cat, K] = useState("All"),
    [compare, X] = useState([]),
    [recent, R] = useState([]),
    [price, F] = useState(""),
    [sort, D] = useState("");
  async function refresh() {
    set(await api("state"));
  }
  useEffect(() => {
    refresh().catch((e) => err(e.message));
  }, []);
  useEffect(() => {
    function close(e) {
      if (e.key === "Escape") M("");
    }
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);
  const {
    items = [],
    user: u,
    demo,
    mine = [],
    slots = [],
    reviews = [],
  } = state || {};
  const owner = u?.role === "owner",
    admin = u?.role === "admin",
    customer = u?.role === "customer";
  useEffect(() => {
    R(
      JSON.parse(localStorage.getItem("recent-" + (u?._id || "guest")) || "[]"),
    );
  }, [u?._id]);
  function chooseCity(c) {
    C(c);
    localStorage.setItem("rentora-city", c);
    M("");
  }
  function signup(role) {
    chooseRole(role);
    M("Register");
  }
  function list() {
    if (owner) go("Listings");
    else signup("owner");
  }
  function care(id = "") {
    selectBooking(id);
    go("Rentora Care");
  }
  function go(p) {
    refresh().catch((e) => err(e.message));
    P(p);
    M("");
    err("");
    window.scrollTo(0, 0);
  }
  async function run(fn) {
    if (busy) return;
    B(true);
    err("");
    try {
      await fn();
    } catch (e) {
      err(e.message);
    } finally {
      B(false);
    }
  }
  const post = (path, body = {}, dest) =>
    run(async () => {
      await api(path, body);
      await refresh();
      M("");
      if (dest) go(dest);
    });
  function action(b, verb, body = {}) {
    const path = "booking/" + b._id + "/";
    if (verb !== "order") return post(path + verb, body);
    run(async () => {
      const order = await api(path + "order", {});
      if (demo) {
        if (confirm("Demo only. Simulate a successful payment?")) {
          await api(path + "verify", {});
          await refresh();
        }
      } else
        await checkout(
          order,
          b,
          (result) => post(path + "verify", result),
          err,
        );
    });
  }
  if (!state) return <main>{error || "Opening Rentora…"}</main>;
  const available = items.filter((p) => p.active && !p.removed);
  const saved = u?.saved || [];
  const rating = (p) =>
    reviews.filter((r) => r.product === p._id).map((r) => r.review);
  function detail(p) {
    const ids = [p._id, ...recent.filter((x) => x !== p._id)].slice(0, 10);
    R(ids);
    localStorage.setItem("recent-" + (u?._id || "guest"), JSON.stringify(ids));
    I(p);
    M("item");
  }
  function cards(list) {
    return list.length ? (
      <div className={layout ? "grid listView" : "grid"}>
        {list.map((p) => {
          const scores = rating(p);
          return (
            <article key={p._id}>
              <div className="picture">
                <HoloCard
                  aria-label={"View " + p.title}
                  onClick={() => detail(p)}
                >
                  <img src={p.image} alt={p.title} />
                </HoloCard>
                {(!u || customer) && (
                  <button
                    className="heart"
                    aria-label="Save item"
                    onClick={() => (u ? post("saved/" + p._id) : M("Sign in"))}
                  >
                    <Heart
                      size={18}
                      fill={saved.includes(p._id) ? "coral" : "none"}
                    />
                  </button>
                )}
              </div>
              <div className="row">
                <small>
                  <MapPin size={14} /> {p.city}
                </small>
                {scores.length > 0 && (
                  <small>
                    ★{" "}
                    {(
                      scores.reduce((a, r) => a + r.stars, 0) / scores.length
                    ).toFixed(1)}
                  </small>
                )}
              </div>
              <button className="title" onClick={() => detail(p)}>
                {p.title}
              </button>
              <div className="row">
                <span>
                  <strong>{rs(p.rate)}</strong> / day
                </span>
                <button
                  title="Compare"
                  className={compare.includes(p._id) ? "primary" : ""}
                  onClick={() =>
                    compare.includes(p._id)
                      ? X(compare.filter((x) => x !== p._id))
                      : compare.length < 3
                        ? X([...compare, p._id])
                        : err("Compare up to three items")
                  }
                >
                  <GitCompare size={16} />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    ) : (
      <div className="panel">No items here yet.</div>
    );
  }
  const filtered = available
    .filter(
      (p) =>
        (cat === "All" || cat === p.category) &&
        (!city || p.city === city) &&
        (!price || p.rate <= Number(price)) &&
        [p.title, p.description, p.category]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "low" ? a.rate - b.rate : sort === "high" ? b.rate - a.rate : 0,
    );
  const interests = [...saved, ...recent, ...mine.map((b) => b.product)];
  const score = (p) =>
    interests.filter(
      (x) => available.find((y) => y._id === x)?.category === p.category,
    ).length;
  const suggestions = available
    .filter((p) => !city || p.city === city)
    .filter((p) => !interests.includes(p._id) && score(p))
    .sort((a, b) => score(b) - score(a))
    .slice(0, 4);
  const local = available.filter((p) => !city || p.city === city);
  const nav = [
    "Explore",
    ...(customer
      ? ["Deals", "Saved", "My rentals"]
      : owner
        ? ["Listings", "Requests"]
        : admin
          ? ["Manage", "CloudPulse"]
          : ["Deals", "List your item"]),
    "Rentora Care",
  ];
  const popularity = (p) =>
    reviews.filter((r) => r.product === p._id).length +
    slots.filter((r) => r.product === p._id).length;
  const trending = local
    .filter(popularity)
    .sort((a, b) => popularity(b) - popularity(a))
    .slice(0, 4);
  const noFilters = cat === "All" && !query && !price;
  const add = () => {
    I(null);
    M("Listing");
  };
  const p = selected;
  function login(body) {
    post(
      "auth/" + (modal === "Register" ? "register" : "login"),
      body,
      "Explore",
    );
  }
  return (
    <>
      <Header
        {...{ nav, go, page, u, mine, saved, city, M, list }}
        signup={() => signup("customer")}
        logout={() => {
          X([]);
          post("logout", {}, "Explore");
        }}
      />
      <Transition route={page} />
      <main
        key={page}
        className={page === "Explore" ? "scene" : "scene workspace"}
        data-page={page}
      >
        {page !== "Explore" && <Banner page={page} u={u} add={add} />}
        {page === "Rentora Care" && (
          <Support
            key={mine.flatMap((b) => caseFields.filter((f) => b[f])).length}
            initial={initial}
            signIn={() => M("Sign in")}
            mine={mine}
            user={u}
            action={action}
            err={err}
          />
        )}
        {u && !u.verified && state.mailEnabled && (
          <form className="notice" onSubmit={(e) => post("confirm", fields(e))}>
            Verify your email · Check Gmail for the code.
            <input name="code" required placeholder="Verification code" />
            <button>Verify</button>
            <button type="button" onClick={() => post("resend")}>
              Resend code
            </button>
          </form>
        )}
        {page === "Deals" && (
          <Deals
            items={local}
            detail={detail}
            city={city}
            change={() => M("Choose location")}
          />
        )}
        {page === "Explore" && (
          <>
            <section className="hero">
              <Sky />
              <div className="intro">
                <span className="eyebrow">
                  RENTORA &nbsp; / &nbsp; LOCAL RENTALS
                </span>
                <h1>
                  More adventure.
                  <br />
                  Less to own.
                </h1>
                <p>Rent everyday essentials and weekend gear nearby.</p>
              </div>
              <form
                className="search"
                onSubmit={(e) => {
                  e.preventDefault();
                  document
                    .querySelector("#browse")
                    .scrollIntoView({ behavior: "smooth" });
                }}
              >
                <Search />
                <input
                  placeholder="What do you need?"
                  value={query}
                  onChange={(e) => Q(e.target.value)}
                />
                <MapPin />
                <select
                  aria-label="Location"
                  value={city}
                  onChange={(e) => chooseCity(e.target.value)}
                >
                  <option value="">All cities</option>
                  {[...new Set(available.map((p) => p.city))].map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <button className="accent">Search</button>
              </form>
            </section>
            <div className="categories" id="browse">
              {["All", ...categories].map((x, i) => {
                const Icon = icons[i - 1] || LayoutGrid;
                return (
                  <button
                    key={x}
                    className={cat === x ? "primary" : ""}
                    onClick={() => K(x)}
                  >
                    <Icon size={17} />
                    {x}
                  </button>
                );
              })}
            </div>
            <div className="row bar">
              <h2>
                {cat === "All" && !query && !city && !price
                  ? "Explore rentals"
                  : filtered.length + " rentals"}
              </h2>
              <JellyRadio value={layout} onChange={setLayout} />
              <input
                type="number"
                min="1"
                placeholder="Max ₹ / day"
                value={price}
                onChange={(e) => F(e.target.value)}
              />
              <select value={sort} onChange={(e) => D(e.target.value)}>
                <option value="">Sort by</option>
                <option value="low">Price ↑</option>
                <option value="high">Price ↓</option>
              </select>
            </div>
            {cards(noFilters && !expanded ? filtered.slice(0, 8) : filtered)}
            {noFilters && filtered.length > 8 && (
              <button className="more" onClick={() => expand(!expanded)}>
                {expanded
                  ? "Show fewer"
                  : "Show all " + filtered.length + " rentals"}
              </button>
            )}
            {noFilters && trending.length > 0 && (
              <>
                <h2>Trending rentals</h2>
                {cards(trending)}
              </>
            )}
            {noFilters && local.length > 4 && (
              <>
                <h2>Recently added</h2>
                {cards(
                  [...local]
                    .reverse()
                    .sort(
                      (a, b) =>
                        Date.parse(b.created || "2000-01-01") -
                        Date.parse(a.created || "2000-01-01"),
                    )
                    .slice(0, 4),
                )}
              </>
            )}
            {noFilters && local.length > 0 && (
              <section className="weekly">
                <div>
                  <h2>Weekly deals</h2>
                  <p>Save 10% on 7–29 days and 20% on 30–90 days.</p>
                </div>
                <button className="primary" onClick={() => go("Deals")}>
                  View deals <ArrowUpRight size={16} />
                </button>
              </section>
            )}
            {noFilters && suggestions.length > 0 && (
              <>
                <h2>For you</h2>
                {cards(suggestions)}
              </>
            )}
            {noFilters && recent.length > 0 && (
              <>
                <h2>Recently viewed</h2>
                {cards(
                  recent
                    .map((x) => available.find((p) => p._id === x))
                    .filter(Boolean)
                    .slice(0, 4),
                )}
              </>
            )}
            <Steps list={list} guest={!u} />
          </>
        )}
        {page === "Saved" &&
          (available.some((p) => saved.includes(p._id)) ? (
            cards(available.filter((p) => saved.includes(p._id)))
          ) : (
            <Empty
              title="Save a rental for later"
              text="Select the heart on any listing to keep it here."
              label="Explore rentals"
              onClick={() => go("Explore")}
            />
          ))}
        {page === "Listings" && owner && (
          <Inventory
            items={items.filter((p) => p.owner === u._id)}
            mine={mine}
            add={add}
            edit={(p) => {
              I(p);
              M("Listing");
            }}
            remove={(p) =>
              confirm("Remove this listing?") && post("remove/" + p._id)
            }
          />
        )}
        {["Requests", "My rentals"].includes(page) && (
          <Rentals go={go} {...{ mine, owner, action, err, demo, care }} />
        )}
        {admin && page === "Manage" && <Admin {...{ state, post }} />}
        {admin && page === "CloudPulse" && <Pulse />}
        <footer className="end">
          <button onClick={() => care()}>Help & rental policies</button>
          <button onClick={() => go("Deals")}>Deals</button>
          <span>
            Rentora ·{" "}
            {demo
              ? "Local demo · simulated payments · email preview"
              : "Rental marketplace"}{" "}
          </span>
          <button onClick={() => window.scrollTo(0, 0)}>Back to top ↑</button>
        </footer>
      </main>
      {compare.length > 0 && (
        <div className="floating">
          <button className="primary" onClick={() => M("Compare")}>
            Compare ({compare.length}) <ChevronRight size={16} />
          </button>
          <button onClick={() => X([])}>Clear</button>
        </div>
      )}
      {modal && (
        <div
          className="shade"
          onClick={(e) => {
            if (e.target === e.currentTarget) M("");
          }}
        >
          <div
            className={
              "dialog " + (["item", "Compare"].includes(modal) ? "wide" : "")
            }
            key={modal}
            data-auth={["Register", "Sign in"].includes(modal)}
            role="dialog"
            aria-modal="true"
          >
            <div className="row">
              <h2>
                {["Register", "Sign in"].includes(modal) && (
                  <Layers color="#e5552b" size={25} />
                )}{" "}
                {modal === "item" ? p.title : modal}
              </h2>
              <button aria-label="Close" onClick={() => M("")}>
                ✕
              </button>
            </div>
            {modal === "Choose location" && (
              <Cities
                items={available}
                city={city}
                choose={(c) => {
                  chooseCity(c);
                  if (!["Explore", "Deals"].includes(page)) go("Explore");
                }}
              />
            )}
            {["Sign in", "Register"].includes(modal) && (
              <form className="stack" onSubmit={(e) => login(fields(e))}>
                {modal === "Register" && (
                  <>
                    <input required name="name" placeholder="Full name" />
                    <select name="role" defaultValue={signupRole}>
                      <option value="customer">Customer · rent items</option>
                      <option value="owner">Owner · list items</option>
                    </select>
                  </>
                )}
                <input
                  required
                  type="email"
                  name="email"
                  placeholder="Email address"
                />
                <input
                  required
                  type="password"
                  name="password"
                  minLength="8"
                  placeholder="Password (8+ characters)"
                />
                <button className="primary">{modal}</button>
                <button
                  type="button"
                  onClick={() =>
                    modal === "Register" ? M("Sign in") : signup("customer")
                  }
                >
                  {modal === "Register"
                    ? "Already registered? Sign in"
                    : "Create an account"}
                </button>
                {demo && modal === "Sign in" && (
                  <>
                    <small>LOCAL DEMO · Choose a role</small>
                    {["customer", "owner", "admin"].map((role) => (
                      <button
                        type="button"
                        key={role}
                        onClick={() =>
                          login({
                            email: role + "@rentora.test",
                            password: "RentoraDemo!",
                          })
                        }
                      >
                        Demo {role}
                      </button>
                    ))}
                  </>
                )}
              </form>
            )}
            {modal === "Listing" && (
              <form
                className="stack"
                onSubmit={(e) => {
                  const v = fields(e);
                  run(async () => {
                    await api("products", {
                      ...v,
                      _id: p?._id,
                      image: (await photo(v.image)) || p?.image,
                      rate: +v.rate,
                      deposit: +v.deposit,
                      active: v.active === "on",
                    });
                    await refresh();
                    M("");
                  });
                }}
              >
                {["title", "city", "description", "rate", "deposit"].map(
                  (x) => (
                    <label key={x}>
                      {x === "rate" ? "Daily rate ₹" : x}
                      <input
                        name={x}
                        required
                        type={
                          ["rate", "deposit"].includes(x) ? "number" : "text"
                        }
                        defaultValue={p?.[x]}
                      />
                    </label>
                  ),
                )}
                <select name="category" defaultValue={p?.category}>
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
                <input
                  type="file"
                  accept="image/*"
                  name="image"
                  required={!p}
                />
                <label>
                  <input
                    type="checkbox"
                    name="active"
                    defaultChecked={p?.active ?? true}
                  />{" "}
                  Available
                </label>
                <button className="primary">Save listing</button>
              </form>
            )}
            {modal === "item" && (
              <div className="split">
                <div>
                  <img className="large" src={p.image} />
                  <h3>
                    {rs(p.rate)} / day · {p.city}
                  </h3>
                  <p>{p.description}</p>
                  <small>7+ days save 10% · 30+ days save 20%</small>
                  <h3>Reviews</h3>
                  {rating(p).length
                    ? rating(p).map((r, i) => (
                        <p key={i}>
                          {r.stars} ★ {r.comment}
                        </p>
                      ))
                    : "No reviews yet"}
                </div>
                {customer || !u ? (
                  <Calendar
                    item={p}
                    blocked={slots
                      .filter((x) => x.product === p._id)
                      .flatMap((x) => x.slots)}
                    book={(v) =>
                      u ? post("book", v, "My rentals") : M("Sign in")
                    }
                  />
                ) : (
                  <p>Sign in with a customer account to rent.</p>
                )}
              </div>
            )}
            {modal === "Compare" && (
              <div className="compare">
                {available
                  .filter((p) => compare.includes(p._id))
                  .map((p) => (
                    <div className="stack" key={p._id}>
                      <img className="large" src={p.image} />
                      <b>{p.title}</b>
                      {p.city}
                      <span>{rs(p.rate)} / day</span>
                      <span>Deposit {rs(p.deposit)}</span>
                      <span>7 days {rs(Math.round(p.rate * 6.3))}</span>
                      <button onClick={() => detail(p)}>View details</button>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}
      {busy && <div className="busy">Working…</div>}
      {error && (
        <button className="error" onClick={() => err("")}>
          {error} ✕
        </button>
      )}
    </>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
