"""Seasonal Best-Time-to-Visit & Ecological Climate Window Service.

Provides curated, biome-accurate seasonal calendars across Indian eco-regions
(Western Ghats, Trans-Himalaya, Himalayan Foothills, Arid/Deccan, Coastal, North-East)
plus live-weather-aware current-month advisories.
"""
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
]
MONTH_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def _format_month_range(months: List[int]) -> str:
    """Format a list of 1-based months into a concise window label."""
    if not months:
        return "Year-round"
    if len(months) == 12:
        return "Year-round"
    # Find contiguous wrap-around blocks
    m_set = set(months)
    starts = [m for m in range(1, 13) if m in m_set and ((m - 2) % 12 + 1) not in m_set]
    if not starts:
        return "Year-round"
    spans = []
    for s in starts:
        cur = s
        while ((cur % 12) + 1) in m_set:
            cur = (cur % 12) + 1
        if s == cur:
            spans.append(MONTH_SHORT[s - 1])
        else:
            spans.append(f"{MONTH_SHORT[s - 1]} – {MONTH_SHORT[cur - 1]}")
    return " & ".join(spans)


# Biome climate templates: monthly (temp_range_c, rainfall_level) + peak/shoulder/avoid defaults
BIOME_PROFILES: Dict[str, Dict[str, Any]] = {
    "western_ghats_montane": {
        "climate_zone": "Western Ghats Montane Shola",
        "peak_months": [10, 11, 12, 1, 2],
        "shoulder_months": [3, 4, 5, 9],
        "avoid_months": [6, 7, 8],
        "seasonal_summary": "Post-monsoon and winter months bring crisp ridge visibility, emerald shola grasslands, and dry trekking gradients.",
        "crowd_and_permit_note": "Heavy SW monsoon (Jun–Aug) often triggers Forest Department trail restrictions and leech-heavy slopes.",
        "packing_tip": "Windproof outer layer for summit ridges, breathable trek shoes with grip, and reusable hydration flask.",
        "monthly_temps": [
            "13–24°C", "14–26°C", "16–28°C", "18–29°C", "18–27°C", "16–22°C",
            "15–20°C", "15–20°C", "16–22°C", "15–24°C", "14–24°C", "13–23°C"
        ],
        "monthly_rain": [
            "Low", "Low", "Low", "Moderate", "Moderate", "Very High",
            "Very High", "Very High", "High", "Moderate", "Low", "Low"
        ],
    },
    "western_ghats_rainforest": {
        "climate_zone": "Western Ghats Evergreen Rainforest",
        "peak_months": [11, 12, 1, 2],
        "shoulder_months": [10, 3, 4],
        "avoid_months": [5, 6, 7, 8, 9],
        "seasonal_summary": "Late autumn through winter clears dense rainforest mist for canopy birding, dry waterfall trails, and safe ghat roads.",
        "crowd_and_permit_note": "Jun–Sep delivers extreme rainfall (>4,000 mm seasonal) and slippery laterite paths; check local sanctuary advisories.",
        "packing_tip": "Quick-dry trekking layers, insect-repellent natural balm, and rain shell during shoulder transitions.",
        "monthly_temps": [
            "16–28°C", "17–30°C", "19–32°C", "21–33°C", "21–31°C", "19–25°C",
            "18–23°C", "18–23°C", "19–25°C", "19–27°C", "17–28°C", "16–27°C"
        ],
        "monthly_rain": [
            "Low", "Low", "Low", "Moderate", "High", "Very High",
            "Very High", "Very High", "High", "Moderate", "Low", "Low"
        ],
    },
    "trans_himalaya": {
        "climate_zone": "Trans-Himalayan Cold Desert",
        "peak_months": [6, 7, 8, 9],
        "shoulder_months": [5, 10],
        "avoid_months": [11, 12, 1, 2, 3, 4],
        "seasonal_summary": "Summer and early autumn keep high mountain passes clear of snowpack with mild daytime sun and open homestay corridors.",
        "crowd_and_permit_note": "Nov–Apr brings sub-zero blizzards and high-pass road closures; acclimatize 48 hours above 3,000 m.",
        "packing_tip": "Layered thermal fleece, UV-400 sunglasses, high-SPF mineral sunscreen, and insulated water bottle.",
        "monthly_temps": [
            "-18 to -5°C", "-15 to -2°C", "-9 to 4°C", "-2 to 11°C", "4–17°C", "9–22°C",
            "12–25°C", "11–24°C", "6–19°C", "-1 to 12°C", "-9 to 3°C", "-15 to -3°C"
        ],
        "monthly_rain": [
            "Low (Snow)", "Low (Snow)", "Low (Snow)", "Low", "Low", "Low",
            "Low", "Low", "Low", "Low", "Low", "Low (Snow)"
        ],
    },
    "himalayan_temperate": {
        "climate_zone": "Western & Eastern Himalayan Valleys",
        "peak_months": [3, 4, 5, 9, 10, 11],
        "shoulder_months": [2, 6, 12],
        "avoid_months": [1, 7, 8],
        "seasonal_summary": "Spring rhododendron blooms and crisp post-monsoon autumn skies offer clear valley views and stable river trails.",
        "crowd_and_permit_note": "Jul–Aug brings landslide risk on hill highways; Jan sees freezing nights at higher elevations.",
        "packing_tip": "Breathable merino or fleece mid-layers, waterproof shell, and sturdy ankle-support footwear.",
        "monthly_temps": [
            "2–12°C", "4–15°C", "8–19°C", "12–23°C", "15–26°C", "17–27°C",
            "17–25°C", "17–24°C", "14–23°C", "10–20°C", "6–16°C", "3–13°C"
        ],
        "monthly_rain": [
            "Low", "Low", "Moderate", "Moderate", "Moderate", "High",
            "Very High", "Very High", "Moderate", "Low", "Low", "Low"
        ],
    },
    "wildlife_deciduous": {
        "climate_zone": "Subcontinent Deciduous Wildlife Reserve",
        "peak_months": [11, 12, 1, 2, 3, 4],
        "shoulder_months": [5, 10],
        "avoid_months": [6, 7, 8, 9],
        "seasonal_summary": "Dry winter and early summer thin the undergrowth and concentrate wildlife near perennial waterholes and riverbanks.",
        "crowd_and_permit_note": "Core tiger and wildlife reserves typically close or restrict zones during monsoon breeding/nesting (Jul–Sep).",
        "packing_tip": "Earth-toned cotton layers, warm fleece for dawn safaris, binoculars, and dust-proof bag.",
        "monthly_temps": [
            "11–26°C", "13–29°C", "17–33°C", "21–36°C", "23–37°C", "21–30°C",
            "20–27°C", "20–27°C", "20–28°C", "18–29°C", "14–27°C", "11–25°C"
        ],
        "monthly_rain": [
            "Low", "Low", "Low", "Low", "Moderate", "High",
            "High", "High", "Moderate", "Moderate", "Low", "Low"
        ],
    },
    "coastal_backwaters": {
        "climate_zone": "Tropical Coastal & Estuarine Zone",
        "peak_months": [11, 12, 1, 2],
        "shoulder_months": [10, 3],
        "avoid_months": [4, 5, 6, 7, 8, 9],
        "seasonal_summary": "Cool sea breezes, calm tidal lagoons, and minimal rain make late autumn and winter ideal for non-motorized boating and coastal walks.",
        "crowd_and_permit_note": "Jun–Sep brings rough monsoon swells and high humidity; Apr–May gets oppressively warm midday.",
        "packing_tip": "Lightweight linen/cotton clothing, reef-safe sun protection, wide-brim hat, and reusable water bottle.",
        "monthly_temps": [
            "22–31°C", "23–32°C", "25–33°C", "26–34°C", "26–33°C", "24–29°C",
            "24–28°C", "24–28°C", "24–29°C", "24–30°C", "23–31°C", "22–31°C"
        ],
        "monthly_rain": [
            "Low", "Low", "Low", "Moderate", "High", "Very High",
            "Very High", "High", "Moderate", "High", "Moderate", "Low"
        ],
    },
    "deccan_arid_heritage": {
        "climate_zone": "Deccan & Arid Heritage Plateau",
        "peak_months": [10, 11, 12, 1, 2],
        "shoulder_months": [3, 8, 9],
        "avoid_months": [4, 5, 6, 7],
        "seasonal_summary": "Pleasant winter mornings and mild afternoons let you explore open-air stone monuments and boulder landscapes on foot or bicycle.",
        "crowd_and_permit_note": "Apr–Jun midday temperatures frequently exceed 38–42°C across exposed stone terrain.",
        "packing_tip": "Sun hat, breathable cottons, polarized sunglasses, and 2L refillable water capacity.",
        "monthly_temps": [
            "15–29°C", "17–32°C", "21–36°C", "24–39°C", "25–40°C", "23–34°C",
            "22–31°C", "22–30°C", "21–31°C", "20–31°C", "17–29°C", "15–28°C"
        ],
        "monthly_rain": [
            "Low", "Low", "Low", "Low", "Low", "Moderate",
            "Moderate", "Moderate", "Moderate", "Moderate", "Low", "Low"
        ],
    },
    "northeast_subtropical": {
        "climate_zone": "North-East Subtropical Hills & Floodplains",
        "peak_months": [10, 11, 12, 1, 2, 3],
        "shoulder_months": [4, 9],
        "avoid_months": [5, 6, 7, 8],
        "seasonal_summary": "Post-monsoon through early spring brings clear valley views, dry living-root trails, and comfortable daytime warmth.",
        "crowd_and_permit_note": "May–Aug brings heavy subtropical downpours and floodplain inundation in Assam & Meghalaya.",
        "packing_tip": "Light fleece for evenings, non-slip trail shoes for damp stone steps, and compact umbrella.",
        "monthly_temps": [
            "9–21°C", "11–23°C", "15–27°C", "18–28°C", "20–29°C", "22–29°C",
            "23–29°C", "23–30°C", "21–28°C", "18–27°C", "13–24°C", "10–22°C"
        ],
        "monthly_rain": [
            "Low", "Low", "Moderate", "High", "Very High", "Very High",
            "Very High", "Very High", "High", "Moderate", "Low", "Low"
        ],
    },
}

# Curated slug overrides for unique ecological windows
SLUG_OVERRIDES: Dict[str, Dict[str, Any]] = {
    "kudremukh-peak": {
        "base": "western_ghats_montane",
        "peak_months": [10, 11, 12, 1, 2],
        "shoulder_months": [3, 4, 5, 9],
        "avoid_months": [6, 7, 8],
        "seasonal_summary": "Oct–Feb showcases lush post-monsoon shola-grassland ridges, clear valley horizons, and firm summit footpaths.",
        "crowd_and_permit_note": "Strict KFD cap of 50 trekkers/day via online booking; monsoon peak (Jun–Aug) brings intense wind and slippery mud.",
    },
    "agumbe-rainforest": {
        "base": "western_ghats_rainforest",
        "peak_months": [11, 12, 1, 2],
        "shoulder_months": [10, 3],
        "avoid_months": [5, 6, 7, 8, 9],
        "seasonal_summary": "Nov–Feb keeps rainforest canopy trails navigable for Malabar birding and sunset valley viewpoints.",
        "crowd_and_permit_note": "Agumbe receives extreme monsoon rain (Jun–Sep); waterfall cascades peak in late Sep–Oct as rains taper.",
    },
    "kaas-plateau": {
        "base": "western_ghats_montane",
        "peak_months": [8, 9, 10],
        "shoulder_months": [11, 12, 1],
        "avoid_months": [3, 4, 5, 6, 7, 2],
        "seasonal_summary": "Late August through early October is the brief, spectacular UNESCO wildflower bloom across the laterite plateau.",
        "crowd_and_permit_note": "Strict 3,000 visitors/day slot cap during peak bloom (Aug–Oct); stay strictly on boardwalks to protect endemic flora.",
    },
    "valley-of-flowers": {
        "base": "himalayan_temperate",
        "peak_months": [7, 8, 9],
        "shoulder_months": [6],
        "avoid_months": [10, 11, 12, 1, 2, 3, 4, 5],
        "seasonal_summary": "Mid-July to early September transforms the alpine basin with hundreds of Himalayan wildflowers in bloom.",
        "crowd_and_permit_note": "Park is officially open only June 1 to October 4; closed under deep snowpack the rest of the year.",
    },
    "spiti-valley": {
        "base": "trans_himalaya",
        "peak_months": [6, 7, 8, 9],
        "shoulder_months": [5, 10],
        "avoid_months": [11, 12, 1, 2, 3, 4],
    },
    "hemis-ladakh": {
        "base": "trans_himalaya",
        "peak_months": [6, 7, 8, 9],
        "shoulder_months": [5, 10],
        "avoid_months": [11, 12, 1, 2, 3, 4],
        "crowd_and_permit_note": "Jun–Sep opens Pangong & high passes; specialist winter snow-leopard expeditions run Jan–Feb at -20°C.",
    },
    "kaziranga-grasslands": {
        "base": "northeast_subtropical",
        "peak_months": [11, 12, 1, 2, 3],
        "shoulder_months": [4, 10],
        "avoid_months": [5, 6, 7, 8, 9],
        "seasonal_summary": "Nov–Mar offers dry elephant-grass plains and clear Brahmaputra morning visibility for one-horned rhino sightings.",
        "crowd_and_permit_note": "Park closes annually during monsoon floods (May–Oct).",
    },
    "chilika-mangalajodi": {
        "base": "coastal_backwaters",
        "peak_months": [11, 12, 1, 2],
        "shoulder_months": [10, 3],
        "avoid_months": [5, 6, 7, 8, 9],
        "seasonal_summary": "Nov–Feb hosts hundreds of thousands of migratory waterfowl across calm shallow marshes.",
    },
    "sundarbans-mangroves": {
        "base": "coastal_backwaters",
        "peak_months": [11, 12, 1, 2],
        "shoulder_months": [10, 3],
        "avoid_months": [5, 6, 7, 8, 9],
        "seasonal_summary": "Cool, dry winter tides keep estuarine boat channels calm and comfortable for mangrove birding.",
    },
    "ranganathittu-birds": {
        "base": "wildlife_deciduous",
        "peak_months": [12, 1, 2, 3, 4],
        "shoulder_months": [5, 10, 11],
        "avoid_months": [6, 7, 8, 9],
        "seasonal_summary": "Winter through early spring brings peak migratory nesting on Kaveri river islets with gentle boat currents.",
        "crowd_and_permit_note": "Rowboat tours pause when Kaveri monsoon release raises river levels (Jul–Sep).",
    },
    "corbett-tiger-reserve": {
        "base": "wildlife_deciduous",
        "peak_months": [11, 12, 1, 2, 3, 4],
        "shoulder_months": [5, 10],
        "avoid_months": [6, 7, 8, 9],
        "crowd_and_permit_note": "Dhikala and core grassland zones close mid-June to mid-November during monsoon.",
    },
    "ranthambore-tiger-reserve": {
        "base": "wildlife_deciduous",
        "peak_months": [11, 12, 1, 2, 3],
        "shoulder_months": [4, 5, 10],
        "avoid_months": [7, 8, 9, 6],
        "crowd_and_permit_note": "Zones 1–5 are closed Jul–Sep; May–Jun brings intense heat (40°C+) despite high waterhole sightings.",
    },
    "kanha-tiger-reserve": {
        "base": "wildlife_deciduous",
        "peak_months": [11, 12, 1, 2, 3],
        "shoulder_months": [4, 5, 10],
        "avoid_months": [7, 8, 9, 6],
        "crowd_and_permit_note": "Core zones close July 1 – September 30 for monsoon regeneration.",
    },
    "girnar-sasangir": {
        "base": "wildlife_deciduous",
        "peak_months": [12, 1, 2, 3],
        "shoulder_months": [10, 11, 4],
        "avoid_months": [6, 7, 8, 9, 5],
        "crowd_and_permit_note": "Sasan Gir sanctuary is closed mid-June to mid-October every year.",
    },
    "bandipur-tiger-reserve": {"base": "wildlife_deciduous"},
    "nagarhole-kabini": {"base": "wildlife_deciduous"},
    "periyar-tiger-reserve": {"base": "wildlife_deciduous"},
    "hampi-heritage": {"base": "deccan_arid_heritage"},
    "gokarna-coastal": {"base": "coastal_backwaters"},
    "alleppey-backwaters": {"base": "coastal_backwaters"},
    "mullayanagiri-peak": {"base": "western_ghats_montane"},
    "munnar-cloud-forest": {"base": "western_ghats_montane"},
    "ooty-nilgiris": {"base": "western_ghats_montane"},
    "kodaikanal-shola": {"base": "western_ghats_montane"},
    "coorg-madikeri": {"base": "western_ghats_montane"},
    "wayanad-hills": {"base": "western_ghats_montane"},
    "tirthan-ghnp": {"base": "himalayan_temperate"},
    "ziro-valley": {"base": "northeast_subtropical"},
    "mawlynnong-root-bridges": {"base": "northeast_subtropical"},
    "pachmarhi-satpura": {"base": "wildlife_deciduous"},
}


def _infer_biome_key(
    name: str,
    slug: str,
    state: str,
    region: str,
    primary_category: str,
    latitude: float,
    longitude: float,
) -> str:
    if slug in SLUG_OVERRIDES:
        return SLUG_OVERRIDES[slug]["base"]

    text = f"{name} {state} {region} {primary_category}".lower()
    if any(k in text for k in ("ladakh", "spiti", "leh", "zanskar", "pangong")):
        return "trans_himalaya"
    if any(k in text for k in ("himachal", "uttarakhand", "kashmir", "sikkim", "manali", "shimla", "dharamshala", "nainital", "mussoorie", "darjeeling")) or latitude >= 29.5:
        return "himalayan_temperate"
    if any(k in text for k in ("assam", "meghalaya", "arunachal", "shillong", "cherrapunji", "guwahati", "kaziranga", "ziro")) or longitude >= 89.0:
        return "northeast_subtropical"
    if any(k in text for k in ("beach", "coast", "backwater", "goa", "kochi", "varkala", "andaman", "port blair", "konkan", "mangrove", "pondicherry", "puducherry")):
        return "coastal_backwaters"
    if any(k in text for k in ("tiger", "wildlife", "safari", "sanctuary", "national park")):
        return "wildlife_deciduous"
    if any(k in text for k in ("rainforest", "agumbe")):
        return "western_ghats_rainforest"
    if any(k in text for k in ("ghat", "shola", "ooty", "munnar", "coorg", "wayanad", "kodaikanal", "chikmagalur", "sakleshpur", "mahabaleshwar", "lonavala")) or (8.0 <= latitude <= 20.0 and 73.0 <= longitude <= 77.6):
        return "western_ghats_montane"
    return "deccan_arid_heritage"


class SeasonalService:
    """Computes best-time-to-visit calendars and live-weather suitability verdicts."""

    @classmethod
    def get_best_time_to_visit(
        cls,
        name: str,
        slug: str = "",
        state: str = "",
        region: str = "",
        primary_category: str = "",
        latitude: float = 13.0,
        longitude: float = 76.0,
        weather_report: Optional[Dict[str, Any]] = None,
        current_month: Optional[int] = None,
    ) -> Dict[str, Any]:
        biome_key = _infer_biome_key(name, slug, state, region, primary_category, latitude, longitude)
        profile = dict(BIOME_PROFILES[biome_key])
        if slug in SLUG_OVERRIDES:
            profile.update({k: v for k, v in SLUG_OVERRIDES[slug].items() if k != "base"})

        peak_set = set(profile["peak_months"])
        shoulder_set = set(profile["shoulder_months"])

        month_num = current_month or datetime.now(timezone.utc).month
        month_name = MONTH_NAMES[month_num - 1]

        if month_num in peak_set:
            tier = "peak"
            verdict = "Ideal time to visit"
            detail = f"{month_name} sits inside the prime seasonal window ({_format_month_range(profile['peak_months'])})."
        elif month_num in shoulder_set:
            tier = "shoulder"
            verdict = "Good shoulder season"
            detail = f"{month_name} offers manageable crowds with transitional weather outside peak ({_format_month_range(profile['peak_months'])})."
        else:
            tier = "off_peak"
            verdict = "Off-peak / weather caution"
            detail = f"{month_name} falls outside the recommended {_format_month_range(profile['peak_months'])} window; verify trail or park status."

        # Refine verdict with live Open-Meteo telemetry if present
        if weather_report and weather_report.get("is_live_forecast"):
            cur = weather_report.get("current") or {}
            temp = cur.get("temperature_celsius")
            precip = cur.get("precipitation_mm") or 0.0
            if precip >= 8.0:
                detail += f" Live telemetry shows active rainfall ({precip} mm) today."
            elif temp is not None and temp >= 37.0:
                detail += f" High daytime heat ({temp}°C) reported today — plan early morning outings."
            elif temp is not None:
                detail += f" Current conditions are {temp}°C ({(cur.get('weather_description') or 'clear').lower()})."

        months = []
        for idx in range(12):
            m = idx + 1
            m_tier = "peak" if m in peak_set else ("shoulder" if m in shoulder_set else "off_peak")
            months.append({
                "month": m,
                "short_name": MONTH_SHORT[idx],
                "tier": m_tier,
                "temp_range_c": profile["monthly_temps"][idx],
                "rainfall_level": profile["monthly_rain"][idx],
            })

        return {
            "best_window": _format_month_range(profile["peak_months"]),
            "peak_months": profile["peak_months"],
            "shoulder_months": profile["shoulder_months"],
            "avoid_months": profile["avoid_months"],
            "climate_zone": profile["climate_zone"],
            "seasonal_summary": profile["seasonal_summary"],
            "crowd_and_permit_note": profile["crowd_and_permit_note"],
            "packing_tip": profile["packing_tip"],
            "current_month": month_num,
            "current_month_name": month_name,
            "current_month_tier": tier,
            "current_verdict": verdict,
            "current_verdict_detail": detail,
            "months": months,
        }
