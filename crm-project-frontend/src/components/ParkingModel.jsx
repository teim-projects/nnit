import { useEffect, useRef, useState } from "react";
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BoxGeometry,
  CanvasTexture,
  CapsuleGeometry,
  Clock,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Fog,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  SRGBColorSpace,
  Scene,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  WebGLRenderer,
} from "three";

const IconScan = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M3 7V5a2 2 0 0 1 2-2h2" />
    <path d="M17 3h2a2 2 0 0 1 2 2v2" />
    <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
    <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
    <line x1="7" y1="12" x2="17" y2="12" />
  </svg>
);

function makeCanvasLabel(text, fg, bg, w = 512, h = 144) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return new CanvasTexture(c);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = fg;
  ctx.font = `800 ${Math.round(h * 0.42)}px Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, h / 2 + 3);
  const tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 2;
  return tex;
}

function createCar(color, contactShadowMat) {
  const car = new Group();
  const paint = new MeshStandardMaterial({
    color,
    roughness: 0.25,
    metalness: 0.22,
  });
  const glass = new MeshStandardMaterial({
    color: 0x0f2a4a,
    roughness: 0.12,
    metalness: 0.25,
    transparent: true,
    opacity: 0.92,
  });
  const tireMat = new MeshStandardMaterial({ color: 0x121918, roughness: 0.88 });
  const rimMat = new MeshStandardMaterial({ color: 0xcbd5d8, roughness: 0.28, metalness: 0.75 });
  const headlightMat = new MeshStandardMaterial({ color: 0xfff3d5, emissive: 0xffc870, emissiveIntensity: 1.8 });
  const tailMat = new MeshStandardMaterial({ color: 0xff594d, emissive: 0xff2a1a, emissiveIntensity: 1.2 });
  const bumperMat = new MeshStandardMaterial({ color: 0x18211f, roughness: 0.55, metalness: 0.12 });

  const shadow = new Mesh(new PlaneGeometry(1.15, 2.0), contactShadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  car.add(shadow);

  const chassis = new Mesh(new CapsuleGeometry(0.44, 1.1, 4, 12), paint);
  chassis.rotation.x = Math.PI / 2;
  chassis.scale.set(1.08, 1, 0.72);
  chassis.position.y = 0.43;
  car.add(chassis);

  const cabinShape = new Shape();
  cabinShape.moveTo(-0.68, 0);
  cabinShape.lineTo(-0.38, 0.39);
  cabinShape.quadraticCurveTo(-0.29, 0.48, -0.12, 0.49);
  cabinShape.lineTo(0.37, 0.49);
  cabinShape.quadraticCurveTo(0.49, 0.47, 0.62, 0.12);
  cabinShape.lineTo(0.68, 0);
  cabinShape.closePath();
  const cabinGeo = new ExtrudeGeometry(cabinShape, {
    depth: 0.73,
    bevelEnabled: true,
    bevelSize: 0.035,
    bevelThickness: 0.035,
    bevelSegments: 2,
  });
  cabinGeo.center();
  cabinGeo.rotateY(Math.PI / 2);
  const cabin = new Mesh(cabinGeo, glass);
  cabin.position.set(0, 0.77, -0.04);
  car.add(cabin);

  const roof = new Mesh(new BoxGeometry(0.73, 0.055, 0.5), paint);
  roof.position.set(0, 1.01, -0.08);
  car.add(roof);

  [-0.87, 0.87].forEach((z) => {
    const b = new Mesh(new BoxGeometry(0.7, 0.08, 0.055), bumperMat);
    b.position.set(0, 0.3, z);
    car.add(b);
  });

  [-0.29, 0.29].forEach((x) => {
    const h = new Mesh(new BoxGeometry(0.2, 0.09, 0.035), headlightMat);
    h.position.set(x, 0.49, 0.9);
    car.add(h);
    const t = new Mesh(new BoxGeometry(0.2, 0.09, 0.035), tailMat);
    t.position.set(x, 0.49, -0.9);
    car.add(t);
  });

  const wheelGeo = new CylinderGeometry(0.2, 0.2, 0.12, 16);
  const rimGeo = new CylinderGeometry(0.095, 0.095, 0.126, 12);
  const wheels = [];
  [
    [-0.48, 0.28, -0.56],
    [0.48, 0.28, -0.56],
    [-0.48, 0.28, 0.56],
    [0.48, 0.28, 0.56],
  ].forEach(([x, y, z]) => {
    const wg = new Group();
    const tire = new Mesh(wheelGeo, tireMat);
    const rim = new Mesh(rimGeo, rimMat);
    tire.rotation.z = Math.PI / 2;
    rim.rotation.z = Math.PI / 2;
    wg.add(tire, rim);
    wg.position.set(x, y, z);
    car.add(wg);
    wheels.push(wg);
  });

  car.userData.wheels = wheels;
  car.scale.setScalar(0.82);
  return car;
}

function addTree(parent, x, z, scale = 1) {
  const tree = new Group();
  const trunkMat = new MeshStandardMaterial({ color: 0x8b6646, roughness: 1 });
  const leafMat = new MeshStandardMaterial({ color: 0x3d7059, roughness: 0.82 });
  const trunk = new Mesh(new CylinderGeometry(0.08, 0.12, 0.62, 8), trunkMat);
  trunk.position.y = 0.31;
  const crown = new Mesh(new IcosahedronGeometry(0.43, 1), leafMat);
  crown.scale.set(1, 1.25, 1);
  crown.position.y = 0.93;
  tree.add(trunk, crown);
  tree.position.set(x, 0.15, z);
  tree.scale.setScalar(scale);
  parent.add(tree);
}

function isSoftwareRenderer(gl) {
  try {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || "");
    return /swiftshader|llvmpipe|software|basic render driver/i.test(renderer);
  } catch {
    return false;
  }
}

export default function ParkingModel() {
  const mountRef = useRef(null);
  const [ready, setReady] = useState(false);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer;
    try {
      renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      setWebglUnavailable(true);
      setReady(true);
      return;
    }

    const softwareWebGL = isSoftwareRenderer(renderer.getContext());

    const scene = new Scene();
    scene.fog = new Fog(0x0a2239, 16, 31);

    const camera = new PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(10.8, 8.9, 12.2);
    camera.lookAt(0, 0.1, 1.1);

    renderer.setPixelRatio(softwareWebGL ? 1 : Math.min(window.devicePixelRatio, 1.5));
    renderer.setClearColor(0x071a2e, 0);
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = false;
    renderer.domElement.setAttribute("aria-hidden", "true");
    mount.appendChild(renderer.domElement);

    const world = new Group();
    world.position.y = -0.55;
    scene.add(world);

    scene.add(new HemisphereLight(0xe2f1ff, 0x0f2a42, 2.6));
    const sun = new DirectionalLight(0xfff3e0, 4.6);
    sun.position.set(7, 13, 9);
    scene.add(sun);
    const rimLight = new PointLight(0xf26522, 20, 18, 2);
    rimLight.position.set(-6, 5, 5);
    scene.add(rimLight);

    const concrete = new MeshStandardMaterial({ color: 0xdcdfdc, roughness: 0.9 });
    const curbMat = new MeshStandardMaterial({ color: 0xf2f4f5, roughness: 0.75 });
    const asphalt = new MeshStandardMaterial({ color: 0x222b35, roughness: 0.91 });
    const lineMat = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, emissive: 0x444444, emissiveIntensity: 0.08 });
    const orange = new MeshStandardMaterial({ color: 0xF26522, roughness: 0.36, metalness: 0.05 });
    const navy = new MeshStandardMaterial({ color: 0x0F4C81, roughness: 0.55 });
    const charcoal = new MeshStandardMaterial({ color: 0x161e27, roughness: 0.58 });
    const planterMat = new MeshStandardMaterial({ color: 0xb9c0c7, roughness: 0.88 });
    const contactShadowMat = new MeshBasicMaterial({ color: 0x050b12, transparent: true, opacity: 0.34, depthWrite: false });

    const base = new Mesh(new BoxGeometry(11.8, 0.34, 8.8), concrete);
    world.add(base);

    const lot = new Mesh(new BoxGeometry(10.9, 0.08, 7.85), asphalt);
    lot.position.y = 0.2;
    world.add(lot);

    const entryBase = new Mesh(new BoxGeometry(3.35, 0.32, 6.8), concrete);
    entryBase.position.set(2.77, 0, 7.25);
    world.add(entryBase);
    const entryRoad = new Mesh(new BoxGeometry(2.78, 0.08, 6.8), asphalt);
    entryRoad.position.set(2.77, 0.2, 7.25);
    world.add(entryRoad);

    const addLine = (x, z, w, d, m = lineMat) => {
      const l = new Mesh(new BoxGeometry(w, 0.018, d), m);
      l.position.set(x, 0.252, z);
      world.add(l);
      return l;
    };
    [-4.7, -2.95, -1.2, 0.55].forEach((x) => addLine(x, -1.75, 0.045, 2.65));
    addLine(-2.08, -3.04, 5.25, 0.045);
    addLine(-2.08, -0.46, 5.25, 0.045);
    addLine(2.77, 6.1, 0.055, 8.5, orange);
    [4.75, 6.25, 7.75].forEach((z) => {
      addLine(2.77, z, 0.45, 0.07, lineMat).rotation.y = Math.PI / 4;
    });

    const arrowShape = new Shape();
    arrowShape.moveTo(0, 0.42);
    arrowShape.lineTo(0.37, 0.03);
    arrowShape.lineTo(0.13, 0.03);
    arrowShape.lineTo(0.13, -0.4);
    arrowShape.lineTo(-0.13, -0.4);
    arrowShape.lineTo(-0.13, 0.03);
    arrowShape.lineTo(-0.37, 0.03);
    arrowShape.closePath();
    const arrow = new Mesh(new ShapeGeometry(arrowShape), orange);
    arrow.rotation.x = -Math.PI / 2;
    arrow.rotation.z = Math.PI;
    arrow.position.set(2.77, 0.265, 5.8);
    world.add(arrow);

    const whiteCar = createCar(0xf5f7fa, contactShadowMat);
    whiteCar.position.set(-3.82, 0.24, -1.76);
    world.add(whiteCar);
    const orangeCar = createCar(0xF26522, contactShadowMat);
    orangeCar.position.set(-2.08, 0.24, -1.76);
    world.add(orangeCar);
    const navyCar = createCar(0x0F4C81, contactShadowMat);
    navyCar.position.set(-0.34, 0.24, -1.76);
    world.add(navyCar);

    const building = new Group();
    const bBody = new Mesh(new BoxGeometry(7.3, 1.65, 0.55), curbMat);
    bBody.position.y = 0.92;
    const bBand = new Mesh(new BoxGeometry(7.42, 0.22, 0.62), navy);
    bBand.position.y = 1.71;
    const winMat = new MeshStandardMaterial({
      color: 0x0a2239,
      roughness: 0.14,
      metalness: 0.2,
      transparent: true,
      opacity: 0.94,
    });
    [-2.55, -1.45, 1.65, 2.75].forEach((x) => {
      const w = new Mesh(new BoxGeometry(0.78, 0.68, 0.035), winMat);
      w.position.set(x, 0.95, 0.295);
      building.add(w);
    });
    const garage = new Mesh(new BoxGeometry(1.95, 1.18, 0.07), charcoal);
    garage.position.set(0.12, 0.72, 0.31);
    building.add(bBody, bBand, garage);
    building.position.set(-1.05, 0.18, -4.1);
    world.add(building);

    const brandTex = makeCanvasLabel("NNIT PARKING", "#FFFFFF", "#F26522");
    const brandSign = new Mesh(new PlaneGeometry(2.85, 0.8), new MeshBasicMaterial({ map: brandTex }));
    brandSign.position.set(-1.05, 1.25, -3.79);
    world.add(brandSign);

    const signGroup = new Group();
    const post = new Mesh(new CylinderGeometry(0.065, 0.075, 1.45, 10), navy);
    post.position.y = 0.73;
    const pTex = makeCanvasLabel("P", "#FFFFFF", "#0F4C81", 256, 256);
    const board = new Mesh(
      new BoxGeometry(0.82, 0.82, 0.09),
      [navy, navy, navy, navy, new MeshBasicMaterial({ map: pTex }), navy]
    );
    board.position.y = 1.58;
    signGroup.add(post, board);
    signGroup.position.set(4.75, 0.22, 0.55);
    signGroup.rotation.y = -0.05;
    world.add(signGroup);

    const scanner = new Group();
    const scannerLightMat = new MeshStandardMaterial({ color: 0xffa375, emissive: 0xF26522, emissiveIntensity: 2.6 });
    [-1.38, 1.38].forEach((x) => {
      const p = new Mesh(new BoxGeometry(0.18, 2.05, 0.3), navy);
      p.position.set(x, 1.03, 0);
      scanner.add(p);
    });
    const sTop = new Mesh(new BoxGeometry(2.94, 0.24, 0.38), navy);
    sTop.position.y = 2.08;
    scanner.add(sTop);
    [-1.38, 1.38].forEach((x) => {
      const strip = new Mesh(new BoxGeometry(0.03, 1.5, 0.315), scannerLightMat);
      strip.position.set(x + (x < 0 ? 0.1 : -0.1), 1.03, 0);
      scanner.add(strip);
    });
    const scanMat = new MeshBasicMaterial({
      color: 0xF26522,
      transparent: true,
      opacity: 0.22,
      side: DoubleSide,
      blending: AdditiveBlending,
      depthWrite: false,
    });
    const scanPlane = new Mesh(new PlaneGeometry(2.45, 1.35), scanMat);
    scanPlane.rotation.x = -Math.PI / 2;
    scanPlane.position.y = 0.58;
    scanner.add(scanPlane);
    scanner.position.set(2.77, 0.22, 2.25);
    world.add(scanner);

    const gate = new Group();
    const gPost = new Mesh(new BoxGeometry(0.32, 1.25, 0.38), curbMat);
    gPost.position.y = 0.63;
    gate.add(gPost);
    const gLens = new Mesh(new SphereGeometry(0.075, 12, 10), scannerLightMat);
    gLens.position.set(0, 1.08, 0.2);
    gate.add(gLens);
    const gatePivot = new Group();
    gatePivot.position.set(0.04, 1.02, 0);
    const gArm = new Mesh(new BoxGeometry(2.55, 0.11, 0.12), curbMat);
    gArm.position.x = 1.27;
    gatePivot.add(gArm);
    [0.48, 1.12, 1.76, 2.38].forEach((x) => {
      const s = new Mesh(new BoxGeometry(0.22, 0.116, 0.126), orange);
      s.position.x = x;
      gatePivot.add(s);
    });
    gate.add(gatePivot);
    gate.position.set(1.36, 0.22, 3.75);
    world.add(gate);

    const kiosk = new Group();
    const kBod = new Mesh(new BoxGeometry(0.52, 1.18, 0.46), navy);
    kBod.position.y = 0.59;
    const scr = new Mesh(new PlaneGeometry(0.31, 0.28), new MeshBasicMaterial({ color: 0xF26522 }));
    scr.position.set(0, 0.79, 0.236);
    kiosk.add(kBod, scr);
    kiosk.position.set(4.22, 0.22, 3.42);
    world.add(kiosk);

    const movingCar = createCar(0xF26522, contactShadowMat);
    movingCar.rotation.y = Math.PI;
    movingCar.position.set(2.77, 0.24, 8.55);
    world.add(movingCar);

    [
      [-5.18, 2.95, 0.9],
      [-5.18, 0.6, 0.78],
      [5.15, -2.8, 0.9],
      [5.18, 2.15, 0.72],
    ].forEach(([x, z, s]) => {
      const pl = new Mesh(new CylinderGeometry(0.34, 0.4, 0.3, 10), planterMat);
      pl.position.set(x, 0.31, z);
      world.add(pl);
      addTree(world, x, z, s);
    });

    const bollardGeo = new CylinderGeometry(0.055, 0.065, 0.46, 10);
    [0.82, 4.72].forEach((x) => {
      [4.25, 5.25].forEach((z) => {
        const b = new Mesh(bollardGeo, curbMat);
        b.position.set(x, 0.45, z);
        world.add(b);
      });
    });

    let pointerX = 0, pointerY = 0, currentX = 0, currentY = 0, frame = 0;
    let isVisible = true;
    let lastRenderTime = 0;
    const clock = new Clock();

    const renderScene = (t, staticMode = false) => {
      const cycle = staticMode ? 4.3 : (t * 0.7) % 9;
      const dist = Math.min(cycle, 5.85);

      movingCar.position.z = 8.55 - dist;
      const wheels = movingCar.userData.wheels;
      if (cycle < 5.85 && !staticMode) {
        wheels.forEach((w) => { w.rotation.x -= 0.05; });
      }

      const openGate = 1 - MathUtils.smoothstep(movingCar.position.z, 3.85, 5.35);
      gatePivot.rotation.z = openGate * Math.PI * 0.43;

      scanPlane.position.y = staticMode ? 0.7 : 0.43 + (Math.sin(t * 2.8) + 1) * 0.55;
      scanMat.opacity = staticMode ? 0.16 : 0.12 + (Math.sin(t * 3.2) + 1) * 0.045;
      scannerLightMat.emissiveIntensity = staticMode ? 2.2 : 2.2 + Math.sin(t * 4) * 0.7;
      arrow.position.y = 0.266 + (staticMode ? 0 : Math.sin(t * 2.4) * 0.012);

      currentX += (pointerX - currentX) * 0.06;
      currentY += (pointerY - currentY) * 0.06;
      world.rotation.y = currentX * 0.035;
      world.rotation.x = currentY * 0.012;
      camera.position.x = 10.8 + currentX * 0.7;
      camera.position.y = 8.9 - currentY * 0.25;
      camera.lookAt(0, 0.1, 1.1);

      renderer.render(scene, camera);
    };

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.fov = w < 560 ? 41 : 34;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      if (reducedMotion || softwareWebGL) {
        renderScene(0, true);
      }
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(mount);

    const onMove = (e) => {
      const r = mount.getBoundingClientRect();
      pointerX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      pointerY = ((e.clientY - r.top) / r.height - 0.5) * 2;
      if (softwareWebGL || reducedMotion) {
        renderScene(0, true);
      }
    };
    const onLeave = () => {
      pointerX = 0;
      pointerY = 0;
      if (softwareWebGL || reducedMotion) {
        renderScene(0, true);
      }
    };
    mount.addEventListener("pointermove", onMove);
    mount.addEventListener("pointerleave", onLeave);

    if (reducedMotion || softwareWebGL) {
      renderScene(0, true);
    } else {
      const animate = (now) => {
        frame = requestAnimationFrame(animate);
        if (document.hidden || !isVisible) return;
        if (now - lastRenderTime < 32) return;
        lastRenderTime = now;
        renderScene(clock.getElapsedTime(), false);
      };
      frame = requestAnimationFrame(animate);
    }
    setReady(true);

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      io.disconnect();
      mount.removeEventListener("pointermove", onMove);
      mount.removeEventListener("pointerleave", onLeave);
      scene.traverse((obj) => {
        if (!(obj instanceof Mesh)) return;
        obj.geometry?.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div className="parking-model">
      <div className={`model-loader ${ready ? "model-loader--hidden" : ""}`}>
        <span /> Building 3D scene…
      </div>
      {webglUnavailable ? (
        <div className="parking-model__fallback" aria-hidden="true">
          <div className="parking-model__fallback-badge">Automated Multi-Level Stack</div>
        </div>
      ) : (
        <div ref={mountRef} className="parking-model__canvas" />
      )}
      {!webglUnavailable && (
        <div className="parking-model__hint" aria-hidden="true">
          <IconScan /> Move cursor to explore
        </div>
      )}
    </div>
  );
}
