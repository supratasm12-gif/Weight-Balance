/**
 * Shared configuration for the Weight Balance physics puzzle.
 * Logical 16:9 canvas coordinates ensure crisp, consistent rendering at any size.
 */
window.CONFIG = Object.freeze({
  VIRTUAL_WIDTH: 960,
  VIRTUAL_HEIGHT: 540,
  MAX_DELTA_TIME: 0.05,

  // Scale beam geometry & physics
  BEAM_WIDTH: 520,
  BEAM_HEIGHT: 20,
  BEAM_MAX_ANGLE: Math.PI / 6, // 30 degrees
  BEAM_TILT_ACCEL: 3.4,
  BEAM_SAFE_ANGLE: (5 * Math.PI) / 180, // 5 degrees

  // Precision workshop / physics puzzle palette
  COLORS: {
    bgTop: "#152032",
    bgBottom: "#0c121d",
    gridMinor: "rgba(148, 163, 184, 0.055)",
    gridMajor: "rgba(148, 163, 184, 0.12)",

    platformTop: "#334155",
    platformBody: "#1e293b",
    platformEdge: "#475569",
    hazard: "#f5b841",

    fulcrumLight: "#64748b",
    fulcrumDark: "#334155",
    pivotOuter: "#f5b841",
    pivotInner: "#0f172a",

    beamTop: "#e2b04a",
    beamBottom: "#b37f20",
    beamBorder: "#f8d57e",
    beamCap: "#475569",

    safe: "#2dd4bf",
    warn: "#f5b841",
    danger: "#f87171",

    obstacleLight: "#475569",
    obstacleDark: "#1e293b",
    obstacleStripe: "#f59e0b",

    shadow: "rgba(2, 6, 23, 0.45)",
    textLight: "#f8fafc",
    textMuted: "#94a3b8",
  },
});
