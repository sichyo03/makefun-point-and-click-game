// main.js — boot, the frame loop, walk-then-act movement, and shot mode.
// In shot mode (?shot=cover&seed=7) the game stages a real reachable
// state, paints it twice, and flags readiness for the screenshot tool.
import { SCENE_H, VIEW_H, VIEW_W, WALK_SPEED } from "./config.js";
import { actOnHotspot, currentLine, newGame, say } from "./state.js";
import { DIALOGUE } from "./story.js";
import { paint } from "./render.js";
import { attachInput } from "./input.js";
import { applyShot } from "./shots.js";
import { blipBell, blipPickup, blipWrong } from "./audio.js";

const canvas = document.getElementById("game");
const statusEl = document.getElementById("status");
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext("2d");

const state = newGame();
const params = new URLSearchParams(window.location.search);
const shotName = params.get("shot");
const shotMode = Boolean(shotName);

function announce() {
  const line = currentLine(state);
  if (statusEl) statusEl.textContent = line ? `${line.speaker}: ${line.line}` : "The Dark Light. Click a hotspot to act.";
}

function stepWalk(dt) {
  if (!state.wren.walking) return;
  const dx = state.wren.targetX - state.wren.x;
  const dy = state.wren.targetY - state.wren.y;
  const dist = Math.hypot(dx, dy);
  const step = WALK_SPEED * dt;
  if (dist <= step || dist < 2) {
    state.wren.x = state.wren.targetX;
    state.wren.y = state.wren.targetY;
    state.wren.walking = false;
    if (state.pending) {
      const result = actOnHotspot(state, state.pending);
      state.pending = null;
      if (result === "take") blipPickup();
      else if (result === "ring") blipBell();
      else if (result === "wrong") blipWrong();
      announce();
    }
  } else {
    state.wren.x += (dx / dist) * step;
    state.wren.y += (dy / dist) * step;
    state.wren.face = dx >= 0 ? 1 : -1;
  }
}

if (shotMode) {
  applyShot(state, shotName);
  paint(ctx, state);
  paint(ctx, state);
  announce();
  window.__shotReady = true;
} else {
  say(state, DIALOGUE.opening);
  attachInput(canvas, state, {
    onStart: () => announce(),
    onRestart: () => { say(state, DIALOGUE.opening); announce(); },
    onDialogue: () => announce(),
    onSelect: () => announce(),
    onHint: () => announce(),
  });
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    stepWalk(dt);
    paint(ctx, state);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  announce();
}
