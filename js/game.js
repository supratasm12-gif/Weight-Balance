/**
 * Working two-platform balance scale with real weight-based tilting physics
 * and interactive drag-and-drop weight blocks.
 */
class Game {
  constructor(responsiveCanvas, ui) {
    this.rc = responsiveCanvas;
    this.ui = ui;
    this.cfg = window.CONFIG;

    this.state = "menu"; // "menu" | "playing" | "paused"
    this.rafId = null;
    this.lastTime = 0;

    this.input = { left: false, right: false };
    this.score = 0;
    this.level = 1;
    this.moves = 0;
    this.timeLeft = 60;
    this.timeLimit = 60;
    this.parMoves = 2;
    this.beamAngle = 0;
    this.beamVelocity = 0;
    this.idleTime = 0;

    this.settings = {
      showGrid: true,
      sensitivity: 1.0,
    };

    // Scale geometry constants
    this.pivotX = this.cfg.VIRTUAL_WIDTH / 2;
    this.pivotY = this.cfg.VIRTUAL_HEIGHT - 252;
    this.armLength = 215;
    this.cableLength = 108;
    this.panWidth = 148;
    this.panHeight = 16;

    // Level target mass (null = any equal non-zero balance)
    this.targetMassEach = null;
    this.hazardTime = 0;

    // Obstacles in the puzzle space
    this.obstacles = [];

    // Draggable weight objects & cached platform totals
    this.weights = [];
    this.particles = [];
    this.leftTotal = 0;
    this.rightTotal = 0;
    this.isBalanced = false;
    this.balanceHoldTime = 0;
    this.balanceHoldRequired = 1.2; // seconds beam must stay level & settled
    this.dragging = null;
    this.dragOffsetX = 0;
    this.dragOffsetY = 0;
    this.hoverZone = null; // "left" | "right" | "rack" | null

    this.initWeights(1);
  }

  initWeights(level = this.level) {
    this.hazardTime = 0;
    this.targetMassEach = null;

    if (level === 5) {
      // Final Challenge (Level 5 - Expert): 8 weights, 3 moving hazards, 9 kg EACH, stricter 2.0s precision hold
      this.targetMassEach = 9;
      this.balanceHoldRequired = 2.0;
      this.obstacles = [
        { type: "barrier", x: 296, y: 112, w: 20, h: 90, moveY: 58, baseY: 130, speed: 2.3 },
        { type: "barrier", x: 648, y: 112, w: 20, h: 90, moveY: -58, baseY: 130, speed: 2.3 },
        { type: "bumper", x: 480, y: 112, r: 22, moveX: 92, baseX: 480, speed: 2.6 },
      ];
      this.weights = [
        { id: 1, mass: 2, shape: "cylinder", size: 42, color: "#f59e0b", rim: "#fde68a", zone: "left" },
        { id: 2, mass: 1, shape: "cube", size: 36, color: "#2dd4bf", rim: "#99f6e4", zone: "left" },
        { id: 3, mass: 5, shape: "anvil", size: 54, color: "#ef4444", rim: "#fca5a5", zone: "right" },
        { id: 4, mass: 2, shape: "cylinder", size: 42, color: "#f59e0b", rim: "#fde68a", zone: "right" },
        { id: 5, mass: 1, shape: "cube", size: 36, color: "#2dd4bf", rim: "#99f6e4", zone: "rack", slot: 0 },
        { id: 6, mass: 3, shape: "hex", size: 46, color: "#0ea5e9", rim: "#7dd3fc", zone: "rack", slot: 1 },
        { id: 7, mass: 4, shape: "kettle", size: 48, color: "#f97316", rim: "#fdba74", zone: "rack", slot: 2 },
        { id: 8, mass: 3, shape: "hex", size: 46, color: "#0ea5e9", rim: "#7dd3fc", zone: "rack", slot: 3 },
      ];
    } else if (level === 4) {
      this.balanceHoldRequired = 1.2;
      // Level 4 (Hard): Dual moving barriers + fast bumper, target 7 kg EACH
      this.targetMassEach = 7;
      this.obstacles = [
        { type: "barrier", x: 298, y: 112, w: 20, h: 86, moveY: 54, baseY: 132, speed: 2.1 },
        { type: "barrier", x: 644, y: 112, w: 20, h: 86, moveY: -54, baseY: 132, speed: 2.1 },
        { type: "bumper", x: 480, y: 108, r: 20, moveX: 88, baseX: 480, speed: 2.3 },
      ];
      this.weights = [
        { id: 1, mass: 3, shape: "hex", size: 46, color: "#0ea5e9", rim: "#7dd3fc", zone: "left" },
        { id: 2, mass: 5, shape: "anvil", size: 54, color: "#ef4444", rim: "#fca5a5", zone: "right" },
        { id: 3, mass: 2, shape: "cylinder", size: 42, color: "#f59e0b", rim: "#fde68a", zone: "rack", slot: 0 },
        { id: 4, mass: 4, shape: "kettle", size: 48, color: "#f97316", rim: "#fdba74", zone: "rack", slot: 1 },
        { id: 5, mass: 2, shape: "cylinder", size: 42, color: "#f59e0b", rim: "#fde68a", zone: "rack", slot: 2 },
        { id: 6, mass: 3, shape: "hex", size: 46, color: "#0ea5e9", rim: "#7dd3fc", zone: "rack", slot: 3 },
      ];
    } else if (level === 3) {
      // Level 3 (Medium): Moving barrier + bumper, target 5 kg EACH
      this.targetMassEach = 5;
      this.obstacles = [
        { type: "barrier", x: 312, y: 118, w: 20, h: 88, moveY: 46, baseY: 130, speed: 1.6 },
        { type: "bumper", x: 644, y: 162, r: 20, moveX: 52, baseX: 640, speed: 1.8 },
      ];
      this.weights = [
        { id: 1, mass: 2, shape: "cylinder", size: 42, color: "#f59e0b", rim: "#fde68a", zone: "left" },
        { id: 2, mass: 4, shape: "kettle", size: 48, color: "#f97316", rim: "#fdba74", zone: "right" },
        { id: 3, mass: 1, shape: "cube", size: 36, color: "#2dd4bf", rim: "#99f6e4", zone: "rack", slot: 0 },
        { id: 4, mass: 3, shape: "hex", size: 46, color: "#0ea5e9", rim: "#7dd3fc", zone: "rack", slot: 1 },
        { id: 5, mass: 1, shape: "cube", size: 36, color: "#2dd4bf", rim: "#99f6e4", zone: "rack", slot: 2 },
      ];
    } else if (level === 2) {
      // Level 2 (Easy): Counterweight puzzle with a gently moving bumper
      this.obstacles = [
        { type: "barrier", x: 312, y: 112, w: 20, h: 94 },
        { type: "bumper", x: 644, y: 162, r: 20, moveY: 36, baseY: 158, speed: 1.4 },
      ];
      this.weights = [
        { id: 1, mass: 1, shape: "cube", size: 36, color: "#2dd4bf", rim: "#99f6e4", zone: "left" },
        { id: 2, mass: 5, shape: "anvil", size: 54, color: "#ef4444", rim: "#fca5a5", zone: "right" },
        { id: 3, mass: 2, shape: "cylinder", size: 42, color: "#f59e0b", rim: "#fde68a", zone: "rack", slot: 0 },
        { id: 4, mass: 2, shape: "cylinder", size: 42, color: "#f59e0b", rim: "#fde68a", zone: "rack", slot: 1 },
        { id: 5, mass: 3, shape: "hex", size: 46, color: "#0ea5e9", rim: "#7dd3fc", zone: "rack", slot: 2 },
      ];
    } else {
      // Level 1: Simple two-step beginner layout with static obstacles
      this.obstacles = [
        { type: "barrier", x: 312, y: 112, w: 20, h: 94 },
        { type: "bumper", x: 644, y: 162, r: 20 },
      ];
      this.weights = [
        { id: 1, mass: 2, shape: "cylinder", size: 42, color: "#f59e0b", rim: "#fde68a", zone: "left" },
        { id: 2, mass: 4, shape: "kettle", size: 48, color: "#f97316", rim: "#fdba74", zone: "right" },
        { id: 3, mass: 2, shape: "cylinder", size: 42, color: "#f59e0b", rim: "#fde68a", zone: "rack", slot: 1 },
        { id: 4, mass: 1, shape: "cube", size: 36, color: "#2dd4bf", rim: "#99f6e4", zone: "rack", slot: 2 },
      ];
    }

    this.beamAngle = 0;
    this.beamVelocity = 0;
    this.balanceHoldTime = 0;
    this.moves = 0;
    this.timeLimit = level === 5 ? 90 : level >= 3 ? 75 : 60;
    this.timeLeft = this.timeLimit;
    this.parMoves = level === 1 ? 1 : level === 2 ? 2 : level === 3 ? 3 : level === 4 ? 4 : 5;
    this.recalculateTotals();
  }

  /**
   * Automatically recalculates total weight on both platforms and balance state.
   */
  recalculateTotals() {
    const wasBalanced = this.isBalanced;
    this.leftTotal = this.getTotalMass("left");
    this.rightTotal = this.getTotalMass("right");
    const equalNonZero = this.leftTotal === this.rightTotal && this.leftTotal > 0;
    const targetMet =
      this.targetMassEach === null ||
      (this.leftTotal === this.targetMassEach && this.rightTotal === this.targetMassEach);
    this.isBalanced = equalNonZero && targetMet;
    if (this.isBalanced && !wasBalanced && this.state === "playing" && window.soundFX) {
      window.soundFX.playBalance();
    }
    if (!this.isBalanced) {
      this.balanceHoldTime = 0;
    }
  }

  startLoop() {
    if (this.rafId !== null) return;
    this.lastTime = performance.now();
    const tick = (now) => {
      const dt = Math.min((now - this.lastTime) / 1000, this.cfg.MAX_DELTA_TIME);
      this.lastTime = now;

      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  startGame(level = this.level) {
    this.level = level;
    this.initWeights(level);
    this.state = "playing";
    this.ui.updateHud(
      this.score,
      (this.beamAngle * 180) / Math.PI,
      this.level,
      this.moves,
      this.timeLeft,
      this.leftTotal,
      this.rightTotal,
      this.isBalanced,
      this.balanceHoldTime / this.balanceHoldRequired
    );
    this.ui.setState("playing");
  }

  togglePause() {
    if (this.state === "playing") {
      this.state = "paused";
      this.ui.setState("paused");
    } else if (this.state === "paused") {
      this.state = "playing";
      this.ui.setState("playing");
    }
  }

  reset() {
    this.score = 0;
    this.level = 1;
    this.input.left = false;
    this.input.right = false;
    this.dragging = null;
    this.hoverZone = null;
    this.initWeights();
    this.state = "menu";
    this.ui.updateHud(this.score, 0, this.level);
    this.ui.setState("menu");
  }

  applySettings(next) {
    this.settings = { ...this.settings, ...next };
  }

  setInput(direction, active) {
    if (direction === "left") this.input.left = active;
    if (direction === "right") this.input.right = active;
  }

  getTotalMass(zone) {
    let sum = 0;
    for (const w of this.weights) {
      if (w.zone === zone && w !== this.dragging) sum += w.mass;
    }
    return sum;
  }

  getPanCenters() {
    const lx = this.pivotX - Math.cos(this.beamAngle) * this.armLength;
    const ly = this.pivotY - Math.sin(this.beamAngle) * this.armLength + this.cableLength;
    const rx = this.pivotX + Math.cos(this.beamAngle) * this.armLength;
    const ry = this.pivotY + Math.sin(this.beamAngle) * this.armLength + this.cableLength;
    return {
      left: { x: lx, y: ly, pinX: lx, pinY: ly - this.cableLength },
      right: { x: rx, y: ry, pinX: rx, pinY: ry - this.cableLength },
    };
  }

  getRackSlotPos(slotIndex) {
    const startX = 295;
    const gap = 124;
    const y = this.cfg.VIRTUAL_HEIGHT - 36;
    return { x: startX + slotIndex * gap, y };
  }

  /**
   * Computes current screen center for every weight based on its zone.
   */
  getWeightPosition(w) {
    if (w === this.dragging) {
      return { x: w.dragX, y: w.dragY };
    }
    if (w.zone === "rack") {
      const slot = this.getRackSlotPos(w.slot ?? 0);
      return { x: slot.x, y: slot.y - w.size / 2 };
    }

    const pans = this.getPanCenters();
    const pan = w.zone === "left" ? pans.left : pans.right;
    const sameZone = this.weights.filter((item) => item.zone === w.zone && item !== this.dragging);
    const idx = sameZone.indexOf(w);
    const totalW = sameZone.reduce((acc, item) => acc + item.size + 6, -6);
    let cursor = pan.x - totalW / 2;
    for (let i = 0; i < idx; i++) {
      cursor += sameZone[i].size + 6;
    }
    return {
      x: cursor + w.size / 2,
      y: pan.y - this.panHeight / 2 - w.size / 2,
    };
  }

  handlePointerDown(vx, vy) {
    if (this.state !== "playing") return false;
    // Generous hit-test from top to bottom for both mouse and touch
    for (let i = this.weights.length - 1; i >= 0; i--) {
      const w = this.weights[i];
      const pos = this.getWeightPosition(w);
      const half = w.size / 2 + 12;
      if (vx >= pos.x - half && vx <= pos.x + half && vy >= pos.y - half && vy <= pos.y + half) {
        this.dragging = w;
        w.dragX = pos.x;
        w.dragY = pos.y;
        w.targetDragX = pos.x;
        w.targetDragY = pos.y;
        this.dragOffsetX = vx - pos.x;
        this.dragOffsetY = vy - pos.y;
        this.updateHoverZone(pos.x, pos.y);
        this.recalculateTotals();
        if (window.soundFX) window.soundFX.playPickup();
        return true;
      }
    }
    return false;
  }

  isPointOverWeight(vx, vy) {
    if (this.state !== "playing") return false;
    for (let i = this.weights.length - 1; i >= 0; i--) {
      const w = this.weights[i];
      const pos = this.getWeightPosition(w);
      const half = w.size / 2 + 10;
      if (vx >= pos.x - half && vx <= pos.x + half && vy >= pos.y - half && vy <= pos.y + half) {
        return true;
      }
    }
    return false;
  }

  updateHoverZone(x, y) {
    const pans = this.getPanCenters();
    const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
    if (dist(x, y, pans.left.x, pans.left.y - 24) < 128) {
      this.hoverZone = "left";
    } else if (dist(x, y, pans.right.x, pans.right.y - 24) < 128) {
      this.hoverZone = "right";
    } else {
      this.hoverZone = "rack";
    }
  }

  handlePointerMove(vx, vy) {
    if (!this.dragging) return;
    const rawX = vx - this.dragOffsetX;
    const rawY = vy - this.dragOffsetY;
    const resolved = this.resolveDragCollisions(this.dragging, rawX, rawY);
    this.dragging.targetDragX = resolved.x;
    this.dragging.targetDragY = resolved.y;
    this.updateHoverZone(resolved.x, resolved.y);
  }

  /**
   * Prevents dragged objects from leaving the game area or passing through
   * solid obstacles (barriers, bumpers) and platform bodies.
   */
  resolveDragCollisions(weight, x, y) {
    const half = weight.size / 2;
    const margin = 20;
    const groundY = this.cfg.VIRTUAL_HEIGHT - 78;

    // 1. Clamp strictly inside the inner workshop boundaries
    x = Math.max(margin + half, Math.min(this.cfg.VIRTUAL_WIDTH - margin - half, x));
    y = Math.max(margin + half, Math.min(groundY - half, y));

    // 2. Resolve collisions against solid obstacles
    for (const obs of this.obstacles) {
      if (obs.type === "barrier") {
        // AABB vs AABB minimum-translation push-out
        const ox = obs.x + obs.w / 2;
        const oy = obs.y + obs.h / 2;
        const dx = x - ox;
        const dy = y - oy;
        const overlapX = obs.w / 2 + half - Math.abs(dx);
        const overlapY = obs.h / 2 + half - Math.abs(dy);

        if (overlapX > 0 && overlapY > 0) {
          if (overlapX < overlapY) {
            x += dx >= 0 ? overlapX : -overlapX;
          } else {
            y += dy >= 0 ? overlapY : -overlapY;
          }
        }
      } else if (obs.type === "bumper") {
        // Circle vs Circle radial push-out
        const dx = x - obs.x;
        const dy = y - obs.y;
        const dist = Math.hypot(dx, dy);
        const minDist = obs.r + half;

        if (dist < minDist) {
          const nx = dist > 0.001 ? dx / dist : 0;
          const ny = dist > 0.001 ? dy / dist : -1;
          x = obs.x + nx * minDist;
          y = obs.y + ny * minDist;
        }
      }
    }

    // 3. Re-clamp after obstacle push-out so object stays inside game bounds
    x = Math.max(margin + half, Math.min(this.cfg.VIRTUAL_WIDTH - margin - half, x));
    y = Math.max(margin + half, Math.min(groundY - half, y));

    return { x, y };
  }

  spawnParticles(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 45 + Math.random() * 95;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 35,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        size: 3 + Math.random() * 3,
        color,
      });
    }
  }

  handlePointerUp() {
    if (!this.dragging) return;
    const w = this.dragging;
    const prevZone = w.zone;
    if (this.hoverZone === "left" || this.hoverZone === "right") {
      w.zone = this.hoverZone;
    } else {
      // Return to first open rack slot (or keep its previous slot)
      const used = new Set(
        this.weights.filter((item) => item !== w && item.zone === "rack").map((item) => item.slot)
      );
      let slot = w.slot ?? 0;
      if (used.has(slot)) {
        for (let s = 0; s < 6; s++) {
          if (!used.has(s)) {
            slot = s;
            break;
          }
        }
      }
      w.zone = "rack";
      w.slot = slot;
    }
    if (w.zone !== prevZone) {
      this.moves += 1;
    }
    this.dragging = null;
    this.hoverZone = null;
    this.recalculateTotals();
    const landedPos = this.getWeightPosition(w);
    this.spawnParticles(landedPos.x, landedPos.y + w.size / 2, w.rim, 8);
    if (window.soundFX) window.soundFX.playDrop();
  }

  update(dt) {
    if (this.state === "menu") {
      this.idleTime += dt;
      this.beamAngle = Math.sin(this.idleTime * 0.9) * 0.055;
      return;
    }
    if (this.state !== "playing") return;

    // Update dynamic moving hazards (active on Levels 2–5)
    this.hazardTime += dt;
    for (const obs of this.obstacles) {
      if (obs.moveY) {
        obs.y = obs.baseY + Math.sin(this.hazardTime * obs.speed) * obs.moveY;
      }
      if (obs.moveX) {
        obs.x = obs.baseX + Math.sin(this.hazardTime * obs.speed) * obs.moveX;
      }
    }

    // Update feedback particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 220 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    // Smoothly interpolate dragged weight toward pointer position
    if (this.dragging) {
      const follow = 1 - Math.exp(-28 * dt);
      this.dragging.dragX += (this.dragging.targetDragX - this.dragging.dragX) * follow;
      this.dragging.dragY += (this.dragging.targetDragY - this.dragging.dragY) * follow;
    }

    const leftMass = this.leftTotal;
    const rightMass = this.rightTotal;
    const diff = rightMass - leftMass;

    // Each 1 kg difference tilts the beam by ~6.5 degrees, clamped to max angle
    const anglePerKg = (6.5 * Math.PI) / 180;
    const dir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    const manualBias = dir * 0.14 * this.settings.sensitivity;

    const targetAngle = Math.max(
      -this.cfg.BEAM_MAX_ANGLE,
      Math.min(this.cfg.BEAM_MAX_ANGLE, diff * anglePerKg + manualBias)
    );

    // Smooth spring-damper physics so the scale visibly tips and settles naturally
    const stiffness = 14.0;
    const damping = 5.2;
    const accel = (targetAngle - this.beamAngle) * stiffness - this.beamVelocity * damping;
    this.beamVelocity += accel * dt;
    this.beamAngle += this.beamVelocity * dt;

    if (this.beamAngle > this.cfg.BEAM_MAX_ANGLE) {
      this.beamAngle = this.cfg.BEAM_MAX_ANGLE;
      this.beamVelocity *= -0.25;
    } else if (this.beamAngle < -this.cfg.BEAM_MAX_ANGLE) {
      this.beamAngle = -this.cfg.BEAM_MAX_ANGLE;
      this.beamVelocity *= -0.25;
    }

    // Countdown timer for time-bonus scoring & lose state
    this.timeLeft = Math.max(0, this.timeLeft - dt);

    const deg = (this.beamAngle * 180) / Math.PI;
    this.ui.updateHud(
      this.score,
      deg,
      this.level,
      this.moves,
      this.timeLeft,
      this.leftTotal,
      this.rightTotal,
      this.isBalanced,
      this.balanceHoldTime / this.balanceHoldRequired
    );

    if (this.timeLeft <= 0) {
      this.dragging = null;
      this.hoverZone = null;
      this.state = "gameover";
      if (window.soundFX) window.soundFX.playGameOver();
      this.ui.setState("gameover", {
        level: this.level,
        leftTotal: this.leftTotal,
        rightTotal: this.rightTotal,
      });
      return;
    }

    // Accurate balance detection: exact mass match, not empty, settled & not dragging
    // Final Level 5 requires tighter angle (±3°) and a longer 2.0s hold
    const angleTolerance = this.level === 5 ? (3 * Math.PI) / 180 : this.cfg.BEAM_SAFE_ANGLE;
    const settledLevel =
      this.isBalanced &&
      !this.dragging &&
      Math.abs(this.beamAngle) <= angleTolerance &&
      Math.abs(this.beamVelocity) < 0.12;

    if (settledLevel) {
      this.balanceHoldTime += dt;
      if (this.balanceHoldTime >= this.balanceHoldRequired) {
        this.balanceHoldTime = this.balanceHoldRequired;

        // Calculate score breakdown: balance + efficiency + remaining time
        const balanceBonus = 100 * this.level;
        const extraMoves = Math.max(0, this.moves - this.parMoves);
        const efficiencyBonus = Math.max(0, 150 - extraMoves * 20);
        const timeBonus = Math.round(this.timeLeft * 5);
        const totalEarned = balanceBonus + efficiencyBonus + timeBonus;
        this.score += totalEarned;

        this.state = "complete";
        this.spawnParticles(this.pivotX, this.pivotY - 24, this.cfg.COLORS.safe, 20);
        this.spawnParticles(this.pivotX, this.pivotY - 24, "#f5b841", 16);
        if (window.soundFX) window.soundFX.playVictory();
        this.ui.updateHud(this.score, deg, this.level, this.moves, this.timeLeft);
        this.ui.setState("complete", {
          level: this.level,
          leftTotal: this.leftTotal,
          rightTotal: this.rightTotal,
          score: this.score,
          balanceBonus,
          efficiencyBonus,
          timeBonus,
          totalEarned,
          moves: this.moves,
          timeLeft: Math.ceil(this.timeLeft),
        });
      }
    } else {
      this.balanceHoldTime = Math.max(0, this.balanceHoldTime - dt * 2.5);
    }
  }

  render() {
    const { ctx, virtualWidth: w, virtualHeight: h } = this.rc;
    const { COLORS } = this.cfg;

    this.rc.beginFrame(COLORS.bgBottom);

    this.drawBackground(ctx, w, h);
    this.drawFloorAndRack(ctx, w, h);
    this.drawObstacles(ctx);
    this.drawScaleProtractor(ctx, this.pivotX, this.pivotY);
    this.drawFulcrum(ctx, this.pivotX, this.pivotY, h - 78);
    this.drawBalanceBeam(ctx, this.pivotX, this.pivotY);
    this.drawScalePans(ctx);
    this.drawWeights(ctx);
    this.drawParticles(ctx);
    this.drawBeginnerGuide(ctx, w);
  }

  drawParticles(ctx) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  /**
   * Level 1 two-step interactive tutorial guiding players to move a weight
   * between platforms and hold the scale balanced.
   */
  drawBeginnerGuide(ctx, w) {
    if (this.state !== "playing") return;

    // Level 5 dual-target challenge banner
    if (this.targetMassEach !== null) {
      const equalOk = this.leftTotal === this.rightTotal && this.leftTotal > 0;
      const massOk =
        this.leftTotal === this.targetMassEach && this.rightTotal === this.targetMassEach;
      const bothOk = equalOk && massOk;
      const bannerY = 44;

      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.strokeStyle = bothOk ? this.cfg.COLORS.safe : this.cfg.COLORS.warn;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(w / 2 - 265, bannerY - 18, 530, 34, 999);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = bothOk ? this.cfg.COLORS.safe : "#fde68a";
      ctx.font = "700 12.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const t1 = equalOk ? "✓ LEFT = RIGHT" : "○ LEFT = RIGHT";
      const t2 = massOk
        ? `✓ ${this.targetMassEach} kg EACH`
        : `○ ${this.targetMassEach} kg EACH`;
      ctx.fillText(`TARGETS:   ${t1}   |   ${t2}   (Watch moving hazards!)`, w / 2, bannerY - 1);
      ctx.restore();
      return;
    }

    if (this.level !== 1) return;

    const stepDone = this.isBalanced;
    const bannerY = 44;
    const bannerText = stepDone
      ? "STEP 2 / 2: Great! Hold still while the scale locks in balance"
      : "STEP 1 / 2: Drag the 2 kg weight from the rack onto the LEFT platform";

    // Top instruction pill
    ctx.save();
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.strokeStyle = stepDone ? this.cfg.COLORS.safe : this.cfg.COLORS.warn;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(w / 2 - 255, bannerY - 18, 510, 34, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = stepDone ? this.cfg.COLORS.safe : "#fde68a";
    ctx.font = "700 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(bannerText, w / 2, bannerY - 1);

    // Subtle pulsing curved arrow during Step 1 when not dragging
    if (!stepDone && !this.dragging) {
      const targetWeight = this.weights.find((item) => item.zone === "rack" && item.mass === 2);
      if (targetWeight) {
        const from = this.getWeightPosition(targetWeight);
        const pans = this.getPanCenters();
        const toX = pans.left.x;
        const toY = pans.left.y - 44;
        const pulse = 0.55 + Math.sin(performance.now() * 0.006) * 0.3;

        ctx.strokeStyle = `rgba(245, 184, 65, ${pulse})`;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y - 30);
        ctx.quadraticCurveTo(from.x - 110, from.y - 120, toX + 26, toY);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.restore();
  }

  drawBackground(ctx, w, h) {
    const { COLORS } = this.cfg;

    const bg = ctx.createRadialGradient(w / 2, h * 0.28, 60, w / 2, h * 0.5, w * 0.72);
    bg.addColorStop(0, COLORS.bgTop);
    bg.addColorStop(1, COLORS.bgBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle overhead spotlight cone on the central scale
    const cone = ctx.createLinearGradient(w / 2, 0, w / 2, h * 0.8);
    cone.addColorStop(0, "rgba(245, 184, 65, 0.08)");
    cone.addColorStop(1, "rgba(245, 184, 65, 0)");
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 120, 0);
    ctx.lineTo(w / 2 + 120, 0);
    ctx.lineTo(w / 2 + 360, h - 78);
    ctx.lineTo(w / 2 - 360, h - 78);
    ctx.closePath();
    ctx.fill();

    if (this.settings.showGrid) {
      const minor = 24;
      ctx.lineWidth = 1;
      ctx.strokeStyle = COLORS.gridMinor;
      ctx.beginPath();
      for (let x = 0; x <= w; x += minor) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y <= h; y += minor) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();

      ctx.strokeStyle = COLORS.gridMajor;
      ctx.beginPath();
      for (let x = 0; x <= w; x += minor * 4) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      for (let y = 0; y <= h; y += minor * 4) {
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(18, 18, w - 36, h - 110);
  }

  drawFloorAndRack(ctx, w, h) {
    const { COLORS } = this.cfg;
    const groundY = h - 78;

    // Workshop floor
    ctx.fillStyle = COLORS.platformBody;
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.fillStyle = COLORS.platformTop;
    ctx.fillRect(0, groundY, w, 8);
    ctx.fillStyle = COLORS.platformEdge;
    ctx.fillRect(0, groundY + 8, w, 2);

    // Weight tray / staging rack label
    ctx.fillStyle = "rgba(148, 163, 184, 0.7)";
    ctx.font = "700 11px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("DRAG WEIGHTS", 46, groundY + 42);
    ctx.fillText("TO BALANCE", 46, groundY + 56);

    // Highlight rack when dragging over it
    if (this.dragging && this.hoverZone === "rack") {
      ctx.strokeStyle = "rgba(245, 184, 65, 0.55)";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.strokeRect(218, groundY + 14, 530, 56);
      ctx.setLineDash([]);
    }
  }

  drawObstacles(ctx) {
    const { COLORS } = this.cfg;
    for (const obs of this.obstacles) {
      if (obs.type === "barrier") {
        ctx.fillStyle = COLORS.shadow;
        ctx.beginPath();
        ctx.roundRect(obs.x + 6, obs.y + 8, obs.w, obs.h, 6);
        ctx.fill();

        const grad = ctx.createLinearGradient(obs.x, 0, obs.x + obs.w, 0);
        grad.addColorStop(0, COLORS.obstacleLight);
        grad.addColorStop(1, COLORS.obstacleDark);
        ctx.fillStyle = grad;
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(obs.x, obs.y, obs.w, obs.h, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = COLORS.obstacleStripe;
        for (let sy = obs.y + 16; sy < obs.y + obs.h - 14; sy += 22) {
          ctx.fillRect(obs.x + 3, sy, obs.w - 6, 7);
        }
      } else if (obs.type === "bumper") {
        ctx.fillStyle = COLORS.shadow;
        ctx.beginPath();
        ctx.arc(obs.x + 5, obs.y + 7, obs.r, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = COLORS.obstacleDark;
        ctx.strokeStyle = COLORS.obstacleStripe;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(obs.x, obs.y, obs.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = COLORS.obstacleLight;
        ctx.beginPath();
        ctx.arc(obs.x, obs.y, obs.r * 0.46, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawScaleProtractor(ctx, px, py) {
    const { COLORS, BEAM_MAX_ANGLE, BEAM_SAFE_ANGLE } = this.cfg;
    const radius = 122;
    const isBalanced = Math.abs(this.beamAngle) <= BEAM_SAFE_ANGLE;

    ctx.save();
    ctx.translate(px, py);

    ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius, -Math.PI / 2 - BEAM_MAX_ANGLE, -Math.PI / 2 + BEAM_MAX_ANGLE);
    ctx.stroke();

    ctx.strokeStyle = isBalanced ? COLORS.safe : "rgba(45, 212, 191, 0.3)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, radius, -Math.PI / 2 - BEAM_SAFE_ANGLE, -Math.PI / 2 + BEAM_SAFE_ANGLE);
    ctx.stroke();

    for (let deg = -30; deg <= 30; deg += 10) {
      const rad = -Math.PI / 2 + (deg * Math.PI) / 180;
      const inner = deg % 15 === 0 ? radius - 14 : radius - 8;
      ctx.strokeStyle = deg === 0 ? COLORS.safe : "rgba(148, 163, 184, 0.45)";
      ctx.lineWidth = deg === 0 ? 2.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
      ctx.lineTo(Math.cos(rad) * (radius + 4), Math.sin(rad) * (radius + 4));
      ctx.stroke();
    }

    const needleRad = -Math.PI / 2 + this.beamAngle;
    ctx.strokeStyle = isBalanced ? COLORS.safe : COLORS.warn;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(needleRad) * (radius - 16), Math.sin(needleRad) * (radius - 16));
    ctx.stroke();

    // Balance status badge
    const holdRatio = Math.min(1, this.balanceHoldTime / this.balanceHoldRequired);
    if (holdRatio > 0 && this.state === "playing") {
      ctx.strokeStyle = COLORS.safe;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 26, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * holdRatio);
      ctx.stroke();
    }

    ctx.fillStyle = isBalanced && this.isBalanced ? COLORS.safe : COLORS.warn;
    ctx.font = "800 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const badgeText =
      this.state === "complete"
        ? "LOCKED & BALANCED"
        : holdRatio > 0
          ? `HOLDING ${Math.round(holdRatio * 100)}%`
          : this.isBalanced
            ? "BALANCED"
            : "UNBALANCED";
    ctx.fillText(badgeText, 0, -radius - 18);

    ctx.restore();
  }

  drawFulcrum(ctx, px, py, groundY) {
    const { COLORS } = this.cfg;

    ctx.fillStyle = COLORS.shadow;
    ctx.beginPath();
    ctx.ellipse(px, groundY + 3, 72, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Central column from base up to pivot
    const colGrad = ctx.createLinearGradient(px - 44, py, px + 44, groundY);
    colGrad.addColorStop(0, COLORS.fulcrumLight);
    colGrad.addColorStop(1, COLORS.fulcrumDark);
    ctx.fillStyle = colGrad;
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - 48, groundY - 12);
    ctx.lineTo(px + 48, groundY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Base plate
    ctx.fillStyle = COLORS.platformTop;
    ctx.strokeStyle = COLORS.platformEdge;
    ctx.beginPath();
    ctx.roundRect(px - 66, groundY - 14, 132, 16, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#cbd5e1";
    for (const bx of [px - 52, px + 52]) {
      ctx.beginPath();
      ctx.arc(bx, groundY - 6, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBalanceBeam(ctx, px, py) {
    const { COLORS, BEAM_HEIGHT } = this.cfg;
    const beamLen = this.armLength * 2 + 34;
    const halfW = beamLen / 2;
    const halfH = BEAM_HEIGHT / 2;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(this.beamAngle);

    ctx.fillStyle = COLORS.shadow;
    ctx.beginPath();
    ctx.roundRect(-halfW + 3, -halfH + 8, beamLen, BEAM_HEIGHT, 6);
    ctx.fill();

    const grad = ctx.createLinearGradient(0, -halfH, 0, halfH);
    grad.addColorStop(0, COLORS.beamTop);
    grad.addColorStop(1, COLORS.beamBottom);
    ctx.fillStyle = grad;
    ctx.strokeStyle = COLORS.beamBorder;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-halfW, -halfH, beamLen, BEAM_HEIGHT, 6);
    ctx.fill();
    ctx.stroke();

    // Pan suspension pins at both ends
    ctx.fillStyle = COLORS.beamCap;
    for (const sx of [-this.armLength, this.armLength]) {
      ctx.beginPath();
      ctx.arc(sx, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.arc(sx, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLORS.beamCap;
    }

    // Center brass pivot hub
    ctx.fillStyle = COLORS.pivotOuter;
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.pivotInner;
    ctx.beginPath();
    ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawScalePans(ctx) {
    const { COLORS } = this.cfg;
    const pans = this.getPanCenters();
    const leftMass = this.leftTotal;
    const rightMass = this.rightTotal;

    const drawPan = (pan, label, mass, isHovered) => {
      const halfW = this.panWidth / 2;
      const halfH = this.panHeight / 2;

      // Suspension cables from beam pin to pan edges
      ctx.strokeStyle = isHovered ? COLORS.safe : "#cbd5e1";
      ctx.lineWidth = isHovered ? 2.5 : 2;
      ctx.beginPath();
      ctx.moveTo(pan.pinX, pan.pinY);
      ctx.lineTo(pan.x - halfW + 10, pan.y - halfH);
      ctx.moveTo(pan.pinX, pan.pinY);
      ctx.lineTo(pan.x + halfW - 10, pan.y - halfH);
      ctx.stroke();

      // Drop zone glow when dragging over this pan
      if (isHovered) {
        ctx.fillStyle = "rgba(45, 212, 191, 0.14)";
        ctx.beginPath();
        ctx.roundRect(pan.x - halfW - 4, pan.y - 84, this.panWidth + 8, 86, 10);
        ctx.fill();
      }

      // Pan shadow
      ctx.fillStyle = COLORS.shadow;
      ctx.beginPath();
      ctx.roundRect(pan.x - halfW + 4, pan.y - halfH + 8, this.panWidth, this.panHeight, 6);
      ctx.fill();

      // Level steel platform pan
      ctx.fillStyle = COLORS.platformBody;
      ctx.strokeStyle = isHovered ? COLORS.safe : "#94a3b8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(pan.x - halfW, pan.y - halfH, this.panWidth, this.panHeight, 6);
      ctx.fill();
      ctx.stroke();

      // Top rim highlight
      ctx.fillStyle = COLORS.platformTop;
      ctx.fillRect(pan.x - halfW + 4, pan.y - halfH + 2, this.panWidth - 8, 5);

      // Weight readout below pan
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(pan.x - 48, pan.y + halfH + 8, 96, 26, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f8fafc";
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`${label}: ${mass}kg`, pan.x, pan.y + halfH + 21);
    };

    drawPan(pans.left, "LEFT", leftMass, this.dragging && this.hoverZone === "left");
    drawPan(pans.right, "RIGHT", rightMass, this.dragging && this.hoverZone === "right");
  }

  drawWeights(ctx) {
    // Draw non-dragged weights first so the dragged object renders on top
    for (const w of this.weights) {
      if (w === this.dragging) continue;
      const pos = this.getWeightPosition(w);
      this.drawWeightBlock(ctx, pos.x, pos.y, w, false);
    }
    if (this.dragging) {
      const w = this.dragging;
      this.drawWeightBlock(ctx, w.dragX, w.dragY, w, true);
    }
  }

  drawWeightBlock(ctx, cx, cy, weight, isDragging) {
    const { size, mass, color, rim, shape = "cube" } = weight;
    const half = size / 2;

    ctx.save();
    if (isDragging) {
      ctx.translate(cx, cy);
      ctx.scale(1.09, 1.09);
      ctx.translate(-cx, -cy);
    }

    const strokeColor = isDragging ? "#ffffff" : rim;
    const strokeW = isDragging ? 2.5 : 2;
    const shadowOffsetX = isDragging ? 6 : 2;
    const shadowOffsetY = isDragging ? 10 : 4;

    const drawShapePath = (ox = 0, oy = 0) => {
      const x = cx + ox;
      const y = cy + oy;
      ctx.beginPath();
      if (shape === "cylinder") {
        // Vertical brass canister / cylinder weight
        ctx.roundRect(x - half * 0.86, y - half, size * 0.86, size, 10);
      } else if (shape === "hex") {
        // Machined hexagonal weight
        const r = half * 1.04;
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i - Math.PI / 6;
          const px = x + Math.cos(a) * r;
          const py = y + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else if (shape === "kettle") {
        // Trapezoidal iron bell weight
        ctx.moveTo(x - half * 0.68, y - half * 0.85);
        ctx.lineTo(x + half * 0.68, y - half * 0.85);
        ctx.lineTo(x + half, y + half);
        ctx.lineTo(x - half, y + half);
        ctx.closePath();
      } else if (shape === "anvil") {
        // Heavy stepped anvil block
        ctx.moveTo(x - half * 0.78, y - half);
        ctx.lineTo(x + half * 0.78, y - half);
        ctx.lineTo(x + half * 0.9, y + half * 0.15);
        ctx.lineTo(x + half, y + half);
        ctx.lineTo(x - half, y + half);
        ctx.lineTo(x - half * 0.9, y + half * 0.15);
        ctx.closePath();
      } else {
        // Light cube weight
        ctx.roundRect(x - half, y - half, size, size, 8);
      }
    };

    // Handle loop on top
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = shape === "anvil" ? 4 : 3;
    ctx.beginPath();
    ctx.arc(cx, cy - half + (shape === "kettle" ? 3 : 0), Math.max(7, size * 0.2), Math.PI, 0);
    ctx.stroke();

    // Contact shadow
    ctx.fillStyle = isDragging ? "rgba(2, 6, 23, 0.52)" : "rgba(2, 6, 23, 0.36)";
    drawShapePath(shadowOffsetX, shadowOffsetY);
    ctx.fill();

    // Main body
    ctx.fillStyle = color;
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = strokeW;
    drawShapePath(0, 0);
    ctx.fill();
    ctx.stroke();

    // Shape-specific surface detail
    if (shape === "cylinder") {
      ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
      ctx.fillRect(cx - half * 0.78, cy - half + 5, size * 0.78, 5);
      ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
      ctx.fillRect(cx - half * 0.78, cy + half - 10, size * 0.78, 5);
    } else if (shape === "anvil") {
      ctx.fillStyle = "rgba(15, 23, 42, 0.4)";
      ctx.beginPath();
      ctx.arc(cx - half * 0.62, cy + half * 0.62, 2.5, 0, Math.PI * 2);
      ctx.arc(cx + half * 0.62, cy + half * 0.62, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
      ctx.beginPath();
      ctx.roundRect(cx - half * 0.62, cy - half * 0.82, size * 0.62, 5, 3);
      ctx.fill();
    }

    // High-contrast weight value pill
    const label = `${mass} kg`;
    ctx.font = `800 ${Math.max(10, Math.round(size * 0.26))}px system-ui, sans-serif`;
    const pillW = Math.max(30, size * 0.76);
    const pillH = Math.max(16, size * 0.36);

    ctx.fillStyle = "rgba(15, 23, 42, 0.82)";
    ctx.beginPath();
    ctx.roundRect(cx - pillW / 2, cy - pillH / 2 + 2, pillW, pillH, 5);
    ctx.fill();

    ctx.fillStyle = "#f8fafc";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, cx, cy + 2.5);

    ctx.restore();
  }
}

window.Game = Game;
