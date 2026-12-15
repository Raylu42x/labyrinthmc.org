// admin.js: the site admin panel (/admin/). Every call goes to site-api /api/admin/* with the admin session cookie.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ESC = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
const when = (iso) => iso ? new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";
async function api(path, opts = {}) {
  const isForm = opts.body instanceof FormData;
  const r = await fetch("/api" + path, { credentials: "same-origin", ...opts,
    headers: { "X-LMC": "1", ...(opts.body && !isForm ? { "Content-Type": "application/json" } : {}) } });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== "/admin/login") { showLogin(); throw new Error("Signed out. Sign in again."); }
  if (!r.ok) throw new Error(d.error || `Error ${r.status}`);
  return d;
}
const say = (el, text, ok = true) => { el.className = "form-msg " + (ok ? "good" : "bad"); el.textContent = text; if (ok) setTimeout(() => { if (el.textContent === text) el.textContent = ""; }, 4000); };

function showLogin() { $("[data-login]").hidden = false; $("[data-app]").hidden = true; }
async function showApp(name) {
  $("[data-login]").hidden = true; $("[data-app]").hidden = false; $("[data-who]").textContent = name;
  loadNews(); loadIdeas(); loadReports(); loadPages(); loadGallery(); build();
}

$("[data-login-form]").addEventListener("submit", async (e) => {
  e.preventDefault(); const fd = new FormData(e.target), msg = $("[data-msg]", e.target);
  try { const r = await api("/admin/login", { method: "POST", body: JSON.stringify(Object.fromEntries(fd)) }); e.target.reset(); showApp(r.name); }
  catch (err) { say(msg, err.message, false); }
});
$("[data-logout]").onclick = async () => { await api("/logout", { method: "POST" }).catch(() => {}); showLogin(); };
$$("[data-tab]").forEach((t) => t.onclick = () => {
  $$("[data-tab]").forEach((x) => x.classList.toggle("on", x === t));
  $$("[data-panel]").forEach((p) => p.hidden = p.dataset.panel !== t.dataset.tab);
});

/* build status line */
async function build() {
  try {
    const b = await api("/admin/build");
    const last = (b.log || []).filter((l) => /published|FAILED/.test(l)).pop() || "";
    $("[data-build]").textContent = b.pending ? "⏳ Site update queued, it goes live within a minute or two." : last ? `Last site update: ${last.replace(/^\[([^\]]+)\].*?(published|BUILD FAILED.*)$/, (m, t, s) => new Date(t).toLocaleString() + " · " + s)}` : "";
  } catch {}
  setTimeout(build, 15000);
}

/* news */
let news = [];
const nf = $("[data-news-form]");
async function loadNews() {
  news = await api("/admin/news");
  $("[data-news-list]").innerHTML = news.map((n) => `<li class="card">
    <div><strong>${esc(n.title)}</strong> ${n.pinned ? '<span class="badge">Pinned</span>' : ""} ${n.published ? "" : '<span class="badge warn">Draft</span>'} ${n.in_game ? '<span class="badge">Hub</span>' : ""}
    <div class="muted small">${when(n.created)} · ${esc(n.author)}</div></div>
    <div class="row-actions"><button class="btn btn-ghost btn-sm" data-edit="${n.id}">Edit</button><button class="btn btn-ghost btn-sm danger" data-del="${n.id}">Delete</button></div></li>`).join("") || `<li class="muted">No posts yet.</li>`;
}
function editNews(n) {
  nf.id.value = n?.id || ""; nf.title.value = n?.title || ""; nf.body.value = n?.body || "";
  nf.published.checked = n ? !!n.published : true; nf.pinned.checked = !!n?.pinned; nf.in_game.checked = n ? !!n.in_game : true;
  $("[data-news-heading]").textContent = n ? "Edit post" : "New post"; nf.scrollIntoView({ behavior: "smooth" });
}
$("[data-news-new]").onclick = () => editNews(null);
$("[data-news-list]").addEventListener("click", async (e) => {
  const ed = e.target.closest("[data-edit]"), del = e.target.closest("[data-del]");
  if (ed) editNews(news.find((n) => n.id == ed.dataset.edit));
  if (del && confirm("Delete this post?")) { await api(`/admin/news/${del.dataset.del}`, { method: "DELETE" }); loadNews(); }
});
nf.addEventListener("submit", async (e) => {
  e.preventDefault(); const msg = $("[data-msg]", nf);
  const body = { id: nf.id.value || null, title: nf.title.value, body: nf.body.value, published: nf.published.checked, pinned: nf.pinned.checked, in_game: nf.in_game.checked };
  try { await api("/admin/news", { method: "POST", body: JSON.stringify(body) }); say(msg, "Saved. It's live now."); editNews(null); loadNews(); }
  catch (err) { say(msg, err.message, false); }
});

/* ideas */
const ST = ["pending", "open", "planned", "doing", "done", "declined", "hidden"];
async function loadIdeas() {
  const ideas = await api("/admin/ideas");
  const pend = ideas.filter((i) => i.status === "pending").length;
  $('[data-count="ideas"]').textContent = pend ? pend : "";
  $("[data-ideas-list]").innerHTML = ideas.map((i) => `<li class="card idea-admin ${i.status === "pending" ? "is-new" : ""}" data-id="${i.id}">
    <div class="grow">
      <div class="muted small">#${i.id} · from ${esc(i.author)} · ${when(i.created)} · ${i.votes} vote${i.votes == 1 ? "" : "s"}</div>
      <input class="title-in" name="title" value="${esc(i.title)}" maxlength="80">
      <textarea name="body" rows="2" maxlength="1000">${esc(i.body)}</textarea>
      <input name="note" value="${esc(i.note)}" maxlength="500" placeholder="Reply shown to everyone (optional)">
    </div>
    <div class="side">
      <select name="status">${ST.map((s) => `<option ${s === i.status ? "selected" : ""}>${s}</option>`).join("")}</select>
      ${i.status === "pending" ? `<button class="btn btn-primary btn-sm" data-approve>Approve</button>` : ""}
      <button class="btn btn-ghost btn-sm" data-save>Save</button>
      <button class="btn btn-ghost btn-sm danger" data-remove>Delete</button>
      <span class="form-msg" data-msg></span>
    </div></li>`).join("") || `<li class="muted">No ideas yet.</li>`;
}
$("[data-ideas-list]").addEventListener("click", async (e) => {
  const li = e.target.closest("[data-id]"); if (!li) return; const id = li.dataset.id, msg = $("[data-msg]", li);
  const val = (n) => $(`[name=${n}]`, li).value;
  try {
    if (e.target.closest("[data-approve]")) { $("[name=status]", li).value = "open"; }
    if (e.target.closest("[data-approve],[data-save]")) {
      await api(`/admin/ideas/${id}`, { method: "PUT", body: JSON.stringify({ title: val("title"), body: val("body"), note: val("note"), status: val("status") }) });
      say(msg, "Saved"); loadIdeas();
    }
    if (e.target.closest("[data-remove]") && confirm("Delete this idea and its votes?")) { await api(`/admin/ideas/${id}`, { method: "DELETE" }); loadIdeas(); }
  } catch (err) { say(msg, err.message, false); }
});

/* reports */
async function loadReports() {
  const rs = await api("/admin/reports");
  const n = rs.filter((r) => r.status === "new").length; $('[data-count="reports"]').textContent = n || "";
  $("[data-reports-list]").innerHTML = rs.map((r) => `<li class="card report ${r.status === "new" ? "is-new" : ""}" data-id="${r.id}">
    <div class="grow"><div class="muted small">#${r.id} · ${esc(r.kind)} · ${when(r.created)} · ${esc(r.name || "")} ${r.mc ? `(${esc(r.mc)})` : ""} ${r.email ? `· <a href="mailto:${esc(r.email)}">${esc(r.email)}</a>` : ""}</div>
    <p class="pre">${esc(r.body)}</p>${r.page ? `<div class="muted small">from page: ${esc(r.page)}</div>` : ""}</div>
    <div class="side">${r.status === "new" ? `<button class="btn btn-primary btn-sm" data-st="done">Mark done</button><button class="btn btn-ghost btn-sm" data-st="wontfix">Won't fix</button>`
      : `<span class="badge">${esc(r.status)}</span><button class="btn btn-ghost btn-sm" data-st="new">Reopen</button>`}</div></li>`).join("") || `<li class="muted">No reports. 🎉</li>`;
}
$("[data-reports-list]").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-st]"); if (!b) return;
  await api(`/admin/reports/${b.closest("[data-id]").dataset.id}`, { method: "PUT", body: JSON.stringify({ status: b.dataset.st }) }); loadReports();
});

/* pages */
let pages = [];
const pick = $("[data-page-pick]"), text = $("[data-page-text]");
async function loadPages() {
  pages = await api("/admin/pages");
  pick.innerHTML = pages.map((p) => `<option value="${esc(p.name)}">${esc(p.title)} · ${esc(p.url)}</option>`).join("");
  openPage();
}
async function openPage() {
  const p = pages.find((x) => x.name === pick.value); if (!p) return;
  text.value = (await api(`/admin/pages/${p.name}`)).content;
  const view = $("[data-page-view]"); view.hidden = p.name === "banner.md"; view.href = p.url;
}
pick.onchange = openPage;
$("[data-page-save]").onclick = async (e) => {
  const msg = $("[data-msg]", e.target.closest(".card"));
  try { await api(`/admin/pages/${pick.value}`, { method: "PUT", body: JSON.stringify({ content: text.value }) }); say(msg, "Saved. The site updates in about a minute."); build(); }
  catch (err) { say(msg, err.message, false); }
};

/* gallery */
async function loadGallery() {
  const g = await api("/admin/gallery");
  $("[data-gallery-list]").innerHTML = g.map((p) => `<figure class="card" data-file="${esc(p.file)}">
    <img src="${esc(p.url)}" alt="" loading="lazy">
    <input value="${esc(p.description)}" maxlength="200" placeholder="Caption">
    <div class="row-actions"><button class="btn btn-ghost btn-sm" data-cap>Save caption</button><button class="btn btn-ghost btn-sm danger" data-rm>Remove</button></div></figure>`).join("");
}
$("[data-gallery-list]").addEventListener("click", async (e) => {
  const fig = e.target.closest("[data-file]"); if (!fig) return; const f = encodeURIComponent(fig.dataset.file);
  if (e.target.closest("[data-cap]")) { await api(`/admin/gallery/${f}`, { method: "PUT", body: JSON.stringify({ description: $("input", fig).value }) }); e.target.textContent = "Saved ✓"; build(); }
  if (e.target.closest("[data-rm]") && confirm("Remove this photo from the gallery?")) { await api(`/admin/gallery/${f}`, { method: "DELETE" }); fig.remove(); build(); }
});
$("[data-gallery-form]").addEventListener("submit", async (e) => {
  e.preventDefault(); const msg = $("[data-msg]", e.target), btn = $("button", e.target);
  btn.disabled = true; say(msg, "Uploading…");
  try { await api("/admin/gallery", { method: "POST", body: new FormData(e.target) }); e.target.reset(); say(msg, "Added. It shows on the site in about a minute."); loadGallery(); build(); }
  catch (err) { say(msg, err.message, false); }
  btn.disabled = false;
});

api("/admin/me").then((r) => r.admin ? showApp(r.admin) : showLogin()).catch(showLogin);
