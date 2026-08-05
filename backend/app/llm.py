"""
Thin LLM client wrapper. Defaults to the Anthropic Messages API.

To swap providers, replace `complete()` with an equivalent call to your
provider of choice -- everything upstream (agents/generation.py,
agents/review.py) only depends on this function's signature.
"""
import json
from typing import Optional

import anthropic
from tenacity import retry, stop_after_attempt, wait_exponential

from app.config import settings

_client: Optional[anthropic.Anthropic] = None


def get_client() -> anthropic.Anthropic:
    global _client
    if _client is None:
        _client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)
    return _client


@retry(stop=stop_after_attempt(3), wait=wait_exponential(multiplier=1, min=2, max=10))
def complete(system_prompt: str, user_prompt: str, max_tokens: Optional[int] = None) -> str:
    client = get_client()
    response = client.messages.create(
        model=settings.LLM_MODEL,
        max_tokens=max_tokens or settings.LLM_MAX_TOKENS,
        system=system_prompt,
        messages=[{"role": "user", "content": user_prompt}],
    )
    return "".join(block.text for block in response.content if block.type == "text")


def complete_json(system_prompt: str, user_prompt: str, max_tokens: Optional[int] = None) -> dict:
    """Calls the model with an instruction to return strict JSON and parses it.
    Strips markdown code fences defensively in case the model wraps its output."""
    strict_system = (
        system_prompt
        + "\n\nCRITICAL: Respond with ONLY valid JSON. No prose, no markdown code fences, "
          "no preamble or explanation outside the JSON object."
    )
    raw = complete(strict_system, user_prompt, max_tokens=max_tokens)
    cleaned = raw.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.strip("`")
        if cleaned.lower().startswith("json"):
            cleaned = cleaned[4:]
    return json.loads(cleaned.strip())
