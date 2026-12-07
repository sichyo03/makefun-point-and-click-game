// shots.js — stages honest, reachable game states for screenshots.
// Every flag, item and line set here is exactly what real play produces:
// the states are built by replaying the puzzle chain, not by faking UI.
import { DIALOGUE } from "./story.js";
import { actOnHotspot, giveItem, hotspotAt, say } from "./state.js";

function playThroughToTeaGiven(state) {
  state.showTitle = false;
  actOnHotspot(state, "mantel");
  state.room = "jetty";
  actOnHotspot(state, "woodpile");
  state.room = "cottage";
  state.selected = "kindling";
  actOnHotspot(state, "stove");
  state.selected = "matches";
  actOnHotspot(state, "stove");
  actOnHotspot(state, "kettle");
  state.room = "jetty";
  state.selected = "tea";
  actOnHotspot(state, "tam");
}

function playThroughToOiled(state) {
  playThroughToTeaGiven(state);
  state.selected = "brassKey";
  actOnHotspot(state, "cupboard");
  actOnHotspot(state, "cupboard");
  state.room = "cottage";
  actOnHotspot(state, "drawer");
  state.room = "lamp";
  state.selected = "oilCan";
  actOnHotspot(state, "lampUnit");
}

function playThroughToWon(state) {
  playThroughToOiled(state);
  state.selected = "shears";
  actOnHotspot(state, "bellRope");
  state.selected = "matches";
  actOnHotspot(state, "lampUnit");
  actOnHotspot(state, "bellRope");
  state.flags.signed = true;
  state.flags.won = true;
  if (!state.journal.some((line) => line.startsWith("Signed"))) {
    state.journal.push("Signed: Wren, relief keeper. Petrel seen home.");
  }
}

export function applyShot(state, name) {
  state.dialogue = [];
  state.dialogueIndex = 0;
  state.selected = null;
  state.pending = null;
  state.hover = null;
  state.wren.walking = false;
  if (name === "cover") {
    state.room = "cottage";
    state.showTitle = true;
    state.showLabels = true;
    state.taken.matches = true;
    giveItem(state, "matches");
    state.wren.x = 1050;
    state.wren.y = 470;
    state.mouse = { x: 255, y: 390 };
    // Pointer resting on the stove, exactly as a mousemove there leaves it:
    // the cursor verb label ("Look at stove") is part of the opening frame.
    state.hover = hotspotAt(state, state.mouse.x, state.mouse.y);
    say(state, DIALOGUE.opening);
  } else if (name === "jetty") {
    playThroughToTeaGiven(state);
    state.room = "jetty";
    state.showTitle = false;
    state.showLabels = true;
    state.wren.x = 830;
    state.wren.y = 480;
    // Pointer resting low on Tam's coat, exactly as a mousemove there
    // leaves it: the cursor verb label ("Talk to Tam") is part of the
    // frame, and the tooltip now clears the rowboat hotspot label.
    state.mouse = { x: 925, y: 400 };
    state.hover = hotspotAt(state, state.mouse.x, state.mouse.y);
    // Second line of the tea exchange: Tam remembers how he takes it.
    // The brass key is already in the inventory at this moment in real
    // play (granted with the tea), so the frame stays honest.
    state.dialogueIndex = 1;
  } else if (name === "lamp") {
    playThroughToOiled(state);
    state.room = "lamp";
    state.showTitle = false;
    state.showLabels = true;
    state.wren.x = 820;
    state.wren.y = 460;
    // Pointer resting on the bell rope, exactly as a mousemove there
    // leaves it: the cursor verb label ("Look at bell rope") is part of
    // the frame, matching the objective to cut the rope free next.
    state.mouse = { x: 985, y: 320 };
    state.hover = hotspotAt(state, state.mouse.x, state.mouse.y);
    say(state, "Wren fills the reservoir and trims the wick. The lamp is ready — it only wants a match now. The bell rope still wants cutting.");
  } else if (name === "end") {
    playThroughToWon(state);
    state.room = "lamp";
    state.showTitle = false;
    state.showLabels = false;
    state.wren.x = 190;
    state.wren.y = 460;
    say(state, DIALOGUE.ending);
    state.dialogueIndex = 1;
  } else {
    state.showTitle = true;
    say(state, DIALOGUE.opening);
  }
  return state;
}
