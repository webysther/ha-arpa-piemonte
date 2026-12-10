"""The dashboard of the integration, in a browser."""

from __future__ import annotations

from homeassistant.core import HomeAssistant
from playwright.async_api import Browser
import pytest
from pytest_homeassistant_custom_component.common import MockConfigEntry
from pytest_homeassistant_custom_component.test_util.aiohttp import (
    AiohttpClientMocker,
)

from tests import (
    AVIGLIANA_DATA,
    PRAY_DATA,
    PRAY_MUNICIPALITY,
    municipality_entry,
    serve_avigliana,
    setup_integration,
    station_subentry,
)
from tests.visual import IPAD_LANDSCAPE, LAPTOP, PHONE, UHD, differs, screenshot

pytestmark = pytest.mark.visual


async def test_one_station(
    hass: HomeAssistant,
    frontend_url: str,
    browser: Browser,
    hass_access_token: str,
    mock_config_entry: MockConfigEntry,
    mock_sources: AiohttpClientMocker,
) -> None:
    """Pray, with one station and earthquakes nearby.

    On a laptop, the station across two columns of the view, its readings
    four on a row; on 4K, five, and the risks across two columns too, today
    beside tomorrow, the earthquakes and their map with today; on a phone, one
    column.
    """
    await setup_integration(hass, mock_config_entry)

    problems = [
        differs(
            f"dashboard-one-station-{width}",
            await screenshot(
                browser, frontend_url, "/lovelace/pray", hass_access_token, width
            ),
        )
        for width in (PHONE, LAPTOP, UHD)
    ]
    # An iPad Pro 13 in landscape, its sidebar collapsed: three columns
    problems.append(
        differs(
            "dashboard-one-station-ipad",
            await screenshot(
                browser,
                frontend_url,
                "/lovelace/pray",
                hass_access_token,
                IPAD_LANDSCAPE,
                {"dockedSidebar": "auto"},
            ),
        )
    )

    assert not [problem for problem in problems if problem]


async def test_two_stations(
    hass: HomeAssistant,
    frontend_url: str,
    browser: Browser,
    hass_access_token: str,
    mock_sources: AiohttpClientMocker,
) -> None:
    """A municipality with two stations, a river and a weather station.

    Pray and Avigliana in one municipality, for the layout: each station in a
    column of the view, its tiles two on a row and its charts below.
    """
    serve_avigliana(mock_sources)
    entry = municipality_entry(
        PRAY_MUNICIPALITY,
        "Pray",
        station_subentry(PRAY_DATA, "Sessera"),
        station_subentry(AVIGLIANA_DATA),
    )
    await setup_integration(hass, entry)

    problems = [
        differs(
            f"dashboard-two-stations-{width}",
            await screenshot(
                browser, frontend_url, "/lovelace/pray", hass_access_token, width
            ),
        )
        for width in (LAPTOP, UHD)
    ]

    assert not [problem for problem in problems if problem]
