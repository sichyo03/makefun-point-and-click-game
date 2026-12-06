// input.js — mouse and keyboard handling. Translates raw events into
// game intentions: hover a hotspot, walk-then-act, pick an inventory
// object, advance dialogue, hint, labels, journal, restart.
import { INVENTORY_H, SCENE_H, VIEW_H, VIEW_W } from "./config.js";
import { advanceDialogue, hotspotAt, hintFor, newGame, say } from "./state.js";
import { blipClick } from "./audio.js";

export function toLogical(event, canvas) {
  const bounds = canvas.getBoundingClientRect();
  const scaleX = VIEW_W / bounds.width;
  const scaleY = VIEW_H / bounds.height;
  return {
    x: (event.clientX - bounds.left) * scaleX,
    y: (event.clientY - bounds.top) * scaleY,
  };
}

function inventoryIndexAt(state, x, y) {
  const top = VIEW_H - INVENTORY_H;
  if (y < top) return -1;
  const slot = 86;
  const startX = 150;
  for (let i = 0; i < state.inventory.length; i += 1) {
    const sx = startX + i * (slot + 10);
    if (x >= sx && x <= sx + slot && y >= top + 7 && y <= top + INVENTORY_H - 7) return i;
  }
  return -1;
}

export function attachInput(canvas, state, hooks) {
  canvas.addEventListener("pointermove", (event) => {
    const point = toLogical(event, canvas);
    state.mouse = point;
    state.hover = point.y < SCENE_H ? hotspotAt(state, point.x, point.y) : null;
    canvas.style.cursor = state.hover ? "pointer" : "default";
  });

  canvas.addEventListener("pointerdown", (event) => {
    const point = toLogical(event, canvas);
    state.mouse = point;
    if (state.flags.won) {
      const fresh = newGame();
      Object.assign(state, fresh);
      hooks.onRestart();
      return;
    }
    if (state.showTitle) {
      state.showTitle = false;
      hooks.onStart();
      return;
    }
    if (state.showJournal) {
      state.showJournal = false;
      blipClick();
      return;
    }
    if (point.y >= SCENE_H && point.y < SCENE_H + 92 && state.dialogue.length > 0) {
      advanceDialogue(state);
      blipClick();
      hooks.onDialogue();
      return;
    }
    const invIndex = inventoryIndexAt(state, point.x, point.y);
    if (invIndex >= 0) {
      const itemId = state.inventory[invIndex];
      if (itemId === "logbook") {
        state.showJournal = true;
      } else {
        state.selected = state.selected === itemId ? null : itemId;
      }
      blipClick();
      hooks.onSelect(itemId);
      return;
    }
    if (state.dialogue.length > 0 && point.y < SCENE_H) {
      advanceDialogue(state);
      blipClick();
      hooks.onDialogue();
      return;
    }
    if (point.y < SCENE_H) {
      const spot = hotspotAt(state, point.x, point.y);
      if (spot) {
        state.wren.targetX = spot.stand[0];
        state.wren.targetY = spot.stand[1];
        state.wren.walking = true;
        state.pending = spot.id;
        blipClick();
      } else {
        state.wren.targetX = point.x;
        state.wren.targetY = Math.max(360, Math.min(point.y, SCENE_H - 30));
        state.wren.walking = true;
        state.pending = null;
        state.selected = null;
      }
    }
  });

  window.addEventListener("keydown", (event) => {
    if (event.key >= "1" && event.key <= "9") {
      const idx = Number(event.key) - 1;
      const itemId = state.inventory[idx];
      if (itemId) {
        if (itemId === "logbook") state.showJournal = true;
        else state.selected = state.selected === itemId ? null : itemId;
        blipClick();
        hooks.onSelect(itemId);
      }
    } else if (event.key === "h" || event.key === "H") {
      say(state, hintFor(state));
      hooks.onHint();
    } else if (event.key === " ") {
      event.preventDefault();
      state.showLabels = !state.showLabels;
    } else if (event.key === "Escape") {
      if (state.showJournal) state.showJournal = false;
      else state.selected = null;
    } else if (event.key === "Enter" && state.dialogue.length > 0) {
      advanceDialogue(state);
      hooks.onDialogue();
    }
  });
}
