// Enhance the static comparison without replacing either table.
import { COMPARE } from "./data.js";

const ic = (n) => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const num = (v, m) => v.toLocaleString("en-US", { minimumFractionDigits: m.digits, maximumFractionDigits: m.digits });
// Chart values carry only %; other units go in the chart title, so bar labels stay short.
const pct = (m) => m.unit === "%";
const short = (v, m) => `~${num(v, m)}${pct(m) ? "%" : ""}`;
const chartTitle = (m) => `${m.label}${pct(m) ? "" : `, ${m.unit.trim()}`} <span>(lower is better)</span>`;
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

export function initCompare(perfRoot) {
  let metric = COMPARE.metrics[0].id;
  const panel = perfRoot.querySelector(".compare__panel");
  panel.insertAdjacentHTML("beforeend", chart(metric));
  panel.querySelector("caption").append(" Select a column to chart it.");
  for (const item of COMPARE.metrics) {
    const label = panel.querySelector('[data-metric="' + item.id + '"]');
    const button = document.createElement("button");
    button.className = "metric-btn";
    button.title = item.tip;
    button.dataset.metric = item.id;
    button.setAttribute("aria-pressed", item.id === metric);
    button.setAttribute("aria-label", item.label);
    button.innerHTML = label.innerHTML + ic("chevron");
    label.replaceWith(button);
  }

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
