// @ts-check
/**
 * The Arpa Piemonte dashboard: the readings of every station of the Arpa
 * Piemonte integration, built from the native cards of Home Assistant.
 *
 * It is a dashboard strategy: Home Assistant runs it when the dashboard opens
 * and, from Home Assistant 2026.7, again when entities or devices are added or
 * removed. From 2026.5, users add it from Settings → Dashboards → Add
 * dashboard; before, with `strategy: type: custom:arpa-piemonte` in the raw
 * configuration of a dashboard. The integration serves this file and has the frontend load it
 * (custom_components/arpa_piemonte/dashboard.py).
 *
 * A tab per municipality: the section of its natural risks at the top, then a
 * section per station. The entities are found by their translation key and
 * their device, never by their entity ID, which users can rename.
 */

/**
 * @typedef {object} EntityEntry The registry entry of an entity, as the frontend has it.
 * @property {string} entity_id
 * @property {string} platform The integration of the entity.
 * @property {string | null} [device_id]
 * @property {string | null} [translation_key]
 * @property {boolean} [hidden]
 *
 * @typedef {object} DeviceEntry The registry entry of a device: a station, or the risks of a municipality.
 * @property {string} id
 * @property {string | null} [name]
 * @property {string | null} [name_by_user]
 * @property {Array<Array<string | number>>} [identifiers] e.g. [["arpa_piemonte", "PIE_188"]]
 * @property {string[]} [config_entries] The entry of its municipality.
 *
 * @typedef {object} StateObject The state of an entity, as the frontend has it.
 * @property {string} entity_id
 * @property {string} state
 *
 * @typedef {object} ConfigEntry A config entry, as the websocket gives it: a municipality.
 * @property {string} entry_id
 * @property {string} title
 *
 * @typedef {object} Hass The parts of the Home Assistant object the strategy reads.
 * @property {Record<string, EntityEntry>} entities
 * @property {Record<string, DeviceEntry>} devices
 * @property {Record<string, StateObject>} [states]
 * @property {{ version: string }} config
 * @property {{ language: string }} [locale]
 * @property {string} [language]
 * @property {(key: string, values?: Record<string, string>) => string} [localize]
 *   The texts of the frontend, in the language of the user.
 * @property {(category: string, integration: string) => Promise<Hass["localize"]>} [loadBackendTranslation]
 *   Load texts of an integration into the frontend, and return them with the others.
 * @property {(message: Record<string, unknown>) => Promise<any>} [callWS]
 *   A command of the websocket API of Home Assistant.
 * @property {"docked" | "auto" | "always_hidden"} [dockedSidebar]
 *   The sidebar of the user: open, collapsed to its icons, or hidden.
 * @property {boolean} [kioskMode] Whether the frontend shows no sidebar.
 *
 * @typedef {Record<string, any>} Card A card configuration.
 * @typedef {{ type: string, column_span?: number, visibility?: Card[], cards: Card[] }} Section
 *   A section of a sections view.
 */

/** The integration whose entities the dashboard shows. */
export const PLATFORM = "arpa_piemonte";

/** The name of the strategy, `custom:arpa-piemonte` in a dashboard or a view. */
export const STRATEGY = "arpa-piemonte";

/** The prefix of the identifier of the device of a station: "PIE_188". */
export const STATION_PREFIX = "PIE_";

/**
 * The prefix of the identifier of the device of the risks of a municipality,
 * its ISTAT code: "ISTAT_096050".
 */
export const RISKS_PREFIX = "ISTAT_";

/** The icon of the dashboard, and of a station with a hydrometer. */
export const ICON = "mdi:waves-arrow-up";

/** The icon of a station without hydrometer. */
export const WEATHER_ICON = "mdi:weather-partly-rainy";

/** The icon of the natural risks of a municipality. */
export const RISKS_ICON = "mdi:shield-alert";

/** The colors of the levels, as on the alert maps: normal, then each threshold. */
const LEVEL_COLORS = ["#90c985", "#f8f865", "#f0bf01", "#fd6767"];

/** Color of each state of the level status of a station. */
export const LEVEL_STATUS_COLORS = Object.fromEntries(
  ["normal", "pre_alarm", "guard", "danger"].map((status, index) => [status, LEVEL_COLORS[index]]),
);

/**
 * Color of each level of the alert bulletin and of the danger now, as on the
 * alert maps; not evaluated (white on the maps), without color.
 */
export const ALERT_COLORS = Object.fromEntries(
  ["green", "yellow", "orange", "red"].map((level, index) => [level, LEVEL_COLORS[index]]),
);

/**
 * Color of each operational phase of a municipality, as the legend of the
 * widget of Arpa; none, white in the legend, green as the other risks without
 * alert (the choice of the maintainer).
 */
export const PHASE_COLORS = {
  none: LEVEL_COLORS[0],
  attention: "#c7fff0",
  pre_alarm: "#cc99ff",
  alarm: "#7030a0",
};

/**
 * Color of the number of the earthquakes nearby: none, green as the risks
 * without alert; any other number, without color.
 */
export const EARTHQUAKE_COLORS = { 0: LEVEL_COLORS[0] };

/**
 * Color of a rain without any: green as the risks without alert; any other
 * amount, without color. Home Assistant writes the 0 of a decimal as "0.0",
 * and the 0 of a whole number as "0".
 */
export const NO_RAIN_COLORS = { 0: LEVEL_COLORS[0], "0.0": LEVEL_COLORS[0] };

/** The colors of the readings that have them, by the key of their sensor. */
export const READING_COLORS = {
  rain_1h: NO_RAIN_COLORS,
  rain_3h: NO_RAIN_COLORS,
  rain_24h: NO_RAIN_COLORS,
};

/**
 * Color of each avalanche danger, the European scale of EAWS, as the alert maps
 * draw it: low green, moderate yellow, considerable orange, high red, and very
 * high, red and black on the scale, a dark red that both themes show; no snow,
 * without color.
 */
export const AVALANCHE_COLORS = {
  low: LEVEL_COLORS[0],
  moderate: LEVEL_COLORS[1],
  considerable: LEVEL_COLORS[2],
  high: LEVEL_COLORS[3],
  very_high: "#8b0000",
};

/** The risks of the alert bulletin, by the key of their entities, in the order of the widget. */
export const RISKS = ["hydrogeological", "hydraulic", "thunderstorm", "snow", "avalanche"];

/**
 * The other risks of a day, after those of the bulletin: the heat waves, whose
 * levels are named after the colors of the alert maps, and the avalanche
 * danger of EAWS. Each with the start of the key of its sensors.
 */
export const DAY_RISKS = [
  { key: "heat_wave", colors: ALERT_COLORS },
  { key: "avalanche_danger", colors: AVALANCHE_COLORS },
];

/** The days of the risks, as the keys of their entities end. */
export const DAYS = ["today", "tomorrow"];

/** The sensors of the thresholds of a hydrometer, from the lowest, and the color above each. */
export const THRESHOLD_COLORS = {
  pre_alarm_threshold: LEVEL_COLORS[1],
  guard_threshold: LEVEL_COLORS[2],
  danger_threshold: LEVEL_COLORS[3],
};

/**
 * The top of the gauge of the level: the highest threshold of the station and
 * a quarter more, so that the band above it shows (the choice of the
 * maintainer). Pray Sessera, 2.3 / 3.0 / 3.8 m, goes from 0 to 4.75 m.
 */
export const GAUGE_MARGIN = 1.25;

/** The sensors of the readings of a station, in the order they are shown. */
export const READINGS = [
  "temperature",
  "humidity",
  "rain_1h",
  "rain_3h",
  "rain_24h",
  "wind_speed",
  "wind_direction",
  "gust_speed",
  "gust_direction",
  "snow_depth",
  "pressure",
  "solar_radiation",
];

/**
 * The columns of every tile in a section: two on a row of a column of the
 * view, as narrow as the tile card of Home Assistant lets a tile be (its
 * `min_columns`).
 */
export const TILE_COLUMNS = 6;

/** The charts of a station, by the key of their image entity, in the order they are shown. */
export const CHARTS = [
  "level_chart",
  "rain_chart",
  "temperature_chart",
  "humidity_chart",
  "snow_chart",
  "wind_chart",
  "pressure_chart",
  "radiation_chart",
];

/** The source of the readings when Meteo 3R answers: the data source shows only otherwise. */
export const PRIMARY_SOURCE = "meteo3r";

/** States of an entity without data. */
export const NO_DATA_STATES = ["unknown", "unavailable"];

/** The first version of Home Assistant that names an entity without its device. */
const ENTITY_NAME_VERSION = [2025, 11];

/** The texts of the dashboard and of the editor of the card, in the languages of the integration. */
const TEXTS = {
  en: {
    integration_name: "Arpa Piemonte",
    description:
      "River levels, rain, temperature, wind and snow of your stations of Arpa Piemonte, and the natural risks of their municipalities.",
    no_stations: "Add a station of the Arpa Piemonte integration to see its readings here.",
    station: "Station",
    heading: "Heading",
    title: "Title",
    content: "Content",
    readings: "Readings",
    charts: "Charts",
    columns: "Columns",
    natural_risks: "Natural risks",
    today: "Today",
    tomorrow: "Tomorrow",
    heat_wave: "Heat wave",
    avalanche_danger: "Avalanche danger",
    hydrogeological: "Hydrogeological",
    hydraulic: "Hydraulic",
    thunderstorm: "Thunderstorms",
    snow: "Snow",
    avalanche: "Avalanches",
  },
  it: {
    integration_name: "Arpa Piemonte",
    description:
      "Livelli dei fiumi, pioggia, temperatura, vento e neve delle tue stazioni di Arpa Piemonte, e i rischi naturali dei loro comuni.",
    no_stations: "Aggiungi una stazione dell'integrazione Arpa Piemonte per vederne qui le misure.",
    station: "Stazione",
    heading: "Intestazione",
    title: "Titolo",
    content: "Contenuto",
    readings: "Misure",
    charts: "Grafici",
    columns: "Colonne",
    natural_risks: "Rischi naturali",
    today: "Oggi",
    tomorrow: "Domani",
    heat_wave: "Ondata di calore",
    avalanche_danger: "Pericolo valanghe",
    hydrogeological: "Idrogeologico",
    hydraulic: "Idraulico",
    thunderstorm: "Temporali",
    snow: "Neve",
    avalanche: "Valanghe",
  },
  "pt-BR": {
    integration_name: "Arpa Piemonte",
    description:
      "Nível dos rios, chuva, temperatura, vento e neve das suas estações da Arpa Piemonte, e os riscos naturais dos municípios delas.",
    no_stations: "Adicione uma estação da integração Arpa Piemonte para ver as medições dela aqui.",
    station: "Estação",
    heading: "Cabeçalho",
    title: "Título",
    content: "Conteúdo",
    readings: "Medições",
    charts: "Gráficos",
    columns: "Colunas",
    natural_risks: "Riscos naturais",
    today: "Hoje",
    tomorrow: "Amanhã",
    heat_wave: "Onda de calor",
    avalanche_danger: "Perigo de avalanches",
    hydrogeological: "Hidrogeológico",
    hydraulic: "Hidráulico",
    thunderstorm: "Tempestades",
    snow: "Neve",
    avalanche: "Avalanches",
  },
  fr: {
    integration_name: "Arpa Piemonte",
    description:
      "Niveau des cours d'eau, pluie, température, vent et neige de vos stations d'Arpa Piemonte, et les risques naturels de leurs communes.",
    no_stations: "Ajoutez une station de l'intégration Arpa Piemonte pour voir ses mesures ici.",
    station: "Station",
    heading: "En-tête",
    title: "Titre",
    content: "Contenu",
    readings: "Mesures",
    charts: "Graphiques",
    columns: "Colonnes",
    natural_risks: "Risques naturels",
    today: "Aujourd'hui",
    tomorrow: "Demain",
    heat_wave: "Canicule",
    avalanche_danger: "Danger d'avalanche",
    hydrogeological: "Hydrogéologique",
    hydraulic: "Hydraulique",
    thunderstorm: "Orages",
    snow: "Neige",
    avalanche: "Avalanches",
  },
  es: {
    integration_name: "Arpa Piemonte",
    description:
      "Nivel de los ríos, lluvia, temperatura, viento y nieve de tus estaciones de Arpa Piemonte, y los riesgos naturales de sus municipios.",
    no_stations: "Añade una estación de la integración Arpa Piemonte para ver sus mediciones aquí.",
    station: "Estación",
    heading: "Encabezado",
    title: "Título",
    content: "Contenido",
    readings: "Mediciones",
    charts: "Gráficos",
    columns: "Columnas",
    natural_risks: "Riesgos naturales",
    today: "Hoy",
    tomorrow: "Mañana",
    heat_wave: "Ola de calor",
    avalanche_danger: "Peligro de aludes",
    hydrogeological: "Hidrogeológico",
    hydraulic: "Hidráulico",
    thunderstorm: "Tormentas",
    snow: "Nieve",
    avalanche: "Aludes",
  },
  de: {
    integration_name: "Arpa Piemonte",
    description:
      "Pegelstände, Regen, Temperatur, Wind und Schnee deiner Stationen von Arpa Piemonte und die Naturgefahren ihrer Gemeinden.",
    no_stations:
      "Füge eine Station der Integration Arpa Piemonte hinzu, um ihre Messwerte hier zu sehen.",
    station: "Station",
    heading: "Überschrift",
    title: "Titel",
    content: "Inhalt",
    readings: "Messwerte",
    charts: "Diagramme",
    columns: "Spalten",
    natural_risks: "Naturgefahren",
    today: "Heute",
    tomorrow: "Morgen",
    heat_wave: "Hitzewelle",
    avalanche_danger: "Lawinengefahr",
    hydrogeological: "Hydrogeologisch",
    hydraulic: "Hochwasser",
    thunderstorm: "Gewitter",
    snow: "Schnee",
    avalanche: "Lawinen",
  },
  "zh-Hans": {
    integration_name: "Arpa Piemonte",
    description:
      "您的 Arpa Piemonte 站点的河流水位、降雨、温度、风和积雪，以及站点所在市镇的自然风险。",
    no_stations: "添加 Arpa Piemonte 集成的站点，即可在此查看其测量数据。",
    station: "站点",
    heading: "标题栏",
    title: "标题",
    content: "内容",
    readings: "测量数据",
    charts: "图表",
    columns: "列数",
    natural_risks: "自然风险",
    today: "今天",
    tomorrow: "明天",
    heat_wave: "热浪",
    avalanche_danger: "雪崩危险",
    hydrogeological: "水文地质",
    hydraulic: "水力",
    thunderstorm: "雷暴",
    snow: "降雪",
    avalanche: "雪崩",
  },
  ro: {
    integration_name: "Arpa Piemonte",
    description:
      "Nivelul râurilor, ploaia, temperatura, vântul și zăpada stațiilor tale Arpa Piemonte, și riscurile naturale ale comunelor lor.",
    no_stations: "Adaugă o stație a integrării Arpa Piemonte pentru a-i vedea măsurătorile aici.",
    station: "Stație",
    heading: "Antet",
    title: "Titlu",
    content: "Conținut",
    readings: "Măsurători",
    charts: "Grafice",
    columns: "Coloane",
    natural_risks: "Riscuri naturale",
    today: "Astăzi",
    tomorrow: "Mâine",
    heat_wave: "Val de căldură",
    avalanche_danger: "Pericol de avalanșă",
    hydrogeological: "Hidrogeologic",
    hydraulic: "Hidraulic",
    thunderstorm: "Oraje",
    snow: "Ninsori",
    avalanche: "Avalanșe",
  },
  ar: {
    integration_name: "Arpa Piemonte",
    description:
      "منسوب الأنهار والأمطار ودرجة الحرارة والرياح والثلوج في محطاتك من Arpa Piemonte، والمخاطر الطبيعية في بلدياتها.",
    no_stations: "أضف محطة من تكامل Arpa Piemonte لرؤية قياساتها هنا.",
    station: "المحطة",
    heading: "الترويسة",
    title: "العنوان",
    content: "المحتوى",
    readings: "القياسات",
    charts: "المخططات",
    columns: "الأعمدة",
    natural_risks: "المخاطر الطبيعية",
    today: "اليوم",
    tomorrow: "غداً",
    heat_wave: "موجة الحر",
    avalanche_danger: "خطورة الانهيارات الثلجية",
    hydrogeological: "هيدروجيولوجي",
    hydraulic: "هيدروليكي",
    thunderstorm: "العواصف الرعدية",
    snow: "الثلوج",
    avalanche: "الانهيارات الثلجية",
  },
  uk: {
    integration_name: "Arpa Piemonte",
    description:
      "Рівень річок, опади, температура, вітер і сніг ваших станцій Arpa Piemonte, а також природні ризики їхніх муніципалітетів.",
    no_stations: "Додайте станцію інтеграції Arpa Piemonte, щоб побачити тут її вимірювання.",
    station: "Станція",
    heading: "Шапка",
    title: "Заголовок",
    content: "Вміст",
    readings: "Вимірювання",
    charts: "Графіки",
    columns: "Стовпці",
    natural_risks: "Природні ризики",
    today: "Сьогодні",
    tomorrow: "Завтра",
    heat_wave: "Хвиля спеки",
    avalanche_danger: "Лавинна небезпека",
    hydrogeological: "Гідрогеологічний",
    hydraulic: "Гідравлічний",
    thunderstorm: "Грози",
    snow: "Снігопади",
    avalanche: "Лавини",
  },
  sq: {
    integration_name: "Arpa Piemonte",
    description:
      "Nivelet e lumenjve, shiu, temperatura, era dhe bora nga stacionet e tua të Arpa Piemonte, dhe rreziqet natyrore të komunave të tyre.",
    no_stations: "Shto një stacion të integrimit Arpa Piemonte për të parë këtu matjet e tij.",
    station: "Stacioni",
    heading: "Koka",
    title: "Titulli",
    content: "Përmbajtja",
    readings: "Matjet",
    charts: "Grafikët",
    columns: "Kolonat",
    natural_risks: "Rreziqet natyrore",
    today: "Sot",
    tomorrow: "Nesër",
    heat_wave: "Vala e nxehtë",
    avalanche_danger: "Rrezikshmëria nga ortekët",
    hydrogeological: "Hidrogjeologjik",
    hydraulic: "Hidraulik",
    thunderstorm: "Shtrëngata",
    snow: "Borë",
    avalanche: "Ortekë",
  },
  bn: {
    integration_name: "Arpa Piemonte",
    description:
      "আপনার Arpa Piemonte স্টেশনগুলোর নদীর পানির স্তর, বৃষ্টি, তাপমাত্রা, বাতাস ও তুষার, এবং তাদের পৌরসভাগুলোর প্রাকৃতিক ঝুঁকি।",
    no_stations: "এখানে পরিমাপ দেখতে Arpa Piemonte ইন্টিগ্রেশনের একটি স্টেশন যোগ করুন।",
    station: "স্টেশন",
    heading: "হেডার",
    title: "শিরোনাম",
    content: "বিষয়বস্তু",
    readings: "পরিমাপ",
    charts: "চার্ট",
    columns: "কলাম",
    natural_risks: "প্রাকৃতিক ঝুঁকি",
    today: "আজ",
    tomorrow: "আগামীকাল",
    heat_wave: "তাপপ্রবাহ",
    avalanche_danger: "তুষারধসের বিপদ",
    hydrogeological: "জলভূতাত্ত্বিক",
    hydraulic: "হাইড্রোলিক",
    thunderstorm: "বজ্রঝড়",
    snow: "তুষারপাত",
    avalanche: "তুষারধস",
  },
  hi: {
    integration_name: "Arpa Piemonte",
    description:
      "आपके Arpa Piemonte स्टेशनों के नदी स्तर, बारिश, तापमान, हवा और बर्फ़, और उनकी नगरपालिकाओं के प्राकृतिक जोखिम।",
    no_stations: "यहाँ इसके माप देखने के लिए Arpa Piemonte इंटीग्रेशन का एक स्टेशन जोड़ें।",
    station: "स्टेशन",
    heading: "हेडर",
    title: "शीर्षक",
    content: "सामग्री",
    readings: "माप",
    charts: "चार्ट",
    columns: "कॉलम",
    natural_risks: "प्राकृतिक जोखिम",
    today: "आज",
    tomorrow: "कल",
    heat_wave: "लू",
    avalanche_danger: "हिमस्खलन ख़तरा",
    hydrogeological: "जल-भूवैज्ञानिक",
    hydraulic: "हाइड्रोलिक",
    thunderstorm: "आंधी-तूफ़ान",
    snow: "हिमपात",
    avalanche: "हिमस्खलन",
  },
};

/**
 * Return the texts in a language: its own, those of its base language
 * (`it` for `it-CH`, `pt-BR` for `pt`), or English.
 *
 * @param {string | undefined} language
 */
export function textsIn(language) {
  const base = (language ?? "en").split("-")[0];
  const match =
    Object.keys(TEXTS).find((known) => known === language) ??
    Object.keys(TEXTS).find((known) => known.split("-")[0] === base) ??
    "en";
  return TEXTS[/** @type {keyof typeof TEXTS} */ (match)];
}

/**
 * Return the texts in the language of the user.
 *
 * @param {Hass} hass
 */
export function textsOf(hass) {
  return textsIn(hass.locale?.language ?? hass.language);
}

/**
 * Return the localized dashboard creation suggestion.
 *
 * @param {string | undefined} language
 */
export function dashboardSuggestion(language) {
  return { title: textsIn(language).integration_name, icon: ICON };
}

/**
 * Return Home Assistant with the names of the entities of the integration in
 * the language of the user: Home Assistant names them in the language of the
 * server.
 *
 * @param {Hass} hass
 * @returns {Promise<Hass>}
 */
export async function withTexts(hass) {
  if (!hass.loadBackendTranslation) {
    return hass;
  }
  const localize = await hass.loadBackendTranslation("entity", PLATFORM);
  return { ...hass, localize };
}

/**
 * Return a text of the integration in the language of the user, if the
 * frontend has it.
 *
 * @param {Hass} hass
 * @param {string} key e.g. "entity.sensor.level.name"
 */
export function translated(hass, key) {
  return hass.localize?.(`component.${PLATFORM}.${key}`) || undefined;
}

/**
 * Return the name of an entity of the integration in the language of the
 * user, from its translation key: "Livello idrometrico" for the level.
 *
 * @param {Hass} hass
 * @param {string} entity
 */
export function entityName(hass, entity) {
  const key = hass.entities[entity]?.translation_key;
  return key ? translated(hass, `entity.${entity.split(".")[0]}.${key}.name`) : undefined;
}

/**
 * Return whether Home Assistant is at least the given year and month version.
 *
 * @param {Hass} hass
 * @param {number[]} version e.g. [2025, 11]
 */
export function isAtLeast(hass, [year, month]) {
  const [major, minor] = hass.config.version.split(".").map(Number);
  return major > year || (major === year && minor >= month);
}

/**
 * Return the code of the station of a device, from its identifier: "188" for
 * ["arpa_piemonte", "PIE_188"]; none for another device.
 *
 * @param {DeviceEntry} device
 */
export function stationCode(device) {
  for (const [domain, id] of device.identifiers ?? []) {
    if (domain === PLATFORM && String(id).startsWith(STATION_PREFIX)) {
      return String(id).slice(STATION_PREFIX.length);
    }
  }
  return undefined;
}

/**
 * Return whether a device is that of the risks of a municipality: its
 * identifier is ["arpa_piemonte", "ISTAT_096050"].
 *
 * @param {DeviceEntry} device
 */
export function isRisksDevice(device) {
  return (device.identifiers ?? []).some(
    ([domain, id]) => domain === PLATFORM && String(id).startsWith(RISKS_PREFIX),
  );
}

/** A device of the integration: its entities, by domain and translation key. */
class Device {
  /**
   * @param {DeviceEntry} device
   * @param {EntityEntry[]} entities
   */
  constructor(device, entities) {
    this.device = device;
    this.entries = entities;
  }

  /** The entry of its municipality. */
  get municipality() {
    return this.device.config_entries?.[0];
  }

  /**
   * Return the entity ID of an entity of the device, if it is enabled.
   *
   * @param {string} domain e.g. "sensor"
   * @param {string} translationKey e.g. "level"
   */
  entity(domain, translationKey) {
    return this.entities(domain, translationKey)[0];
  }

  /**
   * Return the entity IDs of the enabled entities of the device that share a
   * translation key, as the earthquakes, sorted.
   *
   * @param {string} domain e.g. "geo_location"
   * @param {string} translationKey e.g. "earthquake"
   */
  entities(domain, translationKey) {
    return this.entries
      .filter(
        (entry) =>
          entry.entity_id.startsWith(`${domain}.`) && entry.translation_key === translationKey,
      )
      .map((entry) => entry.entity_id)
      .sort();
  }
}

/** A station: its device and its entities, by domain and translation key. */
export class Station extends Device {
  /** The name of the station, as the user sees its device. */
  get name() {
    return this.device.name_by_user || this.device.name || this.code;
  }

  /** The code of the station in the network: "188". */
  get code() {
    return stationCode(this.device) ?? this.device.id;
  }

  /** Whether the station measures a water level. */
  get isHydrometer() {
    return this.entity("sensor", "level") !== undefined;
  }
}

/** The natural risks of a municipality: their device and their entities. */
export class Risks extends Device {
  /** The name of the device, as the user sees it: "Pray · Natural risks". */
  get name() {
    return this.device.name_by_user || this.device.name || this.device.id;
  }
}

/**
 * Return the visible entities of the integration on the devices a test
 * accepts, by device.
 *
 * @param {Hass} hass
 * @param {(device: DeviceEntry) => boolean} accepts
 * @returns {Array<[DeviceEntry, EntityEntry[]]>}
 */
function entitiesByDevice(hass, accepts) {
  /** @type {Map<string, EntityEntry[]>} */
  const byDevice = new Map();
  for (const entry of Object.values(hass.entities)) {
    const device = entry.device_id ? hass.devices[entry.device_id] : undefined;
    if (entry.platform !== PLATFORM || !device || entry.hidden || !accepts(device)) {
      continue;
    }
    byDevice.set(device.id, [...(byDevice.get(device.id) ?? []), entry]);
  }
  return [...byDevice].map(([deviceId, entities]) => [hass.devices[deviceId], entities]);
}

/**
 * Return the stations, from the devices of the visible entities of the
 * integration: those with a hydrometer first, then by name.
 *
 * @param {Hass} hass
 * @returns {Station[]}
 */
export function findStations(hass) {
  return entitiesByDevice(hass, (device) => stationCode(device) !== undefined)
    .map(([device, entities]) => new Station(device, entities))
    .sort(
      (a, b) => Number(b.isHydrometer) - Number(a.isHydrometer) || a.name.localeCompare(b.name),
    );
}

/**
 * Return the risks of the municipalities, from the devices of the visible
 * entities of the integration.
 *
 * @param {Hass} hass
 * @returns {Risks[]}
 */
export function findRisks(hass) {
  return entitiesByDevice(hass, isRisksDevice).map(
    ([device, entities]) => new Risks(device, entities),
  );
}

/**
 * Return the number an entity shows; none without a number, as without data.
 *
 * @param {Hass} hass
 * @param {string | undefined} entity
 */
export function numberOf(hass, entity) {
  const state = entity ? hass.states?.[entity]?.state : undefined;
  const number = state === undefined || state === "" ? NaN : Number(state);
  return Number.isFinite(number) ? number : undefined;
}

/**
 * Return the thresholds of a station that have a value, from the lowest.
 *
 * @param {Hass} hass
 * @param {Station} station
 * @returns {Array<{ key: keyof typeof THRESHOLD_COLORS, value: number }>}
 */
export function thresholdsOf(hass, station) {
  return /** @type {Array<keyof typeof THRESHOLD_COLORS>} */ (Object.keys(THRESHOLD_COLORS))
    .map((key) => ({ key, value: numberOf(hass, station.entity("sensor", key)) }))
    .filter(
      /** @returns {item is { key: keyof typeof THRESHOLD_COLORS, value: number }} */
      (item) => item.value !== undefined,
    )
    .sort((a, b) => a.value - b.value);
}

/**
 * Return a number rounded to the centimetre, the precision of the levels.
 *
 * @param {number} value
 */
const centimetres = (value) => Math.round(value * 100) / 100;

/**
 * Return a tile of an entity, named in the language of the user, or else
 * without the station when Home Assistant can.
 *
 * @param {Hass} hass
 * @param {string} entity
 * @param {Card} [options]
 * @returns {Card}
 */
export function tile(hass, entity, options = {}) {
  const translatedName = entityName(hass, entity);
  /** @type {Card} */
  let name = {};
  if (translatedName) {
    name = { name: translatedName };
  } else if (isAtLeast(hass, ENTITY_NAME_VERSION)) {
    name = { name: { type: "entity" } };
  }
  return { type: "tile", entity, ...name, ...options };
}

/**
 * Return the gauge of the level of a station: a band for each threshold, in
 * the color of the level above it, from 0 (or a level below it) to the highest
 * threshold and a quarter more (or a level above it). None without a level or
 * a threshold with a value.
 *
 * @param {Hass} hass
 * @param {Station} station
 * @returns {Card | undefined}
 */
export function levelGauge(hass, station) {
  const level = station.entity("sensor", "level");
  const thresholds = thresholdsOf(hass, station);
  if (!level || !thresholds.length) {
    return undefined;
  }
  const current = numberOf(hass, level);
  const highest = thresholds[thresholds.length - 1].value;
  const min = current !== undefined && current < 0 ? Math.floor(current) : 0;
  const max = Math.max(centimetres(highest * GAUGE_MARGIN), current ?? -Infinity);
  const name = entityName(hass, level);
  return {
    type: "gauge",
    entity: level,
    ...(name ? { name } : {}),
    min,
    max,
    needle: true,
    segments: [
      { from: min, color: LEVEL_STATUS_COLORS.normal },
      ...thresholds.map(({ key, value }) => ({ from: value, color: THRESHOLD_COLORS[key] })),
    ],
  };
}

/**
 * Return the variants of a card, one per state of an entity, each in the color
 * of its state and visible only in that state; and the card without color for
 * any other state, as without data, but those it hides.
 *
 * Cards have a fixed color: the variants give them the color of the state.
 *
 * @param {Card} card
 * @param {string} entity The entity whose state gives the color.
 * @param {Record<string, string>} colors The color of each state.
 * @param {string[]} [hidden] The states in which the card is not shown.
 * @returns {Card[]}
 */
export function colorByState(card, entity, colors, hidden = []) {
  const states = Object.keys(colors);
  return [
    ...states.map((state) => ({
      ...card,
      color: colors[state],
      visibility: [{ condition: "state", entity, state }],
    })),
    { ...card, visibility: [{ condition: "state", entity, state_not: [...states, ...hidden] }] },
  ];
}

/**
 * Return the condition that shows a card while its entity has data.
 *
 * @param {string} entity
 */
export function withData(entity) {
  return { condition: "state", entity, state_not: NO_DATA_STATES };
}

/**
 * Return the heading of a station: its name, and as badges its flood risk, in
 * the color of its level status, the time of its last measurement, and the
 * source of its readings when it is not Meteo 3R.
 *
 * @param {Station} station
 * @returns {Card}
 */
export function stationHeading(station) {
  const floodRisk = station.entity("binary_sensor", "flood_risk");
  const levelStatus = station.entity("sensor", "level_status");
  const lastMeasurement = station.entity("sensor", "last_measurement");
  const dataSource = station.entity("sensor", "data_source");
  /** @type {Card[]} */
  const badges = [];
  if (floodRisk) {
    const badge = { type: "entity", entity: floodRisk };
    badges.push(...(levelStatus ? colorByState(badge, levelStatus, LEVEL_STATUS_COLORS) : [badge]));
  }
  if (lastMeasurement) {
    badges.push({ type: "entity", entity: lastMeasurement });
  }
  if (dataSource) {
    badges.push({
      type: "entity",
      entity: dataSource,
      visibility: [
        { condition: "state", entity: dataSource, state_not: [PRIMARY_SOURCE, ...NO_DATA_STATES] },
      ],
    });
  }
  return {
    type: "heading",
    heading: station.name,
    icon: station.isHydrometer ? ICON : WEATHER_ICON,
    badges,
  };
}

/**
 * Return the picture of a chart, without name nor state, shown while it has
 * data: until Meteo 3R gives the series of the station, it has none.
 *
 * @param {string} entity An image entity.
 * @returns {Card}
 */
export function chartPicture(entity) {
  return {
    type: "picture-entity",
    entity,
    show_name: false,
    show_state: false,
    grid_options: { columns: 12 },
    visibility: [withData(entity)],
  };
}

/**
 * The columns of the view the section of the only station of a municipality
 * takes on a wide screen: with its risks, the three columns of the view (the
 * choice of the maintainer).
 */
export const ALONE_COLUMN_SPAN = 2;

/**
 * The tiles on a row of the section of the only station, across two columns
 * of the view at least ``READABLE_COLUMN`` wide: they fit with their names
 * (the choice of the maintainer).
 */
export const WIDE_ROW_TILES = 5;

/**
 * The tiles on a row of that section on narrower columns, where five would
 * cut their names: about 170 px each from 320 px columns.
 */
export const CROWDED_ROW_TILES = 4;

/**
 * The narrowest column of the view on which two columns hold five tiles
 * with their names, about 180 px each, 8 px apart: 5 × 180 + 4 × 8 = 932 px,
 * no more than 2 × 450 px and the gap of 32 px between them.
 */
const READABLE_COLUMN = 450;

/**
 * The columns of the view when they reach ``READABLE_COLUMN``: three columns
 * never do, as the view has four from 4 × 352 + 32 px beside the sidebar,
 * when three would be 437 px; four do from 4 × 482 + 32 px.
 */
const READABLE_COLUMNS = 4;

/**
 * The narrowest column of a sections view, in px: its `--column-min-width`
 * (hui-sections-view.ts).
 */
const COLUMN_MIN_WIDTH = 320;

/**
 * The space between the columns of a sections view, and at its edges, in px:
 * its `--column-gap` (hui-sections-view.ts).
 */
const VIEW_GAP = 32;

/**
 * The width of the sidebar of Home Assistant by its state, in px
 * (home-assistant-main.ts): open, collapsed to its icons, hidden.
 */
const SIDEBAR_WIDTHS = { docked: 256, auto: 56, always_hidden: 0 };

/**
 * Return the width of the sidebar of the user, as the dashboard is generated:
 * none in kiosk mode. Below 871 px the sidebar is a drawer, but so narrow a
 * screen has fewer columns than any query of the dashboard asks.
 *
 * @param {Hass} hass
 */
function sidebarWidth(hass) {
  if (hass.kioskMode) {
    return 0;
  }
  return SIDEBAR_WIDTHS[hass.dockedSidebar] ?? SIDEBAR_WIDTHS.docked;
}

/**
 * Return the media query of the screens on which a sections view has a number
 * of columns, as Home Assistant counts them: the width of the view, without
 * the sidebar, less its edges, plus a gap, by the narrowest column plus a gap.
 * With a width, the columns are at least as wide.
 *
 * @param {Hass} hass
 * @param {number} columns
 * @param {number} [columnWidth]
 */
export function screenFor(hass, columns, columnWidth = COLUMN_MIN_WIDTH) {
  const width = columns * (columnWidth + VIEW_GAP) + VIEW_GAP + sidebarWidth(hass);
  return `(min-width: ${width}px)`;
}

/**
 * The columns of the view from which the only station takes two columns
 * beside its risks: from 1344 px with the sidebar open, 1144 px collapsed.
 */
const WIDE_COLUMNS = 3;

/**
 * The columns of the view from which the risks take two columns too: from
 * 1696 px with the sidebar open, 1496 px collapsed.
 */
const ULTRA_WIDE_COLUMNS = 4;

/**
 * Return the conditions that show a section on the screens of a media query,
 * and on the others.
 *
 * @param {string} mediaQuery
 */
function screenConditions(mediaQuery) {
  return {
    on: [{ condition: "screen", media_query: mediaQuery }],
    off: [{ condition: "screen", media_query: `not all and ${mediaQuery}` }],
  };
}

/**
 * Return the tiles of a station, each with the variants of its colors: its
 * level status, the level without a gauge, and its readings, the rains green
 * without any.
 *
 * @param {Hass} hass
 * @param {Station} station
 * @returns {Card[]}
 */
function stationTiles(hass, station) {
  const levelStatus = station.entity("sensor", "level_status");
  // A hydrometer has a flood risk only with a threshold: its status is unknown otherwise
  const hasThresholds = station.entity("binary_sensor", "flood_risk") !== undefined;
  const level = station.entity("sensor", "level");
  const options = { grid_options: { columns: TILE_COLUMNS } };
  return [
    ...(levelStatus && hasThresholds
      ? colorByState(tile(hass, levelStatus, options), levelStatus, LEVEL_STATUS_COLORS)
      : []),
    ...(level && !levelGauge(hass, station) ? [tile(hass, level, options)] : []),
    ...READINGS.flatMap((key) => {
      const entity = station.entity("sensor", key);
      if (!entity) {
        return [];
      }
      const card = tile(hass, entity, options);
      const colors = READING_COLORS[/** @type {keyof typeof READING_COLORS} */ (key)];
      return colors ? colorByState(card, entity, colors) : [card];
    }),
  ];
}

/**
 * Return the gauge of the level of a station and its charts.
 *
 * @param {Hass} hass
 * @param {Station} station
 * @returns {Card[]}
 */
function stationGaugeAndCharts(hass, station) {
  const gauge = levelGauge(hass, station);
  return [
    ...(gauge ? [{ ...gauge, grid_options: { columns: 12 } }] : []),
    ...CHARTS.flatMap((key) => {
      const entity = station.entity("image", key);
      return entity ? [chartPicture(entity)] : [];
    }),
  ];
}

/**
 * Return the section of a station: its heading; its tiles, two by two (the
 * level status in its color; without threshold, the tile of the level); the
 * gauge of its level with the thresholds; and its charts.
 *
 * @param {Hass} hass
 * @param {Station} station
 * @returns {Section}
 */
export function stationSection(hass, station) {
  return {
    type: "grid",
    cards: [
      stationHeading(station),
      ...stationTiles(hass, station),
      ...stationGaugeAndCharts(hass, station),
    ],
  };
}

/**
 * Return the section of the only station of a municipality on a wide screen,
 * across two columns of the view: its tiles in a grid of their own, so that
 * the charts start on a row of their own, five on a row where they fit with
 * their names and four on narrower columns; then its gauge beside the chart
 * of the level, and its charts two by two.
 *
 * @param {Hass} hass
 * @param {Station} station
 * @returns {Section}
 */
export function wideStationSection(hass, station) {
  const tiles = stationTiles(hass, station);
  const readable = screenConditions(screenFor(hass, READABLE_COLUMNS, READABLE_COLUMN));
  /** @param {number} columns */
  const grid = (columns) => ({
    type: "grid",
    columns,
    square: false,
    cards: tiles,
    grid_options: { columns: "full" },
  });
  return {
    type: "grid",
    column_span: ALONE_COLUMN_SPAN,
    visibility: screenConditions(screenFor(hass, WIDE_COLUMNS)).on,
    cards: [
      stationHeading(station),
      ...(tiles.length
        ? [
            { ...grid(WIDE_ROW_TILES), visibility: readable.on },
            { ...grid(CROWDED_ROW_TILES), visibility: readable.off },
          ]
        : []),
      ...stationGaugeAndCharts(hass, station),
    ],
  };
}

/**
 * Return the sections of a station: the only station of its municipality
 * takes two columns on a wide screen, and one on the others, as Home
 * Assistant shows the condition of each as the screen changes.
 *
 * @param {Hass} hass
 * @param {Station} station
 * @param {boolean} alone Whether it is the only station of its municipality.
 * @returns {Section[]}
 */
export function stationSections(hass, station, alone) {
  if (!alone) {
    return [stationSection(hass, station)];
  }
  return [
    wideStationSection(hass, station),
    {
      ...stationSection(hass, station),
      visibility: screenConditions(screenFor(hass, WIDE_COLUMNS)).off,
    },
  ];
}

/** The state of a level of a risk until the bulletin covers its day: tomorrow, in the morning. */
const NOT_COVERED = "unknown";

/** The state of a level of the bulletin that Arpa did not evaluate: white on the maps. */
const NOT_EVALUATED = "not_evaluated";

/**
 * The risks of the bulletin not shown while Arpa does not evaluate them: the
 * avalanches, out of season and where there are none (the choice of the
 * maintainer).
 */
export const HIDDEN_NOT_EVALUATED = ["avalanche"];

/** The zoom of the map of the earthquakes: some 100 km around one alone, the radius and more. */
const EARTHQUAKE_ZOOM = 8;

/**
 * The shape of the map of the earthquakes: twice as wide as high, about the 4
 * rows (4 × 56 px + 3 × 8 px) the map card takes in a section, on a column of
 * the view of 450 to 500 px. In a stack or a conditional card no grid gives it
 * its height, and the map is square without it.
 */
const EARTHQUAKE_MAP_ASPECT_RATIO = "2:1";

/**
 * Return the cards of the risks of a day: its name, the level of each risk of
 * the bulletin, the heat and the avalanche danger, in the colors of the alert
 * maps, named after the risk. Each shown while its bulletin covers the day:
 * tomorrow, from the bulletin of the day; the heat in summer, the avalanches
 * in winter.
 *
 * @param {Hass} hass
 * @param {Risks} risks
 * @param {string} day e.g. "tomorrow"
 * @returns {Card[]}
 */
export function riskDayCards(hass, risks, day) {
  const texts = /** @type {Record<string, string>} */ (textsOf(hass));
  const levels = [
    ...RISKS.map((risk) => ({
      name: texts[risk],
      key: `${risk}_risk_level_${day}`,
      colors: ALERT_COLORS,
      hidden: HIDDEN_NOT_EVALUATED.includes(risk) ? [NOT_COVERED, NOT_EVALUATED] : [NOT_COVERED],
    })),
    ...DAY_RISKS.map(({ key, colors }) => ({
      name: texts[key],
      key: `${key}_${day}`,
      colors,
      hidden: [NOT_COVERED],
    })),
  ].flatMap((level) => {
    const entity = risks.entity("sensor", level.key);
    return entity ? [{ ...level, entity }] : [];
  });
  if (!levels.length) {
    return [];
  }
  return [
    {
      type: "heading",
      heading: texts[day],
      heading_style: "subtitle",
      visibility: [
        {
          condition: "or",
          conditions: levels.map(({ entity, hidden }) => ({
            condition: "state",
            entity,
            state_not: hidden,
          })),
        },
      ],
    },
    ...levels.flatMap(({ name, entity, colors, hidden }) =>
      colorByState(
        tile(hass, entity, { name, grid_options: { columns: TILE_COLUMNS } }),
        entity,
        colors,
        hidden,
      ),
    ),
  ];
}

/**
 * @typedef {object} DayColumnOptions How the column of a day is shown.
 * @property {Card[]} [others] Cards of the day too, as the earthquakes of today.
 * @property {boolean} [across] Across the section, its risks four by four,
 *   rather than in one of its two columns.
 * @property {Card[]} [conditions] Conditions it is shown on too.
 */

/**
 * Return the risks of a day as one column of the view, in the section of the
 * risks across two: its name and its risks two by two, then other cards of the
 * day, their tiles among its risks; or across the section, four by four. Shown
 * while its bulletin covers the day, as its name; with other cards, only its
 * name and its risks are hidden.
 *
 * @param {Hass} hass
 * @param {Risks} risks
 * @param {string} day e.g. "tomorrow"
 * @param {DayColumnOptions} [options]
 * @returns {Card[]}
 */
export function riskDayColumn(
  hass,
  risks,
  day,
  { others = [], across = false, conditions = [] } = {},
) {
  const cards = riskDayCards(hass, risks, day);
  if (!cards.length) {
    return [];
  }
  const [{ visibility, ...heading }, ...levels] = cards;
  const tiles = others.filter((card) => card.type === "tile");
  const shownOn = [...(others.length ? [] : visibility), ...conditions];
  return [
    {
      type: "vertical-stack",
      cards: [
        others.length ? { ...heading, visibility } : heading,
        { type: "grid", columns: across ? 4 : 2, square: false, cards: [...levels, ...tiles] },
        ...others.filter((card) => card.type !== "tile"),
      ],
      ...(shownOn.length ? { visibility: shownOn } : {}),
      grid_options: { columns: across ? "full" : 12 },
    },
  ];
}

/**
 * Return the risks of today and tomorrow side by side, in the section of the
 * risks across two columns: the earthquakes nearby in the column of today,
 * those of the last 30 days; across the section without the risks of today.
 *
 * Today takes the whole section without tomorrow: when the options do not
 * show it, and while the bulletin does not cover it, in the morning. Hidden
 * cards are built all the same, so the two columns of today build their map
 * only while they are shown.
 *
 * @param {Hass} hass
 * @param {Risks} risks
 * @param {Card[]} [screen] The conditions of the screen of the section.
 * @returns {Card[]}
 */
export function riskDayColumns(hass, risks, screen) {
  const [today, tomorrow] = DAYS;
  const tomorrowColumn = riskDayColumn(hass, risks, tomorrow);
  const tomorrowShown = tomorrowColumn[0]?.visibility;
  /** @param {Card[]} conditions @param {boolean} across */
  const todayColumn = (conditions, across) => {
    const builtOn = [...(screen ?? []), ...conditions];
    return riskDayColumn(hass, risks, today, {
      others: earthquakeCards(hass, risks, builtOn.length ? builtOn : undefined),
      across,
      conditions,
    });
  };
  if (!tomorrowShown) {
    const alone = todayColumn([], true);
    return alone.length ? alone : earthquakeCards(hass, risks, screen);
  }
  const beside = todayColumn(tomorrowShown, false);
  if (!beside.length) {
    return [...tomorrowColumn, ...earthquakeCards(hass, risks, screen)];
  }
  return [
    ...beside,
    ...tomorrowColumn,
    ...todayColumn([{ condition: "not", conditions: tomorrowShown }], true),
  ];
}

/**
 * Return a card that Home Assistant builds only while the conditions of a
 * screen hold, in a conditional card; the card itself without conditions.
 * Hidden by its visibility, or by that of its section, a card is built all
 * the same: a map would build its map, its tiles and its history.
 *
 * @param {Card[] | undefined} conditions
 * @param {Card} card
 * @returns {Card}
 */
function builtOnlyOn(conditions, card) {
  if (!conditions) {
    return card;
  }
  const { grid_options, ...inner } = card;
  return { type: "conditional", conditions, card: inner, grid_options };
}

/**
 * Return the cards of the earthquakes near a municipality: their number, as
 * wide as the other risks and green without any, and a map of those within
 * the radius, each marked with its magnitude.
 *
 * @param {Hass} hass
 * @param {Risks} risks
 * @param {Card[]} [screen] The conditions of the screen of the section: the map
 *   is built only while they hold.
 * @returns {Card[]}
 */
export function earthquakeCards(hass, risks, screen) {
  const count = risks.entity("sensor", "nearby_earthquakes");
  const earthquakes = risks.entities("geo_location", "earthquake");
  return [
    ...(count
      ? colorByState(
          tile(hass, count, { grid_options: { columns: TILE_COLUMNS } }),
          count,
          EARTHQUAKE_COLORS,
        )
      : []),
    ...(earthquakes.length
      ? [
          builtOnlyOn(screen, {
            type: "map",
            entities: earthquakes.map((entity) => ({
              entity,
              label_mode: "attribute",
              attribute: "magnitude",
            })),
            // The region, rather than the street of a single earthquake
            default_zoom: EARTHQUAKE_ZOOM,
            // Across the section, in one column of the view or two
            grid_options: { columns: "full" },
            aspect_ratio: EARTHQUAKE_MAP_ASPECT_RATIO,
          }),
        ]
      : []),
  ];
}

/**
 * Return the section of the natural risks of a municipality: their heading,
 * with the alert zone, the time of the bulletin, the heat-wave city and the
 * micro-region of the avalanches; the highest alert of today and tomorrow,
 * the danger now and the operational phase, in the colors of Arpa; the risks
 * of today and tomorrow; and the earthquakes nearby.
 *
 * @param {Hass} hass
 * @param {Risks} risks
 * @param {boolean} [wide] Whether it takes two columns of the view: each day in one,
 *   the earthquakes with today.
 * @param {Card[]} [screen] The conditions of the screen it is shown on.
 * @returns {Section}
 */
export function risksSection(hass, risks, wide = false, screen = undefined) {
  /** @param {string} key */
  const sensor = (key) => risks.entity("sensor", key);
  /**
   * @param {string} key
   * @param {Record<string, string>} colors
   */
  const colored = (key, colors) => {
    const entity = sensor(key);
    return entity
      ? colorByState(
          tile(hass, entity, { grid_options: { columns: TILE_COLUMNS } }),
          entity,
          colors,
        )
      : [];
  };
  return {
    type: "grid",
    cards: [
      {
        type: "heading",
        heading: textsOf(hass).natural_risks,
        icon: RISKS_ICON,
        badges: ["alert_zone", "alert_bulletin", "heat_wave_city", "avalanche_region"].flatMap(
          (key) => {
            const entity = sensor(key);
            return entity ? [{ type: "entity", entity }] : [];
          },
        ),
      },
      ...colored("highest_alert", ALERT_COLORS),
      ...colored("current_danger", ALERT_COLORS),
      ...colored("operational_phase", PHASE_COLORS),
      ...(wide
        ? riskDayColumns(hass, risks, screen)
        : [
            ...DAYS.flatMap((day) => riskDayCards(hass, risks, day)),
            ...earthquakeCards(hass, risks, screen),
          ]),
    ],
  };
}

/**
 * The most columns of the view of a municipality: on a 4K screen, its risks
 * and its only station, two columns each.
 */
const MAX_VIEW_COLUMNS = 4;

/**
 * The most columns of the view on a touch screen: three, as the dashboards of
 * Home Assistant (its home, areas and energy strategies). A tablet zoomed out
 * would have four otherwise: an iPad Air at 75 %, 1180 / 0.75 = 1573 px wide
 * in landscape.
 */
const TOUCH_MAX_COLUMNS = 3;

/**
 * The media query of a screen whose main pointer is a finger, as on a tablet
 * or a phone; a computer has a mouse or a touchpad.
 */
const TOUCH_SCREEN = "(pointer: coarse)";

/**
 * Return whether the dashboard is generated on a touch screen: the strategy
 * runs in the browser of the user, each time the page loads. None in Node.
 */
export function onTouchScreen() {
  return globalThis.matchMedia?.(TOUCH_SCREEN).matches ?? false;
}

/**
 * Return the sections of the natural risks of a municipality: they take two
 * columns on an ultra-wide screen, as Home Assistant shows the condition of
 * each as the screen changes, and one on the others.
 *
 * @param {Hass} hass
 * @param {Risks} risks
 * @returns {Section[]}
 */
export function risksSections(hass, risks) {
  const { on, off } = screenConditions(screenFor(hass, ULTRA_WIDE_COLUMNS));
  return [
    { ...risksSection(hass, risks, true, on), column_span: 2, visibility: on },
    { ...risksSection(hass, risks, false, off), visibility: off },
  ];
}

/**
 * Return the view of a municipality: the section of its risks, then a section
 * for each of its stations; its only station takes two columns on a wide
 * screen, and its risks too on an ultra-wide one, but on a touch screen,
 * which has three columns at most.
 *
 * @param {Hass} hass
 * @param {Station[]} stations
 * @param {Risks} [risks]
 */
export function municipalityView(hass, stations, risks) {
  const alone = stations.length === 1;
  const touch = onTouchScreen();
  return {
    type: "sections",
    max_columns: touch ? TOUCH_MAX_COLUMNS : MAX_VIEW_COLUMNS,
    sections: [
      ...(risks && touch ? [risksSection(hass, risks)] : []),
      ...(risks && !touch ? risksSections(hass, risks) : []),
      ...stations.flatMap((station) => stationSections(hass, station, alone)),
    ],
  };
}

/**
 * Return a URL path made of a name: "Mondovì" is "mondovi".
 *
 * @param {string} name
 */
export function slugify(name) {
  return (
    name
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "arpa-piemonte"
  );
}

/**
 * Return the entries of the integration, the municipalities with their names;
 * none when Home Assistant does not give them.
 *
 * @param {Hass} hass
 * @returns {Promise<ConfigEntry[]>}
 */
export async function municipalityEntries(hass) {
  if (!hass.callWS) {
    return [];
  }
  try {
    return await hass.callWS({ type: "config_entries/get", domain: PLATFORM });
  } catch {
    return [];
  }
}

/**
 * Return the municipalities of the stations and of the risks, by name: the
 * entry of each, its name (or else the name of its first station, or of its
 * risks), its stations and its risks.
 *
 * @param {Station[]} stations
 * @param {ConfigEntry[]} entries
 * @param {Risks[]} [risks]
 */
export function municipalitiesOf(stations, entries, risks = []) {
  const titles = new Map(entries.map((entry) => [entry.entry_id, entry.title]));
  /** @type {Map<string, { stations: Station[], risks?: Risks }>} */
  const byEntry = new Map();
  /** @param {string | undefined} entryId */
  const municipality = (entryId) => {
    const key = entryId ?? "";
    const found = byEntry.get(key) ?? { stations: [] };
    byEntry.set(key, found);
    return found;
  };
  for (const station of stations) {
    municipality(station.municipality).stations.push(station);
  }
  for (const item of risks) {
    municipality(item.municipality).risks = item;
  }
  return [...byEntry]
    .map(([entryId, members]) => ({
      entryId,
      name:
        titles.get(entryId) ||
        members.stations[0]?.name ||
        /** @type {Risks} */ (members.risks).name,
      stations: members.stations,
      risks: members.risks,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Return a view that asks for a station, in the language of the user.
 *
 * @param {Hass} hass
 */
function noStationsView(hass) {
  return { type: "panel", cards: [{ type: "markdown", content: textsOf(hass).no_stations }] };
}

/**
 * Return the dashboard: a tab per municipality, each built by the view strategy.
 *
 * @param {Hass} hass
 */
export async function generateDashboard(hass) {
  const stations = findStations(hass);
  const risks = findRisks(hass);
  if (!stations.length && !risks.length) {
    return { views: [noStationsView(hass)] };
  }
  const municipalities = municipalitiesOf(stations, await municipalityEntries(hass), risks);
  /** @type {Set<string>} */
  const paths = new Set();
  return {
    views: municipalities.map(({ entryId, name }) => {
      let path = slugify(name);
      for (let number = 2; paths.has(path); number += 1) {
        path = `${slugify(name)}-${number}`;
      }
      paths.add(path);
      // No icon: a tab with an icon shows only the icon, and every municipality has the same
      return { title: name, path, strategy: { type: `custom:${STRATEGY}`, entry_id: entryId } };
    }),
  };
}

/**
 * Return the view of a municipality, its risks and its stations, for
 * `custom:arpa-piemonte` in a view.
 *
 * @param {{ entry_id?: string }} config
 * @param {Hass} hass
 */
export function generateView(config, hass) {
  /** @param {{ municipality: string | undefined }} item */
  const ofTheEntry = (item) => (item.municipality ?? "") === (config.entry_id ?? "");
  const stations = findStations(hass).filter(ofTheEntry);
  const risks = findRisks(hass).find(ofTheEntry);
  return stations.length || risks ? municipalityView(hass, stations, risks) : noStationsView(hass);
}

// The strategies, as Home Assistant looks them up: a custom element per kind,
// with static methods. Not defined outside a browser, as in the tests.

/** Rebuild the dashboard when stations or their entities come and go. */
const REGISTRY_DEPENDENCIES = ["entities", "devices"];

if (globalThis.customElements && globalThis.HTMLElement) {
  class ArpaPiemonteDashboardStrategy extends HTMLElement {
    static registryDependencies = REGISTRY_DEPENDENCIES;

    static noEditor = true;

    /** @param {unknown} _config @param {Hass} hass */
    static async generate(_config, hass) {
      return generateDashboard(hass);
    }

    /** @param {Hass} hass */
    static getCreateSuggestions(hass) {
      return dashboardSuggestion(hass.locale?.language ?? hass.language);
    }
  }

  class ArpaPiemonteViewStrategy extends HTMLElement {
    static registryDependencies = REGISTRY_DEPENDENCIES;

    /** @param {{ entry_id?: string }} config @param {Hass} hass */
    static async generate(config, hass) {
      return generateView(config, await withTexts(hass));
    }
  }

  /** @param {string} tag @param {CustomElementConstructor} strategy */
  const define = (tag, strategy) => customElements.get(tag) || customElements.define(tag, strategy);
  define(`ll-strategy-dashboard-${STRATEGY}`, ArpaPiemonteDashboardStrategy);
  define(`ll-strategy-view-${STRATEGY}`, ArpaPiemonteViewStrategy);

  // Listed in the Add dashboard dialog, from Home Assistant 2026.5
  const strategies = /** @type {any} */ (window).customStrategies ?? [];
  /** @type {any} */ (window).customStrategies = strategies;
  if (!strategies.some((/** @type {{ type: string }} */ item) => item.type === STRATEGY)) {
    strategies.push({
      type: STRATEGY,
      strategyType: "dashboard",
      name: "Arpa Piemonte",
      description: textsIn(document.documentElement.lang || navigator.language).description,
      documentationURL: "https://github.com/webysther/ha-arpa-piemonte#dashboard",
    });
  }
}
