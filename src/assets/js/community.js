// community.js: news, ideas board, in-game sign-in and problem reports (talks to site-api at /api/).
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
const when = (iso) => new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
async function api(path, opts = {}) {
  const r = await fetch("/api" + path, { credentials: "same-origin", ...opts,
    headers: { "X-LMC": "1", ...(opts.body ? { "Content-Type": "application/json" } : {}), ...(opts.headers || {}) } });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Something went wrong. Try again in a bit.");
  return d;
}
const STATUS = { open: "Open", planned: "Planned", doing: "Being built", done: "Done", pending: "Waiting for approval" };

/* ---- news ---- */
const newsBox = $("[data-news]"), teaser = $("[data-news-teaser]");
if (newsBox || teaser) api("/news").then((items) => {
  if (newsBox) newsBox.innerHTML = items.length ? items.map((n) => `
    <article class="news-item" id="news-${n.id}">
      <header>${n.pinned ? '<span class="badge">Pinned</span>' : ""}<h2>${esc(n.title)}</h2><time datetime="${esc(n.created)}">${when(n.created)}</time></header>
      <div class="news-body">${n.html}</div>
    </article>`).join("") : `<p class="muted">No news yet.</p>`;
  if (teaser) teaser.innerHTML = items.slice(0, 2).map((n) => `
    <a class="news-mini" href="/news/#news-${n.id}"><strong>${esc(n.title)}</strong><span class="muted">${when(n.created)}</span></a>`).join("") || `<p class="muted">No news yet.</p>`;
  if (location.hash.startsWith("#news-")) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}).catch(() => { if (newsBox) newsBox.innerHTML = `<p class="muted">News couldn't load right now.</p>`; if (teaser) teaser.innerHTML = ""; });

/* ---- ideas teaser on the home page ---- */
const ideasTeaser = $("[data-ideas-teaser]");
if (ideasTeaser) api("/ideas").then((d) => {
  const open = d.ideas.filter((i) => ["open", "planned", "doing"].includes(i.status)).slice(0, 4);
  ideasTeaser.innerHTML = open.map((i) => `<li><span class="who">${esc(i.title)}</span><span class="what">${esc(STATUS[i.status])}</span><span class="num">${i.votes} ▲</span></li>`).join("")
    || `<li class="muted">No ideas yet. Be the first to suggest one!</li>`;
}).catch(() => { ideasTeaser.innerHTML = ""; });

/* ---- sign-in with an in-game code ---- */
let me = null;
const signin = $("[data-signin]");
async function refreshMe() { try { me = (await api("/me")).player; } catch { me = null; } return me; }
function renderSignin() {
  const mc = $("[data-mc]"); if (mc && me) { mc.value = me; mc.readOnly = true; }
  const form = $("[data-idea-form]"); if (form) form.hidden = !me;
  if (!signin) return;
  if (me) {
    signin.innerHTML = `<p class="signed">Signed in as <strong>${esc(me)}</strong> <button class="btn btn-ghost btn-sm" data-out>Sign out</button></p>`;
    $("[data-out]", signin).onclick = async () => { await api("/logout", { method: "POST" }); me = null; renderSignin(); loadIdeas(); };
  } else {
    signin.innerHTML = `<div><strong>Want to vote or add an idea?</strong> Sign in with your Minecraft account. No password needed.</div>
      <button class="btn btn-primary" data-code>Get a sign-in code</button>`;
    $("[data-code]", signin).onclick = startLink;
  }
}
async function startLink() {
  try {
    const { code } = await api("/login/start", { method: "POST" });
    signin.innerHTML = `<div class="link-steps">
      <p><strong>1.</strong> Join the server. <strong>2.</strong> Type this in chat:</p>
      <p class="link-code"><code>/link ${esc(code)}</code> <button class="copy" data-copy="/link ${esc(code)}">Copy</button></p>
      <p class="muted"><span class="spinner" aria-hidden="true"></span> Waiting for you in the game… (the code works for 15 minutes)</p></div>`;
    $("[data-copy]", signin).onclick = (e) => { navigator.clipboard?.writeText(e.target.dataset.copy); e.target.textContent = "Copied!"; };
    const t0 = Date.now();
    const tick = async () => {
      if (await refreshMe()) { renderSignin(); loadIdeas(); return; }
      if (Date.now() - t0 < 15 * 60 * 1000) setTimeout(tick, 3000); else renderSignin();
    };
    setTimeout(tick, 3000);
  } catch (e) { signin.insertAdjacentHTML("beforeend", `<p class="form-msg bad">${esc(e.message)}</p>`); }
}

/* ---- ideas board ---- */
const list = $("[data-ideas]");
let ideas = [], filter = "all", sort = "top";
async function loadIdeas() {
  if (!list) return;
  try {
    const d = await api("/ideas"); ideas = d.ideas; me = d.me;
    const pend = $("[data-pending]");
    if (pend) pend.innerHTML = d.mine_pending.map((i) => `<li>⏳ <strong>${esc(i.title)}</strong> is waiting for an admin to check it.</li>`).join("");
    drawIdeas();
  } catch (e) { list.innerHTML = `<li class="muted">${esc(e.message)}</li>`; }
}
function drawIdeas() {
  let rows = ideas.filter((i) => filter === "all" || i.status === filter);
  if (sort === "new") rows = [...rows].sort((a, b) => b.created.localeCompare(a.created));
  list.innerHTML = rows.map((i) => `
    <li class="idea status-${esc(i.status)}">
      <button class="vote ${i.mine ? "on" : ""}" data-vote="${i.id}" ${i.status === "done" ? "disabled" : ""} aria-pressed="${i.mine}" aria-label="Vote for ${esc(i.title)}">
        <span aria-hidden="true">▲</span><strong>${i.votes}</strong></button>
      <div class="idea-main">
        <h3><span class="idea-n">#${i.id}</span> ${esc(i.title)} <span class="status">${esc(STATUS[i.status] || i.status)}</span></h3>
        ${i.body ? `<p>${esc(i.body)}</p>` : ""}
        ${i.note ? `<p class="admin-note"><strong>Admin:</strong> ${esc(i.note)}</p>` : ""}
        <p class="muted small">from ${esc(i.author)} · ${when(i.created)}${i.status !== "done" ? ` · in-game: <code>/vote ${i.id}</code>` : ""}</p>
      </div>
    </li>`).join("") || `<li class="muted">Nothing here yet.</li>`;
}
if (list) {
  list.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-vote]"); if (!b) return;
    if (!me) { signin?.scrollIntoView({ behavior: "smooth", block: "center" }); signin?.classList.add("flash"); setTimeout(() => signin?.classList.remove("flash"), 1200); return; }
    b.disabled = true;
    try { const r = await api(`/ideas/${b.dataset.vote}/vote`, { method: "POST" }); const i = ideas.find((x) => x.id == b.dataset.vote); i.votes = r.votes; i.mine = r.voted; drawIdeas(); }
    catch (err) { alert(err.message); b.disabled = false; }
  });
  $$("[data-filter] .chip").forEach((c) => c.onclick = () => { $$("[data-filter] .chip").forEach((x) => x.classList.toggle("on", x === c)); filter = c.dataset.f; drawIdeas(); });
  $$("[data-sort] .chip").forEach((c) => c.onclick = () => { $$("[data-sort] .chip").forEach((x) => x.classList.toggle("on", x === c)); sort = c.dataset.s; drawIdeas(); });
  const form = $("[data-idea-form]");
  form?.addEventListener("submit", async (e) => {
    e.preventDefault(); const msg = $("[data-msg]", form), fd = new FormData(form);
    try { await api("/ideas", { method: "POST", body: JSON.stringify({ title: fd.get("title"), body: fd.get("body") }) });
      form.reset(); msg.className = "form-msg good"; msg.textContent = "Thanks! It'll show up once an admin checks it."; loadIdeas(); }
    catch (err) { msg.className = "form-msg bad"; msg.textContent = err.message; }
  });
}
if (signin || list) refreshMe().then(() => { renderSignin(); loadIdeas(); });

/* ---- problem reports ---- */
const report = $("[data-report]");
if (report) {
  refreshMe().then(renderSignin);
  report.addEventListener("submit", async (e) => {
    e.preventDefault(); const msg = $("[data-msg]", report), fd = new FormData(report), btn = $("button[type=submit]", report);
    if ((fd.get("body") || "").trim().length < 5) { msg.className = "form-msg bad"; msg.textContent = "Tell us a little more about what happened."; return; }
    btn.disabled = true;
    try {
      await api("/report", { method: "POST", body: JSON.stringify({ ...Object.fromEntries(fd), page: document.referrer }) });
      report.innerHTML = `<div class="sent"><h2>Thanks, we got it! 👍</h2><p>The admins get a message right away. If you left an email, we'll reply there.</p></div>`;
    } catch (err) { msg.className = "form-msg bad"; msg.textContent = err.message; btn.disabled = false; }
  });
}
