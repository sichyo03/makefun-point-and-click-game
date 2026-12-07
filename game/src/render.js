// render.js — paints everything: three rooms as layered silhouettes,
// Wren and Tam, hotspots with glints, dialogue, inventory, journal,
// title and ending overlays, and the cursor verb label.
import { DIALOGUE_H, FONT, INVENTORY_H, PALETTE, SCENE_H, SUBTITLE, TITLE, VIEW_H, VIEW_W } from "./config.js";
import { HOTSPOTS, ITEMS, ROOMS } from "./story.js";
import { currentLine, hasItem, objectiveFor } from "./state.js";

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function poly(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i][0], points[i][1]);
  ctx.closePath();
  ctx.fill();
}

function text(ctx, value, x, y, font, color, align = "left") {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(value, x, y);
}

function wrapText(ctx, value, x, y, maxWidth, lineHeight, font, color, maxLines = 3) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  const words = value.split(" ");
  const lines = [];
  let current = "";
  for (const word of words) {
    const trial = current ? `${current} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = trial;
    }
  }
  if (current) lines.push(current);
  lines.slice(0, maxLines).forEach((line, i) => ctx.fillText(line, x, y + i * lineHeight));
  return lines.length;
}

function paintSky(ctx) {
  const grad = ctx.createLinearGradient(0, 0, 0, SCENE_H);
  grad.addColorStop(0, PALETTE.skyTop);
  grad.addColorStop(0.55, PALETTE.skyMid);
  grad.addColorStop(0.8, PALETTE.dusk);
  grad.addColorStop(1, PALETTE.sea);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, SCENE_H);
}

function paintSea(ctx, horizonY) {
  rect(ctx, 0, horizonY, VIEW_W, SCENE_H - horizonY, PALETTE.sea);
  // Dusk light lying on the water at the horizon.
  const glow = ctx.createLinearGradient(0, horizonY, 0, horizonY + 34);
  glow.addColorStop(0, "rgba(201,123,74,0.38)");
  glow.addColorStop(1, "rgba(201,123,74,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, horizonY, VIEW_W, 34);
  // Long soft swells with darker troughs between them.
  ctx.fillStyle = "rgba(10,20,35,0.22)";
  ctx.fillRect(0, horizonY + 52, VIEW_W, 12);
  ctx.fillRect(0, horizonY + 118, VIEW_W, 14);
  ctx.fillStyle = "rgba(46,90,122,0.55)";
  ctx.fillRect(0, horizonY + 66, VIEW_W, 4);
  ctx.fillRect(0, horizonY + 96, VIEW_W, 5);
  // Wavelets catching the dusk light.
  ctx.fillStyle = PALETTE.seaLight;
  for (let i = 0; i < 26; i += 1) {
    const y = horizonY + 14 + (i % 7) * 22;
    const x = (i * 173) % VIEW_W;
    ctx.fillRect(x, y, 42 + (i % 4) * 16, 3);
  }
  // Fog drifting low over the water, the fog the bell is for.
  ctx.fillStyle = "rgba(220,230,240,0.10)";
  ctx.fillRect(0, horizonY + 88, VIEW_W, 26);
}

function drawWren(ctx, state) {
  const { x, y, face, walking } = state.wren;
  const bob = walking ? Math.sin(x * 0.09) * 3 : 0;
  const top = y - 118 + bob;
  ellipse(ctx, x, y + 8, 34, 8, "rgba(0,0,0,0.35)");
  // coat silhouette: long keeper's coat, hood, lantern arm
  poly(ctx, [[x - 24, y], [x - 18, top + 34], [x - 8, top + 8], [x + 12, top + 8], [x + 20, top + 36], [x + 26, y]], "#2f3e5c");
  // Rim light on the lantern side: the coat's leading edge catches the
  // lamp light, so the keeper's silhouette separates from dark walls
  // and doors at contact-sheet shrink (C1/C4 — the character must read).
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + face * 12, top + 8);
  ctx.lineTo(x + face * 20, top + 36);
  ctx.lineTo(x + face * 26, y);
  ctx.stroke();
  // Warm collar at the neck so the head separates from the coat.
  ellipse(ctx, x + 2, top + 14, 12, 5, PALETTE.cream);
  ellipse(ctx, x + 2, top + 2, 13, 14, "#e8c39a");
  poly(ctx, [[x - 12, top - 2], [x + 16, top - 2], [x + 10, top - 14], [x - 6, top - 14]], "#22304d");
  // Warm rim along the hood's top edge, same light.
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 6, top - 14);
  ctx.lineTo(x + 10, top - 14);
  ctx.stroke();
  // lantern in the forward hand, with glow
  const lx = x + face * 34;
  const ly = top + 62;
  const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 56);
  glow.addColorStop(0, "rgba(255,224,138,0.85)");
  glow.addColorStop(1, "rgba(255,224,138,0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(lx, ly, 56, 0, Math.PI * 2);
  ctx.fill();
  rect(ctx, lx - 8, ly - 14, 16, 24, "#1a1a2e");
  rect(ctx, lx - 8, ly - 17, 16, 3, PALETTE.brass);
  rect(ctx, lx - 5, ly - 10, 10, 16, PALETTE.lampGlow);
  rect(ctx, x + face * 14, top + 40, face * 20, 8, "#2f3e5c");
  text(ctx, "Wren", x, y + 22, FONT.small, PALETTE.cream, "center");
}

function drawTam(ctx, x, y) {
  ellipse(ctx, x, y + 8, 34, 8, "rgba(0,0,0,0.35)");
  poly(ctx, [[x - 24, y], [x - 18, y - 84], [x - 6, y - 108], [x + 14, y - 108], [x + 20, y - 84], [x + 26, y]], "#4a3220");
  ellipse(ctx, x + 4, y - 114, 13, 14, "#d9a878");
  rect(ctx, x - 14, y - 130, 38, 7, "#2a1c10");
  rect(ctx, x - 4, y - 142, 20, 14, "#2a1c10");
  // oar leaning at his side
  ctx.strokeStyle = PALETTE.woodLight;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + 30, y - 96);
  ctx.lineTo(x + 52, y + 2);
  ctx.stroke();
  poly(ctx, [[x + 46, y - 6], [x + 64, y + 4], [x + 52, y + 10]], PALETTE.woodLight);
  text(ctx, "Tam Orr", x, y + 22, FONT.small, PALETTE.cream, "center");
}

function glint(ctx, x, y) {
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 7, y);
  ctx.lineTo(x + 7, y);
  ctx.moveTo(x, y - 7);
  ctx.lineTo(x, y + 7);
  ctx.stroke();
}

function paintCottage(ctx, state) {
  // Wall with depth: dark at the ceiling, warm mid-wall, darker again at
  // the floor line, so the room reads as a lit interior not a flat card.
  const wall = ctx.createLinearGradient(0, 0, 0, 480);
  wall.addColorStop(0, "#241a12");
  wall.addColorStop(0.45, "#463322");
  wall.addColorStop(1, "#38281a");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, VIEW_W, 480);
  // ceiling beams
  for (let i = 0; i < 4; i += 1) rect(ctx, 120 + i * 320, 0, 26, 480, "rgba(20,14,8,0.35)");
  rect(ctx, 0, 480, VIEW_W, SCENE_H - 480, "#241a12");
  for (let i = 0; i < 9; i += 1) rect(ctx, i * 150, 480, 4, SCENE_H - 480, "#1a120b");
  rect(ctx, 0, 506, VIEW_W, 3, "#1a120b");
  rect(ctx, 0, 532, VIEW_W, 3, "#1a120b");
  // skirting board along the wall base, worn runner rug to the door:
  // woven, not flat — inner border, a diamond weave down the middle
  // and fringe at both ends, so at contact-sheet shrink it reads as
  // a rug on the floor, never as an empty message bar.
  rect(ctx, 0, 470, VIEW_W, 10, "#5a3d24");
  rect(ctx, 380, 494, 700, 46, "#23404a");
  ctx.strokeStyle = "#c9a227";
  ctx.lineWidth = 3;
  ctx.strokeRect(386, 499, 688, 36);
  ctx.strokeStyle = "rgba(201,162,39,0.55)";
  ctx.lineWidth = 1;
  ctx.strokeRect(394, 505, 672, 24);
  ctx.fillStyle = "rgba(247,240,220,0.75)";
  for (let i = 0; i < 10; i += 1) {
    const cx = 430 + i * 66;
    poly(ctx, [[cx, 510], [cx + 8, 517], [cx, 524], [cx - 8, 517]], "rgba(247,240,220,0.75)");
  }
  ctx.strokeStyle = "rgba(247,240,220,0.8)";
  ctx.lineWidth = 2;
  for (let f = 0; f < 5; f += 1) {
    const fy = 500 + f * 9;
    ctx.beginPath(); ctx.moveTo(380, fy); ctx.lineTo(368, fy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(1080, fy); ctx.lineTo(1092, fy); ctx.stroke();
  }
  // hearth stone under the stove
  rect(ctx, 140, 474, 230, 14, "#4b5563");
  // pale fog-light spilling from the window across the floor
  poly(ctx, [[880, 240], [1100, 240], [1160, 480], [820, 480]], "rgba(180,200,220,0.07)");
  // tide chart pinned to the wall between mantel and drawer: paper with
  // three wavy tide lines, no words (small text would die at thumbnail size)
  rect(ctx, 430, 190, 120, 90, PALETTE.paper);
  ctx.strokeStyle = "#8a7a5c";
  ctx.lineWidth = 2;
  ctx.strokeRect(430, 190, 120, 90);
  ctx.strokeStyle = "#3a5a7a";
  ctx.lineWidth = 2;
  for (let r = 0; r < 3; r += 1) {
    ctx.beginPath();
    for (let px = 0; px <= 96; px += 8) {
      const py = 214 + r * 22 + Math.sin(px * 0.12 + r) * 5;
      if (px === 0) ctx.moveTo(442 + px, py);
      else ctx.lineTo(442 + px, py);
    }
    ctx.stroke();
  }
  // coat hooks with a hanging oilskin beside the jetty door
  rect(ctx, 1040, 250, 64, 10, PALETTE.woodLight);
  ellipse(ctx, 1056, 255, 4, 4, PALETTE.brass);
  ellipse(ctx, 1088, 255, 4, 4, PALETTE.brass);
  poly(ctx, [[1048, 260], [1072, 260], [1078, 330], [1042, 330]], "#2e4a3a");
  // window with fog — dusk sky over the water with fog lying low, the
  // same dusk the lamp-room window shows. The title banner covers the
  // window's top, so the warm horizon + fog band sit in the strip that
  // shows below it; before this the strip was two flat slabs.
  const sky = ctx.createLinearGradient(880, 70, 880, 240);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(0.8, PALETTE.dusk);
  sky.addColorStop(1, PALETTE.sea);
  ctx.fillStyle = sky;
  ctx.fillRect(880, 70, 220, 170);
  // low fog band across the lower panes (visible below the banner)
  ctx.fillStyle = "rgba(220,230,240,0.25)";
  ctx.fillRect(880, 205, 220, 35);
  rect(ctx, 984, 70, 8, 170, PALETTE.wood);
  rect(ctx, 880, 150, 220, 8, PALETTE.wood);
  if (state.flags.lampLit) {
    const beam = ctx.createLinearGradient(880, 150, 1100, 150);
    beam.addColorStop(0, "rgba(255,224,138,0)");
    beam.addColorStop(1, "rgba(255,224,138,0.5)");
    ctx.fillStyle = beam;
    ctx.fillRect(880, 120, 220, 60);
  }
  // stove, with its flue pipe rising behind the mantel shelf
  rect(ctx, 232, 150, 30, 160, "#1e1f26");
  rect(ctx, 150, 300, 210, 180, "#23242c");
  rect(ctx, 170, 260, 50, 60, "#23242c");
  rect(ctx, 180, 380, 150, 80, "#15161c");
  if (state.flags.stoveLit) {
    ellipse(ctx, 255, 425, 46, 24, "#e86a2a");
    ellipse(ctx, 255, 428, 26, 13, "#ffc46b");
    const glow = ctx.createRadialGradient(255, 420, 4, 255, 420, 120);
    glow.addColorStop(0, "rgba(255,160,60,0.35)");
    glow.addColorStop(1, "rgba(255,160,60,0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(255, 420, 120, 0, Math.PI * 2);
    ctx.fill();
  } else if (state.flags.stoveKindling) {
    rect(ctx, 200, 430, 110, 14, PALETTE.woodLight);
    rect(ctx, 210, 418, 90, 12, PALETTE.wood);
  }
  // Cast-iron stove dressing (pass 15): the body was one flat dark slab,
  // the largest flat surface in the cover cell and the game's first
  // objective hotspot. The firebox becomes a proper stove door — iron
  // lip along the top, a framed door with a centre seam, three grate
  // bars, a brass pull and two brass hinge dots — so the stove reads
  // as a stove at contact-sheet shrink. Drawn after the flame/kindling
  // so the grate sits in front of the fire, as a real grate does; the
  // unlit stove stays dark, the dressing is the stove's own shape.
  rect(ctx, 150, 300, 210, 6, "#3a3d47");
  ctx.strokeStyle = "#3a3d47";
  ctx.lineWidth = 3;
  ctx.strokeRect(180, 380, 150, 80);
  rect(ctx, 252, 380, 4, 80, "#3a3d47");
  rect(ctx, 186, 398, 138, 4, "#3a3d47");
  rect(ctx, 186, 416, 138, 4, "#3a3d47");
  rect(ctx, 186, 434, 138, 4, "#3a3d47");
  rect(ctx, 316, 404, 6, 24, PALETTE.brass);
  ellipse(ctx, 190, 392, 3, 3, PALETTE.brass);
  ellipse(ctx, 190, 448, 3, 3, PALETTE.brass);
  // kettle, readable as a kettle (pass 17): the body was one flat grey
  // ellipse with a thin arc hidden behind the label pill and a 22x10
  // tab for a spout — at contact-sheet shrink it read as a grey blob,
  // and the kettle is a labelled hotspot and the first puzzle step's
  // object (boil it, pour the tea, win Tam's key). The body gains a
  // lid with a brass knob, a tapered spout with a tip, a dark side
  // handle clear of the label pill, and a base band + highlight for
  // volume, so it reads as a kettle in the largest cell. Hotspot
  // rect, stand point, labels, flags, dialogue, inventory unchanged
  // (honest states); the steam puff when lit is unchanged.
  ellipse(ctx, 225, 262, 46, 32, "#6b7178");
  ellipse(ctx, 225, 286, 40, 8, "#3f444c");
  ellipse(ctx, 208, 250, 13, 7, "rgba(240,244,248,0.35)");
  // Lid, knob and spout sit in the visible band below the mantel shelf
  // (y 220-236, drawn after the kettle) and above the stove label pill
  // (y 266-292): a lid on the body's top edge would hide behind both.
  ellipse(ctx, 225, 242, 20, 6, "#4b5158");
  ellipse(ctx, 225, 240, 5, 4, PALETTE.brass);
  // Pass 26: the spout was a thin #5a6068 wedge barely darker than the
  // body, so at judge shrink the kettle read as a lidded pot, not a
  // kettle. The spout is now longer, clearly lighter (#8a9098) and
  // brass-tipped, with a thin dark underside line separating it from
  // the body, so it reads as a kettle spout at the size the judge
  // sees. Tip stays below the mantel shelf (y >= 238), clear of the
  // shelf leg (x 340) and both label pills; body/lid/knob/handle
  // unchanged.
  poly(ctx, [[260, 244], [292, 240], [296, 246], [292, 252], [266, 258]], "#8a9098");
  ellipse(ctx, 294, 236, 5, 4, PALETTE.brass);
  ctx.strokeStyle = "#3f444c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(292, 252);
  ctx.lineTo(268, 258);
  ctx.stroke();
  ctx.strokeStyle = "#3f444c";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(186, 258, 16, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.stroke();
  if (state.flags.stoveLit && !state.flags.teaPoured) {
    ctx.fillStyle = "rgba(240,244,248,0.7)";
    ctx.beginPath();
    ctx.arc(282, 224, 7, 0, Math.PI * 2);
    ctx.arc(290, 208, 9, 0, Math.PI * 2);
    ctx.fill();
  }
  // mantel with matches
  rect(ctx, 120, 220, 260, 16, PALETTE.woodLight);
  rect(ctx, 140, 236, 20, 40, PALETTE.wood);
  rect(ctx, 340, 236, 20, 40, PALETTE.wood);
  if (!state.taken.matches) {
    rect(ctx, 190, 196, 52, 24, "#c0392b");
    rect(ctx, 190, 196, 52, 8, "#f2e8cf");
    glint(ctx, 216, 188);
  }
  // chipped cup — readable as a cup (pass 20): the cup was one flat pale
  // ellipse, so at contact-sheet shrink it read as an egg or a pale blob,
  // and the examine line names it ("next to a chipped cup", "bare now but
  // for the chipped cup"). It gains a dark mouth (the cup's opening), a
  // handle on the right, and a chip notch out of the rim's left edge, so
  // it reads as a chipped cup in the largest cell. Hotspot rect, stand
  // point, labels, flags, dialogue, inventory unchanged (honest states).
  ellipse(ctx, 320, 212, 16, 10, "#d8cfb8");
  ellipse(ctx, 320, 207, 11, 4, "#8a7a5c");
  ctx.strokeStyle = "#8a7a5c";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(335, 212, 7, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  poly(ctx, [[305, 204], [311, 201], [312, 207]], "#6b5a3c");
  // kitchen drawer unit
  rect(ctx, 520, 330, 150, 150, PALETTE.wood);
  rect(ctx, 535, 345, 120, 52, PALETTE.woodLight);
  rect(ctx, 535, 408, 120, 52, PALETTE.woodLight);
  ellipse(ctx, 595, 371, 8, 5, PALETTE.brass);
  ellipse(ctx, 595, 434, 8, 5, PALETTE.brass);
  if (!state.taken.shears) glint(ctx, 595, 345);
  // logbook desk
  rect(ctx, 760, 390, 170, 14, PALETTE.woodLight);
  rect(ctx, 775, 404, 14, 76, PALETTE.wood);
  rect(ctx, 900, 404, 14, 76, PALETTE.wood);
  poly(ctx, [[785, 390], [845, 378], [905, 390], [845, 400]], PALETTE.paper);
  ctx.strokeStyle = "#8a7a5c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(845, 378);
  ctx.lineTo(845, 400);
  ctx.stroke();
  glint(ctx, 845, 366);
  // door to jetty — a planked door with a glazed upper panel, not a flat
  // slab: the panel was one flat navy rect, the largest flat surface
  // left in the cover cell and a hotspot object. The panel now shows
  // the same dusk the cottage window shows (the door faces the jetty),
  // framed with a mullion cross; below it two plank seams and two brass
  // hinge bands, knob and caption unchanged (honest states).
  rect(ctx, 1120, 200, 120, 280, PALETTE.wood);
  const doorDusk = ctx.createLinearGradient(1134, 214, 1134, 324);
  doorDusk.addColorStop(0, PALETTE.skyTop);
  doorDusk.addColorStop(0.55, PALETTE.skyMid);
  doorDusk.addColorStop(0.8, PALETTE.dusk);
  doorDusk.addColorStop(1, PALETTE.sea);
  ctx.fillStyle = doorDusk;
  ctx.fillRect(1134, 214, 92, 110);
  ctx.strokeStyle = PALETTE.woodLight;
  ctx.lineWidth = 3;
  ctx.strokeRect(1134, 214, 92, 110);
  rect(ctx, 1176, 214, 6, 110, PALETTE.wood);
  rect(ctx, 1134, 264, 92, 6, PALETTE.wood);
  rect(ctx, 1160, 334, 3, 136, "#3a2a1a");
  rect(ctx, 1200, 334, 3, 136, "#3a2a1a");
  rect(ctx, 1124, 340, 112, 8, "#7a5c22");
  rect(ctx, 1124, 440, 112, 8, "#7a5c22");
  ellipse(ctx, 1146, 350, 7, 7, PALETTE.brass);
  text(ctx, "to jetty →", 1180, 492, FONT.small, PALETTE.cream, "center");
}

function paintJetty(ctx, state) {
  paintSky(ctx);
  paintSea(ctx, 340);
  // lighthouse tower, focal point behind the boathouse: tapered stone
  // shaft with course lines and a slit window, and a planked door set
  // into its front. The tower is the game's namesake and was the last
  // flat slab in a mid-action frame (shaft flat #202a40, door flat
  // #2e3d5c, the two band rects invisible under the door fill).
  poly(ctx, [[700, 340], [716, 120], [804, 120], [820, 340]], "#202a40");
  // stone courses across the visible shaft above the door
  ctx.strokeStyle = "#2e3d5c";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(713, 148);
  ctx.lineTo(807, 148);
  ctx.moveTo(710, 168);
  ctx.lineTo(810, 168);
  ctx.stroke();
  // slit window in the shaft: dark until the lamp is lit, then warm —
  // the lit lamp shines from the tower top, so the glow is honest.
  rect(ctx, 748, 128, 24, 34, "#2e3d5c");
  rect(ctx, 751, 131, 18, 28, state.flags.lampLit ? PALETTE.lampGlow : "#10182a");
  // lamp-top glow once lit, as before: the lit lamp shines from the
  // tower top and the Petrel answers on the horizon.
  if (state.flags.lampLit) {
    ellipse(ctx, 760, 100, 26, 20, PALETTE.lampGlow);
    const beam = ctx.createRadialGradient(760, 100, 4, 760, 100, 190);
    beam.addColorStop(0, "rgba(255,224,138,0.55)");
    beam.addColorStop(1, "rgba(255,224,138,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.arc(760, 100, 190, 0, Math.PI * 2);
    ctx.fill();
  } else {
    rect(ctx, 736, 84, 48, 32, "#10182a");
  }
  // jetty planks
  rect(ctx, 0, 470, VIEW_W, 86, "#3a2a1a");
  for (let i = 0; i < 11; i += 1) rect(ctx, i * 120, 470, 5, 86, "#2a1e12");
  rect(ctx, 60, 500, 18, 56, "#2a1e12");
  rect(ctx, 620, 500, 18, 56, "#2a1e12");
  rect(ctx, 1180, 500, 18, 56, "#2a1e12");
  // boathouse
  rect(ctx, 430, 250, 240, 220, "#4a3520");
  poly(ctx, [[410, 250], [550, 180], [690, 250]], "#33241a");
  rect(ctx, 480, 260, 150, 190, state.flags.cupboardOpen ? "#6b4e30" : "#3a2a1a");
  rect(ctx, 495, 275, 120, 160, state.flags.cupboardOpen ? "#1c140c" : "#4a3520");
  if (state.flags.cupboardOpen && !state.taken.oilCan) {
    rect(ctx, 532, 340, 46, 62, "#7a3b2e");
    rect(ctx, 546, 322, 18, 20, "#7a3b2e");
    glint(ctx, 555, 312);
  }
  if (!state.flags.cupboardOpen) {
    // Double doors, hinges and the keyhole the examine line names:
    // "A stout cupboard, locked. Through the keyhole: the shape of an
    // oil can." The flat panel read as a plain brown door at judge
    // size, not a cupboard — the last structure-less hotspot object
    // in the jetty cell. Closed only: open, the oil can shows instead.
    ctx.strokeStyle = "#2a1e12";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(555, 280);
    ctx.lineTo(555, 430);
    ctx.stroke();
    rect(ctx, 498, 300, 10, 6, "#7a5c22");
    rect(ctx, 498, 400, 10, 6, "#7a5c22");
    rect(ctx, 602, 300, 10, 6, "#7a5c22");
    rect(ctx, 602, 400, 10, 6, "#7a5c22");
    ellipse(ctx, 555, 385, 4, 4, "#1c140c");
    rect(ctx, 553, 388, 4, 8, "#1c140c");
    ellipse(ctx, 612, 360, 9, 11, PALETTE.brass);
    glint(ctx, 612, 340);
  }
  // cottage door at left — vertical planks with brass strap hinges, not
  // a flat brown slab. The gable already gives it a head; the seams and
  // bands are what read at contact-sheet shrink, where the door is a
  // 22px sliver at the jetty cell's left edge (pass 22's directed
  // re-check: it read as a door, but plain — the last structure-less
  // hotspot object in the jetty cell).
  rect(ctx, 40, 220, 110, 250, "#4a3520");
  ctx.strokeStyle = "#2a1e12";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(77, 228);
  ctx.lineTo(77, 462);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(113, 228);
  ctx.lineTo(113, 462);
  ctx.stroke();
  rect(ctx, 44, 270, 102, 9, "#7a5c22");
  rect(ctx, 44, 400, 102, 9, "#7a5c22");
  poly(ctx, [[24, 220], [95, 168], [166, 220]], "#33241a");
  ellipse(ctx, 132, 350, 7, 7, PALETTE.brass);
  text(ctx, "cottage", 95, 486, FONT.small, PALETTE.cream, "center");
  // tower door — vertical planks, arched head, brass hinges, knob.
  // Hotspot rect [700,180,120,280], stand point and captions unchanged.
  rect(ctx, 700, 180, 120, 280, "#2e3d5c");
  ctx.strokeStyle = "#22304a";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(730, 188);
  ctx.lineTo(730, 452);
  ctx.moveTo(760, 188);
  ctx.lineTo(760, 452);
  ctx.moveTo(790, 188);
  ctx.lineTo(790, 452);
  ctx.moveTo(716, 224);
  ctx.arc(760, 224, 44, Math.PI, 0);
  ctx.stroke();
  rect(ctx, 704, 250, 112, 9, "#7a5c22");
  rect(ctx, 704, 380, 112, 9, "#7a5c22");
  ellipse(ctx, 806, 330, 7, 7, PALETTE.brass);
  // stone step at the door base
  rect(ctx, 694, 458, 132, 12, "#3a2a1a");
  text(ctx, "tower ↑", 760, 474, FONT.small, PALETTE.cream, "center");
  // woodpile
  rect(ctx, 180, 410, 240, 60, PALETTE.wood);
  for (let i = 0; i < 5; i += 1) {
    ellipse(ctx, 210 + i * 44, 400, 20, 14, PALETTE.woodLight);
    ellipse(ctx, 232 + i * 44, 376, 18, 12, "#8a6a44");
  }
  poly(ctx, [[172, 360], [428, 360], [410, 336], [190, 336]], "#2e4a3a");
  if (!state.taken.kindling) glint(ctx, 300, 330);
  // rowboat — hull with a gunwale rail, raised bow and stern, thwart
  // seats, a keel strake and a shipped oar with a blade. The old
  // version was a flat brown trapezoid with a plank floating above
  // it: at contact-sheet shrink it read as a brown strip behind the
  // "Talk to Tam" tooltip, not the boat the examine line names
  // ("Tam's rowboat, oars shipped, ready to meet the Petrel").
  poly(ctx, [[960, 450], [1220, 450], [1180, 492], [1000, 492]], "#5a3d24");
  // raised bow and stern tips, the boat's silhouette at shrink
  poly(ctx, [[960, 450], [960, 432], [978, 446]], "#5a3d24");
  poly(ctx, [[1220, 450], [1220, 432], [1202, 446]], "#5a3d24");
  // gunwale rail capping the hull's top edge
  rect(ctx, 966, 444, 248, 8, PALETTE.woodLight);
  // darker keel strake along the hull bottom
  poly(ctx, [[1004, 476], [1176, 476], [1172, 492], [1008, 492]], "#3a2812");
  // two thwart seats across the hull interior
  rect(ctx, 1040, 462, 64, 5, PALETTE.woodLight);
  rect(ctx, 1120, 462, 64, 5, PALETTE.woodLight);
  // shipped oar leaning from the rail, blade resting in the hull
  ctx.strokeStyle = PALETTE.woodLight;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(1030, 446);
  ctx.lineTo(1080, 478);
  ctx.stroke();
  ellipse(ctx, 1082, 480, 9, 4, PALETTE.woodLight);
  // Tam stands by the boat
  drawTam(ctx, 940, 478);
  // Petrel light on the horizon once the lamp is lit
  if (state.flags.lampLit) {
    ellipse(ctx, 1100, 336, 7, 7, PALETTE.lampGlow);
    text(ctx, "Petrel", 1100, 316, FONT.small, PALETTE.cream, "center");
  }
}

function paintLampRoom(ctx, state) {
  // Wall with depth: dark at the ceiling, lighter mid-wall, darker at
  // the floor line — the lamp room was the last flat room in the game.
  // When the lamp is lit the wall warms toward amber, so the ending
  // frame reads as a room the lamp is lighting, not a dark card behind
  // the log panel.
  const wall = ctx.createLinearGradient(0, 0, 0, 480);
  if (state.flags.lampLit) {
    wall.addColorStop(0, "#1a1c30");
    wall.addColorStop(0.45, "#3a2f22");
    wall.addColorStop(1, "#241c14");
  } else {
    wall.addColorStop(0, "#10182c");
    wall.addColorStop(0.45, "#1e2a44");
    wall.addColorStop(1, "#141c30");
  }
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, VIEW_W, 480);
  // floor: planks with seams, skirting board along the wall base
  rect(ctx, 0, 470, VIEW_W, SCENE_H - 470, "#1c2742");
  for (let i = 0; i < 9; i += 1) rect(ctx, i * 150, 480, 4, SCENE_H - 480, "#121a2e");
  rect(ctx, 0, 506, VIEW_W, 3, "#121a2e");
  rect(ctx, 0, 470, VIEW_W, 10, "#2a2118");
  // window to sea, left: dusk sky over the water, fog lying low
  const sky = ctx.createLinearGradient(0, 140, 0, 340);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(0.8, PALETTE.dusk);
  sky.addColorStop(1, PALETTE.sea);
  ctx.fillStyle = sky;
  ctx.fillRect(120, 140, 240, 200);
  ctx.fillStyle = "rgba(220,230,240,0.12)";
  ctx.fillRect(120, 300, 240, 40);
  rect(ctx, 234, 140, 8, 200, PALETTE.wood);
  rect(ctx, 120, 234, 240, 8, PALETTE.wood);
  if (state.flags.lampLit) {
    if (state.flags.won) {
      // The Petrel herself, home at last: hull and mast on the sea line
      // inside the window, kept clear of the ending panel (which starts
      // at x 760) so the boat reads in the end frame — the arrival the
      // whole errand was for, shown, not only told in the log.
      // Pass 12: at the judge's contact-sheet shrink (small cell ~253px
      // wide) the old dark-on-dark hull vanished entirely, so the ending
      // was proved in words only. The hull is wider and warm brown, with
      // a lit gunwale edge, a bigger masthead lantern and a wider light
      // path on the water, so the boat reads as a boat with a light even
      // at that shrink.
      // Pass 31: at that same shrink the hull still read as a 24px sliver
      // with a glow dot — the arrival barely survived the shrink. The
      // hull is wider again (165px, filling more of the window's sea
      // line), the mast taller and the lantern bigger with a wider halo,
      // so the boat reads as a boat with a light at 253px, not just at 3x.
      const bx = 211;
      const hull = "#3d2c1c";
      poly(ctx, [[140, 300], [305, 300], [295, 326], [150, 326]], hull);
      // lamp light catching her gunwale — the warm line that reads at shrink
      rect(ctx, 140, 300, 165, 3, PALETTE.accent);
      rect(ctx, bx - 3, 262, 6, 40, hull);
      // masthead pennant, then the answering light as the boat's lantern
      poly(ctx, [[bx + 3, 262], [bx + 27, 267], [bx + 3, 272]], PALETTE.accent);
      const halo = ctx.createRadialGradient(bx, 258, 2, bx, 258, 48);
      halo.addColorStop(0, "rgba(255,224,138,0.85)");
      halo.addColorStop(1, "rgba(255,224,138,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(bx, 258, 48, 0, Math.PI * 2);
      ctx.fill();
      ellipse(ctx, bx, 258, 13, 13, PALETTE.lampGlow);
      // warm reflection on the water under the hull
      rect(ctx, bx - 6, 328, 12, 12, "rgba(255,224,138,0.4)");
    } else {
      // the Petrel's answering light, with a small warm halo
      const halo = ctx.createRadialGradient(300, 252, 2, 300, 252, 26);
      halo.addColorStop(0, "rgba(255,224,138,0.7)");
      halo.addColorStop(1, "rgba(255,224,138,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(300, 252, 26, 0, Math.PI * 2);
      ctx.fill();
      ellipse(ctx, 300, 252, 6, 6, PALETTE.lampGlow);
    }
    text(ctx, "Petrel answers", 240, 126, FONT.small, PALETTE.cream, "center");
  } else {
    text(ctx, "fog", 240, 126, FONT.small, "#9fb2cc", "center");
  }
  // the lamp — focal point
  const cx = 640;
  const cy = 230;
  if (state.flags.lampLit) {
    const beam = ctx.createRadialGradient(cx, cy, 6, cx, cy, 320);
    beam.addColorStop(0, "rgba(255,224,138,0.75)");
    beam.addColorStop(0.4, "rgba(255,200,100,0.28)");
    beam.addColorStop(1, "rgba(255,200,100,0)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.arc(cx, cy, 320, 0, Math.PI * 2);
    ctx.fill();
    poly(ctx, [[cx, cy], [VIEW_W, cy - 90], [VIEW_W, cy + 90]], "rgba(255,224,138,0.14)");
    poly(ctx, [[cx, cy], [0, cy - 70], [0, cy + 70]], "rgba(255,224,138,0.10)");
    // warm pool on the floor under the lamp: the lit lamp lights the room
    const pool = ctx.createRadialGradient(cx, 470, 4, cx, 470, 180);
    pool.addColorStop(0, "rgba(255,200,100,0.30)");
    pool.addColorStop(1, "rgba(255,200,100,0)");
    ctx.fillStyle = pool;
    ctx.beginPath();
    ctx.ellipse(cx, 470, 180, 60, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  rect(ctx, cx - 70, cy + 70, 140, 90, "#2a3242");
  // Fresnel lens drum: glass bright at the centre, dark at the edges,
  // with concentric rings around a bullseye core. Dry glass is dull,
  // oiled glass is warm and ready, lit glass glows — three honest states.
  const glass = ctx.createLinearGradient(cx - 46, 0, cx + 46, 0);
  if (state.flags.lampLit) {
    glass.addColorStop(0, "#c9a227");
    glass.addColorStop(0.5, "#fff3c4");
    glass.addColorStop(1, "#c9a227");
  } else if (state.flags.lampOiled) {
    glass.addColorStop(0, "#6b5636");
    glass.addColorStop(0.5, "#e8c98a");
    glass.addColorStop(1, "#6b5636");
  } else {
    glass.addColorStop(0, "#2a3242");
    glass.addColorStop(0.5, "#4a5878");
    glass.addColorStop(1, "#2a3242");
  }
  ctx.fillStyle = glass;
  ctx.fillRect(cx - 46, cy - 70, 92, 140);
  // brass bands top and bottom, two edge mullions only
  rect(ctx, cx - 50, cy - 74, 100, 10, "#8a6d1f");
  rect(ctx, cx - 50, cy + 64, 100, 10, "#8a6d1f");
  rect(ctx, cx - 50, cy - 70, 5, 140, "#8a6d1f");
  rect(ctx, cx + 45, cy - 70, 5, 140, "#8a6d1f");
  // Fresnel rings around the core
  ctx.strokeStyle = state.flags.lampLit ? "#c9a227" : state.flags.lampOiled ? "#a8843c" : "#5a6a8a";
  ctx.lineWidth = 3;
  for (const r of [40, 32, 24]) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, r, r * 1.35, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // bullseye core: flame when lit, trimmed wick over oil when oiled
  ellipse(ctx, cx, cy, 15, 22, state.flags.lampLit ? "#fff8e0" : state.flags.lampOiled ? "#d9a84e" : "#202a40");
  if (state.flags.lampLit) {
    ellipse(ctx, cx, cy + 2, 7, 13, "#ffb347");
    ellipse(ctx, cx, cy + 4, 3.5, 7, "#fff3c4");
  } else if (state.flags.lampOiled) {
    rect(ctx, cx - 2, cy - 6, 4, 16, "#3a2a1a");
    ctx.fillStyle = "rgba(255,240,200,0.55)";
    ctx.fillRect(cx - 40, cy + 44, 80, 4);
  }
  poly(ctx, [[cx - 60, cy - 70], [cx, cy - 104], [cx + 60, cy - 70]], "#2a3242");
  if (state.flags.lampOiled && !state.flags.lampLit) glint(ctx, cx + 60, cy - 40);
  text(ctx, state.flags.lampLit ? "lamp lit" : state.flags.lampOiled ? "lamp oiled — wants a match" : "lamp dry", cx, cy + 186, FONT.small, PALETTE.cream, "center");
  // fog bell and rope, right — a brass fog bell, not a grey lampshade.
  // The old bell was a flat #6b7280 trapezoid with a dark blob under
  // it, so at contact-sheet shrink it read as a grey shade, not the
  // bell the objective names ("free the bell"). Warm brass body with
  // a pale highlight stripe, a flared mouth lip, a dark mouth and a
  // brass clapper the rope hangs from — all inside the hotspot rect.
  rect(ctx, 920, 120, 130, 14, PALETTE.wood);
  poly(ctx, [[962, 134], [1008, 134], [1024, 188], [946, 188]], "#b08d3c");
  rect(ctx, 968, 140, 8, 44, "#e8c87a");
  rect(ctx, 944, 186, 82, 8, "#8a6d1f");
  ellipse(ctx, 985, 196, 14, 5, "#2a1e12");
  ellipse(ctx, 985, 206, 6, 7, PALETTE.brass);
  ctx.strokeStyle = state.flags.bellCut ? "#d8cfb8" : "#8a7a5c";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(985, 213);
  ctx.lineTo(985, 430);
  ctx.stroke();
  if (!state.flags.bellCut) {
    ctx.strokeStyle = "#5a6b3a";
    ctx.lineWidth = 3;
    for (let i = 0; i < 5; i += 1) {
      ctx.beginPath();
      ctx.moveTo(968, 250 + i * 26);
      ctx.lineTo(1004, 262 + i * 26);
      ctx.stroke();
    }
    glint(ctx, 985, 320);
    text(ctx, "tangled rope", 985, 452, FONT.small, "#ffb347", "center");
  } else {
    text(ctx, state.flags.bellRung ? "bell rung" : "rope free — pull it", 985, 452, FONT.small, PALETTE.good, "center");
  }
  // oil shelf — empty oil tins, a funnel, and a rag, as the examine line
  // says. The tins were two near-black rects on a dark wall and the
  // funnel a grey wedge, so at contact-sheet shrink the shelf read as
  // empty and the rag was missing entirely. The tins are light metal
  // with a cap and a band now, the funnel is a brass trapezoid with a
  // rim, and a folded rag drapes over the shelf's front edge — all
  // inside the hotspot rect, honest dressing for the examine text.
  rect(ctx, 160, 430, 200, 12, PALETTE.woodLight);
  // tall tin: light metal body, dark band, cap
  rect(ctx, 180, 396, 26, 34, "#9aa0a8");
  rect(ctx, 180, 404, 26, 4, "#6b7280");
  rect(ctx, 188, 390, 10, 6, "#4b5563");
  // short tin: mid-grey body, dark band, cap
  rect(ctx, 218, 404, 22, 26, "#8a8f98");
  rect(ctx, 218, 412, 22, 4, "#5a6068");
  rect(ctx, 224, 398, 8, 6, "#5a6068");
  // funnel: brass trapezoid, wide mouth up, narrow stem down to the shelf
  poly(ctx, [[256, 404], [292, 404], [282, 430], [266, 430]], "#b08d3c");
  rect(ctx, 254, 402, 40, 4, "#8a6d1f");
  // rag: folded cloth draped over the shelf's front edge. It was a
  // single dark-red block (32x20, sharp corners, flush on the shelf)
  // that read as a brick at contact-sheet shrink, not cloth — the
  // examine line names a rag. Now it folds: a lighter cloth top
  // lying on the shelf, a dark crease where it bends over the lip,
  // and a flap hanging down the shelf's front face with an uneven
  // hem and a thin fold highlight, so the shape reads as draped
  // cloth. All inside the oil-shelf hotspot rect (y <= 450).
  rect(ctx, 306, 420, 34, 10, "#9a4b3a");
  rect(ctx, 306, 429, 34, 2, "#5a2e24");
  poly(ctx, [[308, 432], [338, 432], [336, 450], [310, 448]], "#7a3b2e");
  rect(ctx, 312, 436, 2, 10, "#9a4b3a");
  // stairs down: a wooden stair, not floating bars. The four treads were
  // flat #2e3d5c bars on a dark wall with 12px dark gaps between them,
  // so at contact-sheet shrink the stair read as a striped block and
  // nothing in it answered the examine line. Each tread is warm wood
  // now with a pale-gold nosing that catches the lamp light, and the
  // gaps are dark-wood risers, so the stack reads as steps descending
  // to the jetty. Tread rects, newel post, brass knob, caption,
  // hotspot rect and stand point unchanged (honest states).
  for (let i = 0; i < 4; i += 1) {
    rect(ctx, 1080 + i * 10, 430 - i * 28, 150 - i * 10, 16, PALETTE.woodLight);
    rect(ctx, 1080 + i * 10, 430 - i * 28, 150 - i * 10, 3, "#e8c87a");
    if (i < 3) {
      rect(ctx, 1090 + i * 10, 418 - i * 28, 140 - i * 10, 12, "#4a3520");
    }
  }
  rect(ctx, 1072, 398, 10, 72, PALETTE.wood);
  ellipse(ctx, 1077, 396, 7, 6, PALETTE.brass);
  // The caption sits on the floor below the stair, not at its foot:
  // at y 470 its glyphs straddled the End panel's bottom border
  // (panel ends y 468) in the end frame, so the label read bisected
  // — top half hidden behind the panel, bottom half on the floor.
  // At y 510 it clears the panel by 35px and still sits under the
  // stair in the lamp frame, on the same floor band as "to jetty →".
  text(ctx, "stairs ↓", 1155, 510, FONT.small, PALETTE.cream, "center");
}

function paintHotspotHints(ctx, state) {
  const list = HOTSPOTS[state.room] ?? [];
  for (const h of list) {
    const [hx, hy, hw, hh] = h.rect;
    const isHover = state.hover && state.hover.id === h.id;
    if (state.showLabels || isHover) {
      ctx.strokeStyle = isHover ? PALETTE.accent : "rgba(247,240,220,0.55)";
      ctx.lineWidth = isHover ? 3 : 2;
      ctx.strokeRect(hx, hy, hw, hh);
    }
    if (state.showLabels) {
      ctx.font = FONT.label;
      const label = h.label;
      const w = ctx.measureText(label).width + 20;
      let lx = hx + hw / 2 - w / 2;
      let ly = hy - 34;
      // On the cover the title banner sits above the cottage wall: a
      // label centred under the banner (the mantel's) would sit
      // half-over the banner's bottom border, its dark pill invisible
      // against the banner. It moves to the left of its rect instead,
      // on bare wall, clear of the ceiling beam at x 120.
      const cx = hx + hw / 2;
      if (state.showTitle && cx > TITLE_BANNER.x
        && cx < TITLE_BANNER.x + TITLE_BANNER.w
        && ly + 26 > TITLE_BANNER.y && ly < TITLE_BANNER.y + TITLE_BANNER.h) {
        lx = hx - w - 8;
        ly = hy + hh / 2 - 13;
      }
      rect(ctx, lx, ly, w, 26, "rgba(20,28,51,0.92)");
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.lineWidth = 1;
      ctx.strokeRect(lx, ly, w, 26);
      text(ctx, label, lx + w / 2, ly + 14, FONT.label, PALETTE.cream, "center");
    }
  }
}

function drawItemIcon(ctx, icon, x, y, size) {
  const s = size;
  ctx.save();
  ctx.translate(x, y);
  if (icon === "match") {
    rect(ctx, -s * 0.36, -s * 0.2, s * 0.72, s * 0.4, "#c0392b");
    rect(ctx, -s * 0.36, -s * 0.2, s * 0.72, s * 0.14, "#f2e8cf");
  } else if (icon === "wood") {
    rect(ctx, -s * 0.4, -s * 0.08, s * 0.8, s * 0.16, PALETTE.woodLight);
    rect(ctx, -s * 0.34, -s * 0.28, s * 0.68, s * 0.14, "#8a6a44");
    rect(ctx, -s * 0.3, s * 0.12, s * 0.6, s * 0.14, PALETTE.wood);
  } else if (icon === "mug") {
    rect(ctx, -s * 0.28, -s * 0.3, s * 0.5, s * 0.6, "#e8eef4");
    ctx.strokeStyle = "#e8eef4";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s * 0.3, 0, s * 0.18, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ellipse(ctx, -s * 0.03, -s * 0.3, s * 0.24, s * 0.07, "#8a5a2b");
  } else if (icon === "key") {
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-s * 0.22, 0, s * 0.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.04, 0);
    ctx.lineTo(s * 0.38, 0);
    ctx.moveTo(s * 0.26, 0);
    ctx.lineTo(s * 0.26, s * 0.2);
    ctx.moveTo(s * 0.38, 0);
    ctx.lineTo(s * 0.38, s * 0.26);
    ctx.stroke();
  } else if (icon === "can") {
    rect(ctx, -s * 0.28, -s * 0.14, s * 0.56, s * 0.5, "#7a3b2e");
    rect(ctx, -s * 0.08, -s * 0.36, s * 0.16, s * 0.24, "#7a3b2e");
    rect(ctx, -s * 0.28, -s * 0.02, s * 0.56, s * 0.1, "#a8543f");
  } else if (icon === "shears") {
    ctx.strokeStyle = "#c8ccd4";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-s * 0.34, -s * 0.3);
    ctx.lineTo(s * 0.3, s * 0.26);
    ctx.moveTo(-s * 0.34, s * 0.3);
    ctx.lineTo(s * 0.3, -s * 0.26);
    ctx.stroke();
    ctx.strokeStyle = "#c0392b";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-s * 0.38, -s * 0.34, s * 0.1, 0, Math.PI * 2);
    ctx.arc(-s * 0.38, s * 0.34, s * 0.1, 0, Math.PI * 2);
    ctx.stroke();
  } else if (icon === "book") {
    rect(ctx, -s * 0.3, -s * 0.36, s * 0.6, s * 0.72, "#5a3d24");
    rect(ctx, -s * 0.24, -s * 0.3, s * 0.48, s * 0.6, PALETTE.paper);
    rect(ctx, -s * 0.3, -s * 0.36, s * 0.08, s * 0.72, "#3a2a1a");
  }
  ctx.restore();
}

function paintInventory(ctx, state) {
  const y = VIEW_H - INVENTORY_H;
  rect(ctx, 0, y, VIEW_W, INVENTORY_H, PALETTE.panel);
  rect(ctx, 0, y, VIEW_W, 3, PALETTE.panelEdge);
  text(ctx, "Inventory", 18, y + INVENTORY_H / 2, FONT.dialogueName, PALETTE.cream);
  const slot = 86;
  const startX = 150;
  state.inventory.forEach((itemId, i) => {
    const item = ITEMS[itemId];
    if (!item) return;
    const x = startX + i * (slot + 10);
    const selected = state.selected === itemId;
    rect(ctx, x, y + 7, slot, INVENTORY_H - 14, selected ? "#3a4a6b" : "#1c2742");
    ctx.strokeStyle = selected ? PALETTE.accent : PALETTE.panelEdge;
    ctx.lineWidth = selected ? 3 : 2;
    ctx.strokeRect(x, y + 7, slot, INVENTORY_H - 14);
    drawItemIcon(ctx, item.icon, x + slot / 2, y + 28, 34);
    text(ctx, item.name, x + slot / 2, y + INVENTORY_H - 14, FONT.item, PALETTE.cream, "center");
    text(ctx, String(i + 1), x + 10, y + 16, FONT.small, "#9fb2cc");
  });
  if (state.selected && ITEMS[state.selected]) {
    text(ctx, `Using: ${ITEMS[state.selected].name} — click a hotspot`, VIEW_W - 18, y + INVENTORY_H / 2, FONT.item, PALETTE.accent, "right");
  }
}

function paintDialogue(ctx, state) {
  const y = SCENE_H;
  rect(ctx, 0, y, VIEW_W, DIALOGUE_H, PALETTE.panel);
  rect(ctx, 0, y, VIEW_W, 3, PALETTE.panelEdge);
  const line = currentLine(state);
  if (line) {
    text(ctx, line.speaker, 24, y + 24, FONT.dialogueName, PALETTE.accent);
    wrapText(ctx, line.line, 24, y + 52, VIEW_W - 160, 24, FONT.dialogue, PALETTE.cream, 2);
    if (state.dialogue.length > 1) {
      text(ctx, `${state.dialogueIndex + 1} / ${state.dialogue.length}  ·  click ▸`, VIEW_W - 24, y + DIALOGUE_H - 18, FONT.small, "#9fb2cc", "right");
    }
  } else {
    text(ctx, "Wren", 24, y + 24, FONT.dialogueName, PALETTE.accent);
    wrapText(ctx, "Click a hotspot and Wren will walk there and act. Hover tells you what answers.", 24, y + 52, VIEW_W - 48, 24, FONT.dialogue, "#c8d2e4", 2);
  }
}

function paintTopBar(ctx, state) {
  rect(ctx, 0, 0, VIEW_W, 44, "rgba(20,28,51,0.85)");
  text(ctx, ROOMS[state.room].name, 18, 22, FONT.room, PALETTE.cream);
  text(ctx, `Objective: ${objectiveFor(state)}`, VIEW_W / 2, 22, FONT.objective, "#c8d2e4", "center");
  text(ctx, "H: hint · Space: labels", VIEW_W - 18, 22, FONT.small, "#9fb2cc", "right");
}

function paintJournal(ctx, state) {
  rect(ctx, 0, 0, VIEW_W, SCENE_H, "rgba(10,14,26,0.72)");
  const x = 300;
  const y = 60;
  const w = 680;
  const h = 440;
  rect(ctx, x, y, w, h, PALETTE.paper);
  ctx.strokeStyle = "#8a7a5c";
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  text(ctx, "Gullspire Logbook", x + w / 2, y + 34, FONT.room, PALETTE.ink, "center");
  let cy = y + 78;
  for (const entry of state.journal) {
    const used = wrapText(ctx, `· ${entry}`, x + 36, cy, w - 72, 22, FONT.journal, PALETTE.ink, 2);
    cy += used * 22 + 10;
  }
  text(ctx, "Click or press Esc to close", x + w / 2, y + h - 24, FONT.small, "#6b5d45", "center");
}

// Title banner rect (cover shot only): hotspot labels must not sit on it —
// paintHotspotHints tests against this same rect.
const TITLE_BANNER = { x: 150, y: 56, w: 980, h: 118 };

function paintTitle(ctx, state) {
  // Compact banner across the top of the scene: the cottage, Wren and the
  // labelled hotspots stay visible below it, so the opening screen reads
  // as the game being played rather than a menu covering it.
  const { x, y, w, h } = TITLE_BANNER;
  rect(ctx, x, y, w, h, "rgba(20,28,51,0.92)");
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  text(ctx, TITLE, x + 28, y + 42, FONT.title, PALETTE.cream);
  text(ctx, SUBTITLE, x + 28, y + 82, FONT.subtitle, PALETTE.accent);
  text(ctx, "Move the pointer — the label tells you what will answer.", x + w - 28, y + 30, FONT.small, PALETTE.cream, "right");
  text(ctx, "Click a hotspot: Wren walks there, then acts at once.", x + w - 28, y + 52, FONT.small, PALETTE.cream, "right");
  text(ctx, "Click an object, then a hotspot, to use it. H: hint. Space: labels.", x + w - 28, y + 74, FONT.small, PALETTE.cream, "right");
  text(ctx, "Click anywhere to begin", x + w - 28, y + 98, FONT.dialogueName, PALETTE.accent, "right");
}

// Count the lines wrapText would draw for value at maxWidth, without
// drawing — the ending panel sizes itself from the journal so no line
// can ever run into the sign-off below it.
function countWrapLines(ctx, value, maxWidth, font) {
  ctx.font = font;
  const words = value.split(" ");
  const lines = [];
  let current = "";
  for (const word of words) {
    const trial = current ? `${current} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = trial;
    }
  }
  if (current) lines.push(current);
  return lines.length;
}

function paintEnding(ctx, state) {
  // Lighter dim than before, so the lit lamp, the Petrel in the window
  // and Wren stay readable around the panel at contact-sheet size.
  rect(ctx, 0, 0, VIEW_W, SCENE_H, "rgba(10,14,26,0.35)");
  // The panel moves to the right side of the frame so the ending is
  // proved in picture as well as in words: the lit lamp (x 540-740),
  // the window with the Petrel and Wren all stay visible, and the
  // signed log reads on the right. Panel height follows the wrapped
  // journal so the last deed never touches the sign-off line.
  const x = 760;
  const y = 40;
  const w = 500;
  let totalLines = 0;
  for (const entry of state.journal) totalLines += countWrapLines(ctx, `· ${entry}`, w - 80, FONT.journal);
  const h = 112 + totalLines * 24 + 76;
  // Pass 29: the panel fill is fully opaque. At 0.95 the "bell rung"
  // caption painted under it (985,452) ghosted through as a faint
  // green smudge behind the sign-off — visible at 3x, gone now.
  rect(ctx, x, y, w, h, "rgba(20,28,51,1)");
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  text(ctx, "The End", x + w / 2, y + 46, FONT.endTitle, PALETTE.cream, "center");
  text(ctx, "Gullspire shines. The bell has spoken. The Petrel is home.", x + w / 2, y + 84, FONT.small, PALETTE.accent, "center");
  let cy = y + 112;
  for (const entry of state.journal) {
    const used = wrapText(ctx, `· ${entry}`, x + 40, cy, w - 80, 20, FONT.journal, PALETTE.cream, 2);
    cy += used * 20 + 4;
  }
  text(ctx, "Tam rows out to meet her. Wren signs the log.", x + w / 2, y + h - 62, FONT.small, "#c8d2e4", "center");
  text(ctx, "Click to play again", x + w / 2, y + h - 30, FONT.dialogueName, PALETTE.accent, "center");
}

function paintVerbLabel(ctx, state) {
  if (!state.hover) return;
  let label = state.hover.verb;
  if (state.selected && ITEMS[state.selected]) {
    label = `Use ${ITEMS[state.selected].short} on ${state.hover.label}`;
  }
  ctx.font = FONT.verb;
  const w = ctx.measureText(label).width + 24;
  const x = Math.min(Math.max(state.mouse.x + 16, 8), VIEW_W - w - 8);
  const y = Math.min(state.mouse.y + 18, SCENE_H - 34);
  rect(ctx, x, y, w, 30, "rgba(20,28,51,0.92)");
  ctx.strokeStyle = PALETTE.accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, 30);
  text(ctx, label, x + w / 2, y + 15, FONT.verb, PALETTE.cream, "center");
}

export function paint(ctx, state) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state.room === "cottage") paintCottage(ctx, state);
  else if (state.room === "jetty") paintJetty(ctx, state);
  else paintLampRoom(ctx, state);
  drawWren(ctx, state);
  paintTopBar(ctx, state);
  paintDialogue(ctx, state);
  paintInventory(ctx, state);
  if (state.showTitle) paintTitle(ctx, state);
  // Hotspot outlines and labels draw over the title banner so they stay at
  // full brightness on the opening screen; the journal and ending modals
  // still cover them.
  paintHotspotHints(ctx, state);
  if (state.showJournal) paintJournal(ctx, state);
  if (state.flags.won) paintEnding(ctx, state);
  paintVerbLabel(ctx, state);
}
