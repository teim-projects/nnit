import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

const IconScan = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M3 7V5a2 2 0 0 1 2-2h2" />
    <path d="M17 3h2a2 2 0 0 1 2 2v2" />
    <path d="M21 17v2a2 2 0 0 1-2 2h-2" />
    <path d="M7 21H5a2 2 0 0 1-2-2v-2" />
    <line x1="7" y1="12" x2="17" y2="12" />
  </svg>
);

function makeCanvasLabel(text, fg, bg, w = 640, h = 180) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d");
  if (!ctx) return new THREE.CanvasTexture(c);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = fg;
  ctx.font = `800 ${Math.round(h * 0.42)}px Arial, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, w / 2, h / 2 + 3);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createCar(color) {
  const car = new THREE.Group();
  const paint = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.22,
    metalness: 0.18,
    clearcoat: 0.72,
    clearcoatRoughness: 0.2,
  });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x0f2a4a,
    roughness: 0.08,
    metalness: 0.2,
    transparent: true,
    opacity: 0.92,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x121918, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5d8, roughness: 0.28, metalness: 0.75 });
  const headlightMat = new THREE.MeshStandardMaterial({ color: 0xfff3d5, emissive: 0xffc870, emissiveIntensity: 1.8 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff594d, emissive: 0xff2a1a, emissiveIntensity: 1.2 });
  const bumperMat = new THREE.MeshStandardMaterial({ color: 0x18211f, roughness: 0.55, metalness: 0.12 });

  const chassis = new THREE.Mesh(new THREE.CapsuleGeometry(0.44, 1.1, 6, 18), paint);
  chassis.rotation.x = Math.PI / 2;
  chassis.scale.set(1.08, 1, 0.72);
  chassis.position.y = 0.43;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  car.add(chassis);

  const cabinShape = new THREE.Shape();
  cabinShape.moveTo(-0.68, 0);
  cabinShape.lineTo(-0.38, 0.39);
  cabinShape.quadraticCurveTo(-0.29, 0.48, -0.12, 0.49);
  cabinShape.lineTo(0.37, 0.49);
  cabinShape.quadraticCurveTo(0.49, 0.47, 0.62, 0.12);
  cabinShape.lineTo(0.68, 0);
  cabinShape.closePath();
  const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, {
    depth: 0.73,
    bevelEnabled: true,
    bevelSize: 0.035,
    bevelThickness: 0.035,
    bevelSegments: 3,
  });
  cabinGeo.center();
  cabinGeo.rotateY(Math.PI / 2);
  const cabin = new THREE.Mesh(cabinGeo, glass);
  cabin.position.set(0, 0.77, -0.04);
  cabin.castShadow = true;
  car.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.73, 0.055, 0.5), paint);
  roof.position.set(0, 1.01, -0.08);
  roof.castShadow = true;
  car.add(roof);

  [-0.87, 0.87].forEach((z) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.055), bumperMat);
    b.position.set(0, 0.3, z);
    car.add(b);
  });

  [-0.29, 0.29].forEach((x) => {
    const h = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.035), headlightMat);
    h.position.set(x, 0.49, 0.9);
    car.add(h);
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.09, 0.035), tailMat);
    t.position.set(x, 0.49, -0.9);
    car.add(t);
  });

  const wheelGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.12, 22);
  const rimGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.126, 18);
  const wheels = [];
  [
    [-0.48, 0.28, -0.56],
    [0.48, 0.28, -0.56],
    [-0.48, 0.28, 0.56],
    [0.48, 0.28, 0.56],
  ].forEach(([x, y, z]) => {
    const wg = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    tire.rotation.z = Math.PI / 2;
    rim.rotation.z = Math.PI / 2;
    tire.castShadow = true;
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
  const tree = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8b6646, roughness: 1 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3d7059, roughness: 0.82 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.62, 8), trunkMat);
  trunk.position.y = 0.31;
  trunk.castShadow = true;
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(0.43, 1), leafMat);
  crown.scale.set(1, 1.25, 1);
  crown.position.y = 0.93;
  crown.castShadow = true;
  tree.add(trunk, crown);
  tree.position.set(x, 0.15, z);
  tree.scale.setScalar(scale);
  parent.add(tree);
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
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    } catch {
      setWebglUnavailable(true);
      setReady(true);
      return;
    }

    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0a2239, 16, 31);

    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(10.8, 8.9, 12.2);
    camera.lookAt(0, 0.1, 1.1);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x071a2e, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute("aria-hidden", "true");
    mount.appendChild(renderer.domElement);

    const world = new THREE.Group();
    world.position.y = -0.55;
    scene.add(world);

    scene.add(new THREE.HemisphereLight(0xe2f1ff, 0x0f2a42, 2.6));
    const sun = new THREE.DirectionalLight(0xfff3e0, 5.2);
    sun.position.set(7, 13, 9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    sun.shadow.bias = -0.0007;
    scene.add(sun);
    const rimLight = new THREE.PointLight(0xf26522, 22, 18, 2);
    rimLight.position.set(-6, 5, 5);
    scene.add(rimLight);

    const concrete = new THREE.MeshStandardMaterial({ color: 0xdcdfdc, roughness: 0.9 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0xf2f4f5, roughness: 0.75 });
    const asphalt = new THREE.MeshStandardMaterial({ color: 0x222b35, roughness: 0.91 });
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, emissive: 0x444444, emissiveIntensity: 0.08 });
    const orange = new THREE.MeshStandardMaterial({ color: 0xF26522, roughness: 0.36, metalness: 0.05 });
    const navy = new THREE.MeshStandardMaterial({ color: 0x0F4C81, roughness: 0.55 });
    const charcoal = new THREE.MeshStandardMaterial({ color: 0x161e27, roughness: 0.58 });
    const planterMat = new THREE.MeshStandardMaterial({ color: 0xb9c0c7, roughness: 0.88 });

    const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(36, 30), new THREE.ShadowMaterial({ color: 0x020d18, opacity: 0.32 }));
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = -0.17;
    shadowFloor.receiveShadow = true;
    world.add(shadowFloor);

    const base = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.34, 8.8), concrete);
    base.castShadow = true;
    base.receiveShadow = true;
    world.add(base);

    const lot = new THREE.Mesh(new THREE.BoxGeometry(10.9, 0.08, 7.85), asphalt);
    lot.position.y = 0.2;
    lot.receiveShadow = true;
    world.add(lot);

    const entryBase = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.32, 6.8), concrete);
    entryBase.position.set(2.77, 0, 7.25);
    entryBase.receiveShadow = true;
    world.add(entryBase);
    const entryRoad = new THREE.Mesh(new THREE.BoxGeometry(2.78, 0.08, 6.8), asphalt);
    entryRoad.position.set(2.77, 0.2, 7.25);
    entryRoad.receiveShadow = true;
    world.add(entryRoad);

    const addLine = (x, z, w, d, m = lineMat) => {
      const l = new THREE.Mesh(new THREE.BoxGeometry(w, 0.018, d), m);
      l.position.set(x, 0.252, z);
      l.receiveShadow = true;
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

    const arrowShape = new THREE.Shape();
    arrowShape.moveTo(0, 0.42);
    arrowShape.lineTo(0.37, 0.03);
    arrowShape.lineTo(0.13, 0.03);
    arrowShape.lineTo(0.13, -0.4);
    arrowShape.lineTo(-0.13, -0.4);
    arrowShape.lineTo(-0.13, 0.03);
    arrowShape.lineTo(-0.37, 0.03);
    arrowShape.closePath();
    const arrow = new THREE.Mesh(new THREE.ShapeGeometry(arrowShape), orange);
    arrow.rotation.x = -Math.PI / 2;
    arrow.rotation.z = Math.PI;
    arrow.position.set(2.77, 0.265, 5.8);
    world.add(arrow);

    const whiteCar = createCar(0xf5f7fa);
    whiteCar.position.set(-3.82, 0.24, -1.76);
    world.add(whiteCar);
    const orangeCar = createCar(0xF26522);
    orangeCar.position.set(-2.08, 0.24, -1.76);
    world.add(orangeCar);
    const navyCar = createCar(0x0F4C81);
    navyCar.position.set(-0.34, 0.24, -1.76);
    world.add(navyCar);

    const building = new THREE.Group();
    const bBody = new THREE.Mesh(new THREE.BoxGeometry(7.3, 1.65, 0.55), curbMat);
    bBody.position.y = 0.92;
    bBody.castShadow = true;
    bBody.receiveShadow = true;
    const bBand = new THREE.Mesh(new THREE.BoxGeometry(7.42, 0.22, 0.62), navy);
    bBand.position.y = 1.71;
    bBand.castShadow = true;
    const winMat = new THREE.MeshPhysicalMaterial({
      color: 0x0a2239,
      roughness: 0.1,
      metalness: 0.15,
      transparent: true,
      opacity: 0.94,
    });
    [-2.55, -1.45, 1.65, 2.75].forEach((x) => {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.68, 0.035), winMat);
      w.position.set(x, 0.95, 0.295);
      building.add(w);
    });
    const garage = new THREE.Mesh(new THREE.BoxGeometry(1.95, 1.18, 0.07), charcoal);
    garage.position.set(0.12, 0.72, 0.31);
    building.add(bBody, bBand, garage);
    building.position.set(-1.05, 0.18, -4.1);
    world.add(building);

    const brandTex = makeCanvasLabel("NNIT PARKING", "#FFFFFF", "#F26522");
    const brandSign = new THREE.Mesh(new THREE.PlaneGeometry(2.85, 0.8), new THREE.MeshBasicMaterial({ map: brandTex }));
    brandSign.position.set(-1.05, 1.25, -3.79);
    world.add(brandSign);

    const signGroup = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 1.45, 12), navy);
    post.position.y = 0.73;
    const pTex = makeCanvasLabel("P", "#FFFFFF", "#0F4C81", 320, 320);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.82, 0.82, 0.09),
      [navy, navy, navy, navy, new THREE.MeshBasicMaterial({ map: pTex }), navy]
    );
    board.position.y = 1.58;
    signGroup.add(post, board);
    signGroup.position.set(4.75, 0.22, 0.55);
    signGroup.rotation.y = -0.05;
    world.add(signGroup);

    const scanner = new THREE.Group();
    const scannerLightMat = new THREE.MeshStandardMaterial({ color: 0xffa375, emissive: 0xF26522, emissiveIntensity: 2.6 });
    [-1.38, 1.38].forEach((x) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.05, 0.3), navy);
      p.position.set(x, 1.03, 0);
      p.castShadow = true;
      scanner.add(p);
    });
    const sTop = new THREE.Mesh(new THREE.BoxGeometry(2.94, 0.24, 0.38), navy);
    sTop.position.y = 2.08;
    sTop.castShadow = true;
    scanner.add(sTop);
    [-1.38, 1.38].forEach((x) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.5, 0.315), scannerLightMat);
      strip.position.set(x + (x < 0 ? 0.1 : -0.1), 1.03, 0);
      scanner.add(strip);
    });
    const scanMat = new THREE.MeshBasicMaterial({
      color: 0xF26522,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const scanPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.45, 1.35), scanMat);
    scanPlane.rotation.x = -Math.PI / 2;
    scanPlane.position.y = 0.58;
    scanner.add(scanPlane);
    scanner.position.set(2.77, 0.22, 2.25);
    world.add(scanner);

    const gate = new THREE.Group();
    const gPost = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.25, 0.38), curbMat);
    gPost.position.y = 0.63;
    gPost.castShadow = true;
    gate.add(gPost);
    const gLens = new THREE.Mesh(new THREE.SphereGeometry(0.075, 18, 12), scannerLightMat);
    gLens.position.set(0, 1.08, 0.2);
    gate.add(gLens);
    const gatePivot = new THREE.Group();
    gatePivot.position.set(0.04, 1.02, 0);
    const gArm = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.11, 0.12), curbMat);
    gArm.position.x = 1.27;
    gArm.castShadow = true;
    gatePivot.add(gArm);
    [0.48, 1.12, 1.76, 2.38].forEach((x) => {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.116, 0.126), orange);
      s.position.x = x;
      gatePivot.add(s);
    });
    gate.add(gatePivot);
    gate.position.set(1.36, 0.22, 3.75);
    world.add(gate);

    const kiosk = new THREE.Group();
    const kBod = new THREE.Mesh(new THREE.BoxGeometry(0.52, 1.18, 0.46), navy);
    kBod.position.y = 0.59;
    kBod.castShadow = true;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.28), new THREE.MeshBasicMaterial({ color: 0xF26522 }));
    scr.position.set(0, 0.79, 0.236);
    kiosk.add(kBod, scr);
    kiosk.position.set(4.22, 0.22, 3.42);
    world.add(kiosk);

    const movingCar = createCar(0xF26522);
    movingCar.rotation.y = Math.PI;
    movingCar.position.set(2.77, 0.24, 8.55);
    world.add(movingCar);

    [
      [-5.18, 2.95, 0.9],
      [-5.18, 0.6, 0.78],
      [5.15, -2.8, 0.9],
      [5.18, 2.15, 0.72],
    ].forEach(([x, z, s]) => {
      const pl = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 0.3, 12), planterMat);
      pl.position.set(x, 0.31, z);
      pl.castShadow = true;
      world.add(pl);
      addTree(world, x, z, s);
    });

    const bollardGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.46, 12);
    [0.82, 4.72].forEach((x) => {
      [4.25, 5.25].forEach((z) => {
        const b = new THREE.Mesh(bollardGeo, curbMat);
        b.position.set(x, 0.45, z);
        b.castShadow = true;
        world.add(b);
      });
    });

    let pointerX = 0, pointerY = 0, currentX = 0, currentY = 0, frame = 0;
    const clock = new THREE.Clock();

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.fov = w < 560 ? 41 : 34;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    resize();

    const onMove = (e) => {
      const r = mount.getBoundingClientRect();
      pointerX = ((e.clientX - r.left) / r.width - 0.5) * 2;
      pointerY = ((e.clientY - r.top) / r.height - 0.5) * 2;
    };
    const onLeave = () => { pointerX = 0; pointerY = 0; };
    mount.addEventListener("pointermove", onMove);
    mount.addEventListener("pointerleave", onLeave);

    const animate = () => {
      frame = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const cycle = reducedMotion ? 5.8 : (t * 0.7) % 9;
      const dist = Math.min(cycle, 5.85);

      movingCar.position.z = 8.55 - dist;
      const wheels = movingCar.userData.wheels;
      if (cycle < 5.85 && !reducedMotion) {
        wheels.forEach((w) => { w.rotation.x -= 0.035; });
      }

      const openGate = 1 - THREE.MathUtils.smoothstep(movingCar.position.z, 3.85, 5.35);
      gatePivot.rotation.z = openGate * Math.PI * 0.43;

      scanPlane.position.y = reducedMotion ? 0.7 : 0.43 + (Math.sin(t * 2.8) + 1) * 0.55;
      scanMat.opacity = reducedMotion ? 0.14 : 0.12 + (Math.sin(t * 3.2) + 1) * 0.045;
      scannerLightMat.emissiveIntensity = reducedMotion ? 2 : 2.2 + Math.sin(t * 4) * 0.7;
      arrow.position.y = 0.266 + (reducedMotion ? 0 : Math.sin(t * 2.4) * 0.012);

      currentX += (pointerX - currentX) * 0.035;
      currentY += (pointerY - currentY) * 0.035;
      world.rotation.y = currentX * 0.035;
      world.rotation.x = currentY * 0.012;
      camera.position.x = 10.8 + currentX * 0.7;
      camera.position.y = 8.9 - currentY * 0.25;
      camera.lookAt(0, 0.1, 1.1);

      renderer.render(scene, camera);
    };
    animate();
    setReady(true);

    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
      mount.removeEventListener("pointermove", onMove);
      mount.removeEventListener("pointerleave", onLeave);
      scene.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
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
