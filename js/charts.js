// Clean Interactive SVG Charts & Tamil Nadu Route Visualizer

export function renderPriceChartSvg(container, series, lang = "en") {
  if (!container || !series || series.length === 0) return;

  const width = 760;
  const height = 250;
  const pad = { top: 22, right: 24, bottom: 34, left: 54 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const prices = series.map(s => s.price);
  const minP = Math.min(...prices) * 0.94;
  const maxP = Math.max(...prices) * 1.06;
  const range = Math.max(1, maxP - minP);

  const xFor = i => pad.left + (i / (series.length - 1)) * plotW;
  const yFor = p => pad.top + plotH - ((p - minP) / range) * plotH;

  // 7-day moving average line
  const maPoints = series.map((_, i) => {
    const slice = series.slice(Math.max(0, i - 6), i + 1);
    const avg = slice.reduce((a, b) => a + b.price, 0) / slice.length;
    return `${xFor(i).toFixed(1)},${yFor(avg).toFixed(1)}`;
  });

  const linePoints = series.map((s, i) => `${xFor(i).toFixed(1)},${yFor(s.price).toFixed(1)}`);
  const areaPoints = [
    `${xFor(0).toFixed(1)},${(pad.top + plotH).toFixed(1)}`,
    ...linePoints,
    `${xFor(series.length - 1).toFixed(1)},${(pad.top + plotH).toFixed(1)}`
  ].join(" ");

  const yTicks = 4;
  let gridHtml = "";
  for (let t = 0; t <= yTicks; t++) {
    const val = minP + (range * t) / yTicks;
    const y = yFor(val);
    gridHtml += `
      <line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${width - pad.right}" y2="${y.toFixed(1)}" stroke="#e2e8e0" stroke-dasharray="3 3" />
      <text x="${pad.left - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" font-size="11" fill="#64746b">₹${val.toFixed(0)}</text>
    `;
  }

  const xLabelIndices = [0, 7, 14, 21, series.length - 1];
  const xLabelsHtml = xLabelIndices
    .map(idx => {
      const s = series[idx];
      if (!s) return "";
      return `<text x="${xFor(idx).toFixed(1)}" y="${height - 10}" text-anchor="middle" font-size="11" fill="#64746b">${s.date.slice(5)}</text>`;
    })
    .join("");

  const dotsHtml = series
    .map((s, i) => {
      const cx = xFor(i).toFixed(1);
      const cy = yFor(s.price).toFixed(1);
      const isLast = i === series.length - 1;
      const isBuyer = Boolean(s.buyerQuotePrice);
      const fill = isBuyer ? "#d97706" : isLast ? "#0f766e" : "#15803d";
      return `<circle class="chart-dot" data-idx="${i}" cx="${cx}" cy="${cy}" r="${isLast ? 5.5 : 3.2}" fill="${fill}" stroke="#fff" stroke-width="1.5" />`;
    })
    .join("");

  const maLabel = lang === "ta" ? "7-நாள் சராசரி" : "7-Day Avg";
  const dailyLabel = lang === "ta" ? "தினசரி விலை" : "Daily Price";

  container.innerHTML = `
    <div class="svg-chart-wrap">
      <svg viewBox="0 0 ${width} ${height}" class="price-svg" role="img" aria-label="30-day price trend">
        <defs>
          <linearGradient id="priceAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#16a34a" stop-opacity="0.24"/>
            <stop offset="100%" stop-color="#16a34a" stop-opacity="0.01"/>
          </linearGradient>
        </defs>
        ${gridHtml}
        ${xLabelsHtml}
        <polygon points="${areaPoints}" fill="url(#priceAreaGrad)" />
        <polyline points="${maPoints.join(" ")}" fill="none" stroke="#d97706" stroke-width="2" stroke-dasharray="5 4" />
        <polyline points="${linePoints.join(" ")}" fill="none" stroke="#15803d" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
        ${dotsHtml}
      </svg>
      <div class="chart-legend">
        <span><i class="dot-green"></i> ${dailyLabel}</span>
        <span><i class="dot-amber"></i> ${maLabel}</span>
      </div>
      <div class="chart-tooltip hidden" id="priceChartTooltip"></div>
    </div>
  `;

  const tooltip = container.querySelector("#priceChartTooltip");
  container.querySelectorAll(".chart-dot").forEach(dot => {
    dot.addEventListener("mouseenter", e => {
      const idx = Number(dot.dataset.idx);
      const item = series[idx];
      if (!item) return;
      tooltip.innerHTML = `<strong>${item.date}</strong> • ₹${item.price}/kg <br><small>${item.source}</small>`;
      tooltip.classList.remove("hidden");
    });
    dot.addEventListener("mouseleave", () => {
      tooltip.classList.add("hidden");
    });
  });
}

export function renderRouteCorridorSvg(container, route, originLabel, destLabel) {
  if (!container || !route) return;
  const stops = route.pathDistricts || [originLabel, destLabel];
  const width = 620;
  const height = 86;
  const padX = 44;
  const span = width - padX * 2;

  const nodes = stops.map((name, i) => {
    const x = stops.length === 1 ? width / 2 : padX + (i / (stops.length - 1)) * span;
    const isEnd = i === 0 || i === stops.length - 1;
    const label = i === 0 ? originLabel : i === stops.length - 1 ? destLabel : name;
    return { x, label, isEnd };
  });

  const lineHtml =
    nodes.length > 1
      ? `<line x1="${nodes[0].x}" y1="36" x2="${nodes[nodes.length - 1].x}" y2="36" stroke="#0f766e" stroke-width="3.5" stroke-dasharray="6 4" />`
      : "";

  const nodesHtml = nodes
    .map(
      n => `
      <circle cx="${n.x.toFixed(1)}" cy="36" r="${n.isEnd ? 8 : 5}" fill="${n.isEnd ? "#0f766e" : "#ffffff"}" stroke="#0f766e" stroke-width="2.5" />
      <text x="${n.x.toFixed(1)}" y="64" text-anchor="middle" font-size="11" font-weight="${n.isEnd ? "700" : "500"}" fill="#1e293b">${n.label}</text>
    `
    )
    .join("");

  container.innerHTML = `
    <svg viewBox="0 0 ${width} ${height}" class="route-svg">
      ${lineHtml}
      ${nodesHtml}
    </svg>
  `;
}
