const scene = document.getElementById("scene");
const g = scene.getContext("2d");

scene.width = CONFIG.canvas.width;
scene.height = CONFIG.canvas.height;

let currentLang = "ru";
let soundOn = true;
let audioCtx = null;

function playTone(freq, duration, type = "sine", vol = 0.08) {
  if (!soundOn) return;
  try {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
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
  document.getElementById("btn-restart").textContent = t.restart;
  document.getElementById("rec-title").textContent = t.records;
  document.getElementById("end-rec-title").textContent = t.records;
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
});

const firePit = {
  x: scene.width * 0.5,
  y: scene.height * 0.5,
  r: CONFIG.firePit.r,
  hp: CONFIG.firePit.maxHp,
  maxHp: CONFIG.firePit.maxHp,
  smoking: false
};

const hero = {
  x: scene.width * 0.5,
  y: scene.height * 0.5 + 110,
  vx: 0,
  vy: 0,
  size: CONFIG.hero.size,
  accel: CONFIG.hero.accel,
  aimX: scene.width * 0.5,
  aimY: 0,
  dashCd: 0,
  dashActive: 0,
  teaBuff: 0
};

let state = "start";
let snowResource = CONFIG.snow.startResource;
let score = 0;
let combo = 1;
let comboTimer = 0;
let wave = 1;
let waveTimer = 0;
let spawnTimer = 0;
let teaTimer = CONFIG.waves.teaInterval;

let blizzardTimer = 18;
let blizzardPhase = "normal"; // normal | calm | gust
let windX = -30;

let shakeTime = 0;
let shakePower = 0;
let bannerText = "";
let bannerTimer = 0;

let snowWalls = [];
let puddles = [];
let iceZones = [];
let snowballs = [];
let decoys = [];
let mice = [];
let particles = [];
let snowflakes = [];
let teaBonus = null;

for (let i = 0; i < 75; i++) {
  snowflakes.push({
    x: Math.random() * scene.width,
    y: Math.random() * scene.height,
    r: 1.5 + Math.random() * 2.5,
    vx: -25 - Math.random() * 35,
    vy: 35 + Math.random() * 55
  });
}

function showBanner(text, duration = 2.4) {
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
  comboTimer = 4.0;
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

function launchSnowball() {
  if (snowResource < CONFIG.snow.ballCost) return;
  const angle = Math.atan2(hero.aimY - hero.y, hero.aimX - hero.x);
  const speedMult = hero.teaBuff > 0 ? 1.25 : 1;
  snowResource -= CONFIG.snow.ballCost;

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
  playTone(300, 0.14, "sine", 0.09);
}

function triggerDash() {
  if (hero.dashCd > 0) return;
  const { dx, dy } = Input.getMoveVector();
  const angle = (dx !== 0 || dy !== 0)
    ? Math.atan2(dy, dx)
    : Math.atan2(hero.aimY - hero.y, hero.aimX - hero.x);

  const iceBoost = isOnIce(hero.x, hero.y) ? 1.35 : 1;
  hero.vx = Math.cos(angle) * CONFIG.hero.dashSpeed * iceBoost;
  hero.vy = Math.sin(angle) * CONFIG.hero.dashSpeed * iceBoost;
  hero.dashCd = hero.teaBuff > 0 ? CONFIG.hero.dashCooldown * 0.65 : CONFIG.hero.dashCooldown;
  hero.dashActive = 0.25;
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

function spawnMouse(isBoss = false, forcedSide = null) {
  const side = forcedSide !== null ? forcedSide : Math.floor(Math.random() * 4);
  let x = 0;
  let y = 0;
  if (side === 0) { x = Math.random() * scene.width; y = -20; }
  if (side === 1) { x = scene.width + 20; y = Math.random() * scene.height; }
  if (side === 2) { x = Math.random() * scene.width; y = scene.height + 20; }
  if (side === 3) { x = -20; y = Math.random() * scene.height; }

  const roll = Math.random();
  const hasTorch = !isBoss && wave >= 2 && roll < 0.32;
  const isFlanker = !isBoss && !hasTorch && roll < 0.62;

  mice.push({
    x,
    y,
    vx: 0,
    vy: 0,
    r: isBoss ? 30 : (isFlanker ? 11 : 13),
    hp: isBoss ? 320 : (hasTorch ? 38 : 26),
    maxHp: isBoss ? 320 : (hasTorch ? 38 : 26),
    speed: isBoss ? 36 : (isFlanker ? 68 + wave * 3 : 52 + wave * 4),
    hasTorch,
    isFlanker,
    flankDir: Math.random() < 0.5 ? -1 : 1,
    isBoss,
    stunTimer: 0,
    bossOrder: "normal",
    bossOrderTimer: 9,
    scatterAngle: 0
  });
}

function resetGame() {
  firePit.hp = firePit.maxHp;
  firePit.smoking = false;
  hero.x = scene.width * 0.5;
  hero.y = scene.height * 0.5 + 110;
  hero.vx = 0;
  hero.vy = 0;
  hero.dashCd = 0;
  hero.dashActive = 0;
  hero.teaBuff = 0;

  snowResource = CONFIG.snow.startResource;
  score = 0;
  combo = 1;
  comboTimer = 0;
  wave = 1;
  waveTimer = 0;
  spawnTimer = 1.0;
  teaTimer = 13;
  teaBonus = null;

  blizzardTimer = 16;
  blizzardPhase = "normal";
  windX = -30;

  shakeTime = 0;
  shakePower = 0;
  bannerText = "";
  bannerTimer = 0;

  snowWalls = [];
  puddles = [];
  iceZones = [
    { x: 250, y: 210, r: 52, life: 16, maxLife: 16 },
    { x: 670, y: 390, r: 52, life: 16, maxLife: 16 }
  ];
  snowballs = [];
  decoys = [];
  mice = [];
  particles = [];
  spawnMouse(false);
}

function startGame() {
  resetGame();
  state = "play";
  document.getElementById("overlay-start").classList.remove("visible");
  document.getElementById("overlay-end").classList.remove("visible");
  playTone(440, 0.15, "triangle", 0.08);
}

function finishGame(isWin) {
  state = "end";
  const t = TEXTS[currentLang];
  saveRecord(score);
  renderRecords();
  document.getElementById("end-heading").textContent = isWin ? t.win : t.lose;
  document.getElementById("end-summary").textContent = `${t.hudScore}: ${Math.floor(score)} · ${t.hudWave}: ${wave}/3`;
  document.getElementById("overlay-end").classList.add("visible");
  playTone(isWin ? 660 : 180, 0.35, "sawtooth", 0.08);
}

document.getElementById("btn-play").addEventListener("click", startGame);
document.getElementById("btn-restart").addEventListener("click", startGame);

function isOnIce(x, y) {
  for (const ice of iceZones) {
    if (Math.hypot(x - ice.x, y - ice.y) < ice.r) return true;
  }
  return false;
}

function isInPuddle(x, y) {
  for (const p of puddles) {
    if (Math.hypot(x - p.x, y - p.y) < p.r) return true;
  }
  return false;
}

function getWallTethers() {
  const links = [];
  for (let i = 0; i < snowWalls.length; i++) {
    for (let j = i + 1; j < snowWalls.length; j++) {
      const a = snowWalls[i];
      const b = snowWalls[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d <= CONFIG.snow.tetherMaxDist) {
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

  for (const sf of snowflakes) {
    const speedFactor = blizzardPhase === "calm" ? 0.15 : (blizzardPhase === "gust" ? 2.6 : 1);
    sf.x += windX * speedFactor * dt;
    sf.y += sf.vy * speedFactor * dt;
    if (sf.x < 0) sf.x = scene.width;
    if (sf.x > scene.width) sf.x = 0;
    if (sf.y > scene.height) { sf.y = 0; sf.x = Math.random() * scene.width; }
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

  if (comboTimer > 0) {
    comboTimer -= dt;
    if (comboTimer <= 0) combo = 1;
  }
  if (bannerTimer > 0) bannerTimer -= dt;
  if (hero.dashCd > 0) hero.dashCd -= dt;
  if (hero.dashActive > 0) hero.dashActive -= dt;
  if (hero.teaBuff > 0) hero.teaBuff -= dt;

  // Динамика бурана: норма -> затишье перед ударом -> шквал
  blizzardTimer -= dt;
  if (blizzardPhase === "normal" && blizzardTimer <= 0) {
    blizzardPhase = "calm";
    blizzardTimer = 2.2;
  } else if (blizzardPhase === "calm" && blizzardTimer <= 0) {
    blizzardPhase = "gust";
    blizzardTimer = 7.5;
    windX = (Math.random() < 0.5 ? -1 : 1) * 95;
    showBanner(t.blizzardWarn, 2.2);
    playTone(190, 0.25, "sine", 0.06);
  } else if (blizzardPhase === "gust" && blizzardTimer <= 0) {
    blizzardPhase = "normal";
    blizzardTimer = 19;
    windX = -30;
  }

  const regenMult = blizzardPhase === "gust" ? 1.85 : 1;
  snowResource = Math.min(CONFIG.snow.maxResource, snowResource + CONFIG.snow.regenPerSec * regenMult * dt);
  score += 4 * dt;

  // Проверка дымохода и тяги камина (если застроили слишком плотно со всех сторон)
  let nearWalls = 0;
  for (const w of snowWalls) {
    if (Math.hypot(w.x - firePit.x, w.y - firePit.y) < 105) nearWalls++;
  }
  const wasSmoking = firePit.smoking;
  firePit.smoking = nearWalls >= 5;
  if (firePit.smoking && !wasSmoking) {
    showBanner(t.smokeWarn, 2.5);
  }

  // Таймер волн
  waveTimer += dt;
  if (wave === 1 && waveTimer > CONFIG.waves.wave1Duration) {
    wave = 2;
    waveTimer = 0;
    playTone(580, 0.2, "triangle");
  } else if (wave === 2 && waveTimer > CONFIG.waves.wave2Duration) {
    wave = 3;
    waveTimer = 0;
    spawnMouse(true);
    triggerShake(7, 0.25);
    playTone(220, 0.3, "sawtooth");
  } else if (wave === 3 && waveTimer > CONFIG.waves.wave3Duration && mice.length === 0) {
    finishGame(true);
    return;
  }

  spawnTimer -= dt;
  if (spawnTimer <= 0 && !(wave === 3 && waveTimer > CONFIG.waves.wave3Duration - 6)) {
    spawnMouse(false);
    spawnTimer = Math.max(1.3, 3.5 - wave * 0.65);
  }

  // Пиала чая с баурсаками
  teaTimer -= dt;
  if (teaTimer <= 0 && !teaBonus) {
    teaBonus = {
      x: 130 + Math.random() * (scene.width - 260),
      y: 100 + Math.random() * (scene.height - 200),
      r: 16
    };
    teaTimer = CONFIG.waves.teaInterval;
  }

  if (teaBonus && Math.hypot(hero.x - teaBonus.x, hero.y - teaBonus.y) < hero.size * 0.6 + teaBonus.r) {
    firePit.hp = Math.min(firePit.maxHp, firePit.hp + CONFIG.waves.teaHeal);
    hero.teaBuff = CONFIG.waves.teaBuffDuration;
    addScore(50);
    showBanner(t.teaPickup, 2.5);
    spawnBurst(teaBonus.x, teaBonus.y, "#fde047", 14, 110);
    teaBonus = null;
    playTone(740, 0.18, "sine", 0.09);
  }

  // Движение Щелкунчика + рывок + скольжение
  const { dx: ix, dy: iy } = Input.getMoveVector();
  const onIce = isOnIce(hero.x, hero.y);
  const buffMult = hero.teaBuff > 0 ? 1.22 : 1;
  const friction = onIce ? (hero.teaBuff > 0 ? 0.91 : CONFIG.hero.iceFriction) : CONFIG.hero.normalFriction;
  const accel = (onIce ? hero.accel * 0.62 : hero.accel) * buffMult;

  hero.vx = (hero.vx + ix * accel * dt) * Math.pow(friction, dt * 60);
  hero.vy = (hero.vy + iy * accel * dt) * Math.pow(friction, dt * 60);
  hero.x += hero.vx * dt;
  hero.y += hero.vy * dt;

  const pad = hero.size * 0.5;
  hero.x = Math.max(pad, Math.min(scene.width - pad, hero.x));
  hero.y = Math.max(pad, Math.min(scene.height - pad, hero.y));

  // Рывок сбивает мелких мышей при контакте
  if (hero.dashActive > 0) {
    for (const m of mice) {
      if (!m.isBoss && Math.hypot(hero.x - m.x, hero.y - m.y) < hero.size * 0.7 + m.r) {
        m.vx += hero.vx * 0.9;
        m.vy += hero.vy * 0.9;
        m.stunTimer = Math.max(m.stunTimer, 1.1);
      }
    }
  }

  // Приманки
  for (let i = decoys.length - 1; i >= 0; i--) {
    const d = decoys[i];
    d.life -= dt;
    if (d.hp <= 0 || d.life <= 0) {
      iceZones.push({ x: d.x, y: d.y, r: 58, life: 12, maxLife: 12 });
      spawnBurst(d.x, d.y, "#bae6fd", 14, 120);
      decoys.splice(i, 1);
    }
  }

  // Таяние снежных кубов -> лужи -> лёд
  for (let i = snowWalls.length - 1; i >= 0; i--) {
    const w = snowWalls[i];
    const dist = Math.hypot(w.x - firePit.x, w.y - firePit.y);
    const heat = Math.max(0, 1 - dist / CONFIG.firePit.heatRadius);
    const smokePenalty = firePit.smoking ? 0.65 : 1;
    const meltRate = (3.5 + heat * 30 * smokePenalty) * dt;
    w.hp -= meltRate;

    if (w.hp <= 0) {
      if (dist < CONFIG.firePit.iceRadius) {
        puddles.push({ x: w.x, y: w.y, r: 36, life: CONFIG.snow.puddleLife });
      }
      snowWalls.splice(i, 1);
    }
  }

  for (let i = puddles.length - 1; i >= 0; i--) {
    const p = puddles[i];
    p.life -= dt;
    if (p.life <= 0) {
      iceZones.push({ x: p.x, y: p.y, r: p.r + 6, life: CONFIG.snow.iceLife, maxLife: CONFIG.snow.iceLife });
      puddles.splice(i, 1);
    }
  }

  for (let i = iceZones.length - 1; i >= 0; i--) {
    iceZones[i].life -= dt;
    if (iceZones[i].life <= 0) iceZones.splice(i, 1);
  }

  const tethers = getWallTethers();

  // Снежные комы: рикошет от кубов, ускорение от нитей, сбор льда и удары по мышам
  for (let i = snowballs.length - 1; i >= 0; i--) {
    const sb = snowballs[i];
    if (sb.slingshotCooldown > 0) sb.slingshotCooldown -= dt;

    if (blizzardPhase === "gust") {
      sb.vx += windX * 0.45 * dt;
    }

    sb.x += sb.vx * dt;
    sb.y += sb.vy * dt;
    const onIceNow = isOnIce(sb.x, sb.y);
    sb.r = Math.min(sb.maxR, sb.r + (onIceNow ? 18 : 8) * dt);
    sb.life -= dt;

    // Ускорение кома как из рогатки через морозную нить между кубами
    if (sb.slingshotCooldown <= 0) {
      for (const link of tethers) {
        const d = distToSegment(sb.x, sb.y, link.a.x, link.a.y, link.b.x, link.b.y);
        if (d < sb.r + 6) {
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

    // Рикошет кома от снежного куба (если ком уже отошёл от героя)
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
            w.hp -= 12;
            spawnBurst(sb.x, sb.y, "#ffffff", 8, 90);
            playTone(430, 0.08, "sine", 0.08);
            break;
          }
        }
      }
    }

    // Столкновение кома с мышами
    for (let j = mice.length - 1; j >= 0; j--) {
      const m = mice[j];
      if (Math.hypot(sb.x - m.x, sb.y - m.y) < sb.r + m.r) {
        const onIceHit = isOnIce(m.x, m.y);
        if (m.isBoss && onIceHit && sb.r >= 20) {
          m.stunTimer = 2.6;
          triggerShake(8, 0.22);
        }

        const stunMult = m.stunTimer > 0 ? 2.5 : 1;
        const dmg = (sb.r * 2.3 + sb.bonusDmg) * stunMult;
        m.hp -= dmg;
        m.vx += sb.vx * (m.isBoss ? 0.15 : 0.75);
        m.vy += sb.vy * (m.isBoss ? 0.15 : 0.75);
        sb.life -= 0.65;

        spawnBurst(m.x, m.y, "#e0f2fe", 9, 120);
        playTone(210, 0.08, "square", 0.06);

        if (m.hp <= 0) {
          addScore(m.isBoss ? 350 : 25);
          snowResource = Math.min(CONFIG.snow.maxResource, snowResource + 12);
          if (m.isBoss) triggerShake(10, 0.3);
          mice.splice(j, 1);
        }
      }
    }

    if (sb.life <= 0 || sb.x < -40 || sb.x > scene.width + 40 || sb.y < -40 || sb.y > scene.height + 40) {
      snowballs.splice(i, 1);
    }
  }

  // Находим активного босса для приказов стае
  const activeBoss = mice.find((m) => m.isBoss);
  if (activeBoss) {
    activeBoss.bossOrderTimer -= dt;
    if (activeBoss.bossOrderTimer <= 0) {
      activeBoss.bossOrder = activeBoss.bossOrder === "scatter" ? "wedge" : "scatter";
      activeBoss.bossOrderTimer = 11;
      showBanner(activeBoss.bossOrder === "scatter" ? t.bossScatter : t.bossWedge, 2.2);
      playTone(170, 0.25, "sawtooth", 0.07);
    }
  }

  // Движение мышей, лужи (тушение факела), лёд (занос и столкновения друг с другом)
  for (let i = mice.length - 1; i >= 0; i--) {
    const m = mice[i];

    if (m.stunTimer > 0) {
      m.stunTimer -= dt;
      m.vx *= Math.pow(0.88, dt * 60);
      m.vy *= Math.pow(0.88, dt * 60);
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      continue;
    }

    // Лужа гасит факел мыши-поджигателя
    if (m.hasTorch && isInPuddle(m.x, m.y)) {
      m.hasTorch = false;
      addScore(20);
      spawnBurst(m.x, m.y, "#38bdf8", 10, 90);
      playTone(540, 0.1, "sine", 0.07);
    }

    // Выбор цели: приманка или камин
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

    let angle = Math.atan2(targetY - m.y, targetX - m.x);
    if (m.isFlanker && !targetDecoy) {
      angle += m.flankDir * 0.42;
    }
    if (!m.isBoss && activeBoss) {
      if (activeBoss.bossOrder === "scatter") {
        angle += Math.sin(i * 1.7) * 0.65;
      } else if (activeBoss.bossOrder === "wedge") {
        const toBoss = Math.atan2(activeBoss.y - m.y, activeBoss.x - m.x);
        angle = angle * 0.65 + toBoss * 0.35;
      }
    }

    const mouseIce = isOnIce(m.x, m.y);
    const puddleSlow = isInPuddle(m.x, m.y) ? 0.62 : 1;

    // Замедление о морозную нить между кубами
    let tetherSlow = 1;
    for (const link of tethers) {
      if (distToSegment(m.x, m.y, link.a.x, link.a.y, link.b.x, link.b.y) < m.r + 5) {
        tetherSlow = 0.55;
        break;
      }
    }

    const steer = mouseIce ? 0.025 : 0.18;
    const speedMult = (mouseIce ? 1.52 : 1) * puddleSlow * tetherSlow;

    const targetVx = Math.cos(angle) * m.speed * speedMult;
    const targetVy = Math.sin(angle) * m.speed * speedMult;
    m.vx += (targetVx - m.vx) * steer;
    m.vy += (targetVy - m.vy) * steer;

    const nextX = m.x + m.vx * dt;
    const nextY = m.y + m.vy * dt;

    // Боулинг на льду: если мышь летит по льду и врезается в другую мышь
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
        const dmg = m.isBoss ? 75 : (m.hasTorch ? 44 : 16);
        w.hp -= dmg * dt;
        if (w.hp <= 0) {
          puddles.push({ x: w.x, y: w.y, r: 34, life: CONFIG.snow.puddleLife });
          snowWalls.splice(wIdx, 1);
        }
        break;
      }
    }

    if (!blocked) {
      m.x = nextX;
      m.y = nextY;
    }

    if (targetDecoy && Math.hypot(m.x - targetDecoy.x, m.y - targetDecoy.y) < m.r + targetDecoy.r + 4) {
      targetDecoy.hp -= (m.isBoss ? 40 : 18) * dt;
    }

    if (Math.hypot(m.x - firePit.x, m.y - firePit.y) < m.r + firePit.r) {
      const dmgMult = firePit.smoking ? 1.3 : 1;
      firePit.hp -= (m.isBoss ? 14 : 7) * dmgMult * dt;
      if (firePit.hp <= 0) {
        firePit.hp = 0;
        finishGame(false);
        return;
      }
    }
  }
}

function drawBackground() {
  g.clearRect(0, 0, scene.width, scene.height);

  // Силуэт карагандинского террикона
  g.fillStyle = "rgba(148, 163, 184, 0.25)";
  g.beginPath();
  g.moveTo(40, scene.height);
  g.lineTo(175, scene.height - 145);
  g.lineTo(310, scene.height);
  g.closePath();
  g.fill();

  // Тепло очага
  const grad = g.createRadialGradient(firePit.x, firePit.y, 18, firePit.x, firePit.y, CONFIG.firePit.heatRadius);
  grad.addColorStop(0, firePit.smoking ? "rgba(100, 116, 139, 0.28)" : "rgba(251, 146, 60, 0.26)");
  grad.addColorStop(1, "rgba(251, 146, 60, 0)");
  g.fillStyle = grad;
  g.beginPath();
  g.arc(firePit.x, firePit.y, CONFIG.firePit.heatRadius, 0, Math.PI * 2);
  g.fill();
}

function renderScene() {
  g.save();
  if (shakeTime > 0) {
    const ox = (Math.random() - 0.5) * shakePower * 2;
    const oy = (Math.random() - 0.5) * shakePower * 2;
    g.translate(ox, oy);
  }

  drawBackground();

  // Талые лужи
  for (const p of puddles) {
    g.beginPath();
    g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    g.fillStyle = "rgba(14, 165, 233, 0.32)";
    g.fill();
  }

  // Лёд с трещинами при износе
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

  // Морозные нити между кубами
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

  // Очаг / Камин
  g.beginPath();
  g.arc(firePit.x, firePit.y, firePit.r, 0, Math.PI * 2);
  g.fillStyle = firePit.smoking ? "#64748b" : "#ea580c";
  g.fill();
  g.beginPath();
  g.arc(firePit.x, firePit.y, firePit.r * 0.58, 0, Math.PI * 2);
  g.fillStyle = "#facc15";
  g.fill();

  // Снежные кубы
  for (const w of snowWalls) {
    const ratio = Math.max(0.32, w.hp / w.maxHp);
    const sz = w.size * ratio;
    g.fillStyle = "#ffffff";
    g.strokeStyle = "#64748b";
    g.lineWidth = 2;
    g.fillRect(w.x - sz * 0.5, w.y - sz * 0.5, sz, sz);
    g.strokeRect(w.x - sz * 0.5, w.y - sz * 0.5, sz, sz);
  }

  // Снежные приманки
  for (const d of decoys) {
    g.beginPath();
    g.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    g.fillStyle = "#e0f2fe";
    g.fill();
    g.strokeStyle = "#0284c7";
    g.lineWidth = 2.5;
    g.stroke();
    g.fillStyle = "#dc2626";
    g.fillRect(d.x - 8, d.y - d.r - 4, 16, 5);
  }

  // Бонус чая с баурсаками
  if (teaBonus) {
    g.beginPath();
    g.arc(teaBonus.x, teaBonus.y, teaBonus.r, 0, Math.PI * 2);
    g.fillStyle = "#0284c7";
    g.fill();
    g.fillStyle = "#fde047";
    g.fillRect(teaBonus.x - 6, teaBonus.y - 5, 12, 8);
  }

  // Снежные комы
  for (const sb of snowballs) {
    g.beginPath();
    g.arc(sb.x, sb.y, sb.r, 0, Math.PI * 2);
    g.fillStyle = "#f8fafc";
    g.fill();
    g.strokeStyle = sb.bonusDmg > 0 ? "#f97316" : "#38bdf8";
    g.lineWidth = 2.5;
    g.stroke();
  }

  // Мыши и Мышиный король
  for (const m of mice) {
    g.beginPath();
    g.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    g.fillStyle = m.isBoss ? "#581c87" : (m.isFlanker ? "#334155" : "#475569");
    g.fill();

    if (m.hasTorch) {
      g.beginPath();
      g.arc(m.x + 8, m.y - 8, 5, 0, Math.PI * 2);
      g.fillStyle = "#f97316";
      g.fill();
    }

    if (m.isBoss) {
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

  // Щелкунчик
  g.fillStyle = hero.teaBuff > 0 ? "#0284c7" : "#1e3a8a";
  g.fillRect(hero.x - hero.size * 0.5, hero.y - hero.size * 0.5, hero.size, hero.size);
  g.fillStyle = "#dc2626";
  g.fillRect(hero.x - hero.size * 0.4, hero.y - hero.size * 0.5 - 6, hero.size * 0.8, 6);

  // Частицы
  for (const pt of particles) {
    g.beginPath();
    g.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    g.fillStyle = pt.color;
    g.fill();
  }

  // Метель
  g.fillStyle = "rgba(255, 255, 255, 0.78)";
  for (const sf of snowflakes) {
    g.beginPath();
    g.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2);
    g.fill();
  }

  g.restore();

  // Напряжённая красная рамка при низком HP очага
  if (state === "play" && firePit.hp <= 25) {
    g.strokeStyle = "rgba(239, 68, 68, 0.55)";
    g.lineWidth = 10;
    g.strokeRect(5, 5, scene.width - 10, scene.height - 10);
  }

  const t = TEXTS[currentLang];
  if (state === "play" && wave === 1 && waveTimer < 16) {
    g.fillStyle = "rgba(15, 23, 42, 0.75)";
    g.font = "600 13px sans-serif";
    g.fillText(t.tutHint, hero.x - 140, hero.y + 34);
  }

  g.fillStyle = "rgba(15, 23, 42, 0.84)";
  g.fillRect(14, 14, 620, 36);
  g.fillStyle = "#f8fafc";
  g.font = "700 14px sans-serif";
  const comboStr = combo > 1 ? ` (x${combo})` : "";
  g.fillText(
    `${t.hudHp}: ${Math.ceil(firePit.hp)}%   |   ${t.hudSnow}: ${Math.floor(snowResource)}   |   ${t.hudWave}: ${wave}/3   |   ${t.hudScore}: ${Math.floor(score)}${comboStr}`,
    26,
    37
  );

  if (bannerTimer > 0) {
    g.fillStyle = "#0284c7";
    g.fillRect(scene.width * 0.5 - 190, 62, 380, 30);
    g.fillStyle = "#ffffff";
    g.font = "700 14px sans-serif";
    g.fillText(bannerText, scene.width * 0.5 - 172, 82);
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