import { CONFIG } from './config.js';

const canvas = document.getElementById('game');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;
const ctx = canvas.getContext('2d');

function update(dt) {
  // тут пока ничего, дальше добавим Щелкунчика и мышей
}

function drawFloor() {
  ctx.fillStyle = '#1a2038';
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
}

function drawHearth() {
  const h = CONFIG.hearth;

  // свечение вокруг камина
  const glow = ctx.createRadialGradient(h.x, h.y, h.radius * 0.5, h.x, h.y, h.meltRadius);
  glow.addColorStop(0, 'rgba(255, 150, 50, 0.45)');
  glow.addColorStop(1, 'rgba(255, 150, 50, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(h.x, h.y, h.meltRadius, 0, Math.PI * 2);
  ctx.fill();

  // сам камин
  ctx.fillStyle = '#ff7a1a';
  ctx.beginPath();
  ctx.arc(h.x, h.y, h.radius, 0, Math.PI * 2);
  ctx.fill();
}

function render() {
  drawFloor();
  drawHearth();
}

let last = performance.now();
let acc = 0;

function loop(now) {
  // если вкладку свернули, dt будет огромный, так что режем до 0.1с
  acc += Math.min((now - last) / 1000, 0.1);
  last = now;

  while (acc >= CONFIG.step) {
    update(CONFIG.step);
    acc -= CONFIG.step;
  }

  render();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);