"""The layout of the dashboard on the screens of phones, tablets and desktops.

For each width of ``devices.py`` and each state of the sidebar, the sections
of a municipality must take every column the sections view of Home Assistant
has there, without a hole and without a section wider than the view, and the
tiles of the station across two columns must show their names whole.
"""

from __future__ import annotations

from typing import Any, Final

from homeassistant.core import HomeAssistant
from playwright.async_api import Browser, Page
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
from tests.visual import HEIGHT, opened
from tests.visual.devices import screens

pytestmark = pytest.mark.visual

SIDEBARS: Final = ["docked", "auto", "always_hidden"]
"""The states of the sidebar (``dockedSidebar``): open, collapsed to its
icons, hidden, as in kiosk mode."""

COLUMN_MIN_WIDTH: Final = 320
"""The narrowest column of a sections view (hui-sections-view.ts)."""

COLUMN_GAP: Final = 32
"""The gap between the columns of a sections view, and at its edges."""

NARROW_COLUMN_GAP: Final = 8
"""That gap up to 600 px (hui-sections-view.ts)."""

NARROW_SCREEN: Final = 600
"""The widest screen with the narrow gap."""

MAX_COLUMNS: Final = 4
"""The most columns of the view of a municipality (``MAX_VIEW_COLUMNS``)."""

LAYOUT_MS: Final = 300
"""The time the view takes to lay its sections out again after a resize, in
milliseconds: the screen conditions and the columns follow the window."""

MEASURE = """() => {
  const find = (root) => {
    for (const element of root.querySelectorAll("*")) {
      if (element.tagName === "HUI-SECTIONS-VIEW") return element;
      const inside = element.shadowRoot && find(element.shadowRoot);
      if (inside) return inside;
    }
    return null;
  };
  const view = find(document);
  const wrapper = view.shadowRoot.querySelector(".wrapper");
  // The names cut short in the tiles of a grid card of a section, those of
  // the station; not in the stacks of the days of the risks
  const cut = [];
  const names = (root, inGrid, inStack) => {
    for (const element of root.querySelectorAll("*")) {
      const stack = inStack || element.tagName === "HUI-VERTICAL-STACK-CARD";
      const grid = inGrid || (element.tagName === "HUI-GRID-CARD" && !stack);
      // The tile card gives its name in the slot of the info
      const name = element.tagName === "HA-TILE-INFO"
        && element.querySelector('[slot="primary"]');
      if (grid && name && name.offsetWidth && name.scrollWidth > name.clientWidth) {
        cut.push(name.textContent.trim());
      }
      if (element.shadowRoot) names(element.shadowRoot, grid, stack);
    }
  };
  names(view.shadowRoot, false, false);
  return {
    width: view.getBoundingClientRect().width,
    spans: view.sections
      .filter((section) => !section.hidden)
      .map((section) => section.config.column_span ?? 1),
    columns: Number(getComputedStyle(wrapper).getPropertyValue("--column-count")),
    overflow: document.documentElement.scrollWidth - window.innerWidth,
    cut,
  };
}"""
"""Measure the sections view: its width, the columns of its visible sections,
the columns it shows, how far the page overflows the window, and the names
cut short in the tiles of the station across two columns."""


def available_columns(width: float, screen: int) -> int:
    """Return the columns of a sections view of a width, as Home Assistant does."""
    gap = NARROW_COLUMN_GAP if screen <= NARROW_SCREEN else COLUMN_GAP
    columns = int((width - 2 * gap + gap) // (COLUMN_MIN_WIDTH + gap))
    return max(1, min(columns, MAX_COLUMNS))


def problems_of(layout: dict[str, Any], screen: int) -> list[str]:
    """Return what is wrong with the layout of the sections at a screen width."""
    available = available_columns(layout["width"], screen)
    spans: list[int] = layout["spans"]
    problems = []
    if layout["columns"] != available:
        problems.append(f"{layout['columns']} of {available} columns")
    if any(span > available for span in spans):
        problems.append(f"sections of {spans} columns in {available}")
    # The sections fill each row in turn: a section that does not fit leaves a
    # hole, and starts the next row
    free = available
    for span in spans:
        if span > free:
            if free:
                problems.append(f"a hole of {free} columns before a section of {span}")
            free = available
        free -= span
    if layout["overflow"] > 0:
        problems.append(f"{layout['overflow']} px wider than the screen")
    if layout["cut"]:
        problems.append(f"names cut short: {', '.join(layout['cut'])}")
    return problems


async def check_every_screen(
    browser: Browser, url: str, token: str, sidebar: str
) -> list[str]:
    """Return the problems of the layout of Pray on every screen, with a sidebar."""
    widths = screens()
    problems = []
    async with opened(
        browser, url, "/lovelace/pray", token, max(widths), {"dockedSidebar": sidebar}
    ) as page:
        for width, names in widths.items():
            layout = await measured(page, width)
            problems += [
                f"{width} px ({names[0]}…), sidebar {sidebar}: {problem}"
                for problem in problems_of(layout, width)
            ]
    return problems


async def measured(page: Page, width: int) -> dict[str, Any]:
    """Resize the window to a width, and measure its sections view."""
    await page.set_viewport_size({"width": width, "height": HEIGHT})
    await page.wait_for_timeout(LAYOUT_MS)
    layout: dict[str, Any] = await page.evaluate(MEASURE)
    return layout


@pytest.mark.parametrize("sidebar", SIDEBARS)
async def test_one_station(
    hass: HomeAssistant,
    frontend_url: str,
    browser: Browser,
    hass_access_token: str,
    mock_config_entry: MockConfigEntry,
    mock_sources: AiohttpClientMocker,
    sidebar: str,
) -> None:
    """Pray: its risks and its only station, two columns wide on a wide screen."""
    await setup_integration(hass, mock_config_entry)

    problems = await check_every_screen(
        browser, frontend_url, hass_access_token, sidebar
    )

    assert not problems, "\n".join(problems)


@pytest.mark.parametrize("sidebar", SIDEBARS)
async def test_two_stations(
    hass: HomeAssistant,
    frontend_url: str,
    browser: Browser,
    hass_access_token: str,
    mock_sources: AiohttpClientMocker,
    sidebar: str,
) -> None:
    """A municipality with two stations, a column each, and its risks."""
    serve_avigliana(mock_sources)
    entry = municipality_entry(
        PRAY_MUNICIPALITY,
        "Pray",
        station_subentry(PRAY_DATA, "Sessera"),
        station_subentry(AVIGLIANA_DATA),
    )
    await setup_integration(hass, entry)

    problems = await check_every_screen(
        browser, frontend_url, hass_access_token, sidebar
    )

    assert not problems, "\n".join(problems)
