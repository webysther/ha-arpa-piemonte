# Changelog

All notable changes to Arpa Piemonte are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions are
`YEAR.MONTH.PATCH`.

## [Unreleased]

## [2026.12.5] - 2026-12-12

### Fixed

- Dashboard: four columns again on a computer, as before 2026.12.4, the
  natural risks across two on an ultra-wide screen; three at most on a touch
  screen only, as the dashboards of Home Assistant, as on a tablet zoomed out.

## [2026.12.4] - 2026-12-11

### Changed

- Dashboard: three columns at most, as the dashboards of Home Assistant,
  rather than four on a wide screen; the natural risks take one column, and
  the readings of the only station are five on a row from columns of 450 px.

## [2026.12.3] - 2026-12-11

### Added

- The options of a municipality choose the days whose risks it shows, today,
  tomorrow or both (the default), as DPC Alert does. Unchecking a day removes
  its entities.
- The README's Troubleshooting tells why a card can show a configuration error
  after an update or a restart, and that reloading the page brings it back.

### Changed

- Dashboard: without tomorrow, in the options or in the morning before the
  bulletin covers it, today takes the whole width of the natural risks, its
  risks four on a row.

## [2026.12.2] - 2026-12-10

### Fixed

- Dashboard: the only station of a municipality takes two columns as soon
  as Home Assistant shows three, and the natural risks as soon as it shows
  four, with the sidebar collapsed or hidden too, as on an iPad Pro in
  landscape; the readings of the station are four on a row where five would
  cut their names.
- Dashboard: the map of the earthquakes nearby is built once, and loads
  faster on a wide screen.

## [2026.12.1] - 2026-12-10

### Changed

- Arpa Piemonte needs Home Assistant 2026.10 or newer.
- Dashboard: no operational phase, no earthquake nearby and no rain are
  green, as the risks without alert.
- Dashboard: every tile has the same width, two on a row, the water level
  after the readings.
- Dashboard: on a wide screen, the only station of a municipality takes two
  columns: its readings five on a row, then its water level beside its
  chart, and its charts two by two.
- Dashboard: on an ultra-wide screen, as 4K, the natural risks take two
  columns too, today beside tomorrow, the earthquakes nearby with today.
- Dashboard: the avalanches of the alert bulletin are hidden while Arpa does
  not evaluate them, out of season and where there are none.

## [2026.12.0] - 2026-12-05

### Fixed

- Home Assistant 2026.12 no longer warns that Arpa Piemonte uses the
  deprecated `UNDEFINED` and `UndefinedType`, which Home Assistant 2027.12
  removes.

## [2026.11.3] - 2026-11-26

### Added

- Thirteen languages: French, German and Spanish, and those of some of the
  largest foreign communities in Italy: Romanian, Albanian, Arabic,
  Simplified Chinese, Ukrainian, Bengali and Hindi, besides English, Italian
  and Brazilian Portuguese. They cover the setup, the options, the entities,
  the dashboard and the card.
- The README in Italian, French, Spanish and German (`README.it.md`,
  `README.fr.md`, `README.es.md`, `README.de.md`), linked at the top of each.

## [2026.11.2] - 2026-11-18

### Changed

- The integration, its dashboard and its card are named Arpa Piemonte, as the
  agency writes it, instead of ARPA Piemonte.

## [2026.11.1] - 2026-11-18

### Added

- A station is found by its municipality: type the name, with or without its
  accent ("Mondovì" finds "Mondovi'"), then choose the station when the
  municipality has several, the rivers first.
- The stations are grouped by municipality: each municipality is an entry,
  with its stations under it. **Add station** on the entry adds another
  station of the same municipality.
- Diagnostics of each station, on its device.
- **Flood risk**, a safety binary sensor of each hydrometer with a threshold:
  on from the pre-alarm threshold (pre-alarm, guard or danger), off below it.
- Charts of the last 3 to 4 days, as images: the level with its thresholds,
  the rain of each hour with its total, temperature, humidity, snow and wind,
  drawn from the readings of Meteo 3R, without another download.
- The Arpa Piemonte dashboard, made of the cards of Home Assistant: a tab per
  municipality and a section per station, with the flood risk and the level
  status in the colors of the alert maps, a gauge of the level with a band
  above each threshold, the readings and the charts. Listed under **Add
  dashboard** from Home Assistant 2026.5; before, added with its YAML.
- The Arpa Piemonte card, in the card picker: the section of a station as a
  single card, with a visual editor that chooses the station and what it
  shows.
- **Atmospheric pressure** and **solar radiation** of the stations with a
  barometer or a radiometer, with their charts, from the files of the Arpa
  website, the only source of them, read every 20 minutes. The barometers and
  radiometers are those the website lists when the station is added: **Read
  the station again** on a station added before finds them.
- **Natural risks** of each municipality, on a device of their own, from the
  widget of the municipality on the Arpa website: the level of each risk of
  the alert bulletin (hydrogeological, hydraulic, thunderstorms, snow and
  avalanches) today and tomorrow in Italy, each with a safety binary sensor;
  the highest alert of the two days; the danger now; the operational phase the
  municipality declared; and, as diagnostics, the alert zone and when the
  bulletin was issued and the next one is due. Tomorrow is known from the
  bulletin of the day, around 13:00.
- **Configure** on a municipality chooses the minimum level of warning of its
  risks: yellow (the default), orange or red.
- The dashboard shows the natural risks of each municipality at the top of its
  tab, in the colors of the alert maps.
- **Earthquakes** of the last 30 days near the municipality, as geolocation
  entities on the map, with their magnitude, and **Earthquakes nearby**, how
  many: within 50 km by default.
- **Heat wave** today and tomorrow, from the bulletin of the capital of the
  province, or of the nearest capital, in summer.
- **Avalanche danger** today and tomorrow, from the bulletins of AINEVA for
  the micro-region of the municipality, in winter.
- **Configure** on a municipality chooses where these are taken from, the
  stations of the municipality or the home, the radius of the earthquakes and
  the heat-wave city. The stations keep their position: those added before
  find it in the list of 2026-11-17.

### Changed

- At the first start, the stations added before move to the entry of their
  municipality, with their devices, entities, entity IDs and history. A
  station disabled with its entry stays disabled. Going back to 2026.11.0
  afterwards needs the stations added again.
- **Reconfigure** on a municipality reads all its stations again; **Read the
  station again** reads one.

### Fixed

- When the list of Meteo 3R did not answer, a station without a river was
  listed and titled "-" instead of by its name (aioarpapiemonte 0.1.1).
- Palestro, in Lombardy, has no alerts of Arpa Piemonte: its natural risks no
  longer ask for a widget it does not have.

## [2026.11.0] - 2026-11-17

First release.

### Added

- A station of Arpa Piemonte per config entry, chosen among the 374 stations
  of Piedmont, with the sensors it has: water level and its status against the
  thresholds, rain over 1, 3 and 24 hours, temperature, humidity, wind, gust
  and snow.
- The readings of Meteo 3R, every 30 minutes; when it does not answer, those
  of the files of the Arpa website and of the api_realtime. The sensors Data
  source and Last measurement say where each reading comes from and when it
  was measured.
- Reconfiguration, which reads the station again; diagnostics.
- The icon of Arpa Piemonte, shown from Home Assistant 2026.3.
- Texts in English, Italian and Brazilian Portuguese.

[Unreleased]: https://github.com/webysther/ha-arpa-piemonte/compare/v2026.12.5...HEAD
[2026.12.5]: https://github.com/webysther/ha-arpa-piemonte/compare/v2026.12.4...v2026.12.5
[2026.12.4]: https://github.com/webysther/ha-arpa-piemonte/compare/v2026.12.3...v2026.12.4
[2026.12.3]: https://github.com/webysther/ha-arpa-piemonte/compare/v2026.12.2...v2026.12.3
[2026.12.2]: https://github.com/webysther/ha-arpa-piemonte/compare/v2026.12.1...v2026.12.2
[2026.12.1]: https://github.com/webysther/ha-arpa-piemonte/compare/v2026.12.0...v2026.12.1
[2026.12.0]: https://github.com/webysther/ha-arpa-piemonte/compare/v2026.11.3...v2026.12.0
[2026.11.3]: https://github.com/webysther/ha-arpa-piemonte/compare/v2026.11.2...v2026.11.3
[2026.11.2]: https://github.com/webysther/ha-arpa-piemonte/compare/v2026.11.1...v2026.11.2
[2026.11.1]: https://github.com/webysther/ha-arpa-piemonte/compare/v2026.11.0...v2026.11.1
[2026.11.0]: https://github.com/webysther/ha-arpa-piemonte/releases/tag/v2026.11.0
