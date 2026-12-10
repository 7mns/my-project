// =============================================================================
// 極光白晝 ‧ 高擬真深海極限生態系 (Hyper-Realistic Deep-Sea Biome)
// 生理機能與生態關係：
// 1. 【地熱噴口 ➔ 發光苔】：玄武岩熱液裂隙溫差驅動生物微電流，長柄孢蒴固碳合成 ATP，釋放發光微孢子
// 2. 【發光苔 ➔ 微型冰蝦】：冰蝦群聚啃食發光孢子，腹腔吸收紫金螢光，肌肉收縮產生毫伏級生物電場波紋
// 3. 【微型冰蝦 ➔ 電感魚】：全盲電感魚以羅倫氏觸鬚三維電場定位，瞬間突刺放電麻痺獵物並吞食，體側線泛起能量波
// 4. 【電感魚 ➔ 代際卵囊】：成魚盤旋巡邏守護溫水岩穴中的堅硬巨型卵囊
// 5. 【物質分解 ➔ 熱液閉環】：代謝碎屑化為深海雪沉降裂隙重新礦化，達成 100% 完全閉環
// 6. 【起源序幕】：外來巨型行星撞擊 ➔ 引力彈射地球成「流浪行星」 ➔ 萬年大冰封 ➔ 冰蓋保溫毯與深淵生命演化
// =============================================================================

let appState = 'SIMULATION';    // 預設直接進入即時生態模擬 (可按 O 鍵隨時觀看流浪行星起源史詩)
let worldMode = 'SUBTERRANEAN'; // 'SUBTERRANEAN' | 'SURFACE'
let showFoodChain = false;      // 預設關閉人造線條，保持 100% 純淨自然觀測 (按 F 可開啟能量微光流)
let ventTemp = 120.0;          // 熱液噴口溫度 (°C)
let ambientTemp = 2.8;         // 暗河水溫 (°C)

// 主體物件
let cosmicPrologue;            // 外來行星撞擊與流浪行星演化序幕管理器
let foodChainVisualizer;       // 生物鏈能量流光波可視化器 (無任何幾何方框)
let electricFish;              // 擬真深海電感銀鮫 (真實魚頭、鰓裂、鰭條、肌節、羅倫氏電感獵捕)
let mossColony;                // 擬真發光苔 (高密度蘚苔墊、細長蒴柄、水滴發光孢蒴、溫差微電流)
let hydrothermalChimney;       // 地質級玄武岩與硫化礦物熱液黑煙囪
let eggNest;                   // 避風岩穴中之深海幾何硬殼魚卵
let shrimps = [];              // 深海微型冰蝦 (啃食發光孢子、腹腔發光、散發肌肉生物微電)
let marineSnow = [];           // 深海有機碎屑雪 (具景深模糊與流體擾動)
let sporeClouds = [];          // 蘚苔釋放之真實微光孢子雲
let shockwaves = [];           // 電震波
let electricLightning = [];    // 生物放電雷弧
let nutrientSparks = [];       // 生物鏈能量微粒 (苔蘚 ➔ 蝦 ➔ 魚)

// 音效系統 (Web Audio)
let audioCtx = null;
let soundEnabled = false;
let droneOsc = null;
let droneGain = null;
let electricOsc = null;
let electricGain = null;

// 地表極光星空
let surfaceStars = [];

// -----------------------------------------------------------------------------
// 初始化
// -----------------------------------------------------------------------------
function setup() {
  let canvas = createCanvas(windowWidth, windowHeight);
  if (document.getElementById('canvas-container')) {
    canvas.parent('canvas-container');
  }
  colorMode(RGB, 255);
  ellipseMode(CENTER);

  // 初始化星空
  for (let i = 0; i < 240; i++) {
    surfaceStars.push({
      x: random(width),
      y: random(height * 0.7),
      r: random(0.6, 2.0),
      alpha: random(100, 255),
      twinkle: random(0.01, 0.04)
    });
  }

  // 初始化史詩起源序幕管理器
  cosmicPrologue = new CosmicPrologueManager();

  // 初始化純淨生物鏈能量流可視化器
  foodChainVisualizer = new PureFoodChainVisualizer();

  // 初始化地質玄武岩黑煙囪噴口
  hydrothermalChimney = new HydrothermalChimney(width * 0.76, height * 0.86);

  // 初始化擬真蘚苔群落 (附著於火山玄武岩裂隙)
  mossColony = new RealisticLuminescentMoss(width * 0.76, height * 0.86);

  // 初始化卵囊 (置於背風側玄武岩凹穴)
  eggNest = new RealisticFishEgg(width * 0.88, height * 0.84);

  // 初始化深海電感銀鮫
  electricFish = new RealisticChimaeraFish(width * 0.32, height * 0.45);

  // 初始化深海微型冰蝦
  for (let i = 0; i < 16; i++) {
    shrimps.push(new RealisticShrimp(random(width * 0.45, width * 0.95), random(height * 0.4, height * 0.88)));
  }

  // 初始化深海有機雪粒子
  for (let i = 0; i < 65; i++) {
    marineSnow.push(new RealisticMarineSnow());
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  if (hydrothermalChimney) hydrothermalChimney.reposition(width * 0.76, height * 0.86);
  if (mossColony) mossColony.reposition(width * 0.76, height * 0.86);
  if (eggNest) eggNest.reposition(width * 0.88, height * 0.84);
}

// -----------------------------------------------------------------------------
// 主繪圖迴圈
// -----------------------------------------------------------------------------
function draw() {
  if (appState === 'PROLOGUE') {
    cosmicPrologue.update();
    cosmicPrologue.display();
  } else {
    if (worldMode === 'SUBTERRANEAN') {
      drawSubterraneanEnvironment();
    } else {
      drawSurfaceAuroraEnvironment();
    }

    // 若開啟生物鏈能量流：以純淨無方框之流動光子線條呈現
    if (showFoodChain && worldMode === 'SUBTERRANEAN') {
      foodChainVisualizer.display(hydrothermalChimney, mossColony, shrimps, electricFish);
    }
  }

  updateAudioSynthesis();
}

// -----------------------------------------------------------------------------
// 地底暗河：擬真深海地質、生物機能與生態食物鏈動態
// -----------------------------------------------------------------------------
function drawSubterraneanEnvironment() {
  // 1. 光學深度漸層與暗河深水渾濁度
  drawAbyssalAtmosphere();

  // 2. 萬年冰蓋下緣 (保溫毯：折射冰指與天然晶體深藍)
  drawCrystallineIceCeiling();

  // 3. 遠景深海有機雪 (背景層)
  for (let i = 0; i < 30; i++) {
    marineSnow[i].update(electricFish.headPos);
    marineSnow[i].display();
  }

  // 4. 【熱能源 ➔ 發光苔】：地質級火山玄武岩黑煙囪噴出熱液金屬離子
  hydrothermalChimney.update(ventTemp);
  hydrothermalChimney.display();

  // 5. 【生產者機能】：發光苔溫差發電微電流、長柄孢蒴呼吸性紫光洩壓、釋放發光孢子
  mossColony.update(ventTemp, ambientTemp);
  mossColony.display();

  // 6. 【代際守護目標】：電感魚幾何硬壁卵囊 (內部金藍胚胎心跳搏動)
  eggNest.update();
  eggNest.display();

  // 7. 【生產者 ➔ 初級消費者】：微型冰蝦成群啃食發光孢子、腹腔發光、散發肌肉生物微電場波紋
  for (let i = shrimps.length - 1; i >= 0; i--) {
    let s = shrimps[i];
    s.update(electricFish.headPos, mossColony.pos);
    s.display();

    // 檢查被電感魚電擊捕食
    if (s.consumed) {
      createPredationBurst(s.pos.x, s.pos.y);
      shrimps.splice(i, 1);
      if (shrimps.length < 8) {
        shrimps.push(new RealisticShrimp(random(width * 0.5, width * 0.95), random(height * 0.45, height * 0.85)));
      }
    }
  }

  // 8. 苔蘚釋放之微光有機孢子雲
  for (let i = sporeClouds.length - 1; i >= 0; i--) {
    let sp = sporeClouds[i];
    sp.update();
    sp.display();
    if (sp.dead) sporeClouds.splice(i, 1);
  }

  // 9. 生物鏈能量微粒 (孢子 ➔ 冰蝦 ➔ 電感魚)
  for (let i = nutrientSparks.length - 1; i >= 0; i--) {
    let n = nutrientSparks[i];
    n.update();
    n.display();
    if (n.dead) nutrientSparks.splice(i, 1);
  }

  // 10. 生物放電電震波與閃電弧
  for (let i = shockwaves.length - 1; i >= 0; i--) {
    shockwaves[i].update();
    shockwaves[i].display();
    if (shockwaves[i].dead) shockwaves.splice(i, 1);
  }
  for (let i = electricLightning.length - 1; i >= 0; i--) {
    electricLightning[i].update();
    electricLightning[i].display();
    if (electricLightning[i].dead) electricLightning.splice(i, 1);
  }

  // 11. 【初級消費者 ➔ 頂級捕食者】：全盲電感魚以羅倫氏觸鬚三維電場探測、突刺放電捕食、側線吸收能量波
  electricFish.sense(shrimps, mossColony, eggNest, mouseX, mouseY);
  electricFish.update();
  electricFish.display();

  // 12. 前景深海雪 (近景水流推擠擾動，下沉回歸玄武岩裂隙達成 100% 閉環)
  for (let i = 30; i < marineSnow.length; i++) {
    marineSnow[i].update(electricFish.headPos);
    marineSnow[i].display();
  }
}

// 捕食能量爆發微光
function createPredationBurst(x, y) {
  for (let i = 0; i < 9; i++) {
    nutrientSparks.push(new NutrientSpark(x, y, random(-2.5, 2.5), random(-2.5, 2.5), color(255, 215, 110)));
  }
  electricLightning.push(new RealisticLightning(x - 12, y - 12, x + 12, y + 12));
}

// -----------------------------------------------------------------------------
// 地表極光白晝環境
// -----------------------------------------------------------------------------
function drawSurfaceAuroraEnvironment() {
  background(2, 4, 10);

  noStroke();
  for (let s of surfaceStars) {
    let a = s.alpha + sin(frameCount * s.twinkle) * 40;
    fill(215, 235, 255, a);
    ellipse(s.x, s.y, s.r, s.r);
  }

  // 極光白晝光幔
  push();
  blendMode(ADD);
  let time = frameCount * 0.007;
  let auroraTints = [
    color(45, 245, 150, 22),
    color(165, 60, 255, 26),
    color(70, 210, 255, 20)
  ];
  for (let l = 0; l < 3; l++) {
    fill(auroraTints[l]);
    beginShape();
    vertex(0, height * 0.72);
    for (let x = 0; x <= width; x += 45) {
      let ny = height * 0.2 + sin(x * 0.003 + time * 1.6 + l * 2.2) * 50 + noise(x * 0.006, time) * 65;
      curveVertex(x, ny);
    }
    vertex(width, height * 0.72);
    endShape(CLOSE);
  }
  blendMode(BLEND);
  pop();

  // 地表固態氮冰原 (-200°C 絕境死區)
  push();
  noStroke();
  fill(12, 24, 42);
  beginShape();
  vertex(0, height);
  for (let x = 0; x <= width; x += 40) {
    let y = height * 0.7 + noise(x * 0.012) * 40;
    vertex(x, y);
  }
  vertex(width, height);
  endShape(CLOSE);

  for (let ix = 35; ix < width; ix += 55) {
    let h = map(noise(ix * 0.035), 0, 1, 20, 65);
    fill(130, 190, 230, 130);
    triangle(ix - 12, height * 0.72, ix + 12, height * 0.72, ix, height * 0.72 - h);
  }
  pop();
}

// -----------------------------------------------------------------------------
// 光學水體氛圍 (Abyssal Atmosphere & Lighting)
// -----------------------------------------------------------------------------
function drawAbyssalAtmosphere() {
  noStroke();
  let grad = drawingContext.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#020b16');
  grad.addColorStop(0.45, '#01060d');
  grad.addColorStop(0.82, '#080509');
  grad.addColorStop(1, '#110709');
  drawingContext.fillStyle = grad;
  drawingContext.fillRect(0, 0, width, height);

  // 熱液湧泉漫射柔光
  push();
  blendMode(ADD);
  let ventX = width * 0.76;
  let ventY = height * 0.86;
  let radGrad = drawingContext.createRadialGradient(ventX, ventY, 10, ventX, ventY - 120, 380);
  let heatIntensity = map(ventTemp, 100, 300, 0.18, 0.45);
  radGrad.addColorStop(0, `rgba(255, 120, 40, ${heatIntensity})`);
  radGrad.addColorStop(0.4, 'rgba(180, 50, 70, 0.08)');
  radGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  drawingContext.fillStyle = radGrad;
  drawingContext.fillRect(0, 0, width, height);
  blendMode(BLEND);
  pop();
}

function drawCrystallineIceCeiling() {
  push();
  let ceilH = 85;
  let iceGrad = drawingContext.createLinearGradient(0, 0, 0, ceilH);
  iceGrad.addColorStop(0, 'rgba(160, 225, 255, 0.85)');
  iceGrad.addColorStop(0.4, 'rgba(80, 170, 220, 0.4)');
  iceGrad.addColorStop(1, 'rgba(10, 40, 70, 0)');
  drawingContext.fillStyle = iceGrad;
  drawingContext.fillRect(0, 0, width, ceilH);

  // 懸垂冰指
  noStroke();
  for (let x = 25; x < width; x += 65) {
    let h = map(noise(x * 0.025), 0, 1, 20, 75);
    fill(90, 180, 230, 60);
    triangle(x - 14, 0, x + 14, 0, x, h);
    fill(230, 250, 255, 120);
    triangle(x - 3, 0, x + 3, 0, x, h * 0.8);
  }
  pop();
}

// =============================================================================
// 史詩起源序幕管理器 (Cosmic Prologue Manager - 純淨無幾何方框)
// =============================================================================
class CosmicPrologueManager {
  constructor() {
    this.phase = 0;
    this.timer = 0;
    this.earthTraj = [];
  }

  reset() {
    this.phase = 0;
    this.timer = 0;
    this.earthTraj = [];
  }

  update() {
    this.timer++;
    if (this.phase === 0 && this.timer > 260) {
      this.phase = 1;
      this.timer = 0;
    } else if (this.phase === 1 && this.timer > 320) {
      this.phase = 2;
      this.timer = 0;
    } else if (this.phase === 2 && this.timer > 300) {
      this.phase = 3;
      this.timer = 0;
    } else if (this.phase === 3 && this.timer > 340) {
      this.finishPrologue();
    }
  }

  finishPrologue() {
    appState = 'SIMULATION';
    worldMode = 'SUBTERRANEAN';
    initAudio();
  }

  display() {
    background(2, 4, 10);

    noStroke();
    for (let s of surfaceStars) {
      fill(220, 240, 255, s.alpha * 0.8);
      ellipse(s.x, s.y, s.r, s.r);
    }

    if (this.phase === 0) {
      this.drawPhase0_SolarPeace();
    } else if (this.phase === 1) {
      this.drawPhase1_IntruderCataclysm();
    } else if (this.phase === 2) {
      this.drawPhase2_RoguePlanetFreezing();
    } else if (this.phase === 3) {
      this.drawPhase3_ThermalRefugeDescent();
    }

    // 頂部極簡無邊框跳過提示
    this.drawPrologueHUD();
  }

  drawPhase0_SolarPeace() {
    let cx = width * 0.35;
    let cy = height * 0.5;

    push();
    blendMode(ADD);
    let sunGlow = drawingContext.createRadialGradient(cx, cy, 20, cx, cy, 140);
    sunGlow.addColorStop(0, 'rgba(255, 240, 180, 1)');
    sunGlow.addColorStop(0.3, 'rgba(255, 140, 40, 0.8)');
    sunGlow.addColorStop(1, 'rgba(255, 50, 0, 0)');
    drawingContext.fillStyle = sunGlow;
    ellipse(cx, cy, 280, 280);
    blendMode(BLEND);
    fill(255, 230, 120);
    ellipse(cx, cy, 70, 70);
    pop();

    noFill();
    stroke(80, 140, 200, 50);
    strokeWeight(1);
    let orbitR = min(width, height) * 0.32;
    ellipse(cx, cy, orbitR * 2, orbitR * 1.4);

    let orbitAng = this.timer * 0.015;
    let ex = cx + cos(orbitAng) * orbitR;
    let ey = cy + sin(orbitAng) * (orbitR * 0.7);
    this.drawRealisticEarth(ex, ey, 24, false);

    this.drawPureCaption(
      "【原初紀元 ‧ 太陽系的和平】",
      "數十億年間，地球在太陽溫暖的光照下繞行，水波浩蕩、大氣繁茂，孕育著繁盛生命。"
    );
  }

  drawPhase1_IntruderCataclysm() {
    let cx = width * 0.35;
    let cy = height * 0.5;
    let orbitR = min(width, height) * 0.32;

    push();
    blendMode(ADD);
    fill(255, 120, 30, 120);
    ellipse(cx, cy, 180, 180);
    fill(255, 210, 100);
    ellipse(cx, cy, 55, 55);
    blendMode(BLEND);
    pop();

    let progress = min(1.0, this.timer / 240);
    let ix = lerp(width * 1.1, width * 0.25, progress);
    let iy = lerp(-100, height * 1.05, progress);

    // 外來入侵巨行星引力透鏡光環
    push();
    blendMode(ADD);
    stroke(190, 80, 255, 90);
    strokeWeight(2.5);
    noFill();
    for (let r = 80; r < 240; r += 45) {
      ellipse(ix, iy, r * 2.2, r * 1.3);
    }
    let intGrad = drawingContext.createRadialGradient(ix - 25, iy - 25, 10, ix, iy, 95);
    intGrad.addColorStop(0, '#552277');
    intGrad.addColorStop(0.6, '#230c33');
    intGrad.addColorStop(1, '#0c0214');
    drawingContext.fillStyle = intGrad;
    noStroke();
    ellipse(ix, iy, 190, 190);
    blendMode(BLEND);
    pop();

    // 地球彈射軌跡
    let slingProgress = max(0, (this.timer - 60) / 240);
    let ex, ey;
    if (slingProgress === 0) {
      ex = cx + cos(this.timer * 0.02) * orbitR;
      ey = cy + sin(this.timer * 0.02) * (orbitR * 0.7);
    } else {
      let startX = cx + orbitR * 0.8;
      let startY = cy + orbitR * 0.3;
      ex = startX + slingProgress * (width * 0.65);
      ey = startY - sin(slingProgress * PI * 0.5) * (height * 0.45);
      this.earthTraj.push({ x: ex, y: ey });
    }

    stroke(100, 200, 255, 80);
    strokeWeight(1.5);
    noFill();
    beginShape();
    for (let p of this.earthTraj) curveVertex(p.x, p.y);
    endShape();

    this.drawRealisticEarth(ex, ey, 22, false);

    this.drawPureCaption(
      "【星系浩劫 ‧ 引力彈射】",
      "外來巨型天體闖入太陽系！其恐怖的引力破壞了天體平衡，如彈弓般將地球無情彈出軌道，拋向深邃星際虛空……"
    );
  }

  drawPhase2_RoguePlanetFreezing() {
    let ex = width * 0.5;
    let ey = height * 0.45;
    let r = 110;

    let sunX = width * 0.12;
    let sunY = height * 0.22;
    fill(255, 240, 200, 200);
    ellipse(sunX, sunY, 4, 4);
    noFill();
    stroke(255, 230, 180, 50);
    ellipse(sunX, sunY, 14, 14);

    let freezeRatio = min(1.0, this.timer / 180);
    this.drawRealisticEarth(ex, ey, r, true, freezeRatio);

    push();
    blendMode(ADD);
    for (let i = 0; i < 35; i++) {
      let nx = ex + sin(i * 3.5 + frameCount * 0.05) * (r * 1.3);
      let ny = ey + cos(i * 2.1 + frameCount * 0.04) * (r * 1.3);
      fill(180, 230, 255, 140);
      noStroke();
      ellipse(nx, ny, 2.5, 2.5);
    }
    blendMode(BLEND);
    pop();

    this.drawPureCaption(
      "【大冰封 ‧ 流浪行星誕生】",
      "失去太陽，地表溫度驟降至 -200°C。大氣凝華為數百公尺厚氮冰霜層，海洋凝結成數公里厚萬年冰蓋，陷入永夜死寂。"
    );
  }

  drawPhase3_ThermalRefugeDescent() {
    let progress = min(1.0, this.timer / 260);

    push();
    let scrollY = progress * height * 0.85;
    translate(0, -scrollY);

    drawSurfaceAuroraEnvironment();

    let iceTop = height * 0.72;
    let iceH = height * 1.1;
    let iceGrad = drawingContext.createLinearGradient(0, iceTop, 0, iceTop + iceH);
    iceGrad.addColorStop(0, '#1a3554');
    iceGrad.addColorStop(0.5, '#071828');
    iceGrad.addColorStop(1, '#05121f');
    drawingContext.fillStyle = iceGrad;
    rect(0, iceTop, width, iceH);

    stroke(130, 215, 255, 80);
    strokeWeight(1.2);
    for (let y = iceTop + 80; y < iceTop + iceH - 80; y += 70) {
      line(width * 0.2, y, width * 0.8, y + 25);
    }

    push();
    translate(0, iceTop + iceH - 80);
    drawSubterraneanEnvironment();
    pop();

    pop();

    this.drawPureCaption(
      "【生命奇蹟 ‧ 冰下熱力避難所】",
      "萬年冰蓋阻絕極寒，鎖住地核衰變熱能！在 2°C~4°C 冰下暗河中，演化出以地熱溫差為起點的完全閉環極限生物鏈。"
    );
  }

  drawRealisticEarth(x, y, radius, isFreezing, freezeRatio = 0) {
    push();
    translate(x, y);

    blendMode(ADD);
    let atmosGrad = drawingContext.createRadialGradient(0, 0, radius * 0.8, 0, 0, radius * 1.25);
    atmosGrad.addColorStop(0, 'rgba(80, 180, 255, 0.4)');
    atmosGrad.addColorStop(1, 'rgba(30, 120, 220, 0)');
    drawingContext.fillStyle = atmosGrad;
    noStroke();
    ellipse(0, 0, radius * 2.5, radius * 2.5);
    blendMode(BLEND);

    let earthGrad = drawingContext.createRadialGradient(-radius * 0.3, -radius * 0.3, radius * 0.1, 0, 0, radius);
    if (!isFreezing) {
      earthGrad.addColorStop(0, '#2b82c9');
      earthGrad.addColorStop(0.6, '#0f4880');
      earthGrad.addColorStop(1, '#051d38');
    } else {
      earthGrad.addColorStop(0, lerpColor(color('#2b82c9'), color('#d8f2ff'), freezeRatio).toString('#rrggbbaa'));
      earthGrad.addColorStop(0.6, lerpColor(color('#0f4880'), color('#7ab2d6'), freezeRatio).toString('#rrggbbaa'));
      earthGrad.addColorStop(1, lerpColor(color('#051d38'), color('#1c3852'), freezeRatio).toString('#rrggbbaa'));
    }
    drawingContext.fillStyle = earthGrad;
    ellipse(0, 0, radius * 2, radius * 2);

    fill(isFreezing ? lerpColor(color(45, 110, 65, 160), color(220, 240, 255, 230), freezeRatio) : color(45, 110, 65, 160));
    noStroke();
    ellipse(-radius * 0.25, -radius * 0.15, radius * 0.65, radius * 0.55);
    ellipse(radius * 0.35, radius * 0.2, radius * 0.5, radius * 0.7);

    fill(255, 255, 255, isFreezing ? map(freezeRatio, 0, 1, 140, 220) : 140);
    ellipse(-radius * 0.1, radius * 0.25, radius * 0.8, radius * 0.22);
    ellipse(radius * 0.2, -radius * 0.3, radius * 0.6, radius * 0.18);

    pop();
  }

  // 純淨自然字幕（無任何生硬幾何線條或矩形邊框，只有柔和深色暗角光暈）
  drawPureCaption(title, desc) {
    push();
    let by = height - 55;

    // 柔和暗光背景 (無任何方框)
    drawingContext.save();
    let capGrad = drawingContext.createRadialGradient(width * 0.5, by, 30, width * 0.5, by, width * 0.45);
    capGrad.addColorStop(0, 'rgba(2, 6, 14, 0.85)');
    capGrad.addColorStop(1, 'rgba(2, 6, 14, 0)');
    drawingContext.fillStyle = capGrad;
    rect(0, height - 110, width, 110);
    drawingContext.restore();

    textAlign(CENTER, CENTER);
    textFont("-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif");
    fill(130, 225, 255);
    textSize(14);
    textStyle(BOLD);
    text(title, width * 0.5, by - 14);

    fill(210, 235, 255, 230);
    textSize(12);
    textStyle(NORMAL);
    text(desc, width * 0.5, by + 12);
    pop();
  }

  drawPrologueHUD() {
    push();
    fill(140, 205, 245, 180);
    textSize(11);
    textAlign(RIGHT, TOP);
    textFont("SF Mono", "monospace");
    text("[按空白鍵 Space 或點擊] 跳過序幕 進入生態", width - 20, 18);
    pop();
  }
}

// =============================================================================
// 純淨生物鏈能量流可視化器 (Pure Food Chain Visualizer - 零幾何方框，純光流微粒)
// =============================================================================
class PureFoodChainVisualizer {
  constructor() {
    this.pulseTime = 0;
  }

  display(ventObj, mossObj, shrimpList, fishObj) {
    this.pulseTime += 0.04;
    push();
    blendMode(ADD);

    let ventPos = createVector(ventObj.pos.x, ventObj.pos.y);
    let mossPos = createVector(mossObj.pos.x, mossObj.pos.y - 30);
    let fishHead = fishObj.headPos;

    // 1. 【地核熱液 ➔ 發光苔】：溫差電勢熱光束 (無任何方框)
    this.drawLuminousEnergyArc(ventPos, mossPos, color(255, 140, 40, 120), color(200, 80, 255, 160), 0);

    // 2. 【發光苔 ➔ 微型冰蝦】：有機發光微粒流向冰蝦群
    if (shrimpList.length > 0) {
      for (let i = 0; i < min(4, shrimpList.length); i++) {
        let sPos = shrimpList[i].pos;
        this.drawLuminousEnergyArc(mossPos, sPos, color(180, 70, 255, 100), color(60, 230, 210, 140), i * 0.25);
      }
    }

    // 3. 【微型冰蝦 ➔ 電感魚】：電感鎖定與捕食能量光流
    if (shrimpList.length > 0) {
      let targetShrimp = shrimpList[0].pos;
      this.drawLuminousEnergyArc(targetShrimp, fishHead, color(60, 230, 210, 120), color(100, 240, 255, 180), 0.5);
    }

    // 4. 【電感魚 ➔ 玄武岩裂隙】：代謝有機碎屑回歸閉環
    let bottomFissure = createVector(width * 0.45, height - 15);
    this.drawLuminousEnergyArc(fishHead, bottomFissure, color(100, 240, 255, 90), color(255, 130, 50, 120), 0.75);

    blendMode(BLEND);
    pop();
  }

  drawLuminousEnergyArc(from, to, colA, colB, offset) {
    let ctrlX = (from.x + to.x) * 0.5;
    let ctrlY = min(from.y, to.y) - 35;

    // 柔和微光曲線 (無方框)
    stroke(colA);
    strokeWeight(1.2);
    noFill();
    beginShape();
    vertex(from.x, from.y);
    quadraticVertex(ctrlX, ctrlY, to.x, to.y);
    endShape();

    // 沿著曲線流動之能量光子
    let count = 3;
    for (let i = 0; i < count; i++) {
      let t = (this.pulseTime + offset + i / count) % 1.0;
      let qx = (1 - t) * (1 - t) * from.x + 2 * (1 - t) * t * ctrlX + t * t * to.x;
      let qy = (1 - t) * (1 - t) * from.y + 2 * (1 - t) * t * ctrlY + t * t * to.y;

      let pCol = lerpColor(colA, colB, t);
      fill(pCol);
      noStroke();
      ellipse(qx, qy, 4.5, 4.5);
    }
  }
}

// -----------------------------------------------------------------------------
// 生物鏈能量微粒 (Nutrient Spark)
// -----------------------------------------------------------------------------
class NutrientSpark {
  constructor(x, y, vx, vy, col) {
    this.pos = createVector(x, y);
    this.vel = createVector(vx, vy);
    this.col = col;
    this.life = random(40, 80);
    this.maxLife = this.life;
  }

  update() {
    this.pos.add(this.vel);
    this.vel.mult(0.96);
    this.life--;
  }

  get dead() { return this.life <= 0; }

  display() {
    let a = map(this.life, 0, this.maxLife, 0, 255);
    fill(red(this.col), green(this.col), blue(this.col), a);
    noStroke();
    ellipse(this.pos.x, this.pos.y, 3.2, 3.2);
  }
}

// =============================================================================
// 地質級玄武岩熱液黑煙囪 (Hydrothermal Chimney & Basalt Seabed)
// =============================================================================
class HydrothermalChimney {
  constructor(x, y) {
    this.pos = createVector(x, y);
    this.plumeParticles = [];
    for (let i = 0; i < 45; i++) {
      this.plumeParticles.push(new ChimneySmokeParticle(x, y));
    }
  }

  reposition(x, y) {
    this.pos.set(x, y);
  }

  update(temp) {
    for (let p of this.plumeParticles) {
      p.update(this.pos.x, this.pos.y, temp);
    }
  }

  display() {
    push();
    let x = this.pos.x;
    let y = this.pos.y;

    noStroke();
    let rockGrad = drawingContext.createLinearGradient(x - 180, y, x + 180, height);
    rockGrad.addColorStop(0, '#1c1316');
    rockGrad.addColorStop(0.5, '#120b0e');
    rockGrad.addColorStop(1, '#090507');
    drawingContext.fillStyle = rockGrad;

    beginShape();
    vertex(x - 220, height);
    vertex(x - 160, y + 45);
    vertex(x - 90, y + 20);
    vertex(x - 45, y + 8);
    vertex(x - 18, y);
    vertex(x + 18, y);
    vertex(x + 55, y + 10);
    vertex(x + 110, y + 28);
    vertex(x + 180, y + 55);
    vertex(x + 240, height);
    endShape(CLOSE);

    stroke(85, 45, 25, 180);
    strokeWeight(1.8);
    noFill();
    beginShape();
    vertex(x - 85, y + 26);
    curveVertex(x - 50, y + 22);
    curveVertex(x - 25, y + 12);
    curveVertex(x + 30, y + 16);
    curveVertex(x + 75, y + 35);
    endShape();

    blendMode(ADD);
    let ventHeatGrad = drawingContext.createRadialGradient(x, y + 4, 3, x, y + 4, 45);
    ventHeatGrad.addColorStop(0, 'rgba(255, 230, 160, 0.9)');
    ventHeatGrad.addColorStop(0.3, 'rgba(255, 110, 30, 0.7)');
    ventHeatGrad.addColorStop(1, 'rgba(180, 40, 10, 0)');
    drawingContext.fillStyle = ventHeatGrad;
    ellipse(x, y + 4, 75, 24);

    for (let p of this.plumeParticles) {
      p.display();
    }

    blendMode(BLEND);
    pop();
  }
}

class ChimneySmokeParticle {
  constructor(bx, by) {
    this.bx = bx;
    this.by = by;
    this.reset();
  }

  reset() {
    this.x = this.bx + random(-15, 15);
    this.y = this.by + random(-3, 3);
    this.vx = random(-0.35, 0.35);
    this.vy = random(-2.5, -5.2);
    this.size = random(8, 22);
    this.life = random(60, 130);
    this.maxLife = this.life;
  }

  update(bx, by, temp) {
    this.bx = bx;
    this.by = by;
    let speedMult = map(temp, 100, 300, 0.8, 2.3);
    this.y += this.vy * speedMult;
    this.x += this.vx + sin(this.y * 0.035 + frameCount * 0.05) * 0.8;
    this.size += 0.32;
    this.life--;
    if (this.life <= 0) this.reset();
  }

  display() {
    let t = this.life / this.maxLife;
    let alpha = map(t, 1, 0, 90, 0);
    let r = lerp(120, 255, t);
    let g = lerp(60, 150, t);
    let b = lerp(80, 50, t);
    fill(r, g, b, alpha);
    noStroke();
    ellipse(this.x, this.y, this.size, this.size);
  }
}

// =============================================================================
// 生產者：高擬真發光苔 (Realistic Luminescent Moss - 溫差發電機能具體可視化)
// =============================================================================
class RealisticLuminescentMoss {
  constructor(x, y) {
    this.pos = createVector(x, y);
    this.cushions = [];
    this.sporophytes = [];
    this.thermoelectricSparks = []; // 溫差發電導管光粒 (從 100°C 噴口向上湧入苔蘚)
    this.isBleeding = false;
    this.bleedTimer = 0;

    let clumpData = [
      { dx: -75, dy: 16, r: 36 },
      { dx: -45, dy: 9,  r: 42 },
      { dx: -20, dy: 3,  r: 38 },
      { dx: 18,  dy: 5,  r: 40 },
      { dx: 48,  dy: 12, r: 44 },
      { dx: 85,  dy: 22, r: 35 },
      { dx: -115, dy: 32, r: 30 },
      { dx: 125,  dy: 38, r: 32 }
    ];
    for (let c of clumpData) {
      this.cushions.push(new RealisticMossCushion(x + c.dx, y + c.dy, c.r));
    }

    for (let i = 0; i < 48; i++) {
      let ox = random(-95, 105);
      let oy = map(abs(ox), 0, 105, 1, 35);
      let stalkH = random(40, 85);
      this.sporophytes.push(new RealisticSporophyte(x + ox, y + oy, stalkH));
    }
  }

  reposition(x, y) {
    this.pos.set(x, y);
    let clumpData = [
      { dx: -75, dy: 16, r: 36 },
      { dx: -45, dy: 9,  r: 42 },
      { dx: -20, dy: 3,  r: 38 },
      { dx: 18,  dy: 5,  r: 40 },
      { dx: 48,  dy: 12, r: 44 },
      { dx: 85,  dy: 22, r: 35 },
      { dx: -115, dy: 32, r: 30 },
      { dx: 125,  dy: 38, r: 32 }
    ];
    for (let i = 0; i < this.cushions.length; i++) {
      this.cushions[i].pos.set(x + clumpData[i].dx, y + clumpData[i].dy);
    }
    for (let s of this.sporophytes) {
      let ox = random(-95, 105);
      let oy = map(abs(ox), 0, 105, 1, 35);
      s.base.set(x + ox, y + oy);
    }
  }

  update(vTemp, aTemp) {
    let deltaT = max(10, vTemp - aTemp);
    if (this.bleedTimer > 0) {
      this.bleedTimer--;
      if (this.bleedTimer === 0) this.isBleeding = false;
    }

    for (let c of this.cushions) c.update(deltaT, this.isBleeding);
    for (let s of this.sporophytes) s.update(deltaT, this.isBleeding);

    // 【溫差發電機能展現】：地熱 100°C 與 2°C 冷水溫差驅動之微電流光粒 (從基部沿菌絲湧向孢蒴)
    if (random(1) < map(deltaT, 50, 300, 0.25, 0.9)) {
      let s = random(this.sporophytes);
      this.thermoelectricSparks.push({
        sporo: s,
        prog: 0,
        speed: random(0.02, 0.045)
      });
    }

    for (let i = this.thermoelectricSparks.length - 1; i >= 0; i--) {
      let p = this.thermoelectricSparks[i];
      p.prog += p.speed;
      if (p.prog >= 1.0) {
        this.thermoelectricSparks.splice(i, 1);
      }
    }

    // 發光苔持續產出抗凍孢子微粒漂流至水中 (提供冰蝦實體食物)
    if (frameCount % 40 === 0) {
      let randSporo = random(this.sporophytes);
      let p = randSporo.getCapsulePos();
      nutrientSparks.push(new NutrientSpark(p.x, p.y, random(-0.35, 0.35), random(-0.6, -1.2), color(215, 110, 255)));
    }
  }

  display() {
    push();
    for (let c of this.cushions) {
      c.display();
    }

    for (let s of this.sporophytes) {
      s.display(this.isBleeding);
    }

    // 溫差發電微電流流動 (溫差固碳機能具體展現)
    blendMode(ADD);
    for (let p of this.thermoelectricSparks) {
      let pt = p.sporo.getPointAt(p.prog);
      fill(255, 230, 130, 220);
      noStroke();
      ellipse(pt.x, pt.y, 3.2, 3.2);
    }

    // 高能電子洩壓之柔和紫光漫射 (避免菌絲過熱燒毀機能)
    if (this.isBleeding) {
      drawingContext.save();
      let bleedGrad = drawingContext.createRadialGradient(this.pos.x, this.pos.y - 50, 15, this.pos.x, this.pos.y - 50, 220);
      bleedGrad.addColorStop(0, 'rgba(210, 90, 255, 0.45)');
      bleedGrad.addColorStop(0.5, 'rgba(130, 30, 220, 0.16)');
      bleedGrad.addColorStop(1, 'rgba(20, 0, 60, 0)');
      drawingContext.fillStyle = bleedGrad;
      drawingContext.beginPath();
      drawingContext.arc(this.pos.x, this.pos.y - 50, 220, 0, Math.PI * 2);
      drawingContext.fill();
      drawingContext.restore();
    }
    blendMode(BLEND);

    pop();
  }

  triggerVioletBleed() {
    this.isBleeding = true;
    this.bleedTimer = 180;
  }

  burstSpores() {
    for (let s of this.sporophytes) {
      let tip = s.getCapsulePos();
      for (let k = 0; k < 3; k++) {
        sporeClouds.push(new RealisticSporeDust(tip.x, tip.y));
      }
    }
  }
}

class RealisticMossCushion {
  constructor(x, y, radius) {
    this.pos = createVector(x, y);
    this.r = radius;
    this.fronds = [];

    let count = floor(radius * 1.8);
    for (let i = 0; i < count; i++) {
      let ang = random(TWO_PI);
      let distR = random(0.15, 1.0) * radius;
      this.fronds.push({
        rx: cos(ang) * distR,
        ry: sin(ang) * distR * 0.65,
        len: random(7, 16),
        baseAngle: -HALF_PI + random(-0.75, 0.75),
        phase: random(TWO_PI),
        leafColor: random() > 0.4 ? color(28, 20, 38) : color(20, 26, 32)
      });
    }
  }

  update(deltaT, isBleeding) {}

  display() {
    push();
    translate(this.pos.x, this.pos.y);

    noStroke();
    fill(14, 10, 18);
    ellipse(0, 0, this.r * 2.3, this.r * 1.45);

    for (let f of this.fronds) {
      let sway = sin(frameCount * 0.03 + f.phase) * 0.08;
      let curA = f.baseAngle + sway;
      let ex = f.rx + cos(curA) * f.len;
      let ey = f.ry + sin(curA) * f.len;

      stroke(f.leafColor);
      strokeWeight(1.6);
      line(f.rx, f.ry, ex, ey);

      blendMode(ADD);
      noStroke();
      fill(160, 65, 240, 130);
      ellipse(ex, ey, 2.2, 2.2);
      blendMode(BLEND);
    }
    pop();
  }
}

class RealisticSporophyte {
  constructor(bx, by, stalkH) {
    this.base = createVector(bx, by);
    this.h = stalkH;
    this.swaySeed = random(TWO_PI);
    this.flex = random(-0.3, 0.3);
  }

  update(deltaT, isBleeding) {}

  getCapsulePos() {
    let t = frameCount * 0.022 + this.swaySeed;
    let sway = sin(t) * 14 + this.flex * 22;
    return createVector(this.base.x + sway, this.base.y - this.h);
  }

  getPointAt(prog) {
    let tip = this.getCapsulePos();
    let midX = (this.base.x + tip.x) * 0.5 + this.flex * 18;
    let midY = (this.base.y + tip.y) * 0.5;
    let qx = (1 - prog) * (1 - prog) * this.base.x + 2 * (1 - prog) * prog * midX + prog * prog * tip.x;
    let qy = (1 - prog) * (1 - prog) * this.base.y + 2 * (1 - prog) * prog * midY + prog * prog * tip.y;
    return createVector(qx, qy);
  }

  display(isBleed) {
    let tip = this.getCapsulePos();
    let midX = (this.base.x + tip.x) * 0.5 + this.flex * 18;
    let midY = (this.base.y + tip.y) * 0.5;

    push();
    noFill();
    stroke(75, 38, 65, 230);
    strokeWeight(1.2);
    beginShape();
    vertex(this.base.x, this.base.y);
    quadraticVertex(midX, midY, tip.x, tip.y);
    endShape();

    let stalkAngle = atan2(tip.y - midY, tip.x - midX);
    translate(tip.x, tip.y);
    rotate(stalkAngle + HALF_PI);

    noStroke();
    fill(35, 18, 45);
    ellipse(0, 0, 6.5, 11);

    blendMode(ADD);
    let pulse = 140 + sin(frameCount * 0.09 + this.swaySeed) * 50;
    if (isBleed) pulse = 240;
    fill(195, 75, 255, pulse);
    ellipse(0, 0, 5, 8.5);

    fill(250, 215, 160, 220);
    triangle(-2, -5.5, 2, -5.5, 0, -8.5);

    blendMode(BLEND);
    pop();
  }
}

class RealisticSporeDust {
  constructor(x, y) {
    this.pos = createVector(x, y);
    let a = random(-PI * 0.88, -PI * 0.12);
    let spd = random(1.6, 5.2);
    this.vel = createVector(cos(a) * spd, sin(a) * spd);
    this.life = random(130, 240);
    this.maxLife = this.life;
    this.size = random(2.2, 4.2);
  }

  update() {
    this.pos.add(this.vel);
    this.vel.mult(0.97);
    this.vel.x += sin(this.pos.y * 0.03 + frameCount * 0.035) * 0.12;
    this.vel.y -= 0.09;
    this.life--;
  }

  get dead() { return this.life <= 0; }

  display() {
    push();
    blendMode(ADD);
    let a = map(this.life, 0, this.maxLife, 0, 220);
    fill(215, 115, 255, a);
    noStroke();
    ellipse(this.pos.x, this.pos.y, this.size, this.size);
    fill(255, 255, 255, a * 0.7);
    ellipse(this.pos.x, this.pos.y, this.size * 0.5, this.size * 0.5);
    blendMode(BLEND);
    pop();
  }
}

// =============================================================================
// 電感魚卵囊 (Realistic Fish Egg - 代際守護目標)
// =============================================================================
class RealisticFishEgg {
  constructor(x, y) {
    this.pos = createVector(x, y);
  }

  reposition(x, y) {
    this.pos.set(x, y);
  }

  update() {}

  display() {
    push();
    let x = this.pos.x;
    let y = this.pos.y;

    noStroke();
    fill(18, 12, 16);
    ellipse(x, y + 15, 60, 20);

    stroke(70, 160, 210, 190);
    strokeWeight(1.8);
    let eggGrad = drawingContext.createLinearGradient(x - 16, y - 24, x + 16, y + 24);
    eggGrad.addColorStop(0, '#0c2838');
    eggGrad.addColorStop(0.5, '#071822');
    eggGrad.addColorStop(1, '#030c12');
    drawingContext.fillStyle = eggGrad;
    ellipse(x, y, 34, 48);

    blendMode(ADD);
    let beat = sin(frameCount * 0.055) * 3;
    fill(255, 185, 70, 160);
    ellipse(x, y + 2, 16 + beat, 22 + beat);
    fill(90, 235, 255, 110);
    ellipse(x, y, 24, 32);

    blendMode(BLEND);
    pop();
  }
}

// =============================================================================
// 頂級捕食者：擬真深海電感銀鮫 (Realistic Chimaera Fish - 電感獵捕機能具體展現)
// =============================================================================
class RealisticChimaeraFish {
  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = createVector(1.3, 0);
    this.acc = createVector(0, 0);
    this.target = createVector(x, y);

    this.numSegs = 22;
    this.segLen = 13.5;
    this.segs = [];
    for (let i = 0; i < this.numSegs; i++) {
      this.segs.push(createVector(x - i * this.segLen, y));
    }
    this.angles = new Array(this.numSegs).fill(0);

    this.radii = [];
    for (let i = 0; i < this.numSegs; i++) {
      let t = i / (this.numSegs - 1);
      let r;
      if (t < 0.12) {
        r = map(t, 0, 0.12, 11, 27);
      } else if (t < 0.36) {
        r = map(t, 0.12, 0.36, 27, 23);
      } else if (t < 0.72) {
        r = map(t, 0.36, 0.72, 23, 10);
      } else {
        r = map(t, 0.72, 1.0, 10, 2.2);
      }
      this.radii.push(r);
    }

    this.barbels = [
      new RealisticBarbel(-0.55, 42, 5),
      new RealisticBarbel(0.55, 42, 5),
      new RealisticBarbel(-0.2, 58, 6),
      new RealisticBarbel(0.2, 58, 6)
    ];

    this.state = 'CRUISE';
    this.metabolicMode = 'LOW';
    this.maxSpeed = 1.45;
    this.finCycle = 0;
    this.guardTheta = 0;
    this.energyAbsorption = 0;
    this.stalkingTarget = null;
  }

  get headPos() {
    return this.segs[0];
  }

  toggleGuardEgg() {
    this.state = this.state === 'GUARD_EGG' ? 'CRUISE' : 'GUARD_EGG';
  }

  sense(shrimpList, moss, eggObj, mx, my) {
    let head = this.segs[0];

    // 【代際守護機能】：在巨型卵囊周圍以低速盤旋護卵
    if (this.state === 'GUARD_EGG') {
      this.guardTheta += 0.011;
      this.target.set(eggObj.pos.x + cos(this.guardTheta) * 125, eggObj.pos.y - 35 + sin(this.guardTheta) * 45);
      return;
    }

    // 【羅倫氏電感獵捕機能】：探測微型冰蝦發出的肌肉神經電波
    let closest = null;
    let minD = 230;
    for (let s of shrimpList) {
      let d = dist(head.x, head.y, s.pos.x, s.pos.y);
      if (d < minD) {
        minD = d;
        closest = s;
      }
    }

    this.stalkingTarget = closest;

    if (closest) {
      this.target = closest.pos.copy();
      let d = dist(head.x, head.y, closest.pos.x, closest.pos.y);
      if (d < 65) {
        this.state = 'STRIKE';
        // 瞬間發動突刺生物電弧擊昏並吞食
        if (d < 30) {
          closest.consumed = true;
          this.energyAbsorption = 1.0; // 捕食成功，能量充盈注入側線
          triggerDischargeSound();
        }
      } else {
        this.state = 'HUNT';
      }
    } else {
      this.state = 'CRUISE';
      if (frameCount % 180 === 0 || p5.Vector.dist(head, this.target) < 55) {
        this.target.set(random(width * 0.15, width * 0.85), random(height * 0.25, height * 0.78));
      }
    }
  }

  update() {
    let head = this.segs[0];
    let desired = p5.Vector.sub(this.target, head);
    let speed = this.metabolicMode === 'LOW' ? this.maxSpeed : this.maxSpeed * 1.8;
    if (this.state === 'STRIKE') speed *= 1.6;

    desired.setMag(speed);
    let steer = p5.Vector.sub(desired, this.vel).limit(0.06);
    this.acc.add(steer);
    this.vel.add(this.acc);
    this.vel.limit(speed);
    head.add(this.vel);
    this.acc.mult(0);

    this.angles[0] = this.vel.heading();
    this.finCycle += 0.075 * (speed / 1.45);

    for (let i = 1; i < this.numSegs; i++) {
      let prev = this.segs[i - 1];
      let curr = this.segs[i];
      let dir = p5.Vector.sub(curr, prev).setMag(this.segLen);
      curr.set(p5.Vector.add(prev, dir));
      this.angles[i] = dir.heading();
    }

    for (let b of this.barbels) {
      b.update(head, this.angles[0], this.vel);
    }

    if (this.energyAbsorption > 0) this.energyAbsorption -= 0.02;
  }

  display() {
    push();
    this.drawRealisticPectoralFins();
    this.drawRealisticDorsalFin();
    this.drawRealisticCaudalFin();
    this.drawRealisticFishBody();
    this.drawRealisticFishHead();
    this.drawLateralLine();

    // 羅倫氏電感天線主動掃描獵物電流之微光漣漪 (自然無方框)
    if (this.state === 'HUNT' && this.stalkingTarget) {
      this.drawElectroLocationRadar();
    }

    pop();
  }

  // 電感魚羅倫氏陣列電場定位 (微波漣漪)
  drawElectroLocationRadar() {
    let head = this.segs[0];
    let target = this.stalkingTarget.pos;
    push();
    blendMode(ADD);
    let d = dist(head.x, head.y, target.x, target.y);
    let pulseR = (frameCount * 2.5) % d;
    stroke(80, 220, 255, map(pulseR, 0, d, 140, 0));
    strokeWeight(1);
    noFill();
    let angTo = atan2(target.y - head.y, target.x - head.x);
    arc(head.x, head.y, pulseR * 2, pulseR * 1.5, angTo - 0.45, angTo + 0.45);
    blendMode(BLEND);
    pop();
  }

  drawRealisticFishBody() {
    let leftPts = [];
    let rightPts = [];

    for (let i = 0; i < this.numSegs; i++) {
      let p = this.segs[i];
      let ang = this.angles[i];
      let r = this.radii[i];
      leftPts.push(createVector(p.x + cos(ang - HALF_PI) * r, p.y + sin(ang - HALF_PI) * r));
      rightPts.push(createVector(p.x + cos(ang + HALF_PI) * r, p.y + sin(ang + HALF_PI) * r));
    }

    push();
    let head = this.segs[0];
    let bodyGrad = drawingContext.createLinearGradient(head.x, head.y - 25, head.x, head.y + 25);
    bodyGrad.addColorStop(0, '#0a2236');
    bodyGrad.addColorStop(0.5, '#071724');
    bodyGrad.addColorStop(1, '#11354d');
    drawingContext.fillStyle = bodyGrad;

    stroke(55, 145, 195, 150);
    strokeWeight(1.2);

    beginShape();
    for (let pt of leftPts) curveVertex(pt.x, pt.y);
    for (let i = rightPts.length - 1; i >= 0; i--) curveVertex(rightPts[i].x, rightPts[i].y);
    endShape(CLOSE);

    // V 形肌節陰影 (Myomeres)
    stroke(15, 45, 68, 120);
    strokeWeight(1.2);
    noFill();
    for (let i = 2; i < this.numSegs - 2; i += 2) {
      let p = this.segs[i];
      let ang = this.angles[i];
      let r = this.radii[i];
      let pTop = p5.Vector.add(p, p5.Vector.fromAngle(ang - HALF_PI, r * 0.85));
      let pMid = p5.Vector.add(p, p5.Vector.fromAngle(ang, 4));
      let pBot = p5.Vector.add(p, p5.Vector.fromAngle(ang + HALF_PI, r * 0.85));
      line(pTop.x, pTop.y, pMid.x, pMid.y);
      line(pMid.x, pMid.y, pBot.x, pBot.y);
    }

    // 捕食成功後沿脊柱流動之能量充盈光芒 (食物鏈物質吸收機能)
    if (this.energyAbsorption > 0) {
      blendMode(ADD);
      stroke(100, 255, 230, this.energyAbsorption * 220);
      strokeWeight(2.5);
      beginShape();
      for (let p of this.segs) curveVertex(p.x, p.y);
      endShape();
      blendMode(BLEND);
    }

    pop();
  }

  drawRealisticFishHead() {
    let head = this.segs[0];
    let ang = this.angles[0];

    push();
    let mouthTip = createVector(head.x + cos(ang) * 16, head.y + sin(ang) * 16);
    let jawCleft = createVector(head.x + cos(ang + 0.5) * 8, head.y + sin(ang + 0.5) * 8);
    stroke(65, 165, 215, 190);
    strokeWeight(1.4);
    line(mouthTip.x, mouthTip.y, jawCleft.x, jawCleft.y);

    noFill();
    stroke(50, 130, 175, 170);
    strokeWeight(1.6);
    let gillBase = createVector(head.x + cos(ang) * 3, head.y + sin(ang) * 3);
    arc(gillBase.x, gillBase.y, 22, 28, ang + PI - 0.7, ang + PI + 0.7);

    // 平滑退化眼痕跡 (自然盲眼)
    fill(18, 48, 72, 190);
    noStroke();
    let eyeDist = 11.5;
    ellipse(head.x + cos(ang + 0.62) * eyeDist, head.y + sin(ang + 0.62) * eyeDist, 4.5, 3.2);
    ellipse(head.x + cos(ang - 0.62) * eyeDist, head.y + sin(ang - 0.62) * eyeDist, 4.5, 3.2);

    // 羅倫氏壺腹感應微孔
    fill(130, 225, 255, 120);
    for (let a = -0.55; a <= 0.55; a += 0.28) {
      let px = head.x + cos(ang + a) * 17;
      let py = head.y + sin(ang + a) * 17;
      ellipse(px, py, 1.8, 1.8);
    }

    for (let b of this.barbels) b.display();
    pop();
  }

  drawRealisticPectoralFins() {
    let p = this.segs[2];
    let ang = this.angles[2];
    let wave = sin(this.finCycle) * 0.35;

    for (let side = -1; side <= 1; side += 2) {
      push();
      let norm = ang + HALF_PI * side;
      let bx = p.x + cos(norm) * (this.radii[2] - 2);
      let by = p.y + sin(norm) * (this.radii[2] - 2);
      let finA = ang + (PI * 0.62 + wave) * side;
      let len = 34;

      stroke(70, 185, 235, 130);
      strokeWeight(0.9);
      fill(35, 110, 160, 45);

      beginShape();
      vertex(bx, by);
      let t1 = createVector(bx + cos(finA - 0.35 * side) * (len * 0.75), by + sin(finA - 0.35 * side) * (len * 0.75));
      let t2 = createVector(bx + cos(finA) * len, by + sin(finA) * len);
      let t3 = createVector(bx + cos(finA + 0.35 * side) * (len * 0.6), by + sin(finA + 0.35 * side) * (len * 0.6));
      curveVertex(bx, by);
      curveVertex(t1.x, t1.y);
      curveVertex(t2.x, t2.y);
      curveVertex(t3.x, t3.y);
      curveVertex(bx, by);
      endShape(CLOSE);

      line(bx, by, t1.x, t1.y);
      line(bx, by, t2.x, t2.y);
      line(bx, by, t3.x, t3.y);
      pop();
    }
  }

  drawRealisticDorsalFin() {
    push();
    noStroke();
    fill(45, 130, 185, 55);

    beginShape();
    for (let i = 4; i < 14; i++) {
      let p = this.segs[i];
      let ang = this.angles[i];
      let norm = ang - HALF_PI;
      let h = map(sin(map(i, 4, 14, 0, PI)), 0, 1, 3, 15) + sin(this.finCycle + i * 0.3) * 2;
      vertex(p.x + cos(norm) * (this.radii[i] + h), p.y + sin(norm) * (this.radii[i] + h));
    }
    for (let i = 13; i >= 4; i--) {
      let p = this.segs[i];
      let ang = this.angles[i];
      let norm = ang - HALF_PI;
      vertex(p.x + cos(norm) * this.radii[i], p.y + sin(norm) * this.radii[i]);
    }
    endShape(CLOSE);
    pop();
  }

  drawRealisticCaudalFin() {
    let tail = this.segs[this.numSegs - 1];
    let prev = this.segs[this.numSegs - 2];
    let tailAng = atan2(tail.y - prev.y, tail.x - prev.x);

    push();
    translate(tail.x, tail.y);
    rotate(tailAng);

    stroke(75, 195, 245, 150);
    strokeWeight(1);
    fill(35, 115, 170, 70);

    beginShape();
    vertex(0, 0);
    curveVertex(0, 0);
    curveVertex(30, -15);
    curveVertex(38, -4);
    curveVertex(18, 0);
    curveVertex(30, 11);
    curveVertex(22, 15);
    curveVertex(0, 0);
    endShape(CLOSE);

    line(0, 0, 30, -15);
    line(0, 0, 38, -4);
    line(0, 0, 30, 11);
    pop();
  }

  drawLateralLine() {
    push();
    blendMode(ADD);
    stroke(80, 225, 255, 110);
    strokeWeight(1.2);
    noFill();
    beginShape();
    for (let i = 2; i < this.numSegs - 1; i++) {
      let p = this.segs[i];
      curveVertex(p.x, p.y);
    }
    endShape();

    noStroke();
    fill(130, 240, 255, 170);
    for (let i = 3; i < this.numSegs - 2; i += 3) {
      let p = this.segs[i];
      ellipse(p.x, p.y, 2.4, 2.4);
    }
    blendMode(BLEND);
    pop();
  }

  dischargeStun() {
    let head = this.segs[0];
    shockwaves.push(new RealisticShockwave(head.x, head.y, 230));

    for (let i = 0; i < 9; i++) {
      let segIdx = floor(random(0, 6));
      let p = this.segs[segIdx];
      let a = random(TWO_PI);
      let len = random(60, 160);
      electricLightning.push(new RealisticLightning(p.x, p.y, p.x + cos(a) * len, p.y + sin(a) * len));
    }
    triggerDischargeSound();
  }
}

class RealisticBarbel {
  constructor(angOffset, len, joints) {
    this.angOffset = angOffset;
    this.len = len;
    this.joints = joints;
    this.nodes = [];
    for (let i = 0; i < joints; i++) this.nodes.push(createVector(0, 0));
  }

  update(headPos, headAng, vel) {
    let segL = this.len / this.joints;
    let baseA = headAng + this.angOffset;
    this.nodes[0] = headPos.copy();

    let curr = headPos.copy();
    let sway = sin(frameCount * 0.08 + this.angOffset) * 0.16;

    for (let i = 1; i < this.joints; i++) {
      let a = baseA + sway * (i / this.joints);
      curr.x += cos(a) * segL;
      curr.y += sin(a) * segL;
      this.nodes[i] = curr.copy();
    }
  }

  display() {
    push();
    noFill();
    stroke(90, 195, 235, 160);
    strokeWeight(1.2);
    beginShape();
    for (let n of this.nodes) curveVertex(n.x, n.y);
    endShape();

    let tip = this.nodes[this.nodes.length - 1];
    blendMode(ADD);
    fill(120, 235, 255, 200);
    noStroke();
    ellipse(tip.x, tip.y, 2.8, 2.8);
    blendMode(BLEND);
    pop();
  }
}

// =============================================================================
// 初級消費者：深海微型冰蝦 (Realistic Shrimp - 取食發光孢子、散發肌肉生物微電)
// =============================================================================
class RealisticShrimp {
  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = p5.Vector.random2D().mult(0.6);
    this.consumed = false;
    this.gutGlow = 0;            // 取食發光苔後的腸道生物螢光
    this.electricPulseR = 0;     // 游動肌肉產生的毫伏級微電場波紋
  }

  update(predatorHead, mossPos) {
    // 【生物鏈進食行為】：主動游向火山岩上的發光苔覓食
    let toMoss = p5.Vector.sub(mossPos, this.pos);
    let distMoss = toMoss.mag();
    if (distMoss > 45) {
      this.vel.add(toMoss.limit(0.04));
    } else {
      // 在苔毯邊緣啃食孢子
      if (random(1) < 0.09) {
        this.gutGlow = 1.0;
        nutrientSparks.push(new NutrientSpark(this.pos.x, this.pos.y, random(-0.5, 0.5), random(-0.5, 0.5), color(200, 90, 255)));
      }
    }

    // 避開頂級捕食者
    let d = dist(this.pos.x, this.pos.y, predatorHead.x, predatorHead.y);
    if (d < 110) {
      let flee = p5.Vector.sub(this.pos, predatorHead).setMag(1.9);
      this.vel.add(flee);
    }

    this.vel.limit(1.4);
    this.pos.add(this.vel);

    if (this.gutGlow > 0) this.gutGlow -= 0.015;

    // 肌肉收縮持續產生微弱電位擴散
    this.electricPulseR += 0.8;
    if (this.electricPulseR > 28) this.electricPulseR = 0;
  }

  display() {
    push();
    let ang = this.vel.heading();

    // 冰蝦肌肉運動產生之微弱生物電場漣漪 (電感魚以此定位，具體可視化)
    blendMode(ADD);
    let epAlpha = map(this.electricPulseR, 0, 28, 90, 0);
    stroke(80, 240, 220, epAlpha);
    strokeWeight(0.8);
    noFill();
    ellipse(this.pos.x, this.pos.y, this.electricPulseR * 2, this.electricPulseR * 1.5);
    blendMode(BLEND);

    translate(this.pos.x, this.pos.y);
    rotate(ang);

    // 半透明幾丁質甲殼
    noStroke();
    fill(130, 225, 215, 160);
    ellipse(0, 0, 7.5, 3.8);

    // 取食發光苔孢子後的腹腔紫金螢光 (食物鏈傳遞機能)
    if (this.gutGlow > 0) {
      blendMode(ADD);
      fill(220, 110, 255, this.gutGlow * 220);
      ellipse(0, 0, 4.5, 2.2);
      blendMode(BLEND);
    }

    stroke(170, 250, 235, 130);
    strokeWeight(0.6);
    line(3, -1, 9, -4.5);
    line(3, 1, 9, 4.5);
    pop();
  }
}

// =============================================================================
// 深海有機雪 (Realistic Marine Snow - 分解沉積物質回歸循環)
// =============================================================================
class RealisticMarineSnow {
  constructor() {
    this.x = random(width);
    this.y = random(height);
    this.z = random(0.2, 1.0);
    this.size = map(this.z, 0.2, 1.0, 1.2, 3.4);
    this.speed = map(this.z, 0.2, 1.0, 0.15, 0.55);
    this.alpha = map(this.z, 0.2, 1.0, 40, 130);
  }

  update(fishHead) {
    this.y += this.speed;
    this.x += sin(this.y * 0.02 + frameCount * 0.02) * 0.25;

    let d = dist(this.x, this.y, fishHead.x, fishHead.y);
    if (d < 85) {
      let pushVec = createVector(this.x - fishHead.x, this.y - fishHead.y).setMag(1.2);
      this.x += pushVec.x;
      this.y += pushVec.y;
    }

    if (this.y > height) {
      this.y = 0;
      this.x = random(width);
    }
  }

  display() {
    noStroke();
    fill(190, 225, 245, this.alpha);
    ellipse(this.x, this.y, this.size, this.size);
  }
}

// =============================================================================
// 生物放電閃電與震波
// =============================================================================
class RealisticShockwave {
  constructor(x, y, maxR) {
    this.x = x;
    this.y = y;
    this.r = 10;
    this.maxR = maxR;
    this.dead = false;
  }

  update() {
    this.r += 9.5;
    if (this.r >= this.maxR) this.dead = true;
  }

  display() {
    push();
    blendMode(ADD);
    let a = map(this.r, 10, this.maxR, 230, 0);
    noFill();
    stroke(110, 230, 255, a);
    strokeWeight(2);
    ellipse(this.x, this.y, this.r * 2, this.r * 1.8);
    blendMode(BLEND);
    pop();
  }
}

class RealisticLightning {
  constructor(x1, y1, x2, y2) {
    this.pts = [];
    let d = dist(x1, y1, x2, y2);
    let steps = max(4, floor(d / 12));
    for (let i = 0; i <= steps; i++) {
      let t = i / steps;
      let px = lerp(x1, x2, t) + (i > 0 && i < steps ? random(-8, 8) : 0);
      let py = lerp(y1, y2, t) + (i > 0 && i < steps ? random(-8, 8) : 0);
      this.pts.push(createVector(px, py));
    }
    this.life = 7;
  }

  update() { this.life--; }
  get dead() { return this.life <= 0; }

  display() {
    push();
    blendMode(ADD);
    stroke(215, 245, 255, 230);
    strokeWeight(1.6);
    noFill();
    beginShape();
    for (let p of this.pts) vertex(p.x, p.y);
    endShape();
    blendMode(BLEND);
    pop();
  }
}

// =============================================================================
// Web Audio 純程式音效合成
// =============================================================================
function initAudio() {
  if (audioCtx) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();

    droneOsc = audioCtx.createOscillator();
    droneGain = audioCtx.createGain();
    droneOsc.type = 'sine';
    droneOsc.frequency.setValueAtTime(48, audioCtx.currentTime);
    droneGain.gain.setValueAtTime(soundEnabled ? 0.08 : 0, audioCtx.currentTime);
    droneOsc.connect(droneGain);
    droneGain.connect(audioCtx.destination);
    droneOsc.start();

    electricOsc = audioCtx.createOscillator();
    electricGain = audioCtx.createGain();
    electricOsc.type = 'triangle';
    electricOsc.frequency.setValueAtTime(240, audioCtx.currentTime);
    electricGain.gain.setValueAtTime(soundEnabled ? 0.03 : 0, audioCtx.currentTime);
    electricOsc.connect(electricGain);
    electricGain.connect(audioCtx.destination);
    electricOsc.start();
  } catch(e) {}
}

function toggleAudio() {
  soundEnabled = !soundEnabled;
  if (!audioCtx) initAudio();
  if (audioCtx) {
    let now = audioCtx.currentTime;
    if (droneGain) droneGain.gain.setTargetAtTime(soundEnabled ? 0.08 : 0, now, 0.05);
    if (electricGain) electricGain.gain.setTargetAtTime(soundEnabled ? 0.03 : 0, now, 0.05);
  }
  return soundEnabled;
}

function updateAudioSynthesis() {
  if (!audioCtx || !soundEnabled || !electricOsc) return;
  let freq = electricFish.state === 'STRIKE' ? 440 : (electricFish.metabolicMode === 'LOW' ? 220 : 320);
  electricOsc.frequency.setTargetAtTime(freq, audioCtx.currentTime, 0.05);
}

function triggerDischargeSound() {
  if (!audioCtx || !soundEnabled) return;
  try {
    let now = audioCtx.currentTime;
    let zap = audioCtx.createOscillator();
    let zapG = audioCtx.createGain();
    zap.type = 'sawtooth';
    zap.frequency.setValueAtTime(780, now);
    zap.frequency.exponentialRampToValueAtTime(70, now + 0.25);
    zapG.gain.setValueAtTime(0.2, now);
    zapG.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    zap.connect(zapG);
    zapG.connect(audioCtx.destination);
    zap.start(now);
    zap.stop(now + 0.26);
  } catch(e) {}
}

function triggerSporeSound() {
  if (!audioCtx || !soundEnabled) return;
  try {
    let now = audioCtx.currentTime;
    let bufSize = audioCtx.sampleRate * 0.35;
    let buf = audioCtx.createBuffer(1, bufSize, audioCtx.sampleRate);
    let data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

    let noise = audioCtx.createBufferSource();
    noise.buffer = buf;
    let filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(250, now + 0.3);

    let g = audioCtx.createGain();
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    noise.connect(filter);
    filter.connect(g);
    g.connect(audioCtx.destination);
    noise.start(now);
  } catch(e) {}
}

function mousePressed() {
  initAudio();
  if (appState === 'PROLOGUE') {
    cosmicPrologue.finishPrologue();
  } else {
    if (worldMode === 'SUBTERRANEAN') {
      shrimps.push(new RealisticShrimp(mouseX, mouseY));
    }
  }
}
