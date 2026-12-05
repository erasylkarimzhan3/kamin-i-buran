const Input = (() => {
  const keys = new Set();
  let callbacks = {};
  let canvasEl = null;

  function clear() {
    keys.clear();
  }

  function getMoveVector() {
    let dx = 0;
    let dy = 0;
    if (keys.has("KeyA") || keys.has("ArrowLeft")) dx -= 1;
    if (keys.has("KeyD") || keys.has("ArrowRight")) dx += 1;
    if (keys.has("KeyW") || keys.has("ArrowUp")) dy -= 1;
    if (keys.has("KeyS") || keys.has("ArrowDown")) dy += 1;

    const len = Math.hypot(dx, dy);
    if (len > 0) {
      dx /= len;
      dy /= len;
    }
    return { dx, dy };
  }

  function getCanvasPos(clientX, clientY) {
    if (!canvasEl) return { x: 0, y: 0 };
    const rect = canvasEl.getBoundingClientRect();
    const scaleX = canvasEl.width / (rect.width || 1);
    const scaleY = canvasEl.height / (rect.height || 1);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  }

  function init(canvas, cbs = {}) {
    canvasEl = canvas;
    callbacks = cbs;

    window.addEventListener("keydown", (ev) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(ev.code)) {
        ev.preventDefault();
      }
      const wasDown = keys.has(ev.code);
      keys.add(ev.code);

      if (!wasDown) {
        if (ev.code === "Space" && typeof callbacks.onSpace === "function") {
          callbacks.onSpace(ev);
        } else if ((ev.code === "ShiftLeft" || ev.code === "ShiftRight") && typeof callbacks.onDash === "function") {
          callbacks.onDash(ev);
        } else if (ev.code === "KeyE" && typeof callbacks.onDecoy === "function") {
          callbacks.onDecoy(ev);
        }
      }
    });

    window.addEventListener("keyup", (ev) => {
      keys.delete(ev.code);
    });

    window.addEventListener("blur", clear);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) clear();
    });

    canvas.addEventListener("mousemove", (ev) => {
      const pos = getCanvasPos(ev.clientX, ev.clientY);
      if (typeof callbacks.onMove === "function") {
        callbacks.onMove(pos.x, pos.y);
      }
    });

    canvas.addEventListener("mousedown", (ev) => {
      const pos = getCanvasPos(ev.clientX, ev.clientY);
      if (typeof callbacks.onMouseDown === "function") {
        callbacks.onMouseDown(ev.button, pos.x, pos.y);
      }
    });

    canvas.addEventListener("contextmenu", (ev) => {
      ev.preventDefault();
    });

    canvas.addEventListener("touchstart", (ev) => {
      if (!ev.touches || ev.touches.length === 0) return;
      const touch = ev.touches[0];
      const pos = getCanvasPos(touch.clientX, touch.clientY);
      if (typeof callbacks.onTouchStart === "function") {
        callbacks.onTouchStart(ev, pos.x, pos.y);
      }
    }, { passive: false });
  }

  return {
    init,
    clear,
    getMoveVector
  };
})();