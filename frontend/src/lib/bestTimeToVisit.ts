import type {
  BestTimeToVisitInfo,
  DailyWeatherPoint,
  DestinationSummary,
  DestinationWeatherResponse,
  SeasonTier,
} from '../types';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function describeWmoCode(code?: number): string {
  if (code == null || code === 0) return 'Clear sky';
  if (code >= 1 && code <= 3) return 'Mainly clear to overcast';
  if (code === 45 || code === 48) return 'Foggy';
  if (code >= 51 && code <= 57) return 'Light drizzle';
  if (code >= 61 && code <= 67) return 'Moderate rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'Snowfall';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code >= 95) return 'Thunderstorm with rain';
  return 'Partly cloudy';
}

interface BiomeSpec {
  climate_zone: string;
  peak_months: number[];
  shoulder_months: number[];
  avoid_months: number[];
  seasonal_summary: string;
  crowd_and_permit_note: string;
  packing_tip: string;
  monthly_temps: string[];
  monthly_rain: string[];
}

const BIOMES: Record<string, BiomeSpec> = {
  western_ghats_montane: {
    climate_zone: 'Western Ghats Montane Shola',
    peak_months: [10, 11, 12, 1, 2],
    shoulder_months: [3, 4, 5, 9],
    avoid_months: [6, 7, 8],
    seasonal_summary: 'Post-monsoon and winter months bring crisp ridge visibility, emerald shola grasslands, and dry trekking gradients.',
    crowd_and_permit_note: 'Heavy SW monsoon (Jun–Aug) often triggers Forest Department trail restrictions and leech-heavy slopes.',
    packing_tip: 'Windproof outer layer for summit ridges, grippy trek shoes, and reusable hydration flask.',
    monthly_temps: ['13–24°C', '14–26°C', '16–28°C', '18–29°C', '18–27°C', '16–22°C', '15–20°C', '15–20°C', '16–22°C', '15–24°C', '14–24°C', '13–23°C'],
    monthly_rain: ['Low', 'Low', 'Low', 'Moderate', 'Moderate', 'Very High', 'Very High', 'Very High', 'High', 'Moderate', 'Low', 'Low'],
  },
  trans_himalaya: {
    climate_zone: 'Trans-Himalayan Cold Desert',
    peak_months: [6, 7, 8, 9],
    shoulder_months: [5, 10],
    avoid_months: [11, 12, 1, 2, 3, 4],
    seasonal_summary: 'Summer and early autumn keep high mountain passes clear of snowpack with mild daytime sun.',
    crowd_and_permit_note: 'Nov–Apr brings sub-zero blizzards and pass closures; acclimatize 48 hours above 3,000 m.',
    packing_tip: 'Layered thermal fleece, UV-400 sunglasses, mineral sunscreen, and insulated bottle.',
    monthly_temps: ['-18 to -5°C', '-15 to -2°C', '-9 to 4°C', '-2 to 11°C', '4–17°C', '9–22°C', '12–25°C', '11–24°C', '6–19°C', '-1 to 12°C', '-9 to 3°C', '-15 to -3°C'],
    monthly_rain: ['Low (Snow)', 'Low (Snow)', 'Low (Snow)', 'Low', 'Low', 'Low', 'Low', 'Low', 'Low', 'Low', 'Low', 'Low (Snow)'],
  },
  himalayan_temperate: {
    climate_zone: 'Himalayan Temperate Valleys',
    peak_months: [3, 4, 5, 9, 10, 11],
    shoulder_months: [2, 6, 12],
    avoid_months: [1, 7, 8],
    seasonal_summary: 'Spring blooms and crisp post-monsoon autumn skies offer clear mountain vistas and stable trails.',
    crowd_and_permit_note: 'Jul–Aug brings landslide risk on hill highways; Jan brings freezing nights at higher elevations.',
    packing_tip: 'Breathable fleece mid-layers, waterproof shell, and ankle-support footwear.',
    monthly_temps: ['2–12°C', '4–15°C', '8–19°C', '12–23°C', '15–26°C', '17–27°C', '17–25°C', '17–24°C', '14–23°C', '10–20°C', '6–16°C', '3–13°C'],
    monthly_rain: ['Low', 'Low', 'Moderate', 'Moderate', 'Moderate', 'High', 'Very High', 'Very High', 'Moderate', 'Low', 'Low', 'Low'],
  },
  wildlife_deciduous: {
    climate_zone: 'Deciduous Wildlife Reserve',
    peak_months: [11, 12, 1, 2, 3, 4],
    shoulder_months: [5, 10],
    avoid_months: [6, 7, 8, 9],
    seasonal_summary: 'Dry winter and early summer thin undergrowth and gather wildlife near perennial waterholes.',
    crowd_and_permit_note: 'Core sanctuaries typically close or restrict safaris during monsoon breeding months (Jul–Sep).',
    packing_tip: 'Earth-toned cotton layers, warm fleece for dawn safaris, and binoculars.',
    monthly_temps: ['11–26°C', '13–29°C', '17–33°C', '21–36°C', '23–37°C', '21–30°C', '20–27°C', '20–27°C', '20–28°C', '18–29°C', '14–27°C', '11–25°C'],
    monthly_rain: ['Low', 'Low', 'Low', 'Low', 'Moderate', 'High', 'High', 'High', 'Moderate', 'Moderate', 'Low', 'Low'],
  },
  coastal_backwaters: {
    climate_zone: 'Tropical Coastal & Estuarine Zone',
    peak_months: [11, 12, 1, 2],
    shoulder_months: [10, 3],
    avoid_months: [4, 5, 6, 7, 8, 9],
    seasonal_summary: 'Cool sea breezes and calm waters make winter ideal for non-motorized boating and coastal walks.',
    crowd_and_permit_note: 'Jun–Sep brings heavy coastal monsoon swells; Apr–May is hot and humid midday.',
    packing_tip: 'Breathable cottons, reef-safe sun protection, wide-brim hat, and reusable bottle.',
    monthly_temps: ['22–31°C', '23–32°C', '25–33°C', '26–34°C', '26–33°C', '24–29°C', '24–28°C', '24–28°C', '24–29°C', '24–30°C', '23–31°C', '22–31°C'],
    monthly_rain: ['Low', 'Low', 'Low', 'Moderate', 'High', 'Very High', 'Very High', 'High', 'Moderate', 'High', 'Moderate', 'Low'],
  },
  northeast_subtropical: {
    climate_zone: 'North-East Subtropical Hills & Floodplains',
    peak_months: [10, 11, 12, 1, 2, 3],
    shoulder_months: [4, 9],
    avoid_months: [5, 6, 7, 8],
    seasonal_summary: 'Post-monsoon through early spring offers clear valley panoramas and dry forest trails.',
    crowd_and_permit_note: 'May–Aug brings heavy subtropical downpours and floodplain inundation.',
    packing_tip: 'Light fleece for evenings, non-slip shoes for damp stone steps, and compact rain cover.',
    monthly_temps: ['9–21°C', '11–23°C', '15–27°C', '18–28°C', '20–29°C', '22–29°C', '23–29°C', '23–30°C', '21–28°C', '18–27°C', '13–24°C', '10–22°C'],
    monthly_rain: ['Low', 'Low', 'Moderate', 'High', 'Very High', 'Very High', 'Very High', 'Very High', 'High', 'Moderate', 'Low', 'Low'],
  },
  deccan_arid_heritage: {
    climate_zone: 'Deccan & Arid Heritage Plateau',
    peak_months: [10, 11, 12, 1, 2],
    shoulder_months: [3, 8, 9],
    avoid_months: [4, 5, 6, 7],
    seasonal_summary: 'Pleasant winter mornings and mild afternoons suit open-air heritage walks and cycling corridors.',
    crowd_and_permit_note: 'Apr–Jun midday temperatures frequently exceed 38–42°C across exposed terrain.',
    packing_tip: 'Sun hat, breathable clothing, sunglasses, and 2L refillable water capacity.',
    monthly_temps: ['15–29°C', '17–32°C', '21–36°C', '24–39°C', '25–40°C', '23–34°C', '22–31°C', '22–30°C', '21–31°C', '20–31°C', '17–29°C', '15–28°C'],
    monthly_rain: ['Low', 'Low', 'Low', 'Low', 'Low', 'Moderate', 'Moderate', 'Moderate', 'Moderate', 'Moderate', 'Low', 'Low'],
  },
};

function inferBiomeKey(dest: DestinationSummary): string {
  const text = `${dest.name} ${dest.state} ${dest.region} ${dest.primary_category}`.toLowerCase();
  if (/ladakh|spiti|leh|zanskar|pangong/.test(text)) return 'trans_himalaya';
  if (/himachal|uttarakhand|kashmir|sikkim|manali|shimla|dharamshala|nainital|darjeeling/.test(text) || dest.latitude >= 29.5) {
    return 'himalayan_temperate';
  }
  if (/assam|meghalaya|arunachal|shillong|cherrapunji|kaziranga|ziro/.test(text) || dest.longitude >= 89.0) {
    return 'northeast_subtropical';
  }
  if (/beach|coast|backwater|goa|kochi|varkala|andaman|port blair|mangrove|puducherry/.test(text)) {
    return 'coastal_backwaters';
  }
  if (/tiger|wildlife|safari|sanctuary|national park/.test(text)) return 'wildlife_deciduous';
  if (/ghat|shola|kudremukh|agumbe|ooty|munnar|coorg|wayanad|kodaikanal|chikmagalur|sakleshpur|kaas/.test(text) || (dest.latitude >= 8 && dest.latitude <= 20 && dest.longitude >= 73 && dest.longitude <= 77.6)) {
    return 'western_ghats_montane';
  }
  return 'deccan_arid_heritage';
}

export function buildBestTimeFallback(
  dest: DestinationSummary,
  weather?: DestinationWeatherResponse | null
): BestTimeToVisitInfo {
  const slug = dest.slug || '';
  const biome = { ...BIOMES[inferBiomeKey(dest)] };

  if (slug === 'valley-of-flowers') {
    biome.peak_months = [7, 8, 9];
    biome.shoulder_months = [6];
    biome.avoid_months = [10, 11, 12, 1, 2, 3, 4, 5];
    biome.seasonal_summary = 'Mid-July to early September transforms the alpine basin with hundreds of wildflower species.';
    biome.crowd_and_permit_note = 'Park opens June 1 – October 4 only; snowbound the remainder of the year.';
  } else if (slug === 'kaas-plateau') {
    biome.peak_months = [8, 9, 10];
    biome.shoulder_months = [11, 12, 1];
    biome.avoid_months = [2, 3, 4, 5, 6, 7];
    biome.seasonal_summary = 'Aug–Oct brings the brief UNESCO laterite wildflower bloom across the plateau.';
    biome.crowd_and_permit_note = 'Strict 3,000 visitors/day cap during peak bloom; stay on boardwalks.';
  }

  const peakSet = new Set(biome.peak_months);
  const shoulderSet = new Set(biome.shoulder_months);
  const nowMonth = new Date().getMonth() + 1;
  const monthName = MONTH_NAMES[nowMonth - 1];
  const bestWindow = slug === 'valley-of-flowers' ? 'Jul – Sep' : slug === 'kaas-plateau' ? 'Aug – Oct' : `${MONTH_SHORT[biome.peak_months[0] - 1]} – ${MONTH_SHORT[biome.peak_months[biome.peak_months.length - 1] - 1]}`;

  let tier: SeasonTier = 'off_peak';
  let verdict = 'Off-peak / weather caution';
  let detail = `${monthName} falls outside the recommended ${bestWindow} window; verify trail or park status.`;
  if (peakSet.has(nowMonth)) {
    tier = 'peak';
    verdict = 'Ideal time to visit';
    detail = `${monthName} sits inside the prime seasonal window (${bestWindow}).`;
  } else if (shoulderSet.has(nowMonth)) {
    tier = 'shoulder';
    verdict = 'Good shoulder season';
    detail = `${monthName} offers lighter crowds with transitional weather outside peak (${bestWindow}).`;
  }

  if (weather?.is_live_forecast && weather.current?.temperature_celsius != null) {
    const precip = weather.current.precipitation_mm || 0;
    const temp = weather.current.temperature_celsius;
    if (precip >= 8) {
      detail += ` Live telemetry shows active rainfall (${precip} mm) today.`;
    } else if (temp >= 37) {
      detail += ` High daytime heat (${temp}°C) reported today.`;
    } else {
      detail += ` Current conditions are ${temp}°C (${(weather.current.weather_description || 'clear').toLowerCase()}).`;
    }
  }

  return {
    best_window: bestWindow,
    peak_months: biome.peak_months,
    shoulder_months: biome.shoulder_months,
    avoid_months: biome.avoid_months,
    climate_zone: biome.climate_zone,
    seasonal_summary: biome.seasonal_summary,
    crowd_and_permit_note: biome.crowd_and_permit_note,
    packing_tip: biome.packing_tip,
    current_month: nowMonth,
    current_month_name: monthName,
    current_month_tier: tier,
    current_verdict: verdict,
    current_verdict_detail: detail,
    months: MONTH_SHORT.map((short_name, i) => {
      const m = i + 1;
      const mTier: SeasonTier = peakSet.has(m) ? 'peak' : shoulderSet.has(m) ? 'shoulder' : 'off_peak';
      return {
        month: m,
        short_name,
        tier: mTier,
        temp_range_c: biome.monthly_temps[i],
        rainfall_level: biome.monthly_rain[i],
      };
    }),
  };
}

export async function fetchOpenMeteoDirectFallback(
  dest: DestinationSummary
): Promise<DestinationWeatherResponse> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${dest.latitude}&longitude=${dest.longitude}` +
    `&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code&forecast_days=5&timezone=auto`;

  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('Open-Meteo fetch failed');
    const data = await res.json();
    const cur = data.current || {};
    const daily = data.daily || {};
    const daily_forecast: DailyWeatherPoint[] = (daily.time || []).slice(0, 5).map((d: string, i: number) => ({
      date: d,
      temp_max_c: daily.temperature_2m_max?.[i] ?? null,
      temp_min_c: daily.temperature_2m_min?.[i] ?? null,
      precipitation_mm: daily.precipitation_sum?.[i] ?? 0,
      weather_code: daily.weather_code?.[i] ?? 0,
      weather_description: describeWmoCode(daily.weather_code?.[i]),
    }));

    const precip = cur.precipitation ?? 0;
    const code = cur.weather_code ?? 0;
    const response: DestinationWeatherResponse = {
      provider: 'Open-Meteo Live Forecast API',
      is_live_forecast: true,
      status_message: 'Real-time forecast successfully retrieved.',
      timestamp: cur.time || new Date().toISOString(),
      destination_name: dest.name,
      current: {
        temperature_celsius: cur.temperature_2m ?? null,
        relative_humidity_pct: cur.relative_humidity_2m ?? 60,
        precipitation_mm: precip,
        wind_speed_kmh: cur.wind_speed_10m ?? 0,
        weather_code: code,
        weather_description: describeWmoCode(code),
      },
      daily_forecast,
      suitability_advisory:
        precip > 5 || code >= 80
          ? 'Caution: Active precipitation. Slippery trails likely on steep terrain.'
          : 'Optimal clear weather for trail activities and wildlife observation.',
    };
    response.best_time_to_visit = buildBestTimeFallback(dest, response);
    return response;
  } catch {
    const fallback: DestinationWeatherResponse = {
      provider: 'Open-Meteo (Seasonal Climate Baseline)',
      is_live_forecast: false,
      status_message: 'Live forecast temporarily unavailable; showing seasonal climate baseline.',
      timestamp: new Date().toISOString(),
      destination_name: dest.name,
      current: {
        temperature_celsius: 24.5,
        relative_humidity_pct: 65,
        precipitation_mm: 0,
        wind_speed_kmh: 12,
        weather_code: 2,
        weather_description: 'Pleasant, partly cloudy',
      },
      daily_forecast: [],
      suitability_advisory: 'Check local Forest Department or weather advisories before departure.',
    };
    fallback.best_time_to_visit = buildBestTimeFallback(dest, fallback);
    return fallback;
  }
}
