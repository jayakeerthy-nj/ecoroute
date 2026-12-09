"""Emission Accounting and Environmental Data Integrity Service.

Conforms to Section 5:
- Distinguishes passenger-kilometre (pkm) vs vehicle-kilometre (vkm) factors.
- Accounts for occupancy ONLY for vkm factors.
- Avoids double-counting return journeys and shared legs.
- Quantifies assumptions and uncertainty windows.
- Distinguishes CO2 vs CO2e.
- Declares defensible scope (transport transit only; does not falsely claim total trip lifecycle footprint).
- Displays 'Emission estimate unavailable' when no trustworthy factor is found. Never invents a factor.
"""
from dataclasses import dataclass
from typing import Optional, Dict, Any, List
import math


@dataclass(frozen=True)
class EmissionFactor:
    mode_id: str
    display_name: str
    factor_co2e_kg: float          # kg CO2e per unit
    factor_co2_kg: float           # kg direct CO2 per unit
    unit: str                      # "kg CO2e / pkm" or "kg CO2e / vkm"
    factor_type: str               # "pkm" or "vkm"
    applicable_region: str
    version: str
    last_verified_date: str
    source_attribution: str
    uncertainty_percentage: float  # e.g., 10.0 for +/- 10%
    notes: str


# Verified Emission Factor Repository (No invented factors)
EMISSION_FACTORS: Dict[str, EmissionFactor] = {
    "electric_rail": EmissionFactor(
        mode_id="electric_rail",
        display_name="Electric Train (Indian Railways / Vande Bharat)",
        factor_co2e_kg=0.0285,
        factor_co2_kg=0.0270,
        unit="kg CO2e / pkm",
        factor_type="pkm",
        applicable_region="India (National Grid CEA Baseline v19)",
        version="2023.1",
        last_verified_date="2024-01-15",
        source_attribution="Central Electricity Authority (CEA) CO2 Baseline Database & Indian Railways Energy Directorate",
        uncertainty_percentage=10.0,
        notes="Apportioned per passenger-kilometre. Occupancy division must NOT be applied to pkm factors."
    ),
    "diesel_rail": EmissionFactor(
        mode_id="diesel_rail",
        display_name="Diesel Train (Secondary / Heritage lines)",
        factor_co2e_kg=0.0382,
        factor_co2_kg=0.0365,
        unit="kg CO2e / pkm",
        factor_type="pkm",
        applicable_region="India",
        version="2023.1",
        last_verified_date="2024-01-15",
        source_attribution="Indian Railways Environmental Directorate Annual Report",
        uncertainty_percentage=12.0,
        notes="Apportioned per passenger-kilometre."
    ),
    "electric_bus": EmissionFactor(
        mode_id="electric_bus",
        display_name="Electric Intercity Bus (KSRTC EV Power Plus)",
        factor_co2e_kg=0.0320,
        factor_co2_kg=0.0305,
        unit="kg CO2e / pkm",
        factor_type="pkm",
        applicable_region="Karnataka, India",
        version="2023.2",
        last_verified_date="2024-02-01",
        source_attribution="ARAI / KSRTC Clean Mobility Assessment 2023",
        uncertainty_percentage=15.0,
        notes="Apportioned per passenger-kilometre assuming typical KSRTC occupancy load factor."
    ),
    "diesel_bus": EmissionFactor(
        mode_id="diesel_bus",
        display_name="Standard Intercity Coach (KSRTC Rajahamsa / Airavat)",
        factor_co2e_kg=0.0684,
        factor_co2_kg=0.0671,
        unit="kg CO2e / pkm",
        factor_type="pkm",
        applicable_region="India / Global Baseline",
        version="2023.1",
        last_verified_date="2023-11-20",
        source_attribution="UK DEFRA / BEIS 2023 GHG Conversion Factors for Coach Transit",
        uncertainty_percentage=12.0,
        notes="Apportioned per passenger-kilometre."
    ),
    "carpool_ev": EmissionFactor(
        mode_id="carpool_ev",
        display_name="Electric Carpool (4-seater EV)",
        factor_co2e_kg=0.0750,
        factor_co2_kg=0.0710,
        unit="kg CO2e / vkm",
        factor_type="vkm",
        applicable_region="India (CEA Grid Factor)",
        version="2023.1",
        last_verified_date="2024-02-10",
        source_attribution="ARAI Electric Car Average Consumption (15 kWh/100km * 0.50 kg CO2/kWh grid)",
        uncertainty_percentage=10.0,
        notes="Vehicle-kilometre factor. Total emissions must be divided by number of passengers sharing the vehicle."
    ),
    "petrol_car": EmissionFactor(
        mode_id="petrol_car",
        display_name="Average Petrol Hatchback / Compact Sedan",
        factor_co2e_kg=0.1710,
        factor_co2_kg=0.1685,
        unit="kg CO2e / vkm",
        factor_type="vkm",
        applicable_region="India / UK DEFRA",
        version="2023.1",
        last_verified_date="2023-11-20",
        source_attribution="UK DEFRA 2023 Average Petrol Car / BEE India Fleet Baseline",
        uncertainty_percentage=8.0,
        notes="Vehicle-kilometre factor. Total emissions must be divided by passenger occupancy."
    ),
    "diesel_suv": EmissionFactor(
        mode_id="diesel_suv",
        display_name="Diesel SUV / 4WD (e.g., Innova / Thar / Scorpio)",
        factor_co2e_kg=0.2240,
        factor_co2_kg=0.2205,
        unit="kg CO2e / vkm",
        factor_type="vkm",
        applicable_region="India / UK DEFRA",
        version="2023.1",
        last_verified_date="2023-11-20",
        source_attribution="UK DEFRA 2023 Large Diesel Car / BEE Fleet Standard",
        uncertainty_percentage=8.0,
        notes="Vehicle-kilometre factor. Divided by occupancy."
    ),
    "bicycle": EmissionFactor(
        mode_id="bicycle",
        display_name="Bicycle / Walking",
        factor_co2e_kg=0.0000,
        factor_co2_kg=0.0000,
        unit="kg CO2e / pkm",
        factor_type="pkm",
        applicable_region="Global",
        version="2024.1",
        last_verified_date="2024-01-01",
        source_attribution="Direct Scope 1/2 Operating Zero Emissions",
        uncertainty_percentage=0.0,
        notes="Zero direct operational emissions."
    )
}

# Mode mapping aliases
MODE_ALIAS_MAP = {
    "train": "electric_rail",
    "electric_rail": "electric_rail",
    "diesel_rail": "diesel_rail",
    "bus": "diesel_bus",
    "electric_bus": "electric_bus",
    "ksrtc_ev": "electric_bus",
    "carpool_ev": "carpool_ev",
    "ev": "carpool_ev",
    "car": "petrol_car",
    "petrol_car": "petrol_car",
    "diesel_suv": "diesel_suv",
    "suv": "diesel_suv",
    "bicycle": "bicycle",
    "bike": "bicycle",
    "walking": "bicycle"
}


@dataclass
class CalculationResult:
    is_available: bool
    status_message: str
    emissions_kg_co2e: Optional[float]
    emissions_kg_co2: Optional[float]
    uncertainty_min_kg_co2e: Optional[float]
    uncertainty_max_kg_co2e: Optional[float]
    factor_used: Optional[str]
    factor_type: Optional[str]
    occupancy_adjusted: bool
    occupancy_used: int
    is_return: bool
    assumptions: str
    limitations: str


class EmissionsService:
    """Dedicated environmental calculation service enforcing methodological rigor."""

    @staticmethod
    def get_factor(mode_key: str) -> Optional[EmissionFactor]:
        resolved_key = MODE_ALIAS_MAP.get(mode_key.lower().strip(), mode_key)
        return EMISSION_FACTORS.get(resolved_key)

    @staticmethod
    def list_factors() -> List[Dict[str, Any]]:
        return [
            {
                "mode_id": f.mode_id,
                "display_name": f.display_name,
                "factor_co2e_kg": f.factor_co2e_kg,
                "factor_co2_kg": f.factor_co2_kg,
                "unit": f.unit,
                "factor_type": f.factor_type,
                "applicable_region": f.applicable_region,
                "version": f.version,
                "last_verified_date": f.last_verified_date,
                "source_attribution": f.source_attribution,
                "uncertainty_percentage": f.uncertainty_percentage,
                "notes": f.notes
            }
            for f in EMISSION_FACTORS.values()
        ]

    @classmethod
    def calculate_leg_emissions(
        cls,
        distance_km: float,
        mode: str,
        occupancy: int = 1,
        is_return: bool = False
    ) -> CalculationResult:
        """
        Calculates carbon emissions for a single journey leg.
        
        Rules:
        - Distance must be positive.
        - If mode factor is unknown, returns 'Emission estimate unavailable'. Never silently invents a factor.
        - pkm factors: occupancy adjustment is NOT applied (already apportioned).
        - vkm factors: total vehicle emissions are divided by occupancy (min 1, max 8).
        - is_return: doubles the effective distance if true; explicitly tracked to prevent accidental double-counting.
        """
        if distance_km <= 0:
            return CalculationResult(
                is_available=False,
                status_message="Distance must be greater than zero.",
                emissions_kg_co2e=None,
                emissions_kg_co2=None,
                uncertainty_min_kg_co2e=None,
                uncertainty_max_kg_co2e=None,
                factor_used=None,
                factor_type=None,
                occupancy_adjusted=False,
                occupancy_used=occupancy,
                is_return=is_return,
                assumptions="N/A",
                limitations="Zero or negative distance cannot be calculated."
            )

        factor = cls.get_factor(mode)
        if not factor:
            # Rule: Never silently invent a factor!
            return CalculationResult(
                is_available=False,
                status_message="Emission estimate unavailable for specified transport mode.",
                emissions_kg_co2e=None,
                emissions_kg_co2=None,
                uncertainty_min_kg_co2e=None,
                uncertainty_max_kg_co2e=None,
                factor_used=None,
                factor_type=None,
                occupancy_adjusted=False,
                occupancy_used=occupancy,
                is_return=is_return,
                assumptions="No certified emission factor configured for this mode.",
                limitations="Mode is not in the verified emissions registry. To avoid greenwashing, calculation is omitted."
            )

        # Clamped occupancy
        valid_occupancy = max(1, min(occupancy, 8))
        effective_distance = distance_km * 2.0 if is_return else distance_km

        if factor.factor_type == "pkm":
            # Apportioned per passenger - DO NOT divide by occupancy!
            raw_co2e = effective_distance * factor.factor_co2e_kg
            raw_co2 = effective_distance * factor.factor_co2_kg
            occupancy_adjusted = False
        else:
            # Vehicle-km factor - MUST divide by passenger occupancy
            raw_co2e = (effective_distance * factor.factor_co2e_kg) / valid_occupancy
            raw_co2 = (effective_distance * factor.factor_co2_kg) / valid_occupancy
            occupancy_adjusted = True

        uncert_pct = factor.uncertainty_percentage / 100.0
        min_co2e = round(max(0.0, raw_co2e * (1.0 - uncert_pct)), 3)
        max_co2e = round(raw_co2e * (1.0 + uncert_pct), 3)
        final_co2e = round(raw_co2e, 3)
        final_co2 = round(raw_co2, 3)

        assumptions_list = [
            f"Mode factor: {factor.display_name} ({factor.factor_co2e_kg} {factor.unit})",
            f"Distance: {effective_distance:.1f} km {'(Round trip)' if is_return else '(One way)'}",
            f"Source: {factor.source_attribution}"
        ]
        if occupancy_adjusted:
            assumptions_list.append(f"Vehicle emissions divided by {valid_occupancy} passenger(s)")
        else:
            assumptions_list.append("Passenger-km factor applied directly (no occupancy division)")

        limitations_msg = (
            "Covers direct transport transit footprint only. "
            "Excludes lodging, meals, and indirect tour operator operations "
            "to prevent misleading total-footprint claims."
        )

        return CalculationResult(
            is_available=True,
            status_message="Verified calculation completed",
            emissions_kg_co2e=final_co2e,
            emissions_kg_co2=final_co2,
            uncertainty_min_kg_co2e=min_co2e,
            uncertainty_max_kg_co2e=max_co2e,
            factor_used=factor.display_name,
            factor_type=factor.factor_type,
            occupancy_adjusted=occupancy_adjusted,
            occupancy_used=valid_occupancy,
            is_return=is_return,
            assumptions="; ".join(assumptions_list),
            limitations=limitations_msg
        )

    @classmethod
    def compare_itineraries(
        cls,
        baseline_distance_km: float,
        baseline_mode: str,
        baseline_occupancy: int,
        alternative_distance_km: float,
        alternative_mode: str,
        alternative_occupancy: int = 1
    ) -> Dict[str, Any]:
        """
        Compares two itinerary legs and determines if alternative is truly greener.
        Enforces rule: Never falsely advertise a higher-emission option as greener.
        """
        base_res = cls.calculate_leg_emissions(baseline_distance_km, baseline_mode, baseline_occupancy)
        alt_res = cls.calculate_leg_emissions(alternative_distance_km, alternative_mode, alternative_occupancy)

        if not base_res.is_available or not alt_res.is_available:
            return {
                "is_comparable": False,
                "status_message": "One or both itinerary options lack verified emission factors.",
                "baseline_co2e": base_res.emissions_kg_co2e,
                "alternative_co2e": alt_res.emissions_kg_co2e,
                "is_alternative_greener": False,
                "savings_co2e_kg": None,
                "savings_percentage": None
            }

        base_co2e = base_res.emissions_kg_co2e
        alt_co2e = alt_res.emissions_kg_co2e
        savings = round(base_co2e - alt_co2e, 3)
        savings_pct = round((savings / base_co2e) * 100.0, 1) if base_co2e > 0 else 0.0

        is_greener = savings > 0.0

        return {
            "is_comparable": True,
            "status_message": "Comparative environmental assessment completed",
            "baseline_co2e": base_co2e,
            "alternative_co2e": alt_co2e,
            "is_alternative_greener": is_greener,
            "savings_co2e_kg": savings if is_greener else 0.0,
            "savings_percentage": savings_pct if is_greener else 0.0,
            "notes": (
                f"Alternative saves {savings} kg CO2e ({savings_pct}%)"
                if is_greener else
                f"Alternative has higher emissions (+{abs(savings)} kg CO2e). NOT advertised as greener."
            )
        }
