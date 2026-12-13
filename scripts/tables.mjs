import { COMPARE } from '../js/data.js';
const ic = (n) => `<svg class="ic" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const num = (v, m) => v.toLocaleString("en-US", { minimumFractionDigits: m.digits, maximumFractionDigits: m.digits });
const fmt = (v, m) => `~${num(v, m)}${m.unit}`;
const toolCell = (t) => t.highlight
  ? `<span class="tool"><img src="/assets/img/logo.webp" alt="" width="24" height="21">${t.name}</span>`
  : `<span class="tool">${t.logo ? `<img class="tool__logo" src="/${t.logo}" alt="" width="24" height="24">` : `<span class="tool__dot" aria-hidden="true">${t.name[0]}</span>`}<span class="long">${t.name}</span><span class="short">${t.short || t.name}</span></span>`;

function perfTable() {
  return `<div class="panel"><div class="table-scroll"><table class="ctable">
<caption>Lower is better.</caption>
<thead><tr><th scope="col">Tool</th>${COMPARE.metrics.map((m) => `<th scope="col"><span data-metric="${m.id}"><span class="long">${m.label}</span><span class="short">${m.short}</span></span></th>`).join("")}</tr></thead>
<tbody>${COMPARE.tools.map((t) => `<tr${t.highlight ? ' class="is-us"' : ""}><th scope="row">${toolCell(t)}</th>${COMPARE.metrics.map((m) => `<td>${fmt(t.perf[m.id], m)}</td>`).join("")}</tr>`).join("\n")}</tbody>
</table></div></div>`;
}

function featTable() {
  const cell = (v) => v === true ? `<span class="yes">${ic("check")}<span class="sr">Yes</span></span>`
    : v === false ? `<span class="no">${ic("x")}<span class="sr">No</span></span>`
    : `<span class="part">${v}</span>`;
  return `<div class="panel"><div class="table-scroll"><table class="ctable ctable--features" aria-labelledby="feat-title">
<thead><tr><th scope="col">Feature</th>${COMPARE.tools.map((t) => `<th scope="col"${t.highlight ? ' class="is-us"' : ""}><span class="long">${t.name}</span><span class="short">${t.short || t.name}</span></th>`).join("")}</tr></thead>
<tbody>${COMPARE.features.map((f) => `<tr><th scope="row">${f.label}</th>${COMPARE.tools.map((t) => `<td${t.highlight ? ' class="is-us"' : ""}>${cell(f.values[t.id])}</td>`).join("")}</tr>`).join("\n")}</tbody>
</table></div></div>`;
}

export function comparison(id) {
  const us = COMPARE.tools.find(t => t.highlight);
  const other = COMPARE.tools.find(t => t.id === id);
  const difference = other.perf.ram - us.perf.ram;
  const name = other.name + (id === 'outplayed' ? ' including Overwolf' : '');
  const summary = difference === 0 ? 'used about the same memory as' :
    `used about ${Math.abs(difference).toLocaleString('en-US')} MB ${difference > 0 ? 'less' : 'more'} memory than`;
  const rows = [us, other].map(t => {
    const values = COMPARE.metrics.map(m => `<td>${num(t.perf[m.id], m)}${m.unit}</td>`).join('');
    return `<tr${t.highlight ? ' class="is-us"' : ''}><th scope="row">${toolCell(t)}</th>${values}</tr>`;
  });
  return `        <div class="panel"><table class="ctable">
        <caption>Approximate use while recording the same game on one Windows 11 laptop with an Intel Core Ultra 9 285H and Arc graphics.</caption>
        <thead><tr><th scope="col">Recorder</th>${COMPARE.metrics.map(m => `<th scope="col">${m.short}</th>`).join('')}</tr></thead>
        <tbody>${rows.join('\n        ')}</tbody></table></div>
        <p>In this test ClipZero ${summary} ${name}. RAM covers all processes for each app and CPU is the share of the whole processor. Frame rates varied too much between runs to rank the apps by FPS. See the <a href="/#compare">four-recorder comparison</a>.</p>`;
}

export function tables() {
  const note = `<p class="compare__note">${ic("info")}<span>${COMPARE.note}</span></p>`;
  return { performance: `<div class="compare__panel">${perfTable()}</div>
${note}`, features: featTable() };
}
