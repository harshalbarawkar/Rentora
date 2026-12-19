import React, { useEffect, useRef } from "react";
import {
  List,
  LayoutGrid,
  Compass,
  Heart,
  CalendarDays,
  Headphones,
  Package,
  Inbox,
  Shield,
  Activity,
} from "lucide-react";
import "./motion.css";
const icons = {
  Explore: Compass,
  Saved: Heart,
  "My rentals": CalendarDays,
  Support: Headphones,
  Listings: Package,
  Requests: Inbox,
  Manage: Shield,
  CloudPulse: Activity,
};
export function NavIcon({ name }) {
  const Icon = icons[name];
  return <Icon size={17} />;
}
export function GlitchText() {
  return (
    <span className="wordmark" data-name="rentora">
      rentora
    </span>
  );
}
function point(el, x, y) {
  const r = el.getBoundingClientRect();
  const a = (x - r.left) / r.width,
    b = (y - r.top) / r.height;
  el.style.setProperty("--mx", a * 100 + "%");
  el.style.setProperty("--my", b * 100 + "%");
  el.style.setProperty("--rx", (0.5 - b) * 28 + "deg");
  el.style.setProperty("--ry", (a - 0.5) * 28 + "deg");
}
export function HoloCard({ children, ...props }) {
  return (
    <button
      {...props}
      className="holo"
      onPointerMove={(e) => {
        if (e.pointerType !== "touch")
          point(e.currentTarget, e.clientX, e.clientY);
      }}
    >
      {children}
      <span className="foil" aria-hidden="true" />
    </button>
  );
}
export function SpecularButton({ children, onClick }) {
  const ref = useRef();
  useEffect(() => {
    function follow(e) {
      const el = ref.current,
        r = el.getBoundingClientRect();
      const d = Math.hypot(
        e.clientX - r.left - r.width / 2,
        e.clientY - r.top - r.height / 2,
      );
      el.style.setProperty("--power", Math.max(0.35, 1 - d / 350));
      if (d < 300) point(el, e.clientX, e.clientY);
    }
    window.addEventListener("pointermove", follow);
    return () => window.removeEventListener("pointermove", follow);
  }, []);
  return (
    <button className="primary spec" ref={ref} onClick={onClick}>
      {children}
    </button>
  );
}
export function JellyRadio({ value, onChange }) {
  return (
    <div className="jelly" role="group" aria-label="Rental view">
      {[LayoutGrid, List].map((Icon, i) => (
        <button
          key={i}
          aria-label={i ? "List view" : "Grid view"}
          aria-pressed={value === i}
          onClick={() => onChange(i)}
        >
          <Icon size={17} />
          {i ? "List" : "Grid"}
        </button>
      ))}
    </div>
  );
}
// Transparent noise wipe on a single reused WebGL surface.
export function Transition({ route }) {
  const ref = useRef();
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = ref.current,
      gl = canvas.getContext("webgl", {
        alpha: true,
        premultipliedAlpha: false,
      });
    if (!gl) return;
    const prog = gl.createProgram();
    function attach(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(prog, shader);
      gl.deleteShader(shader);
    }
    attach(
      gl.VERTEX_SHADER,
      "attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}",
    );
    attach(
      gl.FRAGMENT_SHADER,
      `precision mediump float;
varying vec2 uv;uniform float t;
void main(){
float wave=sin(uv.y*6.+t*4.)*.08+sin(uv.y*13.-t*2.)*.022;
float edge=uv.x+.12*uv.y+wave-mix(-.25,1.48,t);
float alpha=smoothstep(-.09,.01,edge);
vec3 color=mix(vec3(.07,.21,.19),vec3(.94,.35,.15),1.-smoothstep(.0,.065,edge));
gl_FragColor=vec4(color,alpha);
}`,
    );
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return;
    }
    gl.useProgram(prog);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const pos = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    const time = gl.getUniformLocation(prog, "t");
    let frame, start;
    function draw(now) {
      start ??= now;
      const f = Math.min(1, (now - start) / 460);
      gl.uniform1f(time, f);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (f < 1) frame = requestAnimationFrame(draw);
      else canvas.hidden = true;
    }
    canvas.hidden = false;
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      canvas.hidden = true;
      gl.deleteBuffer(buffer);
      gl.deleteProgram(prog);
    };
  }, [route]);
  return (
    <canvas
      hidden
      aria-hidden="true"
      ref={ref}
      className="wipe"
      width="960"
      height="540"
    />
  );
}
