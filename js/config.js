// всё, что хочется потом подкрутить, лежит тут
export const CONFIG = {
  width: 960,
  height: 540,
  step: 1 / 60,

  hearth: {
    x: 480,
    y: 270,
    radius: 36,
    meltRadius: 160, // докуда достаёт тепло, снег тут будет таять
  },

  player: {
    x: 300,
    y: 400,
    radius: 14,
    speed: 170, // пикселей в секунду
  },
};