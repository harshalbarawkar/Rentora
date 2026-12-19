import React, { useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Layers, ArrowRight } from "lucide-react";
import "./opening.css";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
const duration = 3350;
const clamp = (x) => Math.min(1, Math.max(0, x));
function smooth(a, b, t) {
  const x = clamp((t - a) / (b - a));
  return x * x * (3 - 2 * x);
}

// Reuse a few soft light sprites rather than applying hundreds of blur filters.
function makeGlow(rgb) {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d"),
    fill = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [offset, alpha] of [
    [0, 1],
    [0.09, 0.88],
    [0.2, 0.43],
    [0.44, 0.13],
    [1, 0],
  ])
    fill.addColorStop(offset, "rgba(" + rgb + "," + alpha + ")");
  g.fillStyle = fill;
  g.fillRect(0, 0, 64, 64);
  return c;
}
const palette = [
  { head: "125,255,211", tail: "41,189,147" },
  { head: "191,255,239", tail: "70,196,174" },
  { head: "255,181,100", tail: "247,95,38" },
  { head: "255,226,174", tail: "255,150,76" },
];
function fan(canvas) {
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) return null;
  const glows = palette.map((c) => makeGlow(c.head));
  let w, h, scale;
  function resize() {
    const dpr = Math.min(devicePixelRatio, 1.5);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scale = Math.min(1.5, Math.max(0.68, Math.min(w / 1180, h / 680)));
  }
  resize();
  const count = w < 600 ? 205 : 390;
  // Angle and depth stay fixed throughout a star's journey from the hidden origin.
  const points = Array.from({ length: count }, (_, i) => {
    const a = ((i + Math.random()) / count - 0.5) * 2.66;
    return {
      x: Math.sin(a),
      y: Math.cos(a),
      depth: Math.random(),
      phase: Math.random(),
      speed: 0.19 + 0.22 * Math.random(),
      color: Math.random() < 0.31 ? 2 + (i % 2) : i % 2,
    };
  });
  const wave = Array.from({ length: w < 600 ? 66 : 112 }, (_, i) => {
    const a = (i / (w < 600 ? 65 : 111) - 0.5) * 2.62;
    return {
      x: Math.sin(a),
      y: Math.cos(a),
      depth: 0.5 + 0.5 * Math.random(),
      color: i % 4 === 0 ? 2 : 1,
    };
  });
  function comet(p, r, light, tail) {
    if (light < 0.015) return;
    const x = w * (0.5 + 0.665 * r * p.x),
      y = h * (1.26 - 1.24 * r * p.y);
    const tx = w * 0.665 * tail * p.x,
      ty = -h * 1.24 * tail * p.y;
    if (y - ty < -40 || y > h + 20) return;
    const size = scale * (0.56 + 0.78 * p.depth);
    const color = palette[p.color];
    const trail = ctx.createLinearGradient(x, y, x - tx, y - ty);
    trail.addColorStop(0, "rgba(" + color.head + ",.94)");
    trail.addColorStop(0.28, "rgba(" + color.tail + ",.77)");
    trail.addColorStop(1, "rgba(" + color.tail + ",0)");
    ctx.globalAlpha = light;
    ctx.lineWidth = size * 1.16;
    ctx.strokeStyle = trail;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - tx, y - ty);
    ctx.stroke();
    const radius = size * 15;
    ctx.drawImage(
      glows[p.color],
      x - radius,
      y - radius,
      radius * 2,
      radius * 2,
    );
    ctx.fillStyle = "#fffbe9";
    ctx.beginPath();
    ctx.arc(x, y, 1.55 * size, 0, Math.PI * 2);
    ctx.fill();
  }
  function draw(ms) {
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = "lighter";
    const t = ms / 1000;
    const progress =
      t +
      0.32 * Math.min(1, t / 0.85) +
      Math.pow(Math.max(0, t - 2.38), 2) * 1.2;
    for (const p of points) {
      const r = 0.13 + ((p.phase + progress * p.speed) % 1) * 1.04;
      const light =
        smooth(0.18, 0.32, r) *
        (1 - smooth(0.78, 1.16, r)) *
        (0.33 + 0.66 * p.depth);
      comet(p, r, light, 0.15 + 0.19 * p.depth);
    }
    // One tightly synchronized front, then individual rising trails.
    if (t < 1.18) {
      const r = 0.56 + 0.68 * (1 - Math.pow(1 - t / 1.2, 1.8));
      for (const p of wave)
        comet(p, r, 0.97 * (1 - smooth(0.31, 1.13, t)), 0.26);
    }
  }
  return { draw, resize };
}

function Opening({ done }) {
  const surface = useRef(null),
    canvas = useRef(null),
    logo = useRef(null);
  useLayoutEffect(() => {
    const host = surface.current,
      main = document.getElementById("root");
    let animation;
    try {
      animation = fan(canvas.current);
    } catch {
      animation = null;
    }
    if (!animation) {
      queueMicrotask(done);
      return;
    }
    main.inert = true;
    document.documentElement.classList.add("opening-on");
    let frame,
      started,
      previous = -50;
    const skip = (e) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        done();
      }
    };
    function draw(now) {
      started ??= now;
      const t = now - started;
      if (t >= duration) {
        done();
        return;
      }
      frame = requestAnimationFrame(draw);
      if (t - previous < 15) return;
      previous = t;
      animation.draw(t);
      const appear = smooth(320, 1100, t),
        out = smooth(2530, duration, t);
      logo.current.style.opacity = appear * (1 - smooth(2400, 3000, t));
      logo.current.style.transform =
        "translateY(" +
        ((1 - appear) * 18 - out * 12) +
        "px) scale(" +
        (0.92 + 0.08 * appear + 0.05 * out) +
        ")";
      host.style.opacity = 1 - out;
    }
    frame = requestAnimationFrame(draw);
    // Prevent slow background tabs from blocking the app on return.
    const timeout = setTimeout(done, duration + 350);
    window.addEventListener("resize", animation.resize);
    window.addEventListener("keydown", skip);
    reduce.addEventListener("change", done);
    return () => {
      clearTimeout(timeout);
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", animation.resize);
      window.removeEventListener("keydown", skip);
      reduce.removeEventListener("change", done);
      main.inert = false;
      document.documentElement.classList.remove("opening-on");
    };
  }, [done]);
  return (
    <div className="rentora-opening" ref={surface} onClick={done}>
      <canvas ref={canvas} aria-hidden="true" />
      <div className="opening-lockup" ref={logo}>
        <Layers strokeWidth={2.6} />
        rentora
      </div>
      <button type="button" aria-label="Skip intro">
        Skip intro <ArrowRight size={16} />
      </button>
    </div>
  );
}
if (!reduce.matches) {
  const node = document.getElementById("opening");
  const root = createRoot(node);
  let ended = false;
  function done() {
    if (!ended) {
      ended = true;
      root.unmount();
      node.remove();
    }
  }
  root.render(<Opening done={done} />);
}
