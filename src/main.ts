import "./style.css";
import { nearest, searchNames, namesReady } from "./indexes";
import {
  createIcons,
  Orbit,
  Globe,
  Scan,
  Search,
  CircleHelp,
  Maximize,
  Mountain,
  Gauge,
  Timer,
  Info,
  Mouse,
  Minus,
  Plus,
  RotateCcw,
  LayoutGrid,
  ChevronLeft,
  ChevronRight,
  X,
  ArrowRight,
  EyeOff,
} from "lucide";
import {
  catalog,
  coords,
  distance,
  filter,
  parsePoint,
  clamp,
  type Point,
  type Target,
} from "./catalog.ts";
import { field, localMatch, lookup, getImage, nearby } from "./archive.ts";
import { skymap } from "./map.ts";
import type { orbit } from "./orbit.ts";

const $ = <T extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<T>(s)!;
const all = (s: string) => document.querySelectorAll<HTMLElement>(s);
const button = (s: string) => $<HTMLButtonElement>(s);
const text = (s: string, str: string) => ($(s).textContent = str);
const img = $<HTMLImageElement>("#photo");
const thumb = $<HTMLImageElement>("#preview img");
const finder = $<HTMLDialogElement>("#finder");
const details = $<HTMLDialogElement>("#details");
const query = $<HTMLInputElement>("#query");
const map = skymap($("#chart"));
$("#coverage").onclick = () => {
  const btn = $("#coverage");
  btn.setAttribute(
    "aria-pressed",
    String(btn.getAttribute("aria-pressed") !== "true"),
  );
  map.draw();
};
const zoom = { orbit: 1, map: 1, scope: 1 };
const ranges = { orbit: [0.55, 2.8], map: [1, 80], scope: [1, 10] };
const pan = { x: 0, y: 0 };
let scene: Awaited<ReturnType<typeof orbit>> | undefined;
let view: keyof typeof zoom = "orbit";
let target = catalog[0];
let abort = new AbortController();
let slewTimer = 0;
let remoteUrl = "";
let message = "",
  action = "",
  onAction = () => {};
createIcons({
  icons: {
    Orbit,
    Globe,
    Scan,
    Search,
    CircleHelp,
    Maximize,
    Mountain,
    Gauge,
    Timer,
    Info,
    Mouse,
    Minus,
    Plus,
    RotateCcw,
    LayoutGrid,
    ChevronLeft,
    ChevronRight,
    X,
    ArrowRight,
    EyeOff,
  },
});
import("./orbit.ts")
  .then((m) => m.orbit($("#orbit"), $("#focus")))
  .then((r) => {
    scene = r;
    $("#orbit").classList.add("ready");
    scene.scale(zoom.orbit);
    if (target !== catalog[0]) scene.slew(target);
  })
  .catch(() => {
    $("#orbit").classList.add("static");
    text("#hint span", "Static orbit view");
  });

function transform() {
  const z = zoom.scope;
  if (img.naturalWidth) {
    const k = Math.min(
      img.width / img.naturalWidth,
      img.height / img.naturalHeight,
    );
    const dx = Math.max(0, (img.naturalWidth * k * z - img.width) / 2);
    const dy = Math.max(0, (img.naturalHeight * k * z - img.height) / 2);
    pan.x = clamp(pan.x, -dx, dx);
    pan.y = clamp(pan.y, -dy, dy);
  }
  img.style.transform =
    "translate(" + pan.x + "px," + pan.y + "px) scale(" + z + ")";
}
img.onload = transform;
window.addEventListener("resize", transform);
function setZoom(value: number, x = 0, y = 0) {
  const [min, max] = ranges[view],
    before = zoom[view];
  const z = (zoom[view] = clamp(value, min, max));
  text("#factor", z.toFixed(z >= 10 ? 0 : 1) + "×");
  button("#minus").disabled = z <= min;
  button("#plus").disabled = z >= max;
  if (view === "orbit") {
    scene?.scale(z);
    $("#orbit").style.setProperty("--scale", String(z));
  } else if (view === "map") {
    map.scale(z, x, y);
  } else {
    pan.x = ((pan.x - x) * z) / before + x;
    pan.y = ((pan.y - y) * z) / before + y;
    transform();
    text("#hint span", z > 1 ? "Drag to pan" : "Scroll to zoom");
  }
}
function mode(next: typeof view) {
  view = next;
  document.body.classList.remove("clean");
  document.body.dataset.view = view;
  all("[data-mode]").forEach((el) =>
    el.setAttribute("aria-pressed", String(el.dataset.mode === view)),
  );
  all(".scene").forEach((el) => (el.hidden = el.id !== view));
  text(
    "#hint span",
    view === "orbit"
      ? $("#orbit").classList.contains("static")
        ? "Static orbit view"
        : "Drag to rotate"
      : "Drag to pan",
  );
  setZoom(zoom[view]);
}
all("[data-mode]").forEach(
  (el) => (el.onclick = () => mode(el.dataset.mode as typeof view)),
);
$("#preview").onclick = $("#observe").onclick = () => mode("scope");
$("#minus").onclick = () => setZoom(zoom[view] / 1.35);
$("#plus").onclick = () => setZoom(zoom[view] * 1.35);
$("#reset").onclick = () => {
  if (view === "orbit") scene?.reset();
  if (view === "map") map.select(target);
  setZoom(1);
};
$("#clean").onclick = () => {
  document.body.classList.toggle("clean");
  transform();
};
if (!document.fullscreenEnabled) $("#fullscreen").hidden = true;
$("#fullscreen").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();

function locked(status: string, cls = "") {
  text("#lock span", status);
  $("#lock").className = "eyebrow " + cls;
}
function showMessage() {
  for (const s of ["#image-state", "#notice"]) {
    const el = $(s);
    el.hidden = !message;
    el.textContent = message;
    if (action) {
      const btn = document.createElement("button");
      btn.className = "primary";
      btn.textContent = action;
      btn.onclick = onAction;
      el.append(btn);
    }
  }
}
function display() {
  $("#observe").hidden = $("#preview").hidden = img.hidden = !target.thumb;
  if (target.thumb) {
    thumb.src = target.thumb;
    thumb.alt = target.name;
    img.alt = target.name;
    img.src = target.image || target.thumb;
  } else {
    img.removeAttribute("src");
    thumb.removeAttribute("src");
  }
  text("#name", target.name);
  text("#object", target.name);
  text("#subtitle", target.id + "  ·  " + target.kind);
  text(
    "#source-label",
    target.id === "HST"
      ? "HST  /  CDS color survey"
      : "Hubble  /  " + target.id,
  );
  const [ra, dec] = coords(target);
  text("#ra", ra);
  text("#dec", dec);
  text("#position", "RA " + ra + "   ·   DEC " + dec);
  showMessage();
  transform();
}
async function choose(t: Target, initial = false) {
  abort.abort();
  abort = new AbortController();
  const { signal } = abort;
  if (remoteUrl && !initial) {
    URL.revokeObjectURL(remoteUrl);
    remoteUrl = "";
  }
  clearTimeout(slewTimer);
  const last = target;
  target = t;
  message = action = "";
  zoom.scope = 1;
  pan.x = pan.y = 0;
  display();
  map.select(t);
  setZoom(zoom[view]);
  if (!initial) scene?.slew(t);
  all(".tile").forEach((el) =>
    el.setAttribute("aria-pressed", String(el.dataset.id === t.id)),
  );
  const tile = $(".tile[aria-pressed=true]");
  if (tile)
    tile.scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: initial ? "instant" : "smooth",
    });
  if (t.thumb) {
    if (
      !initial &&
      last !== t &&
      view === "orbit" &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      locked("Slewing", "busy");
      slewTimer = window.setTimeout(() => locked("Target locked"), 2100);
    } else locked("Target locked");
    return;
  }
  locked("Searching Hubble", "busy");
  message = "Checking Hubble coverage…";
  showMessage();
  try {
    // Try a small field first, then a wider one before suggesting other positions.
    let fov = 0.08;
    let url = await getImage(t, fov, 512, signal);
    if (!url) {
      fov = 0.22;
      url = await getImage(t, fov, 512, signal);
    }
    if (signal.aborted) {
      if (url) URL.revokeObjectURL(url);
      return;
    }
    if (url) {
      remoteUrl = url;
      message = "";
      t.kind = "Hubble field · " + (fov * 60).toFixed(1) + "′";
      t.thumb = t.image = url;
      locked("Target locked");
      display();
      try {
        const hi = await getImage(t, fov, 1536, signal);
        if (hi && !signal.aborted) {
          t.thumb = t.image = remoteUrl = hi;
          display();
          URL.revokeObjectURL(url);
        } else if (hi) URL.revokeObjectURL(hi);
      } catch {
        /* Keep the valid smaller field if the larger request times out. */
      }
    } else {
      locked("No coverage", "empty");
      message =
        "No Hubble survey image in this 13.2′ field. Checking nearby observations…";
      showMessage();
      const near = nearest(t) ?? (await nearby(t, signal).catch(() => null));
      if (signal.aborted) return;
      message =
        "No Hubble survey image in this 13.2′ field. Try a nearby pointing or a featured target.";
      const closest = [...catalog].sort(
        (a, b) => distance(a, t) - distance(b, t),
      )[0];
      const alt = near ? field(near, near.name) : closest;
      action = near
        ? "Try HST field " + (60 * near.delta).toFixed(1) + "′ away"
        : "Nearest featured · " +
          closest.name +
          " (" +
          distance(t, closest).toFixed(1) +
          "°)";
      onAction = () => choose(alt);
      showMessage();
    }
  } catch {
    if (signal.aborted) return;
    locked("Archive unavailable", "empty");
    message =
      "Could not reach the CDS Hubble survey. Featured targets are still available.";
    action = "Retry archive";
    onAction = () => choose(t);
    showMessage();
  }
}
function point(p: Point, name?: string) {
  choose(localMatch(p) || field(p, name));
}

const strip = $("#targets");
catalog.forEach((t) => {
  const tile = document.createElement("button");
  tile.className = "tile";
  tile.dataset.id = t.id;
  tile.innerHTML =
    '<img alt="" draggable="false" src="' +
    t.thumb +
    '"><span>' +
    t.name +
    "</span>";
  tile.onclick = () => choose(t);
  strip.append(tile);
});
function arrows() {
  button("#prev").disabled = strip.scrollLeft < 2;
  button("#next").disabled =
    strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 2;
}
strip.onscroll = arrows;
new ResizeObserver(arrows).observe(strip);
for (const [id, dir] of [
  ["prev", -1],
  ["next", 1],
] as const)
  $("#" + id).onclick = () =>
    strip.scrollBy({
      left: dir * strip.clientWidth * 0.85,
      behavior: "smooth",
    });

const pointers = new Map<number, { x: number; y: number }>();
let travel = 0;
function spread() {
  const [a, b] = [...pointers.values()];
  return Math.hypot(a.x - b.x, a.y - b.y);
}
for (const el of all(".scene")) {
  el.onpointerdown = (e) => {
    if ((e.target as HTMLElement).closest("button") || e.button !== 0) return;
    el.setPointerCapture(e.pointerId);
    travel = pointers.size ? 10 : 0;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  el.onpointermove = (e) => {
    const { clientX: x, clientY: y } = e;
    if (view === "map" && !pointers.size) {
      const p = map.position(x, y);
      text(
        "#pointer",
        "RA " + p.ra.toFixed(3) + "°   DEC " + p.dec.toFixed(3) + "°",
      );
      el.style.cursor = map.hit(x, y) ? "pointer" : "crosshair";
    }
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const prior = pointers.size === 2 ? spread() : 0;
    pointers.set(e.pointerId, { x, y });
    if (prior) {
      setZoom((zoom[view] * spread()) / prior);
      return;
    }
    const dx = x - p.x,
      dy = y - p.y;
    travel += Math.hypot(dx, dy);
    if (view === "orbit") scene?.move(dx, dy);
    if (view === "map") map.move(dx, dy);
    if (view === "scope") {
      pan.x += dx;
      pan.y += dy;
      transform();
    }
  };
  el.onpointerup = (e) => {
    if (!pointers.delete(e.pointerId) || travel > 5 || view !== "map") return;
    const hit = map.hit(e.clientX, e.clientY);
    if (hit) choose(hit);
    else point(map.position(e.clientX, e.clientY));
  };
  el.onpointercancel = (e) => pointers.delete(e.pointerId);
  el.onwheel = (e) => {
    e.preventDefault();
    const rect = el.getBoundingClientRect();
    const x = view === "map" ? 0 : rect.width / 2;
    setZoom(
      zoom[view] * Math.exp(-clamp(e.deltaY, -160, 160) * 0.002),
      e.clientX - x,
      e.clientY - (view === "map" ? 0 : rect.height / 2),
    );
  };
  el.ondblclick = (e) => {
    if (view === "scope" && !(e.target as HTMLElement).closest("button"))
      setZoom(
        zoom.scope > 1 ? 1 : 2,
        e.clientX - el.clientWidth / 2,
        e.clientY - el.clientHeight / 2,
      );
  };
}

let resolver = new AbortController();
const matches = $("#matches");
function results() {
  resolver.abort();
  matches.replaceChildren();
  const key = query.value.trim(),
    p = parsePoint(key);
  const items = p ? [] : filter(key);
  for (const t of items) {
    const el = document.createElement("button");
    el.className = "result";
    el.innerHTML =
      '<img alt="" src="' +
      t.thumb +
      '"><span>' +
      t.name +
      "<small>" +
      t.id +
      " · " +
      t.kind +
      "</small></span>›";
    el.onclick = () => {
      finder.close();
      choose(t);
    };
    matches.append(el);
  }
  if (!p && key && !/^[+\-.,0-9 ]+$/.test(key)) {
    const other = searchNames(key).filter(
      (entry) => !catalog.some((t) => distance(t, entry.target) < 0.002),
    );
    for (const entry of other) {
      const el = document.createElement("button");
      el.className = "result indexed";
      const name = document.createElement("span");
      name.textContent = entry.name;
      const label = document.createElement("small");
      label.textContent = entry.label;
      name.append(label);
      el.append(name, "›");
      el.onclick = () => {
        finder.close();
        point(entry.target, entry.name);
      };
      if (
        entry.exact &&
        !items.some((t) => t.id.toLowerCase() === key.toLowerCase())
      )
        matches.prepend(el);
      else matches.append(el);
    }
  }
  if (p || !matches.childElementCount) {
    const el = document.createElement("button");
    el.className = "primary";
    el.textContent = p
      ? "Point to " + p.ra.toFixed(5) + "°, " + p.dec.toFixed(5) + "°"
      : "Look up name with CDS";
    if (!p && /^[\s.,+\-−°0-9]+$/.test(key)) {
      matches.textContent = "RA must be 0° to 360° and Dec −90° to +90°.";
      return;
    }
    el.onclick = async () => {
      if (p) {
        finder.close();
        point(p);
        return;
      }
      resolver = new AbortController();
      const { signal } = resolver;
      el.textContent = "Looking up target…";
      el.disabled = true;
      try {
        const pos = await lookup(key, signal);
        if (signal.aborted) return;
        if (pos) {
          finder.close();
          point(pos, key);
        } else
          matches.textContent =
            "No match found. Try a catalog ID or coordinates.";
      } catch {
        if (!signal.aborted)
          matches.textContent =
            "Name lookup unavailable. Enter coordinates or select a featured target.";
      }
    };
    matches.append(el);
  }
  matches.scrollTop = 0;
}
$("#search").onclick = $("#browse").onclick = () => {
  query.value = "";
  results();
  finder.showModal();
  query.focus();
};
namesReady.then(() => {
  if (finder.open) results();
});
finder.onclose = () => resolver.abort();
query.oninput = results;
$("#find").onsubmit = (e) => {
  e.preventDefault();
  matches.querySelector("button")?.click();
};
$("#sample").onclick = () => {
  query.value = $("#sample").textContent!;
  results();
  query.focus();
};
all("dialog").forEach(
  (d) =>
    (d.onclick = (e) => {
      if ((e.target as HTMLElement).closest(".close") || e.target === d)
        (d as HTMLDialogElement).close();
    }),
);
all(".about").forEach(
  (b) =>
    (b.onclick = () => {
      text("#heading", target.name);
      const body = $("#detail-body");
      body.innerHTML =
        '<p id="description"></p><p id="degrees"></p><p id="credit"></p><p id="method"></p><a target="_blank" rel="noopener"></a>';
      if (target.image) {
        const pic = new Image();
        pic.src = target.image;
        pic.alt = target.name;
        body.prepend(pic);
      }
      const remote = target.id === "HST";
      text(
        "#description",
        target.id + " · " + target.kind + " · " + target.aliases,
      );
      text(
        "#degrees",
        "RA " +
          target.ra.toFixed(5) +
          "°   /   Dec " +
          target.dec.toFixed(5) +
          "°   (J2000)",
      );
      text("#credit", target.credit);
      text(
        "#method",
        remote
          ? "The survey combines available Hubble filters. Black gaps may have no data. The requested coordinates are at the center."
          : "This is a processed Hubble image. Coordinates identify the subject. The photograph may show a detail or mosaic of the surrounding region.",
      );
      const link = $<HTMLAnchorElement>("#detail-body a");
      link.href = target.source;
      link.textContent = remote
        ? "CDS HST survey details ↗"
        : "View on NASA Science ↗";
      details.showModal();
    }),
);
$("#help").onclick = () => {
  text("#heading", "Exploring with Hubble");
  $("#detail-body").innerHTML = `
    <p><strong>Orbit</strong> · Drag to rotate around Hubble. Scroll, pinch or use + and − to zoom. The orbit and pointing motion are simulated. This app uses archival images and has no connection to spacecraft controls.</p>
    <p><strong>Sky map</strong> · Drag to pan, zoom for precision and select any position. Blue circles mark featured objects. Use Find target (/) to enter a name or decimal RA and Dec in degrees.</p>
    <p><strong>Telescope</strong> · Zoom and drag to inspect the image. Double-click to zoom or reset. Use the eye to hide controls and Escape to restore them.</p>
    <p><strong>Coverage</strong> · Hubble observed small patches of sky. Featured pictures are NASA releases. Other pointings request a 4.8′ or 13.2′ field from the CDS Hubble survey. Turn on Hubble fields to see sampled pointings in cyan. Empty fields link to nearby pointings.</p>
    <p>Images by NASA/ESA and collaborators. Select ⓘ for individual credits. Orbit model adapted from NASA. Earth and stars by Solar System Scope. Chart data from D3-Celestial. <a target="_blank" rel="noopener" href="https://github.com/jsherman999/hubble#data-and-credits">Sources and licenses ↗</a></p>`;
  details.showModal();
};
window.onkeydown = (e) => {
  if (finder.open || details.open || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") document.body.classList.remove("clean");
  if (e.key === "/") {
    e.preventDefault();
    $("#search").click();
  }
  if (e.key === "+" || e.key === "=") $("#plus").click();
  if (e.key === "-") $("#minus").click();
  if (e.key === "0") $("#reset").click();
};
choose(target, true);
