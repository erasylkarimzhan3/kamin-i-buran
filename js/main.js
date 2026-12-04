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
  maxHp: CONFIG.firePit.maxHp
};

const hero = {
  x: scene.width * 0.5,
  y: scene.height * 0.5 + 110,
  vx: 0,
  vy: 0,
  size: CONFIG.hero.size,
  accel: CONFIG.hero.accel,
  aimX: scene.width * 0.5,
  aimY: 0
};

let state = "start"; // start | play | end
let snowResource = CONFIG.snow.startResource;
let score = 0;
let wave = 1;
let waveTimer = 0;
let spawnTimer = 0;
let teaTimer = CONFIG.waves.teaInterval;
let bannerText = "";
let bannerTimer = 0;

let snowWalls = [];
let iceZones = [];
let snowballs = [];
let mice = [];
let snowflakes = [];
let teaBonus = null;

for (let i = 0; i < 65; i++) {
  snowflakes.push({
    x: Math.random() * scene.width,
    y: Math.random() * scene.height,
    r: 1.5 + Math.random() * 2.5,
    vx: -25 - Math.random() * 35,
    vy: 35 + Math.random() * 55
  });
}

function buildSnowWall(x, y) {
  if (snowResource < CONFIG.snow.wallCost) return;
  if (Math.hypot(x - firePit.x, y - firePit.y) < firePit.r + 18) return;

  for (const w of snowWalls) {
    if (Math.hypot(x - w.x, y - w.y) < 26) return;
  }

  snowResource -= CONFIG.snow.wallCost;
  snowWalls.push({
    x,
    y,
    size: CONFIG.snow.wallSize,
    hp: CONFIG.snow.wallHp,
    maxHp: CONFIG.snow.wallHp
  });
  playTone(520, 0.08, "triangle", 0.07);
}

function launchSnowball() {
  if (snowResource < CONFIG.snow.ballCost) return;
  const angle = Math.atan2(hero.aimY - hero.y, hero.aimX - hero.x);
  snowResource -= CONFIG.snow.ballCost;
  snowballs.push({
    x: hero.x + Math.cos(angle) * 20,
    y: hero.y + Math.sin(angle) * 20,
    vx: Math.cos(angle) * CONFIG.snow.ballSpeed,
    vy: Math.sin(angle) * CONFIG.snow.ballSpeed,
    r: CONFIG.snow.ballStartR,
    maxR: CONFIG.snow.ballMaxR,
    life: CONFIG.snow.ballLife
  });
  playTone(300, 0.14, "sine", 0.09);
}

Input.init(scene, {
  onSpace: (ev) => {
    if (state === "play") {
      ev.preventDefault();
      launchSnowball();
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

function spawnMouse(isBoss = false) {
  const side = Math.floor(Math.random() * 4);
  let x = 0;
  let y = 0;
  if (side === 0) { x = Math.random() * scene.width; y = -20; }
  if (side === 1) { x = scene.width + 20; y = Math.random() * scene.height; }
  if (side === 2) { x = Math.random() * scene.width; y = scene.height + 20; }
  if (side === 3) { x = -20; y = Math.random() * scene.height; }

  const hasTorch = !isBoss && wave >= 2 && Math.random() < 0.35;
  mice.push({
    x,
    y,
    vx: 0,
    vy: 0,
    r: isBoss ? 28 : 13,
    hp: isBoss ? 220 : (hasTorch ? 35 : 25),
    maxHp: isBoss ? 220 : (hasTorch ? 35 : 25),
    speed: isBoss ? 34 : (hasTorch ? 58 : 52 + wave * 4),
    hasTorch,
    isBoss
  });
}

function resetGame() {
  firePit.hp = firePit.maxHp;
  hero.x = scene.width * 0.5;
  hero.y = scene.height * 0.5 + 110;
  hero.vx = 0;
  hero.vy = 0;
  snowResource = CONFIG.snow.startResource;
  score = 0;
  wave = 1;
  waveTimer = 0;
  spawnTimer = 1.0;
  teaTimer = CONFIG.waves.teaInterval;
  teaBonus = null;
  bannerText = "";
  bannerTimer = 0;

  snowWalls = [];
  iceZones = [
    { x: 250, y: 210, r: 52, life: 999 },
    { x: 670, y: 390, r: 52, life: 999 }
  ];
  snowballs = [];
  mice = [];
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

function update(dt) {
  for (const sf of snowflakes) {
    sf.x += sf.vx * dt;
    sf.y += sf.vy * dt;
    if (sf.x < 0) sf.x = scene.width;
    if (sf.y > scene.height) { sf.y = 0; sf.x = Math.random() * scene.width; }
  }

  if (state !== "play") return;

  snowResource = Math.min(CONFIG.snow.maxResource, snowResource + CONFIG.snow.regenPerSec * dt);
  score += 4 * dt;

  waveTimer += dt;
  if (wave === 1 && waveTimer > CONFIG.waves.wave1Duration) {
    wave = 2;
    waveTimer = 0;
    playTone(580, 0.2, "triangle");
  } else if (wave === 2 && waveTimer > CONFIG.waves.wave2Duration) {
    wave = 3;
    waveTimer = 0;
    spawnMouse(true);
    playTone(220, 0.3, "sawtooth");
  } else if (wave === 3 && waveTimer > CONFIG.waves.wave3Duration && mice.length === 0) {
    finishGame(true);
    return;
  }

  spawnTimer -= dt;
  if (spawnTimer <= 0 && !(wave === 3 && waveTimer > CONFIG.waves.wave3Duration - 5)) {
    spawnMouse(false);
    spawnTimer = Math.max(1.4, 3.6 - wave * 0.65);
  }

  teaTimer -= dt;
  if (teaTimer <= 0 && !teaBonus) {
    teaBonus = {
      x: 140 + Math.random() * (scene.width - 280),
      y: 110 + Math.random() * (scene.height - 220),
      r: 16
    };
    teaTimer = CONFIG.waves.teaInterval;
  }

  if (teaBonus && Math.hypot(hero.x - teaBonus.x, hero.y - teaBonus.y) < hero.size * 0.6 + teaBonus.r) {
    firePit.hp = Math.min(firePit.maxHp, firePit.hp + CONFIG.waves.teaHeal);
    score += 50;
    bannerText = TEXTS[currentLang].teaPickup;
    bannerTimer = 2.5;
    teaBonus = null;
    playTone(740, 0.18, "sine", 0.09);
  }

  if (bannerTimer > 0) bannerTimer -= dt;

  const { dx: ix, dy: iy } = Input.getMoveVector();
  const onIce = isOnIce(hero.x, hero.y);
  const friction = onIce ? CONFIG.hero.iceFriction : CONFIG.hero.normalFriction;
  const accel = onIce ? hero.accel * 0.55 : hero.accel;

  hero.vx = (hero.vx + ix * accel * dt) * Math.pow(friction, dt * 60);
  hero.vy = (hero.vy + iy * accel * dt) * Math.pow(friction, dt * 60);
  hero.x += hero.vx * dt;
  hero.y += hero.vy * dt;

  const pad = hero.size * 0.5;
  hero.x = Math.max(pad, Math.min(scene.width - pad, hero.x));
  hero.y = Math.max(pad, Math.min(scene.height - pad, hero.y));

  for (let i = snowWalls.length - 1; i >= 0; i--) {
    const w = snowWalls[i];
    const dist = Math.hypot(w.x - firePit.x, w.y - firePit.y);
    const heat = Math.max(0, 1 - dist / CONFIG.firePit.heatRadius);
    const meltRate = 4 + heat * 32;
    w.hp -= meltRate * dt;

    if (w.hp <= 0) {
      if (dist < CONFIG.firePit.iceRadius) {
        iceZones.push({ x: w.x, y: w.y, r: 38, life: CONFIG.snow.iceLife });
      }
      snowWalls.splice(i, 1);
    }
  }

  for (let i = iceZones.length - 1; i >= 0; i--) {
    iceZones[i].life -= dt;
    if (iceZones[i].life <= 0) iceZones.splice(i, 1);
  }

  for (let i = snowballs.length - 1; i >= 0; i--) {
    const sb = snowballs[i];
    sb.x += sb.vx * dt;
    sb.y += sb.vy * dt;
    sb.r = Math.min(sb.maxR, sb.r + 9 * dt);
    sb.life -= dt;

    for (let j = mice.length - 1; j >= 0; j--) {
      const m = mice[j];
      if (Math.hypot(sb.x - m.x, sb.y - m.y) < sb.r + m.r) {
        m.hp -= sb.r * 2.4;
        sb.life -= 0.7;
        playTone(210, 0.08, "square", 0.06);
        if (m.hp <= 0) {
          score += m.isBoss ? 300 : 25;
          snowResource = Math.min(CONFIG.snow.maxResource, snowResource + 12);
          mice.splice(j, 1);
        }
      }
    }

    if (sb.life <= 0 || sb.x < -40 || sb.x > scene.width + 40 || sb.y < -40 || sb.y > scene.height + 40) {
      snowballs.splice(i, 1);
    }
  }

  for (let i = mice.length - 1; i >= 0; i--) {
    const m = mice[i];
    const angle = Math.atan2(firePit.y - m.y, firePit.x - m.x);
    const mouseIce = isOnIce(m.x, m.y);
    const steer = mouseIce ? 0.03 : 0.18;

    const targetVx = Math.cos(angle) * m.speed * (mouseIce ? 1.45 : 1);
    const targetVy = Math.sin(angle) * m.speed * (mouseIce ? 1.45 : 1);
    m.vx += (targetVx - m.vx) * steer;
    m.vy += (targetVy - m.vy) * steer;

    let nextX = m.x + m.vx * dt;
    let nextY = m.y + m.vy * dt;

    let blocked = false;
    for (let wIdx = snowWalls.length - 1; wIdx >= 0; wIdx--) {
      const w = snowWalls[wIdx];
      if (Math.hypot(nextX - w.x, nextY - w.y) < m.r + w.size * 0.48) {
        blocked = true;
        const dmg = m.hasTorch ? 42 : 16;
        w.hp -= dmg * dt;
        if (w.hp <= 0) {
          iceZones.push({ x: w.x, y: w.y, r: 36, life: CONFIG.snow.iceLife });
          snowWalls.splice(wIdx, 1);
        }
        break;
      }
    }

    if (!blocked) {
      m.x = nextX;
      m.y = nextY;
    }

    if (Math.hypot(m.x - firePit.x, m.y - firePit.y) < m.r + firePit.r) {
      firePit.hp -= (m.isBoss ? 14 : 7) * dt;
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

  g.fillStyle = "rgba(148, 163, 184, 0.25)";
  g.beginPath();
  g.moveTo(40, scene.height);
  g.lineTo(175, scene.height - 145);
  g.lineTo(310, scene.height);
  g.closePath();
  g.fill();

  const grad = g.createRadialGradient(firePit.x, firePit.y, 20, firePit.x, firePit.y, CONFIG.firePit.heatRadius);
  grad.addColorStop(0, "rgba(251, 146, 60, 0.26)");
  grad.addColorStop(1, "rgba(251, 146, 60, 0)");
  g.fillStyle = grad;
  g.beginPath();
  g.arc(firePit.x, firePit.y, CONFIG.firePit.heatRadius, 0, Math.PI * 2);
  g.fill();
}

function renderScene() {
  drawBackground();

  for (const ice of iceZones) {
    g.beginPath();
    g.arc(ice.x, ice.y, ice.r, 0, Math.PI * 2);
    g.fillStyle = "rgba(125, 211, 252, 0.55)";
    g.fill();
    g.strokeStyle = "rgba(56, 189, 248, 0.8)";
    g.lineWidth = 2;
    g.stroke();
  }

  g.beginPath();
  g.arc(firePit.x, firePit.y, firePit.r, 0, Math.PI * 2);
  g.fillStyle = "#ea580c";
  g.fill();
  g.beginPath();
  g.arc(firePit.x, firePit.y, firePit.r * 0.58, 0, Math.PI * 2);
  g.fillStyle = "#facc15";
  g.fill();

  for (const w of snowWalls) {
    const ratio = Math.max(0.3, w.hp / w.maxHp);
    const sz = w.size * ratio;
    g.fillStyle = "#ffffff";
    g.strokeStyle = "#64748b";
    g.lineWidth = 2;
    g.fillRect(w.x - sz * 0.5, w.y - sz * 0.5, sz, sz);
    g.strokeRect(w.x - sz * 0.5, w.y - sz * 0.5, sz, sz);
  }

  if (teaBonus) {
    g.beginPath();
    g.arc(teaBonus.x, teaBonus.y, teaBonus.r, 0, Math.PI * 2);
    g.fillStyle = "#0284c7";
    g.fill();
    g.fillStyle = "#fde047";
    g.fillRect(teaBonus.x - 6, teaBonus.y - 5, 12, 8);
  }

  for (const sb of snowballs) {
    g.beginPath();
    g.arc(sb.x, sb.y, sb.r, 0, Math.PI * 2);
    g.fillStyle = "#f8fafc";
    g.fill();
    g.strokeStyle = "#38bdf8";
    g.lineWidth = 2;
    g.stroke();
  }

  for (const m of mice) {
    g.beginPath();
    g.arc(m.x, m.y, m.r, 0, Math.PI * 2);
    g.fillStyle = m.isBoss ? "#581c87" : "#475569";
    g.fill();

    if (m.hasTorch) {
      g.beginPath();
      g.arc(m.x + 8, m.y - 8, 5, 0, Math.PI * 2);
      g.fillStyle = "#f97316";
      g.fill();
    }

    if (m.isBoss) {
      g.fillStyle = "#facc15";
      g.fillRect(m.x - 12, m.y - m.r - 8, 24, 6);
    }
  }

  g.fillStyle = "#1e3a8a";
  g.fillRect(hero.x - hero.size * 0.5, hero.y - hero.size * 0.5, hero.size, hero.size);
  g.fillStyle = "#dc2626";
  g.fillRect(hero.x - hero.size * 0.4, hero.y - hero.size * 0.5 - 6, hero.size * 0.8, 6);

  g.fillStyle = "rgba(255, 255, 255, 0.75)";
  for (const sf of snowflakes) {
    g.beginPath();
    g.arc(sf.x, sf.y, sf.r, 0, Math.PI * 2);
    g.fill();
  }

  const t = TEXTS[currentLang];
  if (state === "play" && wave === 1 && waveTimer < 16) {
    g.fillStyle = "rgba(15, 23, 42, 0.72)";
    g.font = "600 13px sans-serif";
    g.fillText(`${t.tutBuild} · ${t.tutRoll}`, hero.x - 75, hero.y + 34);
  }

  g.fillStyle = "rgba(15, 23, 42, 0.82)";
  g.fillRect(14, 14, 520, 36);
  g.fillStyle = "#f8fafc";
  g.font = "700 14px sans-serif";
  g.fillText(
    `${t.hudHp}: ${Math.ceil(firePit.hp)}%   |   ${t.hudSnow}: ${Math.floor(snowResource)}   |   ${t.hudWave}: ${wave}/3   |   ${t.hudScore}: ${Math.floor(score)}`,
    26,
    37
  );

  if (bannerTimer > 0) {
    g.fillStyle = "#0284c7";
    g.fillRect(scene.width * 0.5 - 150, 62, 300, 30);
    g.fillStyle = "#ffffff";
    g.font = "700 14px sans-serif";
    g.fillText(bannerText, scene.width * 0.5 - 125, 82);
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