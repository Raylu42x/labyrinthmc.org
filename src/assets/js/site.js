// LabyrinthMC v2 front-end. No dependencies. Everything degrades: the site reads fine without JS.
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch {} },
};

/* header: solid once scrolled (home hero is transparent) */
const header = $("[data-header]");
const onScroll = () => { header?.classList.toggle("scrolled", scrollY > 40); if (scrollY > 40) document.body.classList.add("scrolled-page"); };
addEventListener("scroll", onScroll, { passive: true }); onScroll();

/* mobile menu + "More" dropdown */
const navToggle = $("[data-nav-toggle]"), navMenu = $("[data-nav-menu]");
navToggle?.addEventListener("click", () => {
  const open = navToggle.getAttribute("aria-expanded") !== "true";
  navToggle.setAttribute("aria-expanded", String(open));
  navMenu.classList.toggle("open", open);
  header.classList.toggle("scrolled", open || scrollY > 40);
});
const moreBtn = $("[data-more-toggle]"), moreMenu = $("[data-more-menu]");
moreBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  const open = moreBtn.getAttribute("aria-expanded") !== "true";
  moreBtn.setAttribute("aria-expanded", String(open)); moreMenu.classList.toggle("open", open);
});
document.addEventListener("click", () => { moreBtn?.setAttribute("aria-expanded", "false"); moreMenu?.classList.remove("open"); });

/* theme toggle: auto -> opposite of current -> saved */
$("[data-theme-toggle]")?.addEventListener("click", () => {
  const root = document.documentElement;
  const dark = root.dataset.theme === "dark" || (root.dataset.theme !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  root.dataset.theme = dark ? "light" : "dark"; store.set("theme", root.dataset.theme);
});

/* announcement banner, dismissible per announcement id */
const banner = $("#site-banner");
if (banner && store.get("banner-dismissed") !== banner.dataset.bannerId) {
  banner.hidden = false;
  $(".site-banner-dismiss", banner).addEventListener("click", () => { store.set("banner-dismissed", banner.dataset.bannerId); banner.remove(); });
}

/* copy buttons */
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-copy]"); if (!b) return;
  try { await navigator.clipboard.writeText(b.dataset.copy); } catch { return; }
  b.classList.remove("copied"); void b.offsetWidth; b.classList.add("copied");
  setTimeout(() => b.classList.remove("copied"), 950);
});

/* scroll reveal */
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } }), { rootMargin: "0px 0px -8% 0px" });
  $$(".reveal").forEach((el, i) => { el.style.transitionDelay = `${(i % 4) * 60}ms`; io.observe(el); });
} else $$(".reveal").forEach((el) => el.classList.add("in"));

/* live server data: /live/status.json, written every minute on the server (tools/site-live.py) */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ago = (iso) => {
  const s = Math.max(0, (Date.now() - new Date(iso)) / 1000);
  if (s < 90) return "just now"; if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`; const d = Math.round(s / 86400); return d === 1 ? "yesterday" : `${d} days ago`;
};
const set = (k, html, cls) => $$(`[data-live="${k}"]`).forEach((el) => { el.innerHTML = html; if (cls !== undefined) el.className = `stat-value ${cls}`; });

async function live() {
  let d;
  try {
    const r = await fetch("/live/status.json", { cache: "no-store" });
    if (!r.ok) throw 0; d = await r.json();
  } catch { return renderPill(null); }
  const stale = Date.now() - new Date(d.updated) > 5 * 60 * 1000;
  const up = d.online && !stale;
  renderPill(d, up);
  set("state", up ? "Online" : "Offline", up ? "good" : "bad");
  set("online", up ? `${d.players.count}<span class="muted" style="font-size:.6em"> / ${d.players.max}</span>` : "0");
  set("version", `${esc(d.version.java)}<span class="muted" style="font-size:.55em"> + Bedrock</span>`);
  const tps = Number(d.tps);
  set("tps", up && tps ? (tps >= 19 ? "Smooth" : tps >= 15 ? "A bit laggy" : "Laggy") : "—", tps >= 19 ? "good" : tps >= 15 ? "warn" : "bad");
  set("players", up && d.players.list.length
    ? d.players.list.map((p) => `<li><img src="${esc(p.head || "/assets/steve.svg")}" alt="" width="28" height="28" loading="lazy">${esc(p.name)}<span class="world">${esc(p.world || "")}</span></li>`).join("")
    : `<li class="muted">${up ? "No one's on right now." : "The server is offline right now."}${(d.recent || []).length ? " Recently played:" : ""}</li>` +
      (d.recent || []).map((p) => `<li class="recent"><img src="${esc(p.head || "/assets/steve.svg")}" alt="" width="28" height="28" loading="lazy">${esc(p.name)}<span class="world">${ago(p.seen)}</span></li>`).join(""));
  set("updated", `Updated ${ago(d.updated)}.`);
  set("parkour", (d.parkour || []).slice(0, 5).map((r) => `<li><span class="who">${esc(r.player)}</span><span class="what">${esc(r.course)}</span><span class="num">${esc(r.time)}</span></li>`).join("") || `<li class="muted">No records yet.</li>`);
  set("jobs", (d.jobs || []).slice(0, 5).map((r) => `<li><span class="who">${esc(r.player)}</span><span class="what">${esc(r.job)}</span><span class="num">lv ${esc(r.level)}</span></li>`).join("") || `<li class="muted">No jobs data yet.</li>`);
  set("checks", (d.checks || []).map((c) => `<li><span class="dot ${c.ok ? "on" : "off"}"></span><span class="label">${esc(c.label)}</span><span class="detail">${esc(c.detail || (c.ok ? "OK" : "Down"))}</span></li>`).join(""));
  set("uptime", up ? esc(d.uptime || "—") : "—");
  set("bedrockv", esc(d.version.bedrock || "—"));
}
function renderPill(d, up) {
  const pill = $("[data-live-pill]"), txt = $("[data-live-pill-text]"), hero = $("[data-live-hero]"), dot = $("[data-live-dot]");
  const cls = d ? (up ? "is-online" : "is-offline") : "";
  pill?.classList.remove("is-online", "is-offline"); if (cls) pill?.classList.add(cls);
  if (txt) txt.textContent = !d ? "Status unknown" : up ? `${d.players.count} online` : "Offline";
  if (hero && d) hero.textContent = up ? `Online now · ${d.players.count} playing · Minecraft ${d.version.java}` : "Server offline right now";
  if (dot && d) dot.className = `dot ${up ? "on" : "off"}`;
}
live(); setInterval(() => document.visibilityState === "visible" && live(), 30000);

/* gallery lightbox with keyboard + prev/next, deep link #photo-N */
const lb = $("#lightbox");
if (lb) {
  const items = $$(".gallery-img-link");
  let i = 0;
  const show = (n) => {
    i = (n + items.length) % items.length;
    const img = $("img", items[i]);
    $("#lightbox-img").src = img.currentSrc || img.src; $("#lightbox-img").alt = img.alt;
    const cap = items[i].dataset.caption || ""; $("#lightbox-caption").textContent = cap; $("#lightbox-caption").hidden = !cap;
    lb.classList.add("active"); document.body.style.overflow = "hidden";
    history.replaceState(null, "", `#photo-${i}`);
  };
  const close = () => { lb.classList.remove("active"); document.body.style.overflow = ""; history.replaceState(null, "", location.pathname); };
  items.forEach((b, n) => b.addEventListener("click", () => show(n)));
  $("#lightbox-close").addEventListener("click", close);
  $(".lightbox-nav.prev", lb)?.addEventListener("click", (e) => { e.stopPropagation(); show(i - 1); });
  $(".lightbox-nav.next", lb)?.addEventListener("click", (e) => { e.stopPropagation(); show(i + 1); });
  lb.addEventListener("click", (e) => { if (e.target === lb) close(); });
  document.addEventListener("keydown", (e) => {
    if (!lb.classList.contains("active")) return;
    if (e.key === "Escape") close(); if (e.key === "ArrowRight") show(i + 1); if (e.key === "ArrowLeft") show(i - 1);
  });
  const m = location.hash.match(/^#photo-(\d+)$/); if (m && items[+m[1]]) show(+m[1]);
}

/* map page: click to use the map, leaving it (or scrolling away) locks it again */
document.querySelectorAll("[data-map-guard]").forEach((box) => {
  box.querySelector(".map-guard")?.addEventListener("click", () => box.classList.add("active"));
  box.addEventListener("mouseleave", () => box.classList.remove("active"));
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) box.classList.remove("active"); }).observe(box);
});

/* subtle 3D tilt on cards (CSS turns it off for touch screens and reduced motion) */
if (matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches) {
  document.querySelectorAll(".world-card, .game.card, .community-card").forEach((c) => {
    c.addEventListener("pointerenter", () => c.classList.add("tilt"));
    c.addEventListener("pointermove", (e) => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      c.style.setProperty("--ry", `${x * 6}deg`); c.style.setProperty("--rx", `${-y * 6}deg`);
    });
    c.addEventListener("pointerleave", () => { c.style.setProperty("--ry", "0deg"); c.style.setProperty("--rx", "0deg"); });
  });
}
