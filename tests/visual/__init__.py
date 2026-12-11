"""Visual tests: the dashboard and the card on the frontend of Home Assistant.

The Home Assistant of the tests serves its frontend, with the integration set
up on the fixtures, to Chromium driven by Playwright, at the widths of a
phone, a laptop and a 4K screen. Each screenshot is compared with its
reference in ``screenshots/``; the ones that differ are written to
``results/``, with the difference. They are not run by default: run them with
``pytest -m visual``, and with ``UPDATE_SCREENSHOTS=1`` to write the
references again, then look at each before committing it.
"""

from __future__ import annotations

from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from datetime import datetime
from io import BytesIO
import json
import os
from pathlib import Path
from typing import Any, Final

from PIL import Image, ImageChops
from playwright.async_api import Browser, ConsoleMessage, Page, Response, Route

from tests import NOW

SCREENSHOTS: Final = Path(__file__).parent / "screenshots"
"""The references, committed."""

RESULTS: Final = Path(__file__).parent / "results"
"""The screenshots that differ from their reference, and the difference."""

UPDATE: Final = os.environ.get("UPDATE_SCREENSHOTS") == "1"
"""Write the references again instead of comparing with them."""

PHONE: Final = 390
"""The width of a phone, in CSS pixels: an iPhone from the 12 to the 16."""

LAPTOP: Final = 1440
"""The width of a laptop: the view of the sections has three columns."""

IPAD_LANDSCAPE: Final = 1376
"""The width of an iPad Pro 13 in landscape (Chrome DevTools)."""

UHD: Final = 2560
"""The width of a 4K screen scaled to 150% (3840 / 1.5): three columns, the most."""

HEIGHT: Final = 1200
"""The height of the window; the screenshot takes the whole page."""

SETTLE_MS: Final = 1000
"""The time the cards take to draw once their data arrived, in milliseconds:
the gauge, the charts and the map are drawn after the requests are over."""

CHARTS: Final = 'img[src*="/api/image_proxy/"]'
"""The charts, images of the integration: their texts are drawn in the
sans-serif of the machine, which changes from one to another. Masked: their
place and size are compared, their drawing is the one of test_charts.py."""

MASK_COLOR: Final = "#333333"
"""The color over the charts: a gray of the dark theme, as a card."""

PIXEL_TOLERANCE: Final = 32
"""How far a pixel may differ from its reference, in the gray of the
difference (0 to 255): the antialiasing of a glyph moves by less."""

SHARE_TOLERANCE: Final = 0.002
"""The share of the pixels that may differ beyond ``PIXEL_TOLERANCE``: a few
glyphs, not a card that moved (a tile is about 1% of a laptop page)."""


@asynccontextmanager
async def opened(
    browser: Browser,
    url: str,
    path: str,
    token: str,
    width: int,
    stored: dict[str, Any] | None = None,
) -> AsyncGenerator[Page]:
    """Open a page of Home Assistant at a width, until its data is drawn.

    Logged in with the token, at the time of the tests (``NOW``), in English
    and in Italy, with the preferences of the frontend stored in the browser
    (as ``dockedSidebar``). Only Home Assistant answers: the tiles of the map
    would change from run to run. A console error, or an error of Home
    Assistant (500), fails the test.
    """
    context = await browser.new_context(
        viewport={"width": width, "height": HEIGHT},
        locale="en-US",
        timezone_id="Europe/Rome",
        # The default theme follows the browser: dark, easier on the eyes
        color_scheme="dark",
    )
    page = await context.new_page()
    errors: list[str] = []

    def on_console(message: ConsoleMessage) -> None:
        if message.type == "error" and not message.text.startswith("Failed to load"):
            errors.append(message.text)

    def on_response(response: Response) -> None:
        # Not the 502 of a source out of reach, the tiles of the map
        if response.url.startswith(url) and response.status == 500:
            errors.append(f"{response.status} {response.url}")

    async def only_home_assistant(route: Route) -> None:
        if route.request.url.startswith(url):
            await route.continue_()
        else:
            await route.abort()

    page.on("console", on_console)
    page.on("response", on_response)
    await page.route("**/*", only_home_assistant)
    await page.clock.set_fixed_time(datetime.fromisoformat(NOW))
    tokens = {
        "access_token": token,
        "token_type": "Bearer",
        "expires_in": 1800,
        "hassUrl": url,
        "clientId": f"{url}/",
        # Far ahead, so that the frontend never refreshes it
        "expires": 4102444800000,
        "refresh_token": "",
    }
    # Each value as the frontend stores it, in JSON
    storage = {"hassTokens": tokens, **(stored or {})}
    await page.add_init_script(
        "".join(
            f"localStorage.setItem({json.dumps(key)}, {json.dumps(json.dumps(value))});"
            for key, value in storage.items()
        )
    )
    await page.goto(f"{url}{path}")
    await page.wait_for_load_state("networkidle")
    await page.wait_for_timeout(SETTLE_MS)
    yield page
    await context.close()
    assert not errors, errors


async def screenshot(
    browser: Browser,
    url: str,
    path: str,
    token: str,
    width: int,
    stored: dict[str, Any] | None = None,
) -> bytes:
    """Return the screenshot of a page of Home Assistant, at a width (``opened``)."""
    async with opened(browser, url, path, token, width, stored) as page:
        return await page.screenshot(
            full_page=True,
            animations="disabled",
            caret="hide",
            mask=[page.locator(CHARTS)],
            mask_color=MASK_COLOR,
        )


def differs(name: str, image: bytes) -> str | None:
    """Compare a screenshot with its reference: what differs, or None.

    A screenshot without reference, or with ``UPDATE``, becomes the
    reference; without reference, that is reported, to look at it.
    """
    reference = SCREENSHOTS / f"{name}.png"
    if UPDATE or not reference.exists():
        SCREENSHOTS.mkdir(exist_ok=True)
        reference.write_bytes(image)
        return None if UPDATE else f"{name}: new reference, look at it"
    actual = Image.open(BytesIO(image)).convert("RGB")
    expected = Image.open(reference).convert("RGB")
    if actual.size != expected.size:
        problem = f"{name}: {actual.size} instead of {expected.size}"
        difference = None
    else:
        difference = ImageChops.difference(actual, expected).convert("L")
        changed = difference.point(lambda gray: 255 if gray > PIXEL_TOLERANCE else 0)
        share = changed.histogram()[255] / (actual.width * actual.height)
        if share <= SHARE_TOLERANCE:
            return None
        problem = f"{name}: {share:.2%} of the pixels differ"
    RESULTS.mkdir(exist_ok=True)
    actual.save(RESULTS / f"{name}.png")
    if difference is not None:
        difference.save(RESULTS / f"{name}-difference.png")
    return problem
