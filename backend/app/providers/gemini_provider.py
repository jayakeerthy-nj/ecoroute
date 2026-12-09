"""Google Gemini AI Provider for EcoRoute AI.

Utilizes Google Gemini 3.5 Flash-Lite / 3.8 Flash to synthesize
bespoke, high-end environmental travel narratives, day-by-day luxury eco itineraries,
and conservation guidance tailored to India's sensitive biospheres.
"""
import logging
from typing import Dict, Any, List, Optional
import httpx
from app.core.config import settings

logger = logging.getLogger("ecoroute-ai.gemini")

GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash"]


class GeminiProvider:
    """Provider for direct Google Gemini API generation."""

    @classmethod
    async def generate_content(cls, prompt_text: str, temperature: float = 0.4) -> Optional[str]:
        """Calls Google Gemini API with fallback across supported models."""
        api_key = settings.GEMINI_API_KEY
        if not api_key:
            logger.warning("GEMINI_API_KEY is not configured.")
            return None

        # Try models in priority order
        async with httpx.AsyncClient(timeout=15.0) as client:
            for model_name in GEMINI_MODELS:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/{model_name}:generateContent?key={api_key}"
                payload = {
                    "contents": [{"parts": [{"text": prompt_text}]}],
                    "generationConfig": {
                        "temperature": temperature,
                        "maxOutputTokens": 1024
                    }
                }
                try:
                    res = await client.post(url, json=payload, headers={"Content-Type": "application/json"})
                    if res.status_code == 200:
                        data = res.json()
                        candidates = data.get("candidates", [])
                        if candidates:
                            parts = candidates[0].get("content", {}).get("parts", [])
                            if parts:
                                return parts[0].get("text", "").strip()
                    else:
                        logger.warning(f"Gemini model {model_name} returned status {res.status_code}: {res.text[:150]}")
                except Exception as e:
                    logger.warning(f"Failed to query Gemini model {model_name}: {str(e)}")

        return None

    @classmethod
    async def synthesize_gemini_narrative(
        cls,
        origin_name: str,
        dest_name: str,
        dest_region: str,
        duration_days: int,
        transit_mode: str,
        distance_km: float,
        saved_kg: float,
        reduction_pct: float,
        corridor_alerts: List[str],
        user_query: str
    ) -> Dict[str, Any]:
        """
        Synthesizes an intelligent, ultra-classy eco-itinerary narrative via Gemini AI.
        Returns a dict with executive_summary, day_themes, and concierge_tips.
        """
        prompt = f"""You are the world's most distinguished luxury eco-travel expert and environmental algorithm at EcoRoute AI.
Synthesize an extraordinary, personalized, low-carbon journey for a discerning traveler.

TRIP PARAMETERS:
- Origin: {origin_name}
- Destination: {dest_name} ({dest_region})
- Duration: {duration_days} Days
- Eco Transport Mode: {transit_mode}
- Round-Trip Road Distance: {distance_km * 2:.1f} km
- Verified Carbon Savings: {saved_kg} kg CO2e ({reduction_pct}% reduction vs standard SUV)
- Wildlife & Corridor Guard Rules: {'; '.join(corridor_alerts)}
- Traveler Request: "{user_query}"

Provide your synthesis in exact JSON format with the following keys:
{{
  "executive_summary": "A sophisticated, evocative 2-3 sentence overview highlighting the transformation, zero-disturbance ethos, and bespoke luxury of this specific route.",
  "concierge_insights": ["3 bullet points of insider luxury eco tips, e.g. local organic tea estates, Toda embroidery guilds, dawn mist spots, or night curfew timing"],
  "day_by_day_themes": [
    {{"day": 1, "title": "Day 1 Title", "highlight": "Specific memorable eco experience"}},
    {{"day": 2, "title": "Day 2 Title", "highlight": "Specific memorable eco experience"}},
    {{"day": 3, "title": "Day 3 Title", "highlight": "Specific memorable eco experience"}}
  ]
}}
Ensure the number of day_by_day_themes matches {duration_days} days. Return ONLY valid JSON, no markdown backticks or extra text."""

        response_text = await cls.generate_content(prompt, temperature=0.3)
        if not response_text:
            return {}

        # Parse JSON from Gemini
        import json
        clean_text = response_text.strip()
        if clean_text.startswith("```json"):
            clean_text = clean_text[7:]
        if clean_text.startswith("```"):
            clean_text = clean_text[3:]
        if clean_text.endswith("```"):
            clean_text = clean_text[:-3]
        clean_text = clean_text.strip()

        try:
            return json.loads(clean_text)
        except Exception as e:
            logger.warning(f"Failed to parse Gemini JSON output: {e}, text: {clean_text[:200]}")
            return {"raw_summary": response_text}
