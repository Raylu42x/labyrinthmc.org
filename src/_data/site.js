// Site-wide settings for labyrinthmc.org v2. Edit here, not in the templates.
export default {
  name: "LabyrinthMC",
  short: "LMC",
  tagline: "The Labyrinth co-op's Minecraft server: survival, creative, parkour, PvP and minigames.",
  url: "https://labyrinthmc.org",
  email: "admin@labyrinthmc.org",
  java: { address: "mc.labyrinthmc.org" },
  bedrock: { address: "bedrock.labyrinthmc.org", port: "58543" },
  mapUrl: "https://map.labyrinthmc.org",
  // Served next to the site by nginx, refreshed by /srv/docker/minecraft/tools/site-live.py
  liveUrl: "/live/status.json",
  nav: [
    { label: "Join", url: "/join/" },
    { label: "Worlds", url: "/worlds/" },
    { label: "Map", url: "/map/" },
    { label: "News", url: "/news/" },
    { label: "Ideas", url: "/ideas/" },
    { label: "Gallery", url: "/gallery/" },
    { label: "Rules", url: "/rules/" },
  ],
  more: [
    { label: "Commands", url: "/commands/" },
    { label: "Server status", url: "/status/" },
    { label: "Claims guide", url: "/claims/" },
    { label: "Staff", url: "/staff/" },
    { label: "Change game version", url: "/changeversion/" },
    { label: "Report a problem", url: "/bugs-and-suggestions/" },
  ],
};
