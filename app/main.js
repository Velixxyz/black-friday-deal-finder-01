import { deals } from "./data.js";

const app = document.getElementById("app");
const checkedLine = document.getElementById("checked-line");

const money = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pctOff = (d) => Math.round((1 - d.price / d.was) * 100);
const saved = (d) => d.was - d.price;

const state = { q: "", cat: "All", store: "All", minOff: 0, sort: "pct" };

const categories = ["All", ...new Set(deals.map((d) => d.category))].sort((a, b) =>
  a === "All" ? -1 : b === "All" ? 1 : a.localeCompare(b),
);
const stores = ["All", ...new Set(deals.map((d) => d.store))].sort((a, b) =>
  a === "All" ? -1 : b === "All" ? 1 : a.localeCompare(b),
);

function latestCheck() {
  return deals.map((d) => d.checked).sort().at(-1);
}

function fmtChecked(iso) {
  const d = new Date(iso);
  return d.toLocaleString("en-US", {
    month: "short", day: "numeric", year: "numeric",
    hour: "numeric", minute: "2-digit", timeZoneName: "short", timeZone: "UTC",
  });
}

function filtered() {
  const q = state.q.trim().toLowerCase();
  let list = deals.filter((d) => {
    if (state.cat !== "All" && d.category !== state.cat) return false;
    if (state.store !== "All" && d.store !== state.store) return false;
    if (pctOff(d) < state.minOff) return false;
    if (q && !(d.title + " " + d.store + " " + d.category + " " + d.signal).toLowerCase().includes(q)) return false;
    return true;
  });
  const by = {
    pct: (a, b) => pctOff(b) - pctOff(a) || saved(b) - saved(a),
    saved: (a, b) => saved(b) - saved(a) || pctOff(b) - pctOff(a),
    price: (a, b) => a.price - b.price || pctOff(b) - pctOff(a),
    store: (a, b) => a.store.localeCompare(b.store) || pctOff(b) - pctOff(a),
  };
  return list.sort(by[state.sort] || by.pct);
}

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function card(d) {
  return `<article class="card">
    <div class="cat">${esc(d.category)} · ${esc(d.store)}</div>
    <h2><a href="#/deal/${d.id}">${esc(d.title)}</a></h2>
    <div class="prices">
      <span class="now">${money(d.price)}</span>
      <span class="was">${money(d.was)}</span>
      <span class="save">Save ${money(saved(d))}</span>
      <span class="pct">−${pctOff(d)}%</span>
    </div>
    <p class="signal">${esc(d.signal)}</p>
    <p class="checked">Checked ${fmtChecked(d.checked)} · Source: ${esc(d.source)} · usual price ${money(d.was)}</p>
    <a class="btn" href="${esc(d.url)}" target="_blank" rel="noopener">See it at ${esc(d.store)} ↗</a>
  </article>`;
}

function renderList() {
  const list = filtered();
  const totalSaved = deals.reduce((s, d) => s + saved(d), 0);
  const avgOff = Math.round(deals.reduce((s, d) => s + pctOff(d), 0) / deals.length);
  const best = [...deals].sort((a, b) => pctOff(b) - pctOff(a))[0];
  checkedLine.textContent = "All " + deals.length + " prices last checked " + fmtChecked(latestCheck()) + ".";
  document.title = "Deal Hound — Real Black Friday Deals, Checked";
  const storeOptions = stores.map((s) => '<option' + (s === state.store ? " selected" : "") + ">" + esc(s) + "</option>").join("");
  const minOptions = [0, 20, 30, 40, 50, 60].map((n) => '<option value="' + n + '"' + (n === state.minOff ? " selected" : "") + ">" + (n === 0 ? "Any discount" : n + "% off or more") + "</option>").join("");
  const sortOptions =
    '<option value="pct"' + (state.sort === "pct" ? " selected" : "") + ">Biggest % off</option>" +
    '<option value="saved"' + (state.sort === "saved" ? " selected" : "") + ">Biggest $ saved</option>" +
    '<option value="price"' + (state.sort === "price" ? " selected" : "") + ">Lowest price</option>" +
    '<option value="store"' + (state.sort === "store" ? " selected" : "") + ">Store A–Z</option>";
  const chipHtml = categories.map((c) => '<button class="chip" data-cat="' + esc(c) + '" aria-pressed="' + (c === state.cat) + '">' + esc(c) + "</button>").join("");
  const bodyHtml = list.length
    ? '<div class="grid">' + list.map(card).join("") + "</div>"
    : '<div class="empty"><p>No deals match those filters.</p><p><button class="btn ghost" id="reset">Clear all filters</button></p></div>';
  app.innerHTML =
    '<h1 class="visually-hidden">Black Friday deals, checked 27 November 2026</h1>' +
    '<div class="controls">' +
    '<input type="search" id="q" placeholder="Search deals — try TV, headphones, watch…" value="' + esc(state.q) + '" aria-label="Search deals">' +
    '<select id="store" aria-label="Filter by store">' + storeOptions + "</select>" +
    '<select id="minoff" aria-label="Minimum discount">' + minOptions + "</select>" +
    '<select id="sort" aria-label="Sort deals">' + sortOptions + "</select>" +
    "</div>" +
    '<div class="chips" role="group" aria-label="Filter by category">' + chipHtml + "</div>" +
    '<div class="stats">' +
    '<div class="stat"><b>' + deals.length + "</b><span>verified deals</span></div>" +
    '<div class="stat"><b>' + avgOff + "%</b><span>average discount</span></div>" +
    '<div class="stat"><b>' + money(totalSaved) + "</b><span>total savings vs usual prices</span></div>" +
    '<div class="stat"><b>−' + pctOff(best) + "%</b><span>deepest cut: " + esc(best.title) + "</span></div>" +
    "</div>" +
    '<p class="result-count" aria-live="polite">' + list.length + " of " + deals.length + " deals shown</p>" +
    bodyHtml;
  const qInput = document.getElementById("q");
  qInput.addEventListener("input", (e) => {
    state.q = e.target.value;
    const start = e.target.selectionStart, end = e.target.selectionEnd;
    renderList();
    const q2 = document.getElementById("q");
    q2.focus();
    q2.setSelectionRange(start, end);
  });
  document.getElementById("store").addEventListener("change", (e) => { state.store = e.target.value; renderList(); document.getElementById("store").focus(); });
  document.getElementById("minoff").addEventListener("change", (e) => { state.minOff = Number(e.target.value); renderList(); document.getElementById("minoff").focus(); });
  document.getElementById("sort").addEventListener("change", (e) => { state.sort = e.target.value; renderList(); document.getElementById("sort").focus(); });
  app.querySelectorAll(".chip").forEach((b) => b.addEventListener("click", () => {
    state.cat = b.dataset.cat;
    renderList();
    const again = app.querySelector('[data-cat="' + b.dataset.cat + '"]');
    if (again) again.focus();
  }));
  const reset = document.getElementById("reset");
  if (reset) reset.addEventListener("click", () => { state.q = ""; state.cat = "All"; state.store = "All"; state.minOff = 0; state.sort = "pct"; renderList(); });
}

function renderDetail(id) {
  const d = deals.find((x) => x.id === id);
  checkedLine.textContent = `All ${deals.length} prices last checked ${fmtChecked(latestCheck())}.`;
  if (!d) {
    document.title = "Deal Hound — Real Black Friday Deals, Checked";
    app.innerHTML = `<div class="empty"><p>That deal is not on the board.</p><p><a class="btn" href="#/">Back to all deals</a></p></div>`;
    return;
  }
  document.title = d.title + " — Deal Hound";
  app.innerHTML = `<article class="detail">
    <a class="back" href="#/">← All deals</a>
    <h1>${esc(d.title)}</h1>
    <div class="prices">
      <span class="now">${money(d.price)}</span>
      <span class="was">${money(d.was)}</span>
      <span class="save">Save ${money(saved(d))}</span>
      <span class="pct">−${pctOff(d)}%</span>
    </div>
    <p class="meta">Sold by <b>${esc(d.store)}</b> · Category: ${esc(d.category)}</p>
    <p class="signal">${esc(d.signal)}</p>
    <p class="meta">Price checked ${fmtChecked(d.checked)} on the store page linked below. Source: ${esc(d.source)}. Usual price ${money(d.was)} is the price the store itself lists as its regular price.</p>
    <p><a class="btn" href="${esc(d.url)}" target="_blank" rel="noopener">Buy it at ${esc(d.store)} — ${money(d.price)} ↗</a></p>
    <p><a class="btn ghost" href="#/">Back to all deals</a></p>
  </article>`;
}

function route() {
  const hash = location.hash || "#/";
  const m = hash.match(/^#\/deal\/([\w-]+)$/);
  if (m) renderDetail(m[1]);
  else renderList();
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", route);
route();
