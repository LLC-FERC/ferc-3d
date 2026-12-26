// FERC EVO NS 0150 — облегчённая 3D-сцена для первого экрана ferc.by
// Данные: реальная модель КОМПАС (серийный № 100000028), упрощённая для веба.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/+esm';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js/+esm';

const T = THREE;
const PANELS = new Set(['pan', 'fpan', 'door9', 'door10']);
const PIVOTS = { drum: [640.19, 1000, 1320], sup0: [2831.26, 523.25, 499.9], sup1: [2831.26, 1473.25, 499.9], ext0: [2303.57, 1473.25, 1659.8], ext1: [2303.57, 523.25, 1659.8] };
const MAT = { paint: [.62, .06], plastic: [.7, .03], soft: [.6, .04], copper: [.45, .55], metal: [.52, .62], blue: [.46, .3], cloth: [.92, .01], honey: [.7, .25], glass: [.12, .1] };


// компактная «студия» для отражений: светлые софтбоксы в тёмной комнате (считается один раз)
function studio() {
  const s = new T.Scene(), box = new T.BoxGeometry();
  // тёмная комната с плавным переходом к светлому верху — даёт естественный градиент на тёмных панелях
  const g = new T.SphereGeometry(30, 32, 16), col = [], p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const h = p.getY(i) / 30; const c = new T.Color().setRGB(.10, .105, .11).lerp(new T.Color(.42, .43, .45), Math.max(0, h) ** 1.4); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.rotateX(Math.PI / 2);
  s.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  const L = (x, y, z, sx, sy, sz, i, c = 0xffffff) => { const m = new T.Mesh(box, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i) })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); s.add(m); };
  L(0, 0, 16, 18, 8, .2, 2.6);               // верхний софтбокс
  L(-15, -8, 5, .2, 9, 7, 2.2, 0xfff2e2);    // тёплый ключевой слева спереди
  L(15, 8, 6, .2, 8, 5, 1.3, 0xe6eeff);      // контровой справа сзади
  L(-2, -16, 3, 22, .2, 2.2, 1.1);           // длинная полоса спереди — блик вдоль панелей
  return s;
}

// нормали по треугольникам (вершины уже разделены по направлению нормали при упрощении)
function normals(p, ind) {
  const n = new Float32Array(p.length);
  for (let j = 0; j < ind.length; j += 3) {
    const a = ind[j] * 3, b = ind[j + 1] * 3, c = ind[j + 2] * 3;
    const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    n[a] += x; n[a + 1] += y; n[a + 2] += z; n[b] += x; n[b + 1] += y; n[b + 2] += z; n[c] += x; n[c + 1] += y; n[c + 2] += z;
  }
  for (let j = 0; j < n.length; j += 3) { const l = Math.hypot(n[j], n[j + 1], n[j + 2]) || 1; n[j] /= l; n[j + 1] /= l; n[j + 2] /= l; }
  return n;
}

async function gunzip(buf) {
  const h = new Uint8Array(buf, 0, 2); if (h[0] !== 0x1f || h[1] !== 0x8b) return buf; // сервер уже распаковал
  const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));
  return await new Response(s).arrayBuffer();
}

export async function startEvoHero(opts) {
  const { stage, data, decals, decalMap, onReady, onProgress = () => {} } = opts;
  const raw = data instanceof ArrayBuffer ? data : await (await fetch(data)).arrayBuffer();
  onProgress(.35);
  const src = await gunzip(raw);
  const hl = new Uint32Array(src, 0, 1)[0];
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(src, 4, hl)));
  const OFF = 4 + hl;
  onProgress(.5);

  // ——— рендерер: умеренный DPR, без теней в реальном времени, отрисовка только по необходимости
  const dpr0 = Math.min(window.devicePixelRatio || 1, 1.5);
  const renderer = new T.WebGLRenderer({ antialias: (window.devicePixelRatio || 1) < 2, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(dpr0);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.AgXToneMapping;
  renderer.toneMappingExposure = 1.5;
  const hq = opts.quality !== 'low';
  renderer.shadowMap.enabled = hq; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
  const canvas = renderer.domElement;
  canvas.className = 'evo-cv'; canvas.id = opts.canvasId || 'evo-cv';
  canvas.setAttribute('aria-label', '3D-модель приточно-вытяжной установки FERC EVO');
  stage.appendChild(canvas);

  T.Object3D.DEFAULT_UP.set(0, 0, 1);
  const scene = new T.Scene();
  const pmrem = new T.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(studio(), .03).texture;
  pmrem.dispose();
  scene.environmentIntensity = .72;
  const key = new T.DirectionalLight(0xfff3e2, 2.9); key.position.set(2930 - 4200, 1000 - 6500, 7800); key.target.position.set(2930, 1000, 900); scene.add(key, key.target);
  key.castShadow = hq; Object.assign(key.shadow.camera, { left: -4200, right: 4200, top: 3200, bottom: -3200, near: 4000, far: 18000 });
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -.0004; key.shadow.normalBias = 6; key.shadow.radius = 4;
  const rim = new T.DirectionalLight(0xbcd2ff, 1.1); rim.position.set(6000, 5000, 3000); scene.add(rim);
  scene.add(new T.HemisphereLight(0xeef2f6, 0x24282d, .25));

  const camera = new T.PerspectiveCamera(24, 1, 50, 60000);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = .08;
  controls.enablePan = false; controls.enableZoom = false; // на главной колесо листает страницу
  controls.minPolarAngle = .55; controls.maxPolarAngle = 1.52;
  controls.rotateSpeed = .6;

  // ——— материалы: один на тип, цвет — в вершинах
  // текстура оцинковки (кристаллы цинка) — генерируется в браузере, 0 байт трафика
  const spangle = (() => {
    const N = 256, G = 10, c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d'), img = x.createImageData(N, N), seeds = [];
    for (let i = 0; i < G * G; i++) seeds.push([Math.random(), Math.random(), .55 + Math.random() * .45, Math.random() * 6.28]);
    for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
      const u = px / N * G, v = py / N * G, gi = Math.floor(u), gj = Math.floor(v); let best = 99, b2 = 99, s = null;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        const ci = gi + di, cj = gj + dj, sd = seeds[((ci + G) % G) * G + (cj + G) % G];
        const dx = ci + sd[0] - u, dy = cj + sd[1] - v, d = dx * dx + dy * dy;
        if (d < best) { b2 = best; best = d; s = sd; } else if (d < b2) b2 = d;
      }
      const edge = Math.min(1, (Math.sqrt(b2) - Math.sqrt(best)) * 6);
      const grain = Math.cos((u * Math.cos(s[3]) + v * Math.sin(s[3])) * 9) * .04;
      const g = Math.round(255 * Math.min(1, (s[2] + grain) * (.84 + .16 * edge)));
      const k = (py * N + px) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = g; img.data[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t;
  })();
  // трипланарная проекция: у CAD-геометрии нет развёртки, рисунок ложится по координатам
  function triplanar(m, scale, amp, rough) {
    m.onBeforeCompile = sh => {
      sh.uniforms.tSp = { value: spangle };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; varying vec3 vWN;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec4 wp4 = vec4(transformed, 1.0); vec3 wn3 = objectNormal;
          #ifdef USE_INSTANCING
            wp4 = instanceMatrix * wp4; wn3 = mat3(instanceMatrix) * wn3;
          #endif
          vWP = (modelMatrix * wp4).xyz; vWN = normalize(mat3(modelMatrix) * wn3);`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tSp; varying vec3 vWP; varying vec3 vWN; float spg;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 bw = abs(normalize(vWN)); bw /= (bw.x + bw.y + bw.z);
          spg = texture2D(tSp, vWP.yz * ${scale}).r * bw.x + texture2D(tSp, vWP.xz * ${scale}).r * bw.y + texture2D(tSp, vWP.xy * ${scale}).r * bw.z;
          diffuseColor.rgb *= mix(${1 - amp}, ${1 + amp * .5}, spg);`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor *= mix(${1 - rough}, ${1 + rough}, spg);`);
    };
    m.customProgramCacheKey = () => 'tri' + scale + amp + rough;
    return m;
  }
  const mcache = {};
  const atlas = decals ? await new T.TextureLoader().loadAsync(decals) : null;
  if (atlas) { atlas.colorSpace = T.SRGBColorSpace; atlas.anisotropy = 4; }
  function mat(type) {
    if (mcache[type]) return mcache[type];
    const [roughness, metalness] = MAT[type] || [.6, .2];
    let m;
    if (type === 'decal') m = new T.MeshStandardMaterial({ map: atlas, color: 0xe2e5e8, roughness: .3, metalness: .88, envMapIntensity: 2.3, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -2 });
    else m = new T.MeshStandardMaterial({ roughness, metalness, vertexColors: true });
    if (type === 'metal') triplanar(m, .004, .1, .12);               // оцинковка: крупный «цветок» цинка
    if (type === 'paint') { m.color.setHex(0x7d7b78); triplanar(m, .02, .03, .1); } // антрацит, лёгкая «апельсиновая корка»
    if (type === 'glass') { m.transparent = true; m.opacity = .35; m.depthWrite = false; }
    // смотровое окно: тонированный поликарбонат с бликом, за ним — темнота секции
    if (type === 'sightGlass') { m = new T.MeshStandardMaterial({ color: 0x141a1f, roughness: .04, metalness: .15, transparent: true, opacity: .8, envMapIntensity: 3 }); }
    // обечайка окна: сатинированный алюминий, без яркого блеска
    // воздушный клапан: алюминиевый профиль, гладкий, без рисунка оцинковки
    if (type === 'alu') { m = new T.MeshStandardMaterial({ color: 0x80858a, roughness: .42, metalness: .9, envMapIntensity: 1 }); }
    // корпус сервопривода: литой алюминий, матовый после дробеструйки; крышка чуть глаже
    if (type === 'aluCast') { m = new T.MeshStandardMaterial({ color: 0x75797d, roughness: .58, metalness: .88 }); }
    if (type === 'aluLid') { m = new T.MeshStandardMaterial({ color: 0x7f8387, roughness: .42, metalness: .88 }); }
    if (type === 'sightRing') { m = new T.MeshStandardMaterial({ color: 0x26292d, roughness: .5, metalness: .25 }); }
    return mcache[type] = m;
  }

  const root = new T.Group(); scene.add(root);
  const groups = {};
  const group = name => {
    if (groups[name]) return groups[name];
    const g = new T.Group(); g.name = name;
    if (PIVOTS[name]) g.position.set(...PIVOTS[name]);
    root.add(g); return groups[name] = g;
  };
  const merge = {};
  const M = new T.Matrix4();
  let step = 0;
  for (const p of meta.parts) {
    const n = p.n;
    const dq = new Uint16Array(src, OFF + p.p, n * 3);
    const ci = new (n < 65536 ? Uint16Array : Uint32Array)(src, OFF + p.i, p.ni);
    const ind = new (n < 65536 ? Uint16Array : Uint32Array)(p.ni);
    for (let j = 0, hw = 0; j < p.ni; j++) { const v = hw - ci[j]; ind[j] = v; if (v === hw) hw++; }
    const q = new Uint16Array(n * 3), pos = new Float32Array(n * 3);
    for (let l = 0; l < 3; l++) { let a = 0; const s0 = p.lo[l], k = p.sz[l] / 65535; for (let j = 0; j < n; j++) { a = (a + dq[l * n + j]) & 65535; q[j * 3 + l] = a; pos[j * 3 + l] = s0 + a * k; } }
    const nr = normals(pos, ind);
    const col = new Uint8Array(n * 3), c = new T.Color('#' + p.c);
    const rgb = [c.r, c.g, c.b].map(v => Math.round(v * 255));
    for (let j = 0; j < n; j++) col.set(rgb, j * 3);
    let uv = null;
    if (p.t === 'decal' && decalMap[p.k]) {
      const [u0, v0, w, h] = decalMap[p.k]; uv = new Float32Array(n * 2);
      for (let j = 0; j < n; j++) { uv[j * 2] = u0 + q[j * 3] / 65535 * w; uv[j * 2 + 1] = v0 + q[j * 3 + 1] / 65535 * h; }
    } else if (p.t === 'decal') continue;
    // внутренний кронштейн ручки: в реальности закрыт ручкой; после упрощения сетки «просвечивал» светлыми бликами — не рисуем
    if (p.k === 'PULL_INNER_BRACKET_KNOB_FORMED') continue;
    const m = mat(p.k === 'OBP45_PC' ? 'sightGlass' : p.k === 'OBP45_flange' ? 'sightRing'
      : /_PRO_(CAST|LID)$/.test(p.k) ? (p.k.endsWith('LID') ? 'aluLid' : 'aluCast')
      : /^(BLADE|LIP|KV_(END|TOP|SIDE|DRIVE|MID)|LINK|MX_(U|LOW|TOP))/.test(p.k) ? 'alu' : p.t);
    for (const [rootName, sig, tot, ptr] of p.b) {
      const arr = new Float32Array(src, OFF + ptr, tot * 12), pv = PIVOTS[rootName] || [0, 0, 0];
      const inst = tot > 2 || uv || p.t === 'glass';
      let im;
      if (inst) {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.BufferAttribute(pos, 3));
        g.setAttribute('normal', new T.BufferAttribute(nr, 3));
        if (!uv) g.setAttribute('color', new T.BufferAttribute(col, 3, true)); else g.setAttribute('uv', new T.BufferAttribute(uv, 2));
        g.setIndex(new T.BufferAttribute(ind, 1));
        im = new T.InstancedMesh(g, m, tot);
      }
      for (let j = 0; j < tot; j++) {
        const o = arr.subarray(j * 12, j * 12 + 12);
        M.set(o[0], o[1], o[2], o[3] - pv[0], o[4], o[5], o[6], o[7] - pv[1], o[8], o[9], o[10], o[11] - pv[2], 0, 0, 0, 1);
        if (inst) im.setMatrixAt(j, M);
        else {
          const id = rootName + '|' + m.uuid;
          const bag = merge[id] || (merge[id] = { root: rootName, m, n: 0, ni: 0, items: [] });
          bag.n += n; bag.ni += p.ni; bag.items.push({ pos, nr, col, ind, e: M.clone().elements });
        }
      }
      if (inst) { im.computeBoundingSphere(); im.renderOrder = uv ? 2 : 0; group(rootName).add(im); }
    }
    if (++step % 120 === 0) { onProgress(.5 + .35 * step / meta.parts.length); await new Promise(r => setTimeout(r)); }
  }
  for (const bag of Object.values(merge)) {
    const P = new Float32Array(bag.n * 3), N = new Float32Array(bag.n * 3), C = new Uint8Array(bag.n * 3);
    const I = new (bag.n < 65536 ? Uint16Array : Uint32Array)(bag.ni);
    let pp = 0, qq = 0;
    for (const { pos, nr, col, ind, e } of bag.items) {
      for (let j = 0; j < pos.length; j += 3) {
        const x = pos[j], y = pos[j + 1], z = pos[j + 2], a = nr[j], b = nr[j + 1], cc = nr[j + 2];
        for (let l = 0; l < 3; l++) { P[pp + j + l] = e[l] * x + e[l + 4] * y + e[l + 8] * z + e[l + 12]; N[pp + j + l] = e[l] * a + e[l + 4] * b + e[l + 8] * cc; }
      }
      C.set(col, pp); const base = pp / 3; for (let j = 0; j < ind.length; j++) I[qq++] = ind[j] + base; pp += pos.length;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3));
    g.setAttribute('color', new T.BufferAttribute(C, 3, true)); g.setIndex(new T.BufferAttribute(I, 1));
    g.computeBoundingSphere();
    group(bag.root).add(new T.Mesh(g, bag.m)); bag.items.length = 0;
  }
  // рёбра теплообменников — простые блоки
  for (const [lo, hi] of meta.blocks) {
    const s = new T.Vector3(...hi).sub(new T.Vector3(...lo));
    const o = new T.Mesh(new T.BoxGeometry(s.x - .5, s.y - .3, s.z - .5), new T.MeshStandardMaterial({ color: 0xc9d3d8, roughness: .55, metalness: .4 }));
    o.position.copy(new T.Vector3(...lo).lerp(new T.Vector3(...hi), .5)); group('heat').add(o);
  }
  onProgress(.92);

  // тени: считаются один раз (и при открытии панелей), в остальное время не пересчитываются
  root.traverse(o => { if (o.isMesh) { const tr = o.material.transparent || o.material === mcache.decal; o.castShadow = !tr; o.receiveShadow = !tr; } });
  const home0 = { az: -0.62 };
  let REFL = null, WALL = 17000;
  if (!opts.studio) {
  {
    // пол: тёмный круг, мягко растворяется в фоне страницы, принимает тень установки
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const gr = x.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, '#666'); gr.addColorStop(.85, '#000'); gr.addColorStop(1, '#000');
    x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
    const fm = new T.MeshStandardMaterial({ color: 0x1e2126, roughness: .7, metalness: .0, transparent: true, alphaMap: new T.CanvasTexture(c), depthWrite: false });
    const floor = new T.Mesh(new T.CircleGeometry(4300, 64), fm); floor.scale.set(1.25, .8, 1);
    floor.position.set(2930, 1000, -2); floor.receiveShadow = hq; floor.renderOrder = -1; root.add(floor);
  }
  // ——— мягкая контактная тень (одна текстура, без shadow map)
  {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
    const g = x.createRadialGradient(128, 64, 4, 128, 64, 124); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(.6, 'rgba(0,0,0,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 128);
    const sh = new T.Mesh(new T.PlaneGeometry(8200, 3900), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false }));
    sh.position.set(2930, 1000, -2); root.add(sh);
  }

  } else {
    // ——— студия: полированный бетонный пол, круговая стена-циклорама, фирменная жёлтая LED-линия, отражение в полу
    const pro = opts.studio === 'pro';
    const BGC = pro ? 0x111214 : 0x151618;
    renderer.setClearColor(BGC, 1);
    scene.fog = new T.Fog(BGC, 12000, 30000);
    const S = new T.Group(); S.position.set(2830, 1000, 0); scene.add(S);
    const tex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 8; } return t; };
    // бетон: заполнитель, облачность, следы затирки, деформационные швы
    const conc = tex(1024, 1024, (g, w, h) => {
      g.fillStyle = pro ? '#2a2c2f' : '#2f3134'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 70; i++) { const x = Math.random() * w, y = Math.random() * h, r = 60 + Math.random() * 220, gr = g.createRadialGradient(x, y, 0, x, y, r), l = Math.random() < .5;
        gr.addColorStop(0, l ? `rgba(255,255,255,${pro ? .035 : .06})` : `rgba(0,0,0,${pro ? .07 : .09})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr;
        for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { g.save(); g.translate(dx, dy); g.fillRect(x - r, y - r, 2 * r, 2 * r); g.restore(); } }
      g.lineCap = 'round'; for (let i = 0; i < 55; i++) { const x = Math.random() * w, y = Math.random() * h, r = 80 + Math.random() * 200, a = Math.random() * 6.28;
        g.strokeStyle = `rgba(255,255,255,${(pro ? .006 : .015) + Math.random() * (pro ? .01 : .02)})`; g.lineWidth = 14 + Math.random() * 26; g.beginPath(); g.arc(x, y, r, a, a + .6 + Math.random() * .8); g.stroke(); }
      for (let i = 0; i < 26000; i++) { const v = Math.random() < .5 ? 255 : 0; g.fillStyle = `rgba(${v},${v},${v},${.04 + Math.random() * .12})`; const r = .4 + Math.random() * 1.6; g.fillRect(Math.random() * w, Math.random() * h, r, r); }
      if (!pro) { g.fillStyle = 'rgba(10,10,12,.55)'; for (const p of [0, 512]) { g.fillRect(p, 0, 2.2, h); g.fillRect(0, p, w, 2.2); } }
    }, 12);
    const floor = new T.Mesh(new T.PlaneGeometry(54000, 54000), new T.MeshLambertMaterial({ map: conc, color: pro ? 0x7a7a7a : 0x8c8c8c, transparent: true, opacity: pro ? .8 : .88 }));
    floor.receiveShadow = hq; S.add(floor);
    // контактная тень под установкой
    const csh = new T.Mesh(new T.PlaneGeometry(6900, 2850), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: .85, fog: false, map: tex(512, 256, (g, w, h) => {
      g.filter = 'blur(26px)'; g.fillStyle = 'rgba(0,0,0,.9)'; g.fillRect(w * .13, h * .22, w * .74, h * .56); g.filter = 'blur(6px)'; g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(w * .17, h * .32, w * .66, h * .36); }) }));
    csh.position.z = 3; csh.renderOrder = 2; S.add(csh);
    // циклорама (цилиндр строится с осью Y и разворачивается: Y → Z)
    WALL = 17300;
    const cyl = (r, hgt, t0, tl, mat) => { const g = new T.CylinderGeometry(r, r, hgt, 220, 1, true, t0, tl); g.rotateX(Math.PI / 2); return new T.Mesh(g, mat); };
    let wallMat;
    if (pro) {
      // стена с мягкой «подсветкой» за установкой — классический предметный кадр
      const thc = (Math.PI + home0.az) / (Math.PI * 2);
      const wt = tex(1024, 512, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0b0c0e'); gr.addColorStop(.55, '#141619'); gr.addColorStop(.8, '#1a1c20'); gr.addColorStop(.93, '#131416'); gr.addColorStop(1, '#111214'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        // контровое свечение за установкой
        g.save(); g.translate(thc * w, h * .74); g.scale(1, 1.7); const r = 140;
        const sp = g.createRadialGradient(0, 0, 0, 0, 0, r); sp.addColorStop(0, 'rgba(118,124,134,.34)'); sp.addColorStop(.5, 'rgba(78,83,92,.13)'); sp.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = sp; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore();
      });
      wallMat = new T.MeshBasicMaterial({ map: wt, side: T.BackSide, fog: false });
    } else wallMat = new T.MeshStandardMaterial({ color: 0x2a2b2e, roughness: .95, metalness: 0, side: T.BackSide });
    const wall = cyl(WALL, 13500, 0, Math.PI * 2, wallMat); wall.position.z = 6750; S.add(wall);
    // жёлтая LED-линия на стене, за установкой, и её отражение в полу
    const TH = Math.PI + home0.az, TL = pro ? 2.9 : 2.3, LY = pro ? 3900 : 3700;
    const ledM = new T.MeshBasicMaterial({ color: new T.Color(1.0, .78, .12).multiplyScalar(pro ? 1.7 : 1.45), toneMapped: false, side: T.DoubleSide, fog: false });
    const led = cyl(WALL - 120, pro ? 34 : 52, TH - TL / 2, TL, ledM); led.position.z = LY; S.add(led);
    const haloT = tex(64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(237,192,28,0)'); gr.addColorStop(.5, 'rgba(237,192,28,.55)'); gr.addColorStop(1, 'rgba(237,192,28,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const haloM = new T.MeshBasicMaterial({ map: haloT, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, opacity: pro ? .42 : .32, fog: false });
    const halo = cyl(WALL - 180, pro ? 1700 : 1350, TH - TL / 2, TL, haloM); halo.position.z = LY; S.add(halo);
    const ledR = led.clone(); ledR.position.z = -LY; S.add(ledR);
    const haloR = halo.clone(); haloR.material = haloM.clone(); haloR.material.opacity = pro ? .26 : .2; haloR.position.z = -LY; S.add(haloR);
    // пятно мягкого света на полу
    const pool = new T.Mesh(new T.PlaneGeometry(13500, 9000), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, map: tex(512, 512, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, `rgba(255,250,240,${pro ? .085 : .05})`); gr.addColorStop(1, 'rgba(255,250,240,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) }));
    pool.position.set(300, -450, 4); S.add(pool);
    const fill = new T.DirectionalLight(0xdfe8ff, .35); fill.position.set(2830 - 9000, 1000 + 4500, 3800); scene.add(fill);
    // отражение установки в полу (на слабых устройствах — без него)
    if (opts.reflect ?? hq) {
      REFL = root.clone(); REFL.scale.z = -1; REFL.position.z = -6;
      REFL.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
      scene.add(REFL);
    }
  }
  renderer.shadowMap.needsUpdate = true;

  // ——— камера и кадрирование: модель занимает заданную долю кадра и смещена (например, вправо от текста)
  const center = new T.Vector3(2830, 1000, 1200);
  controls.target.copy(center);
  const home = { az: -0.62, pol: opts.studio ? 1.37 : 1.2 };
  let dist = 13600, fr = { fx: .5, fy: .5, fill: .62 };
  function setView(az, pol, d = dist) {
    camera.position.set(center.x + d * Math.sin(pol) * Math.sin(az), center.y - d * Math.sin(pol) * Math.cos(az), center.z + d * Math.cos(pol));
    camera.lookAt(center);
  }
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    fr = Object.assign({ fx: .5, fy: .5, fill: .62, fillV: .7 }, opts.frame ? opts.frame(w, h) : {});
    const tv = Math.tan(T.MathUtils.degToRad(camera.fov / 2)), th = tv * camera.aspect;
    dist = Math.max(6900 / (fr.fill * 2 * th), 4300 / (fr.fillV * 2 * tv));
    camera.setViewOffset(w, h, -(fr.fx - .5) * w, -(fr.fy - .5) * h, w, h);
    if (scene.fog) { scene.fog.near = dist * 1.15; scene.fog.far = dist + WALL * 1.02; }
    camera.updateProjectionMatrix();
    const off = camera.position.clone().sub(center); if (off.length() > 1 && !intro) camera.position.copy(center).add(off.setLength(dist));
    dirty = true;
  }
  let dirty = true;
  // вступление: камера плавно «подлетает» к установке
  const reduce0 = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let intro = opts.intro && !reduce0 ? { t: 0, dur: 2.6 } : null;
  setView(home.az, home.pol);
  new ResizeObserver(resize).observe(stage); resize();
  if (intro) { controls.enabled = false; setView(home.az - 1.05, home.pol - .28, dist * 1.45); }
  else setView(home.az, home.pol);
  const ease = t => 1 - Math.pow(1 - t, 3.2);

  // ——— «Заглянуть внутрь»: панели стороны обслуживания уходят вперёд, вентиляторы и ротор вращаются
  let open = 0, goal = 0, spin = 0;
  const panelGroups = Object.values(groups).filter(g => PANELS.has(g.name));
  const fade = [];
  for (const g of panelGroups) g.traverse(o => { if (o.material && !o.material.userData.cl) { o.material = o.material.clone(); o.material.userData.cl = 1; o.material.transparent = true; fade.push(o.material); } });
  function setInside(v) { goal = v ? 1 : 0; dirty = true; kick(); }

  // ——— цикл: только когда видно, вкладка активна и есть движение
  const onR = []; let shadowPending = false, lastR = 0, visible = true, raf = 0, last = performance.now(), idleT = 0, interacting = false, slow = 0;
  const io = new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) kick(); }, { threshold: .05 });
  io.observe(stage);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });
  controls.addEventListener('start', () => { interacting = true; idleT = 0; kick(); });
  controls.addEventListener('end', () => { interacting = false; });
  controls.addEventListener('change', () => { dirty = true; });
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let sway = 0;
  function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(t) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    if (intro) {
      if (!intro.s) intro.s = t; intro.t = (t - intro.s) / 1000; const k = ease(Math.min(1, intro.t / intro.dur));
      setView(home.az - 1.05 * (1 - k), home.pol - .28 * (1 - k), dist * (1 + .45 * (1 - k)));
      rim.intensity = 1.1 + 2.2 * Math.sin(Math.PI * Math.min(1, intro.t / intro.dur)); // блик пробегает по корпусу
      dirty = true;
      if (intro.t >= intro.dur) { intro = null; controls.enabled = true; controls.update(); opts.onIntroEnd && opts.onIntroEnd(); }
    }
    // плавное «дыхание» камеры в покое
    if (!interacting && !reduce && !intro) {
      idleT += dt;
      if (idleT > 2.5) { sway += dt * .16; const cp = camera.position, az = Math.atan2(cp.x - center.x, -(cp.y - center.y)); const target = home.az + Math.sin(sway) * .22; const d = (target - az) * Math.min(1, dt * 1.2); if (Math.abs(d) > 1e-5) { rotAz(d); dirty = true; } }
    }
    if (Math.abs(goal - open) > .001) { open += (goal - open) * Math.min(1, dt * 4.5); dirty = true; }
    else open = goal;
    for (const g of panelGroups) g.position.y = -open * 900;
    if (Math.abs(goal - open) > .001 || shadowPending) { renderer.shadowMap.needsUpdate = true; shadowPending = Math.abs(goal - open) > .001; }
    for (const m of fade) { m.opacity = 1 - open; m.depthWrite = open < .5; }
    for (const g of panelGroups) g.visible = open < .985;
    spin = open;
    if (spin > .01) { for (const k of ['sup0', 'sup1']) groups[k] && (groups[k].rotation.x += dt * 9 * spin); for (const k of ['ext0', 'ext1']) groups[k] && (groups[k].rotation.x -= dt * 9 * spin); groups.drum && (groups.drum.rotation.x += dt * .8 * spin); dirty = true; }
    if (!intro && controls.update()) dirty = true;
    if (REFL) for (const c of REFL.children) { const g = groups[c.name]; if (g) { c.position.copy(g.position); c.rotation.copy(g.rotation); c.visible = g.visible; } }
    const idleOnly = !interacting && Math.abs(goal - open) < .001 && spin < .01;
    if (dirty && idleOnly && t - lastR < 32) { raf = requestAnimationFrame(tick); return; } // в покое — не чаще 30 кадров/с
    if (dirty) {
      lastR = t; const t0 = performance.now(); renderer.render(scene, camera); dirty = false; for (const f of onR) f();
      // адаптивное качество: если кадр тяжёлый — снижаем разрешение
      const ft = performance.now() - t0; slow = slow * .9 + (ft > 22 ? 1 : 0) * .1;
      if (slow > .6 && renderer.getPixelRatio() > .75) { renderer.setPixelRatio(Math.max(.75, renderer.getPixelRatio() - .25)); resize(); slow = 0; }
    }
    raf = requestAnimationFrame(tick);
  }
  function rotAz(d) {
    const off = camera.position.clone().sub(controls.target); off.applyAxisAngle(new T.Vector3(0, 0, 1), d); camera.position.copy(controls.target).add(off);
  }
  // первый кадр — синхронно, затем сообщаем о готовности
  renderer.render(scene, camera);
  onProgress(1);
  onReady && onReady();
  kick();
  const v3 = new T.Vector3(), toCam = new T.Vector3();
  function project(p, normal) {
    v3.set(p[0], p[1], p[2]); const vis = !normal || toCam.copy(camera.position).sub(v3).dot(new T.Vector3(...normal)) > 0;
    v3.project(camera); return { x: (v3.x + 1) / 2 * stage.clientWidth, y: (1 - v3.y) / 2 * stage.clientHeight, visible: vis && v3.z < 1 };
  }
  return { setInside, renderer, scene, camera, controls, project, onRender: f => { onR.push(f); f(); }, stats: () => renderer.info.render };
}
