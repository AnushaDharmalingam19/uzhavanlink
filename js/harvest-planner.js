import { TN_DISTRICTS, getCrop, getDistrict, getDistrictLabel, getCropLabel, generateCalibratedSeries } from "./data.js";
import { get7DayForecast, getRoadRoute, scoreDayForCrop } from "./geo-weather.js";

const MAJOR_HUBS = ["Chennai", "Coimbatore", "Madurai", "Tiruchirappalli", "Salem", "Erode", "Thanjavur"];

export async function generateHarvestPlan({
  cropId,
  districtName,
  areaAcres,
  customYieldKg,
  storageType,
  strategy,
  buyerPrices,
  vehicles,
  lang = "en",
  apiBase = ""
}) {
  const crop = getCrop(cropId);
  const origin = getDistrict(districtName);
  const acres = Math.max(0.25, Number(areaAcres) || 1);
  const yieldKg = Math.max(100, Number(customYieldKg) || Math.round(acres * crop.yieldPerAcreKg));

  // 1. Fetch 7-day weather at the farm district
  const farmForecast = await get7DayForecast(districtName, apiBase);

  // Evaluate each day for harvesting (weather + storage buffer)
  const dayPlans = farmForecast.days.map((d, idx) => {
    const evalRes = scoreDayForCrop(d, cropId, lang);
    // Morning harvest efficiency boost when maxTemp is moderate
    let harvestScore = evalRes.score;
    if (d.rainMm === 0 && d.windKmh <= crop.windLimitKmh) {
      harvestScore = Math.min(100, harvestScore + 5);
    }
    return {
      ...d,
      dayIndex: idx,
      score: harvestScore,
      rating: harvestScore >= 75 ? "good" : harvestScore >= 45 ? "careful" : "avoid",
      reason: evalRes.reason,
      isBestDay: false
    };
  });

  let bestDayIdx = 0;
  let maxScore = -1;
  dayPlans.forEach((dp, i) => {
    if (dp.score > maxScore) {
      maxScore = dp.score;
      bestDayIdx = i;
    }
  });
  if (dayPlans[bestDayIdx]) {
    dayPlans[bestDayIdx].isBestDay = true;
  }
  const bestDay = dayPlans[bestDayIdx];

  // 2. Build Candidate Markets: Active Buyer Quotes + Regional Hub Mandis + Home District
  const candidates = [];
  const seenDistrictBuyer = new Set();

  // Active buyer quotes for this crop
  for (const q of buyerPrices) {
    if (q.crop !== cropId) continue;
    if (Number(q.minQtyKg || 0) > yieldKg) continue;
    const key = `${q.district}:${q.buyerName}`;
    if (seenDistrictBuyer.has(key)) continue;
    seenDistrictBuyer.add(key);
    candidates.push({
      marketDistrict: q.district,
      buyerName: q.buyerName,
      pricePerKg: Number(q.pricePerKg),
      sourceType: "Verified Buyer Bid",
      validUntil: q.validUntil
    });
  }

  // Add major TN Mandi hubs + farmer's own district mandi
  const hubSet = new Set([districtName, ...MAJOR_HUBS]);
  for (const hub of hubSet) {
    const series = generateCalibratedSeries(cropId, hub, buyerPrices);
    const todayPrice = series[series.length - 1].price;
    const dObj = getDistrict(hub);
    candidates.push({
      marketDistrict: hub,
      buyerName: dObj.mandi,
      pricePerKg: todayPrice,
      sourceType: "TN Mandi Benchmark",
      validUntil: null
    });
  }

  // 3. Calculate Real Road Distance, Best Vehicle & Net Profit for each candidate
  const marketEvaluations = [];
  const availableVehicles = vehicles.filter(v => v.available !== false);

  for (const cand of candidates) {
    const route = await getRoadRoute(districtName, cand.marketDistrict, apiBase);

    // Find cheapest suitable vehicle (or multi-trip estimate if yield exceeds largest single truck)
    const fitting = availableVehicles
      .filter(v => Number(v.capacityKg) >= yieldKg)
      .sort((a, b) => Number(a.ratePerKm) - Number(b.ratePerKm));

    let chosenVehicle = fitting[0] || null;
    let trips = 1;

    // Prefer cold chain if perishable + long distance (> 140 km) + hot weather + no cold storage
    const reeferOption = fitting.find(v => v.coldChain);
    const highHeatRisk = crop.perishable && (bestDay.maxTempC >= crop.heatLimitC || route.distanceKm > 150);

    if (!chosenVehicle && availableVehicles.length > 0) {
      const largest = [...availableVehicles].sort((a, b) => Number(b.capacityKg) - Number(a.capacityKg))[0];
      chosenVehicle = largest;
      trips = Math.ceil(yieldKg / Number(largest.capacityKg));
    }

    const ratePerKm = chosenVehicle ? Number(chosenVehicle.ratePerKm) : 28;
    const freightCost = Math.round(route.distanceKm * ratePerKm * trips);

    // Estimate spoilage % based on perishability, distance, storage, and vehicle cooling
    let spoilagePct = 0.015; // baseline 1.5% handling loss
    if (crop.perishable) {
      spoilagePct += route.distanceKm > 250 ? 0.045 : route.distanceKm > 120 ? 0.025 : 0.01;
      if (bestDay.maxTempC >= crop.heatLimitC) spoilagePct += 0.03;
      if (storageType === "cold") spoilagePct -= 0.02;
      if (storageType === "open") spoilagePct += 0.015;
      if (chosenVehicle && chosenVehicle.coldChain) spoilagePct -= 0.02;
    }
    spoilagePct = Math.max(0.01, Math.min(0.14, spoilagePct));

    const grossRevenue = Math.round(yieldKg * cand.pricePerKg);
    const spoilageLoss = Math.round(grossRevenue * spoilagePct);
    const netProfit = grossRevenue - freightCost - spoilageLoss;
    const netPerKg = Math.round((netProfit / yieldKg) * 10) / 10;

    marketEvaluations.push({
      ...cand,
      distanceKm: route.distanceKm,
      durationMin: route.durationMin,
      distanceSource: route.source,
      pathDistricts: route.pathDistricts,
      vehicle: chosenVehicle,
      reeferAlternative: reeferOption || null,
      highHeatRisk,
      trips,
      freightCost,
      spoilagePct: Math.round(spoilagePct * 1000) / 10,
      spoilageLoss,
      grossRevenue,
      netProfit,
      netPerKg
    });
  }

  // Sort by farmer strategy
  marketEvaluations.sort((a, b) => {
    if (strategy === "nearest") return a.distanceKm - b.distanceKm || b.netProfit - a.netProfit;
    if (strategy === "highestBid") return b.pricePerKg - a.pricePerKg || b.netProfit - a.netProfit;
    return b.netProfit - a.netProfit;
  });

  const topMarkets = marketEvaluations.slice(0, 4);
  const recommended = topMarkets[0];

  // 4. Packing & Crew Logistics Estimates
  const packsNeeded = Math.ceil(yieldKg / crop.packKg);
  const estimatedWorkers = Math.max(2, Math.ceil(acres * (crop.perishable ? 5 : 3)));
  const harvestHours = Math.max(3, Math.round((yieldKg / (estimatedWorkers * 140)) * 10) / 10);

  // 5. Generate Phased Action Timeline (EN & TA)
  const bestDateStr = bestDay.date;
  const prepDate = dayPlans[Math.max(0, bestDayIdx - 1)]?.date || bestDateStr;
  const dispatchDate = bestDayIdx < dayPlans.length - 1 && !crop.perishable ? dayPlans[bestDayIdx + 1].date : bestDateStr;

  const cropLabel = getCropLabel(cropId, lang);
  const originLabel = getDistrictLabel(districtName, lang);
  const destLabel = getDistrictLabel(recommended.marketDistrict, lang);

  const timeline = lang === "ta" ? [
    {
      phase: "கட்டம் 1 • அறுவடை முன் தயாரிப்பு",
      when: `${prepDate} மாலை`,
      action: `${packsNeeded} ${crop.unitPack} தயார் செய்யவும். ${estimatedWorkers} தொழிலாளர்களை ஏற்பாடு செய்து ${originLabel} பண்ணை நீர்ப்பாசனத்தை நிறுத்தவும்.`
    },
    {
      phase: "கட்டம் 2 • சிறந்த நேர அறுவடை ★",
      when: `${bestDateStr} (${crop.perishable ? "காலை 5:30 – 9:30" : "காலை 7:00 – 12:00"})`,
      action: `${yieldKg.toLocaleString()} கிலோ ${cropLabel} அறுவடை (மதிப்பீடு: ${harvestHours} மணி நேரம்). வானிலை மதிப்பெண்: ${bestDay.score}/100 (${bestDay.maxTempC}°C, மழை ${bestDay.rainMm} மி.மீ).`
    },
    {
      phase: "கட்டம் 3 • தரம் பிரித்தல் & பேக்கிங்",
      when: `${bestDateStr} மதியம்`,
      action: `${storageType === "cold" ? "குளிர்பதன அறையில் 2 மணி நேரம் ஆறவைக்கவும்" : "நிழலில் தரம் பிரித்து காற்றோட்டமாக பேக் செய்யவும்"}. எதிர்பார்க்கப்படும் சேதாரம்: ${recommended.spoilagePct}%.`
    },
    {
      phase: "கட்டம் 4 • போக்குவரத்து & சந்தை விற்பனை",
      when: `${dispatchDate} ${crop.perishable ? "அதிகாலை 4:00" : "காலை 6:00"}`,
      action: `${recommended.vehicle ? recommended.vehicle.name : "சரக்கு வாகனம்"} மூலம் ${originLabel} → ${destLabel} (${recommended.distanceKm} கி.மீ, ~${Math.round(recommended.durationMin / 60 * 10) / 10} மணி) — ${recommended.buyerName}. நிகர லாபம்: ₹${recommended.netProfit.toLocaleString()}.`
    }
  ] : [
    {
      phase: "Phase 1 • Pre-Harvest Prep",
      when: `${prepDate} Evening`,
      action: `Stage ${packsNeeded} × ${crop.unitPack}s and confirm ${estimatedWorkers} harvest crew in ${originLabel}. Pause field irrigation so crop surface stays dry.`
    },
    {
      phase: "Phase 2 • Peak Harvest Window ★",
      when: `${bestDateStr} (${crop.perishable ? "05:30 AM – 09:30 AM" : "07:00 AM – 12:00 PM"})`,
      action: `Harvest ${yieldKg.toLocaleString()} kg ${cropLabel} (~${harvestHours} hrs). Forecast score ${bestDay.score}/100 (${bestDay.maxTempC}°C max, ${bestDay.rainMm} mm rain, ${bestDay.windKmh} km/h wind).`
    },
    {
      phase: "Phase 3 • Grading & Pre-Cooling",
      when: `${bestDateStr} Midday`,
      action: `${storageType === "cold" ? "Pre-cool in cold room to " + crop.idealTempRange : "Sort & cure under ventilated shade"}. Est. handling/transit spoilage capped at ${recommended.spoilagePct}%.`
    },
    {
      phase: "Phase 4 • Dispatch & Market Delivery",
      when: `${dispatchDate} ${crop.perishable ? "04:00 AM (Cool Dispatch)" : "06:00 AM"}`,
      action: `Load ${recommended.vehicle ? recommended.vehicle.name : "Cargo Truck"} from ${originLabel} → ${destLabel} (${recommended.distanceKm} km, ~${Math.round(recommended.durationMin / 60 * 10) / 10} hrs via ${recommended.distanceSource}) to ${recommended.buyerName}. Est. Net Profit: ₹${recommended.netProfit.toLocaleString()}.`
    }
  ];

  return {
    crop,
    districtName,
    acres,
    yieldKg,
    storageType,
    strategy,
    weatherSource: farmForecast.source,
    dayPlans,
    bestDay,
    topMarkets,
    recommended,
    packsNeeded,
    estimatedWorkers,
    harvestHours,
    timeline,
    checklist: lang === "ta" ? crop.checklistTa : crop.checklistEn,
    generatedAt: new Date().toISOString()
  };
}
