import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

function cells() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#d3bf99";
  ctx.fillRect(0, 0, 1024, 512);
  for (let x = 0; x < 64; x++)
    for (let y = 0; y < 32; y++) {
      const tone = Math.sin(x * 31 + y * 59) * 8;
      ctx.fillStyle = `rgb(${17 + tone},${36 + tone},${77 + tone})`;
      ctx.fillRect(x * 16, y * 16, 15.6, 15.5);
      ctx.fillStyle = "#7082a6";
      ctx.fillRect(x * 16, y * 16 + 8, 16, 0.52);
    }
  ctx.fillStyle = "#bdaf91";
  for (let x = 0; x <= 8; x++) ctx.fillRect(x * 128 - 2, 0, 4, 512);
  for (let y = 0; y <= 4; y++) ctx.fillRect(0, y * 128 - 1, 1024, 3);
  const tex = new T.CanvasTexture(canvas);
  tex.anisotropy = 8;
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}
export async function spacecraft() {
  const gltf = await new GLTFLoader().loadAsync("hubble.glb");
  const root = new T.Group();
  const gray = new T.MeshStandardMaterial({
    color: 0xc9c9c7,
    metalness: 0.57,
    roughness: 0.42,
  });
  const gold = new T.MeshStandardMaterial({
    color: 0xe0a64c,
    metalness: 0.54,
    roughness: 0.33,
  });
  const white = new T.MeshStandardMaterial({
    color: 0xf8f8ff,
    metalness: 0.23,
    roughness: 0.45,
  });
  const black = new T.MeshStandardMaterial({
    color: 0x101016,
    roughness: 0.85,
  });
  const blue = new T.MeshStandardMaterial({
    map: cells(),
    metalness: 0.18,
    roughness: 0.44,
  });
  const frame = new T.Group();
  root.add(frame);
  frame.position.z = -253;
  // Retain NASA's bus, instrument bays, thermal insulation and barrel.
  // Replace the closed cap and original flexible solar arrays.
  const parts: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = [];
  gltf.scene.traverse((obj) => {
    if (obj instanceof T.Mesh) parts.push(obj);
  });
  for (const part of parts) {
    const m = part.material;
    if (m.name === "hbltel_3") continue;
    const g = part.geometry,
      a = g.attributes.position,
      index = g.index!;
    const keep: number[] = [];
    for (let i = 0; i < index.count; i += 3) {
      const j = index.getX(i),
        x = a.getX(j),
        y = a.getY(j),
        z = a.getZ(j);
      if (Math.abs(z - 232) < 8 && (Math.abs(x) > 90 || Math.abs(y) > 99))
        continue;
      if (z > 515 && [0, 1, 2].every((k) => a.getZ(index.getX(i + k)) > 515))
        continue;
      keep.push(j, index.getX(i + 1), index.getX(i + 2));
    }
    g.setIndex(keep);
    m.color.setScalar(1.6);
    m.metalness = 0.59;
    m.roughness = 0.245;
    if (m.map) {
      m.map.anisotropy = 8;
      m.bumpMap = m.map;
      m.bumpScale = 2.55;
    }
    frame.add(part);
  }
  function mesh(
    parent: T.Group,
    geo: T.BufferGeometry,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
  ) {
    const item = new T.Mesh(geo, mat);
    item.position.set(x, y, z);
    parent.add(item);
    return item;
  }
  function disk(
    parent: T.Group,
    r: number,
    h: number,
    mat: T.Material,
    z: number,
  ) {
    const m = mesh(parent, new T.CylinderGeometry(r, r, h, 80), mat, 0, 0, z);
    m.rotation.x = Math.PI / 2;
    return m;
  }
  function ring(
    parent: T.Group,
    r: number,
    t: number,
    mat: T.Material,
    z: number,
  ) {
    return mesh(parent, new T.TorusGeometry(r, t, 8, 96), mat, 0, 0, z);
  }
  function box(
    parent: T.Group,
    dims: number[],
    mat: T.Material,
    x: number,
    y: number,
    z: number,
  ) {
    return mesh(parent, new T.BoxGeometry(...dims), mat, x, y, z);
  }
  // Baffles and annular rings inside the aperture
  disk(frame, 57, 2, black, 513);
  for (let r = 32; r < 52; r += 4) ring(frame, r, 0.7, black, 515);
  disk(frame, 31, 2, new T.MeshBasicMaterial({ color: 0x05070d }), 515);
  const alloy = new T.MeshStandardMaterial({
    color: 0xfefbff,
    roughness: 0.32,
    metalness: 0.45,
  });
  const graphite = new T.MeshStandardMaterial({
    color: 0x353c4a,
    roughness: 0.35,
    metalness: 0.5,
  });
  // Rear equipment compartment, latches, rails and access panels
  for (let j = 0; j < 18; j++) {
    const bay = new T.Group();
    bay.rotation.z = (Math.PI * 2 * j) / 18;
    frame.add(bay);
    box(bay, [0.9, 2.2, 117], alloy, 0, 83, 62);
    box(bay, [4, 3, 5], gold, 0, 84, 14);
    if (j % 3 !== 0) box(bay, [5, 4, 12], graphite, 12, 82, 104);
    if (j % 2 === 0) {
      box(bay, [13, 3, 7], alloy, 12, 83, 131);
      box(bay, [14, 4, 2], gold, 12, 83, 129);
    }
    if (j % 3 === 0) {
      box(bay, [1.3, 2, 223], alloy, 0, 58, 393);
      for (let k = 0; k < 6; k++)
        box(bay, [2.8, 3, 5], gold, 0, 58, 288 + k * 43);
    }
  }
  for (const z of [5, 18, 64, 116, 125]) ring(frame, 83, 1, gray, z);
  ring(frame, 83.7, 1.5, gold, 7);
  ring(frame, 83.3, 1.5, alloy, 122);
  ring(frame, 56, 2.35, gray, 518);
  ring(frame, 52, 1.3, black, 516);
  for (const z of [272, 364, 460, 487, 511]) ring(frame, 58, 1, gray, z);
  const door = new T.Group();
  frame.add(door);
  door.position.set(0, -57, 519);
  door.rotation.x = -1.29;
  const cover = new T.Group();
  door.add(cover);
  cover.position.y = -56;
  disk(cover, 56, 5, gray, 0);
  disk(cover, 54, 2, white, -3);
  ring(cover, 55, 1.5, gold, -4);
  ring(cover, 53, 1.9, alloy, 3);
  disk(cover, 51, 2, white, 2.1);
  for (let i = -3; i <= 3; i++)
    box(
      cover,
      [Math.sqrt(51 ** 2 - (i * 12) ** 2) * 2, 1.2, 1],
      gray,
      0,
      i * 12,
      3.6,
    );
  box(cover, [68, 23, 6], alloy, 0, 40, 1);
  for (const x of [-23, 23]) box(cover, [6, 32, 8], gray, x, 42, 1);
  box(frame, [58, 7, 11], gray, 0, -57, 518);
  for (const sign of [-1, 1]) {
    const wing = new T.Group();
    frame.add(wing);
    wing.position.z = 232;
    wing.rotation.y = sign < 0 ? Math.PI : 0;
    wing.rotation.x = sign * -0.22;
    box(wing, [67, 7, 7], gold, 90, 0, 0);
    box(wing, [29, 13, 13], gray, 91, 0, 0);
    box(wing, [197, 4, 103], gray, 216, 0, 0);
    box(wing, [194, 4.5, 99], blue, 216, 0, 0);
    for (const edge of [-1, 1]) {
      box(wing, [200, 5, 2], gold, 216, 0, 51 * edge);
      box(wing, [3, 6, 105], gray, 216 + 98 * edge, 0, 0);
    }
    box(wing, [3, 5, 103], gray, 216, 0, 0);
    const boom = new T.Group();
    frame.add(boom);
    boom.position.set(0, sign * 57, 327);
    boom.rotation.x = sign * 0.06;
    boom.rotation.z = 0.58;
    box(boom, [4, 121, 4], alloy, 0, sign * 60, 0);
    box(boom, [10, 19, 10], gold, 0, sign * 11, 0);
    const dish = new T.Group();
    boom.add(dish);
    dish.position.y = sign * 122;
    dish.rotation.y = -0.24;
    dish.rotation.x = sign * 0.4;
    const bowl = mesh(
      dish,
      new T.SphereGeometry(63, 48, 12, 0, Math.PI * 2, 0, 0.43),
      white,
      0,
      0,
      -57,
    );
    bowl.rotation.x = Math.PI / 2;
    white.side = T.DoubleSide;
    ring(dish, 26.3, 1, gray, 0);
    disk(dish, 1, 17, gray, -9);
    disk(dish, 2.8, 4, gold, -18);
    for (let j = 0; j < 5; j++)
      box(frame, [14, 2, 3], gold, sign * 17, 58, 300 + j * 43);
  }
  return root;
}
