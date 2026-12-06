// story.js — the authored world: three rooms, every hotspot, every item,
// and all dialogue and examine wording. Puzzle logic reads this data;
// it never invents text of its own. Coordinates are on the 1280x556 scene.

export const ROOMS = {
  cottage: { id: "cottage", name: "Keeper's Cottage", objective: "Get the stove going and find a way up to the lamp." },
  jetty: { id: "jetty", name: "Boathouse & Jetty", objective: "See what the boathouse holds, and mind the fog." },
  lamp: { id: "lamp", name: "Lamp Room", objective: "Oil the lamp, free the bell, and light Gullspire." },
};

export const ITEMS = {
  matches: { id: "matches", name: "Matches", short: "matches", icon: "match" },
  kindling: { id: "kindling", name: "Kindling", short: "kindling", icon: "wood" },
  tea: { id: "tea", name: "Mug of tea", short: "mug of tea", icon: "mug" },
  brassKey: { id: "brassKey", name: "Brass key", short: "brass key", icon: "key" },
  oilCan: { id: "oilCan", name: "Oil can", short: "oil can", icon: "can" },
  shears: { id: "shears", name: "Kitchen shears", short: "shears", icon: "shears" },
  logbook: { id: "logbook", name: "Logbook", short: "logbook", icon: "book" },
};

// Each hotspot: rect on the scene, a plain label, the verb shown on hover,
// and where Wren stands to use it. visibleWhen(state) hides taken objects.
export const HOTSPOTS = {
  cottage: [
    { id: "stove", label: "stove", verb: "Look at stove", rect: [150, 300, 210, 180], stand: [280, 470], kind: "object" },
    { id: "mantel", label: "mantel", verb: "Look at mantel", rect: [120, 180, 260, 60], stand: [250, 470], kind: "object" },
    { id: "drawer", label: "kitchen drawer", verb: "Open kitchen drawer", rect: [520, 330, 150, 90], stand: [590, 470], kind: "object" },
    { id: "logbookDesk", label: "logbook", verb: "Read logbook", rect: [760, 320, 170, 80], stand: [840, 470], kind: "object" },
    { id: "kettle", label: "kettle", verb: "Look at kettle", rect: [180, 240, 90, 70], stand: [280, 470], kind: "object" },
    { id: "doorJetty", label: "door to jetty", verb: "Go to the jetty", rect: [1120, 200, 120, 280], stand: [1130, 470], kind: "exit", to: "jetty" },
  ],
  jetty: [
    { id: "tam", label: "Tam Orr", verb: "Talk to Tam", rect: [880, 260, 120, 220], stand: [830, 480], kind: "npc" },
    { id: "woodpile", label: "woodpile", verb: "Look at woodpile", rect: [180, 330, 240, 120], stand: [300, 480], kind: "object" },
    { id: "cupboard", label: "boathouse cupboard", verb: "Look at cupboard", rect: [480, 260, 150, 190], stand: [550, 480], kind: "object" },
    { id: "boat", label: "rowboat", verb: "Look at rowboat", rect: [960, 400, 260, 90], stand: [900, 490], kind: "object" },
    { id: "doorCottage", label: "cottage door", verb: "Go into the cottage", rect: [40, 220, 110, 240], stand: [150, 480], kind: "exit", to: "cottage" },
    { id: "towerDoor", label: "tower door", verb: "Climb to the lamp room", rect: [700, 180, 120, 280], stand: [760, 480], kind: "exit", to: "lamp" },
  ],
  lamp: [
    { id: "lampUnit", label: "lamp", verb: "Look at lamp", rect: [540, 120, 200, 220], stand: [640, 460], kind: "object" },
    { id: "bellRope", label: "fog bell rope", verb: "Look at bell rope", rect: [920, 140, 130, 300], stand: [940, 460], kind: "object" },
    { id: "windowSea", label: "window", verb: "Look out to sea", rect: [120, 140, 240, 200], stand: [240, 460], kind: "object" },
    { id: "oilShelf", label: "oil shelf", verb: "Look at oil shelf", rect: [160, 380, 200, 70], stand: [260, 470], kind: "object" },
    { id: "stairsDown", label: "stairs down", verb: "Go down to the jetty", rect: [1080, 320, 150, 160], stand: [1100, 470], kind: "exit", to: "jetty" },
  ],
};

export const EXAMINE = {
  stoveCold: "The stove is stone cold. It wants kindling first, then a match. No kindling, no tea — and Tam will not row for a keeper who cannot make tea.",
  stoveKindling: "Kindling is laid in the stove, dry and ready. A match would take now.",
  stoveLit: "The stove ticks and glows. The kettle is coming to the boil.",
  stoveDone: "The stove is lit and warm. That part of the evening is done.",
  mantelMatches: "A box of matches sits on the mantel, next to a chipped cup. Keeper's matches — take them.",
  mantelEmpty: "The mantel is bare now but for the chipped cup.",
  drawerShears: "Inside the drawer: kitchen shears, a stub of pencil, and twine. The shears look sharp enough for rope.",
  drawerEmpty: "The drawer holds only the pencil stub and twine now.",
  kettleCold: "The kettle is full and cold. It will not boil on good intentions.",
  kettleHot: "The kettle sings. One mug of strong tea, ready to pour.",
  kettleEmpty: "The kettle is empty. The tea is already poured.",
  woodpile: "Split kindling under a tarpaulin, kept dry for the stove. Take an armful.",
  woodpileEmpty: "The woodpile is lower now. What is left is damp at the edges.",
  cupboardLocked: "A stout cupboard, locked. Through the keyhole: the shape of an oil can. The brass key must live somewhere.",
  cupboardOpen: "The cupboard stands open. The oil can is gone — carried up, as it should be.",
  boat: "Tam's rowboat, oars shipped, ready to meet the Petrel. He will not push off into fog with a dark lamp above him.",
  tamCold: "Tam Orr, ferryman, hat pulled low against the cold. He has been waiting on the jetty since dusk.",
  lampDry: "The great lamp, lens clean, reservoir dry as a bone. Oil first. A dry lamp lit is a cracked lamp.",
  lampOiled: "Oil glints in the reservoir and the wick is trimmed. It only wants a match now.",
  lampLit: "The lamp burns steady and bright, throwing its beam across the fog. Gullspire is lit.",
  bellTangled: "The bell rope is fouled with gull-nest twine and feathers. Pulling now would jam it worse. It needs cutting free.",
  bellFree: "The rope hangs clean and free. One good pull would ring the fog bell.",
  bellRung: "The bell has rung, deep and slow. Its note is still rolling over the water.",
  windowFog: "Fog, thick as wool. Somewhere out there the mail boat Petrel is feeling her way in, listening for the bell and watching for the light.",
  windowLit: "The beam sweeps the fog. Out in the murk, a small answering light blinks back.",
  oilShelf: "Empty oil tins, a funnel, and a rag. Everything here smells of paraffin and years of Tuesdays.",
};

export const DIALOGUE = {
  opening: [
    { speaker: "Wren", line: "Fog's coming in fast. The Petrel will be feeling for the jetty by full dark." },
    { speaker: "Wren", line: "Lamp dark, bell jammed, stove cold. Right. One thing at a time, Wren." },
  ],
  tamBefore: [
    { speaker: "Tam", line: "Evening, keeper. Cold enough to freeze the fog itself, this." },
    { speaker: "Wren", line: "Evening, Tam. Petrel's due tonight. Lamp's dark and the bell rope's in a tangle." },
    { speaker: "Tam", line: "Then she's blind and deaf out there. I'd row to meet her — if I could see, and if my hands worked." },
    { speaker: "Tam", line: "A mug of something hot would thaw these fingers. Stove's cold, I take it?" },
  ],
  tamTea: [
    { speaker: "Wren", line: "Here. Strong tea, mind it's hot." },
    { speaker: "Tam", line: "Ah — that's the stuff. You remembered how I take it. Thank you, Wren." },
    { speaker: "Tam", line: "Take this brass key. Boathouse cupboard — the oil can's locked in there since the gulls nested." },
    { speaker: "Tam", line: "And Wren — that bell rope. It's not just tangled, it's fouled with nest twine. You'll want shears, not a hard pull." },
  ],
  tamAfterKey: [
    { speaker: "Tam", line: "Tea's doing its work. Cupboard's yours now — oil can, up the tower, light her up." },
    { speaker: "Wren", line: "And cut the bell rope free before I ring it. I heard you." },
  ],
  tamAfterLit: [
    { speaker: "Tam", line: "There she shines. I can see the Petrel's light answering. I'll row out now." },
    { speaker: "Wren", line: "Steady as she goes, Tam. Mind the rocks off the point." },
  ],
  ending: [
    { speaker: "Wren", line: "Lamp lit. Bell rung. And there's the Petrel, answering with her horn." },
    { speaker: "Wren", line: "Log it, Wren. 'Lit Gullspire, freed the bell, saw the Petrel home.' Then sign it." },
  ],
};

export const WRONG_USE = {
  matchesOnDryLamp: "No. Lighting a dry lamp cracks the glass. Oil first — the can is locked in the boathouse cupboard.",
  matchesOnStoveNoKindling: "A match alone will not catch on cold iron. The stove wants kindling first.",
  kindlingOnLamp: "Kindling in the lamp would smoke the lens black. The lamp drinks oil, not firewood.",
  teaOnStove: "Pouring good tea on the stove helps nobody. Tam is the one freezing on the jetty.",
  shearsOnLamp: "The wick is already trimmed. The shears are for the tangled bell rope, not the lamp.",
  keyOnStove: "The brass key opens the boathouse cupboard. The stove opens with a match and kindling.",
  oilOnStove: "Oil on the stove would flare the cottage. The stove wants kindling and a match.",
  pullBellTangled: "The rope gives a dull creak and sticks. The nest twine has it fast — cut it free first.",
  default: "That does not belong there. Think about what the thing is for.",
};

export const JOURNAL_SEED = [
  "6 Dec, dusk. Relief keeper Wren on duty. Fog rising. Petrel due tonight.",
  "Lamp dark, bell rope fouled, stove cold. Start with the stove.",
];

export const JOURNAL_DEEDS = {
  stoveLit: "Lit the cottage stove and boiled the kettle.",
  teaGiven: "Took hot tea to Tam on the jetty. He gave me the brass cupboard key.",
  oilTaken: "Unlocked the boathouse cupboard and took the oil can.",
  lampLit: "Oiled and lit the Gullspire lamp.",
  bellRung: "Cut the bell rope free of nest twine and rang the fog bell.",
  signed: "Signed: Wren, relief keeper. Petrel seen home.",
};
