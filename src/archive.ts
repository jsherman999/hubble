import { type Point, type Target, distance, catalog } from "./catalog.ts";

const service = "https://alasky.cds.unistra.fr/hips-image-services/hips2fits";
export function cutout(p: Point, fov: number, size: number) {
  const query = new URLSearchParams({
    hips: "CDS/P/HST/color",
    width: String(size),
    height: String(size),
    fov: String(fov),
    projection: "TAN",
    coordsys: "icrs",
    ra: p.ra.toFixed(6),
    dec: p.dec.toFixed(6),
    format: "png",
  });
  return service + "?" + query;
}
async function request(url: string, signal: AbortSignal) {
  const r = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(24000)]),
  });
  if (!r.ok) throw Error("Archive unavailable");
  return r;
}
export async function lookup(
  name: string,
  signal: AbortSignal,
): Promise<Point | null> {
  const r = await request(
    "https://cds.unistra.fr/cgi-bin/nph-sesame/-oxp/SNV?" +
      encodeURIComponent(name),
    signal,
  );
  const doc = new DOMParser().parseFromString(await r.text(), "text/xml");
  const ra = doc.querySelector("jradeg")?.textContent,
    dec = doc.querySelector("jdedeg")?.textContent;
  if (!ra || !dec) return null;
  return { ra: Number(ra), dec: Number(dec) };
}
export function localMatch(p: Point) {
  return catalog.find((t) => distance(p, t) < 0.001);
}
export const fieldSource =
  "https://alasky.cds.unistra.fr/HST-hips/color/properties";
export function field(p: Point, name = "Sky position"): Target {
  return {
    ...p,
    name,
    kind: "Hubble archive",
    id: "HST",
    aliases: "",
    thumb: "",
    image: "",
    credit:
      "NASA/ESA Hubble Space Telescope, STScI. Color survey by CDS, CNRS/Université de Strasbourg (ODbL 1.0).",
    source: fieldSource,
  };
}
// Unobserved parts of the HST HiPS are transparent. Preserve the alpha mask,
// including for fields with only a small fragment of an exposure.
export async function getImage(
  p: Point,
  fov: number,
  size: number,
  signal: AbortSignal,
) {
  const r = await request(cutout(p, fov, size), signal);
  const blob = await r.blob();
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(bitmap, 0, 0);
  bitmap.close();
  const a = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  for (let i = 3; i < a.length; i += 4)
    if (a[i] > 20) return URL.createObjectURL(blob);
  return null;
}
// A larger HLA cone gives meaningful suggestions for empty fields.
export async function nearby(p: Point, signal: AbortSignal) {
  const url =
    "https://hla.stsci.edu/cgi-bin/hlaSIAP.cgi?POS=" +
    p.ra.toFixed(5) +
    "," +
    p.dec.toFixed(5) +
    "&SIZE=0.5&FORMAT=image/jpeg";
  const r = await request(url, signal);
  const table = new DOMParser().parseFromString(await r.text(), "text/xml");
  const keys = [...table.querySelectorAll("FIELD")].map((x) =>
    x.getAttribute("name"),
  );
  const records = [...table.querySelectorAll("TR")].flatMap((row) => {
    const cell = (key: string) => row.children[keys.indexOf(key)]?.textContent;
    const ra = cell("RA"),
      dec = cell("DEC");
    if (!ra || !dec) return [];
    const point = { ra: Number(ra), dec: Number(dec) };
    const delta = distance(p, point);
    return delta > 0.002 && delta < 0.5
      ? [{ ...point, name: cell("Target") || "HST field", delta }]
      : [];
  });
  return records.sort((a, b) => a.delta - b.delta)[0];
}
