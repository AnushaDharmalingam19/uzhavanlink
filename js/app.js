import { TN_DISTRICTS, CROPS, getCrop, getDistrict, getDistrictLabel, getCropLabel, generateCalibratedSeries } from "./data.js";
import { TRANSLATIONS, t } from "./i18n.js";
import { findNearestDistrict, get7DayForecast, getRoadRoute, evaluateTransportCorridor } from "./geo-weather.js";
import { generateHarvestPlan } from "./harvest-planner.js";
import { ApiClient } from "./api.js";
import { renderPriceChartSvg, renderRouteCorridorSvg } from "./charts.js";

const api = new ApiClient();

const state = {
  lang: localStorage.getItem("uzhavan_lang") || "en",
  user: null,
  activeRole: "farmer",
  activeDistrict: "Madurai",
  activeTab: "harvestPlan",
  db: {
    listings: [],
    buyerPrices: [],
    requests: [],
    vehicles: [],
    bookings: [],
    harvestPlans: []
  },
  // Screen-specific states
  marketCrop: "tomato",
  liveAgmarknetPrices: {}, // cropId -> { pricePerKg, market, arrivalDate }
  harvestInput: {
    cropId: "tomato",
    district: "Madurai",
    areaAcres: 2.5,
    customYieldKg: "",
    storageType: "ventilated",
    strategy: "maxProfit"
  },
  harvestResult: null,
  transportInput: {
    origin: "Madurai",
    destination: "Coimbatore",
    cropId: "tomato",
    weightKg: 1800,
    travelDate: "2026-12-05",
    requestId: null
  },
  transportAnalysis: null, // { route, corridor, vehicles }
  buyerFilterCrop: "all",
  buyerFilterDistrict: "all"
};

function esc(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showToast(msg, isError = false) {
  const stack = document.getElementById("toastStack");
  const el = document.createElement("div");
  el.className = `toast ${isError ? "toast-error" : ""}`;
  el.textContent = msg;
  stack.appendChild(el);
  setTimeout(() => el.remove(), 3800);
}

function populateDistrictSelect(selectEl, selectedValue, includeAll = false) {
  if (!selectEl) return;
  const opts = [];
  if (includeAll) {
    opts.push(`<option value="all">${esc(t(state.lang, "allOption"))}</option>`);
  }
  for (const d of TN_DISTRICTS) {
    const label = state.lang === "ta" ? `${d.ta} (${d.name})` : d.name;
    opts.push(`<option value="${esc(d.name)}" ${d.name === selectedValue ? "selected" : ""}>${esc(label)}</option>`);
  }
  selectEl.innerHTML = opts.join("");
}

function populateCropSelect(selectEl, selectedValue, includeAll = false) {
  if (!selectEl) return;
  const opts = [];
  if (includeAll) {
    opts.push(`<option value="all">${esc(t(state.lang, "allOption"))}</option>`);
  }
  for (const c of CROPS) {
    const label = state.lang === "ta" ? `${c.ta} (${c.name})` : c.name;
    opts.push(`<option value="${esc(c.id)}" ${c.id === selectedValue ? "selected" : ""}>${esc(label)}</option>`);
  }
  selectEl.innerHTML = opts.join("");
}

function applyStaticTranslations() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    if (key) el.textContent = t(state.lang, key);
  });

  const authLangBtn = document.getElementById("authLangBtn");
  const langToggleBtn = document.getElementById("langToggleBtn");
  if (authLangBtn) authLangBtn.textContent = t(state.lang, "langToggle");
  if (langToggleBtn) langToggleBtn.textContent = t(state.lang, "langToggle");

  const syncText = api.serverOnline ? t(state.lang, "syncLiveBadge") : t(state.lang, "syncOfflineBadge");
  const syncClass = api.serverOnline ? "pill pill-success pill-xs" : "pill pill-warning pill-xs";
  const authPill = document.getElementById("authSyncPill");
  const appPill = document.getElementById("appSyncPill");
  if (authPill) {
    authPill.textContent = syncText;
    authPill.className = api.serverOnline ? "pill pill-success" : "pill pill-warning";
  }
  if (appPill) {
    appPill.textContent = syncText;
    appPill.className = syncClass;
  }

  // Update role switcher option labels
  const roleSwitcher = document.getElementById("roleSwitcher");
  if (roleSwitcher) {
    roleSwitcher.options[0].text = t(state.lang, "roleFarmer");
    roleSwitcher.options[1].text = t(state.lang, "roleBuyer");
    roleSwitcher.options[2].text = t(state.lang, "roleTransporter");
    roleSwitcher.value = state.activeRole;
  }

  populateDistrictSelect(document.getElementById("regDistrict"), "Madurai");
  populateDistrictSelect(document.getElementById("globalDistrictSelect"), state.activeDistrict);
}

function getTabsForRole(role) {
  if (role === "farmer") {
    return [
      { id: "harvestPlan", label: t(state.lang, "navHarvestPlan"), icon: "🌱" },
      { id: "marketPrices", label: t(state.lang, "navMarketPrices"), icon: "📈" },
      { id: "selling", label: t(state.lang, "navSelling"), icon: "🧺" },
      { id: "transport", label: t(state.lang, "navTransport"), icon: "🚛" }
    ];
  }
  if (role === "buyer") {
    return [
      { id: "buyerMarket", label: t(state.lang, "navBuyerMarket"), icon: "🛒" },
      { id: "buyerQuotes", label: t(state.lang, "navBuyerQuotes"), icon: "📢" },
      { id: "marketPrices", label: t(state.lang, "navMarketPrices"), icon: "📈" },
      { id: "transport", label: t(state.lang, "navTransport"), icon: "🚛" }
    ];
  }
  return [
    { id: "transDispatch", label: t(state.lang, "navTransDispatch"), icon: "📦" },
    { id: "transFleet", label: t(state.lang, "navTransFleet"), icon: "🚛" },
    { id: "transport", label: t(state.lang, "navTransport"), icon: "🌦️" }
  ];
}

function renderRoleNav() {
  const nav = document.getElementById("roleNav");
  const tabs = getTabsForRole(state.activeRole);
  if (!tabs.some(tb => tb.id === state.activeTab)) {
    state.activeTab = tabs[0].id;
  }
  nav.innerHTML = tabs
    .map(
      tb => `
      <button type="button" class="nav-tab ${tb.id === state.activeTab ? "active" : ""}" data-tab="${tb.id}">
        ${tb.icon} ${esc(tb.label)}
      </button>
    `
    )
    .join("");

  nav.querySelectorAll(".nav-tab").forEach(btn => {
    btn.addEventListener("click", () => {
      state.activeTab = btn.dataset.tab;
      renderApp();
    });
  });
}

function renderUserHeader() {
  if (!state.user) return;
  const name = state.lang === "ta" && state.user.nameTa ? state.user.nameTa : state.user.name;
  document.getElementById("userDisplayName").textContent = name;
  document.getElementById("userDisplayOrg").textContent = state.user.organization || getDistrictLabel(state.activeDistrict, state.lang);
  document.getElementById("userAvatar").textContent = (name || "U").charAt(0).toUpperCase();
}

function weatherBadgeHtml(rating) {
  const cls = rating === "good" ? "pill-success" : rating === "careful" ? "pill-warning" : "pill-danger";
  const key = rating === "good" ? "weatherGood" : rating === "careful" ? "weatherCareful" : "weatherAvoid";
  return `<span class="pill pill-xs ${cls}">${esc(t(state.lang, key))}</span>`;
}

function statusPillHtml(status) {
  const map = {
    available: ["pill-success", "statusAvailable"],
    sold: ["pill-neutral", "statusSold"],
    pending: ["pill-warning", "statusPending"],
    accepted: ["pill-success", "statusAccepted"],
    rejected: ["pill-danger", "statusRejected"],
    requested: ["pill-warning", "statusRequested"],
    confirmed: ["pill-teal", "statusConfirmed"],
    in_transit: ["pill-warning", "statusInTransit"],
    delivered: ["pill-success", "statusDelivered"],
    cancelled: ["pill-danger", "statusCancelled"]
  };
  const [cls, key] = map[status] || ["pill-neutral", status];
  return `<span class="pill pill-xs ${cls}">${esc(t(state.lang, key))}</span>`;
}

// ==========================================
// 1. HARVEST PLANNER SCREEN (FARMER)
// ==========================================
function renderHarvestPlanner(main) {
  const savedPlans = state.db.harvestPlans.filter(p => !state.user || p.farmerId === state.user.id || p.farmerId === "usr_farmer_1");

  main.innerHTML = `
    <div class="card planner-hero">
      <div class="card-header">
        <div>
          <h2>🌱 ${esc(t(state.lang, "hpTitle"))}</h2>
          <p class="muted" style="margin:4px 0 0">${esc(t(state.lang, "hpSubtitle"))}</p>
        </div>
      </div>

      <form id="harvestPlanForm">
        <div class="form-row-3">
          <div class="field">
            <label for="hpCrop">${esc(t(state.lang, "hpCrop"))}</label>
            <select id="hpCrop"></select>
          </div>
          <div class="field">
            <label for="hpDistrict">${esc(t(state.lang, "hpDistrict"))}</label>
            <select id="hpDistrict"></select>
          </div>
          <div class="field">
            <label for="hpArea">${esc(t(state.lang, "hpAreaAcres"))}</label>
            <input id="hpArea" type="number" step="0.25" min="0.25" value="${esc(state.harvestInput.areaAcres)}" required />
          </div>
        </div>
        <div class="form-row-3">
          <div class="field">
            <label for="hpCustomYield">${esc(t(state.lang, "hpCustomYield"))}</label>
            <input id="hpCustomYield" type="number" min="100" placeholder="${esc(t(state.lang, "autoYieldPlaceholder"))}" value="${esc(state.harvestInput.customYieldKg)}" />
          </div>
          <div class="field">
            <label for="hpStorage">${esc(t(state.lang, "hpStorage"))}</label>
            <select id="hpStorage">
              <option value="open" ${state.harvestInput.storageType === "open" ? "selected" : ""}>${esc(t(state.lang, "storageOpen"))}</option>
              <option value="ventilated" ${state.harvestInput.storageType === "ventilated" ? "selected" : ""}>${esc(t(state.lang, "storageVentilated"))}</option>
              <option value="cold" ${state.harvestInput.storageType === "cold" ? "selected" : ""}>${esc(t(state.lang, "storageCold"))}</option>
            </select>
          </div>
          <div class="field">
            <label for="hpStrategy">${esc(t(state.lang, "hpStrategy"))}</label>
            <select id="hpStrategy">
              <option value="maxProfit" ${state.harvestInput.strategy === "maxProfit" ? "selected" : ""}>${esc(t(state.lang, "stratMaxProfit"))}</option>
              <option value="nearest" ${state.harvestInput.strategy === "nearest" ? "selected" : ""}>${esc(t(state.lang, "stratNearest"))}</option>
              <option value="highestBid" ${state.harvestInput.strategy === "highestBid" ? "selected" : ""}>${esc(t(state.lang, "stratHighestBid"))}</option>
            </select>
          </div>
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap">
          <button type="submit" class="btn btn-primary" id="hpRunBtn">⚡ ${esc(t(state.lang, "hpGenerateBtn"))}</button>
        </div>
      </form>
    </div>

    <div id="hpOutputContainer"></div>

    <div class="card no-print">
      <div class="card-header">
        <h3>📋 ${esc(t(state.lang, "hpSavedPlans"))}</h3>
      </div>
      ${
        savedPlans.length === 0
          ? `<p class="muted">${esc(t(state.lang, "noDataYet"))}</p>`
          : `<div class="item-list">
              ${savedPlans
                .map(
                  p => `
                <div class="item-row">
                  <div>
                    <div class="item-title">${esc(getCropLabel(p.crop, state.lang))} • ${esc(p.estimatedYieldKg.toLocaleString())} kg (${esc(p.areaAcres)} ac)</div>
                    <div class="item-meta">
                      ${esc(getDistrictLabel(p.district, state.lang))} → ${esc(getDistrictLabel(p.recommendedMarketDistrict, state.lang))} (${esc(p.recommendedBuyer)}) •
                      ★ ${esc(p.bestHarvestDate)} • <strong>₹${Number(p.expectedNetProfit).toLocaleString()}</strong>
                    </div>
                  </div>
                  <div class="item-actions">
                    <button type="button" class="btn btn-danger-soft btn-xs" data-del-hp="${esc(p.id)}">${esc(t(state.lang, "removeBtn"))}</button>
                  </div>
                </div>
              `
                )
                .join("")}
            </div>`
      }
    </div>
  `;

  populateCropSelect(document.getElementById("hpCrop"), state.harvestInput.cropId);
  populateDistrictSelect(document.getElementById("hpDistrict"), state.harvestInput.district);

  document.getElementById("harvestPlanForm").addEventListener("submit", async e => {
    e.preventDefault();
    state.harvestInput = {
      cropId: document.getElementById("hpCrop").value,
      district: document.getElementById("hpDistrict").value,
      areaAcres: Number(document.getElementById("hpArea").value),
      customYieldKg: document.getElementById("hpCustomYield").value,
      storageType: document.getElementById("hpStorage").value,
      strategy: document.getElementById("hpStrategy").value
    };
    const btn = document.getElementById("hpRunBtn");
    btn.disabled = true;
    try {
      state.harvestResult = await generateHarvestPlan({
        cropId: state.harvestInput.cropId,
        districtName: state.harvestInput.district,
        areaAcres: state.harvestInput.areaAcres,
        customYieldKg: state.harvestInput.customYieldKg,
        storageType: state.harvestInput.storageType,
        strategy: state.harvestInput.strategy,
        buyerPrices: state.db.buyerPrices,
        vehicles: state.db.vehicles,
        lang: state.lang,
        apiBase: api.apiBase
      });
      renderHarvestOutput();
    } finally {
      btn.disabled = false;
    }
  });

  main.querySelectorAll("[data-del-hp]").forEach(btn => {
    btn.addEventListener("click", async () => {
      await api.deleteHarvestPlan(btn.dataset.delHp);
      await refreshDb();
      renderApp();
    });
  });

  if (state.harvestResult) {
    renderHarvestOutput();
  }
}

function renderHarvestOutput() {
  const box = document.getElementById("hpOutputContainer");
  const r = state.harvestResult;
  if (!box || !r) return;

  const cropName = getCropLabel(r.crop.id, state.lang);
  const originName = getDistrictLabel(r.districtName, state.lang);
  const destName = getDistrictLabel(r.recommended.marketDistrict, state.lang);

  box.innerHTML = `
    <div class="card">
      <div class="best-banner">
        <div>
          <h3>★ ${esc(t(state.lang, "hpBestWindow"))}: ${esc(r.bestDay.date)} • ${esc(cropName)} (${r.yieldKg.toLocaleString()} kg)</h3>
          <p>
            ${esc(originName)} → ${esc(destName)} (${esc(r.recommended.buyerName)}) •
            ${r.recommended.distanceKm} km (${esc(r.recommended.distanceSource)}) •
            ${esc(t(state.lang, "hpNetProfit"))}: <strong>₹${r.recommended.netProfit.toLocaleString()}</strong> (₹${r.recommended.netPerKg}/kg)
          </p>
        </div>
        <div class="item-actions no-print">
          <button type="button" class="btn btn-soft btn-sm" id="hpSaveBtn">💾 ${esc(t(state.lang, "hpSavePlanBtn"))}</button>
          <button type="button" class="btn btn-soft btn-sm" id="hpPrintBtn">🖨️ ${esc(t(state.lang, "hpPrintBtn"))}</button>
        </div>
      </div>

      <div class="grid-4" style="margin-bottom:18px">
        <div class="kpi-card">
          <div class="kpi-label">${esc(t(state.lang, "hpScore"))} (${esc(r.bestDay.date)})</div>
          <div class="kpi-val">${r.bestDay.score}/100</div>
          <div class="kpi-sub">${weatherBadgeHtml(r.bestDay.rating)} ${esc(r.weatherSource)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">${esc(t(state.lang, "hpGrossRev"))}</div>
          <div class="kpi-val">₹${r.recommended.grossRevenue.toLocaleString()}</div>
          <div class="kpi-sub">₹${r.recommended.pricePerKg}/kg • ${esc(r.recommended.sourceType)}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">${esc(t(state.lang, "hpFreightCost"))}</div>
          <div class="kpi-val">₹${r.recommended.freightCost.toLocaleString()}</div>
          <div class="kpi-sub">${r.recommended.distanceKm} km • ${esc(r.recommended.vehicle ? r.recommended.vehicle.name : "Truck")}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">${esc(t(state.lang, "hpSpoilageRisk"))}</div>
          <div class="kpi-val">${r.recommended.spoilagePct}%</div>
          <div class="kpi-sub">-₹${r.recommended.spoilageLoss.toLocaleString()} est. loss</div>
        </div>
      </div>

      <h3 style="margin:0 0 10px">🌦️ ${esc(t(state.lang, "hpDayByDay"))}</h3>
      <div class="weather-strip" style="margin-bottom:20px">
        ${r.dayPlans
          .map(
            dp => `
          <div class="weather-day-card ${dp.isBestDay ? "best-star" : ""}">
            <div class="day-top">
              <span>${dp.date.slice(5)}</span>
              ${dp.isBestDay ? `<span class="star-tag">★ ${esc(t(state.lang, "bestDayStar"))}</span>` : ""}
            </div>
            <div>${weatherBadgeHtml(dp.rating)} <strong>${dp.score}/100</strong></div>
            <div class="score-bar"><div class="score-fill score-${dp.rating}" style="width:${dp.score}%"></div></div>
            <div class="day-metrics">
              <span>🌡️ ${dp.minTempC}°–${dp.maxTempC}°C</span>
              <span>🌧️ ${dp.rainMm} mm (${dp.rainProb}%)</span>
              <span>💨 ${dp.windKmh} km/h</span>
            </div>
            <small class="muted" style="font-size:0.72rem">${esc(dp.reason)}</small>
          </div>
        `
          )
          .join("")}
      </div>

      <h3 style="margin:0 0 10px">💹 ${esc(t(state.lang, "hpTopMarkets"))}</h3>
      <div class="table-wrap" style="margin-bottom:20px">
        <table>
          <thead>
            <tr>
              <th>Market / Buyer</th>
              <th>District</th>
              <th>Price</th>
              <th>Road Distance</th>
              <th>Recommended Vehicle</th>
              <th>Freight</th>
              <th>Net Profit</th>
            </tr>
          </thead>
          <tbody>
            ${r.topMarkets
              .map(
                (m, idx) => `
              <tr style="${idx === 0 ? "background:#f0fdf4; font-weight:600" : ""}">
                <td>${idx === 0 ? "★ " : ""}${esc(m.buyerName)}<br><small class="muted">${esc(m.sourceType)}</small></td>
                <td>${esc(getDistrictLabel(m.marketDistrict, state.lang))}</td>
                <td>₹${m.pricePerKg}/kg</td>
                <td>${m.distanceKm} km (${Math.round((m.durationMin / 60) * 10) / 10}h)<br><small class="muted">${esc(m.distanceSource)}</small></td>
                <td>${esc(m.vehicle ? m.vehicle.name : "Cargo")}${m.trips > 1 ? ` ×${m.trips}` : ""}${m.vehicle && m.vehicle.coldChain ? " ❄️" : ""}</td>
                <td>₹${m.freightCost.toLocaleString()}</td>
                <td><strong>₹${m.netProfit.toLocaleString()}</strong><br><small class="muted">₹${m.netPerKg}/kg net</small></td>
              </tr>
            `
              )
              .join("")}
          </tbody>
        </table>
      </div>

      <div class="grid-2">
        <div>
          <h3 style="margin:0 0 10px">🗓️ ${esc(t(state.lang, "hpTimeline"))}</h3>
          <div class="timeline-list">
            ${r.timeline
              .map(
                step => `
              <div class="timeline-item">
                <div class="timeline-when">${esc(step.when)}</div>
                <div>
                  <div class="timeline-phase">${esc(step.phase)}</div>
                  <div class="timeline-action">${esc(step.action)}</div>
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
        <div>
          <h3 style="margin:0 0 10px">📦 ${esc(t(state.lang, "hpResources"))}</h3>
          <div class="kpi-card" style="margin-bottom:14px">
            <div class="item-meta" style="display:grid; gap:6px; font-size:0.86rem">
              <div><strong>Packing:</strong> ${r.packsNeeded} × ${esc(r.crop.unitPack)}</div>
              <div><strong>Harvest Crew:</strong> ~${r.estimatedWorkers} workers (~${r.harvestHours} hrs)</div>
              <div><strong>Ideal Temp:</strong> ${esc(r.crop.idealTempRange)} • Shelf-life: ${r.crop.shelfLifeDays} days</div>
              <div><strong>Highway Corridor:</strong> ${esc(r.recommended.pathDistricts.join(" → "))}</div>
            </div>
          </div>

          <h3 style="margin:0 0 8px">✅ ${esc(t(state.lang, "hpChecklist"))}</h3>
          <ul style="margin:0; padding-left:18px; font-size:0.86rem; color:var(--text-muted); display:grid; gap:6px">
            ${r.checklist.map(item => `<li>${esc(item)}</li>`).join("")}
          </ul>

          <div class="item-actions no-print" style="margin-top:16px">
            <button type="button" class="btn btn-primary btn-sm" id="hpGoSellBtn">🧺 ${esc(t(state.lang, "hpPublishListingBtn"))}</button>
            <button type="button" class="btn btn-teal btn-sm" id="hpGoTransportBtn">🚛 ${esc(t(state.lang, "hpPrebookTransportBtn"))}</button>
          </div>
        </div>
      </div>
    </div>
  `;

  document.getElementById("hpSaveBtn").addEventListener("click", async () => {
    await api.saveHarvestPlan({
      crop: r.crop.id,
      district: r.districtName,
      areaAcres: r.acres,
      estimatedYieldKg: r.yieldKg,
      bestHarvestDate: r.bestDay.date,
      recommendedMarketDistrict: r.recommended.marketDistrict,
      recommendedBuyer: r.recommended.buyerName,
      expectedNetProfit: r.recommended.netProfit,
      planSummary: r.timeline.map(x => `${x.phase}: ${x.action}`).join(" | ")
    });
    await refreshDb();
    showToast("Harvest plan saved to shared database!");
    renderApp();
  });

  document.getElementById("hpPrintBtn").addEventListener("click", () => window.print());

  document.getElementById("hpGoSellBtn").addEventListener("click", () => {
    state.activeTab = "selling";
    state.prefillListing = {
      crop: r.crop.id,
      district: r.districtName,
      quantityKg: r.yieldKg,
      pricePerKg: r.recommended.pricePerKg,
      harvestDate: r.bestDay.date
    };
    renderApp();
  });

  document.getElementById("hpGoTransportBtn").addEventListener("click", () => {
    state.transportInput = {
      origin: r.districtName,
      destination: r.recommended.marketDistrict,
      cropId: r.crop.id,
      weightKg: r.yieldKg,
      travelDate: r.bestDay.date,
      requestId: null
    };
    state.activeTab = "transport";
    renderApp();
    runTransportAnalysis();
  });
}

// ==========================================
// 2. MARKET PRICES & 30-DAY CHART SCREEN
// ==========================================
function renderMarketPrices(main) {
  const cropId = state.marketCrop;
  const crop = getCrop(cropId);
  const liveRec = state.liveAgmarknetPrices[cropId] || null;
  const series = generateCalibratedSeries(
    cropId,
    state.activeDistrict,
    state.db.buyerPrices,
    liveRec ? liveRec.pricePerKg : null
  );

  const todayP = series[series.length - 1].price;
  const yesterdayP = series[series.length - 2].price;
  const diff = Math.round((todayP - yesterdayP) * 10) / 10;
  const diffPct = Math.round((diff / yesterdayP) * 1000) / 10;
  const last7 = series.slice(-7);
  const avg7 = Math.round((last7.reduce((s, d) => s + d.price, 0) / last7.length) * 10) / 10;

  const cropQuotes = state.db.buyerPrices.filter(q => q.crop === cropId);
  const provenanceLabel = liveRec
    ? `${t(state.lang, "agmarknetLive")} (${liveRec.market})`
    : t(state.lang, "calibratedBenchmark");

  main.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <h2>📈 ${esc(getCropLabel(cropId, state.lang))} — ${esc(getDistrictLabel(state.activeDistrict, state.lang))}</h2>
          <p class="muted" style="margin:4px 0 0">${esc(t(state.lang, "dataProvenance"))}: <span class="pill pill-teal pill-xs">${esc(provenanceLabel)}</span></p>
        </div>
        <div class="item-actions">
          <select id="marketCropSelect" class="select-compact"></select>
          <button type="button" class="btn btn-soft btn-sm" id="fetchAgmarknetBtn">🌐 ${esc(t(state.lang, "fetchAgmarknet"))}</button>
        </div>
      </div>

      <div class="grid-3" style="margin-bottom:18px">
        <div class="kpi-card">
          <div class="kpi-label">${esc(t(state.lang, "todayPrice"))}</div>
          <div class="kpi-val">₹${todayP} <small style="font-size:0.85rem;font-weight:600">${esc(t(state.lang, "perKg"))}</small></div>
          <div class="kpi-sub">₹${Math.round(todayP * 100).toLocaleString()} ${esc(t(state.lang, "perQuintal"))}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">${esc(t(state.lang, "sevenDayAvg"))}</div>
          <div class="kpi-val">₹${avg7} <small style="font-size:0.85rem;font-weight:600">${esc(t(state.lang, "perKg"))}</small></div>
          <div class="kpi-sub">${esc(crop.perishable ? "Perishable • " + crop.shelfLifeDays + "d shelf-life" : "Hardy • " + crop.shelfLifeDays + "d shelf-life")}</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">${esc(t(state.lang, "changeYesterday"))}</div>
          <div class="kpi-val" style="color:${diff >= 0 ? "#15803d" : "#dc2626"}">
            ${diff >= 0 ? "▲ +" : "▼ "}₹${diff} (${diffPct >= 0 ? "+" : ""}${diffPct}%)
          </div>
          <div class="kpi-sub">Prev day: ₹${yesterdayP}/kg</div>
        </div>
      </div>

      <h3 style="margin:0 0 8px">${esc(t(state.lang, "thirtyDayTrend"))}</h3>
      <div id="priceChartMount"></div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3>📢 ${esc(t(state.lang, "liveBuyerQuotesTitle"))} (${esc(getCropLabel(cropId, state.lang))})</h3>
      </div>
      ${
        cropQuotes.length === 0
          ? `<p class="muted">${esc(t(state.lang, "noBuyerQuotes"))}</p>`
          : `<div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Buyer / Industry</th>
                    <th>District</th>
                    <th>Bid Price</th>
                    <th>Min Lot</th>
                    <th>Grade</th>
                    <th>Valid Until</th>
                  </tr>
                </thead>
                <tbody>
                  ${cropQuotes
                    .map(
                      q => `
                    <tr>
                      <td><strong>${esc(q.buyerName)}</strong></td>
                      <td>${esc(getDistrictLabel(q.district, state.lang))}</td>
                      <td><strong style="color:var(--primary-dark)">₹${q.pricePerKg}/kg</strong></td>
                      <td>${Number(q.minQtyKg).toLocaleString()} kg</td>
                      <td>${esc(q.grade)}</td>
                      <td>${esc(q.validUntil || "-")}</td>
                    </tr>
                  `
                    )
                    .join("")}
                </tbody>
              </table>
            </div>`
      }
    </div>
  `;

  populateCropSelect(document.getElementById("marketCropSelect"), state.marketCrop);
  renderPriceChartSvg(document.getElementById("priceChartMount"), series, state.lang);

  document.getElementById("marketCropSelect").addEventListener("change", e => {
    state.marketCrop = e.target.value;
    renderApp();
  });

  document.getElementById("fetchAgmarknetBtn").addEventListener("click", async () => {
    const res = await api.fetchAgmarknet(crop.agmarknetName);
    if (res.ok && res.records && res.records.length > 0) {
      const rec = res.records[0];
      const modalKg = Math.round((Number(rec.modal_price || 3200) / 100) * 10) / 10;
      state.liveAgmarknetPrices[cropId] = {
        pricePerKg: modalKg,
        market: rec.market || rec.district || "Tamil Nadu",
        arrivalDate: rec.arrival_date || ""
      };
      showToast(`Live Agmarknet updated: ₹${modalKg}/kg (${rec.market || "TN"})`);
      renderApp();
    } else if (res.reason === "no_api_key") {
      showToast("Add a free data.gov.in API key in ⚙️ Settings to pull live Agmarknet records.", true);
      openSettingsModal();
    } else {
      showToast("Agmarknet API unreachable right now — showing TN calibrated benchmark + buyer quotes.", true);
    }
  });
}

// ==========================================
// 3. FARMER SELLING & INCOMING REQUESTS
// ==========================================
function renderSellingScreen(main) {
  const pre = state.prefillListing || {};
  const myListings = state.db.listings.filter(l => l.farmerId === state.user.id);
  const incoming = state.db.requests.filter(r => r.farmerId === state.user.id);

  main.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h3>🧺 ${esc(t(state.lang, "sellTitle"))}</h3>
        </div>
        <form id="createListingForm">
          <div class="form-row-2">
            <div class="field">
              <label for="sellCrop">${esc(t(state.lang, "cropLabel"))}</label>
              <select id="sellCrop"></select>
            </div>
            <div class="field">
              <label for="sellDistrict">${esc(t(state.lang, "districtLabel"))}</label>
              <select id="sellDistrict"></select>
            </div>
          </div>
          <div class="form-row-2">
            <div class="field">
              <label for="sellQty">${esc(t(state.lang, "quantityKg"))}</label>
              <input id="sellQty" type="number" min="50" required value="${esc(pre.quantityKg || 1500)}" />
            </div>
            <div class="field">
              <label for="sellPrice">${esc(t(state.lang, "askingPrice"))}</label>
              <input id="sellPrice" type="number" step="0.5" min="1" required value="${esc(pre.pricePerKg || 35)}" />
            </div>
          </div>
          <div class="form-row-2">
            <div class="field">
              <label for="sellGrade">${esc(t(state.lang, "gradeLabel"))}</label>
              <select id="sellGrade">
                <option value="Grade A">Grade A</option>
                <option value="Export">Export</option>
                <option value="Standard">Standard</option>
              </select>
            </div>
            <div class="field">
              <label for="sellDate">${esc(t(state.lang, "harvestDateLabel"))}</label>
              <input id="sellDate" type="date" required value="${esc(pre.harvestDate || "2026-12-05")}" />
            </div>
          </div>
          <div class="field">
            <label for="sellNotes">${esc(t(state.lang, "notesLabel"))}</label>
            <input id="sellNotes" type="text" placeholder="Freshly harvested, ventilated crates" />
          </div>
          <button type="submit" class="btn btn-primary btn-block">${esc(t(state.lang, "publishListing"))}</button>
        </form>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>📩 ${esc(t(state.lang, "incomingRequests"))}</h3>
        </div>
        ${
          incoming.length === 0
            ? `<p class="muted">${esc(t(state.lang, "noDataYet"))}</p>`
            : `<div class="item-list">
                ${incoming
                  .map(
                    r => `
                  <div class="item-row ${r.status === "accepted" ? "highlight" : ""}">
                    <div>
                      <div class="item-title">${esc(r.buyerName)} • ${esc(getCropLabel(r.crop, state.lang))}</div>
                      <div class="item-meta">
                        ${Number(r.quantityKg).toLocaleString()} kg @ <strong>₹${r.offeredPricePerKg}/kg</strong> •
                        ${esc(getDistrictLabel(r.originDistrict, state.lang))} → ${esc(getDistrictLabel(r.deliveryDistrict, state.lang))}
                      </div>
                      ${r.notes ? `<div class="item-meta">${esc(r.notes)}</div>` : ""}
                    </div>
                    <div class="item-actions">
                      ${statusPillHtml(r.status)}
                      ${
                        r.status === "pending"
                          ? `<button class="btn btn-primary btn-xs" data-acc-req="${esc(r.id)}">${esc(t(state.lang, "acceptBtn"))}</button>
                             <button class="btn btn-danger-soft btn-xs" data-rej-req="${esc(r.id)}">${esc(t(state.lang, "rejectBtn"))}</button>`
                          : ""
                      }
                      ${
                        r.status === "accepted"
                          ? `<button class="btn btn-teal btn-xs" data-book-req="${esc(r.id)}">🚛 ${esc(t(state.lang, "bookTransportNow"))}</button>`
                          : ""
                      }
                    </div>
                  </div>
                `
                  )
                  .join("")}
              </div>`
        }
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3>📋 ${esc(t(state.lang, "myListings"))}</h3>
      </div>
      ${
        myListings.length === 0
          ? `<p class="muted">${esc(t(state.lang, "noDataYet"))}</p>`
          : `<div class="item-list">
              ${myListings
                .map(
                  l => `
                <div class="item-row">
                  <div>
                    <div class="item-title">${esc(getCropLabel(l.crop, state.lang))} — ${Number(l.quantityKg).toLocaleString()} kg @ ₹${l.pricePerKg}/kg</div>
                    <div class="item-meta">${esc(getDistrictLabel(l.district, state.lang))} • ${esc(l.grade)} • ${esc(l.harvestDate)} ${l.notes ? "• " + esc(l.notes) : ""}</div>
                  </div>
                  <div class="item-actions">
                    ${statusPillHtml(l.status)}
                    <button class="btn btn-danger-soft btn-xs" data-del-lst="${esc(l.id)}">${esc(t(state.lang, "removeBtn"))}</button>
                  </div>
                </div>
              `
                )
                .join("")}
            </div>`
      }
    </div>
  `;

  populateCropSelect(document.getElementById("sellCrop"), pre.crop || "tomato");
  populateDistrictSelect(document.getElementById("sellDistrict"), pre.district || state.activeDistrict);
  state.prefillListing = null;

  document.getElementById("createListingForm").addEventListener("submit", async e => {
    e.preventDefault();
    await api.createListing({
      crop: document.getElementById("sellCrop").value,
      district: document.getElementById("sellDistrict").value,
      quantityKg: Number(document.getElementById("sellQty").value),
      pricePerKg: Number(document.getElementById("sellPrice").value),
      grade: document.getElementById("sellGrade").value,
      harvestDate: document.getElementById("sellDate").value,
      notes: document.getElementById("sellNotes").value.trim()
    });
    await refreshDb();
    showToast("Produce listing published to shared marketplace!");
    renderApp();
  });

  main.querySelectorAll("[data-acc-req]").forEach(btn => {
    btn.addEventListener("click", async () => {
      await api.updateRequestStatus(btn.dataset.accReq, "accepted");
      await refreshDb();
      showToast("Order accepted! Click 'Book Transport' to dispatch.");
      renderApp();
    });
  });

  main.querySelectorAll("[data-rej-req]").forEach(btn => {
    btn.addEventListener("click", async () => {
      await api.updateRequestStatus(btn.dataset.rejReq, "rejected");
      await refreshDb();
      renderApp();
    });
  });

  main.querySelectorAll("[data-book-req]").forEach(btn => {
    btn.addEventListener("click", () => {
      const req = state.db.requests.find(x => x.id === btn.dataset.bookReq);
      if (!req) return;
      state.transportInput = {
        origin: req.originDistrict,
        destination: req.deliveryDistrict,
        cropId: req.crop,
        weightKg: req.quantityKg,
        travelDate: "2026-12-05",
        requestId: req.id
      };
      state.activeTab = "transport";
      renderApp();
      runTransportAnalysis();
    });
  });

  main.querySelectorAll("[data-del-lst]").forEach(btn => {
    btn.addEventListener("click", async () => {
      await api.deleteListing(btn.dataset.delLst);
      await refreshDb();
      renderApp();
    });
  });
}

// ==========================================
// 4. BUYER SCREENS: BROWSE PRODUCE & POST QUOTES
// ==========================================
function renderBuyerMarketScreen(main) {
  const listings = state.db.listings.filter(l => {
    if (l.status !== "available" || Number(l.quantityKg) <= 0) return false;
    if (state.buyerFilterCrop !== "all" && l.crop !== state.buyerFilterCrop) return false;
    if (state.buyerFilterDistrict !== "all" && l.district !== state.buyerFilterDistrict) return false;
    return true;
  });

  const myRequests = state.db.requests.filter(r => r.buyerId === state.user.id);

  main.innerHTML = `
    <div class="card">
      <div class="card-header">
        <h3>🛒 ${esc(t(state.lang, "browseListingsTitle"))}</h3>
        <div class="item-actions">
          <select id="buyerCropFilter" class="select-compact"></select>
          <select id="buyerDistFilter" class="select-compact"></select>
        </div>
      </div>

      ${
        listings.length === 0
          ? `<p class="muted">${esc(t(state.lang, "noDataYet"))}</p>`
          : `<div class="item-list">
              ${listings
                .map(
                  l => `
                <div class="item-row">
                  <div>
                    <div class="item-title">${esc(getCropLabel(l.crop, state.lang))} • ${Number(l.quantityKg).toLocaleString()} kg @ ₹${l.pricePerKg}/kg</div>
                    <div class="item-meta">
                      👨‍🌾 ${esc(l.farmerName)} • 📍 ${esc(getDistrictLabel(l.district, state.lang))} • ${esc(l.grade)} • Ready ${esc(l.harvestDate)}
                    </div>
                    ${l.notes ? `<div class="item-meta">${esc(l.notes)}</div>` : ""}
                  </div>
                  <div class="item-actions">
                    <button type="button" class="btn btn-primary btn-sm" data-req-lst="${esc(l.id)}">${esc(t(state.lang, "sendRequestBtn"))}</button>
                  </div>
                </div>
              `
                )
                .join("")}
            </div>`
      }
    </div>

    <div class="card">
      <div class="card-header">
        <h3>📨 ${esc(t(state.lang, "mySentRequests"))}</h3>
      </div>
      ${
        myRequests.length === 0
          ? `<p class="muted">${esc(t(state.lang, "noDataYet"))}</p>`
          : `<div class="item-list">
              ${myRequests
                .map(
                  r => `
                <div class="item-row ${r.status === "accepted" ? "highlight" : ""}">
                  <div>
                    <div class="item-title">${esc(getCropLabel(r.crop, state.lang))} (${Number(r.quantityKg).toLocaleString()} kg @ ₹${r.offeredPricePerKg}/kg)</div>
                    <div class="item-meta">Farmer: ${esc(r.farmerName)} • ${esc(getDistrictLabel(r.originDistrict, state.lang))} → ${esc(getDistrictLabel(r.deliveryDistrict, state.lang))}</div>
                  </div>
                  <div class="item-actions">
                    ${statusPillHtml(r.status)}
                    ${
                      r.status === "accepted"
                        ? `<button type="button" class="btn btn-teal btn-xs" data-buyer-book="${esc(r.id)}">🚛 ${esc(t(state.lang, "arrangeTransport"))}</button>`
                        : ""
                    }
                  </div>
                </div>
              `
                )
                .join("")}
            </div>`
      }
    </div>
  `;

  populateCropSelect(document.getElementById("buyerCropFilter"), state.buyerFilterCrop, true);
  populateDistrictSelect(document.getElementById("buyerDistFilter"), state.buyerFilterDistrict, true);

  document.getElementById("buyerCropFilter").addEventListener("change", e => {
    state.buyerFilterCrop = e.target.value;
    renderApp();
  });
  document.getElementById("buyerDistFilter").addEventListener("change", e => {
    state.buyerFilterDistrict = e.target.value;
    renderApp();
  });

  main.querySelectorAll("[data-req-lst]").forEach(btn => {
    btn.addEventListener("click", () => {
      const listing = state.db.listings.find(x => x.id === btn.dataset.reqLst);
      if (listing) openPurchaseRequestModal(listing);
    });
  });

  main.querySelectorAll("[data-buyer-book]").forEach(btn => {
    btn.addEventListener("click", () => {
      const req = state.db.requests.find(x => x.id === btn.dataset.buyerBook);
      if (!req) return;
      state.transportInput = {
        origin: req.originDistrict,
        destination: req.deliveryDistrict,
        cropId: req.crop,
        weightKg: req.quantityKg,
        travelDate: "2026-12-05",
        requestId: req.id
      };
      state.activeTab = "transport";
      renderApp();
      runTransportAnalysis();
    });
  });
}

function renderBuyerQuotesScreen(main) {
  const myQuotes = state.db.buyerPrices.filter(
    q => q.buyerId === state.user.id || (state.user.role !== "buyer" && q.buyerId === "usr_buyer_1")
  );

  main.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h3>📢 ${esc(t(state.lang, "postQuoteTitle"))}</h3>
        </div>
        <form id="postQuoteForm">
          <div class="form-row-2">
            <div class="field">
              <label for="qCrop">${esc(t(state.lang, "cropLabel"))}</label>
              <select id="qCrop"></select>
            </div>
            <div class="field">
              <label for="qDistrict">${esc(t(state.lang, "districtLabel"))}</label>
              <select id="qDistrict"></select>
            </div>
          </div>
          <div class="form-row-2">
            <div class="field">
              <label for="qPrice">${esc(t(state.lang, "askingPrice"))}</label>
              <input id="qPrice" type="number" step="0.5" min="1" required value="38" />
            </div>
            <div class="field">
              <label for="qMinQty">${esc(t(state.lang, "minQtyKg"))}</label>
              <input id="qMinQty" type="number" min="100" required value="1000" />
            </div>
          </div>
          <div class="form-row-2">
            <div class="field">
              <label for="qGrade">${esc(t(state.lang, "gradeLabel"))}</label>
              <select id="qGrade">
                <option value="Grade A">Grade A</option>
                <option value="Export">Export</option>
                <option value="Standard">Standard</option>
              </select>
            </div>
            <div class="field">
              <label for="qValid">${esc(t(state.lang, "validUntil"))}</label>
              <input id="qValid" type="date" required value="2026-12-12" />
            </div>
          </div>
          <button type="submit" class="btn btn-primary btn-block">${esc(t(state.lang, "postQuoteBtn"))}</button>
        </form>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>📋 ${esc(t(state.lang, "liveBuyerQuotesTitle"))}</h3>
        </div>
        ${
          myQuotes.length === 0
            ? `<p class="muted">${esc(t(state.lang, "noDataYet"))}</p>`
            : `<div class="item-list">
                ${myQuotes
                  .map(
                    q => `
                  <div class="item-row">
                    <div>
                      <div class="item-title">${esc(getCropLabel(q.crop, state.lang))} • ₹${q.pricePerKg}/kg</div>
                      <div class="item-meta">${esc(getDistrictLabel(q.district, state.lang))} • Min ${Number(q.minQtyKg).toLocaleString()} kg • Valid ${esc(q.validUntil)}</div>
                    </div>
                    <button class="btn btn-danger-soft btn-xs" data-del-quote="${esc(q.id)}">${esc(t(state.lang, "removeBtn"))}</button>
                  </div>
                `
                  )
                  .join("")}
              </div>`
        }
      </div>
    </div>
  `;

  populateCropSelect(document.getElementById("qCrop"), "tomato");
  populateDistrictSelect(document.getElementById("qDistrict"), state.activeDistrict);

  document.getElementById("postQuoteForm").addEventListener("submit", async e => {
    e.preventDefault();
    await api.createBuyerPrice({
      crop: document.getElementById("qCrop").value,
      district: document.getElementById("qDistrict").value,
      pricePerKg: Number(document.getElementById("qPrice").value),
      minQtyKg: Number(document.getElementById("qMinQty").value),
      grade: document.getElementById("qGrade").value,
      validUntil: document.getElementById("qValid").value
    });
    await refreshDb();
    showToast("Buyer district quote published! Farmers can now see it live.");
    renderApp();
  });

  main.querySelectorAll("[data-del-quote]").forEach(btn => {
    btn.addEventListener("click", async () => {
      await api.deleteBuyerPrice(btn.dataset.delQuote);
      await refreshDb();
      renderApp();
    });
  });
}

// ==========================================
// 5. TRANSPORT WEATHER, ROUTING & BOOKING
// ==========================================
function renderTransportScreen(main) {
  const inp = state.transportInput;
  const bookings = state.db.bookings.filter(
    b => state.activeRole === "transporter" || b.bookedById === state.user.id || b.bookedById === "usr_farmer_1"
  );

  main.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <h2>🚛 ${esc(t(state.lang, "transportPlannerTitle"))}</h2>
        </div>
      </div>

      <form id="transportSearchForm">
        <div class="form-row-4">
          <div class="field">
            <label for="trOrigin">${esc(t(state.lang, "pickupPlace"))}</label>
            <select id="trOrigin"></select>
          </div>
          <div class="field">
            <label for="trDest">${esc(t(state.lang, "deliveryPlace"))}</label>
            <select id="trDest"></select>
          </div>
          <div class="field">
            <label for="trCrop">${esc(t(state.lang, "cropLabel"))}</label>
            <select id="trCrop"></select>
          </div>
          <div class="field">
            <label for="trWeight">${esc(t(state.lang, "loadWeightKg"))}</label>
            <input id="trWeight" type="number" min="100" required value="${esc(inp.weightKg)}" />
          </div>
        </div>
        <div class="form-row-3" style="align-items:end">
          <div class="field" style="margin-bottom:0">
            <label for="trDate">${esc(t(state.lang, "travelDate"))}</label>
            <input id="trDate" type="date" required value="${esc(inp.travelDate)}" />
          </div>
          <div>
            <button type="submit" class="btn btn-primary" id="trAnalyzeBtn">🛣️ ${esc(t(state.lang, "checkRouteBtn"))}</button>
          </div>
        </div>
      </form>
    </div>

    <div id="transportResultsBox"></div>

    <div class="card">
      <div class="card-header">
        <h3>📦 ${esc(t(state.lang, "myBookingsTitle"))}</h3>
      </div>
      ${
        bookings.length === 0
          ? `<p class="muted">${esc(t(state.lang, "noDataYet"))}</p>`
          : `<div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Vehicle</th>
                    <th>Corridor</th>
                    <th>Crop & Weight</th>
                    <th>Date</th>
                    <th>Distance & Cost</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  ${bookings
                    .map(
                      b => `
                    <tr>
                      <td><strong>${esc(b.vehicleName)}</strong></td>
                      <td>${esc(getDistrictLabel(b.originDistrict, state.lang))} → ${esc(getDistrictLabel(b.destinationDistrict, state.lang))}</td>
                      <td>${esc(getCropLabel(b.crop, state.lang))} • ${Number(b.weightKg).toLocaleString()} kg</td>
                      <td>${esc(b.travelDate)}</td>
                      <td>${b.distanceKm} km • <strong>₹${Number(b.estimatedCost).toLocaleString()}</strong></td>
                      <td>${statusPillHtml(b.status)}</td>
                    </tr>
                  `
                    )
                    .join("")}
                </tbody>
              </table>
            </div>`
      }
    </div>
  `;

  populateDistrictSelect(document.getElementById("trOrigin"), inp.origin);
  populateDistrictSelect(document.getElementById("trDest"), inp.destination);
  populateCropSelect(document.getElementById("trCrop"), inp.cropId);

  document.getElementById("transportSearchForm").addEventListener("submit", async e => {
    e.preventDefault();
    state.transportInput = {
      origin: document.getElementById("trOrigin").value,
      destination: document.getElementById("trDest").value,
      cropId: document.getElementById("trCrop").value,
      weightKg: Number(document.getElementById("trWeight").value),
      travelDate: document.getElementById("trDate").value,
      requestId: state.transportInput.requestId || null
    };
    await runTransportAnalysis();
  });

  if (state.transportAnalysis) {
    renderTransportResults();
  } else {
    runTransportAnalysis();
  }
}

async function runTransportAnalysis() {
  const inp = state.transportInput;
  const [route, originFc, destFc] = await Promise.all([
    getRoadRoute(inp.origin, inp.destination, api.apiBase),
    get7DayForecast(inp.origin, api.apiBase),
    get7DayForecast(inp.destination, api.apiBase)
  ]);

  const corridor = evaluateTransportCorridor(originFc, destFc, inp.cropId, state.lang);
  const eligibleVehicles = state.db.vehicles
    .filter(v => v.available !== false && Number(v.capacityKg) >= Number(inp.weightKg))
    .map(v => ({
      ...v,
      estimatedCost: Math.round(route.distanceKm * Number(v.ratePerKm))
    }))
    .sort((a, b) => a.estimatedCost - b.estimatedCost);

  state.transportAnalysis = { route, corridor, vehicles: eligibleVehicles };
  renderTransportResults();
}

function renderTransportResults() {
  const box = document.getElementById("transportResultsBox");
  if (!box || !state.transportAnalysis) return;

  const { route, corridor, vehicles } = state.transportAnalysis;
  const inp = state.transportInput;
  const crop = getCrop(inp.cropId);
  const selectedDay = corridor.days.find(d => d.date === inp.travelDate) || corridor.bestDay || corridor.days[0];

  box.innerHTML = `
    <div class="card">
      <div class="card-header">
        <div>
          <h3>🛣️ ${esc(t(state.lang, "routeSummary"))}: ${esc(getDistrictLabel(inp.origin, state.lang))} → ${esc(getDistrictLabel(inp.destination, state.lang))}</h3>
          <p class="muted" style="margin:4px 0 0">
            <strong>${route.distanceKm} km</strong> • ~${Math.floor(route.durationMin / 60)}h ${route.durationMin % 60}m •
            <span class="pill pill-teal pill-xs">${esc(route.source)}</span>
            ${crop.perishable ? `<span class="pill pill-warning pill-xs">🔥 ${esc(t(state.lang, "perishableAlert"))}</span>` : ""}
          </p>
        </div>
      </div>

      <div id="routeSvgMount" style="margin-bottom:16px"></div>

      <div class="weather-strip" style="margin-bottom:18px">
        ${corridor.days
          .map(
            d => `
          <div class="weather-day-card ${d.isBestDay ? "best-star" : ""}">
            <div class="day-top">
              <span>${d.date.slice(5)}</span>
              ${d.isBestDay ? `<span class="star-tag">★ ${esc(t(state.lang, "bestDayStar"))}</span>` : ""}
            </div>
            <div>${weatherBadgeHtml(d.rating)} <strong>${d.combinedScore}/100</strong></div>
            <div class="day-metrics">
              <span><strong>${esc(t(state.lang, "originWeather"))}:</strong> ${d.origin.maxTempC}°C, ${d.origin.rainMm}mm, ${d.origin.windKmh}km/h</span>
              <span><strong>${esc(t(state.lang, "destWeather"))}:</strong> ${d.dest.maxTempC}°C, ${d.dest.rainMm}mm, ${d.dest.windKmh}km/h</span>
            </div>
            <small class="muted" style="font-size:0.72rem">${esc(d.originEval.reason)}</small>
          </div>
        `
          )
          .join("")}
      </div>

      <h3 style="margin:0 0 10px">🚚 ${esc(t(state.lang, "availableVehiclesTitle"))} (≥ ${Number(inp.weightKg).toLocaleString()} kg)</h3>
      ${
        vehicles.length === 0
          ? `<p class="muted">No single vehicle available above ${Number(inp.weightKg).toLocaleString()} kg. Split load or add a larger vehicle.</p>`
          : `<div class="item-list">
              ${vehicles
                .map(
                  (v, idx) => `
                <div class="item-row ${idx === 0 ? "highlight" : ""}">
                  <div>
                    <div class="item-title">
                      ${idx === 0 ? "💰 " : ""}${esc(v.name)} (${esc(v.type)})
                      ${v.coldChain ? `<span class="pill pill-teal pill-xs">❄️ Reefer</span>` : ""}
                    </div>
                    <div class="item-meta">
                      ${esc(v.transporterName)} • ${esc(v.regNo)} • Base: ${esc(getDistrictLabel(v.baseDistrict, state.lang))} •
                      Cap: ${Number(v.capacityKg).toLocaleString()} kg • ₹${v.ratePerKm}/km
                    </div>
                  </div>
                  <div class="item-actions">
                    <div style="text-align:right; margin-right:8px">
                      <strong style="font-size:1.08rem; color:var(--primary-dark)">₹${v.estimatedCost.toLocaleString()}</strong>
                      <div class="muted" style="font-size:0.74rem">${route.distanceKm} km × ₹${v.ratePerKm}</div>
                    </div>
                    <button type="button" class="btn btn-primary btn-sm" data-book-veh="${esc(v.id)}">${esc(t(state.lang, "bookVehicleBtn"))}</button>
                  </div>
                </div>
              `
                )
                .join("")}
            </div>`
      }
    </div>
  `;

  renderRouteCorridorSvg(
    document.getElementById("routeSvgMount"),
    route,
    getDistrictLabel(inp.origin, state.lang),
    getDistrictLabel(inp.destination, state.lang)
  );

  box.querySelectorAll("[data-book-veh]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const v = vehicles.find(x => x.id === btn.dataset.bookVeh);
      if (!v) return;
      await api.createBooking({
        requestId: inp.requestId,
        bookedByRole: state.activeRole,
        transporterId: v.transporterId,
        vehicleId: v.id,
        vehicleName: v.name,
        crop: inp.cropId,
        weightKg: inp.weightKg,
        originDistrict: inp.origin,
        destinationDistrict: inp.destination,
        travelDate: inp.travelDate,
        distanceKm: route.distanceKm,
        durationMin: route.durationMin,
        distanceMethod: route.source,
        estimatedCost: v.estimatedCost,
        weatherRating: selectedDay ? selectedDay.rating : "good"
      });
      state.transportInput.requestId = null;
      await refreshDb();
      showToast(`Vehicle ${v.name} booked for ₹${v.estimatedCost.toLocaleString()}!`);
      renderApp();
    });
  });
}

// ==========================================
// 6. TRANSPORTER DISPATCH & FLEET SCREENS
// ==========================================
function renderTransporterDispatchScreen(main) {
  const allBookings = state.db.bookings;
  const myFleetCount = state.db.vehicles.filter(
    v => v.transporterId === state.user.id || (state.user.role !== "transporter" && v.transporterId === "usr_trans_1")
  ).length;
  const totalEarnings = allBookings
    .filter(b => b.status === "delivered" || b.status === "confirmed")
    .reduce((s, b) => s + Number(b.estimatedCost || 0), 0);

  main.innerHTML = `
    <div class="grid-3" style="margin-bottom:18px">
      <div class="kpi-card">
        <div class="kpi-label">Active Bookings</div>
        <div class="kpi-val">${allBookings.length}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">My Fleet Size</div>
        <div class="kpi-val">${myFleetCount}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-label">Confirmed / Delivered Value</div>
        <div class="kpi-val">₹${totalEarnings.toLocaleString()}</div>
      </div>
    </div>

    <div class="card">
      <div class="card-header">
        <h3>📦 ${esc(t(state.lang, "myBookingsTitle"))}</h3>
      </div>
      ${
        allBookings.length === 0
          ? `<p class="muted">${esc(t(state.lang, "noDataYet"))}</p>`
          : `<div class="item-list">
              ${allBookings
                .map(
                  b => `
                <div class="item-row">
                  <div>
                    <div class="item-title">${esc(b.vehicleName)} • ${esc(getDistrictLabel(b.originDistrict, state.lang))} → ${esc(getDistrictLabel(b.destinationDistrict, state.lang))}</div>
                    <div class="item-meta">
                      ${esc(getCropLabel(b.crop, state.lang))} (${Number(b.weightKg).toLocaleString()} kg) • Date: ${esc(b.travelDate)} •
                      ${b.distanceKm} km • <strong>₹${Number(b.estimatedCost).toLocaleString()}</strong> • By ${esc(b.bookedByName)}
                    </div>
                  </div>
                  <div class="item-actions">
                    ${statusPillHtml(b.status)}
                    ${b.status === "requested" ? `<button class="btn btn-primary btn-xs" data-bkg-status="confirmed" data-bkg-id="${esc(b.id)}">${esc(t(state.lang, "confirmBookingBtn"))}</button>` : ""}
                    ${b.status === "confirmed" ? `<button class="btn btn-teal btn-xs" data-bkg-status="in_transit" data-bkg-id="${esc(b.id)}">${esc(t(state.lang, "startTransitBtn"))}</button>` : ""}
                    ${b.status === "confirmed" || b.status === "in_transit" ? `<button class="btn btn-primary btn-xs" data-bkg-status="delivered" data-bkg-id="${esc(b.id)}">${esc(t(state.lang, "markDeliveredBtn"))}</button>` : ""}
                  </div>
                </div>
              `
                )
                .join("")}
            </div>`
      }
    </div>
  `;

  main.querySelectorAll("[data-bkg-status]").forEach(btn => {
    btn.addEventListener("click", async () => {
      await api.updateBookingStatus(btn.dataset.bkgId, btn.dataset.bkgStatus);
      await refreshDb();
      showToast(`Trip status updated to ${btn.dataset.bkgStatus}`);
      renderApp();
    });
  });
}

function renderTransporterFleetScreen(main) {
  const myFleet = state.db.vehicles.filter(
    v => v.transporterId === state.user.id || (state.user.role !== "transporter" && v.transporterId === "usr_trans_1")
  );

  main.innerHTML = `
    <div class="grid-2">
      <div class="card">
        <div class="card-header">
          <h3>➕ ${esc(t(state.lang, "addVehicleTitle"))}</h3>
        </div>
        <form id="addVehicleForm">
          <div class="field">
            <label for="vehName">${esc(t(state.lang, "vehicleName"))}</label>
            <input id="vehName" type="text" required placeholder="Eicher Pro 2049" />
          </div>
          <div class="form-row-2">
            <div class="field">
              <label for="vehType">${esc(t(state.lang, "vehicleType"))}</label>
              <select id="vehType">
                <option value="Mini Truck">${esc(t(state.lang, "vehMiniTruck"))}</option>
                <option value="Reefer Van">${esc(t(state.lang, "vehReeferVan"))}</option>
                <option value="Medium Truck">${esc(t(state.lang, "vehMediumTruck"))}</option>
                <option value="Heavy Lorry">${esc(t(state.lang, "vehHeavyLorry"))}</option>
              </select>
            </div>
            <div class="field">
              <label for="vehReg">${esc(t(state.lang, "regNumber"))}</label>
              <input id="vehReg" type="text" required placeholder="TN-30-AB-1234" />
            </div>
          </div>
          <div class="form-row-3">
            <div class="field">
              <label for="vehBase">${esc(t(state.lang, "districtLabel"))}</label>
              <select id="vehBase"></select>
            </div>
            <div class="field">
              <label for="vehCap">${esc(t(state.lang, "capacityKg"))}</label>
              <input id="vehCap" type="number" min="300" required value="3000" />
            </div>
            <div class="field">
              <label for="vehRate">${esc(t(state.lang, "ratePerKm"))}</label>
              <input id="vehRate" type="number" min="8" required value="28" />
            </div>
          </div>
          <div class="field" style="flex-direction:row; align-items:center; gap:8px">
            <input id="vehCold" type="checkbox" style="width:auto" />
            <label for="vehCold" style="margin:0">${esc(t(state.lang, "coldChainLabel"))}</label>
          </div>
          <button type="submit" class="btn btn-primary btn-block">${esc(t(state.lang, "addVehicleBtn"))}</button>
        </form>
      </div>

      <div class="card">
        <div class="card-header">
          <h3>🚛 ${esc(t(state.lang, "myFleetTitle"))}</h3>
        </div>
        ${
          myFleet.length === 0
            ? `<p class="muted">${esc(t(state.lang, "noDataYet"))}</p>`
            : `<div class="item-list">
                ${myFleet
                  .map(
                    v => `
                  <div class="item-row">
                    <div>
                      <div class="item-title">${esc(v.name)} ${v.coldChain ? "❄️" : ""}</div>
                      <div class="item-meta">${esc(v.regNo)} • ${esc(getDistrictLabel(v.baseDistrict, state.lang))} • ${Number(v.capacityKg).toLocaleString()} kg • ₹${v.ratePerKm}/km</div>
                    </div>
                    <button class="btn btn-danger-soft btn-xs" data-del-veh="${esc(v.id)}">${esc(t(state.lang, "removeBtn"))}</button>
                  </div>
                `
                  )
                  .join("")}
              </div>`
        }
      </div>
    </div>
  `;

  populateDistrictSelect(document.getElementById("vehBase"), state.activeDistrict);

  document.getElementById("addVehicleForm").addEventListener("submit", async e => {
    e.preventDefault();
    await api.createVehicle({
      name: document.getElementById("vehName").value.trim(),
      type: document.getElementById("vehType").value,
      regNo: document.getElementById("vehReg").value.trim().toUpperCase(),
      baseDistrict: document.getElementById("vehBase").value,
      capacityKg: Number(document.getElementById("vehCap").value),
      ratePerKm: Number(document.getElementById("vehRate").value),
      coldChain: document.getElementById("vehCold").checked
    });
    await refreshDb();
    showToast("Vehicle added to shared fleet!");
    renderApp();
  });

  main.querySelectorAll("[data-del-veh]").forEach(btn => {
    btn.addEventListener("click", async () => {
      await api.deleteVehicle(btn.dataset.delVeh);
      await refreshDb();
      renderApp();
    });
  });
}

// ==========================================
// MODALS
// ==========================================
function openModal(title, html) {
  document.getElementById("modalTitle").textContent = title;
  document.getElementById("modalBody").innerHTML = html;
  document.getElementById("modalBackdrop").classList.remove("hidden");
}

function closeModal() {
  document.getElementById("modalBackdrop").classList.add("hidden");
}

function openPurchaseRequestModal(listing) {
  openModal(
    `${t(state.lang, "sendRequestBtn")} — ${getCropLabel(listing.crop, state.lang)}`,
    `
    <form id="purchaseReqForm">
      <p class="muted" style="margin-top:0">
        Farmer: <strong>${esc(listing.farmerName)}</strong> • Origin: <strong>${esc(getDistrictLabel(listing.district, state.lang))}</strong> •
        Available: ${Number(listing.quantityKg).toLocaleString()} kg @ ₹${listing.pricePerKg}/kg
      </p>
      <div class="form-row-2">
        <div class="field">
          <label for="prQty">${esc(t(state.lang, "quantityKg"))}</label>
          <input id="prQty" type="number" min="50" max="${listing.quantityKg}" required value="${Math.min(1500, listing.quantityKg)}" />
        </div>
        <div class="field">
          <label for="prPrice">${esc(t(state.lang, "askingPrice"))}</label>
          <input id="prPrice" type="number" step="0.5" min="1" required value="${listing.pricePerKg}" />
        </div>
      </div>
      <div class="field">
        <label for="prDest">${esc(t(state.lang, "deliveryPlace"))}</label>
        <select id="prDest"></select>
      </div>
      <div class="field">
        <label for="prNotes">${esc(t(state.lang, "notesLabel"))}</label>
        <input id="prNotes" type="text" placeholder="Deliver in ventilated crates" />
      </div>
      <button type="submit" class="btn btn-primary btn-block">${esc(t(state.lang, "sendRequestBtn"))}</button>
    </form>
  `
  );
  populateDistrictSelect(document.getElementById("prDest"), state.activeDistrict);

  document.getElementById("purchaseReqForm").addEventListener("submit", async e => {
    e.preventDefault();
    await api.createRequest({
      listingId: listing.id,
      crop: listing.crop,
      farmerId: listing.farmerId,
      farmerName: listing.farmerName,
      originDistrict: listing.district,
      deliveryDistrict: document.getElementById("prDest").value,
      quantityKg: Number(document.getElementById("prQty").value),
      offeredPricePerKg: Number(document.getElementById("prPrice").value),
      notes: document.getElementById("prNotes").value.trim()
    });
    closeModal();
    await refreshDb();
    showToast("Purchase request sent to farmer!");
    renderApp();
  });
}

function openSettingsModal() {
  const settings = api.getSettings();
  openModal(
    t(state.lang, "syncSettingsTitle"),
    `
    <form id="settingsForm">
      <div class="field">
        <label for="agmarknetKeyInput">${esc(t(state.lang, "agmarknetKeyPlaceholder"))}</label>
        <input id="agmarknetKeyInput" type="text" value="${esc(settings.agmarknetKey || "")}" placeholder="Paste data.gov.in API key (optional)" />
      </div>
      <p class="muted" style="font-size:0.8rem">
        Server mode: <strong>${api.serverOnline ? "Shared Server DB (/api/state)" : "Local Browser Fallback"}</strong>.
        Run <code>start-app.bat</code> to share data live across multiple browsers and phones on your network.
      </p>
      <button type="submit" class="btn btn-primary btn-block">${esc(t(state.lang, "saveSettings"))}</button>
    </form>
  `
  );
  document.getElementById("settingsForm").addEventListener("submit", e => {
    e.preventDefault();
    api.saveSettings({
      ...settings,
      agmarknetKey: document.getElementById("agmarknetKeyInput").value.trim()
    });
    closeModal();
    showToast("Settings saved!");
  });
}

// ==========================================
// MAIN RENDER & LIFECYCLE
// ==========================================
async function refreshDb() {
  state.db = await api.fetchState();
}

function renderApp() {
  const authView = document.getElementById("authView");
  const appShell = document.getElementById("appShell");

  applyStaticTranslations();

  if (!state.user) {
    authView.classList.remove("hidden");
    appShell.classList.add("hidden");
    return;
  }

  authView.classList.add("hidden");
  appShell.classList.remove("hidden");
  renderUserHeader();
  renderRoleNav();

  const main = document.getElementById("mainContent");
  switch (state.activeTab) {
    case "harvestPlan":
      renderHarvestPlanner(main);
      break;
    case "marketPrices":
      renderMarketPrices(main);
      break;
    case "selling":
      renderSellingScreen(main);
      break;
    case "buyerMarket":
      renderBuyerMarketScreen(main);
      break;
    case "buyerQuotes":
      renderBuyerQuotesScreen(main);
      break;
    case "transport":
      renderTransportScreen(main);
      break;
    case "transDispatch":
      renderTransporterDispatchScreen(main);
      break;
    case "transFleet":
      renderTransporterFleetScreen(main);
      break;
    default:
      renderHarvestPlanner(main);
  }
}

async function enterAuthenticatedApp(user) {
  state.user = user;
  state.activeRole = user.role || "farmer";
  state.activeDistrict = user.district || "Madurai";
  state.harvestInput.district = state.activeDistrict;
  state.transportInput.origin = state.activeDistrict;
  state.activeTab = getTabsForRole(state.activeRole)[0].id;
  await refreshDb();
  renderApp();
}

function bindEvents() {
  // Language toggles
  const toggleLang = () => {
    state.lang = state.lang === "en" ? "ta" : "en";
    localStorage.setItem("uzhavan_lang", state.lang);
    state.harvestResult = null; // Regenerate localized narrative on next run or clear stale language
    renderApp();
  };
  document.getElementById("authLangBtn").addEventListener("click", toggleLang);
  document.getElementById("langToggleBtn").addEventListener("click", toggleLang);

  // Auth tabs
  const tabSignIn = document.getElementById("tabSignInBtn");
  const tabReg = document.getElementById("tabRegisterBtn");
  const loginForm = document.getElementById("loginForm");
  const regForm = document.getElementById("registerForm");

  tabSignIn.addEventListener("click", () => {
    tabSignIn.classList.add("active");
    tabReg.classList.remove("active");
    loginForm.classList.remove("hidden");
    regForm.classList.add("hidden");
  });
  tabReg.addEventListener("click", () => {
    tabReg.classList.add("active");
    tabSignIn.classList.remove("active");
    regForm.classList.remove("hidden");
    loginForm.classList.add("hidden");
  });

  loginForm.addEventListener("submit", async e => {
    e.preventDefault();
    const errEl = document.getElementById("loginError");
    errEl.classList.add("hidden");
    try {
      const user = await api.login(
        document.getElementById("loginEmail").value,
        document.getElementById("loginPassword").value
      );
      await enterAuthenticatedApp(user);
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove("hidden");
    }
  });

  regForm.addEventListener("submit", async e => {
    e.preventDefault();
    const errEl = document.getElementById("registerError");
    errEl.classList.add("hidden");
    try {
      const user = await api.register({
        name: document.getElementById("regName").value,
        phone: document.getElementById("regPhone").value,
        email: document.getElementById("regEmail").value,
        role: document.getElementById("regRole").value,
        district: document.getElementById("regDistrict").value,
        organization: document.getElementById("regOrg").value,
        password: document.getElementById("regPassword").value
      });
      await enterAuthenticatedApp(user);
      showToast("Account created & signed in!");
    } catch (err) {
      errEl.textContent = err.message;
      errEl.classList.remove("hidden");
    }
  });

  // Demo quick login cards
  document.querySelectorAll("[data-demo-email]").forEach(btn => {
    btn.addEventListener("click", async () => {
      try {
        const user = await api.login(btn.dataset.demoEmail, "123456");
        await enterAuthenticatedApp(user);
      } catch (err) {
        showToast(err.message, true);
      }
    });
  });

  // Topbar controls
  document.getElementById("roleSwitcher").addEventListener("change", async e => {
    state.activeRole = e.target.value;
    state.activeTab = getTabsForRole(state.activeRole)[0].id;
    await api.updateProfile({ role: state.activeRole });
    renderApp();
  });

  document.getElementById("globalDistrictSelect").addEventListener("change", async e => {
    state.activeDistrict = e.target.value;
    await api.updateProfile({ district: state.activeDistrict });
    renderApp();
  });

  document.getElementById("gpsBtn").addEventListener("click", () => {
    if (!navigator.geolocation) {
      showToast(t(state.lang, "gpsFailed"), true);
      return;
    }
    const btn = document.getElementById("gpsBtn");
    btn.disabled = true;
    navigator.geolocation.getCurrentPosition(
      async pos => {
        btn.disabled = false;
        const { district, distanceKm } = findNearestDistrict(pos.coords.latitude, pos.coords.longitude);
        state.activeDistrict = district.name;
        await api.updateProfile({ district: district.name });
        showToast(`${t(state.lang, "gpsDetected")}: ${getDistrictLabel(district.name, state.lang)} (${distanceKm} km)`);
        renderApp();
      },
      () => {
        btn.disabled = false;
        showToast(t(state.lang, "gpsFailed"), true);
      },
      { timeout: 6000 }
    );
  });

  document.getElementById("syncNowBtn").addEventListener("click", async () => {
    await refreshDb();
    showToast("Shared database synced!");
    renderApp();
  });

  document.getElementById("settingsBtn").addEventListener("click", openSettingsModal);

  document.getElementById("logoutBtn").addEventListener("click", async () => {
    await api.logout();
    state.user = null;
    state.harvestResult = null;
    state.transportAnalysis = null;
    renderApp();
  });

  document.getElementById("modalCloseBtn").addEventListener("click", closeModal);
  document.getElementById("modalBackdrop").addEventListener("click", e => {
    if (e.target.id === "modalBackdrop") closeModal();
  });

  // Multi-tab / multi-device live sync
  if (api.channel) {
    api.channel.onmessage = async () => {
      if (state.user) {
        await refreshDb();
        renderApp();
      }
    };
  }
  setInterval(async () => {
    if (state.user && api.serverOnline) {
      await refreshDb();
    }
  }, 10000);
}

async function init() {
  bindEvents();
  const existingUser = await api.checkSession();
  if (existingUser) {
    await enterAuthenticatedApp(existingUser);
  } else {
    renderApp();
  }
}

init();
