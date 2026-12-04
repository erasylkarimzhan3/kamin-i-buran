const Input = {
  pressed: {},
  pointerX: 460,
  pointerY: 0,

  init(canvas, callbacks = {}) {
    window.addEventListener("keydown", (ev) => {
      this.pressed[ev.code] = true;
      if (ev.code === "Space" && callbacks.onSpace) callbacks.onSpace(ev);
      if ((ev.code === "ShiftLeft" || ev.code === "ShiftRight") && callbacks.onDash) callbacks.onDash(ev);
      if (ev.code === "KeyE" && callbacks.onDecoy) callbacks.onDecoy(ev);
    });

    window.addEventListener("keyup", (ev) => {
      this.pressed[ev.code] = false;
    });

    canvas.addEventListener("contextmenu", (ev) => ev.preventDefault());

    canvas.addEventListener("mousemove", (ev) => {
      const pos = this.toCanvasCoords(canvas, ev);
      this.pointerX = pos.x;
      this.pointerY = pos.y;
      if (callbacks.onMove) callbacks.onMove(pos.x, pos.y);
    });

    canvas.addEventListener("mousedown", (ev) => {
      const pos = this.toCanvasCoords(canvas, ev);
      this.pointerX = pos.x;
      this.pointerY = pos.y;
      if (callbacks.onMouseDown) callbacks.onMouseDown(ev.button, pos.x, pos.y);
    });

    canvas.addEventListener("touchstart", (ev) => {
      if (!ev.touches.length) return;
      const pos = this.toCanvasCoords(canvas, ev.touches[0]);
      this.pointerX = pos.x;
      this.pointerY = pos.y;
      if (callbacks.onTouchStart) callbacks.onTouchStart(ev, pos.x, pos.y);
    }, { passive: false });
  },

  toCanvasCoords(canvas, ev) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (ev.clientX - rect.left) * scaleX,
      y: (ev.clientY - rect.top) * scaleY
    };
  },

  getMoveVector() {
    let dx = 0;
    let dy = 0;
    if (this.pressed["KeyW"] || this.pressed["ArrowUp"]) dy -= 1;
    if (this.pressed["KeyS"] || this.pressed["ArrowDown"]) dy += 1;
    if (this.pressed["KeyA"] || this.pressed["ArrowLeft"]) dx -= 1;
    if (this.pressed["KeyD"] || this.pressed["ArrowRight"]) dx += 1;

    if (dx !== 0 && dy !== 0) {
      dx *= Math.SQRT1_2;
      dy *= Math.SQRT1_2;
    }
    return { dx, dy };
  }
};