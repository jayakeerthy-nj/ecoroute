"""Eco-Impact Twin Engine.

Conforms to Section 7 & 12:
- Pairs high-impact destination and transport choices with lower-impact twins.
- Modes: substitutes private diesel SUV / petrol car with electric rail or KSRTC EV bus.
- Destinations: redirects from over-visited hotspots to resilient, community-managed alternatives
  (WITHOUT recommending fragile pristine zones merely to offload tourists!).
- Strict anti-greenwashing rule: Never advertises an alternative as greener if its calculated
  emissions are equal or higher.
"""
from typing import Dict, Any, Optional
from app.services.emissions_service import EmissionsService
from app.providers.routing import RoutingProvider, haversine_km

# Curated, ecologically vetted Twin Pairings for destinations across India
# Key: baseline destination slug -> Twin alternative details
TWIN_PAIRINGS = {
    "mullayanagiri-peak": {
        "twin_name": "Kudremukh Foothill Tea & Coffee Heritage Trail",
        "twin_slug": "kudremukh-foothill-trail",
        "twin_category": "Trekking & Cultural Heritage",
        "twin_lat": 13.2200,
        "twin_lng": 75.2500,
        "recommended_mode": "electric_rail",  # Train to Kadur/Birur + Electric bus
        "crowd_dispersal_benefit": "Diverts vehicular bottleneck traffic from narrow Mullayanagiri ghats to community trails.",
        "environmental_reason": "Reduces summit soil erosion and plastic litter at peak while supporting indigenous coffee grower cooperatives.",
        "activity_similarity": "High scenic Western Ghats misty viewpoints, walking trails, and coffee estate biodiversity."
    },
    "bandipur-tiger-reserve": {
        "twin_name": "Kabini Buffer Community Conservation Reserve",
        "twin_slug": "kabini-community-reserve",
        "twin_category": "Wildlife & Wetland Conservation",
        "twin_lat": 11.9200,
        "twin_lng": 76.2800,
        "recommended_mode": "electric_bus",
        "crowd_dispersal_benefit": "Eases intense safari vehicle density in Bandipur core while supporting Kuruba tribal community guides.",
        "environmental_reason": "Avoids nighttime highway disruption on NH-766 while generating direct livelihood for buffer-zone villagers.",
        "activity_similarity": "Wildlife birding, elephant herd observation, and ethical guided nature interpretation."
    },
    "gokarna-coastal": {
        "twin_name": "Apsarakonda Sacred Coastal Grove & Falls",
        "twin_slug": "apsarakonda-coastal-grove",
        "twin_category": "Nature & Coastal Heritage",
        "twin_lat": 14.3600,
        "twin_lng": 74.4500,
        "recommended_mode": "electric_rail",  # Konkan Railway
        "crowd_dispersal_benefit": "Avoids severe plastic waste and unregulated party boat crowding at Gokarna Om Beach.",
        "environmental_reason": "Protects fragile olive ridley turtle nesting sands while highlighting sacred grove biodiversity.",
        "activity_similarity": "Ocean panorama, estuary mangrove walk, and natural freshwater plunge pools."
    },
    "corbett-tiger-reserve": {
        "twin_name": "Pawalgarh Conservation Reserve & Kosi Buffer",
        "twin_slug": "pawalgarh-buffer",
        "twin_category": "Wildlife & Shivalik Forests",
        "twin_lat": 29.4500,
        "twin_lng": 79.1200,
        "recommended_mode": "electric_rail",  # Vande Bharat to Kathgodam + EV shuttle
        "crowd_dispersal_benefit": "Relieves massive diesel gypsy safari congestion in Dhikala core zone.",
        "environmental_reason": "Preserves tiger movement corridors without high-decibel motor intrusion; supports Kumaoni rural homestays.",
        "activity_similarity": "Dense Sal forest canopy birding, tranquil river walking trails, and pugmark tracking."
    },
    "ranthambore-tiger-reserve": {
        "twin_name": "Mukundra Hills Tiger Buffer & Chambal Gorge",
        "twin_slug": "mukundra-chambal",
        "twin_category": "Wildlife & River Ecosystems",
        "twin_lat": 24.8500,
        "twin_lng": 75.8000,
        "recommended_mode": "electric_rail",  # High-speed electrified Delhi-Mumbai rail to Kota
        "crowd_dispersal_benefit": "Disperses high safari vehicle queuing at Sawai Madhopur entry gates.",
        "environmental_reason": "Protects Chambal gharial sanctuaries and reduces vehicular carbon load in dry deciduous tiger habitats.",
        "activity_similarity": "Clifftop tiger valley viewpoints, river safari for endangered gharials, and rock art exploration."
    },
    "munnar-cloud-forest": {
        "twin_name": "Chinnar Wildlife Sanctuary & Marayoor Sandalwood Trail",
        "twin_slug": "chinnar-marayoor",
        "twin_category": "Nature & Rainshadow Forest",
        "twin_lat": 10.3100,
        "twin_lng": 77.2100,
        "recommended_mode": "electric_bus",  # KSRTC EV bus from Ernakulam/Coimbatore
        "crowd_dispersal_benefit": "Diverts traffic jams and commercial plastic accumulation from overcrowded Munnar town.",
        "environmental_reason": "Safeguards endangered Grizzled Giant Squirrel habitat while empowering Muthuvan indigenous tribal guides.",
        "activity_similarity": "Misty mountain passes, prehistoric dolmens, wild river treks, and rare high-elevation orchid spotting."
    },
    "kaas-plateau": {
        "twin_name": "Thoseghar Waterfalls & Chalkewadi Wind Plateau",
        "twin_slug": "chalkewadi-plateau",
        "twin_category": "Nature & Clean Energy Landscape",
        "twin_lat": 17.5900,
        "twin_lng": 73.8400,
        "recommended_mode": "carpool_ev",
        "crowd_dispersal_benefit": "Dramatically reduces human foot trampling on Kaas Plateau's delicate endemic flowering laterite crust.",
        "environmental_reason": "Demonstrates renewable wind energy integration alongside Sahyadri monsoon cascade conservation.",
        "activity_similarity": "Panoramic mountain plateau walks, seasonal monsoon waterfalls, and basalt flora observation."
    },
    "spiti-valley": {
        "twin_name": "Tirthan Valley & Great Himalayan Biosphere Buffer",
        "twin_slug": "tirthan-ghnp",
        "twin_category": "Trekking & Alpine Forest",
        "twin_lat": 31.6400,
        "twin_lng": 77.4400,
        "recommended_mode": "electric_rail",  # Electrified rail to Chandigarh + shared EV transit
        "crowd_dispersal_benefit": "Minimizes carbon-heavy high-altitude 4x4 vehicular emissions across fragile Himalayan passes.",
        "environmental_reason": "Preserves UNESCO World Heritage western Himalayan temperate forest with community trout river conservation.",
        "activity_similarity": "High-altitude mountain serenity, traditional wooden architecture homestays, and crystal river trekking."
    },
    "ooty-nilgiris": {
        "twin_name": "Kotagiri Tea Highlands & Longwood Shola Forest",
        "twin_slug": "kotagiri-longwood-shola",
        "twin_category": "Montane Shola & Organic Tea Heritage",
        "twin_lat": 11.4300,
        "twin_lng": 76.8800,
        "recommended_mode": "electric_rail",
        "crowd_dispersal_benefit": "Bypasses heavy commercial tourist bus congestion in central Ooty and Doddabetta junction.",
        "environmental_reason": "Protects Longwood Shola, the last undisturbed primary rainforest pocket in the Nilgiris, and supports Kota tribal artisans.",
        "activity_similarity": "Misty tea estate ridges, Catherine Falls panorama, and serene shola birding walks."
    },
    "hampi-heritage": {
        "twin_name": "Anegundi Heritage Village & Sanapur Electric Loop",
        "twin_slug": "anegundi-heritage-loop",
        "twin_category": "Cultural Heritage & Riverine",
        "twin_lat": 15.3510,
        "twin_lng": 76.4910,
        "recommended_mode": "electric_rail",
        "crowd_dispersal_benefit": "Reduces motorised auto congestion around Virupaksha Bazaar while supporting Anegundi women's banana-fibre craft guilds.",
        "environmental_reason": "Promotes bicycle and electric buggy mobility across the boulder heritage landscape.",
        "activity_similarity": "Vijayanagara stone ruins, Tungabhadra coracle crossings, and sunrise boulder viewpoints."
    },
    "coorg-madikeri": {
        "twin_name": "Somwarpet Shade-Coffee & Pushpagiri Buffer",
        "twin_slug": "somwarpet-coffee-buffer",
        "twin_category": "Nature & Agroforestry",
        "twin_lat": 12.5960,
        "twin_lng": 75.8490,
        "recommended_mode": "electric_bus",
        "crowd_dispersal_benefit": "Relieves weekend traffic bottlenecks in Madikeri town and Abbey Falls.",
        "environmental_reason": "Supports bird-friendly shade-grown coffee estates that act as wildlife corridors.",
        "activity_similarity": "Misty coffee trails, waterfall hikes, and Kodava farm-to-table homestays."
    },
    "wayanad-hills": {
        "twin_name": "Thirunelli Bamboo Guild & Kabini Headwaters",
        "twin_slug": "thirunelli-bamboo-guild",
        "twin_category": "Nature & Tribal Heritage",
        "twin_lat": 11.9110,
        "twin_lng": 75.9970,
        "recommended_mode": "electric_bus",
        "crowd_dispersal_benefit": "Eases trekking permit pressure on Chembra Peak while respecting night forest curfews.",
        "environmental_reason": "Channels stays into indigenous community homestays along regenerative bamboo groves.",
        "activity_similarity": "Cloud-forest walks, ancient stream temples, and spice agroforestry."
    },
    "alleppey-backwaters": {
        "twin_name": "Munroe Island Mangrove & Solar Canoe Sanctuary",
        "twin_slug": "munroe-island-mangrove",
        "twin_category": "Nature & Wetland",
        "twin_lat": 8.9940,
        "twin_lng": 76.6140,
        "recommended_mode": "electric_rail",
        "crowd_dispersal_benefit": "Avoids diesel houseboat crowding in Alleppey finishing point canals.",
        "environmental_reason": "Zero-wake non-motorized canoes protect mangrove roots and estuarine fish nurseries.",
        "activity_similarity": "Tranquil backwater canals, coir-weaving villages, and migratory birding."
    },
    "valley-of-flowers": {
        "twin_name": "Chopta Tungnath & Mandal Eco-Corridor",
        "twin_slug": "chopta-mandal-corridor",
        "twin_category": "Trekking & Alpine",
        "twin_lat": 30.4890,
        "twin_lng": 79.2170,
        "recommended_mode": "electric_rail",
        "crowd_dispersal_benefit": "Spreads seasonal monsoon trekking load away from the Ghangaria bottleneck.",
        "environmental_reason": "Protects fragile alpine meadows with community-run plastic-free basecamps.",
        "activity_similarity": "High-altitude Himalayan rhododendron forests, alpine meadows, and birding."
    },
    "kanha-tiger-reserve": {
        "twin_name": "Pachmarhi Biosphere & Satpura Walking Reserve",
        "twin_slug": "pachmarhi-satpura",
        "twin_category": "Nature & Wildlife",
        "twin_lat": 22.4674,
        "twin_lng": 78.4346,
        "recommended_mode": "electric_rail",
        "crowd_dispersal_benefit": "Shifts visitors from diesel-heavy core safari queues to Satpura's non-motorized walking and canoe trails.",
        "environmental_reason": "Dramatically lowers safari vehicle fuel burn per visitor.",
        "activity_similarity": "Sal forest wildlife tracking, river birding, and sandstone canyon hikes."
    },
    "kaziranga-grasslands": {
        "twin_name": "Manas Community Biosphere & River Sanctuary",
        "twin_slug": "manas-community-biosphere",
        "twin_category": "Wildlife & Conservation",
        "twin_lat": 26.6590,
        "twin_lng": 91.0010,
        "recommended_mode": "electric_rail",
        "crowd_dispersal_benefit": "Reduces highway traffic along Kaziranga's NH-715 animal crossing corridor.",
        "environmental_reason": "Directly funds local Bodo community conservation volunteers in Manas.",
        "activity_similarity": "Alluvial grassland safaris, golden langur habitats, and riverine birding."
    },
    "sundarbans-mangroves": {
        "twin_name": "Chilika Lake & Mangalajodi Community Marsh",
        "twin_slug": "chilika-mangalajodi",
        "twin_category": "Wildlife & Wetland",
        "twin_lat": 19.9142,
        "twin_lng": 85.4258,
        "recommended_mode": "electric_rail",
        "crowd_dispersal_benefit": "Relieves diesel launch traffic in Sundarbans tidal creeks.",
        "environmental_reason": "Uses silent hand-poled wooden boats guided by former-poacher conservationists.",
        "activity_similarity": "Wetland birding, estuarine biodiversity, and community-led boat excursions."
    }
}



class EcoTwinService:
    """Service for comparing baseline travel choices with environmentally resilient Eco-Twins."""

    @classmethod
    def generate_twin_comparison(
        cls,
        baseline_dest_name: str,
        baseline_slug: str,
        baseline_lat: float,
        baseline_lng: float,
        origin_lat: float = 12.9716,
        origin_lng: float = 77.5946,
        baseline_mode: str = "diesel_suv",
        baseline_occupancy: int = 1,
        verified_distance_km: Optional[float] = None,
        verified_duration_minutes: Optional[int] = None
    ) -> Dict[str, Any]:
        """
        Calculates baseline vs twin impact metrics with mode-accurate durations
        and occupancy-aware vkm/pkm emissions accounting.
        """
        valid_occupancy = max(1, min(baseline_occupancy, 8))
        straight_base = haversine_km(origin_lat, origin_lng, baseline_lat, baseline_lng)
        if verified_distance_km is not None and verified_distance_km > 0:
            base_dist = round(verified_distance_km, 1)
        else:
            road_mult = 1.32 if straight_base > 50 else 1.25
            base_dist = round(straight_base * road_mult, 1)

        base_em_res = EmissionsService.calculate_leg_emissions(base_dist, baseline_mode, valid_occupancy)
        ors_car_secs = (
            float(verified_duration_minutes) * 60.0
            if verified_duration_minutes is not None and verified_duration_minutes > 0
            else None
        )
        base_dur = RoutingProvider.compute_mode_duration_minutes(
            distance_km=base_dist,
            mode=baseline_mode,
            ors_car_duration_seconds=ors_car_secs,
            straight_distance_km=straight_base
        )

        # Check for specific curated twin, else create a mode-optimized twin for same destination
        pairing = TWIN_PAIRINGS.get(baseline_slug)
        if pairing:
            twin_name = pairing["twin_name"]
            twin_lat = pairing["twin_lat"]
            twin_lng = pairing["twin_lng"]
            twin_mode = pairing["recommended_mode"]
            twin_rationale = pairing["environmental_reason"]
            crowd_benefit = pairing["crowd_dispersal_benefit"]
            activity_sim = pairing["activity_similarity"]
            straight_twin = haversine_km(origin_lat, origin_lng, twin_lat, twin_lng)
            twin_mult = 1.32 if straight_twin > 50 else 1.25
            twin_dist = round(straight_twin * twin_mult, 1)
        else:
            # Transit-mode twin for the same destination (e.g. train instead of SUV)
            twin_name = f"{baseline_dest_name} (Via Electric Rail & Clean Transit)"
            twin_lat = baseline_lat
            twin_lng = baseline_lng
            twin_mode = "electric_rail"
            twin_rationale = "Switches private internal-combustion journey to electrified mass rail transit."
            crowd_benefit = "Reduces private vehicle congestion and parking pressure at entrance checkpoints."
            activity_sim = "Identical destination activities with a substantially cleaner transit journey."
            straight_twin = straight_base
            twin_dist = base_dist

        twin_alt_occupancy = valid_occupancy if twin_mode == "carpool_ev" else 1
        twin_em_res = EmissionsService.calculate_leg_emissions(twin_dist, twin_mode, occupancy=twin_alt_occupancy)
        twin_dur = RoutingProvider.compute_mode_duration_minutes(
            distance_km=twin_dist,
            mode=twin_mode,
            ors_car_duration_seconds=ors_car_secs if not pairing else None,
            straight_distance_km=straight_twin
        )

        # Anti-greenwashing comparison check
        comparison = EmissionsService.compare_itineraries(
            base_dist, baseline_mode, valid_occupancy,
            twin_dist, twin_mode, alternative_occupancy=twin_alt_occupancy
        )

        base_group_co2e = (
            round(base_em_res.emissions_kg_co2e * valid_occupancy, 3)
            if base_em_res.emissions_kg_co2e is not None else None
        )
        twin_group_co2e = (
            round(twin_em_res.emissions_kg_co2e * valid_occupancy, 3)
            if twin_em_res.emissions_kg_co2e is not None else None
        )

        return {
            "baseline": {
                "destination_name": baseline_dest_name,
                "mode": baseline_mode,
                "distance_km": base_dist,
                "duration_minutes": base_dur,
                "emissions_kg_co2e": base_em_res.emissions_kg_co2e,
                "total_group_emissions_kg_co2e": base_group_co2e,
                "occupancy_used": valid_occupancy,
                "occupancy_adjusted": base_em_res.occupancy_adjusted,
                "factor_type": base_em_res.factor_type,
                "factor_used": base_em_res.factor_used,
                "status_message": base_em_res.status_message
            },
            "twin": {
                "destination_name": twin_name,
                "mode": twin_mode,
                "distance_km": twin_dist,
                "duration_minutes": twin_dur,
                "emissions_kg_co2e": twin_em_res.emissions_kg_co2e,
                "total_group_emissions_kg_co2e": twin_group_co2e,
                "occupancy_used": twin_alt_occupancy,
                "occupancy_adjusted": twin_em_res.occupancy_adjusted,
                "factor_type": twin_em_res.factor_type,
                "factor_used": twin_em_res.factor_used,
                "status_message": twin_em_res.status_message
            },
            "comparison": {
                "is_twin_truly_greener": comparison["is_alternative_greener"],
                "emissions_saved_kg_co2e": comparison["savings_co2e_kg"],
                "reduction_percentage": comparison["savings_percentage"],
                "twin_rationale": twin_rationale,
                "crowd_dispersal_benefit": crowd_benefit,
                "activity_similarity": activity_sim,
                "scientific_assurance": (
                    f"Twin saves {comparison['savings_co2e_kg']} kg CO2e ({comparison['savings_percentage']}%) "
                    "per passenger based on CEA and DEFRA verified conversion factors."
                    if comparison["is_alternative_greener"] else
                    "Twin alternative does not show verified emissions savings; not marked as greener."
                )
            }
        }
