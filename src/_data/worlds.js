// World cards for the home and worlds pages. `shot` is a photo from tools/world-shots.sh on the
// server (served at /media/world/<shot>.jpg); `map` opens that spot on the live map.
export default [
  {
    id: "survival", name: "Survival", kind: "Survival",
    blurb: "The main world. Build a base, claim your land, join a job and trade at the plaza.",
    warp: "/warp survival", shot: "survival", map: "world:-77:72:-21:120:0.8:1.0:0:0:perspective",
  },
  {
    id: "hub", name: "Rainbow Hub", kind: "Hub",
    blurb: "Where every portal starts: cherry trees, rainbows, a giant unicorn, and doors to every world.",
    warp: "/hub", shot: "hub", map: "hub_rainbow:152:-32:322:75:2.4:0.85:0:0:perspective",
  },
  {
    id: "creative", name: "Creative", kind: "Creative",
    blurb: "Unlimited blocks and tons of builds, a roller coaster and player-made parkour courses.",
    warp: "/warp creative", shot: "creative", map: "creative:150:72:-220:170:0.6:1.0:0:0:perspective",
  },
  {
    id: "parkour", name: "Biome Run", kind: "Parkour",
    blurb: "Courses through every biome, from ice to the End. Beat the record and get on the board.",
    warp: "Hub portal", shot: "parkour", map: "parkour_biome_run_remix:2:97:0:85:0.4:0.95:0:0:perspective",
  },
  {
    id: "smp", name: "SMP", kind: "Vanilla",
    blurb: "Plain vanilla survival with lots of room to explore. No plugins doing the work for you.",
    warp: "/warp smpworld", shot: "hero",
  },
  {
    id: "nether", name: "Nether & End", kind: "Dimensions",
    blurb: "The survival world's Nether and End, with the gold farm and the enderman XP farm.",
    warp: "/warp goldfarm", shot: "end", map: "world_nether:89:215:-14:80:1.0:1.0:0:0:perspective",
  },
];
