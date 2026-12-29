/**
 * Application bootstrap: binds DOM elements, welcome screen modals,
 * settings persistence, keyboard/pointer input, and starts the loop.
 */
document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("game-canvas");
  const frame = document.getElementById("canvas-frame");

  const hudScore = document.getElementById("hud-score");
  const hudTilt = document.getElementById("hud-tilt");
  const hudLevel = document.getElementById("hud-level");
  const statusText = document.getElementById("status-text");

  // Overlays
  const overlayMenu = document.getElementById("overlay-menu");
  const overlayLevels = document.getElementById("overlay-levels");
  const overlayHowto = document.getElementById("overlay-howto");
  const overlaySettings = document.getElementById("overlay-settings");
  const overlayPause = document.getElementById("overlay-pause");
  const overlayComplete = document.getElementById("overlay-complete");
  const completeSummary = document.getElementById("complete-summary");

  // Buttons
  const btnNextLevel = document.getElementById("btn-next-level");
  const btnReplayLevel = document.getElementById("btn-replay-level");
  const btnMenuComplete = document.getElementById("btn-menu-complete");
  const btnStart = document.getElementById("btn-start");
  const btnOpenLevels = document.getElementById("btn-open-levels");
  const btnOpenHowto = document.getElementById("btn-open-howto");
  const btnOpenSettings = document.getElementById("btn-open-settings");
  const btnCloseLevels = document.getElementById("btn-close-levels");
  const btnCloseHowto = document.getElementById("btn-close-howto");
  const btnCloseSettings = document.getElementById("btn-close-settings");

  const btnPause = document.getElementById("btn-pause");
  const btnResume = document.getElementById("btn-resume");
  const btnReset = document.getElementById("btn-reset");
  const btnRestartPause = document.getElementById("btn-restart-pause");
  const btnMenuPause = document.getElementById("btn-menu-pause");
  const btnLeft = document.getElementById("btn-left");
  const btnRight = document.getElementById("btn-right");

  // Settings inputs
  const settingSfx = document.getElementById("setting-sfx");
  const settingMusic = document.getElementById("setting-music");
  const settingGrid = document.getElementById("setting-grid");
  const settingSensitivity = document.getElementById("setting-sensitivity");
  const settingSensitivityVal = document.getElementById("setting-sensitivity-val");

  // Populate Level Selection grid
  const levelGrid = document.getElementById("level-grid");
  const LEVELS = [
    { id: 1, name: "Warm-Up" },
    { id: 2, name: "Counterweight" },
    { id: 3, name: "Twin Masses" },
    { id: 4, name: "Barrier Test" },
    { id: 5, name: "Bumper Drop" },
    { id: 6, name: "Master Scale" },
  ];

  const hideAllOverlays = () => {
    overlayMenu.classList.add("overlay--hidden");
    overlayLevels.classList.add("overlay--hidden");
    overlayHowto.classList.add("overlay--hidden");
    overlaySettings.classList.add("overlay--hidden");
    overlayPause.classList.add("overlay--hidden");
    overlayComplete.classList.add("overlay--hidden");
  };

  const showOverlay = (el) => {
    hideAllOverlays();
    el.classList.remove("overlay--hidden");
  };

  const ui = {
    updateHud(score, tiltDeg, level) {
      hudScore.textContent = String(score);
      hudTilt.textContent = `${tiltDeg.toFixed(1)}°`;
      hudLevel.textContent = String(level);
    },
    setState(state, info) {
      hideAllOverlays();
      if (state === "menu") overlayMenu.classList.remove("overlay--hidden");
      if (state === "paused") overlayPause.classList.remove("overlay--hidden");
      if (state === "complete") {
        overlayComplete.classList.remove("overlay--hidden");
        if (info) {
          completeSummary.textContent = `Level ${info.level} balanced at ${info.leftTotal} kg = ${info.rightTotal} kg. Score: ${info.score}`;
        }
      }
      btnPause.disabled = state === "menu" || state === "complete";
      btnPause.textContent = state === "paused" ? "Resume" : "Pause";
      statusText.textContent =
        state === "playing"
          ? "Playing"
          : state === "paused"
            ? "Paused"
            : state === "complete"
              ? "Balanced!"
              : "Ready";
    },
  };

  const responsiveCanvas = new window.ResponsiveCanvas(
    canvas,
    frame,
    window.CONFIG.VIRTUAL_WIDTH,
    window.CONFIG.VIRTUAL_HEIGHT
  );

  const game = new window.Game(responsiveCanvas, ui);

  // Build level buttons
  LEVELS.forEach((lvl) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "level-card";
    card.innerHTML = `<span class="level-card__num">${lvl.id}</span><span class="level-card__label">${lvl.name}</span>`;
    card.addEventListener("click", () => {
      game.reset();
      game.startGame(lvl.id);
    });
    levelGrid.appendChild(card);
  });

  // Load & sync settings
  const STORAGE_KEY = "weight-balance-settings";
  const loadSettings = () => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
      return {};
    }
  };
  const saved = loadSettings();
  if (typeof saved.sfx === "boolean") settingSfx.checked = saved.sfx;
  if (typeof saved.music === "boolean") settingMusic.checked = saved.music;
  if (typeof saved.showGrid === "boolean") settingGrid.checked = saved.showGrid;
  if (typeof saved.sensitivity === "number") settingSensitivity.value = String(saved.sensitivity);

  const syncSettings = () => {
    const next = {
      sfx: settingSfx.checked,
      music: settingMusic.checked,
      showGrid: settingGrid.checked,
      sensitivity: parseFloat(settingSensitivity.value) || 1.0,
    };
    settingSensitivityVal.textContent = `${next.sensitivity.toFixed(1)}×`;
    game.applySettings(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  settingSfx.addEventListener("change", syncSettings);
  settingMusic.addEventListener("change", syncSettings);
  settingGrid.addEventListener("change", syncSettings);
  settingSensitivity.addEventListener("input", syncSettings);
  syncSettings();

  // Welcome screen & modal navigation
  btnStart.addEventListener("click", () => game.startGame(1));
  btnOpenLevels.addEventListener("click", () => showOverlay(overlayLevels));
  btnOpenHowto.addEventListener("click", () => showOverlay(overlayHowto));
  btnOpenSettings.addEventListener("click", () => showOverlay(overlaySettings));
  btnCloseLevels.addEventListener("click", () => showOverlay(overlayMenu));
  btnCloseHowto.addEventListener("click", () => showOverlay(overlayMenu));
  btnCloseSettings.addEventListener("click", () => showOverlay(overlayMenu));

  // Game & pause controls
  btnPause.addEventListener("click", () => game.togglePause());
  btnResume.addEventListener("click", () => game.togglePause());
  btnReset.addEventListener("click", () => game.reset());
  btnMenuPause.addEventListener("click", () => game.reset());
  btnRestartPause.addEventListener("click", () => {
    const currentLevel = game.level;
    game.reset();
    game.startGame(currentLevel);
  });
  btnNextLevel.addEventListener("click", () => {
    const nextLevel = Math.min(LEVELS.length, game.level + 1);
    game.reset();
    game.startGame(nextLevel);
  });
  btnReplayLevel.addEventListener("click", () => {
    const currentLevel = game.level;
    game.reset();
    game.startGame(currentLevel);
  });
  btnMenuComplete.addEventListener("click", () => game.reset());

  // Keyboard controls
  window.addEventListener("keydown", (e) => {
    if (e.code === "ArrowLeft" || e.code === "KeyA") game.setInput("left", true);
    if (e.code === "ArrowRight" || e.code === "KeyD") game.setInput("right", true);
    if (e.code === "KeyP" || e.code === "Escape") {
      if (game.state === "playing" || game.state === "paused") {
        game.togglePause();
      } else {
        showOverlay(overlayMenu);
      }
    }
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

  // Smooth mouse & touch drag-and-drop controls with pointer capture
  canvas.addEventListener("pointerdown", (e) => {
    if (game.state !== "playing") return;
    const pos = responsiveCanvas.toVirtualCoords(e.clientX, e.clientY);
    const grabbed = game.handlePointerDown(pos.x, pos.y);
    if (grabbed) {
      e.preventDefault();
      if (canvas.setPointerCapture) {
        canvas.setPointerCapture(e.pointerId);
      }
      canvas.style.cursor = "grabbing";
    } else {
      const isLeft = pos.x < window.CONFIG.VIRTUAL_WIDTH / 2;
      game.setInput(isLeft ? "left" : "right", true);
    }
  });

  canvas.addEventListener("pointermove", (e) => {
    const pos = responsiveCanvas.toVirtualCoords(e.clientX, e.clientY);
    if (game.dragging) {
      e.preventDefault();
      game.handlePointerMove(pos.x, pos.y);
    } else {
      canvas.style.cursor = game.isPointOverWeight(pos.x, pos.y) ? "grab" : "default";
    }
  });

  const endPointer = (e) => {
    if (game.dragging && canvas.releasePointerCapture && e && e.pointerId !== undefined) {
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture was already released
      }
    }
    game.handlePointerUp();
    game.setInput("left", false);
    game.setInput("right", false);
    canvas.style.cursor = "default";
  };

  canvas.addEventListener("pointerup", endPointer);
  canvas.addEventListener("pointercancel", endPointer);
  window.addEventListener("pointerup", () => endPointer());

  ui.setState("menu");
  game.startLoop();
});
