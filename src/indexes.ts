import { distance, type Point } from "./catalog";
import { field } from "./archive";

// One observed coordinate per sampled HEALPix region (see README).
export const fields: Point[] = [];
export const loaded = fetch("fields.bin")
  .then((r) => r.arrayBuffer())
  .then((buf) => {
    const xy = new Float32Array(buf);
    for (let i = 0; i < xy.length; i += 2)
      fields.push({ ra: xy[i], dec: xy[i + 1] });
  })
  .catch(() => {});
export function nearest(p: Point) {
  let best = Infinity,
    closest: Point | undefined;
  for (const f of fields) {
    if (Math.abs(p.dec - f.dec) > best) continue;
    const delta = distance(p, f);
    if (delta < best) {
      closest = f;
      best = delta;
    }
  }
  if (closest) return { ...closest, name: "Hubble field", delta: best };
}

type Row = [string, string, string, number, number];
const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/messier/g, "m")
    .replace(/[^a-z0-9]/g, "");
let names: Row[] = [];
export const namesReady = fetch("openngc.json")
  .then((r) => r.json())
  .then((data) => {
    names = data;
  })
  .catch(() => {});
export function searchNames(q: string) {
  const key = normalize(q);
  if (key.length < 2) return [];
  const found = names.flatMap(([id, common, m, ra, dec]) => {
    const aliases = [m, id, ...common.split(",")].map(normalize);
    const rank = aliases.includes(key)
      ? 0
      : aliases.some((s) => s.startsWith(key))
        ? 1
        : aliases.some((s) => s.includes(key))
          ? 2
          : 3;
    return rank === 3 ? [] : [{ rank, id, common, m, ra, dec }];
  });
  return found
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 12)
    .map((row) => ({
      name: row.common.split(",")[0] || row.m || row.id,
      label:
        [row.m, row.id].filter(Boolean).join(" · ") +
        " · Check Hubble coverage",
      target: field(row, row.common.split(",")[0] || row.m || row.id),
      exact: !row.rank,
    }));
}
