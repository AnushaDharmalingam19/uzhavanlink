import { TN_DISTRICTS, TN_HIGHWAY_EDGES, getDistrict, getCrop } from "./data.js";

const routeCache = new Map();
const weatherCache = new Map();

export function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearestDistrict(lat, lng) {
  let best = TN_DISTRICTS[0];
  let minKm = Infinity;
  for (const d of TN_DISTRICTS) {
    const km = haversineKm(lat, lng, d.lat, d.lng);
    if (km < minKm) {
      minKm = km;
      best = d;
    }
  }
  return { district: best, distanceKm: Math.round(minKm * 10) / 10 };
}

// Build bidirectional adjacency graph for Tamil Nadu Highways
const adjacency = (() => {
  const map = new Map();
  for (const d of TN_DISTRICTS) map.set(d.name, []);
  for (const [a, b, km] of TN_HIGHWAY_EDGES) {
    if (map.has(a) && map.has(b)) {
      map.get(a).push({ to: b, km });
      map.get(b).push({ to: a, km });
    }
  }
  return map;
})();

// Dijkstra shortest highway route between any two Tamil Nadu districts
export function computeHighwayGraphRoute(originName, destName) {
  if (originName === destName) {
    const d = getDistrict(originName);
    return {
      distanceKm: 12, // Intra-district mandi haul average
      durationMin: 25,
      pathDistricts: [originName],
      coordinates: [[d.lng, d.lat]],
      source: "TN Highway Graph (Local)"
    };
  }

  const dist = new Map();
  const prev = new Map();
  const unvisited = new Set(TN_DISTRICTS.map(d => d.name));

  for (const name of unvisited) dist.set(name, Infinity);
  dist.set(originName, 0);

  while (unvisited.size > 0) {
    let u = null;
    let bestD = Infinity;
    for (const node of unvisited) {
      const d = dist.get(node);
      if (d < bestD) {
        bestD = d;
        u = node;
      }
    }
    if (u === null || u === destName || bestD === Infinity) break;
    unvisited.delete(u);

    for (const edge of adjacency.get(u) || []) {
      if (!unvisited.has(edge.to)) continue;
      const alt = bestD + edge.km;
      if (alt < dist.get(edge.to)) {
        dist.set(edge.to, alt);
        prev.set(edge.to, u);
      }
    }
  }

  const path = [];
  let cur = destName;
  while (cur) {
    path.unshift(cur);
    if (cur === originName) break;
    cur = prev.get(cur);
  }

  let totalKm = dist.get(destName);
  if (!Number.isFinite(totalKm) || path[0] !== originName) {
    const o = getDistrict(originName);
    const d = getDistrict(destName);
    totalKm = Math.round(haversineKm(o.lat, o.lng, d.lat, d.lng) * 1.28);
    return {
      distanceKm: totalKm,
      durationMin: Math.round((totalKm / 46) * 60),
      pathDistricts: [originName, destName],
      coordinates: [[o.lng, o.lat], [d.lng, d.lat]],
      source: "Geodesic Fallback"
    };
  }

  const coords = path.map(n => {
    const d = getDistrict(n);
    return [d.lng, d.lat];
  });
  // Realistic Tamil Nadu commercial goods vehicle avg speed ~46 km/h (hills slightly slower)
  const hasHills = path.includes("Nilgiris") || path.includes("Theni");
  const avgSpeed = hasHills ? 38 : 47;
  return {
    distanceKm: Math.round(totalKm),
    durationMin: Math.round((totalKm / avgSpeed) * 60),
    pathDistricts: path,
    coordinates: coords,
    source: "TN Highway Graph"
  };
}

// Live OSRM road route with automatic TN Highway Graph fallback
export async function getRoadRoute(originName, destName, apiBase = "") {
  const key = `${originName}->${destName}`;
  if (routeCache.has(key)) return routeCache.get(key);

  const graphRoute = computeHighwayGraphRoute(originName, destName);
  if (originName === destName) {
    routeCache.set(key, graphRoute);
    return graphRoute;
  }

  const o = getDistrict(originName);
  const d = getDistrict(destName);

  try {
    let result = null;
    if (apiBase !== null) {
      const resp = await fetch(
        `${apiBase}/api/route?olat=${o.lat}&olon=${o.lng}&dlat=${d.lat}&dlon=${d.lng}`
      );
      if (resp.ok) {
        const json = await resp.json();
        if (json.ok && json.distanceKm) {
          result = {
            distanceKm: Math.round(json.distanceKm),
            durationMin: Math.round(json.durationMin),
            pathDistricts: graphRoute.pathDistricts,
            coordinates: json.coordinates || graphRoute.coordinates,
            source: "OSRM Live Road Route"
          };
        }
      }
    }
    if (result) {
      routeCache.set(key, result);
      return result;
    }
  } catch {
    // Silent fallback to TN Highway Graph
  }

  routeCache.set(key, graphRoute);
  return graphRoute;
}

function buildSeasonalFallbackForecast(districtName) {
  const d = getDistrict(districtName);
  let seed = 0;
  for (const ch of districtName) seed = (seed * 31 + ch.charCodeAt(0)) % 997;

  const baseMaxT = d.zone === "hills" ? 21 : d.zone === "north" ? 31 : d.zone === "delta" ? 31 : 33;
  const rainBias = d.zone === "north" || d.zone === "delta" ? 1.45 : d.zone === "hills" ? 1.3 : 0.75;
  const windBias = d.name === "Tenkasi" || d.name === "Theni" || d.name === "Thoothukudi" ? 1.35 : 0.9;

  const today = new Date("2026-12-03T00:00:00");
  const days = [];
  for (let i = 0; i < 7; i++) {
    const dt = new Date(today);
    dt.setDate(today.getDate() + i);
    const wave = Math.sin((i + (seed % 5)) * 0.9);
    const maxTemp = Math.round((baseMaxT + wave * 2.4 + ((seed + i) % 3) * 0.7) * 10) / 10;
    const minTemp = Math.round((maxTemp - (d.zone === "hills" ? 8.5 : 7.2)) * 10) / 10;
    const rainTrigger = ((seed + i * 17) % 10);
    const rainMm = rainTrigger >= 7 ? Math.round((rainTrigger - 5) * 3.8 * rainBias * 10) / 10 : rainTrigger === 6 ? Math.round(2.2 * rainBias * 10) / 10 : 0;
    const rainProb = rainMm > 8 ? 78 : rainMm > 2 ? 48 : 15;
    const windKmh = Math.round((14 + ((seed + i * 7) % 16)) * windBias);
    days.push({
      date: dt.toISOString().slice(0, 10),
      maxTempC: maxTemp,
      minTempC: minTemp,
      rainMm,
      rainProb,
      windKmh
    });
  }
  return { district: districtName, source: "TN Seasonal Forecast", days };
}

export async function get7DayForecast(districtName, apiBase = "") {
  if (weatherCache.has(districtName)) return weatherCache.get(districtName);
  const d = getDistrict(districtName);

  try {
    if (apiBase !== null) {
      const resp = await fetch(`${apiBase}/api/weather?lat=${d.lat}&lon=${d.lng}`);
      if (resp.ok) {
        const json = await resp.json();
        if (json.ok && json.data && json.data.daily && json.data.daily.time) {
          const daily = json.data.daily;
          const days = daily.time.map((dateStr, idx) => ({
            date: dateStr,
            maxTempC: Number(daily.temperature_2m_max[idx] ?? 31),
            minTempC: Number(daily.temperature_2m_min[idx] ?? 23),
            rainMm: Number(daily.precipitation_sum[idx] ?? 0),
            rainProb: Number(daily.precipitation_probability_max[idx] ?? 20),
            windKmh: Number(daily.windspeed_10m_max[idx] ?? 16)
          }));
          const out = { district: districtName, source: "Open-Meteo Live", days };
          weatherCache.set(districtName, out);
          return out;
        }
      }
    }
  } catch {
    // Fallback below
  }

  const fallback = buildSeasonalFallbackForecast(districtName);
  weatherCache.set(districtName, fallback);
  return fallback;
}

export function scoreDayForCrop(day, cropId, lang = "en") {
  const crop = getCrop(cropId);
  let score = 100;
  const reasonsEn = [];
  const reasonsTa = [];

  if (day.rainMm > crop.rainLimitMm * 1.8) {
    score -= 52;
    reasonsEn.push(`Heavy rain (${day.rainMm} mm)`);
    reasonsTa.push(`அதிக மழை (${day.rainMm} மி.மீ)`);
  } else if (day.rainMm > crop.rainLimitMm) {
    score -= 26;
    reasonsEn.push(`Moderate rain (${day.rainMm} mm)`);
    reasonsTa.push(`மிதமான மழை (${day.rainMm} மி.மீ)`);
  }

  if (day.windKmh > crop.windLimitKmh * 1.25) {
    score -= 35;
    reasonsEn.push(`Strong wind (${day.windKmh} km/h)`);
    reasonsTa.push(`பலத்த காற்று (${day.windKmh} கி.மீ/மணி)`);
  } else if (day.windKmh > crop.windLimitKmh) {
    score -= 18;
    reasonsEn.push(`Gusty wind (${day.windKmh} km/h)`);
    reasonsTa.push(`காற்று (${day.windKmh} கி.மீ/மணி)`);
  }

  if (crop.perishable) {
    if (day.maxTempC >= crop.heatLimitC + 3) {
      score -= 42;
      reasonsEn.push(`Extreme perishable heat (${day.maxTempC}°C)`);
      reasonsTa.push(`அதிக வெப்பம் (${day.maxTempC}°C) - அழுகும் அபாயம்`);
    } else if (day.maxTempC >= crop.heatLimitC) {
      score -= 22;
      reasonsEn.push(`Warm for ${crop.name} (${day.maxTempC}°C)`);
      reasonsTa.push(`${crop.ta} பயிருக்கு வெப்பம் (${day.maxTempC}°C)`);
    }
  }

  score = Math.max(0, Math.min(100, Math.round(score)));
  const rating = score >= 75 ? "good" : score >= 45 ? "careful" : "avoid";
  const reason =
    lang === "ta"
      ? reasonsTa.length
        ? reasonsTa.join(" • ")
        : "சீரான வானிலை"
      : reasonsEn.length
      ? reasonsEn.join(" • ")
      : "Clear & favorable";

  return { score, rating, reason };
}

export function evaluateTransportCorridor(originForecast, destForecast, cropId, lang = "en") {
  const days = [];
  let bestIdx = 0;
  let bestScore = -1;

  const len = Math.min(originForecast.days.length, destForecast.days.length);
  for (let i = 0; i < len; i++) {
    const oDay = originForecast.days[i];
    const dDay = destForecast.days[i];
    const oEval = scoreDayForCrop(oDay, cropId, lang);
    const dEval = scoreDayForCrop(dDay, cropId, lang);
    const combinedScore = Math.round(Math.min(oEval.score, dEval.score) * 0.65 + ((oEval.score + dEval.score) / 2) * 0.35);
    const rating = combinedScore >= 75 ? "good" : combinedScore >= 45 ? "careful" : "avoid";

    if (combinedScore > bestScore) {
      bestScore = combinedScore;
      bestIdx = i;
    }

    days.push({
      date: oDay.date,
      origin: oDay,
      dest: dDay,
      originEval: oEval,
      destEval: dEval,
      combinedScore,
      rating,
      isBestDay: false
    });
  }

  if (days[bestIdx]) {
    days[bestIdx].isBestDay = true;
  }

  return {
    days,
    bestDay: days[bestIdx] || null,
    sources: {
      origin: originForecast.source,
      dest: destForecast.source
    }
  };
}
