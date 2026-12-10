// =============================================================================
// 極光白晝 ‧ 3D 雙層極限生態觀測箱 (Three.js r128)
// 1. 【地表 -200°C & 萬年冰蓋】：上方窒素冰原＋動態極光白晝＋半透明結晶冰蓋保溫毯
// 2. 【地核熱液 ➔ 發光苔】：100°C+ 黑煙囪溫差驅動 Seebeck 生物電流，菌絲網與呼吸孢囊固碳
// 3. 【發光苔 ➔ 微型冰蝦】：半透明節肢冰蝦啃食孢子，腹腔發光並以脈衝游動散發微電場
// 4. 【微型冰蝦 ➔ 電感魚】：無眼高水合膠質銀鮫以羅倫氏觸鬚定位，突刺放電捕食並守護螺旋卵鞘
// 5. 【物質閉環 & 起源序幕】：深海雪沉積回歸裂隙閉環；支援 3D 流浪行星撞擊起源動畫
// =============================================================================

let appState = 'SIMULATION';   // 'SIMULATION' | 'PROLOGUE'
let cameraMode = 'DUAL';       // 'DUAL' | 'SUBTERRANEAN' | 'SURFACE'
let showFoodChain = false;
let ventTemp = 120;
const ambientTemp = 2.8;

// Three.js 核心
let scene, camera, renderer, controls, clock;
let prologueScene, prologueCamera;
let glowTexture = null;
let basaltBumpTex = null;
let organicBumpTex = null;
let ringGlowTex = null;

// 相機平滑過渡目標
let camTransition = {
  active: false,
  targetPos: new THREE.Vector3(0, 1.35, 11.4),
  targetLook: new THREE.Vector3(0.4, 0.3, 0),
  progress: 1
};

// 場景環境與光照
let abyssalFog;
let ventLights = [];
let auroraMat = null;
let iceCapLight = null;
let electricFlashLight = null;
let waterShafts = [];

// 生態主體
let hydrothermalSystem = null;
let mossColony = null;
let eggNest = null;
let electricFish = null;
let shrimps = [];
let marineSnow = null;
let sporeBursts = [];
let shockwaves = [];
let lightningArcs = [];
let foodChain3D = null;
let prologue3D = null;

// 滑鼠互動判定 (區分旋轉拖曳 vs 點擊投餵)
let pointerDownPos = { x: 0, y: 0 };
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

// 音效系統 (Web Audio)
let audioCtx = null;
let soundEnabled = false;
let droneOsc = null;
let droneGain = null;
let electricOsc = null;
let electricGain = null;

// -----------------------------------------------------------------------------
// 確定性地形雜訊 (讓黑煙囪、發光苔與卵囊精準紮根在 3D 玄武岩面上)
// -----------------------------------------------------------------------------
function getSeabedHeight(x, z) {
  const base = -3.15;
  const ridge1 = Math.sin(x * 0.36 + z * 0.22) * 0.35;
  const ridge2 = Math.cos(x * 0.78 - z * 0.54) * 0.16;
  const canyon = Math.pow(Math.min(1, Math.abs(x + 0.6) / 11.0), 1.6) * 1.15;
  // 右側熱液隆起丘
  const dx = x - 2.35;
  const dz = z - 0.15;
  const ventMound = Math.exp(-(dx * dx + dz * dz) / 7.5) * 0.85;
  // 後壁包圍感
  const backWall = z < -4.5 ? Math.pow((-4.5 - z) / 6.0, 1.5) * 2.2 : 0;
  return base + ridge1 + ridge2 + canyon + ventMound + backWall;
}

function getIceCeilingHeight(x, z) {
  const stalactite =
    Math.sin(x * 0.85) * Math.cos(z * 0.75) * 0.28 +
    Math.sin(x * 1.9 + z * 1.4) * 0.12;
  return 2.85 + stalactite;
}

function createSoftGlowTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.7)');
  grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.18)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

// 程式化玄武岩裂紋與礦物顆粒凹凸貼圖 (增加海底真實岩石質感)
function createBasaltBumpTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#606060';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random() * 3.5 + 0.6;
    const v = Math.floor(Math.random() * 140 + 40);
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // 細微岩層裂隙
  ctx.strokeStyle = 'rgba(20,20,20,0.55)';
  for (let k = 0; k < 45; k++) {
    ctx.lineWidth = Math.random() * 1.6 + 0.4;
    ctx.beginPath();
    let x = Math.random() * size;
    let y = Math.random() * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (Math.random() - 0.5) * 32;
      y += (Math.random() - 0.5) * 32;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  return tex;
}

// 程式化生物組織與角質紋理貼圖
function createOrganicBumpTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 3) {
    const v = 110 + Math.floor(Math.sin(y * 0.35) * 30);
    ctx.fillStyle = `rgba(${v},${v},${v},0.45)`;
    ctx.fillRect(0, y, size, 1.5);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// 柔和電場波紋圓環貼圖 (取代生硬幾何線框環)
function createElectricRingTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const grad = ctx.createRadialGradient(cx, cx, size * 0.12, cx, cx, size * 0.49);
  grad.addColorStop(0.0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.08)');
  grad.addColorStop(0.78, 'rgba(255,255,255,0.92)');
  grad.addColorStop(0.88, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

// -----------------------------------------------------------------------------
// 初始化 Three.js 雙層生態場景
// -----------------------------------------------------------------------------
function initScene() {
  const container = document.getElementById('canvas-container');
  clock = new THREE.Clock();
  glowTexture = createSoftGlowTexture();
  basaltBumpTex = createBasaltBumpTexture();
  organicBumpTex = createOrganicBumpTexture();
  ringGlowTex = createElectricRingTexture();

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0x03060b);
  abyssalFog = new THREE.FogExp2(0x040912, 0.038);
  scene.fog = abyssalFog;

  camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 160);
  camera.position.set(0, 1.35, 11.4);

  renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  container.appendChild(renderer.domElement);

  controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.055;
  controls.minDistance = 4.2;
  controls.maxDistance = 24;
  controls.maxPolarAngle = Math.PI * 0.85;
  controls.minPolarAngle = Math.PI * 0.08;
  controls.target.set(0.4, 0.3, 0);
  controls.addEventListener('start', () => {
    camTransition.active = false;
  });

  // 1. 戲劇化深海與極光多層光照
  const hemiLight = new THREE.HemisphereLight(0x3a76a8, 0x160a0d, 0.92);
  scene.add(hemiLight);

  iceCapLight = new THREE.PointLight(0x88d8f5, 2.3, 18);
  iceCapLight.position.set(-1.5, 2.4, 2.0);
  scene.add(iceCapLight);

  const deepWaterFill = new THREE.PointLight(0x1f628a, 1.6, 16);
  deepWaterFill.position.set(-3.5, -0.5, 2.5);
  scene.add(deepWaterFill);

  const mossLight = new THREE.PointLight(0xc838ff, 5.2, 15);
  mossLight.position.set(2.3, -1.5, 0.6);
  scene.add(mossLight);

  // 電感魚放電瞬間照亮整片海底岩石的閃電光源
  electricFlashLight = new THREE.PointLight(0x7beeff, 0, 15);
  scene.add(electricFlashLight);

  // 2. 地質層：下方深海玄武岩峽谷 + 水下光束 + 中層萬年冰蓋 + 上方 -200°C 極光夜空
  buildBasaltSeabed();
  buildAbyssalWaterFeel();
  buildGlacialIceCap();
  buildSurfaceAuroraSky();

  // 3. 熱液黑煙囪系統
  hydrothermalSystem = new HydrothermalSystem();
  scene.add(hydrothermalSystem.group);

  // 4. 發光苔有機菌絲群落
  mossColony = new LuminescentMoss3D(2.35, 0.15);
  scene.add(mossColony.group);

  // 5. 電感魚螺旋角質卵鞘
  eggNest = new ChimaeraEgg3D(4.45, 1.45);
  scene.add(eggNest.group);

  // 6. 透明膠質無眼電感魚
  electricFish = new GalvanicChimaera3D(-1.8, -0.3, 0.4);
  scene.add(electricFish.group);

  // 7. 微型冰蝦群落
  for (let i = 0; i < 20; i++) {
    shrimps.push(
      new MicroShrimp3D(
        THREE.MathUtils.randFloat(0.2, 4.6),
        THREE.MathUtils.randFloat(-2.1, 0.6),
        THREE.MathUtils.randFloat(-2.2, 2.5)
      )
    );
  }

  // 8. 3D 深海有機碎屑雪
  marineSnow = new MarineSnow3D(340);
  scene.add(marineSnow.points);

  // 9. 3D 食物鏈能量光流可視化
  foodChain3D = new FoodChainVisualizer3D();
  scene.add(foodChain3D.group);

  // 10. 3D 起源序幕場景
  prologue3D = new CosmicPrologue3D();

  // 事件綁定
  window.addEventListener('resize', onWindowResize);
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
}

// 深海冰下透光水柱 (丁達爾效應) — 立刻帶來置身深海的沉浸感
function buildAbyssalWaterFeel() {
  const shaftSpecs = [
    { x: -3.2, z: -1.4, rTop: 0.35, rBot: 1.5, h: 5.8, rotZ: 0.14 },
    { x: -0.6, z: -2.2, rTop: 0.45, rBot: 1.9, h: 6.0, rotZ: 0.08 },
    { x: 1.8, z: -1.8, rTop: 0.3, rBot: 1.4, h: 5.8, rotZ: -0.06 },
    { x: -4.8, z: 0.8, rTop: 0.28, rBot: 1.2, h: 5.6, rotZ: 0.16 }
  ];

  shaftSpecs.forEach((s, idx) => {
    const geo = new THREE.CylinderGeometry(s.rTop, s.rBot, s.h, 20, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x62bfe6,
      transparent: true,
      opacity: 0.036,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(s.x, 0.1, s.z);
    mesh.rotation.z = s.rotZ;
    scene.add(mesh);
    waterShafts.push({ mesh, baseX: s.x, phase: idx * 1.4 });
  });
}

function buildBasaltSeabed() {
  const geo = new THREE.PlaneGeometry(36, 36, 110, 110);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    // 加上細碎火山岩崎嶇起伏
    const crag = Math.sin(x * 2.6 + z * 1.9) * 0.055 + Math.cos(x * 4.2 - z * 3.8) * 0.025;
    const y = getSeabedHeight(x, z) + crag;
    pos.setY(i, y);

    // 靠近熱液區帶有玄武岩礦物銅赭色，遠處為深海玄武青黑
    const distVent = Math.hypot(x - 2.35, z - 0.15);
    const heat = Math.exp(-(distVent * distVent) / 10.5);
    const ripple = Math.sin(x * 1.1 + z * 0.9) * 0.5 + 0.5;
    const r = THREE.MathUtils.lerp(0.09, 0.28, heat) + ripple * 0.03;
    const g = THREE.MathUtils.lerp(0.15, 0.16, heat) + ripple * 0.035;
    const b = THREE.MathUtils.lerp(0.22, 0.14, heat) + ripple * 0.04;
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    bumpMap: basaltBumpTex,
    bumpScale: 0.16,
    roughness: 0.88,
    metalness: 0.15
  });
  const mesh = new THREE.Mesh(geo, mat);
  scene.add(mesh);

  // 主地熱裂隙＋分岐熔礦細脈 (真實火山海底岩縫)
  const fissurePaths = [
    [
      new THREE.Vector3(2.35, getSeabedHeight(2.35, 0.15) + 0.05, 0.15),
      new THREE.Vector3(1.1, getSeabedHeight(1.1, 0.6) + 0.04, 0.6),
      new THREE.Vector3(-0.4, getSeabedHeight(-0.4, 0.95) + 0.04, 0.95),
      new THREE.Vector3(-2.1, getSeabedHeight(-2.1, 0.3) + 0.04, 0.3)
    ],
    [
      new THREE.Vector3(1.55, getSeabedHeight(1.55, -0.65) + 0.04, -0.65),
      new THREE.Vector3(0.4, getSeabedHeight(0.4, -1.2) + 0.04, -1.2),
      new THREE.Vector3(-1.3, getSeabedHeight(-1.3, -1.8) + 0.04, -1.8)
    ]
  ];
  fissurePaths.forEach((pts, idx) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const fGeo = new THREE.TubeGeometry(curve, 36, idx === 0 ? 0.042 : 0.024, 6, false);
    const fMat = new THREE.MeshBasicMaterial({
      color: 0xe66d28,
      transparent: true,
      opacity: idx === 0 ? 0.72 : 0.5,
      blending: THREE.AdditiveBlending
    });
    scene.add(new THREE.Mesh(fGeo, fMat));
  });

  // 崎嶇玄武岩礁群＋散落火山碎石 (打造真實海底地貌)
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x141720,
    bumpMap: basaltBumpTex,
    bumpScale: 0.12,
    roughness: 0.92,
    metalness: 0.12,
    flatShading: true
  });

  // 散落於河床上的中小型火山岩塊與礦物礫石
  for (let i = 0; i < 24; i++) {
    const rx = THREE.MathUtils.randFloat(-7.5, 7.5);
    const rz = THREE.MathUtils.randFloat(-5.5, 4.5);
    const sz = THREE.MathUtils.randFloat(0.14, 0.48);
    const bGeo = new THREE.DodecahedronGeometry(sz, 0);
    const bMesh = new THREE.Mesh(bGeo, rockMat);
    bMesh.position.set(rx, getSeabedHeight(rx, rz) + sz * 0.28, rz);
    bMesh.scale.set(1.2, 0.65, 1.0);
    bMesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    scene.add(bMesh);
  }
}

function buildGlacialIceCap() {
  // 1. 下緣萬年冰蓋保溫毯 (半透明晶體冰蓋與垂吊冰柱)
  const iceGeo = new THREE.PlaneGeometry(38, 38, 64, 64);
  iceGeo.rotateX(Math.PI / 2); // 朝下
  const pos = iceGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, getIceCeilingHeight(x, z));
  }
  iceGeo.computeVertexNormals();

  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0x7bc6e6,
    emissive: 0x102e42,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.05,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide
  });
  scene.add(new THREE.Mesh(iceGeo, iceMat));

  // 垂吊折射冰錐 (Stalactites)
  const icicleMat = new THREE.MeshPhysicalMaterial({
    color: 0xaee6fa,
    emissive: 0x1a4866,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    transparent: true,
    opacity: 0.52
  });
  for (let i = 0; i < 42; i++) {
    const ix = THREE.MathUtils.randFloat(-12, 12);
    const iz = THREE.MathUtils.randFloat(-10, 6);
    const h = THREE.MathUtils.randFloat(0.45, 1.45);
    const r = THREE.MathUtils.randFloat(0.06, 0.22);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 5), icicleMat);
    const ceilY = getIceCeilingHeight(ix, iz);
    cone.position.set(ix, ceilY - h * 0.45, iz);
    cone.rotation.x = Math.PI;
    scene.add(cone);
  }

  // 2. 上層地表：-200°C 氮冰原表面 (與下緣之間形成厚實冰蓋層)
  const surfGeo = new THREE.PlaneGeometry(42, 42, 64, 64);
  surfGeo.rotateX(-Math.PI / 2);
  const sPos = surfGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const x = sPos.getX(i);
    const z = sPos.getZ(i);
    const drift = Math.sin(x * 0.42) * Math.cos(z * 0.35) * 0.22 + Math.sin(x * 1.1 - z) * 0.08;
    sPos.setY(i, 3.75 + drift);
  }
  surfGeo.computeVertexNormals();

  const surfMat = new THREE.MeshStandardMaterial({
    color: 0x9cbdd4,
    emissive: 0x122638,
    emissiveIntensity: 0.4,
    roughness: 0.65,
    metalness: 0.08,
    transparent: true,
    opacity: 0.68
  });
  scene.add(new THREE.Mesh(surfGeo, surfMat));

  // 冰蓋剖面邊緣發光晶線 (讓「天然保溫毯」夾層在雙層視角裡清楚可見)
  const rimGeo = new THREE.BoxGeometry(36, 0.05, 0.05);
  const rimMat = new THREE.MeshBasicMaterial({
    color: 0x8be2ff,
    transparent: true,
    opacity: 0.35
  });
  const lowerRim = new THREE.Mesh(rimGeo, rimMat);
  lowerRim.position.set(0, 2.85, 7.5);
  scene.add(lowerRim);
}

function buildSurfaceAuroraSky() {
  // 1. 星空 (地表極夜中的清晰銀河繁星)
  const starCount = 1100;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(THREE.MathUtils.randFloat(0.05, 1.0)); // 分布於上方天穹
    const r = THREE.MathUtils.randFloat(38, 65);
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi) + 4.0;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

    const tint = Math.random();
    starCol[i * 3] = tint > 0.7 ? 1.0 : 0.78;
    starCol[i * 3 + 1] = tint > 0.4 ? 0.9 : 0.85;
    starCol[i * 3 + 2] = 1.0;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.24,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    map: glowTexture,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  scene.add(new THREE.Points(starGeo, starMat));

  // 2. 動態 GLSL 極光白晝光幕 (於冰蓋上方飄動，從雙層全覽或地表都能看到)
  const auroraGeo = new THREE.PlaneGeometry(46, 11, 80, 16);
  const aPos = auroraGeo.attributes.position;
  for (let i = 0; i < aPos.count; i++) {
    const x = aPos.getX(i);
    const zCurve = Math.sin(x * 0.14) * 4.5 - 12.0;
    aPos.setZ(i, zCurve);
  }
  auroraGeo.computeVertexNormals();

  auroraMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uHeat: { value: 0.35 }
    },
    vertexShader: `
      varying vec2 vUv;
      uniform float uTime;
      void main() {
        vUv = uv;
        vec3 p = position;
        p.z += sin(p.x * 0.25 + uTime * 0.45) * 1.4;
        p.y += cos(p.x * 0.18 - uTime * 0.3) * 0.4;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform float uHeat;
      void main() {
        float wave1 = sin(vUv.x * 11.0 + uTime * 0.7) * 0.5 + 0.5;
        float wave2 = sin(vUv.x * 23.0 - uTime * 1.1) * 0.5 + 0.5;
        float curtains = pow(wave1 * 0.65 + wave2 * 0.35, 2.0);
        float verticalFade = smoothstep(0.0, 0.25, vUv.y) * pow(1.0 - vUv.y, 1.6);
        float edgeFade = smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.85, vUv.x);

        vec3 emerald = vec3(0.22, 0.92, 0.76);
        vec3 violet = vec3(0.68, 0.35, 0.96);
        vec3 col = mix(emerald, violet, smoothstep(0.35, 0.9, vUv.y));

        float alpha = curtains * verticalFade * edgeFade * (0.55 + uHeat * 0.45);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });

  const aurora1 = new THREE.Mesh(auroraGeo, auroraMat);
  aurora1.position.set(0, 9.8, 0);
  scene.add(aurora1);

  const aurora2 = new THREE.Mesh(auroraGeo, auroraMat);
  aurora2.position.set(3, 11.2, -5.5);
  aurora2.rotation.y = 0.22;
  scene.add(aurora2);
}

// =============================================================================
// 地熱黑煙囪系統 (HydrothermalSystem)
// =============================================================================
class HydrothermalSystem {
  constructor() {
    this.group = new THREE.Group();
    this.vents = [
      { x: 2.35, z: 0.15, h: 1.55, rTop: 0.22, rBot: 0.62 },
      { x: 1.55, z: -0.65, h: 1.05, rTop: 0.15, rBot: 0.42 },
      { x: 3.15, z: -0.45, h: 0.9, rTop: 0.14, rBot: 0.38 }
    ];
    this.mainOrifice = new THREE.Vector3();

    const chimneyMat = new THREE.MeshStandardMaterial({
      color: 0x1a1216,
      roughness: 0.95,
      metalness: 0.18,
      flatShading: true
    });

    this.vents.forEach((v, idx) => {
      const baseY = getSeabedHeight(v.x, v.z);
      const geo = new THREE.CylinderGeometry(v.rTop, v.rBot, v.h, 9, 4);
      const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        pos.setX(i, pos.getX(i) + THREE.MathUtils.randFloat(-0.04, 0.04));
        pos.setZ(i, pos.getZ(i) + THREE.MathUtils.randFloat(-0.04, 0.04));
      }
      geo.computeVertexNormals();

      const mesh = new THREE.Mesh(geo, chimneyMat);
      mesh.position.set(v.x, baseY + v.h * 0.45, v.z);
      this.group.add(mesh);

      const topY = baseY + v.h * 0.92;
      if (idx === 0) this.mainOrifice.set(v.x, topY, v.z);

      // 噴口熱礦物發光環
      const glowRing = new THREE.Mesh(
        new THREE.CircleGeometry(v.rTop * 0.9, 16),
        new THREE.MeshBasicMaterial({
          color: 0xff7b29,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide
        })
      );
      glowRing.rotation.x = -Math.PI / 2;
      glowRing.position.set(v.x, topY + 0.02, v.z);
      this.group.add(glowRing);

      // 局部熱泉暖光點光源
      if (idx < 2) {
        const light = new THREE.PointLight(0xff7733, idx === 0 ? 3.8 : 1.8, idx === 0 ? 11 : 6);
        light.position.set(v.x, topY + 0.4, v.z);
        this.group.add(light);
        ventLights.push(light);
      }
    });

    // 熱液煙羽粒子 (上升的硫化礦物煙塵)
    this.smokeCount = 130;
    const sPos = new Float32Array(this.smokeCount * 3);
    const sCol = new Float32Array(this.smokeCount * 3);
    this.smokeData = [];
    for (let i = 0; i < this.smokeCount; i++) {
      const p = this.resetParticle(i, true);
      sPos[i * 3] = p.x;
      sPos[i * 3 + 1] = p.y;
      sPos[i * 3 + 2] = p.z;
      sCol[i * 3] = 1.0;
      sCol[i * 3 + 1] = 0.45;
      sCol[i * 3 + 2] = 0.2;
    }
    this.smokeGeo = new THREE.BufferGeometry();
    this.smokeGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    this.smokeGeo.setAttribute('color', new THREE.BufferAttribute(sCol, 3));

    const smokeMat = new THREE.PointsMaterial({
      size: 0.34,
      vertexColors: true,
      transparent: true,
      opacity: 0.48,
      map: glowTexture,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.smokePoints = new THREE.Points(this.smokeGeo, smokeMat);
    this.group.add(this.smokePoints);
  }

  resetParticle(idx, init = false) {
    const v = this.vents[idx % this.vents.length];
    const baseY = getSeabedHeight(v.x, v.z) + v.h * 0.92;
    const life = init ? Math.random() : 0;
    const data = {
      ox: v.x + THREE.MathUtils.randFloat(-0.08, 0.08),
      oy: baseY,
      oz: v.z + THREE.MathUtils.randFloat(-0.08, 0.08),
      vy: THREE.MathUtils.randFloat(0.018, 0.042),
      driftX: THREE.MathUtils.randFloat(-0.006, 0.006),
      driftZ: THREE.MathUtils.randFloat(-0.006, 0.006),
      life,
      maxLife: THREE.MathUtils.randFloat(1.4, 2.8)
    };
    this.smokeData[idx] = data;
    return new THREE.Vector3(data.ox, data.oy + life * 2.5, data.oz);
  }

  update(dt, temp) {
    const heatMult = THREE.MathUtils.mapLinear(temp, 100, 300, 0.8, 2.2);
    ventLights.forEach((l, i) => {
      l.intensity = (i === 0 ? 3.2 : 1.5) * heatMult + Math.sin(clock.elapsedTime * 4 + i) * 0.25;
    });

    const pos = this.smokeGeo.attributes.position;
    const col = this.smokeGeo.attributes.color;
    for (let i = 0; i < this.smokeCount; i++) {
      const d = this.smokeData[i];
      d.life += dt * heatMult;
      if (d.life > d.maxLife) {
        this.resetParticle(i, false);
        continue;
      }
      const t = d.life / d.maxLife;
      const y = d.oy + d.life * d.vy * 45;
      const swirl = Math.sin(y * 2.2 + clock.elapsedTime * 1.5 + i) * 0.14 * t;
      pos.setXYZ(i, d.ox + d.driftX * d.life * 40 + swirl, y, d.oz + d.driftZ * d.life * 40);

      // 剛噴出為熾熱橘金，上升遇冷轉為暗紫灰礦物雲
      const fade = Math.sin(t * Math.PI);
      col.setXYZ(i, THREE.MathUtils.lerp(1.0, 0.25, t) * fade, THREE.MathUtils.lerp(0.45, 0.28, t) * fade, THREE.MathUtils.lerp(0.15, 0.45, t) * fade);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
  }
}

// =============================================================================
// 生產者：3D 有機菌絲發光苔 (LuminescentMoss3D)
// =============================================================================
class LuminescentMoss3D {
  constructor(cx, cz) {
    this.center = new THREE.Vector3(cx, getSeabedHeight(cx, cz), cz);
    this.group = new THREE.Group();
    this.sporophytes = [];
    this.isBleeding = false;
    this.bleedTimer = 0;

    // 1. 貼合玄武岩坡面的發光菌絲脈絡網 (Mycelium Web)
    const webVertices = [];
    const nodeAnchors = [];
    for (let i = 0; i < 42; i++) {
      const ang = (i / 42) * Math.PI * 2 + Math.random() * 0.3;
      const rad = THREE.MathUtils.randFloat(0.45, 2.25);
      const x = cx + Math.cos(ang) * rad;
      const z = cz + Math.sin(ang) * rad;
      const y = getSeabedHeight(x, z) + 0.03;
      nodeAnchors.push(new THREE.Vector3(x, y, z));
    }
    for (let i = 0; i < nodeAnchors.length; i++) {
      for (let j = i + 1; j < nodeAnchors.length; j++) {
        if (nodeAnchors[i].distanceTo(nodeAnchors[j]) < 0.95) {
          webVertices.push(nodeAnchors[i].x, nodeAnchors[i].y, nodeAnchors[i].z);
          webVertices.push(nodeAnchors[j].x, nodeAnchors[j].y, nodeAnchors[j].z);
        }
      }
    }
    const webGeo = new THREE.BufferGeometry();
    webGeo.setAttribute('position', new THREE.Float32BufferAttribute(webVertices, 3));
    this.webMat = new THREE.LineBasicMaterial({
      color: 0x9b55e8,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending
    });
    this.group.add(new THREE.LineSegments(webGeo, this.webMat));

    // 2. 細長菌絲莖＋呼吸脈動半透明「溫差發電囊」
    const stalkMat = new THREE.LineBasicMaterial({
      color: 0x5c367a,
      transparent: true,
      opacity: 0.85
    });
    const capsuleGeo = new THREE.SphereGeometry(0.055, 10, 10);
    capsuleGeo.scale(0.8, 1.35, 0.8);

    for (let i = 0; i < 55; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = THREE.MathUtils.randFloat(0.35, 1.95);
      const bx = cx + Math.cos(ang) * rad;
      const bz = cz + Math.sin(ang) * rad;
      const by = getSeabedHeight(bx, bz);
      const h = THREE.MathUtils.randFloat(0.35, 0.92);
      const leanX = THREE.MathUtils.randFloat(-0.18, 0.18);
      const leanZ = THREE.MathUtils.randFloat(-0.18, 0.18);

      const linePos = new Float32Array(6 * 3);
      const sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute('position', new THREE.BufferAttribute(linePos, 3));
      const stalkLine = new THREE.Line(sGeo, stalkMat);
      this.group.add(stalkLine);

      const capMat = new THREE.MeshPhysicalMaterial({
        color: 0x3a1c54,
        emissive: 0xa44dff,
        emissiveIntensity: 2.6,
        roughness: 0.2,
        transparent: true,
        opacity: 0.82
      });
      const capMesh = new THREE.Mesh(capsuleGeo, capMat);
      this.group.add(capMesh);

      this.sporophytes.push({
        base: new THREE.Vector3(bx, by, bz),
        h,
        leanX,
        leanZ,
        phase: Math.random() * Math.PI * 2,
        stalkGeo: sGeo,
        capMesh,
        capMat,
        tipPos: new THREE.Vector3(bx, by + h, bz)
      });
    }

    // 3. 溫差微電流光粒 (沿菌絲往上湧入孢蒴)
    this.sparkCount = 48;
    const spPos = new Float32Array(this.sparkCount * 3);
    this.sparks = [];
    for (let i = 0; i < this.sparkCount; i++) {
      this.sparks.push({
        sporoIdx: Math.floor(Math.random() * this.sporophytes.length),
        prog: Math.random(),
        spd: THREE.MathUtils.randFloat(0.4, 0.9)
      });
    }
    this.sparkGeo = new THREE.BufferGeometry();
    this.sparkGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
    const sparkMat = new THREE.PointsMaterial({
      size: 0.08,
      color: 0xffd27a,
      transparent: true,
      opacity: 0.9,
      map: glowTexture,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.group.add(new THREE.Points(this.sparkGeo, sparkMat));

    // 高能紫光洩壓光源
    this.bleedLight = new THREE.PointLight(0xc266ff, 0, 8);
    this.bleedLight.position.set(cx, this.center.y + 0.9, cz);
    this.group.add(this.bleedLight);
  }

  update(dt, temp) {
    const t = clock.elapsedTime;
    const deltaNorm = THREE.MathUtils.clamp((temp - ambientTemp - 60) / 220, 0.15, 1.0);

    if (this.bleedTimer > 0) {
      this.bleedTimer -= dt;
      if (this.bleedTimer <= 0) {
        this.isBleeding = false;
      }
    }

    this.webMat.opacity = this.isBleeding ? 0.92 : 0.34 + Math.sin(t * 1.8) * 0.08;
    this.bleedLight.intensity = this.isBleeding ? 3.8 : 0.0;

    // 更新每一株菌絲與發電囊泡
    for (let s of this.sporophytes) {
      const swayX = Math.sin(t * 1.2 + s.phase) * 0.08 + s.leanX;
      const swayZ = Math.cos(t * 1.0 + s.phase) * 0.08 + s.leanZ;
      const pos = s.stalkGeo.attributes.position;

      for (let k = 0; k < 6; k++) {
        const u = k / 5;
        const px = s.base.x + swayX * u * u;
        const py = s.base.y + s.h * u;
        const pz = s.base.z + swayZ * u * u;
        pos.setXYZ(k, px, py, pz);
        if (k === 5) s.tipPos.set(px, py, pz);
      }
      pos.needsUpdate = true;

      s.capMesh.position.copy(s.tipPos);
      const breath = 1.0 + Math.sin(t * 2.8 + s.phase) * (0.1 + deltaNorm * 0.12);
      s.capMesh.scale.setScalar(breath);
      s.capMat.emissiveIntensity = this.isBleeding
        ? 2.4
        : 0.75 + deltaNorm * 0.8 + Math.sin(t * 3.0 + s.phase) * 0.25;
    }

    // 更新溫差電流粒子
    const spPos = this.sparkGeo.attributes.position;
    for (let i = 0; i < this.sparkCount; i++) {
      const sp = this.sparks[i];
      sp.prog += dt * sp.spd * (0.6 + deltaNorm * 1.6);
      if (sp.prog >= 1.0) {
        sp.prog = 0;
        sp.sporoIdx = Math.floor(Math.random() * this.sporophytes.length);
      }
      const s = this.sporophytes[sp.sporoIdx];
      const u = sp.prog;
      const x = THREE.MathUtils.lerp(s.base.x, s.tipPos.x, u);
      const y = THREE.MathUtils.lerp(s.base.y, s.tipPos.y, u);
      const z = THREE.MathUtils.lerp(s.base.z, s.tipPos.z, u);
      spPos.setXYZ(i, x, y, z);
    }
    spPos.needsUpdate = true;
  }

  triggerVioletBleed() {
    this.isBleeding = true;
    this.bleedTimer = 2.6;
  }

  burstSpores() {
    for (let i = 0; i < 95; i++) {
      const s = this.sporophytes[Math.floor(Math.random() * this.sporophytes.length)];
      sporeBursts.push(new SporeParticle3D(s.tipPos));
    }
  }
}

class SporeParticle3D {
  constructor(origin) {
    this.pos = origin.clone();
    this.vel = new THREE.Vector3(
      THREE.MathUtils.randFloat(-0.9, 0.9),
      THREE.MathUtils.randFloat(0.6, 1.8),
      THREE.MathUtils.randFloat(-0.9, 0.9)
    );
    this.life = 1.0;
    const mat = new THREE.SpriteMaterial({
      map: glowTexture,
      color: 0xd98cff,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending
    });
    this.sprite = new THREE.Sprite(mat);
    this.sprite.position.copy(this.pos);
    this.sprite.scale.setScalar(0.36);
    scene.add(this.sprite);
  }

  update(dt) {
    this.vel.multiplyScalar(0.96);
    this.vel.y += 0.18 * dt;
    this.pos.addScaledVector(this.vel, dt);
    this.life -= dt * 0.28;
    this.sprite.position.copy(this.pos);
    this.sprite.material.opacity = Math.max(0, this.life * 0.9);
    return this.life > 0;
  }

  dispose() {
    scene.remove(this.sprite);
    this.sprite.material.dispose();
  }
}

// =============================================================================
// 電感魚螺旋角質卵鞘 (ChimaeraEgg3D - 美人魚的錢包)
// =============================================================================
class ChimaeraEgg3D {
  constructor(x, z) {
    this.pos = new THREE.Vector3(x, getSeabedHeight(x, z) + 0.32, z);
    this.group = new THREE.Group();
    this.group.position.copy(this.pos);
    this.group.rotation.set(0.15, -0.4, 0.22);

    // 1. 紡錘形半透明角質卵鞘
    const profile = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const y = (t - 0.5) * 0.65;
      const r = Math.sin(t * Math.PI) * 0.16;
      profile.push(new THREE.Vector2(r, y));
    }
    const shellGeo = new THREE.LatheGeometry(profile, 18);
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: 0x164a62,
      emissive: 0x0b2a3b,
      emissiveIntensity: 0.45,
      roughness: 0.22,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide
    });
    this.group.add(new THREE.Mesh(shellGeo, shellMat));

    // 2. 螺旋角質稜脊
    const ridgeMat = new THREE.LineBasicMaterial({
      color: 0x62c5eb,
      transparent: true,
      opacity: 0.45
    });
    for (let k = 0; k < 2; k++) {
      const pts = [];
      for (let i = 0; i <= 28; i++) {
        const t = i / 28;
        const a = t * Math.PI * 4 + k * Math.PI;
        const r = Math.sin(t * Math.PI) * 0.168;
        pts.push(new THREE.Vector3(Math.cos(a) * r, (t - 0.5) * 0.65, Math.sin(a) * r));
      }
      const rGeo = new THREE.BufferGeometry().setFromPoints(pts);
      this.group.add(new THREE.Line(rGeo, ridgeMat));
    }

    // 3. 四角錨定捲鬚
    const tendrilMat = new THREE.LineBasicMaterial({
      color: 0x529cb8,
      transparent: true,
      opacity: 0.6
    });
    [
      [0.08, -0.28, 0.35, -0.5, 0.2],
      [-0.08, -0.28, -0.35, -0.5, -0.18],
      [0.06, 0.28, 0.28, 0.55, 0.15],
      [-0.06, 0.28, -0.28, 0.55, -0.15]
    ].forEach(([sx, sy, ex, ey, ez]) => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, sy, 0),
        new THREE.Vector3((sx + ex) * 0.6, (sy + ey) * 0.5, ez * 0.6),
        new THREE.Vector3(ex, ey, ez)
      ]);
      const tGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(10));
      this.group.add(new THREE.Line(tGeo, tendrilMat));
    });

    // 4. 內部搏動胚胎剪影
    const embryoMat = new THREE.MeshBasicMaterial({
      color: 0xffb35c,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending
    });
    this.embryoMesh = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), embryoMat);
    this.group.add(this.embryoMesh);
  }

  update() {
    const beat = 1.0 + Math.sin(clock.elapsedTime * 3.2) * 0.18;
    this.embryoMesh.scale.set(beat, beat * 1.25, beat);
  }
}

// =============================================================================
// 頂級捕食者：3D 透明膠質無眼電感銀鮫 (GalvanicChimaera3D)
// =============================================================================
class GalvanicChimaera3D {
  constructor(x, y, z) {
    this.group = new THREE.Group();
    this.numSegs = 24;
    this.segLen = 0.21;
    this.segs = [];
    for (let i = 0; i < this.numSegs; i++) {
      this.segs.push(new THREE.Vector3(x - i * this.segLen, y, z));
    }

    this.vel = new THREE.Vector3(0.035, 0, 0.01);
    this.target = new THREE.Vector3(1.2, -0.4, 0.6);
    this.state = 'CRUISE';
    this.metabolicMode = 'LOW';
    this.maxSpeed = 0.042;
    this.finCycle = 0;
    this.guardTheta = 0;
    this.energyAbsorption = 0;
    this.stalkingTarget = null;

    // 銀鮫體態半徑分佈 (流線鼻吻 -> 圓頂膠質胸腹 -> 細長鞭狀鼠尾)
    this.radii = [];
    for (let i = 0; i < this.numSegs; i++) {
      const t = i / (this.numSegs - 1);
      let r;
      if (t < 0.1) r = THREE.MathUtils.lerp(0.09, 0.34, t / 0.1);
      else if (t < 0.28) r = THREE.MathUtils.lerp(0.34, 0.31, (t - 0.1) / 0.18);
      else if (t < 0.65) r = THREE.MathUtils.lerp(0.31, 0.095, (t - 0.28) / 0.37);
      else r = THREE.MathUtils.lerp(0.095, 0.015, (t - 0.65) / 0.35);
      this.radii.push(r);
    }

    // 1. 外層：高水合半透明膠質體層 (動態管狀網格)
    this.radialSegs = 12;
    const vertCount = this.numSegs * this.radialSegs;
    const bodyPos = new Float32Array(vertCount * 3);
    const indices = [];
    for (let i = 0; i < this.numSegs - 1; i++) {
      for (let j = 0; j < this.radialSegs; j++) {
        const nextJ = (j + 1) % this.radialSegs;
        const a = i * this.radialSegs + j;
        const b = (i + 1) * this.radialSegs + j;
        const c = (i + 1) * this.radialSegs + nextJ;
        const d = i * this.radialSegs + nextJ;
        indices.push(a, b, d, b, c, d);
      }
    }
    this.bodyGeo = new THREE.BufferGeometry();
    this.bodyGeo.setAttribute('position', new THREE.BufferAttribute(bodyPos, 3));
    this.bodyGeo.setIndex(indices);

    const gelMat = new THREE.MeshPhysicalMaterial({
      color: 0x3ba8d8,
      emissive: 0x0d3652,
      emissiveIntensity: 0.75,
      roughness: 0.12,
      metalness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.bodyMesh = new THREE.Mesh(this.bodyGeo, gelMat);
    this.group.add(this.bodyMesh);

    // 2. 內層：若隱若現的發光軟骨脊柱與顱內電感神經節 (無五官符號)
    const spinePos = new Float32Array(this.numSegs * 3);
    this.spineGeo = new THREE.BufferGeometry();
    this.spineGeo.setAttribute('position', new THREE.BufferAttribute(spinePos, 3));
    this.spineMat = new THREE.LineBasicMaterial({
      color: 0x8ef2ff,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending
    });
    this.group.add(new THREE.Line(this.spineGeo, this.spineMat));

    this.neuroCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 10, 10),
      new THREE.MeshBasicMaterial({
        color: 0x80e8ff,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending
      })
    );
    this.neuroCore.scale.set(1.4, 0.85, 0.9);
    this.group.add(this.neuroCore);

    // 3. 頭部羅倫氏壺腹感應微孔 (獵捕時閃爍)
    this.poreCount = 14;
    const porePos = new Float32Array(this.poreCount * 3);
    this.poreGeo = new THREE.BufferGeometry();
    this.poreGeo.setAttribute('position', new THREE.BufferAttribute(porePos, 3));
    this.poreMat = new THREE.PointsMaterial({
      size: 0.055,
      color: 0xa6f4ff,
      transparent: true,
      opacity: 0.7,
      map: glowTexture,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.group.add(new THREE.Points(this.poreGeo, this.poreMat));

    // 4. 寬大薄透「蝶翼狀胸鰭」＋放射狀鰭條
    const finMat = new THREE.MeshPhysicalMaterial({
      color: 0x56c5f0,
      emissive: 0x174d73,
      emissiveIntensity: 0.55,
      roughness: 0.15,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.pectoralWings = [-1, 1].map((side) => {
      const geo = new THREE.BufferGeometry();
      // 7x4 網格構成扇形翼膜
      const cols = 7;
      const rows = 4;
      const pArr = new Float32Array(cols * rows * 3);
      const idx = [];
      for (let r = 0; r < rows - 1; r++) {
        for (let c = 0; c < cols - 1; c++) {
          const a = r * cols + c;
          const b = r * cols + c + 1;
          const cc = (r + 1) * cols + c;
          const d = (r + 1) * cols + c + 1;
          idx.push(a, cc, b, b, cc, d);
        }
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
      geo.setIndex(idx);
      const mesh = new THREE.Mesh(geo, finMat);
      this.group.add(mesh);
      return { side, geo, cols, rows };
    });

    // 5. 四條流體慣性電感觸鬚
    this.barbels = [
      { ang: -0.52, len: 0.72, joints: 7, nodes: [] },
      { ang: 0.52, len: 0.72, joints: 7, nodes: [] },
      { ang: -0.2, len: 1.05, joints: 9, nodes: [] },
      { ang: 0.2, len: 1.05, joints: 9, nodes: [] }
    ];
    this.barbels.forEach((b) => {
      for (let i = 0; i < b.joints; i++) b.nodes.push(new THREE.Vector3(x, y, z));
      const bPos = new Float32Array(b.joints * 3);
      b.geo = new THREE.BufferGeometry();
      b.geo.setAttribute('position', new THREE.BufferAttribute(bPos, 3));
      const line = new THREE.Line(
        b.geo,
        new THREE.LineBasicMaterial({ color: 0x74dbff, transparent: true, opacity: 0.72 })
      );
      this.group.add(line);

      b.tipSprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTexture,
          color: 0x9ef4ff,
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending
        })
      );
      b.tipSprite.scale.setScalar(0.11);
      this.group.add(b.tipSprite);
    });

    // 6. 羅倫氏主動電感掃描弧環
    this.radarRing = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.21, 24),
      new THREE.MeshBasicMaterial({
        color: 0x7be8ff,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
      })
    );
    this.group.add(this.radarRing);

    // 7. 魚體微弱冷光點光源 (照亮經過的岩石與孢子)
    this.fishLight = new THREE.PointLight(0x5fd8ff, 1.4, 5.5);
    this.group.add(this.fishLight);
  }

  toggleGuardEgg() {
    this.state = this.state === 'GUARD_EGG' ? 'CRUISE' : 'GUARD_EGG';
  }

  sense(shrimpList, eggObj) {
    const head = this.segs[0];

    if (this.state === 'GUARD_EGG') {
      this.guardTheta += 0.016;
      this.target.set(
        eggObj.pos.x + Math.cos(this.guardTheta) * 1.85,
        eggObj.pos.y + 0.45 + Math.sin(this.guardTheta * 2) * 0.22,
        eggObj.pos.z + Math.sin(this.guardTheta) * 1.85
      );
      this.stalkingTarget = null;
      return;
    }

    let closest = null;
    let minD = 4.8;
    for (let s of shrimpList) {
      const d = head.distanceTo(s.pos);
      if (d < minD) {
        minD = d;
        closest = s;
      }
    }
    this.stalkingTarget = closest;

    if (closest) {
      this.target.copy(closest.pos);
      if (minD < 1.2) {
        this.state = 'STRIKE';
        if (minD < 0.48) {
          closest.consumed = true;
          this.energyAbsorption = 1.0;
          this.dischargeStun(true);
        }
      } else {
        this.state = 'HUNT';
      }
    } else {
      this.state = 'CRUISE';
      if (head.distanceTo(this.target) < 0.9 || Math.random() < 0.008) {
        const tx = THREE.MathUtils.randFloat(-4.6, 4.2);
        const tz = THREE.MathUtils.randFloat(-3.4, 3.2);
        const floorY = getSeabedHeight(tx, tz) + 0.95;
        const ceilY = getIceCeilingHeight(tx, tz) - 0.95;
        this.target.set(tx, THREE.MathUtils.randFloat(floorY, Math.max(floorY + 0.4, ceilY)), tz);
      }
    }
  }

  update(dt) {
    const head = this.segs[0];
    const desired = new THREE.Vector3().subVectors(this.target, head);
    let speed = this.metabolicMode === 'LOW' ? this.maxSpeed : this.maxSpeed * 1.75;
    if (this.state === 'STRIKE') speed *= 1.55;

    if (desired.lengthSq() > 0.0001) {
      desired.normalize().multiplyScalar(speed);
      const steer = desired.sub(this.vel).clampLength(0, 0.0032);
      this.vel.add(steer);
    }
    this.vel.clampLength(0, speed);
    head.add(this.vel);

    // 避免穿入岩床或冰蓋
    const floorLim = getSeabedHeight(head.x, head.z) + 0.55;
    const ceilLim = getIceCeilingHeight(head.x, head.z) - 0.65;
    if (head.y < floorLim) head.y = THREE.MathUtils.lerp(head.y, floorLim, 0.25);
    if (head.y > ceilLim) head.y = THREE.MathUtils.lerp(head.y, ceilLim, 0.25);

    this.finCycle += dt * 3.6 * (speed / 0.042);

    // 更新 3D 脊柱跟隨＋流體推進擺動
    const fwd = this.vel.clone().normalize();
    const worldUp = new THREE.Vector3(0, 1, 0);
    const right = new THREE.Vector3().crossVectors(fwd, worldUp).normalize();
    if (right.lengthSq() < 0.01) right.set(1, 0, 0);

    for (let i = 1; i < this.numSegs; i++) {
      const prev = this.segs[i - 1];
      const curr = this.segs[i];
      const dir = new THREE.Vector3().subVectors(curr, prev);
      if (dir.lengthSq() < 0.00001) dir.set(-fwd.x, -fwd.y, -fwd.z);
      dir.normalize().multiplyScalar(this.segLen);

      const wave = Math.sin(this.finCycle * 1.4 - i * 0.45) * THREE.MathUtils.mapLinear(i, 1, this.numSegs - 1, 0.004, 0.045);
      dir.addScaledVector(right, wave);
      dir.normalize().multiplyScalar(this.segLen);
      curr.copy(prev).add(dir);
    }

    if (this.energyAbsorption > 0) this.energyAbsorption = Math.max(0, this.energyAbsorption - dt * 0.7);

    this.updateBodyGeometry(fwd, right);
    this.updatePectoralWings(fwd, right);
    this.updateHeadAndBarbels(fwd, right);
    this.fishLight.position.copy(head);
  }

  updateBodyGeometry(fwd, right) {
    const pos = this.bodyGeo.attributes.position;
    const spPos = this.spineGeo.attributes.position;
    const up = new THREE.Vector3().crossVectors(right, fwd).normalize();

    for (let i = 0; i < this.numSegs; i++) {
      const p = this.segs[i];
      spPos.setXYZ(i, p.x, p.y, p.z);

      let tan;
      if (i === 0) tan = fwd.clone();
      else tan = new THREE.Vector3().subVectors(this.segs[i - 1], p).normalize();

      const segR = new THREE.Vector3().crossVectors(tan, up).normalize();
      const segU = new THREE.Vector3().crossVectors(segR, tan).normalize();
      const r = this.radii[i];

      for (let j = 0; j < this.radialSegs; j++) {
        const a = (j / this.radialSegs) * Math.PI * 2;
        const rx = Math.cos(a) * r * 0.88;
        const ry = Math.sin(a) * r * 1.12;
        const vx = p.x + segR.x * rx + segU.x * ry;
        const vy = p.y + segR.y * rx + segU.y * ry;
        const vz = p.z + segR.z * rx + segU.z * ry;
        pos.setXYZ(i * this.radialSegs + j, vx, vy, vz);
      }
    }
    pos.needsUpdate = true;
    spPos.needsUpdate = true;
    this.bodyGeo.computeVertexNormals();
    this.spineMat.opacity = 0.55 + this.energyAbsorption * 0.45;
  }

  updatePectoralWings(fwd, right) {
    const baseSeg = this.segs[3];
    const flap = Math.sin(this.finCycle) * 0.42;
    const tipLag = Math.sin(this.finCycle - 0.7) * 0.28;
    const up = new THREE.Vector3().crossVectors(right, fwd).normalize();

    for (let w of this.pectoralWings) {
      const pos = w.geo.attributes.position;
      for (let r = 0; r < w.rows; r++) {
        const vSpan = r / (w.rows - 1); // 0=根部 -> 1=翼尖
        for (let c = 0; c < w.cols; c++) {
          const uChord = c / (w.cols - 1); // 0=前緣 -> 1=後緣
          const spanLen = THREE.MathUtils.lerp(0.18, 0.96, vSpan) * Math.sin(uChord * Math.PI * 0.82 + 0.25);
          const sweepBack = vSpan * 0.45 + (uChord - 0.35) * 0.65;
          const lift = Math.sin(vSpan * Math.PI * 0.5) * (flap * (1 - vSpan * 0.4) + tipLag * vSpan) * 0.55;

          const idx = r * w.cols + c;
          const px = baseSeg.x + right.x * w.side * (0.14 + spanLen) - fwd.x * sweepBack + up.x * lift;
          const py = baseSeg.y + right.y * w.side * (0.14 + spanLen) - fwd.y * sweepBack + up.y * lift;
          const pz = baseSeg.z + right.z * w.side * (0.14 + spanLen) - fwd.z * sweepBack + up.z * lift;
          pos.setXYZ(idx, px, py, pz);
        }
      }
      pos.needsUpdate = true;
      w.geo.computeVertexNormals();
    }
  }

  updateHeadAndBarbels(fwd, right) {
    const head = this.segs[0];
    const up = new THREE.Vector3().crossVectors(right, fwd).normalize();

    this.neuroCore.position.copy(head).addScaledVector(fwd, 0.02);
    this.neuroCore.material.opacity = this.state === 'HUNT' || this.state === 'STRIKE' ? 0.9 : 0.45;

    // 羅倫氏壺腹微孔分布於前吻
    const pPos = this.poreGeo.attributes.position;
    for (let i = 0; i < this.poreCount; i++) {
      const u = (i / (this.poreCount - 1) - 0.5) * 1.4;
      const v = ((i % 3) - 1) * 0.08;
      const px = head.x + fwd.x * 0.22 + right.x * u * 0.14 + up.x * v;
      const py = head.y + fwd.y * 0.22 + right.y * u * 0.14 + up.y * v;
      const pz = head.z + fwd.z * 0.22 + right.z * u * 0.14 + up.z * v;
      pPos.setXYZ(i, px, py, pz);
    }
    pPos.needsUpdate = true;
    this.poreMat.opacity = this.state === 'HUNT' ? 0.95 : 0.45;

    // 電感觸鬚水體慣性追蹤
    for (let b of this.barbels) {
      const segL = b.len / (b.joints - 1);
      const anchor = head.clone().addScaledVector(fwd, 0.15).addScaledVector(right, Math.sin(b.ang) * 0.14);
      b.nodes[0].copy(anchor);

      const pos = b.geo.attributes.position;
      pos.setXYZ(0, anchor.x, anchor.y, anchor.z);

      for (let i = 1; i < b.joints; i++) {
        const prev = b.nodes[i - 1];
        const curr = b.nodes[i];
        const sway = Math.sin(clock.elapsedTime * 3.5 + b.ang * 4 - i * 0.5) * 0.22;
        const idealDir = fwd
          .clone()
          .addScaledVector(right, Math.sin(b.ang + sway) * 0.7)
          .addScaledVector(up, Math.cos(clock.elapsedTime * 2 + i) * 0.15)
          .normalize();
        const targetPos = prev.clone().addScaledVector(idealDir, segL);
        curr.lerp(targetPos, 0.28);
        const diff = curr.clone().sub(prev);
        if (diff.lengthSq() > 0.00001) {
          diff.normalize().multiplyScalar(segL);
          curr.copy(prev).add(diff);
        }
        pos.setXYZ(i, curr.x, curr.y, curr.z);
      }
      pos.needsUpdate = true;
      b.tipSprite.position.copy(b.nodes[b.joints - 1]);
    }

    // 電感追蹤漣漪
    if (this.state === 'HUNT' && this.stalkingTarget) {
      this.radarRing.position.copy(head).addScaledVector(fwd, 0.35);
      this.radarRing.lookAt(this.stalkingTarget.pos);
      const s = 0.6 + ((clock.elapsedTime * 2.4) % 2.2);
      this.radarRing.scale.setScalar(s);
      this.radarRing.material.opacity = THREE.MathUtils.mapLinear(s, 0.6, 2.8, 0.65, 0);
    } else {
      this.radarRing.material.opacity = 0;
    }
  }

  dischargeStun(silent = false) {
    const head = this.segs[0];
    shockwaves.push(new Shockwave3D(head));
    for (let i = 0; i < 6; i++) {
      const seg = this.segs[Math.floor(Math.random() * 6)];
      const end = seg.clone().add(
        new THREE.Vector3(
          THREE.MathUtils.randFloat(-1.6, 1.6),
          THREE.MathUtils.randFloat(-1.2, 1.2),
          THREE.MathUtils.randFloat(-1.6, 1.6)
        )
      );
      lightningArcs.push(new Lightning3D(seg, end));
    }
    if (!silent) triggerDischargeSound();
  }
}

class Shockwave3D {
  constructor(origin) {
    this.life = 1.0;
    const geo = new THREE.SphereGeometry(0.35, 20, 16);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x7ae8ff,
      transparent: true,
      opacity: 0.42,
      wireframe: true,
      blending: THREE.AdditiveBlending
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.position.copy(origin);
    scene.add(this.mesh);
  }

  update(dt) {
    this.life -= dt * 1.45;
    const s = 1 + (1 - this.life) * 6.5;
    this.mesh.scale.setScalar(s);
    this.mesh.material.opacity = Math.max(0, this.life * 0.38);
    return this.life > 0;
  }

  dispose() {
    scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}

class Lightning3D {
  constructor(start, end) {
    this.life = 1.0;
    const pts = [];
    const steps = 8;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const p = new THREE.Vector3().lerpVectors(start, end, t);
      if (i > 0 && i < steps) {
        p.x += THREE.MathUtils.randFloat(-0.22, 0.22);
        p.y += THREE.MathUtils.randFloat(-0.22, 0.22);
        p.z += THREE.MathUtils.randFloat(-0.22, 0.22);
      }
      pts.push(p);
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: 0xbef6ff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending
    });
    this.line = new THREE.Line(geo, mat);
    scene.add(this.line);
  }

  update(dt) {
    this.life -= dt * 3.8;
    this.line.material.opacity = Math.max(0, this.life);
    return this.life > 0;
  }

  dispose() {
    scene.remove(this.line);
    this.line.geometry.dispose();
    this.line.material.dispose();
  }
}

// =============================================================================
// 初級消費者：3D 半透明微型冰蝦 (MicroShrimp3D)
// =============================================================================
class MicroShrimp3D {
  constructor(x, y, z) {
    this.pos = new THREE.Vector3(x, y, z);
    this.vel = new THREE.Vector3(
      THREE.MathUtils.randFloat(-0.015, 0.015),
      THREE.MathUtils.randFloat(-0.008, 0.008),
      THREE.MathUtils.randFloat(-0.015, 0.015)
    );
    this.consumed = false;
    this.gutGlow = 0;
    this.strokePhase = Math.random() * Math.PI * 2;
    this.pulseR = 0;

    this.group = new THREE.Group();

    const shellMat = new THREE.MeshPhysicalMaterial({
      color: 0x8ef2e6,
      emissive: 0x195e5c,
      emissiveIntensity: 0.45,
      roughness: 0.15,
      transparent: true,
      opacity: 0.65
    });

    // 3 節半透明幾丁質節肢
    const segSizes = [0.048, 0.038, 0.028];
    segSizes.forEach((sz, idx) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(sz, 8, 8), shellMat);
      m.scale.set(1.5, 0.85, 0.85);
      m.position.x = -idx * 0.055;
      this.group.add(m);
    });

    // 腹腔紫金發光點
    this.gutMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 6, 6),
      new THREE.MeshBasicMaterial({
        color: 0xd97cff,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending
      })
    );
    this.group.add(this.gutMesh);

    // 肌肉收縮產生的生物電場漣漪環
    this.pulseRing = new THREE.Mesh(
      new THREE.RingGeometry(0.08, 0.095, 20),
      new THREE.MeshBasicMaterial({
        color: 0x52f2dc,
        transparent: true,
        opacity: 0.4,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending
      })
    );
    this.pulseRing.rotation.x = Math.PI / 2;
    this.group.add(this.pulseRing);

    scene.add(this.group);
  }

  update(dt, predatorHead, mossPos) {
    this.strokePhase += dt * 7.5;
    const isBurst = Math.sin(this.strokePhase) > 0.82;

    // 游向發光苔覓食
    const toMoss = mossPos.clone().add(new THREE.Vector3(0, 0.65, 0)).sub(this.pos);
    if (toMoss.length() > 1.2) {
      this.vel.addScaledVector(toMoss.normalize(), isBurst ? 0.0022 : 0.0006);
    } else if (Math.random() < 0.04) {
      this.gutGlow = 1.0;
    }

    // 避開電感魚
    const dPred = this.pos.distanceTo(predatorHead);
    if (dPred < 2.2) {
      const flee = this.pos.clone().sub(predatorHead).normalize();
      this.vel.addScaledVector(flee, 0.005);
    }

    this.vel.multiplyScalar(isBurst ? 1.04 : 0.975);
    this.vel.clampLength(0, 0.032);
    this.pos.add(this.vel);

    // 邊界限制於暗河水層
    const floorY = getSeabedHeight(this.pos.x, this.pos.z) + 0.35;
    const ceilY = getIceCeilingHeight(this.pos.x, this.pos.z) - 0.45;
    this.pos.y = THREE.MathUtils.clamp(this.pos.y, floorY, ceilY);

    if (this.gutGlow > 0) this.gutGlow = Math.max(0, this.gutGlow - dt * 0.45);
    this.gutMesh.material.opacity = this.gutGlow * 0.85;

    this.pulseR += dt * (isBurst ? 1.8 : 0.9);
    if (this.pulseR > 1.6) this.pulseR = 0;
    this.pulseRing.scale.setScalar(1 + this.pulseR * 3.0);
    this.pulseRing.material.opacity = THREE.MathUtils.mapLinear(this.pulseR, 0, 1.6, 0.42, 0);

    this.group.position.copy(this.pos);
    if (this.vel.lengthSq() > 0.00001) {
      const lookTarget = this.pos.clone().add(this.vel);
      this.group.lookAt(lookTarget);
      this.group.rotateY(-Math.PI / 2);
    }
  }

  dispose() {
    scene.remove(this.group);
  }
}

// =============================================================================
// 3D 深海有機雪 (MarineSnow3D - 達成閉環沉積感)
// =============================================================================
class MarineSnow3D {
  constructor(count) {
    this.count = Math.max(count, 520);
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = THREE.MathUtils.randFloat(-12, 12);
      pos[i * 3 + 1] = THREE.MathUtils.randFloat(-2.8, 2.5);
      pos[i * 3 + 2] = THREE.MathUtils.randFloat(-8, 8);
    }
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.085,
      color: 0xa6d2e8,
      transparent: true,
      opacity: 0.42,
      map: glowTexture,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.points = new THREE.Points(this.geo, mat);
  }

  update(dt) {
    const pos = this.geo.attributes.position;
    const t = clock.elapsedTime;
    for (let i = 0; i < this.count; i++) {
      let x = pos.getX(i) + Math.sin(t * 0.4 + i) * 0.002;
      let y = pos.getY(i) - dt * 0.12;
      let z = pos.getZ(i);
      if (y < -3.0) {
        y = 2.5;
        x = THREE.MathUtils.randFloat(-12, 12);
      }
      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
  }
}

// =============================================================================
// 3D 食物鏈能量光流可視化 (FoodChainVisualizer3D)
// =============================================================================
class FoodChainVisualizer3D {
  constructor() {
    this.group = new THREE.Group();
    this.group.visible = false;
    this.links = [];

    const colors = [0xff8c3a, 0xc066ff, 0x56f0d8, 0x70d8ff];
    for (let i = 0; i < 4; i++) {
      const geo = new THREE.BufferGeometry();
      const mat = new THREE.LineBasicMaterial({
        color: colors[i],
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending
      });
      const line = new THREE.Line(geo, mat);
      const photon = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTexture,
          color: colors[i],
          transparent: true,
          opacity: 0.95,
          blending: THREE.AdditiveBlending
        })
      );
      photon.scale.setScalar(0.24);
      this.group.add(line);
      this.group.add(photon);
      this.links.push({ line, photon, offset: i * 0.25 });
    }
  }

  update(ventPos, mossPos, shrimpList, fishHead) {
    this.group.visible = showFoodChain && appState === 'SIMULATION';
    if (!this.group.visible) return;

    const sPos = shrimpList.length > 0 ? shrimpList[0].pos : mossPos.clone().add(new THREE.Vector3(-0.8, 0.8, 0.4));
    const riftPos = new THREE.Vector3(-1.2, getSeabedHeight(-1.2, 0.5) + 0.1, 0.5);

    const pairs = [
      [ventPos, mossPos.clone().add(new THREE.Vector3(0, 0.45, 0))],
      [mossPos.clone().add(new THREE.Vector3(0, 0.55, 0)), sPos],
      [sPos, fishHead],
      [fishHead, riftPos]
    ];

    const tBase = clock.elapsedTime * 0.45;
    pairs.forEach(([a, b], i) => {
      const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
      mid.y += 0.55;
      const curve = new THREE.CatmullRomCurve3([a, mid, b]);
      this.links[i].line.geometry.setFromPoints(curve.getPoints(24));
      const u = (tBase + this.links[i].offset) % 1.0;
      this.links[i].photon.position.copy(curve.getPoint(u));
    });
  }
}

// =============================================================================
// 3D 起源序幕：流浪行星彈射與冰封史詩 (CosmicPrologue3D)
// =============================================================================
class CosmicPrologue3D {
  constructor() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x020307);
    this.camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 150);
    this.camera.position.set(0, 6.5, 14);
    this.camera.lookAt(0, 0, 0);
    this.timer = 0;

    // 星空
    const stPos = new Float32Array(600 * 3);
    for (let i = 0; i < 600; i++) {
      stPos[i * 3] = THREE.MathUtils.randFloat(-45, 45);
      stPos[i * 3 + 1] = THREE.MathUtils.randFloat(-25, 25);
      stPos[i * 3 + 2] = THREE.MathUtils.randFloat(-45, -8);
    }
    const stGeo = new THREE.BufferGeometry();
    stGeo.setAttribute('position', new THREE.BufferAttribute(stPos, 3));
    this.scene.add(new THREE.Points(stGeo, new THREE.PointsMaterial({ size: 0.14, color: 0xcce8ff })));

    // 太陽
    this.sun = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0xffb347 })
    );
    this.sun.position.set(-4.2, 0.2, -2);
    this.scene.add(this.sun);
    const sunLight = new THREE.PointLight(0xffcb78, 3.2, 40);
    sunLight.position.copy(this.sun.position);
    this.scene.add(sunLight);
    this.scene.add(new THREE.AmbientLight(0x1f2d40, 0.7));

    // 地球
    this.earthMat = new THREE.MeshStandardMaterial({
      color: 0x3b96e0,
      emissive: 0x0a253d,
      roughness: 0.55
    });
    this.earth = new THREE.Mesh(new THREE.SphereGeometry(0.45, 24, 24), this.earthMat);
    this.scene.add(this.earth);

    // 外來暗巨行星
    this.rogue = new THREE.Mesh(
      new THREE.SphereGeometry(1.35, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0x261224, emissive: 0x5c183c, emissiveIntensity: 0.45, roughness: 0.85 })
    );
    this.scene.add(this.rogue);
  }

  reset() {
    this.timer = 0;
    this.earthMat.color.setHex(0x3b96e0);
    this.earthMat.emissive.setHex(0x0a253d);
  }

  update(dt) {
    this.timer += dt;
    const t = this.timer;

    if (t < 3.0) {
      // 太陽系和平繞行
      const a = t * 1.4;
      this.earth.position.set(-4.2 + Math.cos(a) * 3.2, 0.2, -2 + Math.sin(a) * 3.2);
      this.rogue.position.set(16 - t * 3.8, 1.2, 2);
    } else if (t < 7.0) {
      // 引力彈射拋離太陽系
      const p = (t - 3.0) / 4.0;
      this.rogue.position.set(4.6 - p * 12, 1.2 - p * 1.5, 2 - p * 4);
      this.earth.position.set(-1.0 + p * 8.5, 0.2 - p * 0.8, 0.6 + p * 3.8);
      // 逐漸冰封成氮冰藍白球
      this.earthMat.color.lerp(new THREE.Color(0xc2ecff), dt * 0.7);
      this.earthMat.emissive.lerp(new THREE.Color(0x1b4560), dt * 0.7);
    } else if (t < 9.5) {
      const p = (t - 7.0) / 2.5;
      this.camera.position.lerpVectors(new THREE.Vector3(0, 6.5, 14), new THREE.Vector3(7.5, -0.4, 5.2), p * 0.35);
      this.camera.lookAt(this.earth.position);
    } else {
      endCosmicPrologue();
    }
  }
}

// =============================================================================
// 相機視角切換 & 互動控制
// =============================================================================
function setTargetCameraView(mode) {
  cameraMode = mode;
  camTransition.active = true;
  camTransition.progress = 0;

  if (mode === 'DUAL') {
    camTransition.targetPos.set(0, 1.35, 11.4);
    camTransition.targetLook.set(0.4, 0.3, 0);
  } else if (mode === 'SUBTERRANEAN') {
    camTransition.targetPos.set(-1.6, -0.4, 5.8);
    camTransition.targetLook.set(1.2, -1.25, 0.2);
  } else if (mode === 'SURFACE') {
    camTransition.targetPos.set(0, 5.4, 11.8);
    camTransition.targetLook.set(0, 7.2, -6.0);
  }
}

function startCosmicPrologue() {
  prologue3D.reset();
  prologue3D.camera.position.set(0, 6.5, 14);
  prologue3D.camera.lookAt(0, 0, 0);
  appState = 'PROLOGUE';
  const skipBtn = document.getElementById('btn-skip-prologue');
  if (skipBtn) skipBtn.classList.add('visible');
}

function endCosmicPrologue() {
  appState = 'SIMULATION';
  const skipBtn = document.getElementById('btn-skip-prologue');
  if (skipBtn) skipBtn.classList.remove('visible');
}

function onPointerDown(e) {
  pointerDownPos.x = e.clientX;
  pointerDownPos.y = e.clientY;
}

function onPointerUp(e) {
  if (appState !== 'SIMULATION') return;
  const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
  if (moveDist > 6) return; // 拖曳旋轉不投餵

  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);

  // 與暗河中央水平面交會產生新微型冰蝦
  const waterPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0.6);
  const hit = new THREE.Vector3();
  if (raycaster.ray.intersectPlane(waterPlane, hit)) {
    const sx = THREE.MathUtils.clamp(hit.x, -5.5, 5.5);
    const sz = THREE.MathUtils.clamp(hit.z, -4.5, 4.5);
    const floorY = getSeabedHeight(sx, sz) + 0.45;
    shrimps.push(new MicroShrimp3D(sx, Math.max(floorY, hit.y), sz));
  }
}

function onWindowResize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (prologue3D) {
    prologue3D.camera.aspect = w / h;
    prologue3D.camera.updateProjectionMatrix();
  }
  renderer.setSize(w, h);
}

// =============================================================================
// Web Audio 深海聲納合成系統
// =============================================================================
function initAudio() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();

    droneOsc = audioCtx.createOscillator();
    droneGain = audioCtx.createGain();
    droneOsc.type = 'sine';
    droneOsc.frequency.setValueAtTime(48, audioCtx.currentTime);
    droneGain.gain.setValueAtTime(0, audioCtx.currentTime);
    droneOsc.connect(droneGain);
    droneGain.connect(audioCtx.destination);
    droneOsc.start();

    electricOsc = audioCtx.createOscillator();
    electricGain = audioCtx.createGain();
    electricOsc.type = 'triangle';
    electricOsc.frequency.setValueAtTime(240, audioCtx.currentTime);
    electricGain.gain.setValueAtTime(0, audioCtx.currentTime);
    electricOsc.connect(electricGain);
    electricGain.connect(audioCtx.destination);
    electricOsc.start();
  }
}

function toggleAudio() {
  initAudio();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  soundEnabled = !soundEnabled;
  const now = audioCtx.currentTime;
  if (soundEnabled) {
    droneGain.gain.linearRampToValueAtTime(0.055, now + 0.5);
    electricGain.gain.linearRampToValueAtTime(0.015, now + 0.5);
  } else {
    droneGain.gain.linearRampToValueAtTime(0, now + 0.3);
    electricGain.gain.linearRampToValueAtTime(0, now + 0.3);
  }
  return soundEnabled;
}

function triggerDischargeSound() {
  if (!soundEnabled || !audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(860, now);
  osc.frequency.exponentialRampToValueAtTime(90, now + 0.25);
  gain.gain.setValueAtTime(0.09, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.27);
}

function triggerSporeSound() {
  if (!soundEnabled || !audioCtx) return;
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(520, now);
  osc.frequency.exponentialRampToValueAtTime(1180, now + 0.32);
  gain.gain.setValueAtTime(0.04, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start(now);
  osc.stop(now + 0.36);
}

// =============================================================================
// 主動畫迴圈
// =============================================================================
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (appState === 'PROLOGUE') {
    prologue3D.update(dt);
    renderer.render(prologue3D.scene, prologue3D.camera);
    return;
  }

  // 平滑視角切換動畫
  if (camTransition.active) {
    camTransition.progress += dt * 1.4;
    camera.position.lerp(camTransition.targetPos, 0.075);
    controls.target.lerp(camTransition.targetLook, 0.075);
    if (
      camera.position.distanceTo(camTransition.targetPos) < 0.05 &&
      controls.target.distanceTo(camTransition.targetLook) < 0.05
    ) {
      camTransition.active = false;
    }
  }
  controls.update();

  // 依據相機高度動態調整霧濃度：地表極光視角時散霧更清澈
  const targetFog = camera.position.y > 3.2 ? 0.015 : 0.036;
  abyssalFog.density = THREE.MathUtils.lerp(abyssalFog.density, targetFog, 0.05);

  if (auroraMat) {
    auroraMat.uniforms.uTime.value = clock.elapsedTime;
    auroraMat.uniforms.uHeat.value = THREE.MathUtils.mapLinear(ventTemp, 100, 280, 0.25, 0.9);
  }

  // 更新熱液系統、發光苔、卵鞘
  hydrothermalSystem.update(dt, ventTemp);
  mossColony.update(dt, ventTemp);
  eggNest.update();

  // 更新冰蝦群落
  for (let i = shrimps.length - 1; i >= 0; i--) {
    const s = shrimps[i];
    s.update(dt, electricFish.segs[0], mossColony.center);
    if (s.consumed) {
      s.dispose();
      shrimps.splice(i, 1);
      if (shrimps.length < 10) {
        shrimps.push(
          new MicroShrimp3D(
            THREE.MathUtils.randFloat(0.2, 4.2),
            THREE.MathUtils.randFloat(-2.0, 0.5),
            THREE.MathUtils.randFloat(-2.0, 2.0)
          )
        );
      }
    }
  }

  // 更新電感魚
  electricFish.sense(shrimps, eggNest);
  electricFish.update(dt);

  // 更新深海雪與臨時粒子
  marineSnow.update(dt);

  for (let i = sporeBursts.length - 1; i >= 0; i--) {
    if (!sporeBursts[i].update(dt)) {
      sporeBursts[i].dispose();
      sporeBursts.splice(i, 1);
    }
  }
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    if (!shockwaves[i].update(dt)) {
      shockwaves[i].dispose();
      shockwaves.splice(i, 1);
    }
  }
  for (let i = lightningArcs.length - 1; i >= 0; i--) {
    if (!lightningArcs[i].update(dt)) {
      lightningArcs[i].dispose();
      lightningArcs.splice(i, 1);
    }
  }

  foodChain3D.update(hydrothermalSystem.mainOrifice, mossColony.center, shrimps, electricFish.segs[0]);

  if (soundEnabled && audioCtx && electricOsc) {
    const freq = electricFish.state === 'STRIKE' ? 420 : electricFish.state === 'HUNT' ? 300 : 240;
    electricOsc.frequency.setTargetAtTime(freq, audioCtx.currentTime, 0.1);
  }

  renderer.render(scene, camera);
}

// 啟動系統
initScene();
animate();

function enhanceSceneAndFish() {
  if (typeof scene === "undefined" || !scene) return;

  // A. 水波光影 (水下焦散光斑層) + 流動水流感 + 多層深海雪
  if (!scene._deepSeaLayersAdded) {
    scene._deepSeaLayersAdded = true;

    if (typeof abyssalFog !== "undefined" && abyssalFog) {
      abyssalFog.color.setHex(0x092234);
      abyssalFog.density = 0.022;
    }

    const topCausticLight = new THREE.PointLight(0x66e0ff, 2.8, 24);
    topCausticLight.position.set(-1.2, 1.8, 2.2);
    scene.add(topCausticLight);
    scene._topCausticLight = topCausticLight;

    // 水波光影網格（隨時間產生水下波紋光斑）
    const causticCanvas = document.createElement("canvas");
    causticCanvas.width = 256;
    causticCanvas.height = 256;
    const cCtx = causticCanvas.getContext("2d");
    const cTex = new THREE.CanvasTexture(causticCanvas);
    cTex.wrapS = THREE.RepeatWrapping;
    cTex.wrapT = THREE.RepeatWrapping;
    cTex.repeat.set(4, 4);

    const causticGeo = new THREE.PlaneGeometry(28, 28, 32, 32);
    causticGeo.rotateX(-Math.PI / 2);
    const causticMat = new THREE.MeshBasicMaterial({
      map: cTex,
      color: 0x6ae4ff,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const causticPlane = new THREE.Mesh(causticGeo, causticMat);
    const floorBase = typeof getSeabedHeight === "function" ? getSeabedHeight(0, 0) : -3.15;
    causticPlane.position.set(0, floorBase + 0.08, 0);
    scene.add(causticPlane);
    scene._causticCtx = cCtx;
    scene._causticTex = cTex;
    scene._causticCanvas = causticCanvas;

    // 流動水感絲線（分層呈現海流漂移與漩渦感）
    const streamCount = 42;
    const streams = [];
    for (let i = 0; i < streamCount; i++) {
      const pts = [];
      const baseX = THREE.MathUtils.randFloat(-8.0, 8.0);
      const baseY = THREE.MathUtils.randFloat(-2.5, 2.3);
      const baseZ = THREE.MathUtils.randFloat(-5.0, 3.8);
      const len = THREE.MathUtils.randFloat(1.2, 2.9);
      for (let k = 0; k < 9; k++) {
        const u = k / 8;
        pts.push(new THREE.Vector3(baseX + u * len, baseY + Math.sin(u * Math.PI * 2) * 0.08, baseZ));
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineBasicMaterial({
        color: i % 3 === 0 ? 0x8beeff : (i % 2 === 0 ? 0x56d8ff : 0xb5f5ff),
        transparent: true,
        opacity: 0.25,
        blending: THREE.AdditiveBlending
      });
      const line = new THREE.Line(geo, mat);
      scene.add(line);
      streams.push({
        line,
        baseX,
        baseY,
        baseZ,
        len,
        speed: THREE.MathUtils.randFloat(0.45, 1.25),
        phase: Math.random() * Math.PI * 2
      });
    }
    scene._waterStreams = streams;

    // 多層深海雪：前景較大慢飄、背景細密沈降，建立景深層次
    const snowLayers = [];
    const layerConfigs = [
      { count: 160, size: 0.12, opacity: 0.55, fallSpeed: 0.09, color: 0xcbeeff },
      { count: 260, size: 0.055, opacity: 0.36, fallSpeed: 0.16, color: 0x8ad4f5 }
    ];
    layerConfigs.forEach((cfg, lIdx) => {
      const pos = new Float32Array(cfg.count * 3);
      for (let i = 0; i < cfg.count; i++) {
        pos[i * 3] = THREE.MathUtils.randFloat(-11, 11);
        pos[i * 3 + 1] = THREE.MathUtils.randFloat(-2.8, 2.5);
        pos[i * 3 + 2] = THREE.MathUtils.randFloat(-7, 6);
      }
      const sGeo = new THREE.BufferGeometry();
      sGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      const sMat = new THREE.PointsMaterial({
        size: cfg.size,
        color: cfg.color,
        transparent: true,
        opacity: cfg.opacity,
        map: typeof glowTexture !== "undefined" ? glowTexture : null,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const ptsObj = new THREE.Points(sGeo, sMat);
      scene.add(ptsObj);
      snowLayers.push({ ptsObj, geo: sGeo, count: cfg.count, fallSpeed: cfg.fallSpeed, layerIdx: lIdx });
    });
    scene._extraSnowLayers = snowLayers;
  }

  // B. 電感魚放大 + 鮮艷色彩 + 寫實鱗片 + 鋸齒分叉閃電
  if (typeof electricFish === "undefined" || !electricFish || electricFish._enhanced) return;
  electricFish._enhanced = true;
  electricFish._stunBoost = 0;

  const fishScaleFactor = 1.45;
  electricFish.segLen *= fishScaleFactor;
  for (let i = 0; i < electricFish.radii.length; i++) {
    electricFish.radii[i] *= fishScaleFactor;
  }
  if (electricFish.bodyMesh && electricFish.bodyMesh.material) {
    electricFish.bodyMesh.material.color.setHex(0x2ecaff);
    electricFish.bodyMesh.material.emissive.setHex(0x14649c);
    electricFish.bodyMesh.material.emissiveIntensity = 1.05;
    electricFish.bodyMesh.material.opacity = 0.55;
  }
  if (electricFish.pectoralWings) {
    electricFish.pectoralWings.forEach((w) => {
      const pos = w.geo.attributes.position;
      for (let k = 0; k < pos.count; k++) {
        pos.setXYZ(k, pos.getX(k) * fishScaleFactor, pos.getY(k) * fishScaleFactor, pos.getZ(k) * fishScaleFactor);
      }
      pos.needsUpdate = true;
    });
  }

  const scaleGeo = new THREE.ConeGeometry(0.072, 0.165, 5);
  scaleGeo.rotateX(Math.PI / 2);
  const scaleMat = new THREE.MeshStandardMaterial({
    color: 0x66e4ff,
    emissive: 0x1e7ec2,
    emissiveIntensity: 1.05,
    roughness: 0.2,
    metalness: 0.72,
    transparent: true,
    opacity: 0.92
  });
  const scalesPerSeg = 12;
  const totalScales = (electricFish.numSegs - 2) * scalesPerSeg;
  const scaleInst = new THREE.InstancedMesh(scaleGeo, scaleMat, totalScales);
  scaleInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  electricFish.group.add(scaleInst);

  const mainBoltCount = 28;
  const branchBoltCount = 15;
  const segsPerBolt = 9;
  const mainBolts = [];
  const branchBolts = [];

  for (let b = 0; b < mainBoltCount; b++) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(segsPerBolt * 3), 3));
    const mat = new THREE.LineBasicMaterial({
      color: b % 3 === 0 ? 0xffffff : (b % 2 === 0 ? 0x4df2ff : 0xd966ff),
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending
    });
    const line = new THREE.Line(geo, mat);
    electricFish.group.add(line);
    mainBolts.push({ geo, mat, segsPerBolt });
  }

  for (let k = 0; k < branchBoltCount; k++) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(4 * 3), 3));
    const mat = new THREE.LineBasicMaterial({
      color: k % 2 === 0 ? 0x7df9ff : 0xe480ff,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending
    });
    const line = new THREE.Line(geo, mat);
    electricFish.group.add(line);
    branchBolts.push({ geo, mat });
  }

  function buildZigzagPoints(pA, pB, count, zigAmp, outPts) {
    const dir = new THREE.Vector3().subVectors(pB, pA);
    const len = Math.max(0.001, dir.length());
    const nDir = dir.clone().normalize();
    const sideA = new THREE.Vector3().crossVectors(nDir, new THREE.Vector3(0, 1, 0));
    if (sideA.lengthSq() < 0.001) sideA.set(1, 0, 0);
    sideA.normalize();
    const sideB = new THREE.Vector3().crossVectors(nDir, sideA).normalize();

    for (let i = 0; i < count; i++) {
      const u = i / (count - 1);
      const pt = new THREE.Vector3().lerpVectors(pA, pB, u);
      if (i > 0 && i < count - 1) {
        const sign = (i % 2 === 0 ? 1 : -1) * (0.65 + Math.random() * 0.55);
        const amp = zigAmp * Math.sin(u * Math.PI) * (0.45 + len * 0.5);
        pt.addScaledVector(sideA, sign * amp);
        pt.addScaledVector(sideB, (Math.random() - 0.5) * amp * 1.15);
      }
      outPts[i] = pt;
    }
  }

  const origDischarge = electricFish.dischargeStun.bind(electricFish);
  electricFish.dischargeStun = function(silent = false) {
    electricFish._stunBoost = 1.0;
    if (typeof electricFlashLight !== "undefined" && electricFlashLight) {
      electricFlashLight.position.copy(electricFish.segs[0]);
      electricFlashLight.intensity = 15.0;
    }
    for (let i = 0; i < 18; i++) {
      const seg = electricFish.segs[Math.floor(Math.random() * Math.min(electricFish.numSegs, 15))];
      const end = seg.clone().add(new THREE.Vector3(
        THREE.MathUtils.randFloat(-2.6, 2.6),
        THREE.MathUtils.randFloat(-2.0, 2.0),
        THREE.MathUtils.randFloat(-2.6, 2.6)
      ));
      if (typeof lightningArcs !== "undefined" && typeof Lightning3D === "function") {
        lightningArcs.push(new Lightning3D(seg, end));
      }
    }
    origDischarge(silent);
  };

  const dummy = new THREE.Object3D();
  const upVec = new THREE.Vector3(0, 1, 0);
  const scratchPts = [];

  setInterval(() => {
    const t = (typeof clock !== "undefined" && clock) ? clock.elapsedTime : performance.now() * 0.001;

    // 繪製水波光影紋理
    if (scene._causticCtx && scene._causticTex && scene._causticCanvas) {
      const ctx = scene._causticCtx;
      const w = scene._causticCanvas.width;
      const h = scene._causticCanvas.height;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "rgba(130, 235, 255, 0.22)";
      ctx.lineWidth = 2;
      for (let r = 0; r < 10; r++) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 16) {
          const y = ((r * 26) + Math.sin(x * 0.04 + t * 1.4 + r) * 10 + Math.cos(x * 0.02 - t) * 6 + h) % h;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      scene._causticTex.needsUpdate = true;
    }

    if (scene._topCausticLight) {
      scene._topCausticLight.intensity = 2.5 + Math.sin(t * 2.1) * 0.55;
      scene._topCausticLight.position.x = -1.2 + Math.sin(t * 0.6) * 1.4;
    }

    // 更新流動水流感絲線
    if (scene._waterStreams) {
      scene._waterStreams.forEach((st) => {
        const driftX = Math.sin(t * st.speed + st.phase) * 0.65;
        const driftY = Math.cos(t * st.speed * 0.7 + st.phase) * 0.08;
        const pos = st.line.geometry.attributes.position;
        for (let k = 0; k < 9; k++) {
          const u = k / 8;
          pos.setXYZ(
            k,
            st.baseX + driftX + u * st.len,
            st.baseY + driftY + Math.sin(u * Math.PI * 2 + t * 1.7 + st.phase) * 0.08,
            st.baseZ + Math.cos(u * Math.PI + st.phase) * 0.06
          );
        }
        pos.needsUpdate = true;
      });
    }

    // 更新多層深海雪沉降
    if (scene._extraSnowLayers) {
      scene._extraSnowLayers.forEach((layer) => {
        const pos = layer.geo.attributes.position;
        for (let i = 0; i < layer.count; i++) {
          let x = pos.getX(i) + Math.sin(t * 0.55 + i * 0.7) * 0.004;
          let y = pos.getY(i) - layer.fallSpeed * 0.045;
          let z = pos.getZ(i) + Math.cos(t * 0.4 + i) * 0.002;
          if (y < -2.9) {
            y = 2.4;
            x = THREE.MathUtils.randFloat(-11, 11);
          }
          pos.setXYZ(i, x, y, z);
        }
        pos.needsUpdate = true;
      });
    }

    if (!electricFish || !electricFish.segs || electricFish.segs.length < 3) return;
    const head = electricFish.segs[0];
    const fwd = electricFish.vel ? electricFish.vel.clone().normalize() : new THREE.Vector3(1, 0, 0);
    if (fwd.lengthSq() < 0.001) fwd.set(1, 0, 0);
    const right = new THREE.Vector3().crossVectors(fwd, upVec).normalize();
    if (right.lengthSq() < 0.01) right.set(0, 0, 1);
    const up = new THREE.Vector3().crossVectors(right, fwd).normalize();

    let idx = 0;
    for (let i = 1; i < electricFish.numSegs - 1; i++) {
      const p = electricFish.segs[i];
      const r = electricFish.radii[i] * 0.98;
      const tan = new THREE.Vector3().subVectors(
        electricFish.segs[i - 1],
        electricFish.segs[Math.min(electricFish.numSegs - 1, i + 1)]
      ).normalize();
      const segR = new THREE.Vector3().crossVectors(tan, up).normalize();
      const segU = new THREE.Vector3().crossVectors(segR, tan).normalize();
      for (let j = 0; j < scalesPerSeg; j++) {
        const ang = (j / scalesPerSeg) * Math.PI * 2 + (i % 2) * (Math.PI / scalesPerSeg);
        const sx = p.x + segR.x * Math.cos(ang) * r * 0.88 + segU.x * Math.sin(ang) * r * 1.12;
        const sy = p.y + segR.y * Math.cos(ang) * r * 0.88 + segU.y * Math.sin(ang) * r * 1.12;
        const sz = p.z + segR.z * Math.cos(ang) * r * 0.88 + segU.z * Math.sin(ang) * r * 1.12;
        dummy.position.set(sx, sy, sz);
        dummy.lookAt(sx + tan.x, sy + tan.y, sz + tan.z);
        const sf = THREE.MathUtils.clamp(r * 3.6, 0.35, 1.8);
        dummy.scale.set(sf, sf, sf * 1.35);
        dummy.updateMatrix();
        scaleInst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    scaleInst.instanceMatrix.needsUpdate = true;

    if (electricFish._stunBoost > 0) {
      electricFish._stunBoost = Math.max(0, electricFish._stunBoost - 0.045);
    }
    if (typeof electricFlashLight !== "undefined" && electricFlashLight) {
      electricFlashLight.position.copy(head);
      electricFlashLight.intensity = Math.max(0, (electricFlashLight.intensity || 0) - 0.85);
    }

    const activeMain = electricFish._stunBoost > 0.05 ? mainBoltCount : 22;
    const zigAmp = 0.28 + (electricFish._stunBoost || 0) * 0.65;

    for (let b = 0; b < mainBoltCount; b++) {
      const bolt = mainBolts[b];
      if (b >= activeMain) { bolt.mat.opacity = 0; continue; }
      const sIdx = Math.floor(Math.random() * (electricFish.numSegs - 3));
      const eIdx = Math.min(electricFish.numSegs - 1, sIdx + Math.floor(Math.random() * 5) + 2);
      const rA = (electricFish.radii[sIdx] || 0.2) * (0.95 + Math.random() * 0.5);
      const rB = (electricFish.radii[eIdx] || 0.14) * (0.95 + Math.random() * 0.6);
      const angA = Math.random() * Math.PI * 2;
      const angB = Math.random() * Math.PI * 2;
      const pA = electricFish.segs[sIdx].clone()
        .addScaledVector(right, Math.cos(angA) * rA)
        .addScaledVector(up, Math.sin(angA) * rA);
      const pB = electricFish.segs[eIdx].clone()
        .addScaledVector(right, Math.cos(angB) * rB)
        .addScaledVector(up, Math.sin(angB) * rB);

      buildZigzagPoints(pA, pB, bolt.segsPerBolt, zigAmp, scratchPts);
      const pos = bolt.geo.attributes.position;
      for (let k = 0; k < bolt.segsPerBolt; k++) {
        pos.setXYZ(k, scratchPts[k].x, scratchPts[k].y, scratchPts[k].z);
      }
      pos.needsUpdate = true;
      bolt.mat.opacity = Math.min(1, 0.85 + (electricFish._stunBoost || 0) * 0.15 + Math.random() * 0.2);

      if (b < branchBoltCount) {
        const br = branchBolts[b];
        const originPt = scratchPts[Math.floor(bolt.segsPerBolt * 0.5)];
        const forkDir = right.clone()
          .multiplyScalar((Math.random() > 0.5 ? 1 : -1) * (0.4 + (electricFish._stunBoost || 0) * 0.55))
          .addScaledVector(up, (Math.random() - 0.5) * 0.45)
          .addScaledVector(fwd, (Math.random() - 0.5) * 0.35);
        const forkEnd = originPt.clone().add(forkDir);
        const bPts = [];
        buildZigzagPoints(originPt, forkEnd, 4, zigAmp * 0.75, bPts);
        const bPos = br.geo.attributes.position;
        for (let m = 0; m < 4; m++) bPos.setXYZ(m, bPts[m].x, bPts[m].y, bPts[m].z);
        bPos.needsUpdate = true;
        br.mat.opacity = bolt.mat.opacity * 0.92;
      }
    }
  }, 45);
}
setTimeout(enhanceSceneAndFish, 300);

// --- 原創生物與水波合成音效 ---
(function initOriginalBioAndWaterAudio() {
  if (window._bioWaterAudioReady) return;
  window._bioWaterAudioReady = true;

  let ctx = null;
  let masterGain = null;
  let waterGain = null;
  let waterFilter = null;
  let lfoOsc = null;
  let started = false;
  let muted = false;
  const NORMAL_MASTER_GAIN = 2.6;

  function createToggleButton() {
    if (document.getElementById("bio-water-sound-toggle")) return;
    const btn = document.createElement("button");
    btn.id = "bio-water-sound-toggle";
    btn.type = "button";
    btn.textContent = "SOUND: ON";
    btn.style.cssText = [
      "position:fixed",
      "top:16px",
      "right:16px",
      "z-index:9999",
      "padding:8px 14px",
      "border-radius:999px",
      "border:1px solid rgba(125,245,255,0.55)",
      "background:rgba(8,26,42,0.82)",
      "color:#9ef6ff",
      "font-family:monospace,sans-serif",
      "font-size:13px",
      "font-weight:700",
      "letter-spacing:0.06em",
      "cursor:pointer",
      "backdrop-filter:blur(6px)",
      "box-shadow:0 4px 14px rgba(0,0,0,0.35)"
    ].join(";");

    function syncLabel() {
      btn.textContent = muted ? "SOUND: OFF" : "SOUND: ON";
      btn.style.borderColor = muted ? "rgba(255,140,140,0.55)" : "rgba(125,245,255,0.65)";
      btn.style.color = muted ? "#ffb3b3" : "#9ef6ff";
    }

    btn.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const c = ensureContext();
      if (!c) return;
      muted = !muted;
      if (masterGain) {
        masterGain.gain.setTargetAtTime(muted ? 0.0001 : NORMAL_MASTER_GAIN, c.currentTime, 0.04);
      }
      if (!muted && c.state === "suspended") {
        c.resume();
      }
      syncLabel();
    });

    document.body.appendChild(btn);
  }

  function ensureContext() {
    if (ctx) {
      if (!muted && ctx.state === "suspended") ctx.resume();
      return ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -8;
    compressor.knee.value = 16;
    compressor.ratio.value = 5;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.12;

    masterGain = ctx.createGain();
    masterGain.gain.value = muted ? 0.0001 : NORMAL_MASTER_GAIN;

    masterGain.connect(compressor);
    compressor.connect(ctx.destination);

    // 1. 水波聲音：深海冰下波浪低頻 + 緩慢起伏
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.12) * 0.72;
    }

    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = noiseBuffer;
    noiseSource.loop = true;

    waterFilter = ctx.createBiquadFilter();
    waterFilter.type = "lowpass";
    waterFilter.frequency.value = 380;
    waterFilter.Q.value = 1.9;

    waterGain = ctx.createGain();
    waterGain.gain.value = 0.24;

    lfoOsc = ctx.createOscillator();
    lfoOsc.type = "sine";
    lfoOsc.frequency.value = 0.24;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 190;
    lfoOsc.connect(lfoGain);
    lfoGain.connect(waterFilter.frequency);

    noiseSource.connect(waterFilter);
    waterFilter.connect(waterGain);
    waterGain.connect(masterGain);

    noiseSource.start();
    lfoOsc.start();
    started = true;
    return ctx;
  }

  // 發光苔：低沉溫差共鳴脈動（偏溫暖低頻與雙和聲，與電感魚區分）
  function playMossPulse() {
    if (muted) return;
    const c = ensureContext();
    if (!c || c.state !== "running" || !masterGain) return;
    const now = c.currentTime;

    const osc1 = c.createOscillator();
    const osc2 = c.createOscillator();
    const gain = c.createGain();

    osc1.type = "sine";
    osc1.frequency.setValueAtTime(56, now);
    osc1.frequency.exponentialRampToValueAtTime(96, now + 0.45);
    osc1.frequency.exponentialRampToValueAtTime(52, now + 1.3);

    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(112, now);
    osc2.frequency.exponentialRampToValueAtTime(178, now + 0.5);
    osc2.frequency.exponentialRampToValueAtTime(84, now + 1.3);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(masterGain);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.4);
    osc2.stop(now + 1.4);
  }

  // 發光苔：釋放孢子的細緻微粒聲響
  function playSporeBurstSound() {
    if (muted) return;
    const c = ensureContext();
    if (!c || c.state !== "running" || !masterGain) return;
    const now = c.currentTime;
    for (let i = 0; i < 14; i++) {
      const delay = i * 0.028 + Math.random() * 0.018;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = "sine";
      const baseFreq = 580 + Math.random() * 1250;
      osc.frequency.setValueAtTime(baseFreq, now + delay);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.5, now + delay + 0.12);

      gain.gain.setValueAtTime(0.0001, now + delay);
      gain.gain.linearRampToValueAtTime(0.18, now + delay + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + 0.13);

      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now + delay);
      osc.stop(now + delay + 0.14);
    }
  }

  // 電感魚：銳利電磁脈衝跳動（偏高頻電感感，與發光苔低頻共鳴明顯不同）
  function playFishSenseTick() {
    if (muted) return;
    const c = ensureContext();
    if (!c || c.state !== "running" || !masterGain) return;
    const now = c.currentTime;

    for (let p = 0; p < 3; p++) {
      const t0 = now + p * 0.055;
      const osc = c.createOscillator();
      const gain = c.createGain();
      const filter = c.createBiquadFilter();

      osc.type = "sawtooth";
      const fStart = 420 + Math.random() * 260;
      osc.frequency.setValueAtTime(fStart, t0);
      osc.frequency.exponentialRampToValueAtTime(160, t0 + 0.075);

      filter.type = "bandpass";
      filter.frequency.value = 1150;
      filter.Q.value = 2.8;

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(0.2, t0 + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.08);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);

      osc.start(t0);
      osc.stop(t0 + 0.085);
    }
  }

  // 電感魚：放電電弧爆裂 + 水波湧動
  function playFishDischargeSound() {
    if (muted) return;
    const c = ensureContext();
    if (!c || c.state !== "running" || !masterGain) return;
    const now = c.currentTime;

    const len = Math.floor(c.sampleRate * 0.36);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 1.7);
      const crack = Math.sin(i * 0.78) * Math.random();
      ch[i] = ((Math.random() * 2 - 1) * 0.8 + crack * 0.85) * env;
    }
    const srcNode = c.createBufferSource();
    srcNode.buffer = buf;

    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1900, now);
    bp.frequency.exponentialRampToValueAtTime(300, now + 0.32);
    bp.Q.value = 1.6;

    const g = c.createGain();
    g.gain.setValueAtTime(0.65, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);

    srcNode.connect(bp);
    bp.connect(g);
    g.connect(masterGain);
    srcNode.start(now);

    if (waterFilter && waterGain) {
      waterFilter.frequency.cancelScheduledValues(now);
      waterFilter.frequency.setValueAtTime(620, now);
      waterFilter.frequency.exponentialRampToValueAtTime(380, now + 0.95);
      waterGain.gain.cancelScheduledValues(now);
      waterGain.gain.setValueAtTime(0.36, now);
      waterGain.gain.exponentialRampToValueAtTime(0.24, now + 1.0);
    }
  }

  window.triggerDischargeSound = playFishDischargeSound;

  function hookTargets() {
    if (typeof mossColony !== "undefined" && mossColony && !mossColony._soundHooked) {
      mossColony._soundHooked = true;
      const origBurst = mossColony.burstSpores.bind(mossColony);
      mossColony.burstSpores = function() {
        playSporeBurstSound();
        return origBurst();
      };
    }
    if (typeof electricFish !== "undefined" && electricFish && !electricFish._soundHooked) {
      electricFish._soundHooked = true;
      const origDischarge = electricFish.dischargeStun.bind(electricFish);
      electricFish.dischargeStun = function(silent) {
        playFishDischargeSound();
        return origDischarge(true);
      };
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", createToggleButton);
  } else {
    createToggleButton();
  }

  window.addEventListener("pointerdown", () => {
    createToggleButton();
    ensureContext();
    hookTargets();
  }, { passive: true });

  setInterval(() => {
    createToggleButton();
    hookTargets();
    if (muted || !started || !ctx || ctx.state !== "running") return;
    if (Math.random() < 0.75) playMossPulse();
    if (Math.random() < 0.82) playFishSenseTick();
  }, 1050);
})();
