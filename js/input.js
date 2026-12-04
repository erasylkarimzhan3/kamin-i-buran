import { CONFIG } from './config.js';

const keys = {};
let target = null;
let stick = null;

const canvas = document.getElementById('game');

function toWorld(clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  const scale = Math.min(r.width / CONFIG.width, r.height / CONFIG.height);
  const offsetX = (r.width - CONFIG.width * scale) / 2;
  const offsetY = (r.height - CONFIG.height * scale) / 2;
  return {
    x: (clientX - r.left - offsetX) / scale,
    y: (clientY - r.top - offsetY) / scale,
  };
}

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  target = null;
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'touch') {
    stick = { startX: e.clientX, startY: e.clientY, dx: 0, dy: 0 };
  } else {
    target = toWorld(e.clientX, e.clientY);
  }
});

canvas.addEventListener('pointermove', (e) => {
  if (stick && e.pointerType === 'touch') {
    stick.dx = e.clientX - stick.startX;
    stick.dy = e.clientY - stick.startY;
  }
});

function endTouch() { stick = null; }
canvas.addEventListener('pointerup', endTouch);
canvas.addEventListener('pointercancel', endTouch);

export function getMove(player) {
  let x = 0;
  let y = 0;

  if (keys.KeyA || keys.ArrowLeft) x -= 1;
  if (keys.KeyD || keys.ArrowRight) x += 1;
  if (keys.KeyW || keys.ArrowUp) y -= 1;
  if (keys.KeyS || keys.ArrowDown) y += 1;

  if (stick) {
    const len = Math.hypot(stick.dx, stick.dy);
    if (len > 10) {
      x = stick.dx / len;
      y = stick.dy / len;
    }
  } else if (target && x === 0 && y === 0) {
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 6) {
      target = null;
    } else {
      x = dx / dist;
      y = dy / dist;
    }
  }

  const len = Math.hypot(x, y);
  if (len > 1) { x /= len; y /= len; }

  return { x, y };
}