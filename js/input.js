const Input = (() => {
  const keys = Object.create(null);
  let callbacks = {};

  function clearKeys() {
    for (const k of Object.keys(keys)) {
      keys[k] = false;
    }
  }

  function getCanvasCoords(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / (rect.width || 1);
    const scaleY = canvas.height / (rect.height || 1);
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY
    };
  }

  function init(canvas, cbs = {}) {
    callbacks = cbs;

    window.addEventListener("keydown", (ev) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(ev.code)) {
        ev.preventDefault();
      }
      keys[ev.code] = true;

      if (ev.code === "Space" && typeof callbacks.onSpace === "function") {
        callbacks.onSpace(ev);
      } else if ((ev.code === "ShiftLeft" || ev.code === "ShiftRight") && typeof callbacks.onDash === "function") {
        callbacks.onDash(ev);
      } else if (ev.code === "KeyE" && typeof callbacks.onDecoy === "function") {
        callbacks.onDecoy(ev);
      }
    });

    window.addEventListener("keyup", (ev) => {
      keys[ev.code] = false;
    });

    window.addEventListener("blur", clearKeys);
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) clearKeys();
    });

    canvas.addEventListener("contextmenu", (ev) => {
      ev.preventDefault();
    });

    canvas.addEventListener("mousemove", (ev) => {
      if (typeof callbacks.onMove === "function") {
        const pt = getCanvasCoords(canvas, ev.clientX, ev.clientY);
        callbacks.onMove(pt.x, pt.y);
      }
    });

    canvas.addEventListener("mousedown", (ev) => {
      if (typeof callbacks.onMouseDown === "function") {
        const pt = getCanvasCoords(canvas, ev.clientX, ev.clientY);
        callbacks.onMouseDown(ev.button, pt.x, pt.y);
      }
    });

    canvas.addEventListener("touchstart", (ev) => {
      if (ev.touches.length > 0 && typeof callbacks.onTouchStart === "function") {
        const touch = ev.touches[0];
        const pt = getCanvasCoords(canvas, touch.clientX, touch.clientY);
        callbacks.onTouchStart(ev, pt.x, pt.y);
      }
    }, { passive: false });
  }

  function getMoveVector() {
    let dx = 0;
    let dy = 0;
    if (keys["KeyA"] || keys["ArrowLeft"]) dx -= 1;
    if (keys["KeyD"] || keys["ArrowRight"]) dx += 1;
    if (keys["KeyW"] || keys["ArrowUp"]) dy -= 1;
    if (keys["KeyS"] || keys["ArrowDown"]) dy += 1;

    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2;
      dx *= inv;
      dy *= inv;
    }
    return { dx, dy };
  }

  return {
    init,
    getMoveVector,
    clear: clearKeys
  };
})();