import { fields, loaded } from "./indexes";
import { field } from "./archive";
import { catalog, clamp, wrap, type Point, type Target } from "./catalog.ts";

type MapData = {
  stars: [number, number, number][];
  lines: [number, number][][];
};
export function skymap(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!;
  const center: Point = { ra: 180, dec: 0 };
  let target: Target = catalog[0],
    data: MapData | undefined;
  let zoom = 1,
    w = 0,
    h = 0,
    scale = 1,
    cx = 0,
    cy = 0;
  let hits: { x: number; y: number; t: Target }[] = [];
  let loading = false;
  let dots: number[] = [];
  loaded.then(draw);
  function xOf(ra: number) {
    return cx + (wrap(center.ra - ra + 180) - 180) * scale;
  }
  function yOf(dec: number) {
    return cy + (center.dec - dec) * scale;
  }
  function draw() {
    if (!canvas.clientWidth) return;
    if (!loading) {
      loading = true;
      fetch("skymap.json")
        .then((r) => r.json())
        .then((d) => {
          data = d;
          draw();
        })
        .catch(() => {
          loading = false;
        });
    }
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    const side = document.getElementById("target")!.getBoundingClientRect();
    const mobile = side.width > w * 0.6;
    cx = (mobile ? w : side.left) / 2;
    const header = document
      .querySelector("header")!
      .getBoundingClientRect().bottom;
    cy = ((mobile ? side.top : h) + header - 30) / 2;
    scale = Math.max(cx / 180, (cy - header) / 90) * zoom;
    center.dec = clamp(
      center.dec,
      -Math.max(0, 90 - (cy - header - 25) / scale),
      Math.max(0, 90 - (cy - header - 25) / scale),
    );
    const dpr = Math.min(2, devicePixelRatio);
    if (
      canvas.width !== Math.round(w * dpr) ||
      canvas.height !== Math.round(h * dpr)
    ) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.font = "11px IBM Plex Mono";
    const step = zoom < 2 ? 30 : zoom < 6 ? 15 : zoom < 16 ? 5 : 1;
    hits = [];
    dots = [];
    for (let offset = -360 * scale; offset < w; offset += 360 * scale) {
      if (cx + offset + 180 * scale < 0) continue;
      ctx.save();
      ctx.translate(offset, 0);
      ctx.fillStyle = "#7589a7";
      ctx.strokeStyle = "#192434";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < 360; i += step) {
        const x = xOf(i);
        ctx.moveTo(x, yOf(-90));
        ctx.lineTo(x, yOf(90));
        ctx.fillText(i + "°", x + 4, header + 29);
      }
      for (let i = -90; i <= 90; i += step) {
        const y = yOf(i);
        ctx.moveTo(cx - 180 * scale, y);
        ctx.lineTo(cx + 180 * scale, y);
        if (offset === 0) ctx.fillText((i > 0 ? "+" : "") + i + "°", 16, y - 6);
      }
      ctx.stroke();
      if (data) {
        ctx.strokeStyle = "#29415d";
        ctx.beginPath();
        for (const line of data.lines) {
          for (let i = 1; i < line.length; i++) {
            const [a, b] = line[i - 1],
              [x, y] = line[i];
            const dx = (wrap(a - x + 180) - 180) * scale;
            ctx.moveTo(xOf(a), yOf(b));
            ctx.lineTo(xOf(a) + dx, yOf(y));
            if (Math.abs(xOf(x) - xOf(a)) > 180 * scale) {
              ctx.moveTo(xOf(x), yOf(y));
              ctx.lineTo(xOf(x) - dx, yOf(b));
            }
          }
        }
        ctx.stroke();
        for (const [ra, dec, mag] of data.stars) {
          const x = xOf(ra),
            y = yOf(dec);
          if (x + offset < 0 || x + offset > w || y < 0 || y > h) continue;
          ctx.fillStyle = mag < 3 ? "#f8f8ff" : mag < 5 ? "#ccdef4" : "#8499b8";
          ctx.beginPath();
          ctx.arc(x, y, Math.max(0.55, 2.35 - mag * 0.31), 0, 2 * Math.PI);
          ctx.fill();
        }
      }
      if (
        document.getElementById("coverage")?.getAttribute("aria-pressed") ===
        "true"
      ) {
        const r = clamp(zoom * 0.37, 0.82, 3.5);
        ctx.fillStyle = zoom < 4 ? "#45dcdf87" : "#45dcdfed";
        for (let i = 0; i < fields.length; i++) {
          const f = fields[i],
            y = yOf(f.dec);
          if (y < 0 || y > h) continue;
          const x = xOf(f.ra);
          if (x + offset < 0 || x + offset > w) continue;
          dots.push(x + offset, y, i);
          ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
        }
      }
      const labels: number[][] = [];
      ctx.font = "500 12px Inter Variable";
      for (const t of [
        ...catalog.filter((item) => item !== target),
        target,
      ].reverse()) {
        const x = xOf(t.ra),
          y = yOf(t.dec);
        if (x + offset < -150 || x + offset > w || y < 0 || y > h) continue;
        hits.push({ x: x + offset, y, t });
        const selected = t === target;
        ctx.fillStyle = selected ? "#69ffce" : "#80c3ff";
        ctx.strokeStyle = ctx.fillStyle;
        ctx.beginPath();
        ctx.arc(x, y, selected ? 11 : 6, 0, 2 * Math.PI);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, 2.4, 0, 2 * Math.PI);
        ctx.fill();
        if (
          selected ||
          !labels.some(
            ([a, b]) => Math.abs(x - a) < 127 && Math.abs(y - b) < 21,
          )
        ) {
          ctx.lineWidth = 3;
          ctx.strokeStyle = "#050912";
          ctx.strokeText(t.name, x + 14, y + 4);
          ctx.fillText(t.name, x + 14, y + 4);
          ctx.lineWidth = 1;
          labels.push([x, y]);
        }
      }
      ctx.restore();
    }
  }
  new ResizeObserver(draw).observe(canvas);
  return {
    draw,
    move(dx: number, dy: number) {
      center.ra = wrap(center.ra + dx / scale);
      center.dec = clamp(center.dec + dy / scale, -90, 90);
      draw();
    },
    position(x: number, y: number) {
      return {
        ra: wrap(center.ra + (cx - x) / scale),
        dec: clamp(center.dec + (cy - y) / scale, -90, 90),
      };
    },
    hit(x: number, y: number) {
      const featured = hits
        .filter((p) => Math.hypot(x - p.x, y - p.y) < 12)
        .sort(
          (a, b) => Math.hypot(x - a.x, y - a.y) - Math.hypot(x - b.x, y - b.y),
        )[0]?.t;
      if (featured) return featured;
      let best = 49,
        matched;
      for (let i = 0; i < dots.length; i += 3) {
        const dist = (dots[i] - x) ** 2 + (dots[i + 1] - y) ** 2;
        if (dist < best) {
          matched = fields[dots[i + 2]];
          best = dist;
        }
      }
      if (matched) return field(matched, "Hubble field");
    },
    select(t: Target) {
      target = t;
      center.ra = t.ra;
      center.dec = t.dec;
      draw();
    },
    scale(n: number, x = 0, y = 0) {
      if (x && scale) {
        const k = (1 - zoom / n) / scale;
        center.ra = wrap(center.ra - (x - cx) * k);
        center.dec = clamp(center.dec - (y - cy) * k, -90, 90);
      }
      zoom = n;
      draw();
    },
  };
}
