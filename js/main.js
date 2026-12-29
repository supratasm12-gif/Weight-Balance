/**
 * Application bootstrap: binds DOM elements, keyboard/pointer input, and starts the loop.
 */
document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("game-canvas");
  const frame = document.getElementById("canvas-frame");

  const hudScore = document.getElementById("hud-score");
  const hudTilt = document.getElementById("hud-tilt");
  const hudLevel = document.getElementById("hud-level");
  const statusText = document.getElementById("status-text");

  const overlayMenu = document.getElementById("overlay-menu");
  const overlayPause = document.getElementById("overlay-pause");

  const btnStart = document.getElementById("btn-start");
  const btnPause = document.getElementById("btn-pause");
  const btnResume = document.getElementById("btn-resume");
  const btnReset = document.getElementById("btn-reset");
  const btnRestartPause = document.getElementById("btn-restart-pause");
  const btnLeft = document.getElementById("btn-left");
  const btnRight = document.getElementById("btn-right");

  const ui = {
    updateHud(score, tiltDeg, level) {
      hudScore.textContent = String(score);
      hudTilt.textContent = `${tiltDeg.toFixed(1)}°`;
      hudLevel.textContent = String(level);
    },
    setState(state) {
      overlayMenu.classList.toggle("overlay--hidden", state !== "menu");
      overlayPause.classList.toggle("overlay--hidden", state !== "paused");
      btnPause.disabled = state === "menu";
      btnPause.textContent = state === "paused" ? "Resume" : "Pause";
      statusText.textContent =
        state === "playing" ? "Playing" : state === "paused" ? "Paused" : "Ready";
    },
  };

  const responsiveCanvas = new window.ResponsiveCanvas(
    canvas,
    frame,
    window.CONFIG.VIRTUAL_WIDTH,
    window.CONFIG.VIRTUAL_HEIGHT
  );

  const game = new window.Game(responsiveCanvas, ui);

  // Button actions
  btnStart.addEventListener("click", () => game.startGame());
  btnPause.addEventListener("click", () => game.togglePause());
  btnResume.addEventListener("click", () => game.togglePause());
  btnReset.addEventListener("click", () => game.reset());
  btnRestartPause.addEventListener("click", () => {
    game.reset();
    game.startGame();
  });

  // Keyboard controls
  window.addEventListener("keydown", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") game.setInput("left", true);
    if (e.code === "ArrowRight" || e.code === "KeyD") game.setInput("right", true);
    if (e.code === "KeyP" || e.code === "Escape") game.togglePause();
  });

  window.addEventListener("keyup", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") game.setInput("left", false);
    if (e.code === "ArrowRight" || e.code === "KeyD") game.setInput("right", false);
  });

  // On-screen button hold controls (mouse + touch)
  const bindHold = (btn, dir) => {
    btn.addEventListener("pointerdown", () => game.setInput(dir, true));
    btn.addEventListener("pointerup", () => game.setInput(dir, false));
    btn.addEventListener("pointerleave", () => game.setInput(dir, false));
    btn.addEventListener("pointercancel", () => game.setInput(dir, false));
  };
  bindHold(btnLeft, "left");
  bindHold(btnRight, "right");

  // Direct canvas pointer control (tap left/right half of the beam)
  canvas.addEventListener("pointerdown", (e) => {
    if (game.state !== "playing") return;
    const pos = responsiveCanvas.toVirtualCoords(e.clientX, e.clientY);
    const isLeft = pos.x < window.CONFIG.VIRTUAL_WIDTH / 2;
    game.setInput(isLeft ? "left" : "right", true);
  });
  window.addEventListener("pointerup", () => {
    game.setInput("left", false);
    game.setInput("right", false);
  });

  ui.setState("menu");
  game.startLoop();
});
