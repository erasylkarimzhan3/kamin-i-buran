const CONFIG = {
  canvas: {
    width: 920,
    height: 600
  },
  firePit: {
    r: 44,
    maxHp: 100,
    heatRadius: 260,
    iceRadius: 240
  },
  hero: {
    size: 26,
    accel: 1450,
    normalFriction: 0.82,
    iceFriction: 0.965
  },
  snow: {
    startResource: 110,
    maxResource: 150,
    regenPerSec: 9,
    wallCost: 15,
    wallSize: 32,
    wallHp: 100,
    ballCost: 25,
    ballSpeed: 260,
    ballStartR: 12,
    ballMaxR: 34,
    ballLife: 2.6,
    iceLife: 18
  },
  waves: {
    wave1Duration: 45,
    wave2Duration: 55,
    wave3Duration: 60,
    teaInterval: 22,
    teaHeal: 25
  }
};

const TEXTS = {
  ru: {
    title: "Камин и Буран",
    easter: "Караганда · Ночь Щелкунчика",
    desc: "Защити очаг Щелкунчика от Мышиного короля: строй стены из снега, катай комы и используй лёд.",
    legMove: "Движение (на льду заносит)",
    legBuild: "ЛКМ: Построить снежную стену (-15 снега)",
    legRoll: "ПКМ / Space: Катить снежный ком (-25 снега)",
    legMelt: "У камина снег тает в лужу → на холоде в лёд",
    play: "Играть",
    restart: "Заново",
    records: "Топ-5 рекордов:",
    win: "Победа! Очаг спасён!",
    lose: "Очаг погас! Мыши прорвались",
    hudHp: "Очаг",
    hudSnow: "Снег",
    hudWave: "Волна",
    hudScore: "Очки",
    tutBuild: "ЛКМ — стена",
    tutRoll: "Space / ПКМ — ком",
    teaPickup: "Чай с баурсаками! +25 Очаг"
  },
  kz: {
    title: "Ошақ пен Боран",
    easter: "Қарағанды · Шерткіш түні",
    desc: "Шерткіштің ошағын Тышқан патшасынан қорға: қардан қабырға тұрғыз, қар кесегін домалат және мұзды пайдалан.",
    legMove: "Қозғалыс (мұзда сырғанайды)",
    legBuild: "СБТ: Қар қабырғасын салу (-15 қар)",
    legRoll: "ОБТ / Space: Қар кесегін домалату (-25 қар)",
    legMelt: "Ошақ жанында қар еріп, суықта мұзға айналады",
    play: "Ойнау",
    restart: "Қайта бастау",
    records: "Үздік 5 рекорд:",
    win: "Жеңіс! Ошақ аман қалды!",
    lose: "Ошақ сөнді! Тышқандар өтіп кетті",
    hudHp: "Ошақ",
    hudSnow: "Қар",
    hudWave: "Толқын",
    hudScore: "Ұпай",
    tutBuild: "СБТ — қабырға",
    tutRoll: "Space / ОБТ — кесек",
    teaPickup: "Бауырсақпен шай! +25 Ошақ"
  },
  en: {
    title: "Hearth & Blizzard",
    easter: "Karaganda · Nutcracker Night",
    desc: "Protect the Nutcracker's hearth from the Mouse King: build snow walls, roll snowballs, and use melting ice.",
    legMove: "Move (slippery on ice)",
    legBuild: "LMB: Build snow wall (-15 snow)",
    legRoll: "RMB / Space: Roll snowball (-25 snow)",
    legMelt: "Snow melts near fire into puddles → freezes into ice",
    play: "Play",
    restart: "Play Again",
    records: "Top 5 Scores:",
    win: "Victory! Hearth Saved!",
    lose: "Hearth Extinguished!",
    hudHp: "Hearth",
    hudSnow: "Snow",
    hudWave: "Wave",
    hudScore: "Score",
    tutBuild: "LMB — Wall",
    tutRoll: "Space / RMB — Snowball",
    teaPickup: "Tea & Baursaks! +25 Hearth"
  }
};