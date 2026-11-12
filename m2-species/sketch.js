// =============================================================================
// 極光白晝 ‧ 高擬真深海極限生態系 (Hyper-Realistic Deep-Sea Biome)
// 核心視覺：地質級玄武岩熱液噴口 ‧ 高擬真蘚苔群落 (羽狀葉叢+長柄孢蒴) ‧ 擬真深海電感銀鮫
// =============================================================================

let worldMode = 'SUBTERRANEAN'; // 'SUBTERRANEAN' | 'SURFACE'
let ventTemp = 120.0;          // 熱液噴口溫度 (°C)
let ambientTemp = 2.8;         // 暗河水溫 (°C)

// 主體物件
let electricFish;              // 擬真深海電感銀鮫 (真實魚類解剖骨骼、鰭條、肌節、側線)
let mossColony;                // 擬真發光苔 (高密度蘚苔墊、細長蒴柄、水滴形發光孢蒴)
let hydrothermalChimney;       // 地質級玄武岩與硫化礦物熱液黑煙囪
let eggNest;                   // 避風岩穴中之半透明堅硬幾何魚卵
let shrimps = [];              // 深海微型冰蝦 (透明甲殼、腹足微動)
let marineSnow = [];           // 深海有機碎屑雪 (Marine Snow，具遠近景深與流體擾動)
let sporeClouds = [];          // 蘚苔釋放之真實微光孢子雲
let shockwaves = [];           // 電震波
let electricLightning = [];    // 生物放電雷弧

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

  // 初始化星空 (地表極光備用)
  for (let i = 0; i < 240; i++) {
    surfaceStars.push({
      x: random(width),
      y: random(height * 0.7),
      r: random(0.6, 2.0),
      alpha: random(100, 255),
      twinkle: random(0.01, 0.04)
    });
  }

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

  // 初始化深海有機雪粒子 (具遠近視差與景深模糊度)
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
  if (worldMode === 'SUBTERRANEAN') {
    drawSubterraneanEnvironment();
  } else {
    drawSurfaceAuroraEnvironment();
  }

  updateAudioSynthesis();
}

// -----------------------------------------------------------------------------
// 地底暗河：擬真深海地質與生物環境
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

  // 4. 地質級火山玄武岩黑煙囪與硫化礦物岩床
  hydrothermalChimney.update(ventTemp);
  hydrothermalChimney.display();

  // 5. 生產者：擬真發光苔 (密生蘚毯 + 挺立纖細長柄 + 水滴發光孢蒴)
  mossColony.update(ventTemp, ambientTemp);
  mossColony.display();

  // 6. 電感魚卵囊 (具有深海幾何硬殼與半透明胚胎搏動)
  eggNest.update();
  eggNest.display();

  // 7. 初級消費者：深海微型冰蝦
  for (let i = shrimps.length - 1; i >= 0; i--) {
    let s = shrimps[i];
    s.update(electricFish.headPos, mossColony.pos);
    s.display();
    if (s.consumed) {
      shrimps.splice(i, 1);
      if (shrimps.length < 8) {
        shrimps.push(new RealisticShrimp(random(width * 0.5, width * 0.95), random(height * 0.45, height * 0.85)));
      }
    }
  }

  // 8. 蘚苔噴發之微光有機孢子雲
  for (let i = sporeClouds.length - 1; i >= 0; i--) {
    let sp = sporeClouds[i];
    sp.update();
    sp.display();
    if (sp.dead) sporeClouds.splice(i, 1);
  }

  // 9. 生物電震波與閃電弧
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

  // 10. 頂級捕食者：擬真深海電感銀鮫 (真實魚形、魚頭、魚鰭、肌節)
  electricFish.sense(shrimps, mossColony, eggNest, mouseX, mouseY);
  electricFish.update();
  electricFish.display();

  // 11. 前景深海雪 (近景流動擾動)
  for (let i = 30; i < marineSnow.length; i++) {
    marineSnow[i].update(electricFish.headPos);
    marineSnow[i].display();
  }
}

// -----------------------------------------------------------------------------
// 地表極光白晝環境
// -----------------------------------------------------------------------------
function drawSurfaceAuroraEnvironment() {
  background(2, 4, 10);

  // 星空
  noStroke();
  for (let s of surfaceStars) {
    let a = s.alpha + sin(frameCount * s.twinkle) * 40;
    fill(215, 235, 255, a);
    ellipse(s.x, s.y, s.r, s.r);
  }

  // 極光白晝光幔 (地磁光暈波紋)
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

  // 結晶尖銳冰峰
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
  // 多層高解析水體漸層
  let grad = drawingContext.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, '#020b16');      // 頂部近冰蓋寒藍
  grad.addColorStop(0.45, '#01060d');   // 中層透光阻斷暗淵
  grad.addColorStop(0.82, '#080509');   // 底層近噴口微透地熱紅紫
  grad.addColorStop(1, '#110709');      // 噴口熔岩基座
  drawingContext.fillStyle = grad;
  drawingContext.fillRect(0, 0, width, height);

  // 熱液湧泉漫射柔光 (Subsurface Thermal Radiance)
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
  // 冰蓋基底漸層
  let ceilH = 85;
  let iceGrad = drawingContext.createLinearGradient(0, 0, 0, ceilH);
  iceGrad.addColorStop(0, 'rgba(160, 225, 255, 0.85)');
  iceGrad.addColorStop(0.4, 'rgba(80, 170, 220, 0.4)');
  iceGrad.addColorStop(1, 'rgba(10, 40, 70, 0)');
  drawingContext.fillStyle = iceGrad;
  drawingContext.fillRect(0, 0, width, ceilH);

  // 天然懸垂冰指 (Brinicles - 具有結晶多稜角陰影)
  noStroke();
  for (let x = 25; x < width; x += 65) {
    let h = map(noise(x * 0.025), 0, 1, 20, 75);
    // 陰影翼
    fill(90, 180, 230, 60);
    triangle(x - 14, 0, x + 14, 0, x, h);
    // 高光晶芯
    fill(230, 250, 255, 120);
    triangle(x - 3, 0, x + 3, 0, x, h * 0.8);
  }
  pop();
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

    // 1. 底層玄武岩基石 (自然裂痕、地殼枕狀玄武岩輪廓)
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

    // 2. 玄武岩縫隙與硫化金屬礦脈沉積 (銅鐵硫化物鐵鏽金橘紋理)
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

    // 3. 噴口熱液核心 (深紅金光，熱對流核心)
    blendMode(ADD);
    let ventHeatGrad = drawingContext.createRadialGradient(x, y + 4, 3, x, y + 4, 45);
    ventHeatGrad.addColorStop(0, 'rgba(255, 230, 160, 0.9)');
    ventHeatGrad.addColorStop(0.3, 'rgba(255, 110, 30, 0.7)');
    ventHeatGrad.addColorStop(1, 'rgba(180, 40, 10, 0)');
    drawingContext.fillStyle = ventHeatGrad;
    ellipse(x, y + 4, 75, 24);

    // 4. 滾滾噴出的熱液礦物微粒羽流 (黑煙/白煙對流羽流)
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
    // 由熾熱金色過渡至深灰暗紫硫化物微粒
    let r = lerp(120, 255, t);
    let g = lerp(60, 150, t);
    let b = lerp(80, 50, t);
    fill(r, g, b, alpha);
    noStroke();
    ellipse(this.x, this.y, this.size, this.size);
  }
}

// =============================================================================
// 生產者：高擬真發光苔 (Realistic Luminescent Moss)
// 包含：密生羽狀苔毯 (Moss Velvet Carpet) + 纖細長柄蒴柄 + 具次表面散射的擬真發光孢蒴
// =============================================================================
class RealisticLuminescentMoss {
  constructor(x, y) {
    this.pos = createVector(x, y);
    this.cushions = [];    // 匍匐於玄武岩上的密集苔蘚墊
    this.sporophytes = []; // 挺立細長的長柄孢蒴群
    this.isBleeding = false;
    this.bleedTimer = 0;

    // 分布在噴口兩側玄武岩坡面上的天然苔叢群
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

    // 挺立生長的真實苔蘚孢子柄與孢蒴 (Sporophytes)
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
  }

  display() {
    push();
    // 1. 底層密生羽狀苔蘚葉毯 (Velvet Leaf Cushions)
    for (let c of this.cushions) {
      c.display();
    }

    // 2. 頂層纖細長柄與發光孢蒴 (Sporophytes & Glowing Capsules)
    for (let s of this.sporophytes) {
      s.display(this.isBleeding);
    }

    // 3. 高能電子洩壓之柔和次表面紫光光暈
    if (this.isBleeding) {
      blendMode(ADD);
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
      blendMode(BLEND);
    }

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

// -----------------------------------------------------------------------------
// 擬真苔蘚墊 (Realistic Moss Cushion - 無數層疊微小羽葉)
// -----------------------------------------------------------------------------
class RealisticMossCushion {
  constructor(x, y, radius) {
    this.pos = createVector(x, y);
    this.r = radius;
    this.fronds = [];

    // 生成微小的羽狀小葉片 (Phyllids)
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

    // 假根基底 (腐殖泥與深黑紫菌根)
    noStroke();
    fill(14, 10, 18);
    ellipse(0, 0, this.r * 2.3, this.r * 1.45);

    // 擬真羽狀小葉葉尖
    for (let f of this.fronds) {
      let sway = sin(frameCount * 0.03 + f.phase) * 0.08;
      let curA = f.baseAngle + sway;
      let ex = f.rx + cos(curA) * f.len;
      let ey = f.ry + sin(curA) * f.len;

      // 葉身微羽線
      stroke(f.leafColor);
      strokeWeight(1.6);
      line(f.rx, f.ry, ex, ey);

      // 葉尖微光 (似天然發光蘚 Schistostega 的葉緣金屬紫光)
      blendMode(ADD);
      noStroke();
      fill(160, 65, 240, 130);
      ellipse(ex, ey, 2.2, 2.2);
      blendMode(BLEND);
    }
    pop();
  }
}

// -----------------------------------------------------------------------------
// 擬真長柄苔蘚孢子體 (Realistic Sporophyte - 柔韌蒴柄 + 橢圓光透孢蒴)
// -----------------------------------------------------------------------------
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

  display(isBleed) {
    let tip = this.getCapsulePos();
    let midX = (this.base.x + tip.x) * 0.5 + this.flex * 18;
    let midY = (this.base.y + tip.y) * 0.5;

    push();
    // 1. 細長柔韌的蒴柄 (Seta - 紅褐微透明纖絲)
    noFill();
    stroke(75, 38, 65, 230);
    strokeWeight(1.2);
    beginShape();
    vertex(this.base.x, this.base.y);
    quadraticVertex(midX, midY, tip.x, tip.y);
    endShape();

    // 2. 蒴柄頂部水滴形孢蒴 (Capsule - 內含發光孢子與蒴蓋)
    let stalkAngle = atan2(tip.y - midY, tip.x - midX);
    translate(tip.x, tip.y);
    rotate(stalkAngle + HALF_PI);

    // 孢蒴壺部外皮 (深暗金屬紫黑)
    noStroke();
    fill(35, 18, 45);
    ellipse(0, 0, 6.5, 11);

    // 孢蒴內部次表面散射發光囊 (會發光的苔)
    blendMode(ADD);
    let pulse = 140 + sin(frameCount * 0.09 + this.swaySeed) * 50;
    if (isBleed) pulse = 240;
    fill(195, 75, 255, pulse);
    ellipse(0, 0, 5, 8.5);

    // 頂部尖形蒴蓋 (Operculum)
    fill(250, 215, 160, 220);
    triangle(-2, -5.5, 2, -5.5, 0, -8.5);

    blendMode(BLEND);
    pop();
  }
}

// -----------------------------------------------------------------------------
// 有機孢子微塵 (Realistic Spore Dust)
// -----------------------------------------------------------------------------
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
// 電感魚卵囊 (Realistic Fish Egg - 深海幾何幾丁質硬囊)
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

    // 玄武岩凹穴底座
    noStroke();
    fill(18, 12, 16);
    ellipse(x, y + 15, 60, 20);

    // 魚卵囊幾丁質硬壁 (典型深海銀鮫之深琥珀青色幾何流線囊)
    stroke(70, 160, 210, 190);
    strokeWeight(1.8);
    let eggGrad = drawingContext.createLinearGradient(x - 16, y - 24, x + 16, y + 24);
    eggGrad.addColorStop(0, '#0c2838');
    eggGrad.addColorStop(0.5, '#071822');
    eggGrad.addColorStop(1, '#030c12');
    drawingContext.fillStyle = eggGrad;
    ellipse(x, y, 34, 48);

    // 胚胎神經微電流搏動心跳 (金藍油滴核)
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
// 頂級捕食者：擬真深海電感銀鮫 (Realistic Chimaera Fish)
// 具備：真實魚頭骨骼、下頜、鰓裂、V形肌節 (Myomeres)、扇動羽狀胸鰭與鰭條、電感側線
// =============================================================================
class RealisticChimaeraFish {
  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = createVector(1.3, 0);
    this.acc = createVector(0, 0);
    this.target = createVector(x, y);

    // 22 節流體脊椎反向運動鏈
    this.numSegs = 22;
    this.segLen = 13.5;
    this.segs = [];
    for (let i = 0; i < this.numSegs; i++) {
      this.segs.push(createVector(x - i * this.segLen, y));
    }
    this.angles = new Array(this.numSegs).fill(0);

    // 真實深海銀鮫/鼠尾鱈體態半徑 (拱額厚肩、腹腔流線、極細尾鞭)
    this.radii = [];
    for (let i = 0; i < this.numSegs; i++) {
      let t = i / (this.numSegs - 1);
      let r;
      if (t < 0.12) {
        r = map(t, 0, 0.12, 11, 27); // 魚吻至顱拱
      } else if (t < 0.36) {
        r = map(t, 0.12, 0.36, 27, 23); // 肩胸與腹腔
      } else if (t < 0.72) {
        r = map(t, 0.36, 0.72, 23, 10); // 體側漸細
      } else {
        r = map(t, 0.72, 1.0, 10, 2.2); // 尾鞭
      }
      this.radii.push(r);
    }

    // 魚吻吻部電感肉質觸鬚 (Snout Barbels)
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
  }

  get headPos() {
    return this.segs[0];
  }

  toggleGuardEgg() {
    this.state = this.state === 'GUARD_EGG' ? 'CRUISE' : 'GUARD_EGG';
  }

  sense(shrimpList, moss, eggObj, mx, my) {
    let head = this.segs[0];

    // 護卵姿態：圍繞卵囊做低速親代巡航
    if (this.state === 'GUARD_EGG') {
      this.guardTheta += 0.011;
      this.target.set(eggObj.pos.x + cos(this.guardTheta) * 125, eggObj.pos.y - 35 + sin(this.guardTheta) * 45);
      return;
    }

    // 感知獵物弱電
    let closest = null;
    let minD = 230;
    for (let s of shrimpList) {
      let d = dist(head.x, head.y, s.pos.x, s.pos.y);
      if (d < minD) {
        minD = d;
        closest = s;
      }
    }

    if (closest) {
      this.target = closest.pos.copy();
      this.state = minD < 60 ? 'STRIKE' : 'HUNT';
      if (minD < 26) closest.consumed = true;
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
    if (this.state === 'STRIKE') speed *= 1.5;

    desired.setMag(speed);
    let steer = p5.Vector.sub(desired, this.vel).limit(0.06);
    this.acc.add(steer);
    this.vel.add(this.acc);
    this.vel.limit(speed);
    head.add(this.vel);
    this.acc.mult(0);

    // 脊椎流體波動 (Carangiform Undulation)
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
  }

  display() {
    push();

    // 1. 雙側大扇形羽狀胸鰭 (Pectoral Fins - 拍動與流體鰭條)
    this.drawRealisticPectoralFins();

    // 2. 背鰭 (Dorsal Fin - 沿背脊舒展之柔韌鰭膜)
    this.drawRealisticDorsalFin();

    // 3. 尾鰭 (Caudal Fin - 深海銀鮫之優雅雙葉尾鞭)
    this.drawRealisticCaudalFin();

    // 4. 魚身肉質輪廓、魚肌節 (Myomeres) 與深海天然體色漸層
    this.drawRealisticFishBody();

    // 5. 魚頭解剖細節：平滑退化痕跡眼、下頜吻部、鰓裂與羅倫氏電感微孔
    this.drawRealisticFishHead();

    // 6. 電感側線微光 (Lateral Line System)
    this.drawLateralLine();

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
    // 魚身立體菲涅爾漸層：深海深黑青脊背 ➔ 銀灰半透明珍珠腹部
    let head = this.segs[0];
    let tail = this.segs[this.numSegs - 1];
    let bodyGrad = drawingContext.createLinearGradient(head.x, head.y - 25, head.x, head.y + 25);
    bodyGrad.addColorStop(0, '#0a2236');   // 背部深邃墨青
    bodyGrad.addColorStop(0.5, '#071724'); // 體側青黑
    bodyGrad.addColorStop(1, '#11354d');   // 腹側半透明微亮灰藍
    drawingContext.fillStyle = bodyGrad;

    stroke(55, 145, 195, 150);
    strokeWeight(1.2);

    beginShape();
    for (let pt of leftPts) curveVertex(pt.x, pt.y);
    for (let i = rightPts.length - 1; i >= 0; i--) curveVertex(rightPts[i].x, rightPts[i].y);
    endShape(CLOSE);

    // 真實魚類 V 形肌節陰影 (Myomeres / Chevron muscle bands)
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

    pop();
  }

  drawRealisticFishHead() {
    let head = this.segs[0];
    let ang = this.angles[0];

    push();
    // 魚吻下頜與嘴角裂隙
    let mouthTip = createVector(head.x + cos(ang) * 16, head.y + sin(ang) * 16);
    let jawCleft = createVector(head.x + cos(ang + 0.5) * 8, head.y + sin(ang + 0.5) * 8);
    stroke(65, 165, 215, 190);
    strokeWeight(1.4);
    line(mouthTip.x, mouthTip.y, jawCleft.x, jawCleft.y);

    // 鰓蓋弧線 (Opercular Slit - 鰓裂呼吸微動)
    noFill();
    stroke(50, 130, 175, 170);
    strokeWeight(1.6);
    let gillBase = createVector(head.x + cos(ang) * 3, head.y + sin(ang) * 3);
    arc(gillBase.x, gillBase.y, 22, 28, ang + PI - 0.7, ang + PI + 0.7);

    // 自然退化眼痕跡 (如盲魚般平滑內嵌之乳白半透明珠斑，非機械眼)
    fill(18, 48, 72, 190);
    noStroke();
    let eyeDist = 11.5;
    ellipse(head.x + cos(ang + 0.62) * eyeDist, head.y + sin(ang + 0.62) * eyeDist, 4.5, 3.2);
    ellipse(head.x + cos(ang - 0.62) * eyeDist, head.y + sin(ang - 0.62) * eyeDist, 4.5, 3.2);

    // 吻部羅倫氏壺腹微孔陣列 (Ampullae of Lorenzini pores)
    fill(130, 225, 255, 120);
    for (let a = -0.55; a <= 0.55; a += 0.28) {
      let px = head.x + cos(ang + a) * 17;
      let py = head.y + sin(ang + a) * 17;
      ellipse(px, py, 1.8, 1.8);
    }

    // 柔軟肉質電感觸鬚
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

      // 半透明扇狀薄膜 (Fin Webbing)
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

      // 細緻骨質鰭條 (Lepidotrichia rays)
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

    // 背脊柔波背鰭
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

    // 深海銀鮫之異葉雙叉尾鰭 (上葉修長如鞭，下葉柔韌)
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

    // 放射狀尾鰭條
    line(0, 0, 30, -15);
    line(0, 0, 38, -4);
    line(0, 0, 30, 11);

    pop();
  }

  drawLateralLine() {
    // 側線電感受器管路 (Lateral Line)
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

    // 側線電位小節點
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

    // 從魚鰓與魚體放電出有機生物閃電弧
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

// -----------------------------------------------------------------------------
// 電感魚柔軟吻鬚 (Realistic Barbel - 柔嫩皮質感知鬚)
// -----------------------------------------------------------------------------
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

    // 觸鬚尖端電感受器微泡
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
// 深海微型冰蝦 (Realistic Shrimp - 半透明甲殼與流體腹足)
// =============================================================================
class RealisticShrimp {
  constructor(x, y) {
    this.pos = createVector(x, y);
    this.vel = p5.Vector.random2D().mult(0.6);
    this.consumed = false;
  }

  update(predatorHead, mossPos) {
    // 趨光覓食苔蘚
    let toMoss = p5.Vector.sub(mossPos, this.pos).limit(0.035);
    this.vel.add(toMoss);

    // 避開捕食者
    let d = dist(this.pos.x, this.pos.y, predatorHead.x, predatorHead.y);
    if (d < 110) {
      let flee = p5.Vector.sub(this.pos, predatorHead).setMag(1.9);
      this.vel.add(flee);
    }

    this.vel.limit(1.4);
    this.pos.add(this.vel);
  }

  display() {
    push();
    let ang = this.vel.heading();
    translate(this.pos.x, this.pos.y);
    rotate(ang);

    // 半透明幾丁質蝦甲
    noStroke();
    fill(130, 225, 215, 160);
    ellipse(0, 0, 7.5, 3.8);

    // 柔細觸鬚
    stroke(170, 250, 235, 130);
    strokeWeight(0.6);
    line(3, -1, 9, -4.5);
    line(3, 1, 9, 4.5);
    pop();
  }
}

// =============================================================================
// 擬真深海雪 (Realistic Marine Snow - 景深模糊與水流擾動)
// =============================================================================
class RealisticMarineSnow {
  constructor() {
    this.x = random(width);
    this.y = random(height);
    this.z = random(0.2, 1.0); // 深度層次
    this.size = map(this.z, 0.2, 1.0, 1.2, 3.4);
    this.speed = map(this.z, 0.2, 1.0, 0.15, 0.55);
    this.alpha = map(this.z, 0.2, 1.0, 40, 130);
  }

  update(fishHead) {
    this.y += this.speed;
    this.x += sin(this.y * 0.02 + frameCount * 0.02) * 0.25;

    // 魚游過時的水流推移擾動 (Fluid Displacement)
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
  if (worldMode === 'SUBTERRANEAN') {
    shrimps.push(new RealisticShrimp(mouseX, mouseY));
  }
}
