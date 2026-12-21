// Throwaway mock: the campus model. three.js only (MIT). Not the real build.
import * as THREE from "three";
import { LOTS, HOSPITAL, PEOPLE, occAt } from "./data.js";

const LEVEL_H = 3.4;

function readToken(name) {
  const probe = document.createElement("span");
  probe.style.display = "none";
  probe.style.color = `var(${name})`;
  document.body.appendChild(probe);
  const c = document.createElement("canvas"); c.width = c.height = 1;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = getComputedStyle(probe).color; ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  probe.remove();
  return new THREE.Color().setRGB(r / 255, g / 255, b / 255, THREE.SRGBColorSpace);
}

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 1, 3000);

  let C = {};
  const readColours = () => {
    C = {
      ground: readToken("--color-bg-app-shell"),
      slab: readToken("--color-bg-container-tertiary"),
      slabTop: readToken("--color-bg-container-secondary"),
      edge: readToken("--color-text-tertiary"),
      edgeStrong: readToken("--color-text-secondary"),
      road: readToken("--color-bg-page-primary"),
      tree: readToken("--color-bg-container-tertiary"),
      free: readToken("--color-status-positive-icon"),
      taken: readToken("--color-status-neutral-icon"),
      unpaid: readToken("--color-status-warning-icon"),
      error: readToken("--color-status-error-icon"),
      warning: readToken("--color-status-warning-icon"),
      positive: readToken("--color-status-positive-icon"),
      neutral: readToken("--color-status-neutral-icon"),
      info: readToken("--color-status-info-icon"),
      selected: readToken("--color-action-primary-bg"),
      attendant: readToken("--color-core-accent-amber"),
      tech: readToken("--color-core-accent-mint"),
      enforce: readToken("--color-core-accent-violet"),
      security: readToken("--color-status-info-icon"),
    };
  };
  readColours();

  scene.add(new THREE.HemisphereLight(0xffffff, 0x222222, 1.15));
  const sun = new THREE.DirectionalLight(0xffffff, 1.1);
  sun.position.set(-120, 200, 90);
  scene.add(sun);

  // ---- ground, roads, trees
  const groundMat = new THREE.MeshBasicMaterial({ color: C.ground });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05;
  scene.add(ground);

  const roadMat = new THREE.MeshBasicMaterial({ color: C.road });
  const roads = new THREE.Group();
  const road = (x, z, w, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), roadMat); m.position.set(x, 0, z); roads.add(m); };
  road(4, -26, 190, 6); road(4, 30, 190, 6); road(-38, 2, 6, 62); road(36, 2, 6, 62);
  road(-40, -50, 6, 48); road(64, 25, 6, 80); road(4, 82, 150, 6); road(-90, 0, 6, 200); road(120, 10, 6, 160);
  scene.add(roads);

  const treeMat = new THREE.MeshLambertMaterial({ color: C.tree });
  const treeGeo = new THREE.ConeGeometry(2.2, 6, 6);
  const trees = new THREE.InstancedMesh(treeGeo, treeMat, 220);
  {
    const r = rng(7); const m = new THREE.Matrix4(); let n = 0;
    while (n < 220) {
      const x = (r() - 0.5) * 360, z = (r() - 0.5) * 280;
      const inLot = LOTS.some((l) => Math.abs(x - l.x) < l.w / 2 + 6 && Math.abs(z - l.z) < l.d / 2 + 6);
      const inHosp = Math.abs(x) < 36 && Math.abs(z) < 26;
      const onRoad = Math.abs(z + 26) < 5 || Math.abs(z - 30) < 5 || Math.abs(z - 82) < 5;
      if (inLot || inHosp || onRoad) continue;
      const s = 0.6 + r() * 0.8;
      m.compose(new THREE.Vector3(x, 3 * s, z), new THREE.Quaternion(), new THREE.Vector3(s, s, s));
      trees.setMatrixAt(n++, m);
    }
  }
  scene.add(trees);

  // ---- hospital, x-ray
  const hospFill = new THREE.MeshLambertMaterial({ color: C.slabTop, transparent: true, opacity: 0.5 });
  const hospEdge = new THREE.LineBasicMaterial({ color: C.edgeStrong, transparent: true, opacity: 0.7 });
  const hospital = new THREE.Group();
  for (const b of HOSPITAL.blocks) {
    const geo = new THREE.BoxGeometry(b.w, b.h, b.d);
    const mesh = new THREE.Mesh(geo, hospFill); mesh.position.set(b.x, b.h / 2, b.z);
    const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), hospEdge); edges.position.copy(mesh.position);
    // floor lines
    for (let y = 4; y < b.h; y += 4) {
      const g = new THREE.EdgesGeometry(new THREE.PlaneGeometry(b.w, b.d));
      const l = new THREE.LineSegments(g, hospEdge); l.rotation.x = -Math.PI / 2; l.position.set(b.x, y, b.z);
      l.userData.floor = true; hospital.add(l);
    }
    mesh.userData.fill = true;
    hospital.add(mesh, edges);
  }
  scene.add(hospital);

  // ---- lots
  const lots = new Map();
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const dotGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  for (const lot of LOTS) {
    const g = new THREE.Group(); g.position.set(lot.x, 0, lot.z);
    const slabMat = new THREE.MeshLambertMaterial({ color: C.slab, transparent: true, opacity: 1 });
    const edgeMat = new THREE.LineBasicMaterial({ color: C.edge, transparent: true, opacity: 0.8 });
    const outlineMat = new THREE.LineBasicMaterial({ color: C.positive, transparent: true, opacity: 1 });
    const spaceMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 1 });
    const slabs = [];
    for (let i = 0; i < lot.levels; i++) {
      const y = i * LEVEL_H;
      const geo = new THREE.BoxGeometry(lot.w, 0.5, lot.d);
      const slab = new THREE.Mesh(geo, slabMat); slab.position.y = y + 0.25;
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat); e.position.y = y + 0.25;
      g.add(slab, e); slabs.push(slab, e);
      if (i > 0) {
        for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, -1], [0, 1]]) {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.8, LEVEL_H, 0.8), slabMat);
          col.position.set(cx * (lot.w / 2 - 1), y - LEVEL_H / 2 + 0.5, cz * (lot.d / 2 - 1));
          g.add(col); slabs.push(col);
        }
      }
    }
    const topY = (lot.levels - 1) * LEVEL_H + 0.5;
    const fillMat = new THREE.MeshBasicMaterial({ color: C.positive, transparent: true, opacity: 0.16, depthWrite: false });
    const fillEdgeMat = new THREE.LineBasicMaterial({ color: C.positive, transparent: true, opacity: 0.6 });
    const fillGeo = new THREE.BoxGeometry(lot.w - 0.6, 1, lot.d - 0.6);
    const fill = new THREE.Mesh(fillGeo, fillMat);
    const fillEdge = new THREE.LineSegments(new THREE.EdgesGeometry(fillGeo), fillEdgeMat);
    const fillLow = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(lot.w - 0.6, lot.d - 0.6)), fillEdgeMat);
    fillLow.rotation.x = -Math.PI / 2;
    g.add(fill, fillEdge, fillLow);
    const outline = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-lot.w / 2 - 1.5, 0.08, -lot.d / 2 - 1.5), new THREE.Vector3(lot.w / 2 + 1.5, 0.08, -lot.d / 2 - 1.5),
      new THREE.Vector3(lot.w / 2 + 1.5, 0.08, lot.d / 2 + 1.5), new THREE.Vector3(-lot.w / 2 - 1.5, 0.08, lot.d / 2 + 1.5),
    ]), outlineMat);
    g.add(outline);

    // spaces on every level
    const per = lot.rows * lot.cols, n = per * lot.levels;
    const tiles = new THREE.InstancedMesh(boxGeo, spaceMat, n);
    const dots = new THREE.InstancedMesh(dotGeo, spaceMat, n);
    const m = new THREE.Matrix4();
    const pw = lot.w / lot.cols, pd = lot.d / lot.rows;
    let k = 0;
    for (let lv = 0; lv < lot.levels; lv++) {
      for (let r = 0; r < lot.rows; r++) {
        for (let c = 0; c < lot.cols; c++) {
          const x = -lot.w / 2 + pw * (c + 0.5);
          const zOff = (r % 2 === 0 ? 0.12 : -0.12) * pd;
          const z = -lot.d / 2 + pd * (r + 0.5) + zOff;
          const y = lv * LEVEL_H + 0.56;
          m.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(pw * 0.8, 0.16, pd * 0.62));
          tiles.setMatrixAt(k, m);
          const ds = Math.min(pw, pd) * 0.42;
          m.compose(new THREE.Vector3(x, y + 0.1, z), new THREE.Quaternion(), new THREE.Vector3(ds, 0.3, ds));
          dots.setMatrixAt(k, m);
          k++;
        }
      }
    }
    dots.visible = false;
    g.add(tiles, dots);

    // equipment, so each lot's technology shows
    const eq = new THREE.Group();
    const eqMat = new THREE.MeshLambertMaterial({ color: C.edgeStrong });
    const put = (geoArgs, x, y, z) => { const mm = new THREE.Mesh(new THREE.BoxGeometry(...geoArgs), eqMat); mm.position.set(x, y, z); eq.add(mm); };
    if (lot.techKind === "gated") {
      put([3, 2.6, 2.4], lot.w / 2 + 4, 1.3, lot.d / 2 - 4); // booth
      put([0.4, 1.2, 0.4], lot.w / 2 + 2, 0.6, lot.d / 2 - 8);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.25, 6), new THREE.MeshLambertMaterial({ color: C.warning }));
      arm.position.set(lot.w / 2 + 2, 1.2, lot.d / 2 - 11); arm.userData.arm = true; eq.add(arm);
    } else if (lot.techKind === "pnd") {
      for (const px of [-lot.w / 4, lot.w / 4]) put([0.9, 1.8, 0.6], px, 0.9 + 0.5, -lot.d / 2 + 1.2);
    } else if (lot.techKind === "lpr") {
      put([0.3, 5, 0.3], -lot.w / 2 - 3, 2.5, 0); put([1.4, 0.6, 0.6], -lot.w / 2 - 2.5, 5, 0);
    } else if (lot.techKind === "valet") {
      put([4, 1.4, 2], 0, 1.2, lot.d / 2 + 3);
    }
    g.add(eq);
    scene.add(g);

    const order = Array.from({ length: n }, (_, i) => i);
    const r2 = rng(lot.id.charCodeAt(0) * 97);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(r2() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    const unpaidRoll = Array.from({ length: n }, () => r2());
    lots.set(lot.id, { lot, g, tiles, dots, slabs, slabMat, edgeMat, outlineMat, spaceMat, eq, order, unpaidRoll, n, topY, occ: lot.occ, closed: false, rise: 0, fill, fillEdge, fillLow, fillMat, fillEdgeMat, per });
  }

  // ---- people
  const peopleGroup = new THREE.Group();
  const people = PEOPLE.map((p, i) => {
    const mat = new THREE.MeshLambertMaterial({ color: C[p.kind] || C.attendant });
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 2.6, 12), mat);
    const L = lots.get(p.lot).lot;
    const halo = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.1, 24), new THREE.MeshBasicMaterial({ color: mat.color, transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
    halo.rotation.x = -Math.PI / 2; halo.position.y = 0.1;
    const holder = new THREE.Group(); holder.add(mesh, halo); mesh.position.y = 1.3;
    peopleGroup.add(holder);
    const patrol = p.kind === "enforce" || p.kind === "security";
    return { p, holder, mat, L, patrol, phase: i * 1.7 };
  });
  scene.add(peopleGroup);

  // ---- state
  let look = "iso", selected = null, motion = true, hour = 14.33;
  const camTarget = new THREE.Vector3(8, 0, 6), camPos = new THREE.Vector3();
  const wantTarget = new THREE.Vector3(), wantPos = new THREE.Vector3();
  let zoom = 1;
  const insets = { left: 0, right: 0, top: 0, bottom: 0 };
  let built = false, buildT = 0;
  const listeners = [];

  function viewFor() {
    const lotState = selected && lots.get(selected);
    const t = lotState ? new THREE.Vector3(lotState.lot.x, lotState.topY / 2, lotState.lot.z) : new THREE.Vector3(8, 0, 8);
    const dir = look === "map" ? new THREE.Vector3(0, 1, 0.42) : new THREE.Vector3(-0.9, 0.95, 1.15);
    const W = canvas.clientWidth || 1, freeW = Math.max(200, W - insets.left - insets.right);
    const fit = insets.left || insets.right ? Math.min(1.25, Math.max(0.85, (W / freeW) * 0.5)) : Math.min(2.2, Math.max(0.8, (1.6 / ((canvas.clientWidth || 1) / (canvas.clientHeight || 1))) * 0.6)) * (W < 520 ? 0.85 : 1);
    const dist = (lotState ? 150 + Math.max(lotState.lot.w, lotState.lot.d) * 1.6 : 400 * fit) * zoom;
    wantTarget.copy(t);
    wantPos.copy(t).add(dir.normalize().multiplyScalar(dist));
  }

  function paintLot(s) {
    const { lot, n, order, unpaidRoll } = s;
    const taken = Math.round(s.occ * n);
    const isOpenLot = lot.techKind === "pnd" || lot.techKind === "lpr";
    const unpaidShare = isOpenLot && lot.compliance ? 1 - lot.compliance : 0;
    const dim = selected && selected !== lot.id;
    const col = new THREE.Color();
    const sensing = lot.sensing;
    const knowsSpace = (idx) => sensing === "sensors" || (sensing === "mixed" && idx < lot.cols);
    for (let i = 0; i < n; i++) {
      const idx = order[i];
      if (s.closed) col.copy(C.taken).multiplyScalar(0.45);
      else if (!knowsSpace(idx)) col.copy(C.taken).multiplyScalar(sensing === "estimate" ? 0.32 : sensing === "mixed" ? 0.22 : 0.42);
      else if (i < taken) col.copy(unpaidRoll[idx] < unpaidShare ? C.unpaid : C.taken).multiplyScalar(unpaidRoll[idx] < unpaidShare ? 1 : 0.62);
      else col.copy(C.free);
      s.tiles.setColorAt(idx, col); s.dots.setColorAt(idx, col);
    }
    // a counted lot shows its count as a fill level, not as spaces
    const levelH = lot.levels > 1 ? lot.levels * LEVEL_H : 4;
    const showFill = !s.closed && (sensing === "gates" || sensing === "plates" || sensing === "estimate");
    s.fill.visible = s.fillEdge.visible = showFill;
    s.fillLow.visible = showFill && sensing === "estimate";
    if (showFill) {
      const occ = sensing === "estimate" ? lot.range ? (lot.range[0] + lot.range[1]) / 2 * (s.occ / lot.occ) : s.occ : s.occ;
      const hgt = Math.max(0.2, occ * levelH);
      s.fill.scale.y = hgt; s.fill.position.y = hgt / 2 + 0.3;
      s.fillEdge.scale.y = hgt; s.fillEdge.position.y = hgt / 2 + 0.3;
      if (sensing === "estimate") { const lo = (lot.range[0] * (s.occ / lot.occ)) * levelH + 0.3; s.fillLow.position.y = lo; }
      const st = s.occ >= 0.95 ? "error" : s.occ >= 0.7 ? "warning" : "positive";
      s.fillMat.color.copy(C[st]); s.fillEdgeMat.color.copy(C[st]);
      s.fillMat.opacity = (sensing === "estimate" ? 0.08 : 0.16) * (dim ? 0.3 : 1);
      s.fillEdgeMat.opacity = (sensing === "estimate" ? 0.35 : 0.7) * (dim ? 0.3 : 1);
    }
    s.tiles.instanceColor.needsUpdate = true; s.dots.instanceColor.needsUpdate = true;
    const status = s.closed ? "neutral" : s.occ >= 0.95 ? "error" : s.occ >= 0.7 ? "warning" : "positive";
    s.outlineMat.color.copy(selected === lot.id ? C.selected : C[status]);
    const o = dim ? 0.25 : 1;
    s.spaceMat.opacity = o; s.slabMat.opacity = look === "xray" ? 0.08 : (dim ? 0.35 : 1);
    s.edgeMat.opacity = (look === "xray" ? 0.9 : 0.6) * (dim ? 0.4 : 1); s.outlineMat.opacity = dim ? 0.3 : 1;
    s.slabMat.color.copy(C.slab);
  }

  function applyLook() {
    const xray = look === "xray", dots = look === "dots";
    hospFill.opacity = xray ? 0.04 : look === "map" ? 0.35 : 0.5;
    trees.visible = !xray;
    for (const s of lots.values()) {
      s.tiles.visible = !dots; s.dots.visible = dots;
      s.slabs.forEach((m) => { if (m.isMesh) m.visible = !dots || true; });
      paintLot(s);
    }
    roadMat.opacity = 1;
    viewFor();
    if (!motion) snap();
    kick();
  }

  function snap() { camTarget.copy(wantTarget); camPos.copy(wantPos); }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const dx = insets.left + (w - insets.left - insets.right) / 2 - w / 2;
    const dy = insets.top + (h - insets.top - insets.bottom) / 2 - h / 2;
    if (dx || dy) camera.setViewOffset(w, h, -dx, -dy, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    kick();
  }

  let raf = 0, playing = false, last = 0;
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function frame(t) {
    raf = 0;
    const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    let busy = false;
    // build animation
    if (!built) {
      buildT += motion ? dt : 10;
      let i = 0;
      for (const s of lots.values()) {
        const k = Math.min(1, Math.max(0, (buildT - i * 0.12) / 0.6)); i++;
        const e = 1 - Math.pow(1 - k, 3);
        s.g.scale.set(1, Math.max(0.001, e), 1);
      }
      if (buildT > 1.4) built = true; else busy = true;
    }
    // camera ease
    const ease = motion ? 1 - Math.pow(0.0015, dt) : 1;
    camTarget.lerp(wantTarget, ease); camPos.lerp(wantPos, ease);
    if (camPos.distanceTo(wantPos) > 0.05 || camTarget.distanceTo(wantTarget) > 0.05) busy = true;
    camera.position.copy(camPos); camera.lookAt(camTarget);
    // people
    if (peopleGroup.visible) {
      const now = t / 1000;
      for (const pp of people) {
        const L = pp.L;
        if (pp.patrol && motion) {
          const a = now * 0.12 + pp.phase;
          const hw = L.w / 2 + 3, hd = L.d / 2 + 3;
          const per = 2 * (hw + hd); let u = ((a % 1) + 1) % 1 * per * 2;
          let x, z;
          if (u < 2 * hw) { x = -hw + u; z = -hd; } else if ((u -= 2 * hw) < 2 * hd) { x = hw; z = -hd + u; }
          else if ((u -= 2 * hd) < 2 * hw) { x = hw - u; z = hd; } else { u -= 2 * hw; x = -hw; z = hd - Math.min(u, 2 * hd); }
          pp.holder.position.set(L.x + x, 0, L.z + z); busy = true;
        } else {
          pp.holder.position.set(L.x + L.w / 2 + 4, 0, L.z + L.d / 2 - 1);
        }
        pp.holder.children[1].material.opacity = 0.35 + 0.25 * Math.sin(now * 2 + pp.phase);
      }
    }
    if (playing) busy = true;
    renderer.render(scene, camera);
    listeners.forEach((fn) => fn());
    if (busy) kick();
  }

  // initial
  for (const s of lots.values()) paintLot(s);
  viewFor(); camPos.copy(wantPos).multiplyScalar(1.25); camTarget.copy(wantTarget);
  new ResizeObserver(resize).observe(canvas);
  resize();

  new MutationObserver(() => { readColours(); groundMat.color.copy(C.ground); roadMat.color.copy(C.road); treeMat.color.copy(C.tree);
    hospFill.color.copy(C.slabTop); hospEdge.color.copy(C.edgeStrong);
    people.forEach((pp) => { pp.mat.color.copy(C[pp.p.kind] || C.attendant); pp.holder.children[1].material.color.copy(pp.mat.color); });
    for (const s of lots.values()) { s.edgeMat.color.copy(C.edge); paintLot(s); } kick();
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  const v = new THREE.Vector3();
  return {
    setLook(l) { look = l; applyLook(); },
    setInsets(i) { Object.assign(insets, { left: 0, right: 0, top: 0, bottom: 0 }, i); resize(); viewFor(); kick(); },
    selectLot(id) { selected = id; for (const s of lots.values()) paintLot(s); viewFor(); if (!motion) snap(); kick(); },
    get selected() { return selected; },
    setMotion(m) { motion = m; if (!m) snap(); kick(); },
    setPeople(on) { peopleGroup.visible = on; kick(); },
    setHour(h) {
      hour = h;
      for (const s of lots.values()) { s.occ = s.lot.id === "A" && h > 11.6 && h < 16 ? Math.max(occAt(s.lot, h), 0.97) : occAt(s.lot, h); paintLot(s); }
      kick();
    },
    setLive() { for (const s of lots.values()) { s.occ = s.lot.occ; paintLot(s); } kick(); },
    setClosed(id, closed) { const s = lots.get(id); s.closed = closed; paintLot(s); kick(); },
    zoomBy(f) { zoom = Math.min(2, Math.max(0.35, zoom * f)); viewFor(); if (!motion) snap(); kick(); },
    home() { zoom = 1; selected = null; for (const s of lots.values()) paintLot(s); viewFor(); if (!motion) snap(); kick(); },
    setPlaying(p) { playing = p; kick(); },
    lotTop(id) { const s = lots.get(id); return [s.lot.x, s.topY + 3, s.lot.z]; },
    project(x, y, z) {
      v.set(x, y, z).project(camera);
      return { x: (v.x + 1) / 2 * canvas.clientWidth, y: (1 - v.y) / 2 * canvas.clientHeight, behind: v.z > 1 };
    },
    onFrame(fn) { listeners.push(fn); },
    kick, resize,
  };
}
