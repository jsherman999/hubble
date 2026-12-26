import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import {
  catalog,
  coords,
  parsePoint,
  distance,
  filter,
} from "../src/catalog.ts";
import { cutout, localMatch } from "../src/archive.ts";

test("coordinate parsing and spherical distance across the RA seam", () => {
  assert.deepEqual(parsePoint(" 360° , −90° "), { ra: 0, dec: -90 });
  assert.deepEqual(parsePoint("23.46 30.66"), { ra: 23.46, dec: 30.66 });
  for (const bad of ["91", "  , ", "180,91", "361 0", "-1, 4", "M42", "1 2 3"])
    assert.equal(parsePoint(bad), null);
  assert.ok(
    Math.abs(distance({ ra: 359, dec: 0 }, { ra: 1, dec: 0 }) - 2) < 1e-9,
  );
  assert.ok(distance({ ra: 0, dec: 90 }, { ra: 120, dec: 90 }) < 1e-9);
  assert.deepEqual(coords({ ra: 359.99999, dec: -0.125 }), [
    "00h 00m 00s",
    "−00° 07′ 30″",
  ]);
});
test("featured matches, NASA credits and local files", () => {
  assert.equal(filter("Messier 1")[0].id, "M1");
  assert.equal(filter("ngc 5194")[0].id, "M51");
  assert.equal(filter("Eagle Nebula")[0].id, "M16");
  assert.equal(new Set(catalog.map((t) => t.id)).size, catalog.length);
  for (const t of catalog) {
    assert.equal(localMatch(t), t);
    assert.ok(t.credit && t.source.startsWith("https://science.nasa.gov/"));
    for (const key of ["thumb", "image"])
      assert.ok(existsSync("public/" + t[key]));
  }
});
test("archive requests preserve center and use HST color in ICRS with alpha", () => {
  const url = new URL(cutout({ ra: 41.8, dec: -55.1 }, 0.08, 512));
  const p = url.searchParams;
  assert.equal(p.get("hips"), "CDS/P/HST/color");
  assert.equal(p.get("coordsys"), "icrs");
  assert.equal(p.get("format"), "png");
  assert.equal(+p.get("ra"), 41.8);
  assert.equal(+p.get("dec"), -55.1);
  assert.equal(+p.get("width"), 512);
});
test("HST samples and OpenNGC coordinates are in range", () => {
  const data = readFileSync("public/fields.bin");
  const points = new Float32Array(
    data.buffer,
    data.byteOffset,
    data.length / 4,
  );
  assert.ok(points.length >= 80000 && points.length % 2 === 0);
  const valid = (ra, dec) => ra >= 0 && ra <= 360 && Math.abs(dec) <= 90;
  for (let i = 0; i < points.length; i += 2)
    assert.ok(valid(points[i], points[i + 1]));
  const names = JSON.parse(readFileSync("public/openngc.json"));
  assert.ok(
    names.length > 13000 && names.every((row) => valid(...row.slice(3))),
  );
  const m33 = names.find((row) => row[2] === "M33");
  assert.ok(
    Math.abs(m33[3] - 23.462) < 0.01 && Math.abs(m33[4] - 30.66) < 0.01,
  );
});
