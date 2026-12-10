"""The card of a station, in a browser."""

from __future__ import annotations

from typing import Any

from homeassistant.core import HomeAssistant
from playwright.async_api import Browser
import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry
from pytest_homeassistant_custom_component.test_util.aiohttp import (
    AiohttpClientMocker,
)

from tests import setup_integration
from tests.visual import LAPTOP, PHONE, differs, screenshot

pytestmark = pytest.mark.visual

CARD_DASHBOARD: dict[str, Any] = {
    "views": [
        {
            "title": "Station",
            "path": "station",
            "type": "sections",
            "sections": [
                {"type": "grid", "cards": [{"type": "custom:arpa-piemonte-card"}]}
            ],
        }
    ]
}
"""A dashboard of the user with the card of the first station, its options
left as they are."""


@pytest.mark.parametrize("dashboard", [CARD_DASHBOARD])
async def test_card(
    hass: HomeAssistant,
    frontend_url: str,
    browser: Browser,
    hass_access_token: str,
    mock_config_entry: MockConfigEntry,
    mock_sources: AiohttpClientMocker,
) -> None:
    """The card of Pray Sessera in a section: its title, tiles and charts."""
    await setup_integration(hass, mock_config_entry)

    problems = [
        differs(
            f"card-{width}",
            await screenshot(
                browser, frontend_url, "/lovelace/station", hass_access_token, width
            ),
        )
        for width in (PHONE, LAPTOP)
    ]

    assert not [problem for problem in problems if problem]
