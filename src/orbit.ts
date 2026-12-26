import { catalog, rad, type Point } from "./catalog";
import * as T from "three";
import { spacecraft } from "./model";
import frag from "./earth.glsl?raw";

export async function orbit(stage: HTMLElement, focus: HTMLElement) {
  // Spacecraft +Z is the aperture. Transport its attitude along the short
  // great-circle arc. The tracking camera follows the maneuver with a delay.
  function direction(p: Point) {
    const a = p.ra * rad,
      b = p.dec * rad;
    return new T.Vector3(
      Math.cos(a) * Math.cos(b),
      Math.sin(b),
      Math.sin(a) * Math.cos(b),
    );
  }
  const axis = new T.Vector3(0, 0, 1);
  const attitude = new T.Quaternion().setFromUnitVectors(
    axis,
    direction(catalog[0]),
  );
  const start = attitude.clone(),
    end = attitude.clone(),
    tracking = attitude.clone();
  const bg = stage.querySelector<HTMLCanvasElement>("#earth")!;
  const canvas = stage.querySelector<HTMLCanvasElement>("#ship")!;
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(28, 1, 10, 5000);
  const rig = new T.Group(),
    ship = new T.Group();
  scene.add(rig);
  rig.add(ship);
  const pitch = new T.Quaternion();
  const sight = new T.Vector3(0.76, 0.38, 0.59).normalize();
  const side = new T.Vector3(-0.55, 0.67, 0.31);
  const top = new T.Vector3().crossVectors(sight, side).normalize();
  side.crossVectors(top, sight);
  const home = new T.Quaternion().setFromRotationMatrix(
    new T.Matrix4().makeBasis(side, top, sight),
  );
  const sun = new T.DirectionalLight(0xfff7ed, 4.5);
  sun.position.set(-2, 5, 1);
  const rim = new T.DirectionalLight(0xa2d6ff, 1.7);
  rim.position.set(1, -2, -3);
  scene.add(new T.HemisphereLight(0xfffaff, 0x87b3ef, 0.71), sun, rim);
  const bgScene = new T.Scene(),
    flatCam = new T.Camera();
  const loader = new T.TextureLoader();
  const textures = Promise.all(
    ["earth", "clouds", "stars"].map(async (name) => {
      const tex = await loader.loadAsync(name + ".jpg");
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      tex.anisotropy = 4;
      return tex;
    }),
  );
  const [craft, [ocean, clouds, stars]] = await Promise.all([
    spacecraft(),
    textures,
  ]);
  ship.add(craft);
  const shader = new T.ShaderMaterial({
    vertexShader:
      "varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: frag,
    uniforms: {
      ocean: { value: ocean },
      clouds: { value: clouds },
      stars: { value: stars },
      aspect: { value: 1 },
    },
  });
  bgScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), shader));
  let zoom = 1,
    draw = true,
    rotation = 0,
    begin = -5000;
  const lowMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function resize() {
    const w = stage.clientWidth,
      h = stage.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    shader.uniforms.aspect.value = w / h;
    renderer.render(bgScene, flatCam);
    bg.width = canvas.width;
    bg.height = canvas.height;
    bg.getContext("2d")!.drawImage(canvas, 0, 0);
    camera.aspect = w / h;
    const f = focus.getBoundingClientRect();
    const size = Math.min(f.width * 0.785, f.height * 0.97);
    camera.position.z =
      (h * 550) / size / (2 * Math.tan((camera.fov * Math.PI) / 360));
    camera.setViewOffset(
      w,
      h,
      w / 2 - f.x - f.width * 0.466,
      h / 2 - f.y - f.height / 2,
      w,
      h,
    );
    camera.updateProjectionMatrix();
    draw = true;
  }
  const observer = new ResizeObserver(resize);
  observer.observe(focus);
  observer.observe(stage);
  resize();
  const clampedProgress = (elapsed: number) =>
    Math.min(1, Math.max(0, elapsed / 2100));
  let last = 0;
  function tick(t: number) {
    requestAnimationFrame(tick);
    if (
      stage.hidden ||
      document.hidden ||
      (!draw && (lowMotion || t - last < 40))
    )
      return;
    last = t;
    const progress = lowMotion ? 1 : clampedProgress(t - begin);
    const ease = (1 - Math.cos(progress * Math.PI)) / 2;
    const drift = lowMotion ? 0 : Math.sin(t / 7100) * 0.05;
    attitude.slerpQuaternions(start, end, ease);
    tracking.slerpQuaternions(start, end, ease ** 3);
    ship.quaternion.setFromEuler(new T.Euler(drift, rotation, drift * 0.47));
    ship.quaternion
      .multiply(home)
      .multiply(tracking.clone().invert())
      .multiply(attitude);
    ship.rotateZ(Math.cos(t / 9800) * 0.035);
    rig.quaternion.copy(pitch);
    rig.scale.setScalar(zoom);
    renderer.render(scene, camera);
    draw = false;
  }
  requestAnimationFrame(tick);
  return {
    move(dx: number, dy: number) {
      pitch.premultiply(
        new T.Quaternion().setFromEuler(new T.Euler(dy * 0.008, dx * 0.008, 0)),
      );
      draw = true;
    },
    scale(value: number) {
      zoom = value;
      draw = true;
    },
    reset() {
      pitch.identity();
      zoom = 1;
      rotation = 0;
      draw = true;
    },
    slew(p: Point) {
      start.copy(attitude);
      const turn = new T.Quaternion().setFromUnitVectors(
        axis.clone().applyQuaternion(start),
        direction(p),
      );
      end.copy(turn).multiply(start);
      pitch.identity();
      rotation = 0.22 * Math.sin((p.ra - catalog[0].ra) * rad);
      begin = performance.now();

      draw = true;
    },
  };
}
