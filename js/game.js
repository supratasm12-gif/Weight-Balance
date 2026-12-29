/**
 * Core game loop, torque physics preview, and physics-puzzle scene renderer.
 * Focuses visually on the weighing scale, platforms, movable weight blocks, and obstacles.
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
    this.beamAngle = -0.05; // slight initial tilt to showcase dynamics
    this.beamVelocity = 0;
    this.idleTime = 0;
    this.settings = {
      showGrid: true,
      sensitivity: 1.0,
    };

    // Movable weight objects placed on the beam (offset in px from pivot)
    this.beamWeights = [
      { offset: -175, size: 46, mass: 3, color: "#0ea5e9", rim: "#7dd3fc" },
      { offset: -95, size: 36, mass: 1, color: "#2dd4bf", rim: "#99f6e4" },
      { offset: 145, size: 52, mass: 4, color: "#f97316", rim: "#fdba74" },
    ];

    // Spare movable weights resting on the staging platforms
    this.stagedWeights = [
      { x: 96, y: 312, size: 40, mass: 2, color: "#f59e0b", rim: "#fde68a" },
      { x: 146, y: 320, size: 32, mass: 1, color: "#2dd4bf", rim: "#99f6e4" },
      { x: 862, y: 306, size: 46, mass: 3, color: "#0ea5e9", rim: "#7dd3fc" },
    ];

    // Obstacles in the puzzle space
    this.obstacles = [
      { type: "barrier", x: 312, y: 120, w: 22, h: 112 },
      { type: "bumper", x: 642, y: 176, r: 22 },
    ];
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
    this.state = "playing";
    this.ui.updateHud(this.score, (this.beamAngle * 180) / Math.PI, this.level);
    this.ui.setState("playing");
  }

  applySettings(next) {
    this.settings = { ...this.settings, ...next };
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
    this.beamAngle = -0.05;
    this.beamVelocity = 0;
    this.input.left = false;
    this.input.right = false;
    this.state = "menu";
    this.ui.updateHud(this.score, (this.beamAngle * 180) / Math.PI, this.level);
    this.ui.setState("menu");
  }

  setInput(direction, active) {
    if (direction === "left") this.input.left = active;
    if (direction === "right") this.input.right = active;
  }

  update(dt) {
    if (this.state === "menu") {
      this.idleTime += dt;
      this.beamAngle = Math.sin(this.idleTime * 0.9) * 0.06;
      return;
    }
    if (this.state !== "playing") return;

    // Net torque from beam weights gives a realistic physics bias
    let torque = 0;
    for (const w of this.beamWeights) {
      torque += (w.offset / 260) * w.mass;
    }

    const dir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    const playerAccel = dir * this.cfg.BEAM_TILT_ACCEL * this.settings.sensitivity;
    const gravityAccel = torque * 0.55 - Math.sin(this.beamAngle) * 1.15;

    this.beamVelocity += (playerAccel + gravityAccel) * dt;
    this.beamVelocity *= Math.pow(0.18, dt); // rotational damping
    this.beamAngle += this.beamVelocity * dt;

    if (this.beamAngle > this.cfg.BEAM_MAX_ANGLE) {
      this.beamAngle = this.cfg.BEAM_MAX_ANGLE;
      this.beamVelocity *= -0.25;
    } else if (this.beamAngle < -this.cfg.BEAM_MAX_ANGLE) {
      this.beamAngle = -this.cfg.BEAM_MAX_ANGLE;
      this.beamVelocity *= -0.25;
    }

    const deg = (this.beamAngle * 180) / Math.PI;
    this.ui.updateHud(this.score, deg, this.level);
  }

  render() {
    const { ctx, virtualWidth: w, virtualHeight: h } = this.rc;
    const { COLORS } = this.cfg;

    this.rc.beginFrame(COLORS.bgBottom);

    this.drawBackground(ctx, w, h);
    this.drawPlatforms(ctx, w, h);
    this.drawObstacles(ctx);
    this.drawScaleProtractor(ctx, w / 2, h - 166);
    this.drawFulcrum(ctx, w / 2, h - 166, h - 68);
    this.drawBalanceBeam(ctx, w / 2, h - 166);
    this.drawStagedWeights(ctx);
  }

  drawBackground(ctx, w, h) {
    const { COLORS } = this.cfg;

    // Soft studio radial gradient
    const bg = ctx.createRadialGradient(w / 2, h * 0.3, 60, w / 2, h * 0.5, w * 0.72);
    bg.addColorStop(0, COLORS.bgTop);
    bg.addColorStop(1, COLORS.bgBottom);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Subtle overhead light cone highlighting the central scale
    const cone = ctx.createLinearGradient(w / 2, 0, w / 2, h * 0.78);
    cone.addColorStop(0, "rgba(245, 184, 65, 0.08)");
    cone.addColorStop(1, "rgba(245, 184, 65, 0)");
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(w / 2 - 110, 0);
    ctx.lineTo(w / 2 + 110, 0);
    ctx.lineTo(w / 2 + 340, h - 68);
    ctx.lineTo(w / 2 - 340, h - 68);
    ctx.closePath();
    ctx.fill();

    // Blueprint grid (minor + major lines)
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

    // Subtle inner workshop frame
    ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(18, 18, w - 36, h - 100);
  }

  drawPlatforms(ctx, w, h) {
    const { COLORS } = this.cfg;
    const groundY = h - 68;

    // Main workshop floor
    ctx.fillStyle = COLORS.platformBody;
    ctx.fillRect(0, groundY, w, h - groundY);
    ctx.fillStyle = COLORS.platformTop;
    ctx.fillRect(0, groundY, w, 8);
    ctx.fillStyle = COLORS.platformEdge;
    ctx.fillRect(0, groundY + 8, w, 2);

    // Left and right elevated staging platforms with support legs
    const drawSidePlatform = (x, y, pw, ph, label) => {
      // Support columns to the floor
      ctx.fillStyle = "#162030";
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1.5;
      for (const lx of [x + 18, x + pw - 30]) {
        ctx.fillRect(lx, y + ph - 2, 12, groundY - (y + ph) + 2);
        ctx.strokeRect(lx, y + ph - 2, 12, groundY - (y + ph) + 2);
      }

      ctx.fillStyle = COLORS.shadow;
      ctx.beginPath();
      ctx.roundRect(x + 6, y + 10, pw, ph, 6);
      ctx.fill();

      ctx.fillStyle = COLORS.platformBody;
      ctx.strokeStyle = COLORS.platformEdge;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(x, y, pw, ph, 6);
      ctx.fill();
      ctx.stroke();

      // Top grip strip
      ctx.fillStyle = COLORS.platformTop;
      ctx.fillRect(x + 2, y + 2, pw - 4, 8);

      // Subtle hazard corner stripes
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 10, y + ph - 9, pw - 20, 5);
      ctx.clip();
      ctx.fillStyle = "rgba(245, 184, 65, 0.35)";
      for (let sx = x; sx < x + pw + 20; sx += 18) {
        ctx.beginPath();
        ctx.moveTo(sx, y + ph - 4);
        ctx.lineTo(sx + 8, y + ph - 4);
        ctx.lineTo(sx + 14, y + ph - 9);
        ctx.lineTo(sx + 6, y + ph - 9);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Platform label
      ctx.fillStyle = "rgba(148, 163, 184, 0.72)";
      ctx.font = "700 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, x + pw / 2, groundY - 14);
    };

    drawSidePlatform(44, 352, 146, 26, "LEFT PLATFORM");
    drawSidePlatform(w - 190, 352, 146, 26, "RIGHT PLATFORM");
  }

  drawObstacles(ctx) {
    const { COLORS } = this.cfg;

    for (const obs of this.obstacles) {
      if (obs.type === "barrier") {
        // Shadow
        ctx.fillStyle = COLORS.shadow;
        ctx.beginPath();
        ctx.roundRect(obs.x + 6, obs.y + 8, obs.w, obs.h, 6);
        ctx.fill();

        // Steel pillar body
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

        // Amber warning stripes
        ctx.fillStyle = COLORS.obstacleStripe;
        for (let sy = obs.y + 18; sy < obs.y + obs.h - 14; sy += 24) {
          ctx.fillRect(obs.x + 3, sy, obs.w - 6, 8);
        }

        // Mounting bolts
        ctx.fillStyle = "#94a3b8";
        ctx.beginPath();
        ctx.arc(obs.x + obs.w / 2, obs.y + 8, 2.5, 0, Math.PI * 2);
        ctx.arc(obs.x + obs.w / 2, obs.y + obs.h - 8, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (obs.type === "bumper") {
        // Shadow
        ctx.fillStyle = COLORS.shadow;
        ctx.beginPath();
        ctx.arc(obs.x + 5, obs.y + 7, obs.r, 0, Math.PI * 2);
        ctx.fill();

        // Outer metallic ring
        ctx.fillStyle = COLORS.obstacleDark;
        ctx.strokeStyle = COLORS.obstacleStripe;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(obs.x, obs.y, obs.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner hub
        ctx.fillStyle = COLORS.obstacleLight;
        ctx.beginPath();
        ctx.arc(obs.x, obs.y, obs.r * 0.48, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(obs.x, obs.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawScaleProtractor(ctx, px, py) {
    const { COLORS, BEAM_MAX_ANGLE, BEAM_SAFE_ANGLE } = this.cfg;
    const radius = 128;
    const isBalanced = Math.abs(this.beamAngle) <= BEAM_SAFE_ANGLE;

    ctx.save();
    ctx.translate(px, py);

    // Outer arc track
    ctx.strokeStyle = "rgba(148, 163, 184, 0.2)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, radius, -Math.PI / 2 - BEAM_MAX_ANGLE, -Math.PI / 2 + BEAM_MAX_ANGLE);
    ctx.stroke();

    // Safe balance zone arc
    ctx.strokeStyle = isBalanced ? COLORS.safe : "rgba(45, 212, 191, 0.35)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, radius, -Math.PI / 2 - BEAM_SAFE_ANGLE, -Math.PI / 2 + BEAM_SAFE_ANGLE);
    ctx.stroke();

    // Degree tick marks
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

    // Active tilt needle
    const needleRad = -Math.PI / 2 + this.beamAngle;
    ctx.strokeStyle = isBalanced ? COLORS.safe : COLORS.warn;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(needleRad) * (radius - 16), Math.sin(needleRad) * (radius - 16));
    ctx.stroke();

    ctx.restore();
  }

  drawFulcrum(ctx, px, py, groundY) {
    const { COLORS } = this.cfg;

    // Ground contact shadow
    ctx.fillStyle = COLORS.shadow;
    ctx.beginPath();
    ctx.ellipse(px, groundY + 4, 68, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base plate
    ctx.fillStyle = COLORS.platformTop;
    ctx.strokeStyle = COLORS.platformEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(px - 62, groundY - 12, 124, 16, 4);
    ctx.fill();
    ctx.stroke();

    // Brushed steel triangular fulcrum
    const grad = ctx.createLinearGradient(px - 44, py, px + 44, groundY);
    grad.addColorStop(0, COLORS.fulcrumLight);
    grad.addColorStop(1, COLORS.fulcrumDark);
    ctx.fillStyle = grad;
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px - 46, groundY - 12);
    ctx.lineTo(px + 46, groundY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Mounting bolts
    ctx.fillStyle = "#cbd5e1";
    for (const bx of [px - 48, px + 48]) {
      ctx.beginPath();
      ctx.arc(bx, groundY - 4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawBalanceBeam(ctx, px, py) {
    const { COLORS, BEAM_WIDTH, BEAM_HEIGHT } = this.cfg;
    const halfW = BEAM_WIDTH / 2;
    const halfH = BEAM_HEIGHT / 2;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(this.beamAngle);

    // Beam drop shadow
    ctx.fillStyle = COLORS.shadow;
    ctx.beginPath();
    ctx.roundRect(-halfW + 4, -halfH + 10, BEAM_WIDTH, BEAM_HEIGHT, 6);
    ctx.fill();

    // Brass beam body
    const grad = ctx.createLinearGradient(0, -halfH, 0, halfH);
    grad.addColorStop(0, COLORS.beamTop);
    grad.addColorStop(1, COLORS.beamBottom);
    ctx.fillStyle = grad;
    ctx.strokeStyle = COLORS.beamBorder;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-halfW, -halfH, BEAM_WIDTH, BEAM_HEIGHT, 6);
    ctx.fill();
    ctx.stroke();

    // Measurement ticks along the beam
    ctx.strokeStyle = "rgba(15, 23, 42, 0.55)";
    ctx.lineWidth = 1.5;
    for (let tx = -220; tx <= 220; tx += 40) {
      if (tx === 0) continue;
      ctx.beginPath();
      ctx.moveTo(tx, -halfH);
      ctx.lineTo(tx, -halfH + 7);
      ctx.stroke();
    }

    // End-cap steel bumpers
    ctx.fillStyle = COLORS.beamCap;
    ctx.beginPath();
    ctx.roundRect(-halfW - 4, -halfH - 5, 14, BEAM_HEIGHT + 10, 4);
    ctx.roundRect(halfW - 10, -halfH - 5, 14, BEAM_HEIGHT + 10, 4);
    ctx.fill();

    // Draw weights resting on the beam
    for (const bw of this.beamWeights) {
      this.drawWeightBlock(ctx, bw.offset, -halfH - bw.size / 2, bw.size, bw.mass, bw.color, bw.rim);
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

  drawStagedWeights(ctx) {
    for (const sw of this.stagedWeights) {
      this.drawWeightBlock(ctx, sw.x, sw.y + sw.size / 2 - sw.size * 0.5, sw.size, sw.mass, sw.color, sw.rim);
    }
  }

  drawWeightBlock(ctx, cx, cy, size, mass, color, rim) {
    const half = size / 2;

    // Top handle loop
    ctx.strokeStyle = rim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy - half, Math.max(6, size * 0.18), Math.PI, 0);
    ctx.stroke();

    // Contact shadow
    ctx.fillStyle = "rgba(2, 6, 23, 0.35)";
    ctx.beginPath();
    ctx.roundRect(cx - half + 2, cy - half + 4, size, size, 8);
    ctx.fill();

    // Block body
    ctx.fillStyle = color;
    ctx.strokeStyle = rim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(cx - half, cy - half, size, size, 8);
    ctx.fill();
    ctx.stroke();

    // Top specular highlight
    ctx.fillStyle = "rgba(255, 255, 255, 0.22)";
    ctx.beginPath();
    ctx.roundRect(cx - half + 4, cy - half + 3, size - 8, 6, 3);
    ctx.fill();

    // Mass label
    ctx.fillStyle = "#0f172a";
    ctx.font = `800 ${Math.max(11, Math.round(size * 0.32))}px system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`${mass}kg`, cx, cy + 2);
  }
}

window.Game = Game;
