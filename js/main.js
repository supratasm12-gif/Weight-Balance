/**
 * Application bootstrap: binds DOM elements, welcome screen modals,
 * settings persistence, keyboard/pointer input, and starts the loop.
 */
document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("game-canvas");
  const frame = document.getElementById("canvas-frame");

  const hudScore = document.getElementById("hud-score");
  const hudTime = document.getElementById("hud-time");
  const hudLeftWeight = document.getElementById("hud-left-weight");
  const hudRightWeight = document.getElementById("hud-right-weight");
  const hudBalanceStatus = document.getElementById("hud-balance-status");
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
  const overlayLose = document.getElementById("overlay-lose");
  const loseSummary = document.getElementById("lose-summary");

  // Buttons
  const btnNextLevel = document.getElementById("btn-next-level");
  const btnReplayLevel = document.getElementById("btn-replay-level");
  const btnLevelsComplete = document.getElementById("btn-levels-complete");
  const btnMenuComplete = document.getElementById("btn-menu-complete");
  const btnRetryLose = document.getElementById("btn-retry-lose");
  const btnLevelsLose = document.getElementById("btn-levels-lose");
  const btnMenuLose = document.getElementById("btn-menu-lose");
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
  const settingVolume = document.getElementById("setting-volume");
  const settingVolumeVal = document.getElementById("setting-volume-val");
  const settingGrid = document.getElementById("setting-grid");
  const settingSensitivity = document.getElementById("setting-sensitivity");
  const settingSensitivityVal = document.getElementById("setting-sensitivity-val");

  // Populate Level Selection grid (exactly 5 levels with difficulty, lock & completion status)
  const levelGrid = document.getElementById("level-grid");
  const PROGRESS_KEY = "weight-balance-progress";
  const LEVELS = [
    { id: 1, name: "Warm-Up", difficulty: "Easy" },
    { id: 2, name: "Counterweight", difficulty: "Easy" },
    { id: 3, name: "Twin Masses", difficulty: "Medium" },
    { id: 4, name: "Barrier Test", difficulty: "Hard" },
    { id: 5, name: "Master Scale", difficulty: "Expert" },
  ];

  const loadProgress = () => {
    try {
      const parsed = JSON.parse(localStorage.getItem(PROGRESS_KEY));
      if (parsed && Array.isArray(parsed.completed)) {
        return {
          unlockedMax: Math.max(1, Number(parsed.unlockedMax) || 1),
          completed: parsed.completed,
        };
      }
    } catch {
      // Ignore storage errors
    }
    return { unlockedMax: 1, completed: [] };
  };

  const progress = loadProgress();
  const saveProgress = () => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage errors
    }
  };

  const renderLevelGrid = () => {
    levelGrid.innerHTML = "";
    LEVELS.forEach((lvl) => {
      const isCompleted = progress.completed.includes(lvl.id);
      const isUnlocked = lvl.id <= progress.unlockedMax;
      const diffClass = `diff--${lvl.difficulty.toLowerCase()}`;

      const card = document.createElement("button");
      card.type = "button";
      card.className = "level-card";
      if (isCompleted) card.classList.add("level-card--completed");
      if (!isUnlocked) card.classList.add("level-card--locked");
      card.disabled = !isUnlocked;

      const statusLabel = isCompleted ? "✓ Completed" : isUnlocked ? "Unlocked" : "🔒 Locked";
      card.innerHTML = `
        <span class="level-card__num">${isUnlocked ? lvl.id : "🔒"}</span>
        <span class="level-card__label">${lvl.name}</span>
        <span class="level-card__difficulty ${diffClass}">${lvl.difficulty}</span>
        <span class="level-card__status">${statusLabel}</span>
      `;

      if (isUnlocked) {
        card.addEventListener("click", () => {
          game.reset();
          game.startGame(lvl.id);
        });
      }
      levelGrid.appendChild(card);
    });
  };

  const hideAllOverlays = () => {
    overlayMenu.classList.add("overlay--hidden");
    overlayLevels.classList.add("overlay--hidden");
    overlayHowto.classList.add("overlay--hidden");
    overlaySettings.classList.add("overlay--hidden");
    overlayPause.classList.add("overlay--hidden");
    overlayComplete.classList.add("overlay--hidden");
    overlayLose.classList.add("overlay--hidden");
  };

  const showOverlay = (el) => {
    hideAllOverlays();
    el.classList.remove("overlay--hidden");
  };

  const ui = {
    updateHud(
      score,
      tiltDeg,
      level,
      _moves = 0,
      timeLeft = 60,
      leftTotal = 0,
      rightTotal = 0,
      isBalanced = false,
      holdRatio = 0
    ) {
      hudScore.textContent = String(score);
      if (hudTime) {
        const secs = Math.ceil(timeLeft);
        hudTime.textContent = `${secs}s`;
        hudTime.style.color = secs <= 10 ? "#f87171" : "";
      }
      if (hudLeftWeight) hudLeftWeight.textContent = `${leftTotal} kg`;
      if (hudRightWeight) hudRightWeight.textContent = `${rightTotal} kg`;
      if (hudBalanceStatus) {
        if (holdRatio > 0 && isBalanced) {
          hudBalanceStatus.textContent = `Holding ${Math.round(holdRatio * 100)}%`;
          hudBalanceStatus.style.color = "#2dd4bf";
        } else if (isBalanced) {
          hudBalanceStatus.textContent = "Balanced";
          hudBalanceStatus.style.color = "#2dd4bf";
        } else {
          hudBalanceStatus.textContent = "Unbalanced";
          hudBalanceStatus.style.color = "#f5b841";
        }
      }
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
          const isFinal = info.level === LEVELS.length;
          const breakdown = `Balance +${info.balanceBonus}  •  Efficiency +${info.efficiencyBonus} (${info.moves} moves)  •  Time +${info.timeBonus} (${info.timeLeft}s left)`;
          completeSummary.textContent = isFinal
            ? `🏆 Final Challenge Complete! ${info.leftTotal} kg = ${info.rightTotal} kg — ${breakdown} — Total Score: ${info.score}`
            : `Balanced ${info.leftTotal} kg = ${info.rightTotal} kg — ${breakdown} — Total Score: ${info.score}`;
          btnNextLevel.textContent = isFinal ? "Play Level 1" : "Next Level";
          if (!progress.completed.includes(info.level)) {
            progress.completed.push(info.level);
          }
          if (info.level >= progress.unlockedMax && info.level < LEVELS.length) {
            progress.unlockedMax = info.level + 1;
          }
          saveProgress();
          renderLevelGrid();
        }
      }
      if (state === "gameover") {
        overlayLose.classList.remove("overlay--hidden");
        if (info) {
          loseSummary.textContent = `Time expired on Level ${info.level} (LEFT: ${info.leftTotal} kg, RIGHT: ${info.rightTotal} kg).`;
        }
      }
      btnPause.disabled = state === "menu" || state === "complete" || state === "gameover";
      btnPause.textContent = state === "paused" ? "Resume" : "Pause";
      statusText.textContent =
        state === "playing"
          ? "Playing"
          : state === "paused"
            ? "Paused"
            : state === "complete"
              ? "Balanced!"
              : state === "gameover"
                ? "Time's Up!"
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

  // Initial render of the 5 level cards
  renderLevelGrid();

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
  if (typeof saved.volume === "number" && settingVolume) settingVolume.value = String(saved.volume);
  if (typeof saved.showGrid === "boolean") settingGrid.checked = saved.showGrid;
  if (typeof saved.sensitivity === "number") settingSensitivity.value = String(saved.sensitivity);

  const syncSettings = () => {
    const volume = settingVolume ? parseInt(settingVolume.value, 10) : 80;
    const next = {
      sfx: settingSfx.checked,
      music: settingMusic.checked,
      volume: Number.isNaN(volume) ? 80 : volume,
      showGrid: settingGrid.checked,
      sensitivity: parseFloat(settingSensitivity.value) || 1.0,
    };
    if (settingVolumeVal) settingVolumeVal.textContent = `${next.volume}%`;
    settingSensitivityVal.textContent = `${next.sensitivity.toFixed(1)}×`;
    if (window.soundFX) window.soundFX.configure(next);
    game.applySettings(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  settingSfx.addEventListener("change", syncSettings);
  settingMusic.addEventListener("change", syncSettings);
  if (settingVolume) settingVolume.addEventListener("input", syncSettings);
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
    const nextLevel = game.level >= LEVELS.length ? 1 : game.level + 1;
    game.reset();
    game.startGame(nextLevel);
  });
  btnReplayLevel.addEventListener("click", () => {
    const currentLevel = game.level;
    game.reset();
    game.startGame(currentLevel);
  });
  btnLevelsComplete.addEventListener("click", () => {
    renderLevelGrid();
    showOverlay(overlayLevels);
  });
  btnMenuComplete.addEventListener("click", () => game.reset());
  btnRetryLose.addEventListener("click", () => {
    const currentLevel = game.level;
    game.reset();
    game.startGame(currentLevel);
  });
  btnLevelsLose.addEventListener("click", () => {
    renderLevelGrid();
    showOverlay(overlayLevels);
  });
  btnMenuLose.addEventListener("click", () => game.reset());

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

  // Global subtle click SFX for all buttons (respects Sound Effects & Volume settings)
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (btn && !btn.disabled && window.soundFX) {
      window.soundFX.playClick();
    }
  });

  ui.setState("menu");
  game.startLoop();
});
