const CONFIG = {
  canvas: {
    width: 920,
    height: 540
  },
  firePit: {
    r: 28,
    maxHp: 100,
    heatRadius: 165,
    iceRadius: 130
  },
  hero: {
    size: 24,
    maxHp: 100,
    accel: 680,
    dashSpeed: 540,
    dashCooldown: 1.35,
    invulnDuration: 0.75,
    normalFriction: 0.84,
    iceFriction: 0.95
  },
  snow: {
    startResource: 80,
    maxResource: 160,
    wallCost: 14,
    wallSize: 28,
    wallHp: 90,
    tetherMaxDist: 125,
    ballCost: 10,
    ballSpeed: 410,
    ballStartR: 8,
    ballMaxR: 24,
    ballLife: 1.7,
    decoyCost: 22,
    decoyHp: 110,
    decoyLife: 11,
    iceLife: 14
  },
  timers: {
    foodInterval: 9,
    boostInterval: 14,
    teaEventDuration: 6.5,
    weatherEventDuration: 7.5
  },
  levels: [
    {
      num: 1,
      waves: 2,
      waveDuration: 22,
      spawnInterval: 2.8,
      packSize: 1,
      snowRegen: 13,
      specialChance: 0.15,
      allowedTypes: ["torch"],
      teaInterval: 26,
      weatherInterval: 999,
      hasBoss: false
    },
    {
      num: 2,
      waves: 3,
      waveDuration: 24,
      spawnInterval: 2.5,
      packSize: 2,
      snowRegen: 13.5,
      specialChance: 0.3,
      allowedTypes: ["torch", "jumper"],
      teaInterval: 25,
      weatherInterval: 20,
      hasBoss: false
    },
    {
      num: 3,
      waves: 3,
      waveDuration: 26,
      spawnInterval: 2.2,
      packSize: 2,
      snowRegen: 14,
      specialChance: 0.42,
      allowedTypes: ["torch", "jumper", "drummer"],
      teaInterval: 24,
      weatherInterval: 18,
      hasBoss: false
    },
    {
      num: 4,
      waves: 3,
      waveDuration: 28,
      spawnInterval: 2.0,
      packSize: 3,
      snowRegen: 14.5,
      specialChance: 0.52,
      allowedTypes: ["torch", "jumper", "drummer", "shield"],
      teaInterval: 23,
      weatherInterval: 17,
      hasBoss: false
    },
    {
      num: 5,
      waves: 3,
      waveDuration: 26,
      spawnInterval: 2.1,
      packSize: 3,
      snowRegen: 15,
      specialChance: 0.58,
      allowedTypes: ["torch", "jumper", "drummer", "shield"],
      teaInterval: 22,
      weatherInterval: 16,
      hasBoss: true
    }
  ]
};