const scene = document.getElementById("scene");
const g = scene.getContext("2d");

scene.width = CONFIG.canvas.width;
scene.height = CONFIG.canvas.height;

let currentLang = "ru";
let soundOn = true;
let audioCtx = null;
let selectedStartLevel = 1;

let bgmTimer = null;
let bgmStep = 0;
const bgmNotes = [261.63, 329.63, 392.0, 523.25, 392.0, 329.63, 293.66, 349.23];

function playTone(freq, duration, type = "sine", vol = 0.08) {
  if (!soundOn) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    gain.gain.setValueAtTime(vol, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {}
}

function playBgmStep() {
  if (!soundOn || state !== "play") return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
    const freq = bgmNotes[bgmStep % bgmNotes.length];
    bgmStep += 1;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);

    gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
    gain.gain.linearRampToValueAtTime(0.022, audioCtx.currentTime + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0008, audioCtx.currentTime + 0.55);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.58);
  } catch (e) {}
}

function startBgm() {
  if (bgmTimer) clearInterval(bgmTimer);
  bgmTimer = setInterval(playBgmStep, 600);
}

function getRecords() {
  try {
    return JSON.parse(localStorage.getItem("kamin_buran_records") || "[]");
  } catch (e) {
    return [];
  }
}

function saveRecord(newScore) {
  const list = getRecords();
  list.push(Math.floor(newScore));
  list.sort((a, b) => b - a);
  const top5 = list.slice(0, 5);
  localStorage.setItem("kamin_buran_records", JSON.stringify(top5));
  return top5;
}

function renderRecords() {
  const top = getRecords();
  const html = top.length
    ? top.map((s) => `<li>${s}</li>`).join("")
    : "<li>—</li>";
  document.getElementById("records-list").innerHTML = html;
  document.getElementById("end-records-list").innerHTML = html;
}

function renderLevelButtons() {
  const t = TEXTS[currentLang];
  const container = document.getElementById("level-selector");
  container.innerHTML = CONFIG.levels.map((lvl) => {
    const activeClass = lvl.num === selectedStartLevel ? "active" : "";
    return `<button type="button" class="lvl-btn ${activeClass}" data-lvl="${lvl.num}">${t.levelBtn} ${lvl.num}</button>`;
  }).join("");

  container.querySelectorAll(".lvl-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedStartLevel = Number(btn.dataset.lvl);
      renderLevelButtons();
    });
  });
}

function applyLang(lang) {
  currentLang = lang;
  const t = TEXTS[lang];
  document.getElementById("ui-title").textContent = t.title;
  document.getElementById("ui-easter").textContent = t.easter;
  document.getElementById("start-heading").textContent = t.title;
  document.getElementById("start-desc").textContent = t.desc;
  document.getElementById("leg-move").textContent = t.legMove;
  document.getElementById("leg-build").textContent = t.legBuild;
  document.getElementById("leg-roll").textContent = t.legRoll;
  document.getElementById("leg-melt").textContent = t.legMelt;
  document.getElementById("btn-play").textContent = t.play;
  document.getElementById("btn-next-level").textContent = t.nextLevel;
  document.getElementById("btn-restart").textContent = t.restart;
  document.getElementById("rec-title").textContent = t.records;
  document.getElementById("end-rec-title").textContent = t.records;

  const pauseHeading = document.getElementById("pause-heading");
  if (pauseHeading) pauseHeading.textContent = t.pauseTitle || (lang === "en" ? "Paused" : "Пауза");
  const pauseSub = document.getElementById("pause-sub");
  if (pauseSub) pauseSub.textContent = t.pauseSub || (lang === "en" ? "Press Esc to resume." : "Нажми Esc, чтобы продолжить.");
  const btnResume = document.getElementById("btn-resume");
  if (btnResume) btnResume.textContent = t.resume || (lang === "en" ? "Resume" : "Продолжить");
  const btnPauseRestart = document.getElementById("btn-pause-restart");
  if (btnPauseRestart) btnPauseRestart.textContent = t.restartLevel || (lang === "en" ? "Restart Level" : "Перезапустить уровень");
  const btnPauseMenu = document.getElementById("btn-pause-menu");
  if (btnPauseMenu) btnPauseMenu.textContent = t.toMenu || (lang === "en" ? "Main Menu" : "В меню");

  renderLevelButtons();
  renderRecords();
}

document.querySelectorAll(".lang-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".lang-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    applyLang(btn.dataset.lang);
  });
});

document.getElementById("sound-btn").addEventListener("click", (e) => {
  soundOn = !soundOn;
  e.target.textContent = soundOn ? "🔊" : "🔇";
  if (soundOn) startBgm();
});

const firePit = {
  x: scene.width * 0.5,
  y: scene.height * 0.5,
  r: CONFIG.firePit.r,
  hp: CONFIG.firePit.maxHp,
  maxHp: CONFIG.firePit.maxHp,
  smoking: false,
  emberTimer: 0
};

const hero = {
  x: scene.width * 0.5,
  y: scene.height * 0.5 + 110,
  vx: 0,
  vy: 0,
  size: CONFIG.hero.size,
  hp: CONFIG.hero.maxHp,
  maxHp: CONFIG.hero.maxHp,
  accel: CONFIG.hero.accel,
  aimX: scene.width * 0.5,
  aimY: 0,
  dashCd: 0,
  dashActive: 0,
  invulnTimer: 0,
  vigourTimer: 0,
  tripleShotTimer: 0
};

let state = "start";
let currentLevel = 1;
let snowResource = CONFIG.snow.startResource;
let score = 0;
let combo = 1;
let comboTimer = 0;
let wave = 1;
let waveTimer = 0;
let bossSpawnedInLevel = false;
let spawnTimer = 0;
let foodTimer = 8;
let boostTimer = 13;

let teaEventCooldown = 25;
let teaTimeTimer = 0;

let weatherCooldown = 18;
let weatherTimer = 0;
let weatherMode = "none";
let windDir = { x: 0, y: 0 };

let shakeTime = 0;
let shakePower = 0;
let bannerText = "";
let bannerTimer = 0;

let snowWalls = [];
let iceZones = [];
let snowballs = [];
let decoys = [];
let mice = [];
let foodItems = [];
let boostItems = [];
let particles = [];
let snowflakes = [];

for (let i = 0; i < 80; i++) {
  snowflakes.push({
    x: Math.random() * scene.width,
    y: Math.random() * scene.height,
    r: 1.5 + Math.random() * 2.5,
    baseVx: -22 - Math.random() * 25,
    baseVy: 35 + Math.random() * 50
  });
}

function getLevelCfg() {
  return CONFIG.levels[currentLevel - 1] || CONFIG.levels[CONFIG.levels.length - 1];
}

function showBanner(text, duration = 2.6) {
  bannerText = text;
  bannerTimer = duration;
}

function triggerShake(power = 5, time = 0.14) {
  shakePower = Math.max(shakePower, power);
  shakeTime = Math.max(shakeTime, time);
}

function spawnBurst(x, y, color, count = 10, speed = 130) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 30 + Math.random() * speed;
    particles.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      r: 2 + Math.random() * 3,
      color,
      life: 0.35 + Math.random() * 0.25
    });
  }
}

function addScore(basePoints) {
  score += basePoints * combo;
  combo = Math.min(5, +(combo + 0.25).toFixed(2));
  comboTimer = 4.2;
}

function getWindFactor(vx, vy) {
  if (weatherMode !== "wind") return 1;
  const speed = Math.hypot(vx, vy);
  if (speed < 1) return 1;
  const dot = (vx / speed) * windDir.x + (vy / speed) * windDir.y;
  return 1 + dot * 0.36;
}

function startTeaTimeEvent() {
  const t = TEXTS[currentLang];
  const cfg = getLevelCfg();
  teaTimeTimer = CONFIG.timers.teaEventDuration;
  teaEventCooldown = cfg.teaInterval;
  showBanner(t.teaTimeStart, 2.8);
  playTone(660, 0.22, "triangle", 0.08);
  for (let i = 0; i < 3; i++) {
    spawnFood();
  }
}

function startWeatherEvent() {
  const t = TEXTS[currentLang];
  const cfg = getLevelCfg();
  weatherTimer = CONFIG.timers.weatherEventDuration;
  weatherCooldown = cfg.weatherInterval;

  const roll = Math.random();
  if (roll < 0.52) {
    weatherMode = "wind";
    const dirs = [
      { x: 1, y: 0, msg: t.windRight },
      { x: -1, y: 0, msg: t.windLeft },
      { x: 0, y: 1, msg: t.windDown },
      { x: 0, y: -1, msg: t.windUp }
    ];
    const picked = dirs[Math.floor(Math.random() * dirs.length)];
    windDir = { x: picked.x, y: picked.y };
    showBanner(picked.msg, 2.8);
    playTone(210, 0.25, "sine", 0.07);
  } else if (roll < 0.78) {
    weatherMode = "snowfall";
    windDir = { x: -0.35, y: 0.94 };
    showBanner(t.snowfallStart, 2.6);
    playTone(520, 0.2, "triangle", 0.07);
  } else {
    weatherMode = "cold";
    windDir = { x: -0.25, y: 0.96 };
    showBanner(t.coldFrontStart, 2.6);
    playTone(390, 0.22, "sine", 0.07);
  }
}

function buildSnowWall(x, y) {
  if (snowResource < CONFIG.snow.wallCost) return;
  if (Math.hypot(x - firePit.x, y - firePit.y) < firePit.r + 16) return;

  for (const w of snowWalls) {
    if (Math.hypot(x - w.x, y - w.y) < 28) return;
  }

  snowResource -= CONFIG.snow.wallCost;
  snowWalls.push({
    x,
    y,
    size: CONFIG.snow.wallSize,
    hp: CONFIG.snow.wallHp,
    maxHp: CONFIG.snow.wallHp
  });
  spawnBurst(x, y, "#ffffff", 7, 70);
  playTone(520, 0.08, "triangle", 0.07);
}

function createSingleBall(angle, speedMult) {
  snowballs.push({
    x: hero.x + Math.cos(angle) * 20,
    y: hero.y + Math.sin(angle) * 20,
    vx: Math.cos(angle) * CONFIG.snow.ballSpeed * speedMult,
    vy: Math.sin(angle) * CONFIG.snow.ballSpeed * speedMult,
    r: CONFIG.snow.ballStartR,
    maxR: CONFIG.snow.ballMaxR,
    life: CONFIG.snow.ballLife,
    bonusDmg: 0,
    bounces: 0,
    slingshotCooldown: 0
  });
}

function launchSnowball() {
  if (snowResource < CONFIG.snow.ballCost) return;
  const baseAngle = Math.atan2(hero.aimY - hero.y, hero.aimX - hero.x);
  const speedMult = hero.vigourTimer > 0 ? 1.25 : 1;
  snowResource -= CONFIG.snow.ballCost;

  if (hero.tripleShotTimer > 0) {
    createSingleBall(baseAngle - 0.22, speedMult);
    createSingleBall(baseAngle, speedMult);
    createSingleBall(baseAngle + 0.22, speedMult);
  } else {
    createSingleBall(baseAngle, speedMult);
  }
  playTone(300, 0.14, "sine", 0.09);
}

function triggerDash() {
  if (hero.dashCd > 0) return;
  const { dx, dy } = Input.getMoveVector();
  const angle = (dx !== 0 || dy !== 0)
    ? Math.atan2(dy, dx)
    : Math.atan2(hero.aimY - hero.y, hero.aimX - hero.x);

  const dirX = Math.cos(angle);
  const dirY = Math.sin(angle);
  const iceBoost = isOnIce(hero.x, hero.y) ? 1.35 : 1;
  const windBoost = getWindFactor(dirX, dirY);

  hero.vx = dirX * CONFIG.hero.dashSpeed * iceBoost * windBoost;
  hero.vy = dirY * CONFIG.hero.dashSpeed * iceBoost * windBoost;
  hero.dashCd = hero.vigourTimer > 0 ? CONFIG.hero.dashCooldown * 0.65 : CONFIG.hero.dashCooldown;
  hero.dashActive = 0.26;
  spawnBurst(hero.x, hero.y, "#7dd3fc", 10, 120);
  playTone(620, 0.12, "sine", 0.08);
}

function placeDecoy() {
  if (snowResource < CONFIG.snow.decoyCost) return;
  snowResource -= CONFIG.snow.decoyCost;
  decoys.push({
    x: hero.x,
    y: hero.y,
    r: 18,
    hp: CONFIG.snow.decoyHp,
    life: CONFIG.snow.decoyLife
  });
  spawnBurst(hero.x, hero.y, "#bae6fd", 12, 95);
  playTone(460, 0.14, "triangle", 0.08);
}

Input.init(scene, {
  onSpace: (ev) => {
    if (state === "play") {
      ev.preventDefault();
      launchSnowball();
    }
  },
  onDash: (ev) => {
    if (state === "play") {
      ev.preventDefault();
      triggerDash();
    }
  },
  onDecoy: (ev) => {
    if (state === "play") {
      ev.preventDefault();
      placeDecoy();
    }
  },
  onMove: (x, y) => {
    hero.aimX = x;
    hero.aimY = y;
  },
  onMouseDown: (button, x, y) => {
    if (state !== "play") return;
    hero.aimX = x;
    hero.aimY = y;
    if (button === 2) {
      launchSnowball();
    } else if (button === 0) {
      buildSnowWall(x, y);
    }
  },
  onTouchStart: (ev, x, y) => {
    if (state !== "play") return;
    ev.preventDefault();
    hero.aimX = x;
    hero.aimY = y;
    if (Math.hypot(x - hero.x, y - hero.y) < 55) {
      launchSnowball();
    } else {
      buildSnowWall(x, y);
    }
  }
});

function spawnFood() {
  const types = ["baursak", "gingerbread", "mandarin"];
  const kind = types[Math.floor(Math.random() * types.length)];
  foodItems.push({
    x: 110 + Math.random() * (scene.width - 220),
    y: 95 + Math.random() * (scene.height - 190),
    r: 15,
    kind,
    life: 18
  });
}

function spawnBoost() {
  const types = ["triple", "vortex", "ember"];
  const kind = types[Math.floor(Math.random() * types.length)];
  boostItems.push({
    x: 110 + Math.random() * (scene.width - 220),
    y: 95 + Math.random() * (scene.height - 190),
    r: 16,
    kind,
    life: 16
  });
}

function spawnMouse(isBoss = false) {
  const cfg = getLevelCfg();
  const side = Math.floor(Math.random() * 4);
  let x = 0;
  let y = 0;
  if (side === 0) { x = Math.random() * scene.width; y = -20; }
  if (side === 1) { x = scene.width + 20; y = Math.random() * scene.height; }
  if (side === 2) { x = Math.random() * scene.width; y = scene.height + 20; }
  if (side === 3) { x = -20; y = Math.random() * scene.height; }

  let type = "normal";
  if (isBoss) {
    type = "boss";
  } else if (cfg.allowedTypes.length > 0 && Math.random() < cfg.specialChance) {
    type = cfg.allowedTypes[Math.floor(Math.random() * cfg.allowedTypes.length)];
  }

  const levelScale = 1 + (currentLevel - 1) * 0.14;
  const stats = {
    normal:  { r: 13, hp: 18, speed: 52 + currentLevel * 3 },
    torch:   { r: 13, hp: 85 * levelScale, speed: 56 + currentLevel * 2 },
    jumper:  { r: 12, hp: 72 * levelScale, speed: 64 + currentLevel * 2.5 },
    drummer: { r: 14, hp: 95 * levelScale, speed: 46 + currentLevel * 2 },
    shield:  { r: 15, hp: 125 * levelScale, speed: 44 + currentLevel * 1.8 },
    boss:    { r: 30, hp: 380 + currentLevel * 90, speed: 36 }
  }[type];

  mice.push({
    x,
    y,
    vx: 0,
    vy: 0,
    type,
    r: stats.r,
    hp: stats.hp,
    maxHp: stats.hp,
    speed: stats.speed,
    facing: 0,
    jumpCd: 2.2 + Math.random() * 1.5,
    stunTimer: 0,
    bossOrder: "normal",
    bossOrderTimer: 9
  });
}

function setupLevel(lvlNum, keepScore = false) {
  if (window.Input && typeof Input.clear === "function") {
    Input.clear();
  }
  currentLevel = lvlNum;
  const cfg = getLevelCfg();

  firePit.hp = Math.min(firePit.maxHp, keepScore ? Math.max(65, firePit.hp + 25) : firePit.maxHp);
  firePit.smoking = false;
  firePit.emberTimer = 0;

  hero.x = scene.width * 0.5;
  hero.y = scene.height * 0.5 + 110;
  hero.vx = 0;
  hero.vy = 0;
  hero.hp = Math.min(hero.maxHp, keepScore ? Math.max(70, hero.hp + 25) : hero.maxHp);
  hero.dashCd = 0;
  hero.dashActive = 0;
  hero.invulnTimer = 0;
  hero.vigourTimer = 0;
  hero.tripleShotTimer = 0;

  snowResource = CONFIG.snow.startResource;
  if (!keepScore) {
    score = 0;
    combo = 1;
    comboTimer = 0;
  }

  wave = 1;
  waveTimer = 0;
  bossSpawnedInLevel = false;
  spawnTimer = 0.9;
  foodTimer = 7;
  boostTimer = 11;

  teaEventCooldown = cfg.teaInterval;
  teaTimeTimer = 0;

  weatherCooldown = cfg.weatherInterval;
  weatherTimer = 0;
  weatherMode = "none";
  windDir = { x: 0, y: 0 };

  shakeTime = 0;
  shakePower = 0;
  bannerText = "";
  bannerTimer = 0;

  snowWalls = [];
  iceZones = [
    { x: 250, y: 210, r: 52, life: 17, maxLife: 17 },
    { x: 670, y: 390, r: 52, life: 17, maxLife: 17 }
  ];
  snowballs = [];
  decoys = [];
  mice = [];
  foodItems = [];
  boostItems = [];
  particles = [];
  spawnMouse(false);
}

function startCampaign(startLvl = 1) {
  setupLevel(startLvl, false);
  state = "play";
  document.getElementById("overlay-start").classList.remove("visible");
  const overlayPause = document.getElementById("overlay-pause");
  if (overlayPause) overlayPause.classList.remove("visible");
  document.getElementById("overlay-level-win").classList.remove("visible");
  document.getElementById("overlay-end").classList.remove("visible");
  playTone(440, 0.15, "triangle", 0.08);
  startBgm();
}

function setPaused(paused) {
  const overlayPause = document.getElementById("overlay-pause");
  if (!overlayPause) return;

  if (paused && state === "play") {
    if (window.Input && typeof Input.clear === "function") {
      Input.clear();
    }
    state = "pause";
    overlayPause.classList.add("visible");
  } else if (!paused && state === "pause") {
    if (window.Input && typeof Input.clear === "function") {
      Input.clear();
    }
    state = "play";
    overlayPause.classList.remove("visible");
  }
}

function togglePause() {
  if (state === "play") {
    setPaused(true);
  } else if (state === "pause") {
    setPaused(false);
  }
}

const btnResume = document.getElementById("btn-resume");
if (btnResume) {
  btnResume.addEventListener("click", () => setPaused(false));
}

const btnPauseRestart = document.getElementById("btn-pause-restart");
if (btnPauseRestart) {
  btnPauseRestart.addEventListener("click", () => {
    const overlayPause = document.getElementById("overlay-pause");
    if (overlayPause) overlayPause.classList.remove("visible");
    setupLevel(currentLevel, false);
    state = "play";
    if (soundOn) startBgm();
  });
}

const btnPauseMenu = document.getElementById("btn-pause-menu");
if (btnPauseMenu) {
  btnPauseMenu.addEventListener("click", () => {
    if (window.Input && typeof Input.clear === "function") {
      Input.clear();
    }
    const overlayPause = document.getElementById("overlay-pause");
    if (overlayPause) overlayPause.classList.remove("visible");
    document.getElementById("overlay-level-win").classList.remove("visible");
    document.getElementById("overlay-end").classList.remove("visible");
    state = "start";
    document.getElementById("overlay-start").classList.add("visible");
  });
}

window.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape") {
    if (state === "play" || state === "pause") {
      ev.preventDefault();
      togglePause();
    }
  }
});

function completeLevel() {
  if (window.Input && typeof Input.clear === "function") {
    Input.clear();
  }
  const t = TEXTS[currentLang];
  addScore(150 * currentLevel);

  if (currentLevel >= CONFIG.levels.length) {
    finishGame(t.gameWinTitle, true);
    return;
  }

  state = "level-win";
  document.getElementById("lvl-win-heading").textContent = `${t.lvlWinTitle} (${currentLevel}/5)`;
  document.getElementById("lvl-win-summary").textContent = `${t.lvlWinSub} · ${t.hudScore}: ${Math.floor(score)}`;
  document.getElementById("overlay-level-win").classList.add("visible");
  playTone(660, 0.25, "triangle", 0.09);
}

function finishGame(reasonText, isVictory = false) {
  if (window.Input && typeof Input.clear === "function") {
    Input.clear();
  }
  state = "end";
  const t = TEXTS[currentLang];
  saveRecord(score);
  renderRecords();
  document.getElementById("end-heading").textContent = reasonText;
  document.getElementById("end-summary").textContent = `${t.hudScore}: ${Math.floor(score)} · ${t.hudLevel}: ${currentLevel}/5`;
  document.getElementById("overlay-end").classList.add("visible");
  playTone(isVictory ? 740 : 180, 0.35, isVictory ? "triangle" : "sawtooth", 0.08);
}

document.getElementById("btn-play").addEventListener("click", () => startCampaign(selectedStartLevel));
document.getElementById("btn-next-level").addEventListener("click", () => {
  setupLevel(currentLevel + 1, true);
  state = "play";
  document.getElementById("overlay-level-win").classList.remove("visible");
  playTone(500, 0.16, "triangle", 0.08);
});
document.getElementById("btn-restart").addEventListener("click", () => startCampaign(1));

function isOnIce(x, y) {
  for (const ice of iceZones) {
    if (Math.hypot(x - ice.x, y - ice.y) < ice.r) return true;
  }
  return false;
}

function getWallTethers() {
  const links = [];
  for (let i = 0; i < snowWalls.length; i++) {
    for (let j = i + 1; j < snowWalls.length; j++) {
      const a = snowWalls[i];
      const b = snowWalls[j];
      if (Math.hypot(a.x - b.x, a.y - b.y) <= CONFIG.snow.tetherMaxDist) {
        links.push({ a, b });
      }
    }
  }
  return links;
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
}

function update(dt) {
  const t = TEXTS[currentLang];

  const windVx = weatherMode === "wind" ? windDir.x * 230 : (weatherMode === "snowfall" ? -45 : -25);
  const windVy = weatherMode === "wind" ? windDir.y * 230 : (weatherMode === "snowfall" ? 95 : 48);

  for (const sf of snowflakes) {
    sf.x += (sf.baseVx * 0.35 + windVx) * dt;
    sf.y += (sf.baseVy * 0.35 + windVy) * dt;
    if (sf.x < 0) sf.x = scene.width;
    if (sf.x > scene.width) sf.x = 0;
    if (sf.y < 0) sf.y = scene.height;
    if (sf.y > scene.height) sf.y = 0;
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i];
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
    if (pt.life <= 0) particles.splice(i, 1);
  }

  if (shakeTime > 0) {
    shakeTime -= dt;
    if (shakeTime <= 0) shakePower = 0;
  }

  if (state !== "play") return;

  const cfg = getLevelCfg();

  if (comboTimer > 0) {
    comboTimer -= dt;
    if (comboTimer <= 0) combo = 1;
  }
  if (bannerTimer > 0) bannerTimer -= dt;
  if (hero.dashCd > 0) hero.dashCd -= dt;
  if (hero.dashActive > 0) hero.dashActive -= dt;
  if (hero.invulnTimer > 0) hero.invulnTimer -= dt;
  if (hero.vigourTimer > 0) hero.vigourTimer -= dt;
  if (hero.tripleShotTimer > 0) hero.tripleShotTimer -= dt;
  if (firePit.emberTimer > 0) firePit.emberTimer -= dt;

  if (teaTimeTimer > 0) {
    teaTimeTimer -= dt;
  } else {
    teaEventCooldown -= dt;
    if (teaEventCooldown <= 0) {
      startTeaTimeEvent();
    }
  }

  if (weatherTimer > 0) {
    weatherTimer -= dt;
    if (weatherTimer <= 0) {
      weatherMode = "none";
      windDir = { x: 0, y: 0 };
    }
  } else if (cfg.weatherInterval < 900) {
    weatherCooldown -= dt;
    if (weatherCooldown <= 0) {
      startWeatherEvent();
    }
  }

  const isTeaTime = teaTimeTimer > 0;
  const regenMult = weatherMode === "snowfall" ? 2.1 : (isTeaTime ? 1.4 : 1);
  snowResource = Math.min(CONFIG.snow.maxResource, snowResource + cfg.snowRegen * regenMult * dt);
  score += 5 * dt;

  let nearWalls = 0;
  for (const w of snowWalls) {
    if (Math.hypot(w.x - firePit.x, w.y - firePit.y) < 105) nearWalls++;
  }
  const wasSmoking = firePit.smoking;
  firePit.smoking = nearWalls >= 5;
  if (firePit.smoking && !wasSmoking) {
    showBanner(t.smokeWarn, 2.4);
  }
  if (firePit.smoking && Math.random() < 0.35) {
    particles.push({
      x: firePit.x + (Math.random() - 0.5) * 24,
      y: firePit.y - 12,
      vx: (Math.random() - 0.5) * 20,
      vy: -35 - Math.random() * 25,
      r: 4 + Math.random() * 3,
      color: "rgba(100, 116, 139, 0.45)",
      life: 0.7
    });
  }

  waveTimer += dt;
  if (waveTimer >= cfg.waveDuration) {
    if (wave < cfg.waves) {
      wave += 1;
      waveTimer = 0;
      addScore(80 + currentLevel * 20);
      playTone(580, 0.2, "triangle", 0.08);
      if (wave === cfg.waves && cfg.hasBoss && !bossSpawnedInLevel) {
        bossSpawnedInLevel = true;
        spawnMouse(true);
        showBanner(t.bossSpawn, 2.5);
        triggerShake(7, 0.25);
      }
    } else {
      const bossAlive = mice.some((m) => m.type === "boss");
      if (!bossAlive) {
        completeLevel();
        return;
      }
    }
  }

  const wavesDone = wave >= cfg.waves && waveTimer >= cfg.waveDuration;
  if (!isTeaTime && !wavesDone) {
    spawnTimer -= dt;
    if (spawnTimer <= 0) {
      for (let k = 0; k < cfg.packSize; k++) {
        spawnMouse(false);
      }
      spawnTimer = cfg.spawnInterval;
    }
  }

  foodTimer -= dt;
  if (foodTimer <= 0) {
    if (foodItems.length < 3) spawnFood();
    foodTimer = CONFIG.timers.foodInterval;
  }

  boostTimer -= dt;
  if (boostTimer <= 0) {
    if (boostItems.length < 2) spawnBoost();
    boostTimer = CONFIG.timers.boostInterval;
  }

  for (let i = foodItems.length - 1; i >= 0; i--) {
    const f = foodItems[i];
    f.life -= dt;
    if (Math.hypot(hero.x - f.x, hero.y - f.y) < hero.size * 0.6 + f.r) {
      if (f.kind === "baursak") {
        hero.hp = Math.min(hero.maxHp, hero.hp + 25);
        firePit.hp = Math.min(firePit.maxHp, firePit.hp + 20);
        showBanner(t.foodBaursak, 2.3);
      } else if (f.kind === "gingerbread") {
        hero.hp = Math.min(hero.maxHp, hero.hp + 30);
        hero.vigourTimer = 8;
        showBanner(t.foodGinger, 2.3);
      } else {
        hero.hp = Math.min(hero.maxHp, hero.hp + 20);
        firePit.hp = Math.min(firePit.maxHp, firePit.hp + 15);
        snowResource = Math.min(CONFIG.snow.maxResource, snowResource + 25);
        showBanner(t.foodMandarin, 2.3);
      }
      addScore(45);
      spawnBurst(f.x, f.y, "#fde047", 12, 100);
      playTone(720, 0.16, "sine", 0.08);
      foodItems.splice(i, 1);
      continue;
    }
    if (f.life <= 0) foodItems.splice(i, 1);
  }

  for (let i = boostItems.length - 1; i >= 0; i--) {
    const b = boostItems[i];
    b.life -= dt;
    if (Math.hypot(hero.x - b.x, hero.y - b.y) < hero.size * 0.6 + b.r) {
      if (b.kind === "triple") {
        hero.tripleShotTimer = 9;
        showBanner(t.boostTriple, 2.3);
      } else if (b.kind === "vortex") {
        snowResource = Math.min(CONFIG.snow.maxResource, snowResource + 45);
        for (const m of mice) {
          if (m.type !== "boss") {
            const ang = Math.atan2(m.y - hero.y, m.x - hero.x);
            m.vx += Math.cos(ang) * 260;
            m.vy += Math.sin(ang) * 260;
            m.stunTimer = Math.max(m.stunTimer, 1.2);
          }
        }
        spawnBurst(hero.x, hero.y, "#38bdf8", 22, 180);
        showBanner(t.boostVortex, 2.3);
      } else {
        firePit.emberTimer = 10;
        showBanner(t.boostEmber, 2.3);
      }
      addScore(60);
      playTone(820, 0.18, "triangle", 0.08);
      boostItems.splice(i, 1);
      continue;
    }
    if (b.life <= 0) boostItems.splice(i, 1);
  }

  const { dx: ix, dy: iy } = Input.getMoveVector();
  const onIce = isOnIce(hero.x, hero.y);
  const buffMult = hero.vigourTimer > 0 ? 1.24 : 1;
  const heroWind = (ix !== 0 || iy !== 0) ? getWindFactor(ix, iy) : 1;
  const friction = onIce ? (hero.vigourTimer > 0 ? 0.91 : CONFIG.hero.iceFriction) : CONFIG.hero.normalFriction;
  const accel = (onIce ? hero.accel * 0.62 : hero.accel) * buffMult * heroWind;

  hero.vx = (hero.vx + ix * accel * dt) * Math.pow(friction, dt * 60);
  hero.vy = (hero.vy + iy * accel * dt) * Math.pow(friction, dt * 60);
  hero.x += hero.vx * dt;
  hero.y += hero.vy * dt;

  const pad = hero.size * 0.5;
  hero.x = Math.max(pad, Math.min(scene.width - pad, hero.x));
  hero.y = Math.max(pad, Math.min(scene.height - pad, hero.y));

  for (let i = decoys.length - 1; i >= 0; i--) {
    const d = decoys[i];
    d.life -= dt;
    if (d.hp <= 0 || d.life <= 0) {
      iceZones.push({ x: d.x, y: d.y, r: 58, life: 13, maxLife: 13 });
      spawnBurst(d.x, d.y, "#bae6fd", 14, 120);
      decoys.splice(i, 1);
    }
  }

  const coldMeltMult = weatherMode === "cold" ? 0.52 : 1;
  for (let i = snowWalls.length - 1; i >= 0; i--) {
    const w = snowWalls[i];
    const dist = Math.hypot(w.x - firePit.x, w.y - firePit.y);
    const heat = Math.max(0, 1 - dist / CONFIG.firePit.heatRadius);
    const smokePenalty = firePit.smoking ? 0.65 : 1;
    const emberBonus = firePit.emberTimer > 0 ? 1.45 : 1;
    const meltRate = (3.2 + heat * 28 * smokePenalty * emberBonus) * coldMeltMult * dt;
    w.hp -= meltRate;

    if (w.hp <= 0) {
      if (dist < CONFIG.firePit.iceRadius) {
        const iceDur = weatherMode === "cold" ? CONFIG.snow.iceLife * 1.4 : CONFIG.snow.iceLife;
        iceZones.push({ x: w.x, y: w.y, r: 42, life: iceDur, maxLife: iceDur });
      } else {
        snowResource = Math.min(CONFIG.snow.maxResource, snowResource + 6);
      }
      snowWalls.splice(i, 1);
    }
  }

  const iceDecayMult = weatherMode === "cold" ? 0.55 : 1;
  for (let i = iceZones.length - 1; i >= 0; i--) {
    iceZones[i].life -= dt * iceDecayMult;
    if (iceZones[i].life <= 0) iceZones.splice(i, 1);
  }

  const tethers = getWallTethers();

  for (let i = snowballs.length - 1; i >= 0; i--) {
    const sb = snowballs[i];
    if (sb.slingshotCooldown > 0) sb.slingshotCooldown -= dt;

    const ballWind = getWindFactor(sb.vx, sb.vy);
    sb.x += sb.vx * ballWind * dt;
    sb.y += sb.vy * ballWind * dt;
    const onIceNow = isOnIce(sb.x, sb.y);
    sb.r = Math.min(sb.maxR, sb.r + (onIceNow ? 18 : 8) * dt);
    sb.life -= dt;

    if (sb.slingshotCooldown <= 0) {
      for (const link of tethers) {
        if (distToSegment(sb.x, sb.y, link.a.x, link.a.y, link.b.x, link.b.y) < sb.r + 6) {
          sb.vx *= 1.32;
          sb.vy *= 1.32;
          sb.bonusDmg += 18;
          sb.slingshotCooldown = 0.6;
          spawnBurst(sb.x, sb.y, "#38bdf8", 8, 110);
          playTone(680, 0.09, "triangle", 0.07);
          break;
        }
      }
    }

    if (sb.bounces < 3) {
      for (const w of snowWalls) {
        const dx = sb.x - w.x;
        const dy = sb.y - w.y;
        const dist = Math.hypot(dx, dy);
        if (dist < sb.r + w.size * 0.48 && dist > 0.1) {
          const nx = dx / dist;
          const ny = dy / dist;
          const dot = sb.vx * nx + sb.vy * ny;
          if (dot < 0) {
            sb.vx = (sb.vx - 2 * dot * nx) * 1.12;
            sb.vy = (sb.vy - 2 * dot * ny) * 1.12;
            sb.bonusDmg += 16;
            sb.bounces += 1;
            w.hp -= 10;
            spawnBurst(sb.x, sb.y, "#ffffff", 8, 90);
            playTone(430, 0.08, "sine", 0.08);
            break;
          }
        }
      }
    }

    for (let j = mice.length - 1; j >= 0; j--) {
      const m = mice[j];
      if (Math.hypot(sb.x - m.x, sb.y - m.y) < sb.r + m.r) {
        const onIceHit = isOnIce(m.x, m.y);
        if (m.type === "boss" && onIceHit && sb.r >= 20) {
          m.stunTimer = 2.6;
          triggerShake(8, 0.22);
        }

        if (m.type === "normal") {
          m.hp = 0;
        } else {
          let shieldReduction = 1;
          if (m.type === "shield" && m.stunTimer <= 0 && !onIceHit) {
            const hitAngle = Math.atan2(sb.y - m.y, sb.x - m.x);
            const diff = Math.abs(Math.atan2(Math.sin(hitAngle - m.facing), Math.cos(hitAngle - m.facing)));
            if (diff < 1.1) shieldReduction = 0.25;
          }
          const stunMult = m.stunTimer > 0 ? 2.2 : 1;
          const dmg = (sb.r * 1.35 + sb.bonusDmg * 0.75) * stunMult * shieldReduction;
          m.hp -= dmg;
        }

        m.vx += sb.vx * (m.type === "boss" ? 0.12 : 0.72);
        m.vy += sb.vy * (m.type === "boss" ? 0.12 : 0.72);
        sb.life -= 0.65;

        spawnBurst(m.x, m.y, "#e0f2fe", 9, 120);
        playTone(210, 0.08, "square", 0.06);

        if (m.hp <= 0) {
          addScore(m.type === "boss" ? 400 : (m.type === "normal" ? 20 : 45));
          snowResource = Math.min(CONFIG.snow.maxResource, snowResource + 12);
          if (m.type === "boss") triggerShake(10, 0.3);
          mice.splice(j, 1);
        }
      }
    }

    if (sb.life <= 0 || sb.x < -40 || sb.x > scene.width + 40 || sb.y < -40 || sb.y > scene.height + 40) {
      snowballs.splice(i, 1);
    }
  }

  const activeBoss = mice.find((m) => m.type === "boss");
  if (activeBoss) {
    activeBoss.bossOrderTimer -= dt;
    if (activeBoss.bossOrderTimer <= 0) {
      activeBoss.bossOrder = activeBoss.bossOrder === "scatter" ? "wedge" : "scatter";
      activeBoss.bossOrderTimer = 11;
      showBanner(activeBoss.bossOrder === "scatter" ? t.bossScatter : t.bossWedge, 2.2);
      playTone(170, 0.25, "sawtooth", 0.07);
    }
  }

  for (let i = mice.length - 1; i >= 0; i--) {
    const m = mice[i];

    if (firePit.emberTimer > 0 && Math.hypot(m.x - firePit.x, m.y - firePit.y) < firePit.r + 75) {
      m.hp -= 24 * dt;
      if (m.hp <= 0) {
        addScore(25);
        spawnBurst(m.x, m.y, "#fb923c", 8, 90);
        mice.splice(i, 1);
        continue;
      }
    }

    if (m.stunTimer > 0) {
      m.stunTimer -= dt;
      m.vx *= Math.pow(0.88, dt * 60);
      m.vy *= Math.pow(0.88, dt * 60);
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      continue;
    }

    if (isTeaTime) {
      m.vx *= Math.pow(0.85, dt * 60);
      m.vy *= Math.pow(0.85, dt * 60);
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      continue;
    }

    const mouseIce = isOnIce(m.x, m.y);
    if (m.type === "torch" && mouseIce) {
      m.type = "normal";
      addScore(20);
      spawnBurst(m.x, m.y, "#38bdf8", 10, 90);
    }

    let targetX = firePit.x;
    let targetY = firePit.y;
    let targetDecoy = null;

    for (const d of decoys) {
      if (Math.hypot(m.x - d.x, m.y - d.y) < 230) {
        targetX = d.x;
        targetY = d.y;
        targetDecoy = d;
        break;
      }
    }

    if (!targetDecoy && Math.hypot(m.x - hero.x, m.y - hero.y) < 135) {
      targetX = hero.x;
      targetY = hero.y;
    }

    let angle = Math.atan2(targetY - m.y, targetX - m.x);
    if (m.type !== "boss" && activeBoss) {
      if (activeBoss.bossOrder === "scatter") {
        angle += Math.sin(i * 1.7) * 0.65;
      } else if (activeBoss.bossOrder === "wedge") {
        const toBoss = Math.atan2(activeBoss.y - m.y, activeBoss.x - m.x);
        angle = angle * 0.65 + toBoss * 0.35;
      }
    }
    m.facing = angle;

    let drummerBoost = 1;
    for (const other of mice) {
      if (other !== m && other.type === "drummer" && Math.hypot(m.x - other.x, m.y - other.y) < 120) {
        drummerBoost = 1.25;
        break;
      }
    }

    let tetherSlow = 1;
    for (const link of tethers) {
      if (distToSegment(m.x, m.y, link.a.x, link.a.y, link.b.x, link.b.y) < m.r + 5) {
        tetherSlow = 0.55;
        break;
      }
    }

    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    const mouseWind = getWindFactor(dirX, dirY);
    const steer = mouseIce ? 0.025 : 0.18;
    const speedMult = (mouseIce ? 1.52 : 1) * tetherSlow * drummerBoost * mouseWind;

    const targetVx = dirX * m.speed * speedMult;
    const targetVy = dirY * m.speed * speedMult;
    m.vx += (targetVx - m.vx) * steer;
    m.vy += (targetVy - m.vy) * steer;

    if (m.type === "jumper") {
      m.jumpCd -= dt;
      if (m.jumpCd <= 0) {
        for (const w of snowWalls) {
          if (Math.hypot(m.x - w.x, m.y - w.y) < 55) {
            m.x += dirX * 68;
            m.y += dirY * 68;
            m.jumpCd = 3.2;
            spawnBurst(m.x, m.y, "#86efac", 7, 80);
            break;
          }
        }
      }
    }

    const nextX = m.x + m.vx * dt;
    const nextY = m.y + m.vy * dt;

    if (mouseIce) {
      for (let j = i - 1; j >= 0; j--) {
        const other = mice[j];
        if (Math.hypot(nextX - other.x, nextY - other.y) < m.r + other.r) {
          other.vx += m.vx * 0.85;
          other.vy += m.vy * 0.85;
          other.hp -= 8;
          m.hp -= 5;
          spawnBurst(nextX, nextY, "#bae6fd", 5, 80);
          if (other.hp <= 0) {
            addScore(25);
            mice.splice(j, 1);
            if (j < i) i--;
          }
          break;
        }
      }
    }

    let blocked = false;
    for (let wIdx = snowWalls.length - 1; wIdx >= 0; wIdx--) {
      const w = snowWalls[wIdx];
      if (Math.hypot(nextX - w.x, nextY - w.y) < m.r + w.size * 0.48) {
        blocked = true;
        const dmgToWall = m.type === "boss" ? 75 : (m.type === "torch" ? 45 : 18);
        w.hp -= dmgToWall * dt;

        if (m.type !== "boss") {
          const pushAng = Math.atan2(m.y - w.y, m.x - w.x);
          m.vx = Math.cos(pushAng) * 145;
          m.vy = Math.sin(pushAng) * 145;
          m.hp -= 4;
          w.hp -= 8;
          spawnBurst(w.x, w.y, "#ffffff", 5, 70);
          if (m.hp <= 0) {
            addScore(20);
            mice.splice(i, 1);
          }
        }

        if (w.hp <= 0) {
          const distToFire = Math.hypot(w.x - firePit.x, w.y - firePit.y);
          if (distToFire < CONFIG.firePit.iceRadius) {
            iceZones.push({ x: w.x, y: w.y, r: 40, life: CONFIG.snow.iceLife, maxLife: CONFIG.snow.iceLife });
          }
          snowWalls.splice(wIdx, 1);
        }
        break;
      }
    }

    if (!blocked && mice[i] === m) {
      m.x = nextX;
      m.y = nextY;
    }

    if (mice[i] !== m) continue;

    if (Math.hypot(m.x - hero.x, m.y - hero.y) < m.r + hero.size * 0.5) {
      if (hero.dashActive > 0 && m.type !== "boss") {
        m.vx += hero.vx * 0.95;
        m.vy += hero.vy * 0.95;
        m.stunTimer = Math.max(m.stunTimer, 1.2);
        m.hp -= 12;
      } else if (hero.invulnTimer <= 0) {
        const biteDmg = m.type === "boss" ? 22 : 12;
        hero.hp -= biteDmg;
        hero.invulnTimer = CONFIG.hero.invulnDuration;
        const knockAng = Math.atan2(hero.y - m.y, hero.x - m.x);
        hero.vx += Math.cos(knockAng) * 260;
        hero.vy += Math.sin(knockAng) * 260;
        triggerShake(6, 0.16);
        spawnBurst(hero.x, hero.y, "#ef4444", 10, 120);
        playTone(150, 0.14, "sawtooth", 0.08);

        if (hero.hp <= 0) {
          hero.hp = 0;
          finishGame(t.loseHero, false);
          return;
        }
      }
    }

    if (targetDecoy && Math.hypot(m.x - targetDecoy.x, m.y - targetDecoy.y) < m.r + targetDecoy.r + 4) {
      targetDecoy.hp -= (m.type === "boss" ? 40 : 18) * dt;
    }

    if (Math.hypot(m.x - firePit.x, m.y - firePit.y) < m.r + firePit.r) {
      const dmgMult = firePit.smoking ? 1.25 : 1;
      firePit.hp -= (m.type === "boss" ? 14 : 7) * dmgMult * dt;
      if (firePit.hp <= 0) {
        firePit.hp = 0;
        finishGame(t.loseHearth, false);
        return;
      }
    }
  }
}

function drawWindArrows() {
  const angle = Math.atan2(windDir.y, windDir.x);
  g.save();
  g.strokeStyle = "rgba(2, 132, 199, 0.42)";
  g.fillStyle = "rgba(2, 132, 199, 0.42)";
  g.lineWidth = 2.2;

  for (let gx = 150; gx <= scene.width - 150; gx += 205) {
    for (let gy = 130; gy <= scene.height - 90; gy += 155) {
      g.save();
      g.translate(gx, gy);
      g.rotate(angle);

      g.beginPath();
      g.moveTo(-22, 0);
      g.lineTo(18, 0);
      g.stroke();

      g.beginPath();
      g.moveTo(24, 0);
      g.lineTo(12, -6);
      g.lineTo(12, 6);
      g.closePath();
      g.fill();

      g.restore();
    }
  }
  g.restore();
}

function drawBackground() {
  g.clearRect(0, 0, scene.width, scene.height);

  if (weatherMode === "cold") {
    g.fillStyle = "rgba(186, 230, 253, 0.34)";
    g.fillRect(0, 0, scene.width, scene.height);

    g.strokeStyle = "rgba(125, 211, 252, 0.72)";
    g.lineWidth = 12;
    g.strokeRect(6, 6, scene.width - 12, scene.height - 12);
  } else if (weatherMode === "snowfall") {
    g.fillStyle = "rgba(224, 242, 254, 0.26)";
    g.fillRect(0, 0, scene.width, scene.height);
  } else if (teaTimeTimer > 0) {
    g.fillStyle = "rgba(254, 243, 199, 0.28)";
    g.fillRect(0, 0, scene.width, scene.height);
  }

  g.fillStyle = "rgba(148, 163, 184, 0.25)";
  g.beginPath();
  g.moveTo(40, scene.height);
  g.lineTo(175, scene.height - 145);
  g.lineTo(310, scene.height);
  g.closePath();
  g.fill();

  const heatR = firePit.emberTimer > 0 ? CONFIG.firePit.heatRadius * 1.15 : CONFIG.firePit.heatRadius;
  const grad = g.createRadialGradient(firePit.x, firePit.y, 18, firePit.x, firePit.y, heatR);
  grad.addColorStop(0, firePit.emberTimer > 0 ? "rgba(239, 68, 68, 0.34)" : "rgba(251, 146, 60, 0.26)");
  grad.addColorStop(1, "rgba(251, 146, 60, 0)");
  g.fillStyle = grad;
  g.beginPath();
  g.arc(firePit.x, firePit.y, heatR, 0, Math.PI * 2);
  g.fill();

  if (weatherMode === "wind") {
    drawWindArrows();
  }
}

function drawFoodItem(f) {
  g.save();
  g.translate(f.x, f.y);

  if (f.kind === "baursak") {
    g.fillStyle = "#f59e0b";
    g.strokeStyle = "#78350f";
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(-6, 3, 8, 6, -0.25, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    g.beginPath();
    g.ellipse(4, 5, 7.5, 5.5, 0.2, 0, Math.PI * 2);
    g.fill();
    g.stroke();

    g.fillStyle = "#fef3c7";
    g.fillRect(6, -10, 9, 9);
    g.strokeRect(6, -10, 9, 9);
    g.beginPath();
    g.arc(16, -5.5, 3, -Math.PI * 0.5, Math.PI * 0.5);
    g.stroke();
  } else if (f.kind === "gingerbread") {
    g.fillStyle = "#b45309";
    g.strokeStyle = "#451a03";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, -14);
    g.lineTo(14, 0);
    g.lineTo(0, 14);
    g.lineTo(-14, 0);
    g.closePath();
    g.fill();
    g.stroke();

    g.strokeStyle = "#fef08a";
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(-6, 0);
    g.lineTo(6, 0);
    g.moveTo(0, -6);
    g.lineTo(0, 6);
    g.stroke();
  } else {
    g.fillStyle = "#f97316";
    g.strokeStyle = "#9a3412";
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 2, 11, 0.15 * Math.PI, 1.15 * Math.PI);
    g.closePath();
    g.fill();
    g.stroke();

    g.fillStyle = "#22c55e";
    g.strokeStyle = "#14532d";
    g.beginPath();
    g.ellipse(3, -9, 6, 3.2, -0.4, 0, Math.PI * 2);
    g.fill();
    g.stroke();
  }

  g.restore();
}

function drawBoostItem(b) {
  g.save();
  g.translate(b.x, b.y);

  if (b.kind === "triple") {
    const offsets = [
      [0, -7, 6],
      [-7, 5, 5.5],
      [7, 5, 5.5]
    ];
    for (const [ox, oy, r] of offsets) {
      g.beginPath();
      g.arc(ox, oy, r, 0, Math.PI * 2);
      g.fillStyle = "#ffffff";
      g.fill();
      g.strokeStyle = "#0284c7";
      g.lineWidth = 2;
      g.stroke();
    }
  } else if (b.kind === "vortex") {
    g.strokeStyle = "#38bdf8";
    g.lineWidth = 2.5;
    for (let ring = 0; ring < 2; ring++) {
      g.beginPath();
      const baseR = ring === 0 ? 6 : 13;
      g.arc(0, 0, baseR, ring * 1.4, ring * 1.4 + Math.PI * 1.35);
      g.stroke();
    }
    g.beginPath();
    g.arc(0, 0, 3, 0, Math.PI * 2);
    g.fillStyle = "#e0f2fe";
    g.fill();
  } else {
    const coals = [
      { x: -7, y: 4, rx: 6.5, ry: 5, rot: -0.3 },
      { x: 7, y: 4, rx: 6, ry: 4.8, rot: 0.35 },
      { x: 0, y: -6, rx: 7, ry: 5.2, rot: 0.1 }
    ];
    for (const c of coals) {
      g.save();
      g.translate(c.x, c.y);
      g.rotate(c.rot);
      g.fillStyle = "#1e293b";
      g.strokeStyle = "#f97316";
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(0, 0, c.rx, c.ry, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();

      g.fillStyle = "#fb923c";
      g.beginPath();
      g.arc(0, 0, 2, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }

  g.restore();
}

function drawDecoyItem(d) {
  g.save();
  g.translate(d.x, d.y);

  g.strokeStyle = "#0284c7";
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-14, 12);
  g.lineTo(14, 12);
  g.moveTo(0, -14);
  g.lineTo(0, 14);
  g.stroke();

  g.beginPath();
  g.arc(0, -1, 13, 0, Math.PI * 2);
  g.fillStyle = "#f0f9ff";
  g.fill();
  g.strokeStyle = "#0369a1";
  g.lineWidth = 2;
  g.stroke();

  g.fillStyle = "#dc2626";
  g.fillRect(-10, -4, 20, 5);

  g.restore();
}

function drawCrosshair() {
  if (state !== "play") return;
  const cx = hero.aimX;
  const cy = hero.aimY;
  const r = 11;

  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.strokeStyle = "#000000";
  g.lineWidth = 4;
  g.stroke();

  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.strokeStyle = "#ffffff";
  g.lineWidth = 1.5;
  g.stroke();

  const ticks = [
    [cx - r - 5, cy, cx - r + 4, cy],
    [cx + r - 4, cy, cx + r + 5, cy],
    [cx, cy - r - 5, cx, cy - r + 4],
    [cx, cy + r - 4, cx, cy + r + 5]
  ];
  for (const [x1, y1, x2, y2] of ticks) {
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.strokeStyle = "#000000";
    g.lineWidth = 4;
    g.stroke();

    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x2, y2);
    g.strokeStyle = "#facc15";
    g.lineWidth = 1.6;
    g.stroke();
  }
}

function renderScene() {
  g.save();
  if (shakeTime > 0) {
    g.translate((Math.random() - 0.5) * shakePower * 2, (Math.random() - 0.5) * shakePower * 2);
  }

  drawBackground();

  for (const ice of iceZones) {
    g.beginPath();
    g.arc(ice.x, ice.y, ice.r, 0, Math.PI * 2);
    g.fillStyle = "rgba(125, 211, 252, 0.56)";
    g.fill();
    g.strokeStyle = "rgba(56, 189, 248, 0.85)";
    g.lineWidth = 2;
    g.stroke();

    if (ice.life < ice.maxLife * 0.45) {
      g.beginPath();
      g.moveTo(ice.x - ice.r * 0.5, ice.y - 4);
      g.lineTo(ice.x + 4, ice.y + 6);
      g.lineTo(ice.x + ice.r * 0.5, ice.y - 6);
      g.strokeStyle = "rgba(255, 255, 255, 0.75)";
      g.lineWidth = 1.5;
      g.stroke();
    }
  }

  const tethers = getWallTethers();
  for (const link of tethers) {
    g.beginPath();
    g.moveTo(link.a.x, link.a.y);
    g.lineTo(link.b.x, link.b.y);
    g.strokeStyle = "rgba(56, 189, 248, 0.72)";
    g.lineWidth = 3;
    g.setLineDash([6, 5]);
    g.stroke();
    g.setLineDash([]);
  }

  g.beginPath();
  g.arc(firePit.x, firePit.y, firePit.r, 0, Math.PI * 2);
  g.fillStyle = firePit.emberTimer > 0 ? "#dc2626" : "#ea580c";
  g.fill();
  g.beginPath();
  g.arc(firePit.x, firePit.y, firePit.r * 0.58, 0, Math.PI * 2);
  g.fillStyle = "#facc15";
  g.fill();

  for (const w of snowWalls) {
    const ratio = Math.max(0.35, w.hp / w.maxHp);
    const sz = w.size * ratio;
    g.fillStyle = "#ffffff";
    g.strokeStyle = "#38bdf8";
    g.lineWidth = 2;
    g.fillRect(w.x - sz * 0.5, w.y - sz * 0.5, sz, sz);
    g.strokeRect(w.x - sz * 0.5, w.y - sz * 0.5, sz, sz);
  }

  for (const d of decoys) {
    drawDecoyItem(d);
  }

  for (const f of foodItems) {
    drawFoodItem(f);
  }

  for (const b of boostItems) {
    drawBoostItem(b);
  }

  for (const sb of snowballs) {
    g.beginPath();
    g.arc(sb.x, sb.y, sb.r, 0, Math.PI * 2);
    g.fillStyle = "#f8fafc";
    g.fill();
    g.strokeStyle = sb.bonusDmg > 0 ? "#f97316" : "#38bdf8";
    g.lineWidth = 2.5;
    g.stroke();
  }

  const mouseColors = {
    normal: "#475569",
    torch: "#7c2d12",
    jumper: "#15803d",
    drummer: "#b45309",
    shield: "#1d4ed8",
    boss: "#581c87"
  };

  for (const m of mice) {
    if (m.type === "drummer") {
      g.beginPath();
      g.arc(m.x, m.y, 120, 0, Math.PI * 2);
      g.strokeStyle = "rgba(245, 158, 11, 0.25)";
      g.lineWidth = 1.5;
      g.stroke();
    }

    g.beginPath();
    g.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    g.fillStyle = mouseColors[m.type] || "#475569";
    g.fill();

    if (teaTimeTimer > 0) {
      g.fillStyle = "#fef08a";
      g.fillRect(m.x - 6, m.y - m.r - 8, 12, 4);
    }

    if (m.type === "torch") {
      g.beginPath();
      g.arc(m.x + 8, m.y - 8, 5, 0, Math.PI * 2);
      g.fillStyle = "#f97316";
      g.fill();
    }

    if (m.type === "shield") {
      g.beginPath();
      g.arc(m.x, m.y, m.r + 3, m.facing - 0.9, m.facing + 0.9);
      g.strokeStyle = "#7dd3fc";
      g.lineWidth = 4;
      g.stroke();
    }

    if (m.type === "boss") {
      g.fillStyle = "#facc15";
      g.fillRect(m.x - 13, m.y - m.r - 8, 26, 6);
    }

    if (m.stunTimer > 0) {
      g.strokeStyle = "#facc15";
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(m.x, m.y, m.r + 5, 0, Math.PI * 2);
      g.stroke();
    }
  }

  if (!(hero.invulnTimer > 0 && Math.floor(hero.invulnTimer * 18) % 2 === 0)) {
    g.fillStyle = hero.vigourTimer > 0 ? "#0284c7" : "#1e3a8a";
    g.fillRect(hero.x - hero.size * 0.5, hero.y - hero.size * 0.5, hero.size, hero.size);
    g.fillStyle = "#dc2626";
    g.fillRect(hero.x - hero.size * 0.4, hero.y - hero.size * 0.5 - 6, hero.size * 0.8, 6);
  }

  for (const pt of particles) {
    g.beginPath();
    g.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    g.fillStyle = pt.color;
    g.fill();
  }

  g.fillStyle = "rgba(255, 255, 255, 0.85)";
  for (const sf of snowflakes) {
    g.beginPath();
    g.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2);
    g.fill();
  }

  drawCrosshair();

  g.restore();

  if (state === "play" && (firePit.hp <= 25 || hero.hp <= 25)) {
    g.strokeStyle = "rgba(239, 68, 68, 0.55)";
    g.lineWidth = 10;
    g.strokeRect(5, 5, scene.width - 10, scene.height - 10);
  }

  const t = TEXTS[currentLang];
  const cfg = getLevelCfg();
  if (state === "play" && currentLevel === 1 && waveTimer < 14) {
    g.fillStyle = "rgba(15, 23, 42, 0.75)";
    g.font = "600 13px sans-serif";
    g.fillText(t.tutHint, hero.x - 140, hero.y + 34);
  }

  g.fillStyle = "rgba(15, 23, 42, 0.84)";
  g.fillRect(14, 14, 790, 36);
  g.fillStyle = "#f8fafc";
  g.font = "700 14px sans-serif";
  const comboStr = combo > 1 ? ` (x${combo})` : "";
  g.fillText(
    `${t.hudLevel}: ${currentLevel}/5  |  ${t.hudWave}: ${wave}/${cfg.waves}  |  ${t.hudHearth}: ${Math.ceil(firePit.hp)}%  |  ${t.hudHero}: ${Math.ceil(hero.hp)}%  |  ${t.hudSnow}: ${Math.floor(snowResource)}  |  ${t.hudScore}: ${Math.floor(score)}${comboStr}`,
    24,
    37
  );

  if (bannerTimer > 0) {
    g.fillStyle = teaTimeTimer > 0 ? "#d97706" : "#0284c7";
    g.fillRect(scene.width * 0.5 - 235, 62, 470, 30);
    g.fillStyle = "#ffffff";
    g.font = "700 14px sans-serif";
    g.fillText(bannerText, scene.width * 0.5 - 215, 82);
  }
}

let prevTime = performance.now();
function tick(now) {
  const dt = Math.min((now - prevTime) / 1000, 0.05);
  prevTime = now;

  update(dt);
  renderScene();
  requestAnimationFrame(tick);
}

applyLang("ru");
requestAnimationFrame(tick);