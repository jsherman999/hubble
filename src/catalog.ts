export type Point = { ra: number; dec: number };
export type Target = Point & {
  name: string;
  id: string;
  kind: string;
  aliases: string;
  credit: string;
  source: string;
  image: string;
  thumb: string;
};
const heritage = "NASA, ESA and the Hubble Heritage Team (STScI/AURA)";
const rows: [string, string, string, string, number, number, string][] = [
  [
    "M51",
    "Whirlpool Galaxy",
    "Spiral galaxy",
    "NGC 5194",
    202.46958,
    47.19517,
    "NASA, ESA, S. Beckwith (STScI) and the Hubble Heritage Team (STScI/AURA)",
  ],
  [
    "M16",
    "Pillars of Creation",
    "Emission nebula",
    "Eagle Nebula NGC 6611",
    274.71966,
    -13.83944,
    heritage,
  ],
  [
    "M42",
    "Orion Nebula",
    "Emission nebula",
    "NGC 1976",
    83.82208,
    -5.39111,
    "NASA, ESA, M. Robberto (STScI/ESA) and the Hubble Space Telescope Orion Treasury Project Team",
  ],
  [
    "M104",
    "Sombrero Galaxy",
    "Spiral galaxy",
    "NGC 4594",
    189.99763,
    -11.62306,
    "NASA and the Hubble Heritage Team (STScI/AURA)",
  ],
  [
    "M1",
    "Crab Nebula",
    "Supernova remnant",
    "NGC 1952",
    83.63308,
    22.0145,
    "NASA, ESA, J. Hester and A. Loll (Arizona State University)",
  ],
  [
    "C11",
    "Bubble Nebula",
    "Emission nebula",
    "NGC 7635",
    350.20125,
    61.20167,
    heritage,
  ],
  [
    "M57",
    "Ring Nebula",
    "Planetary nebula",
    "NGC 6720",
    283.39625,
    33.02917,
    "NASA, ESA and the Hubble Heritage (STScI/AURA)–ESA/Hubble Collaboration",
  ],
  [
    "C69",
    "Butterfly Nebula",
    "Planetary nebula",
    "NGC 6302 Bug",
    258.43417,
    -37.10472,
    "NASA, ESA and the Hubble SM4 ERO Team",
  ],
  [
    "M31",
    "Andromeda Galaxy",
    "Spiral galaxy",
    "NGC 224",
    10.68471,
    41.26875,
    "NASA, ESA, J. Dalcanton, B.F. Williams and L.C. Johnson (University of Washington), the PHAT team and R. Gendler",
  ],
  [
    "M13",
    "Hercules Cluster",
    "Globular cluster",
    "NGC 6205",
    250.42183,
    36.45986,
    "ESA/Hubble and NASA",
  ],
  [
    "M81",
    "Bode’s Galaxy",
    "Spiral galaxy",
    "NGC 3031",
    148.88822,
    69.06529,
    heritage,
  ],
  [
    "M82",
    "Cigar Galaxy",
    "Starburst galaxy",
    "NGC 3034",
    148.96846,
    69.6797,
    heritage + ". Acknowledgment to J. Gallagher, M. Mountain and P. Puxley",
  ],
  [
    "C33",
    "Veil Nebula",
    "Supernova remnant",
    "Eastern Veil NGC 6992 Cygnus Loop",
    314.675,
    31.71667,
    "NASA, ESA and the Hubble Heritage (STScI/AURA)–ESA/Hubble Collaboration. Acknowledgment to J. Hester",
  ],
  [
    "C6",
    "Cat’s Eye Nebula",
    "Planetary nebula",
    "NGC 6543",
    269.63917,
    66.63317,
    "NASA, ESA, HEIC and the Hubble Heritage Team (STScI/AURA). Acknowledgment to R. Corradi and Z. Tsvetanov",
  ],
  [
    "M74",
    "Phantom Galaxy",
    "Spiral galaxy",
    "NGC 628",
    24.17404,
    15.78366,
    "ESA/Hubble and NASA, R. Chandar",
  ],
  [
    "M63",
    "Sunflower Galaxy",
    "Spiral galaxy",
    "NGC 5055",
    198.95554,
    42.02928,
    "ESA/Hubble and NASA",
  ],
  [
    "M45",
    "Pleiades",
    "Reflection nebula",
    "IC 349 Merope Seven Sisters",
    56.58167,
    23.93444,
    "NASA and the Hubble Heritage Team (STScI/AURA). Acknowledgment to George Herbig and Theodore Simon",
  ],
  [
    "M87",
    "Virgo A",
    "Elliptical galaxy",
    "NGC 4486",
    187.70593,
    12.39112,
    heritage + ". Acknowledgment to P. Cote and E. Baltz",
  ],
  [
    "M83",
    "Southern Pinwheel",
    "Spiral galaxy",
    "NGC 5236",
    204.25396,
    -29.86541,
    heritage + ". Acknowledgment to W. Blair and R. O’Connell",
  ],
  [
    "C30",
    "NGC 7331",
    "Spiral galaxy",
    "Deer Lick",
    339.26672,
    34.41553,
    "ESA/Hubble and NASA/D. Milisavljevic",
  ],
  [
    "C77",
    "Centaurus A",
    "Peculiar galaxy",
    "NGC 5128",
    201.36506,
    -43.01911,
    "NASA, ESA and the Hubble Heritage (STScI/AURA)–ESA/Hubble Collaboration. Acknowledgment to R. O’Connell and the WFC3 Scientific Oversight Committee",
  ],
  [
    "C39",
    "Eskimo Nebula",
    "Planetary nebula",
    "NGC 2392 Clown Face",
    112.29487,
    20.91181,
    "NASA, Andrew Fruchter and the ERO Team (Sylvia Baggett, Richard Hook, Zoltan Levay)",
  ],
  [
    "M17",
    "Omega Nebula",
    "Emission nebula",
    "Swan Nebula NGC 6618",
    275.1083,
    -16.17667,
    "NASA, ESA and A. Kraus. Processed by Gladys Kober (NASA/Catholic University of America)",
  ],
  [
    "M8",
    "Lagoon Nebula",
    "Emission nebula",
    "NGC 6523",
    270.925,
    -24.38,
    "NASA, ESA and M. Mutchler. Processed by Gladys Kober (NASA/Catholic University of America)",
  ],
];
export const catalog: Target[] = rows.map(
  ([id, name, kind, aliases, ra, dec, credit]) => {
    const book = id[0] === "M" ? "messier" : "caldwell",
      key = id.toLowerCase();
    const source =
      "https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-" +
      book +
      "-catalog/" +
      book +
      "-" +
      id.slice(1) +
      "/";
    return {
      name,
      id,
      kind,
      aliases,
      ra,
      dec,
      credit,
      source,
      image: "images/" + key + ".webp",
      thumb: "thumb/" + key + ".webp",
    };
  },
);
export const rad = Math.PI / 180;
export const wrap = (a: number) => ((a % 360) + 360) % 360;
export const clamp = (x: number, a: number, b: number) =>
  Math.max(a, Math.min(x, b));
export function distance(a: Point, b: Point) {
  const h =
    Math.sin(((a.dec - b.dec) * rad) / 2) ** 2 +
    Math.cos(a.dec * rad) *
      Math.cos(b.dec * rad) *
      Math.sin(((a.ra - b.ra) * rad) / 2) ** 2;
  return (2 * Math.asin(Math.sqrt(clamp(h, 0, 1)))) / rad;
}
const pad = (v: number) => String(v).padStart(2, "0");
function sexagesimal(total: number, units: string) {
  const sec = Math.round(Math.abs(total) * 3600);
  return (
    pad(Math.floor(sec / 3600)) +
    units[0] +
    " " +
    pad(Math.floor(sec / 60) % 60) +
    units[1] +
    " " +
    pad(sec % 60) +
    units[2]
  );
}
export function coords(p: Point) {
  return [
    sexagesimal(((p.ra / 15 + 1 / 7200) % 24) - 1 / 7200, "hms"),
    (p.dec < 0 ? "−" : "+") + sexagesimal(p.dec, "°′″"),
  ];
}
export function parsePoint(query: string): Point | null {
  const decimal = query
    .trim()
    .replaceAll("−", "-")
    .replaceAll("°", "")
    .split(/\s*,\s*|\s+/);
  if (
    decimal.length !== 2 ||
    decimal.some((x) => !/^[-+]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(x))
  )
    return null;
  const [ra, dec] = decimal.map(Number);
  return ra >= 0 && ra <= 360 && Math.abs(dec) <= 90
    ? { ra: ra % 360, dec }
    : null;
}
export function filter(query: string) {
  const clean = (s: string) =>
    s
      .toLowerCase()
      .replace(/messier/g, "m")
      .replace(/caldwell/g, "c")
      .replace(/[^a-z0-9]/g, "");
  const key = clean(query);
  return catalog
    .filter((t) =>
      [t.name, t.id, t.kind, t.aliases].some((s) => clean(s).includes(key)),
    )
    .sort((a, b) => Number(clean(b.id) === key) - Number(clean(a.id) === key));
}
