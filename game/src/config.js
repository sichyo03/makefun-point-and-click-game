// config.js — fixed layout numbers, palette, timing and help text.
// Every other module reads sizes and colours from here so the whole
// game stays on one 1280x720 logical canvas with no magic numbers.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const SCENE_H = 556;
export const DIALOGUE_H = 92;
export const INVENTORY_H = 72;
export const WALK_SPEED = 520;
export const TITLE = "The Dark Light";
export const SUBTITLE = "A Lighthouse Errand";

export const PALETTE = {
  skyTop: "#1b2a4a",
  skyMid: "#3a4a6b",
  dusk: "#c97b4a",
  sea: "#1e3a52",
  seaLight: "#2e5a7a",
  wood: "#5a3d24",
  woodLight: "#7a5636",
  stone: "#6b7280",
  stoneDark: "#4b5563",
  brass: "#c9a227",
  lampGlow: "#ffe08a",
  paper: "#f2e8cf",
  ink: "#1a1a2e",
  cream: "#f7f0dc",
  panel: "#141c33",
  panelEdge: "#3a4a6b",
  accent: "#ffb347",
  good: "#7fd08a",
};

export const HOW_TO_PLAY = [
  "Move the pointer — the label tells you what will answer.",
  "Click a hotspot: Wren walks there, then acts at once.",
  "Click an inventory object, then a hotspot, to use it.",
  "Click dialogue to move on. Keys 1-9 pick an object.",
  "H: Wren thinks aloud. Space: show hotspot labels.",
  "Esc: put an object down, or close the logbook.",
];

export const FONT = {
  title: "bold 44px Georgia, serif",
  subtitle: "italic 20px Georgia, serif",
  room: "bold 20px Georgia, serif",
  objective: "15px Georgia, serif",
  dialogueName: "bold 17px Georgia, serif",
  dialogue: "19px Georgia, serif",
  verb: "bold 16px Georgia, serif",
  label: "bold 15px Georgia, serif",
  item: "13px Georgia, serif",
  small: "13px Georgia, serif",
  journal: "16px Georgia, serif",
  endTitle: "bold 36px Georgia, serif",
};
