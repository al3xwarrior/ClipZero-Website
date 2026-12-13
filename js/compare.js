// Comparison section, rendered from COMPARE in data.js.
import { COMPARE } from "./data.js";

const ic = (n) => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const num = (v, m) => v.toLocaleString("en-US", { minimumFractionDigits: m.digits, maximumFractionDigits: m.digits });
const fmt = (v, m) => `~${num(v, m)}${m.unit}`;
// Chart values carry only %; other units go in the chart title, so bar labels stay short.
const pct = (m) => m.unit === "%";
const short = (v, m) => `~${num(v, m)}${pct(m) ? "%" : ""}`;
const chartTitle = (m) => `${m.label}${pct(m) ? "" : `, ${m.unit.trim()}`} <span>(lower is better)</span>`;
const toolCell = (t) => t.highlight
  ? `<span class="tool"><img src="assets/img/logo.webp" alt="" width="24" height="21">${t.name}</span>`
  : `<span class="tool">${t.logo ? `<img class="tool__logo" src="${t.logo}" alt="" width="24" height="24">` : `<span class="tool__dot" aria-hidden="true">${t.name[0]}</span>`}<span class="long">${t.name}</span><span class="short">${t.short || t.name}</span></span>`;

function perfTable(metric) {
  return `<div class="panel"><div class="table-scroll"><table class="ctable">
<caption>Lower is better. Select a column to chart it.</caption>
<thead><tr><th scope="col">Tool</th>${COMPARE.metrics.map((m) => `<th scope="col"><button class="metric-btn" data-metric="${m.id}" aria-pressed="${m.id === metric}" aria-label="${m.label}" title="${m.tip}"><span class="long">${m.label}</span><span class="short">${m.short}</span>${ic("chevron")}</button></th>`).join("")}</tr></thead>
<tbody>${COMPARE.tools.map((t) => `<tr${t.highlight ? ' class="is-us"' : ""}><th scope="row">${toolCell(t)}</th>${COMPARE.metrics.map((m) => `<td>${fmt(t.perf[m.id], m)}</td>`).join("")}</tr>`).join("")}</tbody>
</table></div></div>`;
}

function chart(metric) {
  const m = COMPARE.metrics.find((x) => x.id === metric);
  const max = Math.max(...COMPARE.tools.map((t) => t.perf[metric]));
  const step = niceStep(max / 4);
  const top = step * 4;
  return `<figure class="panel panel--chart" aria-labelledby="chart-title">
<figcaption class="chart__title" id="chart-title">${chartTitle(m)}</figcaption>
<div class="chart"><div class="chart__axis" aria-hidden="true">${[4, 3, 2, 1, 0].map((i) => `<span>${+(step * i).toFixed(1)}${pct(m) ? "%" : ""}</span>`).join("")}</div>
<ul class="chart__plot">${COMPARE.tools.map((t) => `<li class="bar${t.highlight ? " is-us" : ""}"><div class="bar__track"><span class="bar__value">${short(t.perf[metric], m)}</span><span class="bar__fill" style="--h:${(t.perf[metric] / top) * 100}%"></span></div><span class="bar__label">${t.short || t.name}</span></li>`).join("")}</ul></div>
</figure>`;
}

function niceStep(raw) {
  const p = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 2.5, 5, 10].map((n) => n * p).find((n) => n >= raw);
}

function featTable() {
  const cell = (v) => v === true ? `<span class="yes">${ic("check")}<span class="sr">Yes</span></span>`
    : v === false ? `<span class="no">${ic("x")}<span class="sr">No</span></span>`
    : `<span class="part">${v}</span>`;
  return `<div class="panel"><div class="table-scroll"><table class="ctable ctable--features">
<thead><tr><th scope="col">Feature</th>${COMPARE.tools.map((t) => `<th scope="col"${t.highlight ? ' class="is-us"' : ""}><span class="long">${t.name}</span><span class="short">${t.short || t.name}</span></th>`).join("")}</tr></thead>
<tbody>${COMPARE.features.map((f) => `<tr><th scope="row">${f.label}</th>${COMPARE.tools.map((t) => `<td${t.highlight ? ' class="is-us"' : ""}>${cell(f.values[t.id])}</td>`).join("")}</tr>`).join("")}</tbody>
</table></div></div>`;
}

export function initCompare(perfRoot, featRoot) {
  let metric = COMPARE.metrics[0].id;
  const note = `<p class="compare__note">${ic("info")}<span>${COMPARE.note}</span></p>`;
  perfRoot.innerHTML = `<div class="compare__panel">${perfTable(metric)}${chart(metric)}</div>${note}`;
  featRoot.innerHTML = featTable();

  perfRoot.addEventListener("click", (e) => {
    const b = e.target.closest("[data-metric]");
    if (!b || b.dataset.metric === metric) return;
    metric = b.dataset.metric;
    // Update in place so the bars animate to their new heights.
    perfRoot.querySelectorAll("[data-metric]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    const fresh = document.createElement("div");
    fresh.innerHTML = chart(metric);
    const m = COMPARE.metrics.find((x) => x.id === metric);
    perfRoot.querySelector(".chart__title").innerHTML = fresh.querySelector(".chart__title").innerHTML;
    perfRoot.querySelector(".chart__axis").innerHTML = fresh.querySelector(".chart__axis").innerHTML;
    const newBars = fresh.querySelectorAll(".bar");
    perfRoot.querySelectorAll(".bar").forEach((bar, i) => {
      bar.querySelector(".bar__fill").style.setProperty("--h", newBars[i].querySelector(".bar__fill").style.getPropertyValue("--h"));
      bar.querySelector(".bar__value").textContent = short(COMPARE.tools[i].perf[metric], m);
    });
  });
}
