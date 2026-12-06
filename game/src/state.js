// state.js — game state, puzzle rules, NPC memory, journal and hints.
// Pure logic with no DOM access, so the whole story can be walked
// headlessly in a test. Every action returns dialogue lines to show.
import { DIALOGUE, EXAMINE, HOTSPOTS, JOURNAL_DEEDS, JOURNAL_SEED, ROOMS, WRONG_USE } from "./story.js";

export function newGame() {
  return {
    room: "cottage",
    wren: { x: 640, y: 470, targetX: 640, targetY: 470, walking: false, face: 1 },
    inventory: ["logbook"],
    selected: null,
    flags: {
      stoveKindling: false, stoveLit: false, teaPoured: false, teaGiven: false,
      cupboardOpen: false, lampOiled: false, lampLit: false,
      bellCut: false, bellRung: false, signed: false, won: false,
    },
    taken: { matches: false, kindling: false, shears: false, oilCan: false },
    tamStage: "before",
    journal: [...JOURNAL_SEED],
    dialogue: [],
    dialogueIndex: 0,
    showTitle: true,
    showJournal: false,
    showLabels: false,
    hover: null,
    mouse: { x: 640, y: 300 },
    pending: null,
    message: "",
  };
}

export function hasItem(state, itemId) {
  return state.inventory.includes(itemId);
}

export function giveItem(state, itemId) {
  if (!hasItem(state, itemId)) state.inventory.push(itemId);
}

export function removeItem(state, itemId) {
  state.inventory = state.inventory.filter((id) => id !== itemId);
  if (state.selected === itemId) state.selected = null;
}

export function addJournal(state, key) {
  const entry = JOURNAL_DEEDS[key];
  if (entry && !state.journal.includes(entry)) state.journal.push(entry);
}

export function say(state, lines) {
  state.dialogue = Array.isArray(lines) ? lines : [{ speaker: "Wren", line: lines }];
  state.dialogueIndex = 0;
}

export function currentLine(state) {
  return state.dialogue[state.dialogueIndex] ?? null;
}

export function advanceDialogue(state) {
  if (state.dialogueIndex < state.dialogue.length - 1) {
    state.dialogueIndex += 1;
    return true;
  }
  state.dialogue = [];
  state.dialogueIndex = 0;
  if (state.flags.lampLit && state.flags.bellRung && !state.flags.signed) {
    signLogbook(state);
  }
  return false;
}

export function signLogbook(state) {
  state.flags.signed = true;
  state.flags.won = true;
  addJournal(state, "signed");
}

export function objectiveFor(state) {
  const f = state.flags;
  if (f.won) return "The Petrel is home. The watch is done.";
  if (!f.stoveLit) return "Light the cottage stove.";
  if (!f.teaPoured) return "Boil the kettle and pour tea.";
  if (!f.teaGiven) return "Take the hot tea to Tam on the jetty.";
  if (!f.cupboardOpen) return "Unlock the boathouse cupboard with the brass key.";
  if (!hasItem(state, "oilCan") && !f.lampOiled) return "Take the oil can up to the lamp room.";
  if (!f.lampOiled) return "Fill the lamp with oil.";
  if (!f.bellCut) return "Cut the bell rope free with the shears.";
  if (!f.lampLit) return "Light the lamp with a match.";
  if (!f.bellRung) return "Ring the fog bell.";
  return "Watch for the Petrel.";
}

export function hintFor(state) {
  const f = state.flags;
  if (f.won) return "Wren thinks: done. Lamp lit, bell rung, Petrel home. Time to sign off.";
  if (!state.taken.matches && !hasItem(state, "matches")) return "Wren thinks: matches first — they are on the cottage mantel.";
  if (!state.taken.kindling && !hasItem(state, "kindling") && !f.stoveKindling) return "Wren thinks: the stove wants kindling. There is a dry woodpile by the boathouse.";
  if (!f.stoveKindling) return "Wren thinks: put the kindling in the cottage stove.";
  if (!f.stoveLit) return "Wren thinks: kindling is laid. Strike a match on the stove.";
  if (!f.teaPoured) return "Wren thinks: the kettle is hot. Pour a mug of tea from it.";
  if (!f.teaGiven) return "Wren thinks: Tam is freezing on the jetty. Give him the mug of tea — select it, then click Tam.";
  if (!f.cupboardOpen) return "Wren thinks: the brass key opens the boathouse cupboard. Select the key, then click the cupboard.";
  if (!hasItem(state, "oilCan") && !f.lampOiled) return "Wren thinks: take the oil can from the open cupboard.";
  if (!hasItem(state, "shears")) return "Wren thinks: the bell rope needs cutting. Kitchen shears are in the cottage drawer.";
  if (!f.lampOiled) return "Wren thinks: carry the oil can up to the lamp room and fill the lamp.";
  if (!f.bellCut) return "Wren thinks: cut the nest twine off the bell rope with the shears.";
  if (!f.lampLit) return "Wren thinks: the lamp is oiled. Light it with a match.";
  if (!f.bellRung) return "Wren thinks: the rope is free. Ring the fog bell.";
  return "Wren thinks: watch the window for the Petrel.";
}

function examineLine(state, hotspotId) {
  const f = state.flags;
  switch (hotspotId) {
    case "stove": return f.stoveLit ? EXAMINE.stoveDone : f.stoveKindling ? EXAMINE.stoveKindling : EXAMINE.stoveCold;
    case "mantel": return state.taken.matches ? EXAMINE.mantelEmpty : EXAMINE.mantelMatches;
    case "drawer": return state.taken.shears ? EXAMINE.drawerEmpty : EXAMINE.drawerShears;
    case "kettle": return f.teaPoured ? EXAMINE.kettleEmpty : f.stoveLit ? EXAMINE.kettleHot : EXAMINE.kettleCold;
    case "woodpile": return state.taken.kindling ? EXAMINE.woodpileEmpty : EXAMINE.woodpile;
    case "cupboard": return f.cupboardOpen ? EXAMINE.cupboardOpen : EXAMINE.cupboardLocked;
    case "boat": return EXAMINE.boat;
    case "tam": return EXAMINE.tamCold;
    case "lampUnit": return f.lampLit ? EXAMINE.lampLit : f.lampOiled ? EXAMINE.lampOiled : EXAMINE.lampDry;
    case "bellRope": return f.bellRung ? EXAMINE.bellRung : f.bellCut ? EXAMINE.bellFree : EXAMINE.bellTangled;
    case "windowSea": return f.lampLit ? EXAMINE.windowLit : EXAMINE.windowFog;
    case "oilShelf": return EXAMINE.oilShelf;
    case "logbookDesk": return "The logbook lies open. Click it any time to re-read the watch so far.";
    default: return "Nothing special, but Wren looks anyway. Keepers notice everything.";
  }
}

export function useItemOn(state, itemId, hotspotId) {
  const f = state.flags;
  if (itemId === "kindling" && hotspotId === "stove") {
    if (f.stoveLit) { say(state, "The stove is already lit. More kindling would only smoke the cottage."); return "wrong"; }
    f.stoveKindling = true; removeItem(state, "kindling");
    say(state, "Wren lays the kindling in the stove, neat and dry. Now a match.");
    return "ok";
  }
  if (itemId === "matches" && hotspotId === "stove") {
    if (!f.stoveKindling) { say(state, WRONG_USE.matchesOnStoveNoKindling); return "wrong"; }
    if (f.stoveLit) { say(state, "The stove is already burning. Save the matches for the lamp."); return "wrong"; }
    f.stoveLit = true; addJournal(state, "stoveLit");
    say(state, "The match catches, the kindling takes, and the stove begins to tick with heat. The kettle will boil now.");
    return "ok";
  }
  if (itemId === "tea" && hotspotId === "tam") {
    removeItem(state, "tea"); f.teaGiven = true; state.tamStage = "afterTea";
    giveItem(state, "brassKey"); addJournal(state, "teaGiven");
    say(state, DIALOGUE.tamTea);
    return "ok";
  }
  if (itemId === "brassKey" && hotspotId === "cupboard") {
    if (f.cupboardOpen) { say(state, "The cupboard is already open."); return "wrong"; }
    f.cupboardOpen = true;
    say(state, "The brass key turns with a soft click. Inside: the oil can, right where Tam said. Click the cupboard to take it.");
    return "ok";
  }
  if (itemId === "oilCan" && hotspotId === "lampUnit") {
    if (f.lampLit) { say(state, "The lamp is already lit. Topping it up now would only spill oil."); return "wrong"; }
    if (f.lampOiled) { say(state, "The reservoir is already full. A match is what it wants now."); return "wrong"; }
    f.lampOiled = true; removeItem(state, "oilCan");
    say(state, "Wren fills the reservoir and trims the wick. The lamp is ready — it only wants a match now.");
    return "ok";
  }
  if (itemId === "matches" && hotspotId === "lampUnit") {
    if (!f.lampOiled) { say(state, WRONG_USE.matchesOnDryLamp); return "wrong"; }
    if (f.lampLit) { say(state, "The lamp is already burning bright."); return "wrong"; }
    f.lampLit = true; addJournal(state, "lampLit");
    say(state, "The match touches the wick and the lamp blooms into light. The beam sweeps out across the fog.");
    maybeEnding(state);
    return "ok";
  }
  if (itemId === "shears" && hotspotId === "bellRope") {
    if (f.bellCut) { say(state, "The rope is already cut free. It wants a pull, not more cutting."); return "wrong"; }
    f.bellCut = true;
    say(state, "Snip, snip. The nest twine falls away in a shower of feathers. The bell rope hangs free.");
    return "ok";
  }
  if (itemId === "kindling" && hotspotId === "lampUnit") { say(state, WRONG_USE.kindlingOnLamp); return "wrong"; }
  if (itemId === "tea" && hotspotId === "stove") { say(state, WRONG_USE.teaOnStove); return "wrong"; }
  if (itemId === "shears" && hotspotId === "lampUnit") { say(state, WRONG_USE.shearsOnLamp); return "wrong"; }
  if (itemId === "brassKey" && hotspotId === "stove") { say(state, WRONG_USE.keyOnStove); return "wrong"; }
  if (itemId === "oilCan" && hotspotId === "stove") { say(state, WRONG_USE.oilOnStove); return "wrong"; }
  say(state, WRONG_USE.default);
  return "wrong";
}

function maybeEnding(state) {
  if (state.flags.lampLit && state.flags.bellRung && !state.flags.signed) {
    say(state, DIALOGUE.ending);
  }
}

export function actOnHotspot(state, hotspotId) {
  const f = state.flags;
  const roomHotspots = HOTSPOTS[state.room] ?? [];
  const spot = roomHotspots.find((h) => h.id === hotspotId);
  if (!spot) return "none";
  if (spot.kind === "exit") {
    state.room = spot.to;
    const entry = entryPointFor(spot.to);
    state.wren.x = entry[0]; state.wren.y = entry[1];
    state.wren.targetX = entry[0]; state.wren.targetY = entry[1];
    state.wren.walking = false;
    say(state, `${ROOMS[spot.to].name}. ${objectiveFor(state)}`);
    return "move";
  }
  if (state.selected) {
    const item = state.selected;
    state.selected = null;
    return useItemOn(state, item, hotspotId);
  }
  switch (hotspotId) {
    case "mantel":
      if (!state.taken.matches) {
        state.taken.matches = true; giveItem(state, "matches");
        say(state, "Taken: a box of keeper's matches. Good for a stove, good for a lamp — in that order.");
        return "take";
      }
      break;
    case "woodpile":
      if (!state.taken.kindling) {
        state.taken.kindling = true; giveItem(state, "kindling");
        say(state, "Taken: an armful of dry kindling. The stove will be glad of it.");
        return "take";
      }
      break;
    case "drawer":
      if (!state.taken.shears) {
        state.taken.shears = true; giveItem(state, "shears");
        say(state, "Taken: kitchen shears. Sharp enough for nest twine, Tam said.");
        return "take";
      }
      break;
    case "cupboard":
      if (f.cupboardOpen && !state.taken.oilCan) {
        state.taken.oilCan = true; giveItem(state, "oilCan"); addJournal(state, "oilTaken");
        say(state, "Taken: the oil can, heavy and full. Up the tower with it, then.");
        return "take";
      }
      break;
    case "kettle":
      if (f.stoveLit && !f.teaPoured) {
        f.teaPoured = true; giveItem(state, "tea");
        say(state, "Wren pours a mug of strong tea. Steam curls up. Tam's hands will thank her.");
        return "take";
      }
      break;
    case "logbookDesk":
      state.showJournal = true;
      return "journal";
    case "tam":
      if (state.tamStage === "before") say(state, DIALOGUE.tamBefore);
      else if (state.tamStage === "afterTea" && !f.lampLit) say(state, DIALOGUE.tamAfterKey);
      else say(state, DIALOGUE.tamAfterLit);
      return "talk";
    case "bellRope":
      if (!f.bellCut) { say(state, WRONG_USE.pullBellTangled); return "wrong"; }
      if (!f.bellRung) {
        f.bellRung = true; addJournal(state, "bellRung");
        say(state, "Wren pulls, and the fog bell speaks — one deep note rolling out over the water. Somewhere, the Petrel will hear that.");
        maybeEnding(state);
        return "ring";
      }
      break;
    default:
      break;
  }
  say(state, examineLine(state, hotspotId));
  return "examine";
}

function entryPointFor(roomId) {
  if (roomId === "cottage") return [1080, 470];
  if (roomId === "jetty") return [200, 480];
  return [1100, 460];
}

export function hotspotAt(state, x, y) {
  const list = HOTSPOTS[state.room] ?? [];
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const h = list[i];
    const [hx, hy, hw, hh] = h.rect;
    if (x >= hx && x <= hx + hw && y >= hy && y <= hy + hh) return h;
  }
  return null;
}

export function visibleHotspots(state) {
  return HOTSPOTS[state.room] ?? [];
}
