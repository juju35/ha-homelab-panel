// Private registry keeps dashboard resources and panel versions independent.
let localCards = [];
const hlRegistry = globalThis.customElements;
const customElements = {
  get: tag => hlRegistry.get("hl2-" + tag),
  define: (tag, cls, opts) => hlRegistry.define("hl2-" + tag, cls, opts)
};
// ── Card picker: light previews ──────────────────────────────────────────────
// Home Assistant's card picker builds a live preview of every card registered with `preview: true`, all at once and
// with no lazy loading. A preview here is drawn only once it scrolls into view: the picker calls getStubConfig() right
// before it creates the preview, which marks the next instance of that card; once connected under <hui-card-picker>,
// that instance holds Home Assistant's state (no render, no history, no animation) until it is visible. Anywhere else
// (a dashboard, the card editor) the card behaves as before. Editors and other elements are defined unchanged.
function pickerDefine(tag, Card, options) {
  const isCard = !tag.endsWith("-editor") && (typeof Card.getStubConfig === "function" || typeof Card.getConfigElement === "function");
  if (!isCard || typeof IntersectionObserver !== "function") return customElements.define(tag, Card, options);
  let marks = [];
  const lazy = class extends Card {
    static getStubConfig(...args) {
      marks.push(Date.now());
      return Card.getStubConfig ? Card.getStubConfig(...args) : {};
    }

    constructor() {
      super();
      const now = Date.now();
      marks = marks.filter((t) => now - t < 5000);
      if (marks.length) {
        marks.shift();
        this._plHold = true;
      }
    }

    set hass(hass) {
      if (this._plHold) this._plHass = hass;
      else super.hass = hass;
    }

    get hass() {
      return this._plHold ? this._plHass : super.hass;
    }

    connectedCallback() {
      if (!this._plHold) return super.connectedCallback?.();
      if (this.getRootNode()?.host?.localName !== "hui-card-picker") return this._plRelease();
      if (this._plIo) return;
      // A custom element is inline until its styles arrive: a block of a card's height keeps the cells apart, so
      // that only the previews actually on screen intersect.
      this.style.display = "block";
      this.style.minHeight = "120px";
      this._plIo = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && this._plRelease(), {
        rootMargin: "200px",
      });
      this._plIo.observe(this);
    }

    disconnectedCallback() {
      if (this._plHold) return;
      super.disconnectedCallback?.();
    }

    _plRelease() {
      this._plIo?.disconnect();
      this._plIo = null;
      this._plHold = false;
      this.style.display = "";
      this.style.minHeight = "";
      if (this._plHass !== undefined) super.hass = this._plHass;
      this._plHass = undefined;
      if (this.isConnected) super.connectedCallback?.();
    }
  };
  return customElements.define(tag, lazy, options);
}

const STRINGS = {
  en: {
    network: "Network",
    system: "System",
    storage: "Storage",
    services: "Services",
    download: "Download",
    upload: "Upload",
    line_rate: "Line rate",
    uptime: "Uptime",
    firmware: "Firmware",
    devices_short: "Devices",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi on",
    wifi_off: "Wi-Fi off",
    on: "On",
    off: "Off",
    mark_read: "Mark calls as read",
    restart: "Restart the box",
    restart_confirm: "Restart the box now? The internet, phone and TV connection will be interrupted for a few minutes.",
    restart_btn: "Restart",
    cancel: "Cancel",
    wifi_turn_on: "Turn the Wi-Fi on",
    wifi_turn_off: "Turn the Wi-Fi off",
    wifi_off_confirm: "Turn the Wi-Fi off now? Wireless devices will lose their connection; wired devices are not affected.",
    wifi_off_btn: "Turn off",
    calls: "Calls",
    missed: "missed",
    temperature: "Temp.",
    used: "used",
    free: "free",
    raid_ok: "OK",
    raid_degraded: "Degraded",
    online: "Online",
    offline: "Offline",
    syncing: "Syncing",
    line_fault: "Line fault",
    degraded: "Degraded",
    unavailable: "Unavailable",
    hours: "h",
    days: "d",
    minutes: "min",
    rpm: "rpm",
    disk: "Disk",
    no_box: "No internet box found. Is a supported integration (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor) installed?",
    unknown_box: "Internet box not found",
    zoom_in: "Show the full card",
    zoom_out: "Back to the compact view",
    // Editor
    box: "Internet box (integration device)",
    title: "Title (optional, defaults to the box model)",
    model: "Box model (picture and default title)",
    model_auto: "Automatic",
    show_image: "Show the box picture",
    show_title: "Show title",
    show_subtitle: "Show subtitle",
    admin: "Open the box admin interface",
    admin_url: "Box admin address (optional, opened when clicking the picture)",
    show_logo: "Show the operator logo",
    illustration: "Illustrated header (internet scene)",
    illustration_theme: "Illustration theme",
    theme_auto: "Automatic (follows the theme)",
    theme_day: "Day",
    theme_night: "Night",
    show_network: "Show network",
    show_history: "Show 24 h rate history",
    show_system: "Show system (temperatures, fans)",
    show_storage: "Show storage",
    show_services: "Show services (Wi-Fi, calls, devices)",
    show_speedtest: "Show the last speed test (Speedtest.net)",
    speedtest: "Speed test",
    entities: "Sensors of your choice",
    ent_rate_down: "Box download rate",
    ent_rate_up: "Box upload rate",
    ent_download: "Speed test: download",
    ent_upload: "Speed test: upload",
    ent_ping: "Speed test: ping",
    ent_run: "Speed test: button to run it",
    run_speedtest: "Run a speed test",
    speedtest_running: "Speed test running…",
    zoom: "Detail button",
    zoom_helper: "Button at the top right that shows the full card in place of the mini card, and back",
    rate_unit: "Rate unit",
    unit_bytes: "Bytes (kB/s, MB/s)",
    unit_bits: "Bits (kb/s, Mb/s)",
    language: "Language",
    lang_auto: "Automatic",
    temp_warning: "Temperature warning (°C)",
    temp_critical: "Temperature critical (°C)",
    disk_warning: "Storage warning (% used)",
    disk_critical: "Storage critical (% used)",
    outages: "Outages",
    availability: "Availability",
    longest: "Longest",
    last_outages: "Last outages",
    outage_months: "Downtime · 12 months",
    outage_none: "none",
    outage_long: "longer",
    outage_since: "Outage since",
    outage_nodata: "no data",
    cause_line: "Connection lost",
    cause_restart: "Box restarted",
    cause_fibre: "Fibre down",
    cause_dsl: "DSL sync lost",
    cause_cable: "Cable down",
    cause_mobile: "4G/5G lost",
    cause_satellite: "Satellite link lost",
    cause_update: "Box restarted (firmware update)",
    history_kept: "History kept",
    ongoing: "Ongoing",
    no_outage: "No outage this month",
    no_history: "No history yet",
    show_outages: "Show the outages history",
    outage_entity: "Connection entity for the outages (optional)",
    outage_entity_helper: "Its history tells when the internet was down: a WAN or connectivity binary sensor, the router tracker… Found by itself when empty",
  },
  fr: {
    network: "Réseau",
    system: "Système",
    storage: "Stockage",
    services: "Services",
    download: "Réception",
    upload: "Envoi",
    line_rate: "Débit synchro",
    uptime: "Allumée depuis",
    firmware: "Firmware",
    devices_short: "Appareils",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi activé",
    wifi_off: "Wi-Fi désactivé",
    on: "Activé",
    off: "Désactivé",
    mark_read: "Marquer les appels comme lus",
    restart: "Redémarrer la box",
    restart_confirm: "Redémarrer la box maintenant ? La connexion internet, téléphone et TV sera interrompue pendant quelques minutes.",
    restart_btn: "Redémarrer",
    cancel: "Annuler",
    wifi_turn_on: "Activer le Wi-Fi",
    wifi_turn_off: "Désactiver le Wi-Fi",
    wifi_off_confirm: "Désactiver le Wi-Fi maintenant ? Les appareils sans fil perdront leur connexion ; les appareils filaires ne sont pas concernés.",
    wifi_off_btn: "Désactiver",
    calls: "Appels",
    missed: "manqués",
    missed_one: "manqué",
    temperature: "Temp.",
    used: "utilisés",
    free: "libres",
    raid_ok: "OK",
    raid_degraded: "Dégradé",
    online: "En ligne",
    offline: "Hors ligne",
    syncing: "Synchronisation",
    line_fault: "Défaut de ligne",
    degraded: "Dégradé",
    unavailable: "Indisponible",
    hours: "h",
    days: "j",
    minutes: "min",
    rpm: "tr/min",
    disk: "Disque",
    no_box: "Aucune box internet trouvée. Une intégration compatible (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor) est-elle installée ?",
    unknown_box: "Box internet introuvable",
    zoom_in: "Afficher la carte complète",
    zoom_out: "Revenir à la vue compacte",
    box: "Box internet (appareil de l'intégration)",
    title: "Titre (facultatif, modèle de la box par défaut)",
    model: "Modèle de la box (illustration et titre par défaut)",
    model_auto: "Automatique",
    show_image: "Afficher l'illustration de la box",
    show_title: "Afficher le titre",
    show_subtitle: "Afficher le sous-titre",
    admin: "Ouvrir l'interface d'administration de la box",
    admin_url: "Adresse d'administration de la box (facultatif, ouverte au clic sur l'illustration)",
    show_logo: "Afficher le logo de l'opérateur",
    illustration: "En-tête illustré (scène internet)",
    illustration_theme: "Thème de l'illustration",
    theme_auto: "Automatique (suit le thème)",
    theme_day: "Jour",
    theme_night: "Nuit",
    show_network: "Afficher le réseau",
    show_history: "Afficher l’historique 24 h des débits",
    show_system: "Afficher le système (températures, ventilateurs)",
    show_storage: "Afficher le stockage",
    show_services: "Afficher les services (Wi-Fi, appels, appareils)",
    show_speedtest: "Afficher le dernier test de débit (Speedtest.net)",
    speedtest: "Test de débit",
    entities: "Capteurs de votre choix",
    ent_rate_down: "Débit descendant de la box",
    ent_rate_up: "Débit montant de la box",
    ent_download: "Test de débit : descendant",
    ent_upload: "Test de débit : montant",
    ent_ping: "Test de débit : ping",
    ent_run: "Test de débit : bouton pour le lancer",
    run_speedtest: "Lancer un test de débit",
    speedtest_running: "Test de débit en cours…",
    zoom: "Bouton détail",
    zoom_helper: "Bouton en haut à droite qui affiche la carte complète à la place de la mini carte, et inversement",
    rate_unit: "Unité des débits",
    unit_bytes: "Octets (ko/s, Mo/s)",
    unit_bits: "Bits (kb/s, Mb/s)",
    language: "Langue",
    lang_auto: "Automatique",
    temp_warning: "Seuil d'alerte température (°C)",
    temp_critical: "Seuil critique température (°C)",
    disk_warning: "Seuil d'alerte stockage (% utilisé)",
    disk_critical: "Seuil critique stockage (% utilisé)",
    outages: "Coupures",
    availability: "Disponibilité",
    longest: "La plus longue",
    last_outages: "Dernières coupures",
    outage_months: "Coupures · 12 mois",
    outage_none: "aucune",
    outage_long: "plus longue",
    outage_since: "Coupure depuis",
    outage_nodata: "pas de données",
    cause_line: "Connexion perdue",
    cause_restart: "Box redémarrée",
    cause_fibre: "Fibre coupée",
    cause_dsl: "Synchro DSL perdue",
    cause_cable: "Câble coupé",
    cause_mobile: "4G/5G perdue",
    cause_satellite: "Liaison satellite perdue",
    cause_update: "Box redémarrée (mise à jour du firmware)",
    history_kept: "Historique conservé",
    ongoing: "En cours",
    no_outage: "Aucune coupure ce mois-ci",
    no_history: "Pas encore d'historique",
    show_outages: "Afficher l'historique des coupures",
    outage_entity: "Entité de connexion pour les coupures (facultatif)",
    outage_entity_helper: "Son historique dit quand internet était coupé : capteur binaire WAN ou de connectivité, tracker du routeur… Trouvée seule si vide",
  },
  de: {
    network: "Netzwerk",
    system: "System",
    storage: "Speicher",
    services: "Dienste",
    download: "Download",
    upload: "Upload",
    line_rate: "Leitungsrate",
    uptime: "Betriebszeit",
    firmware: "Firmware",
    devices_short: "Geräte",
    wifi: "WLAN",
    wifi_on: "WLAN an",
    wifi_off: "WLAN aus",
    on: "An",
    off: "Aus",
    mark_read: "Anrufe als gelesen markieren",
    restart: "Box neu starten",
    restart_confirm: "Box jetzt neu starten? Internet-, Telefon- und TV-Verbindung werden für einige Minuten unterbrochen.",
    restart_btn: "Neu starten",
    cancel: "Abbrechen",
    wifi_turn_on: "WLAN einschalten",
    wifi_turn_off: "WLAN ausschalten",
    wifi_off_confirm: "WLAN jetzt ausschalten? Drahtlose Geräte verlieren ihre Verbindung; kabelgebundene Geräte sind nicht betroffen.",
    wifi_off_btn: "Ausschalten",
    calls: "Anrufe",
    missed: "verpasst",
    temperature: "Temp.",
    used: "belegt",
    free: "frei",
    raid_ok: "OK",
    raid_degraded: "Beeinträchtigt",
    online: "Verbunden",
    offline: "Getrennt",
    syncing: "Synchronisiert",
    line_fault: "Leitungsstörung",
    degraded: "Beeinträchtigt",
    unavailable: "Nicht verfügbar",
    hours: "h",
    days: "Tg.",
    minutes: "Min.",
    rpm: "U/min",
    disk: "Datenträger",
    no_box: "Keine Internetbox gefunden. Ist eine unterstützte Integration (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor) installiert?",
    unknown_box: "Internetbox nicht gefunden",
    zoom_in: "Vollständige Karte anzeigen",
    zoom_out: "Zurück zur kompakten Ansicht",
    box: "Internetbox (Gerät der Integration)",
    title: "Titel (optional, standardmäßig das Boxmodell)",
    model: "Boxmodell (Bild und Standardtitel)",
    model_auto: "Automatisch",
    show_image: "Bild der Box anzeigen",
    show_title: "Titel anzeigen",
    show_subtitle: "Untertitel anzeigen",
    admin: "Verwaltungsoberfläche der Box öffnen",
    admin_url: "Verwaltungsadresse der Box (optional, wird beim Klick auf das Bild geöffnet)",
    show_logo: "Logo des Anbieters anzeigen",
    illustration: "Illustrierte Kopfzeile (Internet-Szene)",
    illustration_theme: "Thema der Illustration",
    theme_auto: "Automatisch (folgt dem Design)",
    theme_day: "Tag",
    theme_night: "Nacht",
    show_network: "Netzwerk anzeigen",
    show_history: "24-h-Verlauf der Raten anzeigen",
    show_system: "System anzeigen (Temperaturen, Lüfter)",
    show_storage: "Speicher anzeigen",
    show_services: "Dienste anzeigen (WLAN, Anrufe, Geräte)",
    show_speedtest: "Letzten Geschwindigkeitstest anzeigen (Speedtest.net)",
    speedtest: "Geschwindigkeitstest",
    entities: "Sensoren Ihrer Wahl",
    ent_rate_down: "Download-Rate der Box",
    ent_rate_up: "Upload-Rate der Box",
    ent_download: "Geschwindigkeitstest: Download",
    ent_upload: "Geschwindigkeitstest: Upload",
    ent_ping: "Geschwindigkeitstest: Ping",
    ent_run: "Geschwindigkeitstest: Taste zum Starten",
    run_speedtest: "Geschwindigkeitstest starten",
    speedtest_running: "Geschwindigkeitstest läuft…",
    zoom: "Detail-Schaltfläche",
    zoom_helper: "Schaltfläche oben rechts, die anstelle der Mini-Karte die vollständige Karte anzeigt und umgekehrt",
    rate_unit: "Einheit der Datenrate",
    unit_bytes: "Bytes (kB/s, MB/s)",
    unit_bits: "Bits (kb/s, Mb/s)",
    language: "Sprache",
    lang_auto: "Automatisch",
    temp_warning: "Temperatur-Warnschwelle (°C)",
    temp_critical: "Kritische Temperaturschwelle (°C)",
    disk_warning: "Speicher-Warnschwelle (% belegt)",
    disk_critical: "Kritische Speicherschwelle (% belegt)",
    outages: "Ausfälle",
    availability: "Verfügbarkeit",
    longest: "Längster",
    last_outages: "Letzte Ausfälle",
    outage_months: "Ausfallzeit · 12 Monate",
    outage_none: "keiner",
    outage_long: "länger",
    outage_since: "Ausfall seit",
    outage_nodata: "keine Daten",
    cause_line: "Verbindung verloren",
    cause_restart: "Box neu gestartet",
    cause_fibre: "Glasfaser ausgefallen",
    cause_dsl: "DSL-Synchronisation verloren",
    cause_cable: "Kabel ausgefallen",
    cause_mobile: "4G/5G verloren",
    cause_satellite: "Satellitenverbindung verloren",
    cause_update: "Box neu gestartet (Firmware-Update)",
    history_kept: "Verlauf gespeichert:",
    ongoing: "Läuft",
    no_outage: "Kein Ausfall in diesem Monat",
    no_history: "Noch kein Verlauf",
    show_outages: "Ausfallverlauf anzeigen",
    outage_entity: "Verbindungsentität für die Ausfälle (optional)",
    outage_entity_helper: "Ihr Verlauf zeigt, wann das Internet ausgefallen war: WAN- oder Konnektivitäts-Binärsensor, Router-Tracker… Leer: automatisch gefunden",
  },
  es: {
    network: "Red",
    system: "Sistema",
    storage: "Almacenamiento",
    services: "Servicios",
    download: "Descarga",
    upload: "Subida",
    line_rate: "Velocidad de línea",
    uptime: "Tiempo activo",
    firmware: "Firmware",
    devices_short: "Dispositivos",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi activado",
    wifi_off: "Wi-Fi desactivado",
    on: "Activado",
    off: "Desactivado",
    mark_read: "Marcar las llamadas como leídas",
    restart: "Reiniciar el router",
    restart_confirm: "¿Reiniciar el router ahora? La conexión a internet, el teléfono y la TV se interrumpirán durante unos minutos.",
    restart_btn: "Reiniciar",
    cancel: "Cancelar",
    wifi_turn_on: "Activar el Wi-Fi",
    wifi_turn_off: "Desactivar el Wi-Fi",
    wifi_off_confirm: "¿Desactivar el Wi-Fi ahora? Los dispositivos inalámbricos perderán la conexión; los dispositivos con cable no se verán afectados.",
    wifi_off_btn: "Desactivar",
    calls: "Llamadas",
    missed: "perdidas",
    missed_one: "perdida",
    temperature: "Temp.",
    used: "usado",
    free: "libre",
    raid_ok: "OK",
    raid_degraded: "Degradado",
    online: "En línea",
    offline: "Fuera de línea",
    syncing: "Sincronizando",
    line_fault: "Fallo de línea",
    degraded: "Degradado",
    unavailable: "No disponible",
    hours: "h",
    days: "d",
    minutes: "min",
    rpm: "rpm",
    disk: "Disco",
    no_box: "No se ha encontrado ningún router de internet. ¿Hay instalada una integración compatible (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor)?",
    unknown_box: "Router de internet no encontrado",
    zoom_in: "Mostrar la tarjeta completa",
    zoom_out: "Volver a la vista compacta",
    box: "Router de internet (dispositivo de la integración)",
    title: "Título (opcional, por defecto el modelo del router)",
    model: "Modelo del router (imagen y título por defecto)",
    model_auto: "Automático",
    show_image: "Mostrar la imagen del router",
    show_title: "Mostrar el título",
    show_subtitle: "Mostrar el subtítulo",
    admin: "Abrir la interfaz de administración del router",
    admin_url: "Dirección de administración del router (opcional, se abre al hacer clic en la imagen)",
    show_logo: "Mostrar el logotipo del operador",
    illustration: "Encabezado ilustrado (escena de internet)",
    illustration_theme: "Tema de la ilustración",
    theme_auto: "Automático (sigue el tema)",
    theme_day: "Día",
    theme_night: "Noche",
    show_network: "Mostrar la red",
    show_history: "Mostrar el historial de 24 h de las velocidades",
    show_system: "Mostrar el sistema (temperaturas, ventiladores)",
    show_storage: "Mostrar el almacenamiento",
    show_services: "Mostrar los servicios (Wi-Fi, llamadas, dispositivos)",
    show_speedtest: "Mostrar el último test de velocidad (Speedtest.net)",
    speedtest: "Test de velocidad",
    entities: "Sensores a su elección",
    ent_rate_down: "Velocidad de descarga del router",
    ent_rate_up: "Velocidad de subida del router",
    ent_download: "Test de velocidad: descarga",
    ent_upload: "Test de velocidad: subida",
    ent_ping: "Test de velocidad: ping",
    ent_run: "Test de velocidad: botón para lanzarlo",
    run_speedtest: "Lanzar un test de velocidad",
    speedtest_running: "Test de velocidad en curso…",
    zoom: "Botón de detalle",
    zoom_helper: "Botón arriba a la derecha que muestra la tarjeta completa en lugar de la minitarjeta, y viceversa",
    rate_unit: "Unidad de velocidad",
    unit_bytes: "Bytes (kB/s, MB/s)",
    unit_bits: "Bits (kb/s, Mb/s)",
    language: "Idioma",
    lang_auto: "Automático",
    temp_warning: "Umbral de aviso de temperatura (°C)",
    temp_critical: "Umbral crítico de temperatura (°C)",
    disk_warning: "Umbral de aviso de almacenamiento (% usado)",
    disk_critical: "Umbral crítico de almacenamiento (% usado)",
    outages: "Cortes",
    availability: "Disponibilidad",
    longest: "El más largo",
    last_outages: "Últimos cortes",
    outage_months: "Cortes · 12 meses",
    outage_none: "ninguno",
    outage_long: "más largo",
    outage_since: "Corte desde",
    outage_nodata: "sin datos",
    cause_line: "Conexión perdida",
    cause_restart: "Router reiniciado",
    cause_fibre: "Fibra caída",
    cause_dsl: "Sincronización DSL perdida",
    cause_cable: "Cable caído",
    cause_mobile: "4G/5G perdida",
    cause_satellite: "Enlace satelital perdido",
    cause_update: "Router reiniciado (actualización de firmware)",
    history_kept: "Historial conservado",
    ongoing: "En curso",
    no_outage: "Ningún corte este mes",
    no_history: "Aún sin historial",
    show_outages: "Mostrar el historial de cortes",
    outage_entity: "Entidad de conexión para los cortes (opcional)",
    outage_entity_helper: "Su historial indica cuándo cayó internet: sensor binario WAN o de conectividad, rastreador del router… Vacío: se detecta solo",
  },
  sr: {
    network: "Мрежа",
    system: "Систем",
    storage: "Складиште",
    services: "Услуге",
    download: "Преузимање",
    upload: "Слање",
    line_rate: "Брзина линије",
    uptime: "Време рада",
    firmware: "Фирмвер",
    devices_short: "Уређаји",
    wifi: "Вај-фај",
    wifi_on: "Вај-фај укључен",
    wifi_off: "Вај-фај искључен",
    on: "Укључено",
    off: "Искључено",
    mark_read: "Означи позиве као прочитане",
    restart: "Поново покрени рутер",
    restart_confirm: "Поново покренути рутер сада? Интернет, телефонска и ТВ веза биће прекинуте на неколико минута.",
    restart_btn: "Поново покрени",
    cancel: "Откажи",
    wifi_turn_on: "Укључи Вај-фај",
    wifi_turn_off: "Искључи Вај-фај",
    wifi_off_confirm: "Искључити Вај-фај сада? Бежични уређаји ће изгубити везу; уређаји повезани каблом нису погођени.",
    wifi_off_btn: "Искључи",
    calls: "Позиви",
    missed: "пропуштених",
    missed_one: "пропуштен",
    missed_few: "пропуштена",
    temperature: "Темп.",
    used: "искоришћено",
    free: "слободно",
    raid_ok: "У реду",
    raid_degraded: "Деградирано",
    online: "На мрежи",
    offline: "Ван мреже",
    syncing: "Синхронизација",
    line_fault: "Квар линије",
    degraded: "Деградирано",
    unavailable: "Недоступно",
    hours: "h",
    days: "d",
    minutes: "min",
    rpm: "о/мин",
    disk: "Диск",
    no_box: "Није пронађен ниједан интернет рутер. Да ли је инсталирана подржана интеграција (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor)?",
    unknown_box: "Интернет рутер није пронађен",
    zoom_in: "Прикажи целу картицу",
    zoom_out: "Назад на компактни приказ",
    box: "Интернет рутер (уређај интеграције)",
    title: "Наслов (опционо, подразумевано је модел рутера)",
    model: "Модел рутера (слика и подразумевани наслов)",
    model_auto: "Аутоматски",
    show_image: "Прикажи слику рутера",
    show_title: "Прикажи наслов",
    show_subtitle: "Прикажи поднаслов",
    admin: "Отвори администраторски интерфејс рутера",
    admin_url: "Администраторска адреса рутера (опционо, отвара се кликом на слику)",
    show_logo: "Прикажи лого оператера",
    illustration: "Илустровано заглавље (интернет сцена)",
    illustration_theme: "Тема илустрације",
    theme_auto: "Аутоматски (прати тему)",
    theme_day: "Дан",
    theme_night: "Ноћ",
    show_network: "Прикажи мрежу",
    show_history: "Прикажи историју протока за 24 ч",
    show_system: "Прикажи систем (температуре, вентилатори)",
    show_storage: "Прикажи складиште",
    show_services: "Прикажи услуге (Вај-фај, позиви, уређаји)",
    show_speedtest: "Прикажи последњи тест брзине (Speedtest.net)",
    speedtest: "Тест брзине",
    entities: "Сензори по вашем избору",
    ent_rate_down: "Брзина преузимања рутера",
    ent_rate_up: "Брзина слања рутера",
    ent_download: "Тест брзине: преузимање",
    ent_upload: "Тест брзине: слање",
    ent_ping: "Тест брзине: пинг",
    ent_run: "Тест брзине: дугме за покретање",
    run_speedtest: "Покрени тест брзине",
    speedtest_running: "Тест брзине у току…",
    zoom: "Дугме за детаље",
    zoom_helper: "Дугме у горњем десном углу које пребацује мини картицу на пун приказ и назад",
    rate_unit: "Јединица брзине преноса",
    unit_bytes: "Бајтови (kB/s, MB/s)",
    unit_bits: "Битови (kb/s, Mb/s)",
    language: "Језик",
    lang_auto: "Аутоматски",
    temp_warning: "Праг упозорења температуре (°)",
    temp_critical: "Критични праг температуре (°)",
    disk_warning: "Праг упозорења складишта (% заузето)",
    disk_critical: "Критични праг складишта (% заузето)",
    outages: "Прекиди",
    availability: "Доступност",
    longest: "Најдужи",
    last_outages: "Последњи прекиди",
    outage_months: "Прекиди · 12 месеци",
    outage_none: "нема",
    outage_long: "дуже",
    outage_since: "Прекид од",
    outage_nodata: "нема података",
    cause_line: "Веза изгубљена",
    cause_restart: "Рутер поново покренут",
    cause_fibre: "Оптика у прекиду",
    cause_dsl: "Изгубљена ДСЛ синхронизација",
    cause_cable: "Кабл у прекиду",
    cause_mobile: "Изгубљена мобилна мрежа (4Г/5Г)",
    cause_satellite: "Изгубљена сателитска веза",
    cause_update: "Рутер поново покренут (ажурирање фирмвера)",
    history_kept: "Историја се чува",
    ongoing: "У току",
    no_outage: "Нема прекида овог месеца",
    no_history: "Још нема историје",
    show_outages: "Прикажи историју прекида",
    outage_entity: "Ентитет везе за прекиде (опционо)",
    outage_entity_helper: "Његова историја показује када интернет није радио: бинарни сензор ВАН везе или повезивости, праћење рутера… Празно: проналази се сам",
  },
  "sr-Latn": {
    network: "Mreža",
    system: "Sistem",
    storage: "Skladište",
    services: "Usluge",
    download: "Preuzimanje",
    upload: "Slanje",
    line_rate: "Brzina linije",
    uptime: "Vreme rada",
    firmware: "Firmver",
    devices_short: "Uređaji",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi uključen",
    wifi_off: "Wi-Fi isključen",
    on: "Uključeno",
    off: "Isključeno",
    mark_read: "Označi pozive kao pročitane",
    restart: "Ponovo pokreni ruter",
    restart_confirm: "Ponovo pokrenuti ruter sada? Internet, telefonska i TV veza biće prekinute na nekoliko minuta.",
    restart_btn: "Ponovo pokreni",
    cancel: "Otkaži",
    wifi_turn_on: "Uključi Wi-Fi",
    wifi_turn_off: "Isključi Wi-Fi",
    wifi_off_confirm: "Isključiti Wi-Fi sada? Bežični uređaji će izgubiti vezu; uređaji povezani kablom nisu pogođeni.",
    wifi_off_btn: "Isključi",
    calls: "Pozivi",
    missed: "propuštenih",
    missed_one: "propušten",
    missed_few: "propuštena",
    temperature: "Temp.",
    used: "iskorišćeno",
    free: "slobodno",
    raid_ok: "U redu",
    raid_degraded: "Degradirano",
    online: "Na mreži",
    offline: "Van mreže",
    syncing: "Sinhronizacija",
    line_fault: "Kvar linije",
    degraded: "Degradirano",
    unavailable: "Nedostupno",
    hours: "h",
    days: "d",
    minutes: "min",
    rpm: "o/min",
    disk: "Disk",
    no_box: "Nije pronađen nijedan internet ruter. Da li je instalirana podržana integracija (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor)?",
    unknown_box: "Internet ruter nije pronađen",
    zoom_in: "Prikaži celu karticu",
    zoom_out: "Nazad na kompaktni prikaz",
    box: "Internet ruter (uređaj integracije)",
    title: "Naslov (opciono, podrazumevano je model rutera)",
    model: "Model rutera (slika i podrazumevani naslov)",
    model_auto: "Automatski",
    show_image: "Prikaži sliku rutera",
    show_title: "Prikaži naslov",
    show_subtitle: "Prikaži podnaslov",
    admin: "Otvori administratorski interfejs rutera",
    admin_url: "Administratorska adresa rutera (opciono, otvara se klikom na sliku)",
    show_logo: "Prikaži logo operatera",
    illustration: "Ilustrovano zaglavlje (internet scena)",
    illustration_theme: "Tema ilustracije",
    theme_auto: "Automatski (prati temu)",
    theme_day: "Dan",
    theme_night: "Noć",
    show_network: "Prikaži mrežu",
    show_history: "Prikaži istoriju protoka za 24 č",
    show_system: "Prikaži sistem (temperature, ventilatori)",
    show_storage: "Prikaži skladište",
    show_services: "Prikaži usluge (Wi-Fi, pozivi, uređaji)",
    show_speedtest: "Prikaži poslednji test brzine (Speedtest.net)",
    speedtest: "Test brzine",
    entities: "Senzori po vašem izboru",
    ent_rate_down: "Brzina preuzimanja rutera",
    ent_rate_up: "Brzina slanja rutera",
    ent_download: "Test brzine: preuzimanje",
    ent_upload: "Test brzine: slanje",
    ent_ping: "Test brzine: ping",
    ent_run: "Test brzine: dugme za pokretanje",
    run_speedtest: "Pokreni test brzine",
    speedtest_running: "Test brzine u toku…",
    zoom: "Dugme za detalje",
    zoom_helper: "Dugme u gornjem desnom uglu koje prebacuje mini karticu na pun prikaz i nazad",
    rate_unit: "Jedinica brzine prenosa",
    unit_bytes: "Bajtovi (kB/s, MB/s)",
    unit_bits: "Bitovi (kb/s, Mb/s)",
    language: "Jezik",
    lang_auto: "Automatski",
    temp_warning: "Prag upozorenja temperature (°C)",
    temp_critical: "Kritični prag temperature (°C)",
    disk_warning: "Prag upozorenja skladišta (% zauzeto)",
    disk_critical: "Kritični prag skladišta (% zauzeto)",
    outages: "Prekidi",
    availability: "Dostupnost",
    longest: "Najduži",
    last_outages: "Poslednji prekidi",
    outage_months: "Prekidi · 12 meseci",
    outage_none: "nema",
    outage_long: "duže",
    outage_since: "Prekid od",
    outage_nodata: "nema podataka",
    cause_line: "Veza izgubljena",
    cause_restart: "Ruter ponovo pokrenut",
    cause_fibre: "Optika u prekidu",
    cause_dsl: "Izgubljena DSL sinhronizacija",
    cause_cable: "Kabl u prekidu",
    cause_mobile: "Izgubljen 4G/5G",
    cause_satellite: "Izgubljena satelitska veza",
    cause_update: "Ruter ponovo pokrenut (ažuriranje firmvera)",
    history_kept: "Istorija se čuva",
    ongoing: "U toku",
    no_outage: "Nema prekida ovog meseca",
    no_history: "Još nema istorije",
    show_outages: "Prikaži istoriju prekida",
    outage_entity: "Entitet veze za prekide (opciono)",
    outage_entity_helper: "Njegova istorija pokazuje kada internet nije radio: binarni senzor WAN-a ili povezivosti, praćenje rutera… Prazno: pronalazi se sam",
  },
  it: {
    network: "Rete",
    system: "Sistema",
    storage: "Archiviazione",
    services: "Servizi",
    download: "Download",
    upload: "Upload",
    line_rate: "Velocità di linea",
    uptime: "Tempo di attività",
    firmware: "Firmware",
    devices_short: "Dispositivi",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi attivato",
    wifi_off: "Wi-Fi disattivato",
    on: "Attivato",
    off: "Disattivato",
    mark_read: "Segna le chiamate come lette",
    restart: "Riavvia il modem",
    restart_confirm: "Riavviare il modem adesso? La connessione internet, il telefono e la TV saranno interrotti per qualche minuto.",
    restart_btn: "Riavvia",
    cancel: "Annulla",
    wifi_turn_on: "Attiva il Wi-Fi",
    wifi_turn_off: "Disattiva il Wi-Fi",
    wifi_off_confirm: "Disattivare il Wi-Fi adesso? I dispositivi wireless perderanno la connessione; i dispositivi via cavo non sono interessati.",
    wifi_off_btn: "Disattiva",
    calls: "Chiamate",
    missed: "perse",
    missed_one: "persa",
    temperature: "Temp.",
    used: "usato",
    free: "libero",
    raid_ok: "OK",
    raid_degraded: "Degradato",
    online: "Online",
    offline: "Offline",
    syncing: "Sincronizzazione",
    line_fault: "Guasto di linea",
    degraded: "Degradato",
    unavailable: "Non disponibile",
    hours: "h",
    days: "g",
    minutes: "min",
    rpm: "giri/min",
    disk: "Disco",
    no_box: "Nessun modem internet trovato. È installata un'integrazione compatibile (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor)?",
    unknown_box: "Modem internet non trovato",
    zoom_in: "Mostra la scheda completa",
    zoom_out: "Torna alla vista compatta",
    box: "Modem internet (dispositivo dell'integrazione)",
    title: "Titolo (facoltativo, predefinito: modello del modem)",
    model: "Modello del modem (immagine e titolo predefinito)",
    model_auto: "Automatico",
    show_image: "Mostra l'immagine del modem",
    show_title: "Mostra il titolo",
    show_subtitle: "Mostra il sottotitolo",
    admin: "Apri l'interfaccia di amministrazione del modem",
    admin_url: "Indirizzo di amministrazione del modem (facoltativo, aperto al clic sull'immagine)",
    show_logo: "Mostra il logo dell'operatore",
    illustration: "Intestazione illustrata (scena internet)",
    illustration_theme: "Tema dell'illustrazione",
    theme_auto: "Automatico (segue il tema)",
    theme_day: "Giorno",
    theme_night: "Notte",
    show_network: "Mostra la rete",
    show_history: "Mostra lo storico 24 h delle velocità",
    show_system: "Mostra il sistema (temperature, ventole)",
    show_storage: "Mostra l'archiviazione",
    show_services: "Mostra i servizi (Wi-Fi, chiamate, dispositivi)",
    show_speedtest: "Mostra l'ultimo test di velocità (Speedtest.net)",
    speedtest: "Test di velocità",
    entities: "Sensori a scelta",
    ent_rate_down: "Velocità di download del router",
    ent_rate_up: "Velocità di upload del router",
    ent_download: "Test di velocità: download",
    ent_upload: "Test di velocità: upload",
    ent_ping: "Test di velocità: ping",
    ent_run: "Test di velocità: pulsante per avviarlo",
    run_speedtest: "Avvia un test di velocità",
    speedtest_running: "Test di velocità in corso…",
    zoom: "Pulsante dettagli",
    zoom_helper: "Pulsante in alto a destra che mostra la scheda completa al posto della mini scheda, e viceversa",
    rate_unit: "Unità di velocità",
    unit_bytes: "Byte (kB/s, MB/s)",
    unit_bits: "Bit (kb/s, Mb/s)",
    language: "Lingua",
    lang_auto: "Automatica",
    temp_warning: "Soglia di avviso temperatura (°C)",
    temp_critical: "Soglia critica temperatura (°C)",
    disk_warning: "Soglia di avviso archiviazione (% usato)",
    disk_critical: "Soglia critica archiviazione (% usato)",
    outages: "Interruzioni",
    availability: "Disponibilità",
    longest: "La più lunga",
    last_outages: "Ultime interruzioni",
    outage_months: "Interruzioni · 12 mesi",
    outage_none: "nessuna",
    outage_long: "più lunga",
    outage_since: "Interruzione dalle",
    outage_nodata: "nessun dato",
    cause_line: "Connessione persa",
    cause_restart: "Router riavviato",
    cause_fibre: "Fibra interrotta",
    cause_dsl: "Sincronizzazione DSL persa",
    cause_cable: "Cavo interrotto",
    cause_mobile: "4G/5G persa",
    cause_satellite: "Collegamento satellitare perso",
    cause_update: "Modem riavviato (aggiornamento firmware)",
    history_kept: "Cronologia conservata",
    ongoing: "In corso",
    no_outage: "Nessuna interruzione questo mese",
    no_history: "Ancora nessuno storico",
    show_outages: "Mostra lo storico delle interruzioni",
    outage_entity: "Entità di connessione per le interruzioni (facoltativa)",
    outage_entity_helper: "Il suo storico dice quando internet era giù: sensore binario WAN o di connettività, tracker del router… Vuota: trovata da sola",
  },
  nl: {
    network: "Netwerk",
    system: "Systeem",
    storage: "Opslag",
    services: "Diensten",
    download: "Download",
    upload: "Upload",
    line_rate: "Lijnsnelheid",
    uptime: "Uptime",
    firmware: "Firmware",
    devices_short: "Apparaten",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi aan",
    wifi_off: "Wi-Fi uit",
    on: "Aan",
    off: "Uit",
    mark_read: "Oproepen als gelezen markeren",
    restart: "Modem herstarten",
    restart_confirm: "Modem nu herstarten? De internet-, telefoon- en tv-verbinding wordt een paar minuten onderbroken.",
    restart_btn: "Herstarten",
    cancel: "Annuleren",
    wifi_turn_on: "Wi-Fi inschakelen",
    wifi_turn_off: "Wi-Fi uitschakelen",
    wifi_off_confirm: "Wi-Fi nu uitschakelen? Draadloze apparaten verliezen hun verbinding; bekabelde apparaten blijven verbonden.",
    wifi_off_btn: "Uitschakelen",
    calls: "Oproepen",
    missed: "gemist",
    temperature: "Temp.",
    used: "gebruikt",
    free: "vrij",
    raid_ok: "OK",
    raid_degraded: "Gedegradeerd",
    online: "Online",
    offline: "Offline",
    syncing: "Synchroniseren",
    line_fault: "Lijnstoring",
    degraded: "Gedegradeerd",
    unavailable: "Niet beschikbaar",
    hours: "u",
    days: "d",
    minutes: "min",
    rpm: "tpm",
    disk: "Schijf",
    no_box: "Geen internetmodem gevonden. Is er een ondersteunde integratie (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor) geïnstalleerd?",
    unknown_box: "Internetmodem niet gevonden",
    zoom_in: "Volledige kaart tonen",
    zoom_out: "Terug naar de compacte weergave",
    box: "Internetmodem (apparaat van de integratie)",
    title: "Titel (optioneel, standaard het model van de modem)",
    model: "Model van de modem (afbeelding en standaardtitel)",
    model_auto: "Automatisch",
    show_image: "Afbeelding van de modem tonen",
    show_title: "Titel tonen",
    show_subtitle: "Ondertitel tonen",
    admin: "Beheerinterface van de modem openen",
    admin_url: "Beheeradres van de modem (optioneel, geopend bij klikken op de afbeelding)",
    show_logo: "Logo van de provider tonen",
    illustration: "Geïllustreerde koptekst (internetscène)",
    illustration_theme: "Thema van de illustratie",
    theme_auto: "Automatisch (volgt het thema)",
    theme_day: "Dag",
    theme_night: "Nacht",
    show_network: "Netwerk tonen",
    show_history: "24-uursgeschiedenis van de snelheden weergeven",
    show_system: "Systeem tonen (temperaturen, ventilatoren)",
    show_storage: "Opslag tonen",
    show_services: "Diensten tonen (Wi-Fi, oproepen, apparaten)",
    show_speedtest: "Laatste snelheidstest tonen (Speedtest.net)",
    speedtest: "Snelheidstest",
    entities: "Sensoren naar keuze",
    ent_rate_down: "Downloadsnelheid van de router",
    ent_rate_up: "Uploadsnelheid van de router",
    ent_download: "Snelheidstest: download",
    ent_upload: "Snelheidstest: upload",
    ent_ping: "Snelheidstest: ping",
    ent_run: "Snelheidstest: knop om hem te starten",
    run_speedtest: "Snelheidstest starten",
    speedtest_running: "Snelheidstest bezig…",
    zoom: "Detailknop",
    zoom_helper: "Knop rechtsboven die de volledige kaart toont in plaats van de minikaart, en terug",
    rate_unit: "Eenheid van snelheid",
    unit_bytes: "Bytes (kB/s, MB/s)",
    unit_bits: "Bits (kb/s, Mb/s)",
    language: "Taal",
    lang_auto: "Automatisch",
    temp_warning: "Waarschuwingsdrempel temperatuur (°C)",
    temp_critical: "Kritieke drempel temperatuur (°C)",
    disk_warning: "Waarschuwingsdrempel opslag (% gebruikt)",
    disk_critical: "Kritieke drempel opslag (% gebruikt)",
    outages: "Storingen",
    availability: "Beschikbaarheid",
    longest: "Langste",
    last_outages: "Laatste storingen",
    outage_months: "Storingstijd · 12 maanden",
    outage_none: "geen",
    outage_long: "langer",
    outage_since: "Storing sinds",
    outage_nodata: "geen gegevens",
    cause_line: "Verbinding verbroken",
    cause_restart: "Box herstart",
    cause_fibre: "Glasvezel uitgevallen",
    cause_dsl: "DSL-synchronisatie verloren",
    cause_cable: "Kabel uitgevallen",
    cause_mobile: "4G/5G verloren",
    cause_satellite: "Satellietverbinding verloren",
    cause_update: "Modem herstart (firmware-update)",
    history_kept: "Geschiedenis bewaard:",
    ongoing: "Bezig",
    no_outage: "Geen storing deze maand",
    no_history: "Nog geen geschiedenis",
    show_outages: "Storingsgeschiedenis tonen",
    outage_entity: "Verbindingsentiteit voor de storingen (optioneel)",
    outage_entity_helper: "De geschiedenis ervan toont wanneer internet uitviel: WAN- of connectiviteitssensor, routertracker… Leeg: vanzelf gevonden",
  },
  pt: {
    network: "Rede",
    system: "Sistema",
    storage: "Armazenamento",
    services: "Serviços",
    download: "Transferência",
    upload: "Envio",
    line_rate: "Velocidade da linha",
    uptime: "Tempo ligado",
    firmware: "Firmware",
    devices_short: "Dispositivos",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi ligado",
    wifi_off: "Wi-Fi desligado",
    on: "Ligado",
    off: "Desligado",
    mark_read: "Marcar as chamadas como lidas",
    restart: "Reiniciar o router",
    restart_confirm: "Reiniciar o router agora? A ligação à internet, ao telefone e à TV será interrompida durante alguns minutos.",
    restart_btn: "Reiniciar",
    cancel: "Cancelar",
    wifi_turn_on: "Ligar o Wi-Fi",
    wifi_turn_off: "Desligar o Wi-Fi",
    wifi_off_confirm: "Desligar o Wi-Fi agora? Os dispositivos sem fios perderão a ligação; os dispositivos com cabo não são afetados.",
    wifi_off_btn: "Desligar",
    calls: "Chamadas",
    missed: "perdidas",
    missed_one: "perdida",
    temperature: "Temp.",
    used: "usado",
    free: "livre",
    raid_ok: "OK",
    raid_degraded: "Degradado",
    online: "Online",
    offline: "Offline",
    syncing: "A sincronizar",
    line_fault: "Falha de linha",
    degraded: "Degradado",
    unavailable: "Indisponível",
    hours: "h",
    days: "d",
    minutes: "min",
    rpm: "rpm",
    disk: "Disco",
    no_box: "Nenhum router de internet encontrado. Está instalada uma integração compatível (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor)?",
    unknown_box: "Router de internet não encontrado",
    zoom_in: "Mostrar o cartão completo",
    zoom_out: "Voltar à vista compacta",
    box: "Router de internet (dispositivo da integração)",
    title: "Título (opcional, por predefinição o modelo do router)",
    model: "Modelo do router (imagem e título predefinido)",
    model_auto: "Automático",
    show_image: "Mostrar a imagem do router",
    show_title: "Mostrar o título",
    show_subtitle: "Mostrar o subtítulo",
    admin: "Abrir a interface de administração do router",
    admin_url: "Endereço de administração do router (opcional, aberto ao clicar na imagem)",
    show_logo: "Mostrar o logótipo do operador",
    illustration: "Cabeçalho ilustrado (cena de internet)",
    illustration_theme: "Tema da ilustração",
    theme_auto: "Automático (segue o tema)",
    theme_day: "Dia",
    theme_night: "Noite",
    show_network: "Mostrar a rede",
    show_history: "Mostrar o histórico de 24 h dos débitos",
    show_system: "Mostrar o sistema (temperaturas, ventoinhas)",
    show_storage: "Mostrar o armazenamento",
    show_services: "Mostrar os serviços (Wi-Fi, chamadas, dispositivos)",
    show_speedtest: "Mostrar o último teste de velocidade (Speedtest.net)",
    speedtest: "Teste de velocidade",
    entities: "Sensores à sua escolha",
    ent_rate_down: "Velocidade de download do router",
    ent_rate_up: "Velocidade de upload do router",
    ent_download: "Teste de velocidade: download",
    ent_upload: "Teste de velocidade: upload",
    ent_ping: "Teste de velocidade: ping",
    ent_run: "Teste de velocidade: botão para o iniciar",
    run_speedtest: "Iniciar um teste de velocidade",
    speedtest_running: "Teste de velocidade em curso…",
    zoom: "Botão de detalhe",
    zoom_helper: "Botão no canto superior direito que mostra o cartão completo em vez do minicartão, e vice-versa",
    rate_unit: "Unidade de velocidade",
    unit_bytes: "Bytes (kB/s, MB/s)",
    unit_bits: "Bits (kb/s, Mb/s)",
    language: "Idioma",
    lang_auto: "Automático",
    temp_warning: "Limiar de aviso de temperatura (°C)",
    temp_critical: "Limiar crítico de temperatura (°C)",
    disk_warning: "Limiar de aviso de armazenamento (% usado)",
    disk_critical: "Limiar crítico de armazenamento (% usado)",
    outages: "Falhas",
    availability: "Disponibilidade",
    longest: "A mais longa",
    last_outages: "Últimas falhas",
    outage_months: "Falhas · 12 meses",
    outage_none: "nenhuma",
    outage_long: "mais longa",
    outage_since: "Falha desde",
    outage_nodata: "sem dados",
    cause_line: "Ligação perdida",
    cause_restart: "Router reiniciado",
    cause_fibre: "Fibra em baixo",
    cause_dsl: "Sincronização DSL perdida",
    cause_cable: "Cabo em baixo",
    cause_mobile: "4G/5G perdida",
    cause_satellite: "Ligação por satélite perdida",
    cause_update: "Router reiniciado (atualização de firmware)",
    history_kept: "Histórico mantido",
    ongoing: "Em curso",
    no_outage: "Nenhuma falha este mês",
    no_history: "Ainda sem histórico",
    show_outages: "Mostrar o histórico de falhas",
    outage_entity: "Entidade de ligação para as falhas (opcional)",
    outage_entity_helper: "O seu histórico diz quando a internet esteve em baixo: sensor binário WAN ou de conectividade, rastreador do router… Vazia: encontrada sozinha",
  },
  pl: {
    network: "Sieć",
    system: "System",
    storage: "Pamięć masowa",
    services: "Usługi",
    download: "Pobieranie",
    upload: "Wysyłanie",
    line_rate: "Prędkość linii",
    uptime: "Czas pracy",
    firmware: "Firmware",
    devices_short: "Urządzenia",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi włączone",
    wifi_off: "Wi-Fi wyłączone",
    on: "Włączone",
    off: "Wyłączone",
    mark_read: "Oznacz połączenia jako odczytane",
    restart: "Uruchom ponownie router",
    restart_confirm: "Uruchomić teraz ponownie router? Połączenie z internetem, telefon i telewizja zostaną przerwane na kilka minut.",
    restart_btn: "Uruchom ponownie",
    cancel: "Anuluj",
    wifi_turn_on: "Włącz Wi-Fi",
    wifi_turn_off: "Wyłącz Wi-Fi",
    wifi_off_confirm: "Wyłączyć teraz Wi-Fi? Urządzenia bezprzewodowe stracą połączenie; urządzenia przewodowe nie zostaną odłączone.",
    wifi_off_btn: "Wyłącz",
    calls: "Połączenia",
    missed: "nieodebrane",
    missed_one: "nieodebrane",
    missed_few: "nieodebrane",
    missed_many: "nieodebranych",
    temperature: "Temp.",
    used: "zajęte",
    free: "wolne",
    raid_ok: "OK",
    raid_degraded: "Zdegradowany",
    online: "Online",
    offline: "Offline",
    syncing: "Synchronizacja",
    line_fault: "Awaria linii",
    degraded: "Pogorszone",
    unavailable: "Niedostępne",
    hours: "h",
    days: "d",
    minutes: "min",
    rpm: "obr./min",
    disk: "Dysk",
    no_box: "Nie znaleziono routera internetowego. Czy zainstalowano obsługiwaną integrację (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor)?",
    unknown_box: "Nie znaleziono routera internetowego",
    zoom_in: "Pokaż pełną kartę",
    zoom_out: "Wróć do widoku kompaktowego",
    box: "Router internetowy (urządzenie integracji)",
    title: "Tytuł (opcjonalny, domyślnie model routera)",
    model: "Model routera (obraz i domyślny tytuł)",
    model_auto: "Automatycznie",
    show_image: "Pokaż obraz routera",
    show_title: "Pokaż tytuł",
    show_subtitle: "Pokaż podtytuł",
    admin: "Otwórz interfejs administracyjny routera",
    admin_url: "Adres panelu administracyjnego routera (opcjonalny, otwierany po kliknięciu obrazu)",
    show_logo: "Pokaż logo operatora",
    illustration: "Ilustrowany nagłówek (scena internetu)",
    illustration_theme: "Motyw ilustracji",
    theme_auto: "Automatycznie (według motywu)",
    theme_day: "Dzień",
    theme_night: "Noc",
    show_network: "Pokaż sieć",
    show_history: "Pokaż historię przepustowości z 24 h",
    show_system: "Pokaż system (temperatury, wentylatory)",
    show_storage: "Pokaż pamięć masową",
    show_services: "Pokaż usługi (Wi-Fi, połączenia, urządzenia)",
    show_speedtest: "Pokaż ostatni test prędkości (Speedtest.net)",
    speedtest: "Test prędkości",
    entities: "Wybrane czujniki",
    ent_rate_down: "Prędkość pobierania routera",
    ent_rate_up: "Prędkość wysyłania routera",
    ent_download: "Test prędkości: pobieranie",
    ent_upload: "Test prędkości: wysyłanie",
    ent_ping: "Test prędkości: ping",
    ent_run: "Test prędkości: przycisk do uruchomienia",
    run_speedtest: "Uruchom test prędkości",
    speedtest_running: "Trwa test prędkości…",
    zoom: "Przycisk szczegółów",
    zoom_helper: "Przycisk w prawym górnym rogu, który pokazuje pełną kartę zamiast minikarty, i z powrotem",
    rate_unit: "Jednostka prędkości",
    unit_bytes: "Bajty (kB/s, MB/s)",
    unit_bits: "Bity (kb/s, Mb/s)",
    language: "Język",
    lang_auto: "Automatycznie",
    temp_warning: "Próg ostrzeżenia temperatury (°C)",
    temp_critical: "Próg krytyczny temperatury (°C)",
    disk_warning: "Próg ostrzeżenia pamięci (% zajęte)",
    disk_critical: "Próg krytyczny pamięci (% zajęte)",
    outages: "Awarie",
    availability: "Dostępność",
    longest: "Najdłuższa",
    last_outages: "Ostatnie awarie",
    outage_months: "Przerwy · 12 miesięcy",
    outage_none: "brak",
    outage_long: "dłuższa",
    outage_since: "Awaria od",
    outage_nodata: "brak danych",
    cause_line: "Utracono połączenie",
    cause_restart: "Ponowne uruchomienie",
    cause_fibre: "Światłowód nie działa",
    cause_dsl: "Utracono synchronizację DSL",
    cause_cable: "Kabel nie działa",
    cause_mobile: "Utracono 4G/5G",
    cause_satellite: "Utracono łącze satelitarne",
    cause_update: "Ponowne uruchomienie (aktualizacja oprogramowania)",
    history_kept: "Historia przechowywana:",
    ongoing: "Trwa",
    no_outage: "Brak awarii w tym miesiącu",
    no_history: "Brak historii",
    show_outages: "Pokaż historię awarii",
    outage_entity: "Encja połączenia dla awarii (opcjonalnie)",
    outage_entity_helper: "Jej historia mówi, kiedy nie było internetu: czujnik binarny WAN lub łączności, tracker routera… Pusta: znajdowana sama",
  },
  ro: {
    network: "Rețea",
    system: "Sistem",
    storage: "Stocare",
    services: "Servicii",
    download: "Descărcare",
    upload: "Încărcare",
    line_rate: "Viteză linie",
    uptime: "Funcționează de",
    firmware: "Firmware",
    devices_short: "Dispozitive",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi pornit",
    wifi_off: "Wi-Fi oprit",
    on: "Pornit",
    off: "Oprit",
    mark_read: "Marchează apelurile ca citite",
    restart: "Repornește routerul",
    restart_confirm: "Reporniți routerul acum? Conexiunea la internet, telefonul și televiziunea vor fi întrerupte câteva minute.",
    restart_btn: "Repornește",
    cancel: "Anulează",
    wifi_turn_on: "Pornește Wi-Fi",
    wifi_turn_off: "Oprește Wi-Fi",
    wifi_off_confirm: "Opriți Wi-Fi acum? Dispozitivele wireless își vor pierde conexiunea; dispozitivele conectate prin cablu nu sunt afectate.",
    wifi_off_btn: "Oprește",
    calls: "Apeluri",
    missed: "pierdute",
    missed_one: "pierdut",
    temperature: "Temp.",
    used: "utilizat",
    free: "liber",
    raid_ok: "OK",
    raid_degraded: "Degradat",
    online: "Online",
    offline: "Offline",
    syncing: "Sincronizare",
    line_fault: "Defect de linie",
    degraded: "Degradat",
    unavailable: "Indisponibil",
    hours: "h",
    days: "z",
    minutes: "min",
    rpm: "rot/min",
    disk: "Disc",
    no_box: "Nu a fost găsit niciun router de internet. Este instalată o integrare compatibilă (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor)?",
    unknown_box: "Routerul de internet nu a fost găsit",
    zoom_in: "Afișează cardul complet",
    zoom_out: "Înapoi la vizualizarea compactă",
    box: "Router de internet (dispozitivul integrării)",
    title: "Titlu (opțional, implicit modelul routerului)",
    model: "Modelul routerului (imagine și titlu implicit)",
    model_auto: "Automat",
    show_image: "Afișează imaginea routerului",
    show_title: "Afișează titlul",
    show_subtitle: "Afișează subtitlul",
    admin: "Deschide interfața de administrare a routerului",
    admin_url: "Adresa de administrare a routerului (opțional, se deschide la clic pe imagine)",
    show_logo: "Afișează sigla operatorului",
    illustration: "Antet ilustrat (scenă internet)",
    illustration_theme: "Tema ilustrației",
    theme_auto: "Automat (urmează tema)",
    theme_day: "Zi",
    theme_night: "Noapte",
    show_network: "Afișează rețeaua",
    show_history: "Afișează istoricul vitezelor pe 24 h",
    show_system: "Afișează sistemul (temperaturi, ventilatoare)",
    show_storage: "Afișează stocarea",
    show_services: "Afișează serviciile (Wi-Fi, apeluri, dispozitive)",
    show_speedtest: "Afișează ultimul test de viteză (Speedtest.net)",
    speedtest: "Test de viteză",
    entities: "Senzori la alegere",
    ent_rate_down: "Viteza de descărcare a routerului",
    ent_rate_up: "Viteza de încărcare a routerului",
    ent_download: "Test de viteză: descărcare",
    ent_upload: "Test de viteză: încărcare",
    ent_ping: "Test de viteză: ping",
    ent_run: "Test de viteză: buton pentru pornire",
    run_speedtest: "Pornește un test de viteză",
    speedtest_running: "Test de viteză în curs…",
    zoom: "Buton de detalii",
    zoom_helper: "Buton din dreapta sus care afișează cardul complet în locul minicardului, și invers",
    rate_unit: "Unitatea vitezei de transfer",
    unit_bytes: "Octeți (kB/s, MB/s)",
    unit_bits: "Biți (kb/s, Mb/s)",
    language: "Limbă",
    lang_auto: "Automată",
    temp_warning: "Prag de avertizare temperatură (°C)",
    temp_critical: "Prag critic temperatură (°C)",
    disk_warning: "Prag de avertizare stocare (% utilizat)",
    disk_critical: "Prag critic stocare (% utilizat)",
    outages: "Întreruperi",
    availability: "Disponibilitate",
    longest: "Cea mai lungă",
    last_outages: "Ultimele întreruperi",
    outage_months: "Întreruperi · 12 luni",
    outage_none: "niciuna",
    outage_long: "mai lungă",
    outage_since: "Întrerupere de la",
    outage_nodata: "fără date",
    cause_line: "Conexiune pierdută",
    cause_restart: "Router repornit",
    cause_fibre: "Fibră căzută",
    cause_dsl: "Sincronizare DSL pierdută",
    cause_cable: "Cablu căzut",
    cause_mobile: "4G/5G pierdut",
    cause_satellite: "Legătură prin satelit pierdută",
    cause_update: "Router repornit (actualizare firmware)",
    history_kept: "Istoric păstrat",
    ongoing: "În curs",
    no_outage: "Nicio întrerupere luna aceasta",
    no_history: "Încă fără istoric",
    show_outages: "Afișează istoricul întreruperilor",
    outage_entity: "Entitate de conexiune pentru întreruperi (opțional)",
    outage_entity_helper: "Istoricul ei arată când internetul a căzut: senzor binar WAN sau de conectivitate, tracker-ul routerului… Gol: găsită singură",
  },
  da: {
    network: "Netværk",
    system: "System",
    storage: "Lager",
    services: "Tjenester",
    download: "Download",
    upload: "Upload",
    line_rate: "Linjehastighed",
    uptime: "Oppetid",
    firmware: "Firmware",
    devices_short: "Enheder",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi til",
    wifi_off: "Wi-Fi fra",
    on: "Til",
    off: "Fra",
    mark_read: "Markér opkald som læst",
    restart: "Genstart routeren",
    restart_confirm: "Vil du genstarte routeren nu? Internet-, telefon- og tv-forbindelsen afbrydes i et par minutter.",
    restart_btn: "Genstart",
    cancel: "Annuller",
    wifi_turn_on: "Slå Wi-Fi til",
    wifi_turn_off: "Slå Wi-Fi fra",
    wifi_off_confirm: "Vil du slå Wi-Fi fra nu? Trådløse enheder mister forbindelsen; enheder med kabel påvirkes ikke.",
    wifi_off_btn: "Slå fra",
    calls: "Opkald",
    missed: "ubesvarede",
    missed_one: "ubesvaret",
    temperature: "Temp.",
    used: "brugt",
    free: "ledig",
    raid_ok: "OK",
    raid_degraded: "Forringet",
    online: "Online",
    offline: "Offline",
    syncing: "Synkroniserer",
    line_fault: "Linjefejl",
    degraded: "Forringet",
    unavailable: "Utilgængelig",
    hours: "t",
    days: "d",
    minutes: "min",
    rpm: "o/min",
    disk: "Disk",
    no_box: "Der blev ikke fundet nogen internetrouter. Er en understøttet integration (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor) installeret?",
    unknown_box: "Internetrouteren blev ikke fundet",
    zoom_in: "Vis hele kortet",
    zoom_out: "Tilbage til kompakt visning",
    box: "Internetrouter (integrationens enhed)",
    title: "Titel (valgfri, som standard routerens model)",
    model: "Routermodel (billede og standardtitel)",
    model_auto: "Automatisk",
    show_image: "Vis billede af routeren",
    show_title: "Vis titel",
    show_subtitle: "Vis undertitel",
    admin: "Åbn routerens administrationsside",
    admin_url: "Routerens administrationsadresse (valgfri, åbnes ved klik på billedet)",
    show_logo: "Vis operatørens logo",
    illustration: "Illustreret overskrift (internetscene)",
    illustration_theme: "Illustrationens tema",
    theme_auto: "Automatisk (følger temaet)",
    theme_day: "Dag",
    theme_night: "Nat",
    show_network: "Vis netværk",
    show_history: "Vis 24-timers historik for hastigheder",
    show_system: "Vis system (temperaturer, blæsere)",
    show_storage: "Vis lager",
    show_services: "Vis tjenester (Wi-Fi, opkald, enheder)",
    show_speedtest: "Vis den seneste hastighedstest (Speedtest.net)",
    speedtest: "Hastighedstest",
    entities: "Sensorer efter eget valg",
    ent_rate_down: "Routerens downloadhastighed",
    ent_rate_up: "Routerens uploadhastighed",
    ent_download: "Hastighedstest: download",
    ent_upload: "Hastighedstest: upload",
    ent_ping: "Hastighedstest: ping",
    ent_run: "Hastighedstest: knap til at starte den",
    run_speedtest: "Start en hastighedstest",
    speedtest_running: "Hastighedstest kører…",
    zoom: "Detaljeknap",
    zoom_helper: "Knap øverst til højre, der viser hele kortet i stedet for minikortet og tilbage igen",
    rate_unit: "Enhed for hastighed",
    unit_bytes: "Bytes (kB/s, MB/s)",
    unit_bits: "Bits (kb/s, Mb/s)",
    language: "Sprog",
    lang_auto: "Automatisk",
    temp_warning: "Advarselsgrænse for temperatur (°C)",
    temp_critical: "Kritisk grænse for temperatur (°C)",
    disk_warning: "Advarselsgrænse for lager (% brugt)",
    disk_critical: "Kritisk grænse for lager (% brugt)",
    outages: "Udfald",
    availability: "Tilgængelighed",
    longest: "Længste",
    last_outages: "Seneste udfald",
    outage_months: "Nedetid · 12 måneder",
    outage_none: "ingen",
    outage_long: "længere",
    outage_since: "Afbrydelse siden",
    outage_nodata: "ingen data",
    cause_line: "Forbindelse mistet",
    cause_restart: "Boks genstartet",
    cause_fibre: "Fiber nede",
    cause_dsl: "DSL-synkronisering tabt",
    cause_cable: "Kabel nede",
    cause_mobile: "4G/5G tabt",
    cause_satellite: "Satellitforbindelse tabt",
    cause_update: "Router genstartet (firmwareopdatering)",
    history_kept: "Historik gemmes i",
    ongoing: "I gang",
    no_outage: "Intet udfald denne måned",
    no_history: "Ingen historik endnu",
    show_outages: "Vis udfaldshistorikken",
    outage_entity: "Forbindelsesentitet for udfald (valgfri)",
    outage_entity_helper: "Dens historik viser, hvornår internettet var nede: WAN- eller forbindelsessensor, routerens tracker… Tom: findes automatisk",
  },
  sv: {
    network: "Nätverk",
    system: "System",
    storage: "Lagring",
    services: "Tjänster",
    download: "Nedladdning",
    upload: "Uppladdning",
    line_rate: "Linjehastighet",
    uptime: "Drifttid",
    firmware: "Firmware",
    devices_short: "Enheter",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi på",
    wifi_off: "Wi-Fi av",
    on: "På",
    off: "Av",
    mark_read: "Markera samtal som lästa",
    restart: "Starta om routern",
    restart_confirm: "Vill du starta om routern nu? Internet-, telefon- och tv-anslutningen bryts i några minuter.",
    restart_btn: "Starta om",
    cancel: "Avbryt",
    wifi_turn_on: "Slå på Wi-Fi",
    wifi_turn_off: "Stäng av Wi-Fi",
    wifi_off_confirm: "Vill du stänga av Wi-Fi nu? Trådlösa enheter tappar anslutningen; enheter med kabel påverkas inte.",
    wifi_off_btn: "Stäng av",
    calls: "Samtal",
    missed: "missade",
    missed_one: "missat",
    temperature: "Temp.",
    used: "använt",
    free: "ledigt",
    raid_ok: "OK",
    raid_degraded: "Försämrad",
    online: "Online",
    offline: "Offline",
    syncing: "Synkroniserar",
    line_fault: "Linjefel",
    degraded: "Försämrad",
    unavailable: "Ej tillgänglig",
    hours: "h",
    days: "d",
    minutes: "min",
    rpm: "v/min",
    disk: "Disk",
    no_box: "Ingen internetrouter hittades. Är en integration som stöds (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor) installerad?",
    unknown_box: "Internetroutern hittades inte",
    zoom_in: "Visa hela kortet",
    zoom_out: "Tillbaka till kompakt vy",
    box: "Internetrouter (integrationens enhet)",
    title: "Titel (valfri, routerns modell som standard)",
    model: "Routermodell (bild och standardtitel)",
    model_auto: "Automatisk",
    show_image: "Visa bild på routern",
    show_title: "Visa rubrik",
    show_subtitle: "Visa underrubrik",
    admin: "Öppna routerns administrationsgränssnitt",
    admin_url: "Routerns administrationsadress (valfri, öppnas vid klick på bilden)",
    show_logo: "Visa operatörens logotyp",
    illustration: "Illustrerad rubrik (internetscen)",
    illustration_theme: "Illustrationens tema",
    theme_auto: "Automatiskt (följer temat)",
    theme_day: "Dag",
    theme_night: "Natt",
    show_network: "Visa nätverk",
    show_history: "Visa 24 h-historik för hastigheter",
    show_system: "Visa system (temperaturer, fläktar)",
    show_storage: "Visa lagring",
    show_services: "Visa tjänster (Wi-Fi, samtal, enheter)",
    show_speedtest: "Visa det senaste hastighetstestet (Speedtest.net)",
    speedtest: "Hastighetstest",
    entities: "Valfria sensorer",
    ent_rate_down: "Routerns nedladdningshastighet",
    ent_rate_up: "Routerns uppladdningshastighet",
    ent_download: "Hastighetstest: nedladdning",
    ent_upload: "Hastighetstest: uppladdning",
    ent_ping: "Hastighetstest: ping",
    ent_run: "Hastighetstest: knapp för att starta det",
    run_speedtest: "Starta ett hastighetstest",
    speedtest_running: "Hastighetstest pågår…",
    zoom: "Detaljknapp",
    zoom_helper: "Knapp uppe till höger som visar hela kortet i stället för minikortet, och tillbaka",
    rate_unit: "Enhet för hastighet",
    unit_bytes: "Byte (kB/s, MB/s)",
    unit_bits: "Bitar (kb/s, Mb/s)",
    language: "Språk",
    lang_auto: "Automatiskt",
    temp_warning: "Varningsgräns för temperatur (°C)",
    temp_critical: "Kritisk gräns för temperatur (°C)",
    disk_warning: "Varningsgräns för lagring (% använt)",
    disk_critical: "Kritisk gräns för lagring (% använt)",
    outages: "Avbrott",
    availability: "Tillgänglighet",
    longest: "Längsta",
    last_outages: "Senaste avbrott",
    outage_months: "Avbrottstid · 12 månader",
    outage_none: "inga",
    outage_long: "längre",
    outage_since: "Avbrott sedan",
    outage_nodata: "inga data",
    cause_line: "Anslutning förlorad",
    cause_restart: "Boxen omstartad",
    cause_fibre: "Fiber nere",
    cause_dsl: "DSL-synk förlorad",
    cause_cable: "Kabel nere",
    cause_mobile: "4G/5G förlorad",
    cause_satellite: "Satellitlänk förlorad",
    cause_update: "Router omstartad (firmwareuppdatering)",
    history_kept: "Historik sparas i",
    ongoing: "Pågår",
    no_outage: "Inga avbrott denna månad",
    no_history: "Ingen historik ännu",
    show_outages: "Visa avbrottshistoriken",
    outage_entity: "Anslutningsentitet för avbrott (valfri)",
    outage_entity_helper: "Dess historik visar när internet låg nere: WAN- eller anslutningssensor, routerns spårare… Tom: hittas automatiskt",
  },
  bg: {
    network: "Мрежа",
    system: "Система",
    storage: "Хранилище",
    services: "Услуги",
    download: "Изтегляне",
    upload: "Качване",
    line_rate: "Скорост на линията",
    uptime: "Време на работа",
    firmware: "Фърмуер",
    devices_short: "Устройства",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi включен",
    wifi_off: "Wi-Fi изключен",
    on: "Включено",
    off: "Изключено",
    mark_read: "Маркиране на обажданията като прочетени",
    restart: "Рестартиране на рутера",
    restart_confirm: "Да се рестартира ли рутерът сега? Връзката с интернет, телефонът и телевизията ще бъдат прекъснати за няколко минути.",
    restart_btn: "Рестартиране",
    cancel: "Отказ",
    wifi_turn_on: "Включване на Wi-Fi",
    wifi_turn_off: "Изключване на Wi-Fi",
    wifi_off_confirm: "Да се изключи ли Wi-Fi сега? Безжичните устройства ще загубят връзката си; устройствата с кабел не са засегнати.",
    wifi_off_btn: "Изключване",
    calls: "Разговори",
    missed: "пропуснати",
    missed_one: "пропуснато",
    temperature: "Темп.",
    used: "заето",
    free: "свободно",
    raid_ok: "Наред",
    raid_degraded: "Влошен",
    online: "На линия",
    offline: "Извън линия",
    syncing: "Синхронизиране",
    line_fault: "Повреда на линията",
    degraded: "Влошено",
    unavailable: "Недостъпно",
    hours: "ч",
    days: "д",
    minutes: "мин",
    rpm: "об/мин",
    disk: "Диск",
    no_box: "Не е намерен интернет рутер. Инсталирана ли е поддържана интеграция (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor)?",
    unknown_box: "Интернет рутерът не е намерен",
    zoom_in: "Показване на пълната карта",
    zoom_out: "Обратно към компактния изглед",
    box: "Интернет рутер (устройство на интеграцията)",
    title: "Заглавие (по избор, по подразбиране моделът на рутера)",
    model: "Модел на рутера (изображение и заглавие по подразбиране)",
    model_auto: "Автоматично",
    show_image: "Показване на изображение на рутера",
    show_title: "Показване на заглавието",
    show_subtitle: "Показване на подзаглавието",
    admin: "Отваряне на администраторския интерфейс на рутера",
    admin_url: "Администраторски адрес на рутера (по избор, отваря се при щракване върху изображението)",
    show_logo: "Показване на логото на оператора",
    illustration: "Илюстрирана заглавна част (интернет сцена)",
    illustration_theme: "Тема на илюстрацията",
    theme_auto: "Автоматично (следва темата)",
    theme_day: "Ден",
    theme_night: "Нощ",
    show_network: "Показване на мрежата",
    show_history: "Показване на 24-часовата история на скоростите",
    show_system: "Показване на системата (температури, вентилатори)",
    show_storage: "Показване на хранилището",
    show_services: "Показване на услугите (Wi-Fi, обаждания, устройства)",
    show_speedtest: "Показване на последния тест на скоростта (Speedtest.net)",
    speedtest: "Тест на скоростта",
    entities: "Сензори по ваш избор",
    ent_rate_down: "Скорост на изтегляне на рутера",
    ent_rate_up: "Скорост на качване на рутера",
    ent_download: "Тест на скоростта: изтегляне",
    ent_upload: "Тест на скоростта: качване",
    ent_ping: "Тест на скоростта: пинг",
    ent_run: "Тест на скоростта: бутон за стартиране",
    run_speedtest: "Стартиране на тест на скоростта",
    speedtest_running: "Тестът на скоростта тече…",
    zoom: "Бутон за подробности",
    zoom_helper: "Бутон горе вдясно, който показва пълната карта вместо мини картата и обратно",
    rate_unit: "Мерна единица за скорост",
    unit_bytes: "Байтове (kB/s, MB/s)",
    unit_bits: "Битове (kb/s, Mb/s)",
    language: "Език",
    lang_auto: "Автоматично",
    temp_warning: "Праг за предупреждение за температура (°C)",
    temp_critical: "Критичен праг за температура (°C)",
    disk_warning: "Праг за предупреждение за хранилище (% заето)",
    disk_critical: "Критичен праг за хранилище (% заето)",
    outages: "Прекъсвания",
    availability: "Наличност",
    longest: "Най-дълго",
    last_outages: "Последни прекъсвания",
    outage_months: "Прекъсвания · 12 месеца",
    outage_none: "няма",
    outage_long: "по-дълго",
    outage_since: "Прекъсване от",
    outage_nodata: "няма данни",
    cause_line: "Връзката е загубена",
    cause_restart: "Рутерът е рестартиран",
    cause_fibre: "Оптиката е прекъсната",
    cause_dsl: "Загубена DSL синхронизация",
    cause_cable: "Кабелът е прекъснат",
    cause_mobile: "Загубена 4G/5G връзка",
    cause_satellite: "Загубена сателитна връзка",
    cause_update: "Рутерът е рестартиран (обновяване на фърмуера)",
    history_kept: "История се пази",
    ongoing: "В момента",
    no_outage: "Няма прекъсване този месец",
    no_history: "Все още няма история",
    show_outages: "Показване на историята на прекъсванията",
    outage_entity: "Обект на връзката за прекъсванията (по избор)",
    outage_entity_helper: "Историята му показва кога интернет е спирал: двоичен сензор за WAN или свързаност, тракер на рутера… Празно: намира се сам",
  },
  ru: {
    network: "Сеть",
    system: "Система",
    storage: "Хранилище",
    services: "Сервисы",
    download: "Приём",
    upload: "Передача",
    line_rate: "Скорость линии",
    uptime: "Время работы",
    firmware: "Прошивка",
    devices_short: "Устройства",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi включён",
    wifi_off: "Wi-Fi выключен",
    on: "Включено",
    off: "Выключено",
    mark_read: "Отметить звонки как просмотренные",
    restart: "Перезагрузить роутер",
    restart_confirm: "Перезагрузить роутер сейчас? Интернет, телефон и ТВ будут недоступны несколько минут.",
    restart_btn: "Перезагрузить",
    cancel: "Отмена",
    wifi_turn_on: "Включить Wi-Fi",
    wifi_turn_off: "Выключить Wi-Fi",
    wifi_off_confirm: "Выключить Wi-Fi сейчас? Беспроводные устройства потеряют соединение; устройства, подключённые кабелем, не затронуты.",
    wifi_off_btn: "Выключить",
    calls: "Звонки",
    missed: "непринятых",
    missed_one: "непринятый",
    temperature: "Темп.",
    used: "занято",
    free: "свободно",
    raid_ok: "Норма",
    raid_degraded: "Деградирован",
    online: "В сети",
    offline: "Не в сети",
    syncing: "Синхронизация",
    line_fault: "Неисправность линии",
    degraded: "Ухудшено",
    unavailable: "Недоступно",
    hours: "ч",
    days: "д",
    minutes: "мин",
    rpm: "об/мин",
    disk: "Диск",
    no_box: "Интернет-роутер не найден. Установлена ли поддерживаемая интеграция (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor)?",
    unknown_box: "Интернет-роутер не найден",
    zoom_in: "Показать полную карточку",
    zoom_out: "Вернуться к компактному виду",
    box: "Интернет-роутер (устройство интеграции)",
    title: "Заголовок (необязательно, по умолчанию модель роутера)",
    model: "Модель роутера (изображение и заголовок по умолчанию)",
    model_auto: "Автоматически",
    show_image: "Показывать изображение роутера",
    show_title: "Показывать заголовок",
    show_subtitle: "Показывать подзаголовок",
    admin: "Открыть веб-интерфейс роутера",
    admin_url: "Адрес веб-интерфейса роутера (необязательно, открывается по нажатию на изображение)",
    show_logo: "Показывать логотип оператора",
    illustration: "Иллюстрированный заголовок (интернет-сцена)",
    illustration_theme: "Тема иллюстрации",
    theme_auto: "Автоматически (по теме)",
    theme_day: "День",
    theme_night: "Ночь",
    show_network: "Показывать сеть",
    show_history: "Показать историю скоростей за 24 ч",
    show_system: "Показывать систему (температуры, вентиляторы)",
    show_storage: "Показывать хранилище",
    show_services: "Показывать сервисы (Wi-Fi, звонки, устройства)",
    show_speedtest: "Показывать последний тест скорости (Speedtest.net)",
    speedtest: "Тест скорости",
    entities: "Датчики на выбор",
    ent_rate_down: "Скорость загрузки роутера",
    ent_rate_up: "Скорость отдачи роутера",
    ent_download: "Тест скорости: загрузка",
    ent_upload: "Тест скорости: отдача",
    ent_ping: "Тест скорости: пинг",
    ent_run: "Тест скорости: кнопка запуска",
    run_speedtest: "Запустить тест скорости",
    speedtest_running: "Идёт тест скорости…",
    zoom: "Кнопка подробностей",
    zoom_helper: "Кнопка в правом верхнем углу, которая показывает полную карточку вместо мини-карточки и обратно",
    rate_unit: "Единица скорости",
    unit_bytes: "Байты (kB/s, MB/s)",
    unit_bits: "Биты (kb/s, Mb/s)",
    language: "Язык",
    lang_auto: "Автоматически",
    temp_warning: "Порог предупреждения температуры (°C)",
    temp_critical: "Критический порог температуры (°C)",
    disk_warning: "Порог предупреждения хранилища (% занято)",
    disk_critical: "Критический порог хранилища (% занято)",
    outages: "Сбои",
    availability: "Доступность",
    longest: "Самый долгий",
    last_outages: "Последние сбои",
    outage_months: "Простой · 12 месяцев",
    outage_none: "нет",
    outage_long: "дольше",
    outage_since: "Сбой с",
    outage_nodata: "нет данных",
    cause_line: "Связь потеряна",
    cause_restart: "Роутер перезапущен",
    cause_fibre: "Оптика отключена",
    cause_dsl: "Потеряна синхронизация DSL",
    cause_cable: "Кабель отключён",
    cause_mobile: "Потеряна связь 4G/5G",
    cause_satellite: "Потеряна спутниковая связь",
    cause_update: "Роутер перезапущен (обновление прошивки)",
    history_kept: "История хранится",
    ongoing: "Идёт",
    no_outage: "В этом месяце сбоев нет",
    no_history: "Истории пока нет",
    show_outages: "Показывать историю сбоев",
    outage_entity: "Сущность подключения для сбоев (необязательно)",
    outage_entity_helper: "Её история показывает, когда не было интернета: бинарный датчик WAN или связи, трекер роутера… Пусто: находится сама",
  },
  uk: {
    network: "Мережа",
    system: "Система",
    storage: "Сховище",
    services: "Сервіси",
    download: "Прийом",
    upload: "Передача",
    line_rate: "Швидкість лінії",
    uptime: "Час роботи",
    firmware: "Прошивка",
    devices_short: "Пристрої",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi увімкнено",
    wifi_off: "Wi-Fi вимкнено",
    on: "Увімкнено",
    off: "Вимкнено",
    mark_read: "Позначити дзвінки як переглянуті",
    restart: "Перезапустити роутер",
    restart_confirm: "Перезапустити роутер зараз? Інтернет, телефон і ТБ будуть недоступні кілька хвилин.",
    restart_btn: "Перезапуск",
    cancel: "Скасувати",
    wifi_turn_on: "Увімкнути Wi-Fi",
    wifi_turn_off: "Вимкнути Wi-Fi",
    wifi_off_confirm: "Вимкнути Wi-Fi зараз? Бездротові пристрої втратять з'єднання; пристрої, під'єднані кабелем, не постраждають.",
    wifi_off_btn: "Вимкнути",
    calls: "Дзвінки",
    missed: "пропущених",
    missed_one: "пропущений",
    missed_few: "пропущені",
    temperature: "Темп.",
    used: "зайнято",
    free: "вільно",
    raid_ok: "Норма",
    raid_degraded: "Деградований",
    online: "У мережі",
    offline: "Не в мережі",
    syncing: "Синхронізація",
    line_fault: "Несправність лінії",
    degraded: "Погіршено",
    unavailable: "Недоступно",
    hours: "год",
    days: "дн",
    minutes: "хв",
    rpm: "об/хв",
    disk: "Диск",
    no_box: "Інтернет-роутер не знайдено. Чи встановлено підтримувану інтеграцію (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor)?",
    unknown_box: "Інтернет-роутер не знайдено",
    zoom_in: "Показати повну картку",
    zoom_out: "Повернутися до компактного вигляду",
    box: "Інтернет-роутер (пристрій інтеграції)",
    title: "Заголовок (необов’язково, типово модель роутера)",
    model: "Модель роутера (зображення і типовий заголовок)",
    model_auto: "Автоматично",
    show_image: "Показувати зображення роутера",
    show_title: "Показувати заголовок",
    show_subtitle: "Показувати підзаголовок",
    admin: "Відкрити вебінтерфейс роутера",
    admin_url: "Адреса вебінтерфейсу роутера (необов’язково, відкривається натисканням на зображення)",
    show_logo: "Показувати логотип оператора",
    illustration: "Ілюстрований заголовок (інтернет-сцена)",
    illustration_theme: "Тема ілюстрації",
    theme_auto: "Автоматично (за темою)",
    theme_day: "День",
    theme_night: "Ніч",
    show_network: "Показувати мережу",
    show_history: "Показати історію швидкостей за 24 год",
    show_system: "Показувати систему (температури, вентилятори)",
    show_storage: "Показувати сховище",
    show_services: "Показувати сервіси (Wi-Fi, дзвінки, пристрої)",
    show_speedtest: "Показувати останній тест швидкості (Speedtest.net)",
    speedtest: "Тест швидкості",
    entities: "Датчики на вибір",
    ent_rate_down: "Швидкість завантаження роутера",
    ent_rate_up: "Швидкість віддачі роутера",
    ent_download: "Тест швидкості: завантаження",
    ent_upload: "Тест швидкості: віддача",
    ent_ping: "Тест швидкості: пінг",
    ent_run: "Тест швидкості: кнопка запуску",
    run_speedtest: "Запустити тест швидкості",
    speedtest_running: "Триває тест швидкості…",
    zoom: "Кнопка подробиць",
    zoom_helper: "Кнопка у правому верхньому куті, яка показує повну картку замість мінікартки, і навпаки",
    rate_unit: "Одиниця швидкості",
    unit_bytes: "Байти (kB/s, MB/s)",
    unit_bits: "Біти (kb/s, Mb/s)",
    language: "Мова",
    lang_auto: "Автоматично",
    temp_warning: "Поріг попередження температури (°C)",
    temp_critical: "Критичний поріг температури (°C)",
    disk_warning: "Поріг попередження сховища (% зайнято)",
    disk_critical: "Критичний поріг сховища (% зайнято)",
    outages: "Збої",
    availability: "Доступність",
    longest: "Найдовший",
    last_outages: "Останні збої",
    outage_months: "Простій · 12 місяців",
    outage_none: "немає",
    outage_long: "довше",
    outage_since: "Збій з",
    outage_nodata: "немає даних",
    cause_line: "Зв'язок втрачено",
    cause_restart: "Роутер перезапущено",
    cause_fibre: "Оптика відключена",
    cause_dsl: "Втрачено синхронізацію DSL",
    cause_cable: "Кабель відключено",
    cause_mobile: "Втрачено зв’язок 4G/5G",
    cause_satellite: "Втрачено супутниковий зв’язок",
    cause_update: "Роутер перезапущено (оновлення прошивки)",
    history_kept: "Історія зберігається",
    ongoing: "Триває",
    no_outage: "Цього місяця збоїв немає",
    no_history: "Історії поки немає",
    show_outages: "Показувати історію збоїв",
    outage_entity: "Сутність підключення для збоїв (необов'язково)",
    outage_entity_helper: "Її історія показує, коли не було інтернету: бінарний датчик WAN або зв'язку, трекер роутера… Порожньо: знаходиться сама",
  },
  hu: {
    network: "Hálózat",
    system: "Rendszer",
    storage: "Tárhely",
    services: "Szolgáltatások",
    download: "Letöltés",
    upload: "Feltöltés",
    line_rate: "Vonalsebesség",
    uptime: "Üzemidő",
    firmware: "Firmware",
    devices_short: "Eszközök",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi bekapcsolva",
    wifi_off: "Wi-Fi kikapcsolva",
    on: "Be",
    off: "Ki",
    mark_read: "Hívások megjelölése olvasottként",
    restart: "Router újraindítása",
    restart_confirm: "Újraindítja most a routert? Az internet-, telefon- és tévékapcsolat néhány percre megszakad.",
    restart_btn: "Újraindítás",
    cancel: "Mégse",
    wifi_turn_on: "Wi-Fi bekapcsolása",
    wifi_turn_off: "Wi-Fi kikapcsolása",
    wifi_off_confirm: "Kikapcsolja most a Wi-Fit? A vezeték nélküli eszközök elveszítik a kapcsolatot; a vezetékes eszközöket ez nem érinti.",
    wifi_off_btn: "Kikapcsolás",
    calls: "Hívások",
    missed: "nem fogadott",
    temperature: "Hőm.",
    used: "foglalt",
    free: "szabad",
    raid_ok: "OK",
    raid_degraded: "Leromlott",
    online: "Online",
    offline: "Offline",
    syncing: "Szinkronizálás",
    line_fault: "Vonalhiba",
    degraded: "Leromlott",
    unavailable: "Nem elérhető",
    hours: "ó",
    days: "n",
    minutes: "p",
    rpm: "f/perc",
    disk: "Lemez",
    no_box: "Nem található internetes router. Telepítve van egy támogatott integráció (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor)?",
    unknown_box: "Az internetes router nem található",
    zoom_in: "Teljes kártya megjelenítése",
    zoom_out: "Vissza a kompakt nézethez",
    box: "Internetes router (az integráció eszköze)",
    title: "Cím (nem kötelező, alapértelmezés szerint a router típusa)",
    model: "Router típusa (kép és alapértelmezett cím)",
    model_auto: "Automatikus",
    show_image: "A router képének megjelenítése",
    show_title: "Cím megjelenítése",
    show_subtitle: "Alcím megjelenítése",
    admin: "A router felügyeleti felületének megnyitása",
    admin_url: "A router felügyeleti címe (nem kötelező, a képre kattintva nyílik meg)",
    show_logo: "A szolgáltató logójának megjelenítése",
    illustration: "Illusztrált fejléc (internetes jelenet)",
    illustration_theme: "Az illusztráció témája",
    theme_auto: "Automatikus (a témát követi)",
    theme_day: "Nappal",
    theme_night: "Éjszaka",
    show_network: "Hálózat megjelenítése",
    show_history: "Sebességek 24 órás előzményeinek megjelenítése",
    show_system: "Rendszer megjelenítése (hőmérsékletek, ventilátorok)",
    show_storage: "Tárhely megjelenítése",
    show_services: "Szolgáltatások megjelenítése (Wi-Fi, hívások, eszközök)",
    show_speedtest: "Utolsó sebességteszt megjelenítése (Speedtest.net)",
    speedtest: "Sebességteszt",
    entities: "Választott érzékelők",
    ent_rate_down: "A router letöltési sebessége",
    ent_rate_up: "A router feltöltési sebessége",
    ent_download: "Sebességteszt: letöltés",
    ent_upload: "Sebességteszt: feltöltés",
    ent_ping: "Sebességteszt: ping",
    ent_run: "Sebességteszt: indító gomb",
    run_speedtest: "Sebességteszt indítása",
    speedtest_running: "Sebességteszt folyamatban…",
    zoom: "Részletek gomb",
    zoom_helper: "Gomb a jobb felső sarokban, amely a minikártya helyett a teljes kártyát jeleníti meg, és vissza",
    rate_unit: "Sebesség mértékegysége",
    unit_bytes: "Bájt (kB/s, MB/s)",
    unit_bits: "Bit (kb/s, Mb/s)",
    language: "Nyelv",
    lang_auto: "Automatikus",
    temp_warning: "Hőmérséklet figyelmeztetési küszöb (°C)",
    temp_critical: "Hőmérséklet kritikus küszöb (°C)",
    disk_warning: "Tárhely figyelmeztetési küszöb (% foglalt)",
    disk_critical: "Tárhely kritikus küszöb (% foglalt)",
    outages: "Kiesések",
    availability: "Rendelkezésre állás",
    longest: "Leghosszabb",
    last_outages: "Utolsó kiesések",
    outage_months: "Kiesés · 12 hónap",
    outage_none: "nincs",
    outage_long: "hosszabb",
    outage_since: "Kimaradás kezdete:",
    outage_nodata: "nincs adat",
    cause_line: "A kapcsolat megszakadt",
    cause_restart: "A router újraindult",
    cause_fibre: "Optika kiesett",
    cause_dsl: "DSL-szinkron elveszett",
    cause_cable: "Kábel kiesett",
    cause_mobile: "4G/5G elveszett",
    cause_satellite: "Műholdas kapcsolat elveszett",
    cause_update: "Router újraindult (firmware-frissítés)",
    history_kept: "Előzmények megőrzése:",
    ongoing: "Folyamatban",
    no_outage: "Nincs kiesés ebben a hónapban",
    no_history: "Még nincs előzmény",
    show_outages: "Kiesési előzmények megjelenítése",
    outage_entity: "Kapcsolati entitás a kiesésekhez (nem kötelező)",
    outage_entity_helper: "Előzménye mutatja, mikor nem volt internet: WAN- vagy kapcsolati bináris érzékelő, router-követő… Üresen: magától megtalálja",
  },
  sk: {
    network: "Sieť",
    system: "Systém",
    storage: "Úložisko",
    services: "Služby",
    download: "Sťahovanie",
    upload: "Odosielanie",
    line_rate: "Rýchlosť linky",
    uptime: "Doba prevádzky",
    firmware: "Firmvér",
    devices_short: "Zariadenia",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi zapnuté",
    wifi_off: "Wi-Fi vypnuté",
    on: "Zapnuté",
    off: "Vypnuté",
    mark_read: "Označiť hovory ako prečítané",
    restart: "Reštartovať router",
    restart_confirm: "Reštartovať router teraz? Internetové, telefónne a TV pripojenie bude na niekoľko minút prerušené.",
    restart_btn: "Reštartovať",
    cancel: "Zrušiť",
    wifi_turn_on: "Zapnúť Wi-Fi",
    wifi_turn_off: "Vypnúť Wi-Fi",
    wifi_off_confirm: "Vypnúť Wi-Fi teraz? Bezdrôtové zariadenia stratia pripojenie; zariadenia pripojené káblom to neovplyvní.",
    wifi_off_btn: "Vypnúť",
    calls: "Hovory",
    missed: "zmeškaných",
    missed_one: "zmeškaný",
    missed_few: "zmeškané",
    temperature: "Tepl.",
    used: "obsadené",
    free: "voľné",
    raid_ok: "OK",
    raid_degraded: "Degradované",
    online: "Online",
    offline: "Offline",
    syncing: "Synchronizácia",
    line_fault: "Porucha linky",
    degraded: "Degradované",
    unavailable: "Nedostupné",
    hours: "h",
    days: "d",
    minutes: "min",
    rpm: "ot./min",
    disk: "Disk",
    no_box: "Nenašiel sa žiadny internetový router. Je nainštalovaná podporovaná integrácia (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor)?",
    unknown_box: "Internetový router sa nenašiel",
    zoom_in: "Zobraziť celú kartu",
    zoom_out: "Späť na kompaktné zobrazenie",
    box: "Internetový router (zariadenie integrácie)",
    title: "Názov (voliteľný, predvolene model routera)",
    model: "Model routera (obrázok a predvolený názov)",
    model_auto: "Automaticky",
    show_image: "Zobraziť obrázok routera",
    show_title: "Zobraziť názov",
    show_subtitle: "Zobraziť podnázov",
    admin: "Otvoriť administračné rozhranie routera",
    admin_url: "Administračná adresa routera (voliteľná, otvorí sa po kliknutí na obrázok)",
    show_logo: "Zobraziť logo operátora",
    illustration: "Ilustrovaná hlavička (internetová scéna)",
    illustration_theme: "Téma ilustrácie",
    theme_auto: "Automaticky (podľa témy)",
    theme_day: "Deň",
    theme_night: "Noc",
    show_network: "Zobraziť sieť",
    show_history: "Zobraziť 24 h históriu rýchlostí",
    show_system: "Zobraziť systém (teploty, ventilátory)",
    show_storage: "Zobraziť úložisko",
    show_services: "Zobraziť služby (Wi-Fi, hovory, zariadenia)",
    show_speedtest: "Zobraziť posledný test rýchlosti (Speedtest.net)",
    speedtest: "Test rýchlosti",
    entities: "Senzory podľa vlastného výberu",
    ent_rate_down: "Rýchlosť sťahovania routera",
    ent_rate_up: "Rýchlosť odosielania routera",
    ent_download: "Test rýchlosti: sťahovanie",
    ent_upload: "Test rýchlosti: odosielanie",
    ent_ping: "Test rýchlosti: ping",
    ent_run: "Test rýchlosti: tlačidlo na spustenie",
    run_speedtest: "Spustiť test rýchlosti",
    speedtest_running: "Prebieha test rýchlosti…",
    zoom: "Tlačidlo podrobností",
    zoom_helper: "Tlačidlo vpravo hore, ktoré namiesto minikarty zobrazí celú kartu, a naopak",
    rate_unit: "Jednotka rýchlosti",
    unit_bytes: "Bajty (kB/s, MB/s)",
    unit_bits: "Bity (kb/s, Mb/s)",
    language: "Jazyk",
    lang_auto: "Automaticky",
    temp_warning: "Prah varovania teploty (°C)",
    temp_critical: "Kritický prah teploty (°C)",
    disk_warning: "Prah varovania úložiska (% použité)",
    disk_critical: "Kritický prah úložiska (% použité)",
    outages: "Výpadky",
    availability: "Dostupnosť",
    longest: "Najdlhší",
    last_outages: "Posledné výpadky",
    outage_months: "Výpadky · 12 mesiacov",
    outage_none: "žiadny",
    outage_long: "dlhší",
    outage_since: "Výpadok od",
    outage_nodata: "žiadne údaje",
    cause_line: "Pripojenie stratené",
    cause_restart: "Router reštartovaný",
    cause_fibre: "Optika nefunguje",
    cause_dsl: "Strata synchronizácie DSL",
    cause_cable: "Kábel nefunguje",
    cause_mobile: "Strata 4G/5G",
    cause_satellite: "Strata satelitného spojenia",
    cause_update: "Router reštartovaný (aktualizácia firmvéru)",
    history_kept: "História sa uchováva",
    ongoing: "Prebieha",
    no_outage: "Tento mesiac žiadny výpadok",
    no_history: "Zatiaľ bez histórie",
    show_outages: "Zobraziť históriu výpadkov",
    outage_entity: "Entita pripojenia pre výpadky (voliteľné)",
    outage_entity_helper: "Jej história ukazuje, kedy internet nešiel: binárny senzor WAN alebo pripojenia, sledovanie routera… Prázdne: nájde sa sama",
  },
  cs: {
    network: "Síť",
    system: "Systém",
    storage: "Úložiště",
    services: "Služby",
    download: "Stahování",
    upload: "Odesílání",
    line_rate: "Rychlost linky",
    uptime: "Doba provozu",
    firmware: "Firmware",
    devices_short: "Zařízení",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi zapnuto",
    wifi_off: "Wi-Fi vypnuto",
    on: "Zapnuto",
    off: "Vypnuto",
    mark_read: "Označit hovory jako přečtené",
    restart: "Restartovat router",
    restart_confirm: "Restartovat router nyní? Připojení k internetu, telefon a televize budou na několik minut přerušeny.",
    restart_btn: "Restartovat",
    cancel: "Zrušit",
    wifi_turn_on: "Zapnout Wi-Fi",
    wifi_turn_off: "Vypnout Wi-Fi",
    wifi_off_confirm: "Vypnout Wi-Fi nyní? Bezdrátová zařízení ztratí připojení; zařízení připojená kabelem to neovlivní.",
    wifi_off_btn: "Vypnout",
    calls: "Hovory",
    missed: "zmeškaných",
    missed_one: "zmeškaný",
    missed_few: "zmeškané",
    temperature: "Tepl.",
    used: "obsazeno",
    free: "volno",
    raid_ok: "OK",
    raid_degraded: "Degradováno",
    online: "Online",
    offline: "Offline",
    syncing: "Synchronizace",
    line_fault: "Porucha linky",
    degraded: "Degradováno",
    unavailable: "Nedostupné",
    hours: "h",
    days: "d",
    minutes: "min",
    rpm: "ot./min",
    disk: "Disk",
    no_box: "Nebyl nalezen žádný internetový router. Je nainstalována podporovaná integrace (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor)?",
    unknown_box: "Internetový router nebyl nalezen",
    zoom_in: "Zobrazit celou kartu",
    zoom_out: "Zpět na kompaktní zobrazení",
    box: "Internetový router (zařízení integrace)",
    title: "Název (volitelný, výchozí je model routeru)",
    model: "Model routeru (obrázek a výchozí název)",
    model_auto: "Automaticky",
    show_image: "Zobrazit obrázek routeru",
    show_title: "Zobrazit název",
    show_subtitle: "Zobrazit podnázev",
    admin: "Otevřít administrační rozhraní routeru",
    admin_url: "Administrační adresa routeru (volitelná, otevře se kliknutím na obrázek)",
    show_logo: "Zobrazit logo operátora",
    illustration: "Ilustrované záhlaví (internetová scéna)",
    illustration_theme: "Motiv ilustrace",
    theme_auto: "Automaticky (podle motivu)",
    theme_day: "Den",
    theme_night: "Noc",
    show_network: "Zobrazit síť",
    show_history: "Zobrazit 24h historii rychlostí",
    show_system: "Zobrazit systém (teploty, ventilátory)",
    show_storage: "Zobrazit úložiště",
    show_services: "Zobrazit služby (Wi-Fi, hovory, zařízení)",
    show_speedtest: "Zobrazit poslední test rychlosti (Speedtest.net)",
    speedtest: "Test rychlosti",
    entities: "Senzory dle vlastního výběru",
    ent_rate_down: "Rychlost stahování routeru",
    ent_rate_up: "Rychlost odesílání routeru",
    ent_download: "Test rychlosti: stahování",
    ent_upload: "Test rychlosti: odesílání",
    ent_ping: "Test rychlosti: ping",
    ent_run: "Test rychlosti: tlačítko pro spuštění",
    run_speedtest: "Spustit test rychlosti",
    speedtest_running: "Probíhá test rychlosti…",
    zoom: "Tlačítko podrobností",
    zoom_helper: "Tlačítko vpravo nahoře, které místo minikarty zobrazí celou kartu, a zpět",
    rate_unit: "Jednotka rychlosti",
    unit_bytes: "Bajty (kB/s, MB/s)",
    unit_bits: "Bity (kb/s, Mb/s)",
    language: "Jazyk",
    lang_auto: "Automaticky",
    temp_warning: "Práh varování teploty (°C)",
    temp_critical: "Kritický práh teploty (°C)",
    disk_warning: "Práh varování úložiště (% využito)",
    disk_critical: "Kritický práh úložiště (% využito)",
    outages: "Výpadky",
    availability: "Dostupnost",
    longest: "Nejdelší",
    last_outages: "Poslední výpadky",
    outage_months: "Výpadky · 12 měsíců",
    outage_none: "žádný",
    outage_long: "delší",
    outage_since: "Výpadek od",
    outage_nodata: "žádná data",
    cause_line: "Připojení ztraceno",
    cause_restart: "Router restartován",
    cause_fibre: "Optika nefunguje",
    cause_dsl: "Ztráta synchronizace DSL",
    cause_cable: "Kabel nefunguje",
    cause_mobile: "Ztráta 4G/5G",
    cause_satellite: "Ztráta satelitního spojení",
    cause_update: "Router restartován (aktualizace firmwaru)",
    history_kept: "Historie se uchovává",
    ongoing: "Probíhá",
    no_outage: "Tento měsíc žádný výpadek",
    no_history: "Zatím bez historie",
    show_outages: "Zobrazit historii výpadků",
    outage_entity: "Entita připojení pro výpadky (volitelné)",
    outage_entity_helper: "Její historie ukazuje, kdy internet nešel: binární senzor WAN nebo připojení, sledování routeru… Prázdné: najde se sama",
  },
  sl: {
    network: "Omrežje",
    system: "Sistem",
    storage: "Shramba",
    services: "Storitve",
    download: "Prejemanje",
    upload: "Pošiljanje",
    line_rate: "Hitrost linije",
    uptime: "Čas delovanja",
    firmware: "Firmware",
    devices_short: "Naprave",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi vklopljen",
    wifi_off: "Wi-Fi izklopljen",
    on: "Vklopljeno",
    off: "Izklopljeno",
    mark_read: "Označi klice kot prebrane",
    restart: "Znova zaženi usmerjevalnik",
    restart_confirm: "Želite zdaj znova zagnati usmerjevalnik? Internetna, telefonska in TV-povezava bodo za nekaj minut prekinjene.",
    restart_btn: "Znova zaženi",
    cancel: "Prekliči",
    wifi_turn_on: "Vklopi Wi-Fi",
    wifi_turn_off: "Izklopi Wi-Fi",
    wifi_off_confirm: "Želite zdaj izklopiti Wi-Fi? Brezžične naprave bodo izgubile povezavo; žično povezanih naprav to ne prizadene.",
    wifi_off_btn: "Izklopi",
    calls: "Klici",
    missed: "zgrešenih",
    missed_one: "zgrešen",
    missed_two: "zgrešena",
    missed_few: "zgrešeni",
    temperature: "Temp.",
    used: "zasedeno",
    free: "prosto",
    raid_ok: "V redu",
    raid_degraded: "Okrnjeno",
    online: "Povezan",
    offline: "Brez povezave",
    syncing: "Sinhronizacija",
    line_fault: "Napaka linije",
    degraded: "Okrnjeno",
    unavailable: "Ni na voljo",
    hours: "h",
    days: "d",
    minutes: "min",
    rpm: "vrt./min",
    disk: "Disk",
    no_box: "Internetnega usmerjevalnika ni bilo mogoče najti. Ali je nameščena podprta integracija (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor)?",
    unknown_box: "Internetnega usmerjevalnika ni mogoče najti",
    zoom_in: "Prikaži celotno kartico",
    zoom_out: "Nazaj na strnjeni pogled",
    box: "Internetni usmerjevalnik (naprava integracije)",
    title: "Naslov (neobvezno, privzeto model usmerjevalnika)",
    model: "Model usmerjevalnika (slika in privzeti naslov)",
    model_auto: "Samodejno",
    show_image: "Prikaži sliko usmerjevalnika",
    show_title: "Prikaži naslov",
    show_subtitle: "Prikaži podnaslov",
    admin: "Odpri skrbniški vmesnik usmerjevalnika",
    admin_url: "Skrbniški naslov usmerjevalnika (neobvezno, odpre se ob kliku na sliko)",
    show_logo: "Prikaži logotip operaterja",
    illustration: "Ilustrirana glava (internetni prizor)",
    illustration_theme: "Tema ilustracije",
    theme_auto: "Samodejno (sledi temi)",
    theme_day: "Dan",
    theme_night: "Noč",
    show_network: "Prikaži omrežje",
    show_history: "Prikaži 24-urno zgodovino hitrosti",
    show_system: "Prikaži sistem (temperature, ventilatorji)",
    show_storage: "Prikaži shrambo",
    show_services: "Prikaži storitve (Wi-Fi, klici, naprave)",
    show_speedtest: "Prikaži zadnji preizkus hitrosti (Speedtest.net)",
    speedtest: "Preizkus hitrosti",
    entities: "Senzorji po vaši izbiri",
    ent_rate_down: "Hitrost prenosa usmerjevalnika",
    ent_rate_up: "Hitrost nalaganja usmerjevalnika",
    ent_download: "Preizkus hitrosti: prenos",
    ent_upload: "Preizkus hitrosti: nalaganje",
    ent_ping: "Preizkus hitrosti: ping",
    ent_run: "Test hitrosti: gumb za zagon",
    run_speedtest: "Zaženi test hitrosti",
    speedtest_running: "Test hitrosti poteka…",
    zoom: "Gumb za podrobnosti",
    zoom_helper: "Gumb zgoraj desno, ki namesto mini kartice prikaže celotno kartico, in nazaj",
    rate_unit: "Enota hitrosti",
    unit_bytes: "Bajti (kB/s, MB/s)",
    unit_bits: "Biti (kb/s, Mb/s)",
    language: "Jezik",
    lang_auto: "Samodejno",
    temp_warning: "Prag opozorila za temperaturo (°C)",
    temp_critical: "Kritični prag za temperaturo (°C)",
    disk_warning: "Prag opozorila za shrambo (% zasedeno)",
    disk_critical: "Kritični prag za shrambo (% zasedeno)",
    outages: "Izpadi",
    availability: "Razpoložljivost",
    longest: "Najdaljši",
    last_outages: "Zadnji izpadi",
    outage_months: "Izpadi · 12 mesecev",
    outage_none: "brez",
    outage_long: "daljši",
    outage_since: "Izpad od",
    outage_nodata: "ni podatkov",
    cause_line: "Povezava izgubljena",
    cause_restart: "Usmerjevalnik znova zagnan",
    cause_fibre: "Optika ne deluje",
    cause_dsl: "Izgubljena sinhronizacija DSL",
    cause_cable: "Kabel ne deluje",
    cause_mobile: "Izgubljen 4G/5G",
    cause_satellite: "Izgubljena satelitska povezava",
    cause_update: "Usmerjevalnik ponovno zagnan (posodobitev vdelane programske opreme)",
    history_kept: "Zgodovina se hrani",
    ongoing: "Poteka",
    no_outage: "Ta mesec ni izpada",
    no_history: "Še ni zgodovine",
    show_outages: "Prikaži zgodovino izpadov",
    outage_entity: "Entiteta povezave za izpade (neobvezno)",
    outage_entity_helper: "Njena zgodovina pove, kdaj interneta ni bilo: binarni senzor WAN ali povezljivosti, sledilnik usmerjevalnika… Prazno: najde se sama",
  },
  lv: {
    network: "Tīkls",
    system: "Sistēma",
    storage: "Krātuve",
    services: "Pakalpojumi",
    download: "Lejupielāde",
    upload: "Augšupielāde",
    line_rate: "Līnijas ātrums",
    uptime: "Darbības laiks",
    firmware: "Firmware",
    devices_short: "Ierīces",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi ieslēgts",
    wifi_off: "Wi-Fi izslēgts",
    on: "Ieslēgts",
    off: "Izslēgts",
    mark_read: "Atzīmēt zvanus kā izlasītus",
    restart: "Restartēt maršrutētāju",
    restart_confirm: "Restartēt maršrutētāju tagad? Interneta, tālruņa un TV savienojums tiks pārtraukts uz dažām minūtēm.",
    restart_btn: "Restartēt",
    cancel: "Atcelt",
    wifi_turn_on: "Ieslēgt Wi-Fi",
    wifi_turn_off: "Izslēgt Wi-Fi",
    wifi_off_confirm: "Izslēgt Wi-Fi tagad? Bezvadu ierīces zaudēs savienojumu; ar kabeli pievienotās ierīces netiks ietekmētas.",
    wifi_off_btn: "Izslēgt",
    calls: "Zvani",
    missed: "neatbildēti",
    missed_one: "neatbildēts",
    temperature: "Temp.",
    used: "aizņemts",
    free: "brīvs",
    raid_ok: "Labi",
    raid_degraded: "Degradēts",
    online: "Tiešsaistē",
    offline: "Bezsaistē",
    syncing: "Sinhronizē",
    line_fault: "Līnijas kļūme",
    degraded: "Pasliktināts",
    unavailable: "Nav pieejams",
    hours: "h",
    days: "d",
    minutes: "min",
    rpm: "1/min",
    disk: "Disks",
    no_box: "Netika atrasts neviens interneta maršrutētājs. Vai ir instalēta atbalstīta integrācija (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor)?",
    unknown_box: "Interneta maršrutētājs nav atrasts",
    zoom_in: "Rādīt pilno kartīti",
    zoom_out: "Atpakaļ uz kompakto skatu",
    box: "Interneta maršrutētājs (integrācijas ierīce)",
    title: "Virsraksts (neobligāts, pēc noklusējuma maršrutētāja modelis)",
    model: "Maršrutētāja modelis (attēls un noklusējuma virsraksts)",
    model_auto: "Automātiski",
    show_image: "Rādīt maršrutētāja attēlu",
    show_title: "Rādīt virsrakstu",
    show_subtitle: "Rādīt apakšvirsrakstu",
    admin: "Atvērt maršrutētāja administrēšanas saskarni",
    admin_url: "Maršrutētāja administrēšanas adrese (neobligāta, tiek atvērta, noklikšķinot uz attēla)",
    show_logo: "Rādīt operatora logotipu",
    illustration: "Ilustrēta galvene (interneta aina)",
    illustration_theme: "Ilustrācijas tēma",
    theme_auto: "Automātiski (seko tēmai)",
    theme_day: "Diena",
    theme_night: "Nakts",
    show_network: "Rādīt tīklu",
    show_history: "Rādīt ātrumu 24 h vēsturi",
    show_system: "Rādīt sistēmu (temperatūras, ventilatori)",
    show_storage: "Rādīt krātuvi",
    show_services: "Rādīt pakalpojumus (Wi-Fi, zvani, ierīces)",
    show_speedtest: "Rādīt pēdējo ātruma testu (Speedtest.net)",
    speedtest: "Ātruma tests",
    entities: "Jūsu izvēlēti sensori",
    ent_rate_down: "Maršrutētāja lejupielādes ātrums",
    ent_rate_up: "Maršrutētāja augšupielādes ātrums",
    ent_download: "Ātruma tests: lejupielāde",
    ent_upload: "Ātruma tests: augšupielāde",
    ent_ping: "Ātruma tests: ping",
    ent_run: "Ātruma tests: poga tā palaišanai",
    run_speedtest: "Palaist ātruma testu",
    speedtest_running: "Notiek ātruma tests…",
    zoom: "Detaļu poga",
    zoom_helper: "Poga augšējā labajā stūrī, kas minikartītes vietā parāda pilno kartīti, un atpakaļ",
    rate_unit: "Ātruma mērvienība",
    unit_bytes: "Baiti (kB/s, MB/s)",
    unit_bits: "Biti (kb/s, Mb/s)",
    language: "Valoda",
    lang_auto: "Automātiski",
    temp_warning: "Temperatūras brīdinājuma slieksnis (°C)",
    temp_critical: "Temperatūras kritiskais slieksnis (°C)",
    disk_warning: "Krātuves brīdinājuma slieksnis (% aizņemts)",
    disk_critical: "Krātuves kritiskais slieksnis (% aizņemts)",
    outages: "Pārtraukumi",
    availability: "Pieejamība",
    longest: "Garākais",
    last_outages: "Pēdējie pārtraukumi",
    outage_months: "Dīkstāve · 12 mēneši",
    outage_none: "nav",
    outage_long: "ilgāk",
    outage_since: "Pārtraukums kopš",
    outage_nodata: "nav datu",
    cause_line: "Savienojums zaudēts",
    cause_restart: "Maršrutētājs restartēts",
    cause_fibre: "Optika nedarbojas",
    cause_dsl: "Zaudēta DSL sinhronizācija",
    cause_cable: "Kabelis nedarbojas",
    cause_mobile: "Zaudēts 4G/5G",
    cause_satellite: "Zaudēts satelīta savienojums",
    cause_update: "Maršrutētājs restartēts (programmaparatūras atjauninājums)",
    history_kept: "Vēsture glabājas",
    ongoing: "Notiek",
    no_outage: "Šomēnes pārtraukumu nav",
    no_history: "Vēstures vēl nav",
    show_outages: "Rādīt pārtraukumu vēsturi",
    outage_entity: "Savienojuma entītija pārtraukumiem (neobligāti)",
    outage_entity_helper: "Tās vēsture rāda, kad internets nedarbojās: WAN vai savienojamības binārais sensors, maršrutētāja izsekotājs… Tukšs: atrod pats",
  },
  el: {
    network: "Δίκτυο",
    system: "Σύστημα",
    storage: "Αποθήκευση",
    services: "Υπηρεσίες",
    download: "Λήψη",
    upload: "Αποστολή",
    line_rate: "Ταχύτητα γραμμής",
    uptime: "Σε λειτουργία",
    firmware: "Firmware",
    devices_short: "Συσκευές",
    wifi: "Wi-Fi",
    wifi_on: "Wi-Fi ενεργό",
    wifi_off: "Wi-Fi ανενεργό",
    on: "Ενεργό",
    off: "Ανενεργό",
    mark_read: "Σήμανση κλήσεων ως αναγνωσμένων",
    restart: "Επανεκκίνηση δρομολογητή",
    restart_confirm: "Επανεκκίνηση του δρομολογητή τώρα; Η σύνδεση στο διαδίκτυο, το τηλέφωνο και η τηλεόραση θα διακοπούν για λίγα λεπτά.",
    restart_btn: "Επανεκκίνηση",
    cancel: "Ακύρωση",
    wifi_turn_on: "Ενεργοποίηση Wi-Fi",
    wifi_turn_off: "Απενεργοποίηση Wi-Fi",
    wifi_off_confirm: "Απενεργοποίηση του Wi-Fi τώρα; Οι ασύρματες συσκευές θα χάσουν τη σύνδεσή τους· οι ενσύρματες συσκευές δεν επηρεάζονται.",
    wifi_off_btn: "Απενεργοποίηση",
    calls: "Κλήσεις",
    missed: "αναπάντητες",
    missed_one: "αναπάντητη",
    temperature: "Θερμ.",
    used: "σε χρήση",
    free: "ελεύθερο",
    raid_ok: "Εντάξει",
    raid_degraded: "Υποβαθμισμένο",
    online: "Συνδεμένο",
    offline: "Εκτός σύνδεσης",
    syncing: "Συγχρονισμός",
    line_fault: "Βλάβη γραμμής",
    degraded: "Υποβαθμισμένο",
    unavailable: "Μη διαθέσιμο",
    hours: "ώρ.",
    days: "ημ.",
    minutes: "λεπ.",
    rpm: "σ.α.λ.",
    disk: "Δίσκος",
    no_box: "Δεν βρέθηκε δρομολογητής διαδικτύου. Είναι εγκατεστημένη μια υποστηριζόμενη ενσωμάτωση (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink, Cable Modem Monitor);",
    unknown_box: "Δεν βρέθηκε ο δρομολογητής διαδικτύου",
    zoom_in: "Εμφάνιση πλήρους κάρτας",
    zoom_out: "Επιστροφή στη συμπαγή προβολή",
    box: "Δρομολογητής διαδικτύου (συσκευή της ενσωμάτωσης)",
    title: "Τίτλος (προαιρετικός, από προεπιλογή το μοντέλο του δρομολογητή)",
    model: "Μοντέλο δρομολογητή (εικόνα και προεπιλεγμένος τίτλος)",
    model_auto: "Αυτόματα",
    show_image: "Εμφάνιση εικόνας του δρομολογητή",
    show_title: "Εμφάνιση τίτλου",
    show_subtitle: "Εμφάνιση υπότιτλου",
    admin: "Άνοιγμα της διεπαφής διαχείρισης του δρομολογητή",
    admin_url: "Διεύθυνση διαχείρισης του δρομολογητή (προαιρετική, ανοίγει με κλικ στην εικόνα)",
    show_logo: "Εμφάνιση λογότυπου παρόχου",
    illustration: "Εικονογραφημένη κεφαλίδα (σκηνή διαδικτύου)",
    illustration_theme: "Θέμα εικονογράφησης",
    theme_auto: "Αυτόματο (ακολουθεί το θέμα)",
    theme_day: "Ημέρα",
    theme_night: "Νύχτα",
    show_network: "Εμφάνιση δικτύου",
    show_history: "Εμφάνιση ιστορικού ταχυτήτων 24 ωρών",
    show_system: "Εμφάνιση συστήματος (θερμοκρασίες, ανεμιστήρες)",
    show_storage: "Εμφάνιση αποθήκευσης",
    show_services: "Εμφάνιση υπηρεσιών (Wi-Fi, κλήσεις, συσκευές)",
    show_speedtest: "Εμφάνιση του τελευταίου τεστ ταχύτητας (Speedtest.net)",
    speedtest: "Τεστ ταχύτητας",
    entities: "Αισθητήρες της επιλογής σας",
    ent_rate_down: "Ταχύτητα λήψης του router",
    ent_rate_up: "Ταχύτητα αποστολής του router",
    ent_download: "Τεστ ταχύτητας: λήψη",
    ent_upload: "Τεστ ταχύτητας: αποστολή",
    ent_ping: "Τεστ ταχύτητας: ping",
    ent_run: "Τεστ ταχύτητας: κουμπί εκκίνησης",
    run_speedtest: "Εκκίνηση τεστ ταχύτητας",
    speedtest_running: "Τεστ ταχύτητας σε εξέλιξη…",
    zoom: "Κουμπί λεπτομερειών",
    zoom_helper: "Κουμπί πάνω δεξιά που εμφανίζει την πλήρη κάρτα στη θέση της μίνι κάρτας, και αντίστροφα",
    rate_unit: "Μονάδα ταχύτητας",
    unit_bytes: "Byte (kB/s, MB/s)",
    unit_bits: "Bit (kb/s, Mb/s)",
    language: "Γλώσσα",
    lang_auto: "Αυτόματα",
    temp_warning: "Όριο προειδοποίησης θερμοκρασίας (°C)",
    temp_critical: "Κρίσιμο όριο θερμοκρασίας (°C)",
    disk_warning: "Όριο προειδοποίησης αποθήκευσης (% σε χρήση)",
    disk_critical: "Κρίσιμο όριο αποθήκευσης (% σε χρήση)",
    outages: "Διακοπές",
    availability: "Διαθεσιμότητα",
    longest: "Η μεγαλύτερη",
    last_outages: "Τελευταίες διακοπές",
    outage_months: "Διακοπές · 12 μήνες",
    outage_none: "καμία",
    outage_long: "μεγαλύτερη",
    outage_since: "Διακοπή από",
    outage_nodata: "χωρίς δεδομένα",
    cause_line: "Η σύνδεση χάθηκε",
    cause_restart: "Επανεκκίνηση ρούτερ",
    cause_fibre: "Η ίνα έπεσε",
    cause_dsl: "Χάθηκε ο συγχρονισμός DSL",
    cause_cable: "Το καλώδιο έπεσε",
    cause_mobile: "Χάθηκε το 4G/5G",
    cause_satellite: "Χάθηκε η δορυφορική σύνδεση",
    cause_update: "Επανεκκίνηση ρούτερ (ενημέρωση υλικολογισμικού)",
    history_kept: "Το ιστορικό κρατά",
    ongoing: "Σε εξέλιξη",
    no_outage: "Καμία διακοπή αυτόν τον μήνα",
    no_history: "Δεν υπάρχει ιστορικό ακόμα",
    show_outages: "Εμφάνιση ιστορικού διακοπών",
    outage_entity: "Οντότητα σύνδεσης για τις διακοπές (προαιρετικό)",
    outage_entity_helper: "Το ιστορικό της δείχνει πότε έπεσε το internet: δυαδικός αισθητήρας WAN ή συνδεσιμότητας, tracker του ρούτερ… Κενό: εντοπίζεται μόνη",
  },
};

/*
 * Internet Box Card for Home Assistant
 * https://github.com/juju35/ha-internet-box-card
 *
 * Lovelace cards for internet boxes: the Freebox, Livebox (Orange, KPN), SFR Box, Bbox (Bouygues), FRITZ!Box,
 * Vodafone Station, Swisscom Internet-Box, Sagemcom F@st, Huawei LTE, ZTE Hyperbox and Starlink integrations.
 * Entities are discovered automatically from the entity registry (integration platform and translation key),
 * whatever the language and the entity ids; the legacy Bbox integration is found by entity id.
 */

const VERSION = "3.10.0";
// Freebox pictures, drawn: rounded boxes as an extruded top shape (plan flattened by the view angle), square boxes
// in parallel projection (each face drawn flat and placed with shared axes).
const FONT = 'font-family="Arial, Helvetica, sans-serif"';
// Extrusion of a convex top shape: the shape `top(dy)` drawn at dy = h (bottom), a band between its left / right
// extremes (x0, x1 at height yExt), then the shape at dy = 0 (top).
const extrude = (top, x0, x1, yExt, h, side, cap) =>
  `<path d="${top(h)}" fill="${side}"/><rect x="${x0}" y="${yExt}" width="${x1 - x0}" height="${h}" fill="${side}"/><path d="${top(0)}" fill="${cap}"/>`;
const svgDoc = (w, h, defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`;
const grad = (id, stops, x2 = 0, y2 = 1) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;
// Stadium (pill) outline centred on (cx, cy), half-sizes a × b, ends of radius b.
const stadium = (cx, cy, a, b) => `M${cx - a + b} ${cy - b} H${cx + a - b} A${b} ${b} 0 0 1 ${cx + a - b} ${cy + b} H${cx - a + b} A${b} ${b} 0 0 1 ${cx - a + b} ${cy - b} Z`;
// Squircle-like rounded ellipse (Ultra): superellipse approximated with cubic curves.
const roundEllipse = (cx, cy, a, b, k = 0.82) =>
  `M${cx} ${cy - b} C${cx + a * k} ${cy - b} ${cx + a} ${cy - b * k} ${cx + a} ${cy} C${cx + a} ${cy + b * k} ${cx + a * k} ${cy + b} ${cx} ${cy + b} C${cx - a * k} ${cy + b} ${cx - a} ${cy + b * k} ${cx - a} ${cy} C${cx - a} ${cy - b * k} ${cx - a * k} ${cy - b} ${cx} ${cy - b} Z`;

// Freebox Ultra: white rounded oval with the black "free" pill and its button on top.
const ultraSvg = () => {
  const h = 46;
  const top = (dy) => roundEllipse(150, 46 + dy, 140, 40);
  const defs = grad("u-cap", [[0, "#ffffff"], [1, "#ebebe9"]]) + grad("u-side", [[0, "#f1f1ef"], [0.55, "#dededb"], [1, "#b9b9b5"]], 1, 0);
  let s = `<ellipse cx="150" cy="${46 + h + 37}" rx="136" ry="7" opacity=".25"/>`;
  s += extrude(top, 10, 290, 46, h, "url(#u-side)", "url(#u-cap)");
  s += `<path d="${stadium(158, 34, 40, 9)}" fill="#141517"/>`;
  s += `<text x="148" y="37.5" text-anchor="middle" font-size="11" font-style="italic" font-weight="700" fill="#fff" ${FONT}>free</text>`;
  s += `<circle cx="187" cy="34" r="5.5" fill="#2a2c30" stroke="#3d4045"/>`;
  return svgDoc(300, 140, defs, s);
};
// Freebox Pop: white puck, silver "free" pill with its dark button on top, LED on the front.
const popSvg = () => {
  const h = 42;
  const top = (dy) => `M10 ${48 + dy} A140 38 0 0 1 290 ${48 + dy} A140 38 0 0 1 10 ${48 + dy} Z`;
  const defs = grad("p-cap", [[0, "#ffffff"], [1, "#e7e8e8"]]) + grad("p-side", [[0, "#f3f3f1"], [0.5, "#d9d9d6"], [1, "#a7a8a6"]], 1, 0) + grad("p-pill", [[0, "#d9dbdd"], [1, "#a9adb1"]]);
  let s = `<ellipse cx="150" cy="${48 + h + 34}" rx="136" ry="8" opacity=".25"/>`;
  s += extrude(top, 10, 290, 48, h, "url(#p-side)", "url(#p-cap)");
  s += `<path d="${stadium(185, 30, 38, 7)}" fill="url(#p-pill)"/>`;
  s += `<text x="174" y="33.5" text-anchor="middle" font-size="9" font-style="italic" font-weight="700" fill="#fff" ${FONT}>free</text>`;
  s += `<ellipse cx="210" cy="30" rx="11" ry="5.5" fill="#2a2c30"/>`;
  s += `<circle cx="150" cy="${48 + 38 + h * 0.5}" r="1.8" fill="#fff"/><circle cx="150" cy="${48 + 38 + h * 0.5}" r="4" fill="#fff" opacity=".3"/>`;
  return svgDoc(300, 136, defs, s);
};
// Dot-matrix glyphs (5 × 7) of the Delta clock.
const DOTS = {
  1: ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  3: [".###.", "#...#", "....#", "..##.", "....#", "#...#", ".###."],
  7: ["#####", "....#", "...#.", "..#..", "..#..", "..#..", "..#.."],
  ":": [".", ".", "#", ".", "#", ".", "."],
};
// "text" in glowing dots from (x, y), dot pitch p.
const dotText = (text, x, y, p) => {
  let s = "";
  for (const ch of text) {
    const rows = DOTS[ch];
    for (const [j, row] of rows.entries()) {
      for (const [i, c] of [...row].entries()) {
        if (c === "#") s += `<circle cx="${(x + i * p).toFixed(1)}" cy="${(y + j * p).toFixed(1)}" r="${(p * 0.36).toFixed(2)}"/>`;
      }
    }
    x += (rows[0].length + 1) * p;
  }
  return `<g fill="#ffffff" filter="url(#d-glow)">${s}</g>`;
};
// Freebox Delta, seen from the front and low: white rounded-triangle top much foreshortened, tall curved front
// with its raised rim, dot-matrix clock with the up / down keys, "free" under it, slim base.
const deltaSvg = () => {
  const defs =
    grad("d-cap", [[0, "#fdfdfd"], [1, "#e9e9e7"]]) +
    grad("d-front", [[0, "#e4e4e2"], [0.3, "#d6d6d4"], [0.7, "#cacac7"], [1, "#b9b9b6"]], 1, 0) +
    '<filter id="d-glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.1" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
  // One outline for the whole body, rounded at the corners; the top face shares its upper part and ends on the
  // curved rim; the slim base follows the curved bottom.
  const shoulders = "M6 72 C6 62 12 56 26 50 L98 13 C110 6 190 6 202 13 L274 50 C288 56 294 62 294 72";
  const rim = "C250 78 200 81 150 81 C100 81 50 78 6 72";
  let s = '<ellipse cx="150" cy="150" rx="140" ry="4" opacity=".25"/>';
  s += '<path d="M22 140 Q150 154 278 140 L276 145 Q150 158 24 145 Z" fill="#b9b9b6"/>';
  s += `<path d="${shoulders} V124 C294 136 286 142 270 143 Q150 151 30 143 C14 142 6 136 6 124 Z" fill="url(#d-front)"/>`;
  s += `<path d="${shoulders} ${rim} Z" fill="url(#d-cap)"/>`;
  s += '<path d="M6 72 C50 78 100 81 150 81 C200 81 250 78 294 72" fill="none" stroke="#ffffff" stroke-width="3"/>';
  s += '<path d="M7 76 C50 82 100 85 150 85 C200 85 250 82 293 76" fill="none" stroke="#bdbdba" stroke-width="1"/>';
  s += '<path d="M146 66 q2 -2 4 0 m-5 -2 q3 -3 6 0" fill="none" stroke="#b9b9b5" stroke-width=".9" stroke-linecap="round"/>';
  s += dotText("13:37", 122, 98, 3.6);
  s += '<path d="M101 99 l4 -4 l4 4 M101 124 l4 4 l4 -4" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" filter="url(#d-glow)"/>';
  s += `<text x="168" y="139" text-anchor="middle" font-size="9" font-style="italic" fill="#9b9b97" ${FONT}>free</text>`;
  return svgDoc(300, 156, defs, s);
};
// Yellow segmented "13 / 37" display of the Freebox player boxes, at (x, y), digit height dh.
const display1337 = (x, y, dh, fill = "#d8c21a") =>
  `<text x="${x}" y="${y + dh}" font-size="${dh * 1.25}" font-weight="700" fill="${fill}" ${FONT} letter-spacing="1">13</text><text x="${x}" y="${y + 2.1 * dh}" font-size="${dh * 1.25}" font-weight="700" fill="${fill}" ${FONT} letter-spacing="1">37</text>`;
const dpad = (cx, cy, r, col) =>
  `<path d="M${cx - 3} ${cy - r + 3} l3 -3 l3 3 M${cx - 3} ${cy + r - 3} l3 3 l3 -3 M${cx - r + 3} ${cy - 3} l-3 3 l3 3 M${cx + r - 3} ${cy - 3} l3 3 l-3 3" fill="none" stroke="${col}" stroke-width="1.3" stroke-linecap="round"/>`;
// Freebox mini 4K (photo): seen from above, brushed grey top, black front with the yellow display.
const mini4kSvg = () => {
  const [X0, Y0] = [6, 54];
  const front = `matrix(1 0 0 1 ${X0} ${Y0})`;
  const top = `matrix(1 0 .06 -.42 ${X0} ${Y0})`;
  const defs = grad("m-top", [[0, "#7c7f83"], [0.5, "#a7aaae"], [1, "#6d7074"]], 1, 0);
  let s = `<rect x="${X0}" y="${Y0 + 60}" width="260" height="4" fill="#000" opacity=".35"/>`;
  s += `<g transform="${top}"><rect width="260" height="100" rx="2" fill="url(#m-top)"/></g>`;
  s += `<g transform="${front}"><rect width="266" height="60" rx="1.5" fill="#0b0b0c"/>`;
  s += display1337(10, 8, 18);
  s += `${dpad(102, 30, 13, "#9a9a9a")}<circle cx="134" cy="30" r="3" fill="none" stroke="#9a9a9a" stroke-width="1.2"/>`;
  s += `<text x="252" y="13" text-anchor="end" font-size="8" font-style="italic" fill="#c8c8c8" ${FONT}>freebox</text></g>`;
  return svgDoc(278, 120, defs, s);
};
// Freebox Revolution (photo): black box seen from the front left, yellow display and red tab on the front.
const revolutionSvg = () => {
  const [X0, Y0] = [10, 52];
  const front = `matrix(1 .16 0 1 ${X0} ${Y0})`;
  const top = `matrix(1 .16 .5 -.26 ${X0} ${Y0})`;
  const side = `matrix(.5 -.26 0 1 ${X0 + 230} ${Y0 + 230 * 0.16})`;
  const defs = grad("r-top", [[0, "#2b2c2f"], [1, "#151618"]], 1, 0) + grad("r-front", [[0, "#1d1e21"], [1, "#0c0c0d"]]);
  let tex = "";
  for (let i = 0; i < 9; i++) tex += `<text x="${8 + (i % 3) * 70}" y="${16 + Math.floor(i / 3) * 30}" font-size="13" font-weight="700" fill="#2e3034" ${FONT}>FREEBOX</text>`;
  let s = `<ellipse cx="160" cy="${Y0 + 74}" rx="140" ry="7" opacity=".3"/>`;
  s += `<g transform="${top}"><rect width="230" height="100" rx="5" fill="url(#r-top)"/>${tex}</g>`;
  s += `<g transform="${side}"><rect width="100" height="30" rx="3" fill="#0e0f10"/><circle cx="72" cy="14" r="3" fill="#222"/></g>`;
  s += `<g transform="${front}"><rect width="230" height="30" rx="3" fill="url(#r-front)"/>`;
  s += display1337(8, 2, 12);
  s += `${dpad(58, 15, 11, "#c9b318")}<circle cx="84" cy="15" r="2.6" fill="none" stroke="#c9b318" stroke-width="1"/>`;
  s += `<rect x="6" y="26" width="20" height="13" rx="1.5" fill="#d61f1f"/><rect x="9" y="29" width="8" height="4" fill="#fff"/></g>`;
  return svgDoc(320, 136, defs, s);
};
// Orange Livebox: original stylised drawings of each model's form factor (no logo), with the brand orange used
// only as an accent. The Livebox 6 and 7 are dark anthracite upright boxes with a flat top, a fabric-effect
// finish, an orange status light line (the 7 adds a white dot) and a small front screen; the Livebox 5 is a
// light upright rounded box; the Livebox 4 a dark box with a rounded top and a front display; the Livebox S a
// small light box.
const LB = "#ff7900";
// Dark upright box with a flat top (Livebox 6 / 7). `diode` adds the white dot under the orange status line.
const liveboxDark = ({ w, h, diode }) => {
  const x = (300 - w) / 2;
  const bottom = 172;
  const top = bottom - h;
  const r = 14;
  const defs =
    grad("lbd", [[0, "#53555a"], [0.5, "#333539"], [1, "#1b1c1f"]], 1, 0) +
    '<filter id="lbd-g" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2.4"/></filter>';
  let s = `<ellipse cx="150" cy="${bottom + 3}" rx="${Math.round(w * 0.5)}" ry="6" opacity=".3"/>`;
  s += `<rect x="${x}" y="${top}" width="${w}" height="${h}" rx="${r}" fill="url(#lbd)"/>`;
  // Fabric-effect: faint vertical lines.
  for (let i = 1; i < 12; i++)
    s += `<line x1="${(x + (i * w) / 12).toFixed(1)}" y1="${top + 8}" x2="${(x + (i * w) / 12).toFixed(1)}" y2="${bottom - 8}" stroke="#000" stroke-opacity=".07"/>`;
  s += `<rect x="${x + 6}" y="${top + 12}" width="4" height="${h - 28}" rx="2" fill="#fff" opacity=".10"/>`;
  // Orange status light line near the top, with a soft glow.
  const ly = top + 22;
  s += `<rect x="${x + 16}" y="${ly - 2}" width="${w - 32}" height="7" rx="3.5" fill="${LB}" opacity=".5" filter="url(#lbd-g)"/>`;
  s += `<rect x="${x + 16}" y="${ly}" width="${w - 32}" height="3" rx="1.5" fill="${LB}"/>`;
  if (diode) s += `<circle cx="150" cy="${ly + 11}" r="1.8" fill="#fff"/>`;
  // Small front e-ink screen.
  s += `<rect x="${(300 - 44) / 2}" y="${bottom - 14 - 26}" width="44" height="26" rx="4" fill="#111214" stroke="#000" stroke-opacity=".35"/>`;
  return svgDoc(300, 182, defs, s);
};
const livebox6Svg = () => liveboxDark({ w: 94, h: 116, diode: false });
const livebox7Svg = () => liveboxDark({ w: 102, h: 128, diode: true });
// Light upright rounded box (Livebox 5).
// Low, wide black box with a diagonally ridged top (Livebox 5): a tall ridged top face and a front face with
// three vertical orange indicator bars over small icons on the left.
const livebox5Svg = () => {
  const w = 252;
  const x = (300 - w) / 2;
  const yTop = 80;
  const topH = 34;
  const frontH = 42;
  const fy = yTop + topH;
  const defs = grad("lb5t", [[0, "#2d2d31"], [1, "#161618"]], 1, 0) + grad("lb5f", [[0, "#232326"], [0.5, "#17171a"], [1, "#101012"]]);
  const topShape = `M${x + 18} ${yTop} H${x + w - 10} L${x + w} ${fy} H${x} Z`;
  let s = `<ellipse cx="150" cy="${fy + frontH + 10}" rx="${Math.round(w * 0.5)}" ry="7" opacity=".32"/>`;
  s += `<path d="${topShape}" fill="url(#lb5t)"/>`;
  // Diagonal ridge texture over the top face.
  s += `<clipPath id="lb5clip"><path d="${topShape}"/></clipPath><g clip-path="url(#lb5clip)">`;
  for (let i = -4; i < 40; i++) s += `<line x1="${x + i * 8}" y1="${yTop - 6}" x2="${x + i * 8 + 44}" y2="${fy + 6}" stroke="#000" stroke-opacity=".3" stroke-width="2"/>`;
  s += "</g>";
  // Front face.
  s += `<rect x="${x}" y="${fy}" width="${w}" height="${frontH}" rx="4" fill="url(#lb5f)"/>`;
  // Three vertical orange indicator bars with small icons under them.
  const bx = x + 52;
  const gap = 22;
  for (let i = 0; i < 3; i++) s += `<rect x="${bx + i * gap}" y="${fy + 7}" width="4" height="15" rx="2" fill="${LB}"/>`;
  const iy = fy + frontH - 9;
  s += `<circle cx="${bx + 2}" cy="${iy}" r="3" fill="none" stroke="#9a9a9e" stroke-width="1"/><line x1="${bx - 1}" y1="${iy}" x2="${bx + 5}" y2="${iy}" stroke="#9a9a9e" stroke-width=".7"/>`;
  s += `<path d="M${bx + gap - 3} ${iy + 1} a5 5 0 0 1 10 0 M${bx + gap - 1} ${iy + 2.5} a3 3 0 0 1 6 0" fill="none" stroke="#9a9a9e" stroke-width="1" stroke-linecap="round"/>`;
  s += `<path d="M${bx + 2 * gap - 1} ${iy - 3} q0 6 6 6 l0 -2 -3 .6 q-.8 -2 -.8 -4.6 z" fill="#9a9a9e"/>`;
  return svgDoc(300, 170, defs, s);
};
// Low, wide black box seen from the front (Livebox 4): a short top face and a taller glossy front face carrying a
// strip of small orange indicator lights on the left and a few neutral touch marks on the right, with a corner nub.
const livebox4Svg = () => {
  const w = 252;
  const x = (300 - w) / 2;
  const yTop = 86;
  const topH = 18;
  const frontH = 48;
  const fy = yTop + topH;
  const defs = grad("lb4t", [[0, "#2c2c30"], [1, "#171719"]], 1, 0) + grad("lb4f", [[0, "#242427"], [0.5, "#19191b"], [1, "#101012"]]);
  let s = `<ellipse cx="150" cy="${fy + frontH + 10}" rx="${Math.round(w * 0.5)}" ry="7" opacity=".32"/>`;
  // Top face (slight perspective) with an abstract criss-cross line pattern on the left and a soft sheen on the right.
  const lb4top = `M${x + 12} ${yTop} H${x + w - 12} L${x + w} ${fy} H${x} Z`;
  s += `<path d="${lb4top}" fill="url(#lb4t)"/>`;
  s += `<clipPath id="lb4clip"><path d="${lb4top}"/></clipPath><g clip-path="url(#lb4clip)" stroke="#5c5c62" stroke-opacity=".55" stroke-width="1.3" fill="none" stroke-linecap="round">`;
  s += `<path d="M${x + 18} ${fy - 2} L${x + 92} ${yTop + 2}"/><path d="M${x + 18} ${yTop + 3} L${x + 104} ${fy - 2}"/><path d="M${x + 50} ${fy - 2} L${x + 112} ${yTop + 4}"/><path d="M${x + 34} ${yTop + 2} L${x + 74} ${fy - 2}"/>`;
  s += "</g>";
  s += `<path d="M${Math.round(x + w * 0.52)} ${yTop + 5} H${x + w - 16} L${x + w - 8} ${fy - 4} H${Math.round(x + w * 0.48)} Z" fill="#ffffff" opacity=".04"/>`;
  // Front face.
  s += `<rect x="${x}" y="${fy}" width="${w}" height="${frontH}" rx="5" fill="url(#lb4f)"/>`;
  s += `<rect x="${x + 6}" y="${fy + 4}" width="${w - 12}" height="4" rx="2" fill="#ffffff" opacity=".05"/>`;
  // Orange indicator lights (abstract): a dot, Wi-Fi arcs, a phone tick, a small square — evenly spaced.
  const cy = fy + frontH / 2 + 2;
  const gx = x + 54;
  const gap = 26;
  s += `<circle cx="${gx}" cy="${cy}" r="3.4" fill="none" stroke="${LB}" stroke-width="1.6"/><circle cx="${gx}" cy="${cy}" r="1" fill="${LB}"/>`;
  s += `<path d="M${gx + gap - 5} ${cy + 1} a5 5 0 0 1 10 0 M${gx + gap - 3} ${cy + 2.5} a3 3 0 0 1 6 0" fill="none" stroke="${LB}" stroke-width="1.5" stroke-linecap="round"/><circle cx="${gx + gap}" cy="${cy + 4.5}" r="1" fill="${LB}"/>`;
  s += `<path d="M${gx + 2 * gap - 4} ${cy - 4} q0 8 8 8 l0 -3 -4 1 q-1 -3 -1 -6 z" fill="${LB}"/>`;
  s += `<rect x="${gx + 3 * gap - 4}" y="${cy - 4}" width="8" height="7" rx="1.5" fill="${LB}"/>`;
  // Right side: separator, two neutral touch marks and a corner antenna nub.
  s += `<rect x="${x + w - 88}" y="${fy + 8}" width="1.2" height="${frontH - 16}" fill="#3a3a3d"/>`;
  s += `<rect x="${x + w - 70}" y="${cy - 5}" width="2.4" height="10" rx="1.2" fill="#6a6a6e"/>`;
  s += `<path d="M${x + w - 54} ${cy + 3} a6 6 0 0 1 12 0 M${x + w - 51} ${cy + 1.5} a3 3 0 0 1 6 0" fill="none" stroke="#6a6a6e" stroke-width="1.4" stroke-linecap="round"/>`;
  s += `<rect x="${x + w - 30}" y="${cy - 4}" width="12" height="8" rx="1.5" fill="none" stroke="#6a6a6e" stroke-width="1.1"/>`;
  return svgDoc(300, 162, defs, s);
};
// Small light box (Livebox S).
// Dark upright box on feet, fabric-textured rounded top and a smooth lower half, with a central front screen
// showing a Wi-Fi glyph (Livebox S).
const liveboxSSvg = () => {
  const w = 132;
  const x = (300 - w) / 2;
  const top = 26;
  const bodyH = 128;
  const bottom = top + bodyH;
  const r = 24;
  const split = top + 66;
  const defs = grad("lbs1", [[0, "#474a4f"], [1, "#2e3034"]], 1, 0) + grad("lbs2", [[0, "#3b3d41"], [1, "#282a2d"]], 1, 0);
  let s = `<ellipse cx="150" cy="${bottom + 30}" rx="${Math.round(w * 0.5)}" ry="6" opacity=".28"/>`;
  // Feet.
  s += `<path d="M${x + 32} ${bottom - 6} L${x + 8} ${bottom + 26} M${x + w - 32} ${bottom - 6} L${x + w - 8} ${bottom + 26}" stroke="#303236" stroke-width="8" stroke-linecap="round"/>`;
  s += `<path d="M${x - 2} ${bottom + 24} h42 M${x + w - 40} ${bottom + 24} h42" stroke="#2b2d30" stroke-width="7" stroke-linecap="round"/>`;
  // Body (rounded rect), split into a fabric top and a smooth bottom by colour, with fabric dots clipped to it.
  s += `<rect x="${x}" y="${top}" width="${w}" height="${bodyH}" rx="${r}" fill="url(#lbs2)"/>`;
  s += `<clipPath id="lbsc"><rect x="${x}" y="${top}" width="${w}" height="${bodyH}" rx="${r}"/></clipPath><g clip-path="url(#lbsc)">`;
  s += `<rect x="${x}" y="${top}" width="${w}" height="${split - top}" fill="url(#lbs1)"/>`;
  for (let yy = top + 9; yy < split - 4; yy += 6) for (let xx = x + 9; xx < x + w - 6; xx += 6) s += `<circle cx="${xx}" cy="${yy}" r=".8" fill="#000" fill-opacity=".18"/>`;
  s += `<rect x="${x + 7}" y="${top + r}" width="4" height="46" rx="2" fill="#fff" opacity=".07"/></g>`;
  // Central front screen with a status line and a Wi-Fi glyph.
  const pw = 46;
  const ph = 54;
  const px = 150 - pw / 2;
  const py = top + 34;
  s += `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="9" fill="#24262a" stroke="#1a1b1e"/>`;
  s += `<rect x="144" y="${py + 7}" width="12" height="2.4" rx="1.2" fill="#8d8d91"/>`;
  s += `<g stroke="#d2d2d5" stroke-width="2" fill="none" stroke-linecap="round"><path d="M142 ${py + 30} a10 10 0 0 1 16 0"/><path d="M145.5 ${py + 34} a5.5 5.5 0 0 1 9 0"/></g><circle cx="150" cy="${py + 39}" r="1.6" fill="#d2d2d5"/>`;
  return svgDoc(300, 200, defs, s);
};

// SFR Box: original stylised drawings. The Box 8 is a dark rounded cube with a glossy top and a mesh body; the
// Box 7 a tall slim upright black box with a mesh grille and a column of status lights, on a foot.
const sfrBox8Svg = () => {
  const w = 128;
  const x = (300 - w) / 2;
  const top = 50;
  const h = 110;
  const bottom = top + h;
  const r = 28;
  const glossH = 30;
  const defs = grad("sfr8b", [[0, "#202124"], [1, "#0f1012"]], 1, 0) + grad("sfr8g", [[0, "#34353a"], [1, "#191a1d"]], 1, 0);
  let s = `<ellipse cx="150" cy="${bottom + 8}" rx="${Math.round(w * 0.5)}" ry="8" opacity=".3"/>`;
  // Single rounded-cube body, clipped so the top band is glossy and the rest is a mesh grille.
  s += `<rect x="${x}" y="${top}" width="${w}" height="${h}" rx="${r}" fill="url(#sfr8b)"/>`;
  s += `<clipPath id="sfr8c"><rect x="${x}" y="${top}" width="${w}" height="${h}" rx="${r}"/></clipPath><g clip-path="url(#sfr8c)">`;
  s += `<rect x="${x}" y="${top}" width="${w}" height="${glossH}" fill="url(#sfr8g)"/>`;
  s += `<ellipse cx="${Math.round(x + w * 0.4)}" cy="${top + 9}" rx="${Math.round(w * 0.3)}" ry="4" fill="#fff" opacity=".07"/>`;
  for (let yy = top + glossH + 6; yy < bottom - 4; yy += 4) for (let xx = x + 8; xx < x + w - 6; xx += 4) s += `<circle cx="${xx}" cy="${yy}" r=".7" fill="#000" fill-opacity=".4"/>`;
  s += "</g>";
  s += `<circle cx="${x + w - 28}" cy="${top + 15}" r="2" fill="#7fb0e0"/>`;
  return svgDoc(300, 176, defs, s);
};
const sfrBox7Svg = () => {
  const w = 72;
  const h = 138;
  const x = (300 - w) / 2;
  const top = 22;
  const bottom = top + h;
  const r = 10;
  const defs = grad("sfr7", [[0, "#242528"], [1, "#101113"]], 1, 0);
  let s = `<ellipse cx="150" cy="${bottom + 14}" rx="46" ry="7" opacity=".3"/>`;
  // Foot.
  s += `<rect x="${150 - 4}" y="${bottom - 6}" width="8" height="12" fill="#17181a"/><rect x="${150 - 26}" y="${bottom + 2}" width="52" height="7" rx="3" fill="#1a1b1d"/>`;
  // Body.
  s += `<rect x="${x}" y="${top}" width="${w}" height="${h}" rx="${r}" fill="url(#sfr7)"/>`;
  // Small ridges on the top-left.
  for (let i = 0; i < 5; i++) s += `<line x1="${x + 10 + i * 5}" y1="${top + 5}" x2="${x + 16 + i * 5}" y2="${top + 11}" stroke="#000" stroke-opacity=".3" stroke-width="1.4"/>`;
  // Column of small status lights on the left.
  for (let i = 0; i < 4; i++) s += `<circle cx="${x + 14}" cy="${top + 42 + i * 20}" r="2.6" fill="none" stroke="#b7b7bb" stroke-width="1"/>`;
  // Mesh grille (right).
  s += `<clipPath id="sfr7c"><rect x="${x + 26}" y="${top + 16}" width="${w - 34}" height="${h - 30}" rx="6"/></clipPath><g clip-path="url(#sfr7c)">`;
  for (let yy = top + 18; yy < bottom - 12; yy += 4) for (let xx = x + 28; xx < x + w - 6; xx += 4) s += `<circle cx="${xx}" cy="${yy}" r=".7" fill="#000" fill-opacity=".42"/>`;
  s += "</g>";
  return svgDoc(300, 180, defs, s);
};

// SFR NB6VAC (Box Plus / Power / Fibre): a low, wide, glossy black box seen from the front, with a column of
// status lights on the left (green at the bottom) and a ventilation grille on the right.
const sfrNB6VACSvg = () => {
  const w = 236;
  const x = (300 - w) / 2;
  const yTop = 80;
  const topH = 20;
  const frontH = 50;
  const fy = yTop + topH;
  const bottom = fy + frontH;
  const defs = grad("nb6t", [[0, "#242427"], [0.5, "#131315"], [1, "#0c0c0e"]], 1, 0) + grad("nb6f", [[0, "#1b1b1e"], [1, "#0c0c0e"]]);
  let s = `<ellipse cx="150" cy="${bottom + 8}" rx="${Math.round(w * 0.5)}" ry="8" opacity=".32"/>`;
  // Glossy top face with a diagonal sheen.
  const topShape = `M${x + 14} ${yTop} H${x + w - 10} L${x + w} ${fy} H${x} Z`;
  s += `<path d="${topShape}" fill="url(#nb6t)"/>`;
  s += `<clipPath id="nb6c"><path d="${topShape}"/></clipPath><path clip-path="url(#nb6c)" d="M${x + 40} ${yTop} L${x + 128} ${yTop} L${x + 66} ${fy} L${x - 8} ${fy} Z" fill="#ffffff" opacity=".07"/>`;
  // Front face.
  s += `<rect x="${x}" y="${fy}" width="${w}" height="${frontH}" rx="4" fill="url(#nb6f)"/>`;
  // Status light column (green at the bottom).
  for (let i = 0; i < 5; i++) s += `<circle cx="${x + 12}" cy="${fy + 10 + i * 8}" r="2" fill="${i === 4 ? "#36c24a" : "#54545a"}"/>`;
  // Ventilation grille on the right.
  for (let i = 0; i < 9; i++) s += `<rect x="${x + w - 62 + i * 6}" y="${fy + 9}" width="2" height="${frontH - 18}" rx="1" fill="#000" fill-opacity=".45"/>`;
  // Small front flap.
  s += `<rect x="${Math.round(x + w * 0.52)}" y="${fy + 11}" width="16" height="${frontH - 22}" rx="2" fill="#141417" stroke="#000" stroke-opacity=".3"/>`;
  return svgDoc(300, 170, defs, s);
};

// Bbox (Bouygues): original stylised drawings. The Miami is a low, wide black box with stacked ventilation fins
// and a thin accent line; the Ultym a tall upright glossy tower with a round front dial; the Fibre a slim
// rounded matte tower with a column of green status lights and a bright central bar.
const bboxMiamiSvg = () => {
  const w = 228;
  const x = (300 - w) / 2;
  const yTop = 78;
  const topH = 18;
  const frontH = 58;
  const fy = yTop + topH;
  const bottom = fy + frontH;
  const defs = grad("bbmt", [[0, "#26272b"], [0.5, "#141416"], [1, "#0d0d0f"]], 1, 0) + grad("bbmf", [[0, "#1c1c1f"], [1, "#0b0b0d"]]);
  let s = `<ellipse cx="150" cy="${bottom + 10}" rx="${Math.round(w * 0.5)}" ry="8" opacity=".3"/>`;
  // Feet.
  s += `<rect x="${x + 16}" y="${bottom - 2}" width="20" height="8" rx="3" fill="#141417"/><rect x="${x + w - 36}" y="${bottom - 2}" width="20" height="8" rx="3" fill="#141417"/>`;
  // Glossy top face with a diagonal sheen.
  const topShape = `M${x + 12} ${yTop} H${x + w - 8} L${x + w} ${fy} H${x} Z`;
  s += `<path d="${topShape}" fill="url(#bbmt)"/>`;
  s += `<clipPath id="bbmc"><path d="${topShape}"/></clipPath><path clip-path="url(#bbmc)" d="M${x + 36} ${yTop} L${x + 120} ${yTop} L${x + 60} ${fy} L${x - 6} ${fy} Z" fill="#fff" opacity=".07"/>`;
  // Front face with stacked ventilation fins.
  s += `<rect x="${x}" y="${fy}" width="${w}" height="${frontH}" rx="5" fill="url(#bbmf)"/>`;
  for (let i = 0; i < 4; i++) s += `<rect x="${x + 10}" y="${fy + 10 + i * 10}" width="${w - 20}" height="3" rx="1.5" fill="#000" fill-opacity=".38"/>`;
  // Thin blue accent line and a small status light.
  s += `<rect x="${x + 10}" y="${bottom - 7}" width="${w - 20}" height="2" rx="1" fill="#1f6fe0" opacity=".85"/>`;
  s += `<circle cx="${x + w - 18}" cy="${fy + 11}" r="2" fill="#36c24a"/>`;
  return svgDoc(300, 170, defs, s);
};
const bboxUltymSvg = () => {
  const w = 104;
  const h = 150;
  const x = (300 - w) / 2;
  const top = 22;
  const bottom = top + h;
  const r = 20;
  const defs = grad("bbu1", [[0, "#2b2c30"], [1, "#101113"]], 1, 0) + grad("bbu2", [[0, "#3a3b40"], [1, "#1a1b1e"]], 1, 0);
  let s = `<ellipse cx="150" cy="${bottom + 12}" rx="${Math.round(w * 0.5)}" ry="7" opacity=".3"/>`;
  // Feet.
  s += `<rect x="${x + 14}" y="${bottom - 4}" width="18" height="9" rx="3" fill="#141417"/><rect x="${x + w - 32}" y="${bottom - 4}" width="18" height="9" rx="3" fill="#141417"/>`;
  // Glossy upright body with a rounded top.
  s += `<rect x="${x}" y="${top}" width="${w}" height="${h}" rx="${r}" fill="url(#bbu1)"/>`;
  s += `<clipPath id="bbuc"><rect x="${x}" y="${top}" width="${w}" height="${h}" rx="${r}"/></clipPath><g clip-path="url(#bbuc)">`;
  s += `<rect x="${x}" y="${top}" width="${w}" height="40" fill="url(#bbu2)"/>`;
  s += `<rect x="${x + 8}" y="${top + 8}" width="6" height="${h - 24}" rx="3" fill="#fff" opacity=".06"/></g>`;
  // Round front dial with a soft ring, and two small side buttons.
  s += `<circle cx="150" cy="${top + 74}" r="26" fill="#17181b" stroke="#000" stroke-opacity=".4"/>`;
  s += `<circle cx="150" cy="${top + 74}" r="26" fill="none" stroke="#1f6fe0" stroke-width="2" opacity=".55"/>`;
  s += `<circle cx="150" cy="${top + 74}" r="14" fill="#202226"/>`;
  s += `<circle cx="${x + 16}" cy="${top + 118}" r="2.2" fill="#54545a"/><circle cx="${x + w - 16}" cy="${top + 118}" r="2.2" fill="#36c24a"/>`;
  return svgDoc(300, 180, defs, s);
};
const bboxFibreSvg = () => {
  const w = 86;
  const h = 150;
  const x = (300 - w) / 2;
  const top = 24;
  const bottom = top + h;
  const r = 30;
  const defs = grad("bbf", [[0, "#242529"], [1, "#0f1012"]], 1, 0);
  const G = "#3ad64f";
  let s = `<ellipse cx="150" cy="${bottom + 12}" rx="${Math.round(w * 0.5)}" ry="6" opacity=".28"/>`;
  // Slim matte tower with soft rounded corners.
  s += `<rect x="${x}" y="${top}" width="${w}" height="${h}" rx="${r}" fill="url(#bbf)"/>`;
  s += `<clipPath id="bbfc"><rect x="${x}" y="${top}" width="${w}" height="${h}" rx="${r}"/></clipPath>`;
  s += `<rect clip-path="url(#bbfc)" x="${x + 7}" y="${top + 14}" width="5" height="${h - 34}" rx="2.5" fill="#fff" opacity=".05"/>`;
  // Two status lights near the top, a bright central bar, two lights below.
  s += `<circle cx="${150 - 9}" cy="${top + 34}" r="3" fill="${G}"/><circle cx="${150 + 9}" cy="${top + 34}" r="3" fill="${G}"/>`;
  s += `<rect x="${150 - 26}" y="${top + 68}" width="52" height="7" rx="3.5" fill="${G}"/>`;
  s += `<rect x="${150 - 26}" y="${top + 68}" width="52" height="7" rx="3.5" fill="${G}" opacity=".35"/>`;
  s += `<circle cx="${150 - 9}" cy="${top + 104}" r="3" fill="${G}"/><circle cx="${150 + 9}" cy="${top + 104}" r="3" fill="${G}"/>`;
  return svgDoc(300, 182, defs, s);
};

// Generic form factors, shared by the boxes of the other integrations (FRITZ!Box, Vodafone Station, Swisscom,
// Sagemcom F@st, Huawei LTE, ZTE, Starlink): neutral drawings of a kind of device, not of a given product. Each takes
// an optional accent colour (the provider's), used for its status lights and a thin trim; without one, the lights
// keep the neutral green / blue of the README pictures.
// Wide desktop router with two antennas at the back.
const genRouterSvg = ({ accent } = {}) => {
  const w = 176;
  const h = 34;
  const x = (300 - w) / 2;
  const top = 108;
  const bottom = top + h;
  const defs = grad("grtb", [[0, "#2b2c30"], [1, "#141518"]]) + grad("grta", [[0, "#3a3b40"], [1, "#1c1d20"]], 1, 0);
  let s = `<ellipse cx="150" cy="${bottom + 9}" rx="${Math.round(w * 0.52)}" ry="7" opacity=".28"/>`;
  for (const ax of [x + 26, x + w - 26]) s += `<rect x="${ax - 4}" y="${top - 82}" width="8" height="86" rx="4" fill="url(#grta)"/>`;
  s += `<rect x="${x}" y="${top}" width="${w}" height="${h}" rx="10" fill="url(#grtb)"/>`;
  s += `<rect x="${x + 6}" y="${top + 3}" width="${w - 12}" height="3" rx="1.5" fill="#fff" opacity=".08"/>`;
  if (accent) s += `<rect x="${x + 12}" y="${bottom - 4}" width="${w - 24}" height="2" rx="1" fill="${accent}"/>`;
  for (let i = 0; i < 5; i++) s += `<circle cx="${x + 30 + i * 13}" cy="${top + 21}" r="2.4" fill="${accent || (i < 4 ? "#3ad64f" : "#4f8fe6")}"/>`;
  return svgDoc(300, 160, defs, s);
};
// Low rounded hub without antennas, with a status light bar.
const genHubSvg = ({ accent } = {}) => {
  const w = 150;
  const h = 46;
  const x = (300 - w) / 2;
  const top = 82;
  const bottom = top + h;
  const defs = grad("ghbb", [[0, "#f4f5f7"], [1, "#c9ccd2"]]);
  let s = `<ellipse cx="150" cy="${bottom + 9}" rx="${Math.round(w * 0.5)}" ry="7" opacity=".25"/>`;
  s += `<rect x="${x}" y="${top}" width="${w}" height="${h}" rx="${h / 2}" fill="url(#ghbb)" stroke="#000" stroke-opacity=".15"/>`;
  s += `<rect x="${x + 14}" y="${top + 5}" width="${w - 28}" height="4" rx="2" fill="#fff" opacity=".7"/>`;
  s += `<rect x="${150 - 24}" y="${top + h - 15}" width="48" height="5" rx="2.5" fill="${accent || "#3ad64f"}"/>`;
  return svgDoc(300, 150, defs, s);
};
// Slim upright tower on a foot, with a column of status lights.
const genTowerSvg = ({ accent } = {}) => {
  const w = 64;
  const h = 132;
  const x = (300 - w) / 2;
  const top = 18;
  const bottom = top + h;
  const defs = grad("gtwb", [[0, "#2a2b2f"], [1, "#111214"]], 1, 0);
  let s = `<ellipse cx="150" cy="${bottom + 14}" rx="44" ry="7" opacity=".28"/>`;
  s += `<rect x="${150 - 30}" y="${bottom + 2}" width="60" height="8" rx="4" fill="#1a1b1d"/>`;
  s += `<rect x="${x}" y="${top}" width="${w}" height="${h}" rx="14" fill="url(#gtwb)"/>`;
  s += `<rect x="${x + 6}" y="${top + 12}" width="4" height="${h - 24}" rx="2" fill="#fff" opacity=".06"/>`;
  if (accent) s += `<rect x="${150 - 30}" y="${bottom + 2}" width="60" height="2" rx="1" fill="${accent}"/>`;
  for (let i = 0; i < 4; i++) s += `<circle cx="150" cy="${top + 30 + i * 16}" r="2.6" fill="${accent || (i ? "#3ad64f" : "#4f8fe6")}"/>`;
  return svgDoc(300, 172, defs, s);
};
// Compact 4G / 5G cube with signal bars on its front.
const genMobileSvg = ({ accent } = {}) => {
  const w = 104;
  const h = 120;
  const x = (300 - w) / 2;
  const top = 30;
  const bottom = top + h;
  const defs = grad("gmbb", [[0, "#fafbfc"], [1, "#d3d6dc"]], 1, 1);
  let s = `<ellipse cx="150" cy="${bottom + 9}" rx="${Math.round(w * 0.56)}" ry="7" opacity=".25"/>`;
  s += `<rect x="${x}" y="${top}" width="${w}" height="${h}" rx="18" fill="url(#gmbb)" stroke="#000" stroke-opacity=".15"/>`;
  for (let i = 0; i < 4; i++) {
    const bh = 8 + i * 7;
    s += `<rect x="${150 - 22 + i * 12}" y="${top + 62 - bh}" width="8" height="${bh}" rx="2" fill="${i < 3 ? accent || "#2f7fe0" : "#b8bcc4"}"/>`;
  }
  s += `<rect x="${150 - 22}" y="${top + 84}" width="44" height="4" rx="2" fill="${accent || "#3ad64f"}"/>`;
  return svgDoc(300, 168, defs, s);
};
// Flat satellite dish on a mast.
const genDishSvg = ({ accent } = {}) => {
  const defs = grad("gdsb", [[0, "#ffffff"], [1, "#cfd3d9"]], 1, 1);
  let s = `<ellipse cx="150" cy="164" rx="40" ry="6" opacity=".28"/>`;
  s += `<rect x="146" y="96" width="8" height="66" rx="3" fill="#8a8f98"/><rect x="128" y="156" width="44" height="7" rx="3" fill="#6b7078"/>`;
  if (accent) s += `<circle cx="150" cy="148" r="2.4" fill="${accent}"/>`;
  s += `<g transform="rotate(-18 150 66)"><rect x="96" y="20" width="108" height="92" rx="16" fill="url(#gdsb)" stroke="#000" stroke-opacity=".18"/>`;
  s += `<rect x="104" y="28" width="92" height="76" rx="11" fill="none" stroke="#000" stroke-opacity=".07"/></g>`;
  return svgDoc(300, 176, defs, s);
};
const GENERIC = { generic_router: genRouterSvg, generic_hub: genHubSvg, generic_tower: genTowerSvg, generic_mobile: genMobileSvg, generic_dish: genDishSvg };

const svgUri = (svg) => `data:image/svg+xml,${encodeURIComponent(svg)}`;
// Pictures of the box models, by picture id: a model's `pic`, else its own id (Freebox, Livebox, SFR Box, Bbox drawings,
// then the generic form factors of the other integrations).
const IMG_BOX = {
  ultra: svgUri(ultraSvg()),
  pop: svgUri(popSvg()),
  delta: svgUri(deltaSvg()),
  revolution: svgUri(revolutionSvg()),
  mini_4k: svgUri(mini4kSvg()),
  livebox_4: svgUri(livebox4Svg()),
  livebox_5: svgUri(livebox5Svg()),
  livebox_6: svgUri(livebox6Svg()),
  livebox_7: svgUri(livebox7Svg()),
  livebox_s: svgUri(liveboxSSvg()),
  sfr_box_8: svgUri(sfrBox8Svg()),
  sfr_box_7: svgUri(sfrBox7Svg()),
  sfr_nb6vac: svgUri(sfrNB6VACSvg()),
  bbox_miami: svgUri(bboxMiamiSvg()),
  bbox_ultym: svgUri(bboxUltymSvg()),
  bbox_fibre: svgUri(bboxFibreSvg()),
  generic_router: svgUri(genRouterSvg()),
  generic_hub: svgUri(genHubSvg()),
  generic_tower: svgUri(genTowerSvg()),
  generic_mobile: svgUri(genMobileSvg()),
  generic_dish: svgUri(genDishSvg()),
};
/** Picture of a model: its shared `pic` drawing, else the drawing named after it. A generic form factor is drawn in
 *  the provider's accent colour when one is given (status lights and trim), each variant built once. */
const _tinted = new Map();
const modelPic = (m, accent) => {
  if (!m) return undefined;
  const pic = m.pic ?? m.id;
  if (!accent || !GENERIC[pic]) return IMG_BOX[pic];
  const key = `${pic}|${accent}`;
  if (!_tinted.has(key)) _tinted.set(key, svgUri(GENERIC[pic]({ accent })));
  return _tinted.get(key);
};

// ---------------------------------------------------------------------------
// Illustrated header: an internet scene at the right of the banner, in a 200 × 80 picture drawn from its bottom
// right corner (fibre arriving into the box, world dots, Wi-Fi waves to the connected devices). The left of the
// picture (x < 80) is open sky, under the title. The box is the model's own drawing, drawn big on the ground strip.
// ---------------------------------------------------------------------------

// Drawn part of each model picture (x, y, width, height in its viewBox), so the box fills its place in the scene
// whatever the margins of its drawing. The generic form factors keep their geometry when tinted.
const PIC_FIT = {
  ultra: [10, 6, 280, 130],
  pop: [10, 10, 280, 122],
  delta: [6, 8, 288, 146],
  revolution: [10, 26, 290, 107],
  mini_4k: [6, 12, 266, 106],
  livebox_4: [24, 86, 252, 76],
  livebox_5: [0, 74, 300, 96],
  livebox_6: [103, 56, 94, 125],
  livebox_7: [99, 44, 102, 137],
  livebox_s: [82, 26, 136, 164],
  sfr_box_8: [86, 50, 128, 126],
  sfr_box_7: [104, 22, 92, 158],
  sfr_nb6vac: [24, 80, 244, 86],
  bbox_miami: [30, 78, 234, 92],
  bbox_ultym: [98, 22, 104, 158],
  bbox_fibre: [107, 24, 86, 158],
  generic_router: [58, 26, 184, 132],
  generic_hub: [75, 82, 150, 62],
  generic_tower: [106, 18, 88, 153],
  generic_mobile: [92, 30, 116, 136],
  generic_dish: [84, 6, 131, 164],
};

// Dots of the world map behind the scene, on a fixed pseudo-random pattern.
const SCENE_DOTS = (() => {
  const dots = [];
  for (let y = 6; y < 60; y += 6) for (let x = 86; x < 200; x += 6) if ((x * 7 + y * 13) % 11 < 6) dots.push(`<circle cx="${x}" cy="${y}" r=".9"/>`);
  return dots.join("");
})();

// Connected devices around the box (laptop, phone, TV): position and outline.
const SCENE_DEVICES = [
  [110, 22, "M-5 -3 h10 v6 h-10z M-7 3 h14"],
  [132, 12, "M-3 -5 h6 v10 h-6z"],
  [184, 16, "M-6 -4 h12 v7 h-12z M-2 5 h4"],
];

// Size of a model picture's viewBox (every drawing starts at 0 0), read once per picture.
const _picSize = new Map();
const picSize = (pic) => {
  if (!_picSize.has(pic)) {
    const m = decodeURIComponent(pic).match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    _picSize.set(pic, m ? [Number(m[1]), Number(m[2])] : [300, 160]);
  }
  return _picSize.get(pic);
};

// Colour of the link by scene state: online, syncing, offline, unavailable.
const SCENE_LINK = { ok: "#2fd0ff", wait: "#ffa600", down: "#e5484d", off: "#9aa3ae" };

/** The banner picture. `state`: ok | wait | down | off (the internet link); `wifi`: the Wi-Fi is on; `pic` / `fit`:
 *  the box picture (data: URI) and its drawn part; `href`: the box admin page opened by a click on the box. */
const sceneSvg = ({ state, wifi, pic, fit, href, label }) => {
  const c = SCENE_LINK[state] || SCENE_LINK.ok;
  const up = state === "ok" || state === "wait";
  const radio = up && wifi;
  const slow = state === "wait";
  const fibre = "M80 70 H150";
  const links = SCENE_DEVICES.map(([x, y, d], i) => {
    const p = `M160 52 Q${(160 + x) / 2} ${y + 10} ${x} ${y + 6}`;
    return `<path class="sc-wire${radio ? " on" : ""}" d="${p}"/>${
      radio ? `<circle class="sc-pk" r="1.4" style="offset-path:path('${p}');animation-duration:${(slow ? 2.6 : 1.4) + i * 0.4}s"/>` : ""
    }<g transform="translate(${x} ${y})"><circle class="sc-dev" r="8"/><path class="sc-dev-i" d="${d}"/></g>`;
  }).join("");
  let box = "";
  if (pic && fit) {
    const [fx, fy, fw, fh] = fit;
    const [vw, vh] = picSize(pic);
    // Wide boxes lie low (28 high at most), standing ones rise to 44; at most 66 wide, centred at x 160, on the ground.
    const maxH = fw / fh > 1.4 ? 28 : 44;
    let h = maxH;
    let w = (h * fw) / fh;
    if (w > 66) {
      w = 66;
      h = (w * fh) / fw;
    }
    const img = `<svg x="${(160 - w / 2).toFixed(1)}" y="${(80 - h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" viewBox="${fx} ${fy} ${fw} ${fh}" preserveAspectRatio="xMidYMax meet" overflow="visible"><image href="${pic}" width="${vw}" height="${vh}"/></svg>`;
    box = href
      ? `<a class="sc-box" href="${esc(href)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(label)}"><title>${esc(label)}</title>${img}</a>`
      : `<g class="sc-box">${img}</g>`;
  }
  return `<svg class="scene sc-${state}" viewBox="0 0 200 80" preserveAspectRatio="xMaxYMax meet" focusable="false" style="--sc-link:${c}">
    <g aria-hidden="true">
      <g class="sc-dots">${SCENE_DOTS}</g>
      <path class="sc-fibre-bed" d="${fibre}"/>
      <path class="sc-fibre${up ? " flow" : ""}" d="${fibre}"/>
      ${links}
      <g class="sc-waves${radio ? " on" : ""}" transform="translate(160 40)"><path class="w1" d="M-6 -4 a8 8 0 0 1 12 0"/><path class="w2" d="M-11 -9 a15 15 0 0 1 22 0"/><path class="w3" d="M-16 -14 a22 22 0 0 1 32 0"/></g>
      ${state === "down" ? '<g class="sc-cut" transform="translate(116 70)"><circle r="6"/><path d="M-2.6 -2.6 l5.2 5.2 M2.6 -2.6 l-5.2 5.2"/></g>' : ""}
    </g>
    ${box}
  </svg>`;
};
const IMG_LOGO = "data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiIHN0YW5kYWxvbmU9Im5vIj8+Cgo8c3ZnCiB4bWxuczpkYz0iaHR0cDovL3B1cmwub3JnL2RjL2VsZW1lbnRzLzEuMS8iCiB4bWxuczpjYz0iaHR0cDovL2NyZWF0aXZlY29tbW9ucy5vcmcvbnMjIgogeG1sbnM6cmRmPSJodHRwOi8vd3d3LnczLm9yZy8xOTk5LzAyLzIyLXJkZi1zeW50YXgtbnMjIgogeG1sbnM6c3ZnPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIKIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIKIHZlcnNpb249IjEuMSIKIHdpZHRoPSI2MDAiCiBoZWlnaHQ9IjI1MCIKIHhtbDpzcGFjZT0icHJlc2VydmUiPjxkZWZzCiBpZD0iZGVmczYiIC8+Cgo8cGF0aCBpZD0iZnJlZSIgZD0ibSAxODcuMjQxMzMsMjMuMzg2MzI3IGMgLTE0Ljk4Mjk0LDAuMDE4NDcgLTMxLjE2NzMyLDQuOTE3OTEzIC00MS43NDI1MSw5LjgyNzIgbCAwLC0wLjAzMDgxIGMgLTE3LjcwNTM1LDguMDg3MjYyIC0yOS4yNDk1NiwxNi40NDE5MjUgLTM3Ljg2MDkxLDI1LjYzMDgyNSAtOC4yNzQ0NTksOC44MjYzNSAtMTMuNzk5MzUsMTguMzQ3MzEyIC0xOS42MjM2LDI4LjkyNzEgbCAtMzIuMDA3NzIyLDAgYyAtMC45Mjc2MzksMCAtMS43NjU1NywwLjUyODYzNyAtMi4xODcyNDcsMS4zNTU0NzUgbCAtNC4xODk2NTQsOC4xOTQ0NzUgYyAtMC4zODkzOTEsMC43NjM5ODcgLTAuMzU0NzY1LDEuNjcyMTYzIDAuMDkyNDIsMi40MDI4ODggMC40NDcxODQsMC43MzA3MiAxLjI2ODg0OSwxLjE3MDY0IDIuMTI1NjM0LDEuMTcwNjQgbCAzMC4zMTMzNzgsMCAtNTYuOTMwMDAzLDEyMS4wMzc4NyBjIC0wLjQzNDE3MSwwLjkyMTM1IC0wLjI0MzU2NywyLjAzNjU0IDAuNDYyMDk0LDIuNzcyNTYgbCAxLjEzOTgzMiwxLjE3MDY0IGMgMC41NTg4MDIsMC41ODI5NyAxLjM1ODQzNCwwLjg2NDA1IDIuMTU2NDQsMC43MzkzNSBsIDIzLjIyNzkzNCwtMy42MDQzNCBjIDAuNzcyOTkxLC0wLjExOTg4IDEuNDU2NjQ0LC0wLjYwMDIzIDEuODE3NTcsLTEuMjkzODYgbCA2Mi44MTQwMDQsLTEyMC44MjIyMiAzOS45NTU3NCwwIGMgMC44OTU4NCwwIDEuNzE4OTksLTAuNDgxODIgMi4xNTY0NCwtMS4yNjMwNjUgbCA0LjU1OTMzLC04LjE5NDQ2MyBjIDAuNDI1MTIsLTAuNzYxNTM3IDAuNDEwMzMsLTEuNjgyMDI1IC0wLjAzMDgsLTIuNDMzNyAtMC40NDExNSwtMC43NTI5MTIgLTEuMjUzMiwtMS4yMzIyNSAtMi4xMjU2NCwtMS4yMzIyNSBsIC0zNy44OTE3MiwwIDExLjU4MzE2LC0yMy44NDQwNjIgMC4wMzA4LC0wLjAzMDggYyAyLjY0MzU1LC01LjY4MDY4OCA1LjU3MTAxLC0xMS41NzcgMTAuNDEyNTIsLTE1Ljk4ODQ2MyAyLjQyMzg0LC0yLjIxMTg4NyA1LjMxMjI0LC00LjA3OTk4OCA4Ljk5NTQ0LC01LjQyMTkxMyAzLjY4MTk2LC0xLjM0MDY4NyA4LjE3NzIyLC0yLjE1NTE5OSAxMy43Mzk1OSwtMi4xNTY0MzcgMy45OTYxOSwtMC4wMDM4IDcuOTc3NiwwLjk0MDIxMiAxMS45NTI4NCwxLjk0MDggMy45NzUyNCwwLjk4ODI2MyA3LjkxNDc1LDIuMDU0MTYzIDExLjk4MzY0LDIuMDY0MDI1IDIuMTIzMTcsMC4wMDI1IDQuMDY3NjYsLTAuNTQyMiA1LjY5OTE2LC0xLjM4NjI4NyAyLjQ1NzExLC0xLjI3NDE1IDQuMjU4NjYsLTMuMTgwNDM4IDUuNDgzNTIsLTUuMDgzMDM4IDAuNjEyNDMsLTAuOTU2MjI1IDEuMDg1NjIsLTEuOTA2Mjg3IDEuNDE3MDksLTIuODM0MTc1IDAuMzI5MDEsLTAuOTM0MDUgMC41MTc1NCwtMS44MzQ4MjUgMC41MjM3LC0yLjc3MjU2MiAwLjAwMiwtMC45NDE0MzggLTAuMjAzMzEsLTEuODU5NDc1IC0wLjU4NTMxLC0yLjY4MDE1IC0wLjY3NTI3LC0xLjQ0NTQyNSAtMS44MjAwNCwtMi40ODU0NSAtMy4wODA2MiwtMy4yNjU0NjMgLTEuOTA3NTMsLTEuMTY5NDEyIC00LjE4MzUxLC0xLjgzODUyNSAtNi42NTQxNywtMi4yNzk2NjIgLTIuNDcwNjYsLTAuNDMzNzYzIC01LjEyLC0wLjYxNDkgLTcuNzMyMzcsLTAuNjE2MTI1IHogTSAzOTAuNjg1OTksNzQuOTg2ODQgYyAtMjguMDk3NzksMC4wMDk5IC01NS44NzM5Niw4LjgwODEyNSAtNzYuNzY5MjUsMjEuNjU2ODEyIC0xMC40NDcwMyw2LjQzMjM0OCAtMTkuMTg3MzcsMTMuODk5Nzg4IC0yNS4zODQzNywyMS44NzI0NTggLTYuMTg1OSw3Ljk2NTI3IC05Ljg1MDYyLDE2LjQ5NDQzIC05Ljg1OCwyNS4wNzYzMiAtMC4wMDIsMy42NTYzMyAwLjgyNjgzLDcuMzk5MyAyLjY4MDEzLDEwLjg3NDYxIDIuNzc3NSw1LjIyMjE1IDcuODMyMTksOS44MDEyIDE1LjQzMzk1LDEzLjAwMDI1IDcuNjEwMzksMy4yMDcxOSAxNy43ODg3OCw1LjA4MDcgMzEuMTQ1MTUsNS4wODMwNCAzNC4wMzIzMSwwLjAwNCA2Mi4yNTIwOSwtMTEuMzcxMzQgODcuNTUxNDQsLTI1LjgxNTY3IDAuNzUwNDUsLTAuNDI4ODIgMS4yNDU4MSwtMS4yMjk5MSAxLjI2MzA2LC0yLjA5NDgyIDAuMDE4NSwtMC44NjQwNSAtMC40Mzc0NSwtMS42OTc2OCAtMS4xNzA2MywtMi4xNTY0NCBsIC01LjMyOTQ5LC0zLjMyNzA3IGMgLTAuNzI1OCwtMC40NTQ5NSAtMS42MzY0MywtMC41MDUzNyAtMi40MDI4OSwtMC4xMjMyMyAtMjEuNDc2OTEsMTAuNzAxODUgLTQzLjU4ODQzLDE4LjAyODgxIC02NS4wOTM2OCwxOC4wMjE2NiAtOC42OTM1MiwwLjAwOSAtMTYuMTkzMDEsLTEuMzI5NDcgLTIxLjI1NjMyLC0zLjY2NTkzIC0yLjUzNTk4LC0xLjE2MTA0IC00LjQ1NzA1LC0yLjU0MTA0IC01LjY2ODM2LC00LjAzNTYzIC0xLjIwODg0LC0xLjUwNzA1IC0xLjc3NDQ0LC0zLjA2NzIgLTEuNzg2NzcsLTQuOTU5ODEgMC4wMDUsLTQuNDA1OTQgMC41NzI5NywtOC41MDc2MyAyLjI0ODg3LC0xMi43NTM4IDIwLjMzNTI4LC0xLjA1MTY0IDQ3LjkwMTc4LC0zLjgzNDc3IDcwLjg1NDQzLC05LjY0MjM4IDExLjc2OTI0LC0yLjk4Njk3IDIyLjMxMjM4LC02Ljc0NDEgMzAuMTI4NTQsLTExLjYxMzk2IDMuOTA2MjQsLTIuNDQxMDkgNy4xNjY3OCwtNS4xNjU2IDkuNDg4MzQsLTguMzE3NyAyLjMyMDMyLC0zLjEzOTc3MyAzLjY3MzM0LC02Ljc4MzUzNSAzLjY2NTk1LC0xMC42ODk3NzMgMC4wMDQsLTEuNzMzNzc1IC0wLjQwNzg4LC0zLjM4NDk4NyAtMS4xNzA2NCwtNC44MzY1ODcgLTEuMzQzMTUsLTIuNTU1Njg4IC0zLjYxNjY2LC00LjQzODU2MyAtNi4zMTUyOSwtNS45MTQ4IC00LjA2NjQyLC0yLjIwODIgLTkuMjU3OSwtMy41NjczNzUgLTE0Ljg3OTQzLC00LjQzNjExMyAtNS42MjAzLC0wLjg2MDEgLTExLjY1NDYzLC0xLjIwMDIxMiAtMTcuMzc0NzQsLTEuMjAxNDM3IHogbSAxNDQuNTczODYsMCBjIC0yOC4wOTY1NSwwLjAwOTkgLTU1LjgzOTQ2LDguODA4MTI1IC03Ni43Mzg0NCwyMS42NTY4MTIgLTEwLjQ0ODI2LDYuNDMyMzQ4IC0xOS4xODYxNSwxMy44OTk3ODggLTI1LjM4NDM3LDIxLjg3MjQ1OCAtNi4xODcxNCw3Ljk2NTI3IC05Ljg4MTQyLDE2LjQ5NDQzIC05Ljg4ODgxLDI1LjA3NjMyIC0wLjAwMiwzLjY1NjMzIDAuODI2ODQsNy4zOTkzIDIuNjgwMTUsMTAuODc0NjEgMi43Nzc0OSw1LjIyMjE1IDcuODMzNDEsOS44MDEyIDE1LjQzMzk0LDEzLjAwMDI1IDcuNjEwMzgsMy4yMDcxOSAxNy43ODg3Nyw1LjA4MDcgMzEuMTQ1MTUsNS4wODMwNCAzNC4wNDM0LDAuMDA0IDYyLjI1MjEsLTExLjM3MjMyIDg3LjU1MTQzLC0yNS44MTU2NyAwLjc1MTY4LC0wLjQyODgyIDEuMjQ0NTgsLTEuMjI5NzggMS4yNjMwNywtMi4wOTQ4MiAwLjAxNzIsLTAuODYzNDQgLTAuNDM4NjgsLTEuNjk2ODEgLTEuMTcwNjQsLTIuMTU2NDQgbCAtNS4zMjk0OSwtMy4zMjcwNyBjIC0wLjcyNTgsLTAuNDU0MzQgLTEuNjM2NDIsLTAuNTA1MzcgLTIuNDAyODksLTAuMTIzMjMgLTIxLjQ4OTIyLDEwLjcwMTg1IC00My42MDA3MywxOC4wMjg4MSAtNjUuMDkzNjYsMTguMDIxNjYgLTguNjkzNTQsMC4wMDkgLTE2LjE5MzAxLC0xLjMyOTQ3IC0yMS4yNTYzNCwtMy42NjU5MyAtMi41MzU5NywtMS4xNjEwNCAtNC40MjYyNSwtMi41NDEwNCAtNS42Mzc1NSwtNC4wMzU2MyAtMS4yMDg4MywtMS41MDcwNSAtMS44MDUyNSwtMy4wNjcyIC0xLjgxNzU2LC00Ljk1OTgxIDAuMDA1LC00LjQwMTYgMC41NzgyNiwtOC41MDI3NyAyLjI0ODg1LC0xMi43NTM4IDIwLjMzNzM5LC0xLjA1MDY2IDQ3Ljg5NTExLC0zLjgzMjQ5IDcwLjg1NDQ0LC05LjY0MjM4IDExLjc2OCwtMi45ODY5NyAyMi4zMTM2MSwtNi43NDQxIDMwLjEyODU1LC0xMS42MTM5NiAzLjkwNSwtMi40NDEwOSA3LjE2Njc2LC01LjE2NTYgOS40ODgzMiwtOC4zMTc3IDIuMzE5MSwtMy4xMzk3NzMgMy42NzQ1OCwtNi43ODQ3NzMgMy42NjU5NSwtMTAuNjg5NzczIDAuMDA0LC0xLjczMzc3NSAtMC40MDc4NywtMy4zODQ5ODcgLTEuMTcwNjMsLTQuODM2NTg3IC0xLjM0MzE1LC0yLjU1NDQ1IC0zLjYxNjY3LC00LjQzODU2MyAtNi4zMTUyOSwtNS45MTQ4IC00LjA2NTIsLTIuMjA4MiAtOS4yNjAzNiwtMy41NjczNzUgLTE0Ljg3OTQ0LC00LjQzNjExMyAtNS42MTUzNiwtMC44NjAxIC0xMS42NjMyNSwtMS4yMDAyMTIgLTE3LjM3NDc0LC0xLjIwMTQzNyB6IG0gLTMxMS43OTAzMywyLjM0MTI3NSBjIC01LjA3Njg4LDAuMDA2MSAtMTAuNjE4MzIsMS4yODI3NzUgLTE2LjI5NjUzLDMuMjM0NjYyIC04LjUxMTE2LDIuOTMzOTg4IC0xNy4zMzQwNyw3LjQyNDMxMyAtMjQuOTUzMDksMTEuODkxMjI2IC03LjYyMDIzLDQuNDcxODM3IC0xNC4wMTQzOCw4LjkwMzAwNyAtMTcuNjgyNzksMTEuNzA2Mzg3IC0wLjYyODQ1LDAuNDc5MzQgLTAuOTc5NjQsMS4yNDMzNCAtMC45NTUsMi4wMzMyMSAwLjAyNDcsMC43ODk4OCAwLjQyMTQ0LDEuNTMwNDUgMS4wNzgyMiwxLjk3MTYgbCA0Ljk1OTgxLDMuMzI3MDggYyAwLjgxNDUxLDAuNTQ3MTIgMS44ODUzNCwwLjU2MTkxIDIuNzEwOTUsMC4wMzA4IDIuOTc4MzUsLTEuOTE4NjIgOC4zMTY0NiwtNS4xNjA2NyAxNC4xMDkyOCwtNy44ODY0MSAyLjg5NDU2LC0xLjM2Mjg4IDUuOTAwMDEsLTIuNjAyNTEgOC43NDg5OCwtMy40ODExMSAyLjg0NTI2LC0wLjg4MjI5MiA1LjUzNDA0LC0xLjM4OTk4IDcuNzMyMzgsLTEuMzg2MjggMS45OTI1NSwwLjAwNjEgMy4xODE2NiwwLjU1MzI3NSAzLjg4MTU4LDEuMTM5ODI1IDAuNzA3MzIsMC41ODY1NDUgMC45MDgxNywxLjI2NDI4NSAwLjg5MzM4LDEuNDc4Njk1IDAuMDA1LDAuMzY5NjggLTAuMDkzNiwxLjEwMDQgLTAuMzM4ODYsMS45NDA4MSAtMC43MTg0LDIuNTU5MzggLTIuNTQzMzcsNi4xOTMzIC0zLjg4MTU5LDguMzc5MzEgbCAtMC4wMzA4LDAuMDYxNiAtMjkuOTc0NTIsNTQuMDM0MjEgYyAtMC4xOTcxNSwwLjMwODA3IC0wLjQ0MzYsMC42ODE1NSAtMC42Nzc3MywxLjE3MDY0IC0wLjIyNzk3LDAuNDg2NjMgLTAuNDU4MzksMS4xMjI1OSAtMC40NjIwOSwxLjk0MDggLTAuMDAxLDAuNTMzODEgMC4xNDY2NCwxLjAyODY4IDAuMzM4ODYsMS40MTcwOSAwLjM3MzM4LDAuNzMzMDYgMC44NDE2NCwxLjE2MTg5IDEuMjkzODYsMS41MDk1IDAuODAwOTgsMC41ODg2NiAxLjY2MjMyLDAuOTYxMjcgMi42NDkzNSwxLjMyNDY3IDEuNDcxMywwLjUzMTQ3IDMuMTk1MjMsMC45NTg4MiA0Ljk5MDYyLDEuMjYzMDcgMS43OTQxNiwwLjMwMDc4IDMuNjU4NTUsMC40OTE0MSA1LjM2MDI4LDAuNDkyOSAzLjQ1Mjc4LC0wLjAwMSA2LjcxMzMyLC0wLjA0NDcgOS4zMzQzMiwtMC4yNzcyNyAxLjMxNzI3LC0wLjExOTc3IDIuNDYwOCwtMC4yODIwNiAzLjQ4MTEsLTAuNTU0NTEgMC41MTM4NSwtMC4xMzkxMSAxLjAwNjc1LC0wLjMxODE2IDEuNTA5NTEsLTAuNTg1MzEgMC40ODkyLC0wLjI3MjQ1IDEuMDYzNDQsLTAuNjQyOTkgMS41MDk1MSwtMS40MTcxIGwgMC4wMzA4LC0wLjAzMDggNi44MzksLTEyLjUzODE1IGMgNi4yMjg3OCwtOS45MjgzIDE2LjAyNTM5LC0yNC4yNzA0NCAyNy4zODY3OCwtMzYuMDQzMzYgNS42OTY3LC01LjkwODY0IDExLjc2OCwtMTEuMTU1NTcgMTcuOTI5MjUsLTE0Ljg3OTQzIDYuMTY0OTYsLTMuNzMzNzIgMTIuMzc1NSwtNS45MTk3NCAxOC4zMjk3MywtNS45MTQ4MSA0LjI5ODEsLTAuMDEgOS4yMzMyNywwLjc2MDMgMTQuMDc4NDgsMC43NzAxNiAzLjI5NjI3LDAuMDAyIDYuMTQxNTQsLTAuNjk4NjkgOC41MzMzNCwtMS44NzkxOSAzLjU5ODE3LC0xLjc2OTUxIDYuMDg4NTUsLTQuNTMwOTg1IDcuNjM5OTYsLTcuMzAxMDg1IDAuNzc3NTUsLTEuMzg5OTc1IDEuMzI1OSwtMi43Nzk5NSAxLjY5NDM0LC00LjA5NzIzNyAwLjM2NzIxLC0xLjMxODUgMC41NTMyOCwtMi41NjggMC41NTQ1MSwtMy42OTY3NSAwLjAwNCwtMS40MzY4IC0wLjMyNTMxLC0yLjg1NjM1IC0xLjA0NzQxLC00LjA5NzIzOCAtMC41MzcyNywtMC45MzAzNSAtMS4yODI3OCwtMS43NTEwMjUgLTIuMTU2NDQsLTIuNDAyODg3IC0xLjMxNzI4LC0wLjk3ODQgLTIuOTE0MjgsLTEuNjExNzg4IC00Ljc0NDE2LC0yLjAzMzIxMyAtMS44MzIzNywtMC40MjAyIC0zLjkwMTMyLC0wLjYxNDg4NyAtNi4yODQ0OSwtMC42MTYxMjUgLTYuNTg2MzgsMC4wMTIzOCAtMTMuNjE3NiwyLjMzNjM1IC0yMC43MDE4MSw1LjgyMjM4OCAtMTAuNjE3MDgsNS4yNDQ0NjIgLTIxLjM4Njk1LDEzLjIxMzQyNSAtMzAuNTI5MDMsMjAuODI1MDQ3IC00LjA0OTIsMy4zNzI4OCAtNy43MDcsNi42MTk4OSAtMTAuOTM2MjIsOS41ODA3NSBsIDguMDA5NjIsLTE0LjkxMDIzNSAwLjAzMDgsLTAuMDMwODEgYyAxLjE2OTQsLTIuMjIwNTEzIDIuMTQxNjUsLTQuMjgwODM4IDIuODY0OTgsLTYuMTYxMjUgMC4zNjEwNSwtMC45NDE0NSAwLjY4MDIxLC0xLjg1OTQ3NSAwLjg5MzM5LC0yLjcxMDk2MyAwLjIxMDcxLC0wLjg1Mzk1IDAuMzM2NCwtMS42NjM1MzcgMC4zMzg4NiwtMi40OTUzIDAuMDExMSwtMS43OTUzODcgLTAuNTUyMDQsLTMuNTA1NzYyIC0xLjYwMTkzLC00Ljg2NzQgLTAuNzgwMDEsLTEuMDI1MjI1IC0xLjc5MjkyLC0xLjg1MDgzNyAtMi45MjY1OCwtMi40OTUzIC0xLjcwNTQ0LC0wLjk2NjA4NyAtMy43MTE1NSwtMS41NzExMjUgLTUuOTc2NDMsLTEuOTcxNiAtMi4yNjM2NCwtMC4zOTY3ODcgLTQuODAwODUsLTAuNTg0MDg3IC03LjU3ODM0LC0wLjU4NTMyNSB6IE0gMzgxLjkzNyw4Ni4yMDAzMjcgYyA0LjY2NDA4LC0wLjAwODYgOC4yMDY4LDAuODE4MjEzIDEwLjMyMDExLDIuMDAyNCAxLjA2MzQzLDAuNTg5MDI1IDEuNzU5NjYsMS4yMzk2NSAyLjE4NzI0LDEuODc5MTg4IDAuNDI2MzYsMC42NDU3IDAuNjA5OTYsMS4yODQgMC42MTYxMywyLjA5NDgyNSAtMC4wMDQsMi4yMzAzNzUgLTAuNTkxNDgsNC4yNDAxNzUgLTEuNzI1MTUsNi4yMjI4NzUgLTEuOTc0MDcsMy40NTg5MjUgLTUuNzg0MTksNi43NDE2MzUgLTEwLjk5Nzg0LDkuNTgwNzU1IC03LjgwNTA3LDQuMjczNDUgLTE4LjYyNzk0LDcuNTcwOTQgLTMwLjMxMzM4LDkuODI3MiAtMTAuMTY1ODYsMS45Njk5MyAtMjAuOTkwNjMsMy4xOTI4OCAtMzEuMTE0MzUsMy43Mjc1NiAxLjUyMzcsLTIuMjQzNjEgMy41NzM4OCwtNC44MDUzNyA2LjA2ODg0LC03LjQ1NTEzIDYuMDE4MzEsLTYuNDEyNjQgMTQuNTQ1NSwtMTMuNDUzNzEgMjQuMTgyOTQsLTE4LjgyMjYzNSA5LjYzODY2LC01LjM4IDIwLjM4MTQyLC05LjA2NTY2MiAzMC43NzU0NiwtOS4wNTcwMzcgeiBtIDE0NC41NzM4OCwwIGMgNC42NjQwNiwtMC4wMDg2IDguMjEyOTUsMC44MTk0MzggMTAuMzIwMSwyLjAwMjQgMS4wNTk3MywwLjU4Nzc4OCAxLjc2MDg5LDEuMjM4NDEzIDIuMTg3MjQsMS44NzkxODggMC40MjM5LDAuNjQ1NyAwLjYwOTk3LDEuMjgyNzc1IDAuNjE2MTIsMi4wOTQ4MjUgLTAuMDA0LDIuMjMxNjEyIC0wLjU5MDI0LDQuMjQwMTc1IC0xLjcyNTE1LDYuMjIyODc1IC0xLjk3MjgyLDMuNDU4OTI1IC01Ljc4NTQxLDYuNzQxNjM1IC0xMC45OTc4NCw5LjU4MDc1NSAtNy44MDI2MSw0LjI3MzQ1IC0xOC41OTk2LDcuNTcwOTQgLTMwLjI4MjU3LDkuODI3MiAtMTAuMTc0OTYsMS45NzE5MSAtMjEuMDEyOTksMy4xOTM3MSAtMzEuMTQ1MTQsMy43Mjc1NiAxLjUyMzYzLC0yLjI0MzYxIDMuNTczODYsLTQuODA1MzcgNi4wNjg4MywtNy40NTUxMyA2LjAxOTU1LC02LjQxMjY0IDE0LjU3NTA3LC0xMy40NTM3MSAyNC4yMTM3MywtMTguODIyNjM1IDkuNjQxMTQsLTUuMzggMjAuMzQ1NywtOS4wNjU2NjIgMzAuNzQ0NjgsLTkuMDU3MDM3IHoiIHN0eWxlPSJmaWxsOiNjZDFlMjU7ZmlsbC1vcGFjaXR5OjE7ZmlsbC1ydWxlOm5vbnplcm87c3Ryb2tlOm5vbmUiIC8+Cgo8L3N2Zz4K";
const IMG_ORANGE = "data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0idXRmLTgiPz4KPCEtLSBHZW5lcmF0b3I6IEFkb2JlIElsbHVzdHJhdG9yIDE4LjAuMCwgU1ZHIEV4cG9ydCBQbHVnLUluIC4gU1ZHIFZlcnNpb246IDYuMDAgQnVpbGQgMCkgIC0tPgo8IURPQ1RZUEUgc3ZnIFBVQkxJQyAiLS8vVzNDLy9EVEQgU1ZHIDEuMS8vRU4iICJodHRwOi8vd3d3LnczLm9yZy9HcmFwaGljcy9TVkcvMS4xL0RURC9zdmcxMS5kdGQiPgo8c3ZnIHZlcnNpb249IjEuMSIgaWQ9IkxheWVyXzEiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiIHg9IjBweCIgeT0iMHB4IgoJIHdpZHRoPSIyODMuNXB4IiBoZWlnaHQ9IjI4My41cHgiIHZpZXdCb3g9IjAgMCAyODMuNSAyODMuNSIgZW5hYmxlLWJhY2tncm91bmQ9Im5ldyAwIDAgMjgzLjUgMjgzLjUiIHhtbDpzcGFjZT0icHJlc2VydmUiPgo8Zz4KCTxyZWN0IHg9IjAiIHk9IjAiIGZpbGw9IiNGRjc5MDAiIHdpZHRoPSIyODMuNSIgaGVpZ2h0PSIyODMuNSIvPgoJPGc+CgkJPHBhdGggZmlsbD0iI0ZGRkZGRiIgZD0iTTExMS4yLDI1NmMtNCwyLjYtOC40LDMuOS0xMywzLjljLTcuNCwwLTExLjctNC45LTExLjctMTEuNWMwLTguOCw4LjEtMTMuNSwyNC44LTE1LjR2LTIuMgoJCQljMC0yLjktMi4yLTQuNS02LjItNC41Yy00LDAtNy4zLDEuNi05LjYsNC41bC03LTRjMy43LTUuMSw5LjMtNy43LDE2LjgtNy43YzEwLjMsMCwxNi4xLDQuNSwxNi4xLDExLjdjMCwwLDAsMjguNSwwLDI4LjZoLTkuMgoJCQlMMTExLjIsMjU2eiBNOTYuNiwyNDcuN2MwLDIuNiwxLjcsNS4xLDQuNyw1LjFjMy4zLDAsNi40LTEuNCw5LjYtNC4ydi05LjNDMTAxLjIsMjQwLjYsOTYuNiwyNDMsOTYuNiwyNDcuN3oiLz4KCQk8cGF0aCBmaWxsPSIjRkZGRkZGIiBkPSJNMTI5LjUsMjIxLjFsOC42LTEuMmwwLjksNC43YzQuOS0zLjUsOC43LTUuNCwxMy42LTUuNGM4LjEsMCwxMi4zLDQuMywxMi4zLDEyLjh2MjcuNWgtMTAuNHYtMjUuNwoJCQljMC00LjgtMS4zLTctNS03Yy0zLjEsMC02LjIsMS40LTkuNyw0LjR2MjguM2gtMTAuM1YyMjEuMXoiLz4KCQk8cGF0aCBmaWxsPSIjRkZGRkZGIiBkPSJNMjMzLjcsMjYwLjJjLTExLjYsMC0xOC42LTcuNS0xOC42LTIwLjVjMC0xMy4xLDctMjAuNiwxOC40LTIwLjZjMTEuNCwwLDE4LjIsNy4yLDE4LjIsMjAuMQoJCQljMCwwLjctMC4xLDEuNC0wLjEsMmgtMjYuM2MwLjEsNy41LDMuMiwxMS4yLDkuMywxMS4yYzMuOSwwLDYuNS0xLjYsOC45LTUuMWw3LjYsNC4yQzI0Ny44LDI1Ny4yLDI0MS44LDI2MC4yLDIzMy43LDI2MC4yegoJCQkgTTI0MS41LDIzNC41YzAtNS4zLTMtOC40LTcuOS04LjRjLTQuNywwLTcuNiwzLTgsOC40SDI0MS41eiIvPgoJCTxwYXRoIGZpbGw9IiNGRkZGRkYiIGQ9Ik0zNC45LDI2MC42Yy0xMC4zLDAtMTkuNS02LjUtMTkuNS0yMC44YzAtMTQuMyw5LjMtMjAuOCwxOS41LTIwLjhjMTAuMywwLDE5LjUsNi41LDE5LjUsMjAuOAoJCQlDNTQuNCwyNTQuMSw0NS4yLDI2MC42LDM0LjksMjYwLjZ6IE0zNC45LDIyNy43Yy03LjcsMC05LjIsNy05LjIsMTJjMCw1LjEsMS40LDEyLDkuMiwxMmM3LjgsMCw5LjItNyw5LjItMTIKCQkJQzQ0LjEsMjM0LjcsNDIuNiwyMjcuNywzNC45LDIyNy43eiIvPgoJCTxwYXRoIGZpbGw9IiNGRkZGRkYiIGQ9Ik02MS41LDIyMGg5Ljl2NC42YzEuOS0yLjUsNi41LTUuNSwxMC45LTUuNWMwLjQsMCwwLjksMCwxLjMsMC4xdjkuN2MtMC4yLDAtMC4zLDAtMC41LDAKCQkJYy00LjUsMC05LjUsMC43LTExLDQuMnYyNi4ySDYxLjVWMjIweiIvPgoJCTxwYXRoIGZpbGw9IiNGRkZGRkYiIGQ9Ik0xOTAuMywyNTFjNy45LTAuMSw4LjUtOC4xLDguNS0xMy4zYzAtNi4yLTMtMTEuMi04LjYtMTEuMmMtMy43LDAtNy45LDIuNy03LjksMTEuNgoJCQlDMTgyLjQsMjQzLDE4Mi43LDI1MSwxOTAuMywyNTF6IE0yMDguOSwyMTkuOXYzNy40YzAsNi42LTAuNSwxNy40LTE5LjMsMTcuNmMtNy44LDAtMTQuOS0zLjEtMTYuNC05LjhsMTAuMi0xLjYKCQkJYzAuNCwxLjksMS42LDMuOSw3LjQsMy45YzUuNCwwLDgtMi42LDgtOC43di00LjZsLTAuMS0wLjFjLTEuNiwyLjktNC4yLDUuNy0xMC4yLDUuN2MtOS4yLDAtMTYuNC02LjQtMTYuNC0xOS43CgkJCWMwLTEzLjIsNy41LTIwLjYsMTUuOS0yMC42YzcuOSwwLDEwLjgsMy42LDExLjUsNS41bC0wLjEsMGwwLjktNC43SDIwOC45eiIvPgoJCTxwYXRoIGZpbGw9IiNGRkZGRkYiIGQ9Ik0yNTUuNywyMDYuOGgtNC4xdjExLjNoLTIuMnYtMTEuM2gtNC4xdi0xLjdoMTAuM1YyMDYuOHogTTI3Mi43LDIxOC4xaC0yLjJ2LTEwLjloLTAuMWwtNC4zLDEwLjloLTEuNAoJCQlsLTQuMy0xMC45aC0wLjF2MTAuOWgtMi4ydi0xM2gzLjNsMy45LDkuOWwzLjgtOS45aDMuM1YyMTguMXoiLz4KCTwvZz4KPC9nPgo8L3N2Zz4K";
const IMG_SFR = "data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiIHN0YW5kYWxvbmU9Im5vIj8+CjxzdmcKICAgeG1sbnM6ZGM9Imh0dHA6Ly9wdXJsLm9yZy9kYy9lbGVtZW50cy8xLjEvIgogICB4bWxuczpjYz0iaHR0cDovL2NyZWF0aXZlY29tbW9ucy5vcmcvbnMjIgogICB4bWxuczpyZGY9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkvMDIvMjItcmRmLXN5bnRheC1ucyMiCiAgIHhtbG5zOnN2Zz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciCiAgIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIKICAgeG1sbnM6c29kaXBvZGk9Imh0dHA6Ly9zb2RpcG9kaS5zb3VyY2Vmb3JnZS5uZXQvRFREL3NvZGlwb2RpLTAuZHRkIgogICB4bWxuczppbmtzY2FwZT0iaHR0cDovL3d3dy5pbmtzY2FwZS5vcmcvbmFtZXNwYWNlcy9pbmtzY2FwZSIKICAgd2lkdGg9IjEwMDAiCiAgIGhlaWdodD0iMTAwMC4wMDA0IgogICB2aWV3Qm94PSIwIDAgMTAwMCAxMDAwLjAwMDQiCiAgIHZlcnNpb249IjEuMSIKICAgaWQ9InN2ZzYiCiAgIHNvZGlwb2RpOmRvY25hbWU9IlNGUi5zdmciCiAgIHN0eWxlPSJmaWxsOm5vbmUiCiAgIGlua3NjYXBlOnZlcnNpb249IjAuOTIuNCAoNWRhNjg5YzMxMywgMjAxOS0wMS0xNCkiPgogIDxtZXRhZGF0YQogICAgIGlkPSJtZXRhZGF0YTEyIj4KICAgIDxyZGY6UkRGPgogICAgICA8Y2M6V29yawogICAgICAgICByZGY6YWJvdXQ9IiI+CiAgICAgICAgPGRjOmZvcm1hdD5pbWFnZS9zdmcreG1sPC9kYzpmb3JtYXQ+CiAgICAgICAgPGRjOnR5cGUKICAgICAgICAgICByZGY6cmVzb3VyY2U9Imh0dHA6Ly9wdXJsLm9yZy9kYy9kY21pdHlwZS9TdGlsbEltYWdlIiAvPgogICAgICAgIDxkYzp0aXRsZT48L2RjOnRpdGxlPgogICAgICA8L2NjOldvcms+CiAgICA8L3JkZjpSREY+CiAgPC9tZXRhZGF0YT4KICA8ZGVmcwogICAgIGlkPSJkZWZzMTAiIC8+CiAgPHNvZGlwb2RpOm5hbWVkdmlldwogICAgIHBhZ2Vjb2xvcj0iI2ZmZmZmZiIKICAgICBib3JkZXJjb2xvcj0iIzExMTExMSIKICAgICBib3JkZXJvcGFjaXR5PSIxIgogICAgIG9iamVjdHRvbGVyYW5jZT0iMTAiCiAgICAgZ3JpZHRvbGVyYW5jZT0iMTAiCiAgICAgZ3VpZGV0b2xlcmFuY2U9IjEwIgogICAgIGlua3NjYXBlOnBhZ2VvcGFjaXR5PSIwIgogICAgIGlua3NjYXBlOnBhZ2VzaGFkb3c9IjIiCiAgICAgaW5rc2NhcGU6d2luZG93LXdpZHRoPSIxOTIwIgogICAgIGlua3NjYXBlOndpbmRvdy1oZWlnaHQ9IjEwMTciCiAgICAgaWQ9Im5hbWVkdmlldzgiCiAgICAgc2hvd2dyaWQ9ImZhbHNlIgogICAgIGZpdC1tYXJnaW4tdG9wPSIwIgogICAgIGZpdC1tYXJnaW4tbGVmdD0iMCIKICAgICBmaXQtbWFyZ2luLXJpZ2h0PSIwIgogICAgIGZpdC1tYXJnaW4tYm90dG9tPSIwIgogICAgIGlua3NjYXBlOnpvb209IjAuNDc0MDgyOTYiCiAgICAgaW5rc2NhcGU6Y3g9IjE5My4zMzIxIgogICAgIGlua3NjYXBlOmN5PSI5My40ODgxODciCiAgICAgaW5rc2NhcGU6d2luZG93LXg9IjE5MTIiCiAgICAgaW5rc2NhcGU6d2luZG93LXk9Ii04IgogICAgIGlua3NjYXBlOndpbmRvdy1tYXhpbWl6ZWQ9IjEiCiAgICAgaW5rc2NhcGU6Y3VycmVudC1sYXllcj0ic3ZnNiIgLz4KICA8cGF0aAogICAgIGQ9Ik0gOTk5Ljk5OTk4LDAgSCAwIHYgMTAwMC4wMDA0IGggOTk5Ljk5OTk4IHoiCiAgICAgaWQ9InBhdGgyIgogICAgIGlua3NjYXBlOmNvbm5lY3Rvci1jdXJ2YXR1cmU9IjAiCiAgICAgc3R5bGU9ImZpbGw6I2UyMDAxYTtzdHJva2Utd2lkdGg6MjIuNzI3MjgxNTciIC8+CiAgPHBhdGgKICAgICBkPSJNIDQ5NC4zOTA2OSw2NDYuOTM0MzcgViAzMzcuODI1MTUgaCAxODguOTUyMzYgdiA0OC44MjUwMiBIIDU0NS4yNjM0NCB2IDg0LjY2ODIyIGggMTE4Ljg4NjQyIHYgNDcuOTc5NTYgSCA1NDUuMjYzNDQgdiAxMjcuNjM2NDIgeiBtIDQwMy40NDMzNiwwIC02OS4xNDU0OSwtMTI0LjQ2MTQyIEggNzc3LjA0MDgxIFYgNjQ2LjkzNDM3IEggNzI2LjE3MDM0IFYgMzM3LjgyNTE1IGggMTE0LjE2MTQxIGMgNDUuOTMxODQsMCAxMDcuMjQ1NSwxMi45MTEzNyAxMDcuMjQ1NSw4OS44MTgyMiAwLDUyLjI4NDExIC0yNy4wOTMxOSw3Ni40ODQxMiAtNjkuODUyMyw4Ny43NzI3NiBsIDgwLjM2NTk0LDEzMS41MTgyNCBIIDg5Ny42OTMxNCBaIE0gODM0LjEyMjY2LDQ3Ni4yNTcwMiBjIDQ2LjA3Mjc0LDAgNjAuNTM2MzgsLTE5LjY4NDA5IDYwLjUzNjM4LC00OS4xNzcyOSAwLC0xOS40NzUwMSAtOC43NDc3MywtNDMuNjA0NTYgLTU4Ljc3Mjc1LC00My42MDQ1NiBoIC01OC43NzUwMiB2IDkyLjc4MTg1IHogTSAzMjYuMzk1MTcsNDU5LjI1MjQ3IGMgLTM2LjY4ODY2LC0xMC4zIC00MC45OTMyLC0yOS42MzE4MyAtNDAuOTkzMiwtNDIuMTkwOTMgMCwtMjMuOTkwOTEgMTguNTU2ODIsLTQwLjA3NzI5IDUyLjAwMDAyLC00MC4wNzcyOSAyMy4wNzI3NCwwIDQzLjQ2MzY1LDkuODc3MjggNTguMzUwMDIsMjkuNTYzNjUgbCA0MC4yODg2NiwtMjMuNDk1NDYgYyAtMTkuNTQzMTksLTI4LjcxNTkyIC00OS44MTM2NiwtNTIuNjM2MzkgLTk4Ljc3OTU5LC01Mi42MzYzOSAtNTcuNzg2MzksMCAtMTA1LjIwMDA1LDM1LjkxMzY1IC0xMDUuMjAwMDUsODguOTAyMzEgMCw1Mi45ODg2NiA0NC44MDQ1Nyw3NS45MTgyMiA5Mi41NzA1LDg5LjMyNTA0IDAsMCAyMS45NDMxOSw2LjM1IDIyLjE1NDU1LDYuNDIwNDYgNDAuOTkzMiwxMC43OTU0NiA0NC4xNjgyLDI5LjM1MjI4IDQ0LjE2ODIsNDUuMzY4MiAwLDI5LjI3OTU2IC0zMC42OTA5Miw0Ny40MTM2NiAtNTcuMjIwNDcsNDcuNDEzNjYgLTI2LjUyOTU2LDAgLTQ5Ljc0MzIxLC05LjEwMjI4IC02Ny41OTMyMiwtNDAuNzgxODQgbCAtNDAuMjg4NjUsMjMuOTg4NjUgYyAyNi4xMDY4Myw0NC44NzUwMiA1Ny40MzQxMiw2My4xNTAwMiAxMDguMTYzNjgsNjMuMTUwMDIgNTUuOTUyMywwIDExMC4wNjgyMywtNDIuNjg4NjUgMTEwLjA2ODIzLC05Ni4wMjk1OCAwLC02My4xNDc3NiAtNTEuMjIyNzUsLTgwLjk5Nzc2IC05NS41MzQxMywtOTIuNTAwMDQgLTAuMjExMzYsMCAtMjIuMDg0MSwtNi4zNSAtMjIuMDg0MSwtNi4zNSB6IgogICAgIGlkPSJwYXRoNCIKICAgICBpbmtzY2FwZTpjb25uZWN0b3ItY3VydmF0dXJlPSIwIgogICAgIHN0eWxlPSJmaWxsOiNmZmZmZmY7c3Ryb2tlLXdpZHRoOjIyLjcyNzI4MTU3IiAvPgo8L3N2Zz4K";
const IMG_BBOX = "data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBlbmNvZGluZz0iVVRGLTgiIHN0YW5kYWxvbmU9Im5vIj8+CjwhRE9DVFlQRSBzdmcgUFVCTElDICItLy9XM0MvL0RURCBTVkcgMS4xLy9FTiIgImh0dHA6Ly93d3cudzMub3JnL0dyYXBoaWNzL1NWRy8xLjEvRFREL3N2ZzExLmR0ZCI+CjwhLS0gQ3JlYXRlZCB3aXRoIElua3NjYXBlIChodHRwOi8vd3d3Lmlua3NjYXBlLm9yZy8pIGJ5IE1hcnN1cGlsYW1pIC0tPgo8c3ZnCiAgIHhtbG5zOnN2Zz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciCiAgIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIKICAgdmVyc2lvbj0iMS4xIgogICB3aWR0aD0iMTAyNCIKICAgaGVpZ2h0PSIzMzAiCiAgIHZpZXdCb3g9Ii03Ljk4MjM4MTQgLTcuOTgyMzgxNCA4NzYuNDQ5MjYyOCAyODIuMDQ0MTQyOCIKICAgaWQ9InN2ZzMzNjQiPgogIDxkZWZzCiAgICAgaWQ9ImRlZnMzMzY2IiAvPgogIDxwYXRoCiAgICAgZD0ibSA1MDIuMTc2LDk3Ljc5NDAwMSBjIDAuMzk4LDAuMTAyIDAuODE1LDAuMTU2IDEuMjQ1LDAuMTU1IDIuNzg1LDAgNS4wNDYsLTIuMjY1IDUuMDQ2LC01LjA2IDAuMDAyLC0wLjA2MyAtMC4wMDMsLTAuMTI1IC0wLjAwMywtMC4xODggMCwtMS42MjcgLTEuMDI3LC00LjAzIC0zLjAwOCwtNS4yNiAtNC44ODUsLTMuMzgyIC0xMi4zMzgsLTQuNjUgLTE4LjgyNiwtNC42NSAtNi40OTYsMCAtMTMuMzY1LDEuNjQyIC0xNy42MzMsNC44NzkgLTQuMzE4LDMuMjc5IC02LjUwNiw3LjkwMyAtNi41MDYsMTMuNzQwOTk5IDAsMTAuNzAxIDcuOTEyLDE4LjQ3OSAyMy41MiwyMS43MDEgNi44OTUsMS40NDUgMTQuNDEsNC45OTMgMTQuNDEsMTEuMTM0IDAsMy4xIC0xLjQ3Nyw2LjQ3IC0zLjk4Niw4LjI4NSAtNC4wMjEsMi45MjQgLTkuODMyLDMuNTA2IC0xMi42ODgsMy41MjcgLTMuNzcsMC4wMzIgLTkuNjg0LC0wLjc4OSAtMTQuNjY4LC0zLjU4MiAtMC4yMTUsLTAuMTUgLTAuNDQ4LC0wLjI3NiAtMC42ODgsLTAuNDA2IC0wLjc3LC0wLjQyMiAtMS42NTIsLTAuNjYzIC0yLjU5MiwtMC42NjMgLTIuOTg1LDAgLTUuNDA1LDIuNDI3IC01LjQwNSw1LjQyNSAwLDEuMjc1IDAuNDM4LDIuNDQ3IDEuMTczLDMuMzczIDAuNDQ1LDAuNjA1IDEuMDAyLDEuMTUgMS42NjgsMS41NjYgNi43MzgsNC42NjUgMTYuMzM0LDUuMzY4IDIwLjY5Nyw1LjM2OCA0LjEyMSwwIDguMTE5LC0wLjg1MyAxMi41MzMsLTIuMjE5IDMuMTcsLTAuOTg0IDUuOTE4LC0yLjQxOCA4LjE3NiwtNC4yNzIgMi4yNTQsLTEuODU1IDQuMDQ3LC00LjEyNSA1LjMyNCwtNi43NDQgMS4yNzksLTIuNjI2IDIuMTkxLC02LjUyNiAyLjE5MSwtOS42NTggMCwtMTQuMzU0IC0xMi43NDQsLTIwLjAyOCAtMjMuODY3LC0yMi4xOTYgLTkuNDQ5LC0xLjk2MSAtMTQuMjM2LC02LjAxNyAtMTQuMjM2LC0xMC42MzkgMCwtMS4zMzggMC4zMzIsLTIuNTA0OTk5IDAuOTg4LC0zLjQ3Mzk5OSAwLjY3OCwtMC45ODggMS41NDMsLTEuNzggMi41ODQsLTIuMzU0IDEuMDY4LC0wLjU4NyAyLjMyLC0xLjAyMSAzLjcxNSwtMS4yOTMgMS40MywtMC4yNzIgMy4wMjEsLTAuNDIzIDUuMjg5LC0wLjQxNCAzLjIwMSwwLjAxMyAxMC4wMSwxLjQ1OSAxMi45NDksMi45MTIgMC44MjQsMC40MDYgMS43MDMsMC43ODUgMi41OTgsMS4wMDYgbCAwLDAgeiBtIC01Mi40NDEsLTUuNjM4IGMgLTguMDcxLC05LjQ2IC0yMS4wMzYsLTkuMzc1IC0yMy42ODksLTkuMzYgLTIuNDU1LDAuMDE0IC0xNS4yODIsMC4wNzYgLTIzLjA0Niw5LjM2IC0zLjUxNyw0LjIwNiAtNC45MTEsOC44MTM5OTkgLTUuODc1LDEyLjg3OTk5OSAtMS4yMTIsNS4xMTQgLTEuMzcxLDkuODMzIC0xLjM3MSwxNC44OSAwLDkuNTEzIDAuODEzLDIwLjQ1NyA3LjI0NywyNy44NTIgNi40NDQsNy40MTQgMTUuNzUzLDkuMzYxIDIzLjM2Nyw5LjM2MSA4LjQxNCwwIDE3LjU3MiwtMC42OTcgMjQuMzA5LC01LjM0NSAxLjMxMSwtMC44MTMgMi4yMTQsLTIuMTM2IDIuNjYyLC0zLjQwNiAwLjIyLC0wLjU3OCAwLjM0LC0xLjIwNSAwLjM0LC0xLjg2IDAsLTIuODkyIC0yLjM0MSwtNS4yMzIgLTUuMjMsLTUuMjMyIC0wLjY3NCwwIC0xLjMwOSwwLjE0NyAtMS45MDcsMC4zNTggLTAuMzM5LDAuMTE5IC0wLjc2NywwLjM3NyAtMS43MSwwLjg3OSAtNC45NzcsMi43ODMgLTkuNzI3LDQuMDc0IC0xOC40NjMsMy44NzMgLTUuODcxLDAgLTExLjQwNiwtMS42MDggLTE1LjA0OSwtNi4xNjUgLTMuNDAzLC00LjI1NCAtMy45MTYsLTExLjAxOSAtMy45OTEsLTE4LjUwMyBsIDQzLjg1MSwwIGMgMy4yODYsMCA1Ljk0NywtMi42NjEgNS45NDcsLTUuOTQ1IC0wLjAwMiwtMTUuOTk4OTk5IC03LjM5MiwtMjMuNjM2OTk5IC03LjM5MiwtMjMuNjM2OTk5IGwgMCwwIHogTSA0MDcuNjE1LDExMS41MjcgYyAtMC4wMjQsLTEuMTk5IC0wLjE3NiwtOS41NTkgNi42NjksLTE0LjY3Mzk5OSA0LjE4MSwtMy4xMjQgOC43NDksLTMuMzMyIDExLjUzOCwtMy4zMzIgMi43ODgsMCA4LjA2LC0wLjEwOSAxMi42OTEsMy40MDYgNi44NDYsNS4xOTU5OTkgNi45MTIsMTMuNDM4OTk5IDYuODg5LDE0LjU5OTk5OSBsIC0zNy43ODcsMCAwLDAgeiBNIDM4Ni43OTcsOTAuMDgyMDAxIGMgMCwtMy4xIC0yLjUxMiwtNS42MTEgLTUuNjEsLTUuNjExIC0zLjA5OSwwIC01LjYxMSwyLjUxMSAtNS42MTEsNS42MTEgTCAzNzUuNTY3LDE0Mi44MDcgYyAwLDAuOTU1IC0wLjY5OSwxLjgzIC0xLjQyMiwyLjEyNiAtMC43MjMsMC4yOTYgLTMuODMzLDEuNTExIC0xNC40MjUsMS41MTEgLTUuMzEzLDAgLTEwLjk0NCwtMi4xMjIgLTE0LjM5LC02LjY3NyAtMy40NzUsLTQuNTk1IC0zLjg5NCwtMTIuNTk5IC0zLjg5NCwtMjAuNzkgbCAtMTBlLTQsLTI4Ljg5NDk5OSBjIDAsLTMuMSAtMi41MTIsLTUuNjExIC01LjYxLC01LjYxMSAtMy4wOTksMCAtNS42MTEsMi41MTEgLTUuNjExLDUuNjExIEwgMzMwLjIxLDExOC45NTUgYyAwLDEwLjA5IDAuNjM3LDIwLjkyOCA3LjE5MywyOC44NjIgNS43MjcsNi45MyAxNS4zMTQsOS4zNTkgMjIuMzE4LDkuMzU5IDQuNDQ0LDAgMTQuMTY3LDAuMzA4IDIyLjkyOSwtMi45NTEgMi40MTEsLTAuODA4IDQuMTMyLC0zLjkzOSA0LjEzMiwtNi42MjEgbCAwLjAxNSwtNTcuNTIxOTk5IDAsMCB6IG0gLTY1LjI5NCwyLjkzNSBjIDAsLTIuNDUzIC0xLjQ1LC00LjU2NSAtMy41MzcsLTUuNTI4IC05LjQ4LC00LjA3MyAtMjAuMjMyLC00LjY3MSAtMjUuMDk2LC00LjY3MSAtNy40MDMsMCAtMTYuOTIzLDEuOTIzIC0yMy4zNjcsOS4zMzkgLTYuNDM0LDcuMzkyIC03LjM1OSwxOC42OTg5OTkgLTcuMzU5LDI4Ljc4OTk5OSAwLDEwLjA5MSAwLjkyNSwxOS4zOTEgNy4zNTksMjYuNzg1IDYuNDQ0LDcuNDE1IDE1LjczLDkuNDE4IDIzLjM2Nyw5LjQxOCA3LjAyOSwwIDE0Ljc4NSwtMy4xNTEgMTcuMjM4LC01LjgxNiBsIDAsOS42MzggYyAwLDUuMTc2IC0xLjIzNSw5LjI2IC0zLjcyMywxMi4xMjkgLTIuNDU5LDIuODQzIC01Ljk1Miw0LjI4MyAtMTAuMzc5LDQuMjgzIC0yLjkyMywwIC01Ljk0NywtMC4zODMgLTguOTkxLC0xLjEzMSAtMy4wMjYsLTAuNzQ4IC04LjE1OCwtMy4xOTEgLTkuOTc3LC00LjA2NyAtMS44MTksLTAuODc1IC01LjE4NywtMC4yMDIgLTYuNzE2LDIuMjU5IC0xLjUyOSwyLjQ2MiAtMC41MTIsNi4xMzcgMS44OTUsNy40NiAyLjQwNywxLjMyNCA1LjQ2NCwzLjEzMiAxMS44NzYsNC43ODYgNC4wOTEsMS4wNTUgOC4xLDEuNTUgMTEuOTEyLDEuNTUgNC4xODMsMCA3LjkxOCwtMC42NzMgMTEuMTAzLC0yLjA4MSAzLjE4NiwtMS40MDQgNS44NzMsLTMuMzQ0IDcuOTgzLC01Ljc2NCAyLjEwNSwtMi40MDggMy43MTksLTUuMzQyIDQuNzk3LC04LjcwMiAxLjA3MiwtMy4zMzQgMS42MTUsLTYuOTQ3IDEuNjE1LC0xMC43MjMgbCAwLC02Ny45NTM5OTkgMCwwIHogTSAzMDkuOTYxLDEzMy44NTQgYyAwLDQuMDQyIC0xLjcwNCw2Ljc2NCAtMy42MTMsOC41NiAtMi4zNTcsMi4yMTEgLTcuNjA1LDQuMDI1IC0xMy40NzcsNC4wMjUgLTUuODcxLDAgLTExLjQwNiwtMS42ODggLTE1LjA0OSwtNi4yNDUgLTMuNjc2LC00LjU5NCAtNC4xMTQsLTExLjA1NyAtNC4xMTQsLTE5LjI0OCAwLC04LjE5MiAwLjQzOCwtMTYuNjYxIDQuMTE0LC0yMS4yNTQ5OTkgMy42NDMsLTQuNTU2IDkuMywtNi4xODcgMTUuMDQ5LC02LjE4NyA0LjQ1OSwwIDEwLjUzLDAuOTY3IDE1LjU5MywyLjc1MiAwLjg3MywwLjMwNCAxLjQ5OCwxLjEzNCAxLjQ5OCwyLjExIGwgMCwzNS40ODc5OTkgLTEwZS00LDAgeiBtIC03Ny45ODQsNC4wMTEgYyAtMC4zMTUsMC42NjYgLTAuOTg0LDEuMDkxIC0xLjcwNywxLjA4NiAtMC44NzgsLTAuMDA3IC0xLjUxNCwtMC45MjUgLTEuNzUxLC0xLjI2NSAtMS43ODUsLTIuNTU1IC0xNS43MjcsLTQxLjIwMTk5OSAtMTguNzUsLTQ5LjU5ODk5OSAtMS4wNTUsLTIuODQ1IC00LjI2MSwtNC4zMTcgLTcuMTAxLC0zLjI2OCAtMi44MzMsMS4wNDcgLTQuMzEyLDQuMjM3IC0zLjI3OCw3LjA4MSBMIDIxNy41MTMsMTM5Ljk2NCBjIDIuMTI2LDUuNjg0IDUuMTg5LDguOTA2IDkuNjgzLDEwLjUyIGwgLTExLjAxNiwyOS4xNzggYyAtMS4wOTEsMi44NzUgMC4zNTUsNi4wOSAzLjIzMiw3LjE4MiAyLjg3NiwxLjA5MiA2LjA5MiwtMC4zNTQgNy4xODMsLTMuMjI5IGwgMzQuNzA4LC05MS42NzQ5OTkgYyAxLjA1MywtMi44MzUgLTAuMzkzLC02LjAyOCAtMy4xOTksLTcuMTAzIC0yLjgzLC0xLjA4NCAtNi4wNjYsMC4zNiAtNy4xNTEsMy4yMTEgbCAtMTguOTc2LDQ5LjgxNjk5OSAwLDAgeiBNIDE5Mi4xNzMsOTAuMDgyMDAxIGMgMCwtMy4xIC0yLjUxMiwtNS42MTEgLTUuNjEsLTUuNjExIC0zLjA5OSwwIC01LjYxMSwyLjUxMSAtNS42MTEsNS42MTEgTCAxODAuOTQzLDE0Mi44MDcgYyAwLDAuOTU1IC0wLjY5OSwxLjgzIC0xLjQyMiwyLjEyNiAtMC43MjMsMC4yOTYgLTMuODMyLDEuNTExIC0xNC40MjUsMS41MTEgLTUuMzEzLDAgLTEwLjk0NCwtMi4xMjIgLTE0LjM5LC02LjY3NyAtMy40NzUsLTQuNTk1IC0zLjg5NCwtMTIuNTk5IC0zLjg5NCwtMjAuNzkgbCAtMC4wMDEsLTI4Ljg5NDk5OSBjIDAsLTMuMSAtMi41MTIsLTUuNjExIC01LjYxLC01LjYxMSAtMy4wOTksMCAtNS42MTEsMi41MTEgLTUuNjExLDUuNjExIEwgMTM1LjU4NiwxMTguOTU1IGMgMCwxMC4wOSAwLjYzNywyMC45MjggNy4xOTMsMjguODYyIDUuNzI2LDYuOTMgMTUuMzE0LDkuMzU5IDIyLjMxOCw5LjM1OSA0LjQ0NCwwIDE0LjE2NywwLjMwOCAyMi45MjksLTIuOTUxIDIuNDExLC0wLjgwOCA0LjEzMiwtMy45MzkgNC4xMzIsLTYuNjIxIGwgMC4wMTUsLTU3LjUyMTk5OSAwLDAgeiBtIC03MC45MzIsMi4yMDIgYyAtNi40NDcsLTcuNTE3IC0xNS43NTMsLTkuNDgxIC0yMy4zNjksLTkuNDg5IC03LjYxNiwtMC4wMDggLTE2LjkyMywxLjk3MiAtMjMuMzY4LDkuNDg5IC02LjQzNCw3LjQ5MyAtNy4zNTksMTcuMzc0OTk5IC03LjM1OSwyNy4wMTQ5OTkgMCw5LjY0MiAwLjkyNSwyMC44NjEgNy4zNTksMjguMzU2IDYuNDQ1LDcuNTE1IDE1Ljc1Myw5LjQ5NyAyMy4zNjgsOS40ODcgNy42MTUsLTAuMDA4IDE2LjkyMiwtMS45NzIgMjMuMzY5LC05LjQ4NyA2LjQzNCwtNy40OTUgNy4zNTksLTE4LjEyOCA3LjM1OSwtMjguMzU2IDAsLTEwLjIyOCAtMC45MjUsLTE5LjUyMjk5OSAtNy4zNTksLTI3LjAxNDk5OSBsIDAsMCB6IE0gMTEyLjkyMiwxNDAuMDE0IGMgLTMuNjQzLDQuNjE3IC05LjE3OSw2LjQxOSAtMTUuMDUsNi40MTkgLTUuODcxLDAgLTExLjQwNywtMS44MDIgLTE1LjA1LC02LjQxOSAtMy42NzUsLTQuNjU3IC00LjExMywtMTIuNDA0IC00LjExMywtMjAuNzE2IDAsLTguMzEyIDAuNDM4LC0xNC43MjEgNC4xMTMsLTE5LjM3Njk5OSAzLjY0MywtNC42MTggOS4xNzksLTYuNDA2IDE1LjA1LC02LjQwNiA1Ljg3MSwwIDExLjQwNywxLjc4OSAxNS4wNSw2LjQwNiAzLjY3NSw0LjY1Njk5OSA0LjExNCwxMS4wNzQ5OTkgNC4xMTQsMTkuMzc2OTk5IDAsOC4zMDQgLTAuNDM5LDE2LjA1OSAtNC4xMTQsMjAuNzE2IGwgMCwwIHogTSA1MS45OTksOTIuMTU2MDAxIGMgLTYuNDQ1LC03LjQxNiAtMTUuNzI5LC05LjM2MSAtMjMuMzY3LC05LjM2MSAtNy4wMjgsMCAtMTQuNzgzLDMuMDg5IC0xNy4yMzgsNS43NTggbCAwLC0zMy42MzggYyAwLC0zLjE0NCAtMi41NDcsLTUuNjkxIC01LjY4OSwtNS42OTEgLTMuMTQ0LDAgLTUuNjksMi41NDcgLTUuNjksNS42OTEgTCAwLDE0Ni43NTYgYyAwLDIuNzA5IDEuNjksNS4wMjMgNC4wNzYsNS45NDcgOS4zNDMsMy44NyAxOS43ODUsNC40MzMgMjQuNTU2LDQuNDMzIDcuNDA2LDAgMTYuOTIyLC0xLjkgMjMuMzY3LC05LjMxNCA2LjQzNiwtNy4zOTUgNy4zNjEsLTE3Ljc1IDcuMzYxLC0yNy44NCAwLC0xMC4wOSAtMC45MjUsLTIwLjQzMzk5OSAtNy4zNjEsLTI3LjgyNTk5OSBsIDAsMCB6IE0gNDMuNjgyLDE0MC4yODYgYyAtMy42NDQsNC41NTUgLTkuMzAxLDYuMTY1IC0xNS4wNTEsNi4xNjUgLTQuNDg5LDAgLTEwLjYxMiwtMC45NTEgLTE1LjY5NywtMi43NTkgbCAwLjAwNCwwIGMgLTAuODExLC0wLjI2NCAtMS4zOTYsLTEuMDI0IC0xLjM5NiwtMS45MjIgbCAwLC0zNS43MzggYyAwLC00LjA0MSAxLjcwMywtNi43NjQ5OTkgMy42MTEsLTguNTU3OTk5IDIuMzU4LC0yLjIxMyA3LjYwNiwtMy45NDYgMTMuNDc4LC0zLjk0NiA1Ljg3MiwwIDExLjQwNywxLjYwOCAxNS4wNTEsNi4xNjQgMy42NzUsNC41OTM5OTkgNC4xMTIwMDEsMTIuMDk5OTk5IDQuMTEyMDAxLDIwLjI5MTk5OSAwLDguMTkyIC0wLjQzNzAwMSwxNS43MDcgLTQuMTEyMDAxLDIwLjMwMiBsIDAsMCB6IgogICAgIGlkPSJwYXRoMzIzNCIKICAgICBzdHlsZT0iZmlsbDojMDA5ZGNjO3N0cm9rZTpub25lIiAvPgogIDxwYXRoCiAgICAgZD0ibSA3MjguNzY3LDI2MS40NTcgYyAyMi43NzIsMTUuNzI3IDY3LjgzMywtOS45NjkgMTAwLjYzNiwtNTcuNDgxIDMyLjgwNywtNDcuNTEgNDAuOTM4LC05OC43MTggMTguMTY2LC0xMTQuNDQzOTk5IC0yMi43NzgsLTE1LjcyNyAtNjYuNzAyLDguNjU3IC05OS41MDksNTYuMTY5OTk5IC0zMi44MDMsNDcuNTA5IC00Mi4wNjMsMTAwLjAyOCAtMTkuMjkzLDExNS43NTUgbCAwLDAgeiIKICAgICBpZD0icGF0aDMyMzgiCiAgICAgc3R5bGU9ImZpbGw6I2VhNWIwZjtzdHJva2U6bm9uZSIgLz4KICA8cGF0aAogICAgIGQ9Im0gNjcxLjk1OSwyNjEuNDU3IGMgLTIyLjc3MiwxNS43MjcgLTY3LjgzMywtOS45NjkgLTEwMC42MzYsLTU3LjQ4MSAtMzIuODA3LC00Ny41MSAtNDAuOTM4LC05OC43MTggLTE4LjE2NiwtMTE0LjQ0Mzk5OSAyMi43NzgsLTE1LjcyNyA2Ni43MDIsOC42NTcgOTkuNTA5LDU2LjE2OTk5OSAzMi44MDMsNDcuNTA5IDQyLjA2MywxMDAuMDI4IDE5LjI5MywxMTUuNzU1IGwgMCwwIHoiCiAgICAgaWQ9InBhdGgzMjQwIgogICAgIHN0eWxlPSJmaWxsOiMwMDU1YTQ7c3Ryb2tlOm5vbmUiIC8+CiAgPGVsbGlwc2UKICAgICBjeD0iMTYwLjk0MDk5IgogICAgIGN5PSI1MC4xMDU5OTkiCiAgICAgcng9IjEwNC42NDQiCiAgICAgcnk9IjUwLjA0MiIKICAgICB0cmFuc2Zvcm09InRyYW5zbGF0ZSg1MzkuNDAzLC0wLjA2Mzk5OTE4KSIKICAgICBpZD0iT3ZhbCIKICAgICBzdHlsZT0iZmlsbDojMDA5ZGNjO3N0cm9rZTpub25lIiAvPgogIDxwYXRoCiAgICAgZD0ibSA1MDcuNTk1LDE4Ny4yMDIgLTEuMzM2LDAgYyAtMC40OSwwIC0wLjg5MywtMC4zNSAtMC44OTMsLTAuNzkxIGwgMCwtOC40MTggLTMuNjM1LDguNzEzIGMgLTAuMTQzLDAuMjgxIC0wLjQ2OSwwLjQ2NSAtMC44MTgsMC40NjUgbCAtMS4zMjgsMCBjIC0wLjM1MiwwIC0wLjY2NCwtMC4xOCAtMC44MTEsLTAuNDY1IGwgLTMuNzQyLC04Ljc3NiAwLDguNDgxIGMgMCwwLjQ0MSAtMC40LDAuNzkxIC0wLjg4MSwwLjc5MSBsIC0xLjM0LDAgYyAtMC40ODYsMCAtMC44ODMsLTAuMzUgLTAuODgzLC0wLjc5MSBsIDAsLTE1LjU3MSBjIDAsLTAuNDM0IDAuMzk2LC0wLjc4MyAwLjg4MywtMC43ODMgbCAxLjM0LDAgYyAwLjMzOCwwIDAuNjU2LDAuMTc3IDAuNzk5LDAuNDU5IGwgNS4zMTQsMTIuNTcgNS4xODQsLTEyLjU2NCBjIDAuMTM1LC0wLjI4MiAwLjQ1OSwtMC40NjUgMC44MTEsLTAuNDY1IGwgMS4zMzYsMCBjIDAuNDg4LDAgMC44ODMsMC4zNSAwLjg4MywwLjc4MyBsIDAsMTUuNTcxIGMgMCwwLjQ0MiAtMC4zOTUsMC43OTEgLTAuODgzLDAuNzkxIGwgMCwwIHogTSA0NzYuOTU2LDE3MS41OSBjIC0xLjM1NSwtMS4yMDMgLTMuMjQsLTEuODA0IC01LjEyMywtMS44MDYgLTEuODgxLDAuMDAyIC0zLjc2NiwwLjYwMyAtNS4xMjUsMS44MDYgLTEuOTMyLDEuNzA5IC0yLjIyMSwzLjQ4MSAtMi4yMjEsNy4wMTQgMCwzLjUzNyAwLjI4OSw1LjMwNSAyLjIyMSw3LjAxMiAxLjM2NywxLjIwNiAzLjE4LDEuODY0IDUuMTI1LDEuODY0IDEuOTQ3LDAgMy43NTgsLTAuNjU4IDUuMTIzLC0xLjg2NCAxLjkzNCwtMS43MDcgMi4yMjEsLTMuNDc1IDIuMjIxLC03LjAxMiAwLC0zLjUzMiAtMC4yODcsLTUuMzA1IC0yLjIyMSwtNy4wMTQgbCAwLDAgeiBtIC0yLjM2NywxMi4yMjggYyAtMC43MTMsMC42NDEgLTEuNzM0LDAuOTYgLTIuNzU2LDAuOTYgLTEuMDIyLDAgLTIuMDQxLC0wLjMxOSAtMi43NjIsLTAuOTYgLTEuMDEsLTAuODk3IC0xLjQxNiwtMS44NDQgLTEuNDE2LC01LjIxNCAwLC0zLjM2OSAwLjQwNiwtNC4zMjMgMS40MTYsLTUuMjExIDAuNzI1LC0wLjYzOSAxLjcwMywtMC45OTggMi43NjIsLTAuOTk4IDEuMDU3LDAgMi4wNDEsMC4zNTkgMi43NTYsMC45OTggMS4wMTgsMC44ODggMS40MjIsMS44NDIgMS40MjIsNS4yMTEgMCwzLjM3IC0wLjQwNCw0LjMxNiAtMS40MjIsNS4yMTQgbCAwLDAgeiBtIC0yMy45NDMsLTEuODA4IC0xLjM4MSwtMC4yMTkgYyAtMC40MTIsLTAuMDY0IC0wLjgyLDAuMTQxIC0wLjk3MywwLjQ5IC0wLjIyNywwLjcxMyAtMC41NzQsMS4xNTggLTEuMDU5LDEuNTc4IC0wLjcxNywwLjYzOSAtMS43MDEsMC45OTggLTIuNzU4LDAuOTk4IC0xLjA1OSwwIC0yLjA0MSwtMC4zNTkgLTIuNzYsLTAuOTk4IC0xLjAxNCwtMC44ODggLTEuNDE4LC0xLjg0MiAtMS40MTgsLTUuMjExIDAsLTMuMzY4IDAuNDA0LC00LjM1NCAxLjQxOCwtNS4yNDIgMC43MTksLTAuNjM5IDEuNzAxLC0wLjk5OCAyLjc2LC0wLjk5OCAxLjA1NywwIDIuMDQxLDAuMzU5IDIuNzU4LDAuOTk4IDAuNDg0LDAuNDIgMC44MzIsMC44NjQgMS4wNTksMS41NzcgMC4xNTIsMC4zNTQgMC41NjEsMC41NTIgMC45NzMsMC40OTEgbCAxLjM4MSwtMC4yMTcgYyAwLjI2NiwtMC4wNDQgMC40ODgsLTAuMTg4IDAuNjI5LC0wLjM5NSAwLjE0NiwtMC4yMDEgMC4xNjYsLTAuNDYzIDAuMDgsLTAuNjg4IC0wLjMyMiwtMC45ODIgLTAuODYxLC0xLjc4NSAtMS43NTgsLTIuNTcgLTEuMzU1LC0xLjIwNSAtMy4yMzYsLTEuODA2IC01LjEyMSwtMS44MDYgLTEuODgzLDAgLTMuNzY4LDAuNjAxIC01LjEyNSwxLjgwNiAtMS45MzIsMS43MDcgLTIuMjIxLDMuNDggLTIuMjIxLDcuMDEzIDAsMy41MzMgMC4yODksNS4zMzggMi4yMjEsNy4wMzcgMS4zNTcsMS4yMDcgMy4yNDIsMS44MDggNS4xMjUsMS44MDggMS44ODUsMCAzLjc2NiwtMC42MDIgNS4xMjEsLTEuODA4IDAuODk2LC0wLjc4MiAxLjQzNiwtMS41ODMgMS43NTgsLTIuNTY1IDAuMDg2LC0wLjIyNyAwLjA2NiwtMC40ODUgLTAuMDgsLTAuNjkgLTAuMTQxLC0wLjIwMSAtMC4zNjQsLTAuMzQ0IC0wLjYyOSwtMC4zODkgbCAwLDAgeiBtIC0yOC4xOSw1LjE5MiAtMTAuNjc1LDAgYyAtMC40ODgsMCAtMC44ODUsLTAuMzUgLTAuODg1LC0wLjc5MSBsIDAsLTE1LjU3MSBjIDAsLTAuNDM0IDAuMzk2LC0wLjc4MyAwLjg4NSwtMC43ODMgbCAxMC42NzUsMCBjIDAuNDkyLDAgMC44OTEsMC4zNSAwLjg5MSwwLjc4MyBsIDAsMS4yNjIgYyAwLDAuNDM2IC0wLjM5OCwwLjc5IC0wLjg5MSwwLjc5IGwgLTguNDUzLDAgMCw0LjI3OCA3LjA2NiwwIGMgMC40OTYsMCAwLjg4NywwLjM1MiAwLjg4NywwLjc3NyBsIDAsMS4yMDMgYyAwLDAuNDMgLTAuMzkxLDAuNzc5IC0wLjg4NywwLjc3OSBsIC03LjA2NiwwIDAsNC40MzggOC40NTMsMCBjIDAuNDkyLDAgMC44OTEsMC4zNSAwLjg5MSwwLjc4NiBsIDAsMS4yNTcgYyAwLDAuNDQzIC0wLjM5OSwwLjc5MiAtMC44OTEsMC43OTIgbCAwLDAgeiBtIC0yNS40MjUsMCAtMTAuNjc3LDAgYyAtMC40OTMsMCAtMC44ODMsLTAuMzUgLTAuODgzLC0wLjc5MSBsIDAsLTE1LjU3MSBjIDAsLTAuNDM0IDAuMzksLTAuNzgzIDAuODgzLC0wLjc4MyBsIDEuMzMzLDAgYyAwLjQ5NSwwIDAuODkxLDAuMzUgMC44OTEsMC43ODMgbCAwLDEzLjUyNyA4LjQ1NCwwIGMgMC40ODgsMCAwLjg5LDAuMzUgMC44OSwwLjc4NiBsIDAsMS4yNTcgYyAtMC4wMDEsMC40NDMgLTAuNDAyLDAuNzkyIC0wLjg5MSwwLjc5MiBsIDAsMCB6IG0gLTI3Ljc0OCwwIC0xMC42NzcsMCBjIC0wLjQ4OCwwIC0wLjg4MSwtMC4zNSAtMC44ODEsLTAuNzkxIGwgMCwtMTUuNTcxIGMgMCwtMC40MzQgMC4zOTQsLTAuNzgzIDAuODgxLC0wLjc4MyBsIDEwLjY3NywwIGMgMC40OTMsMCAwLjg5LDAuMzUgMC44OSwwLjc4MyBsIDAsMS4yNjIgYyAwLDAuNDM2IC0wLjM5NywwLjc5IC0wLjg5LDAuNzkgbCAtOC40NTUsMCAwLDQuMjc4IDcuMDY4LDAgYyAwLjQ5NSwwIDAuODg1LDAuMzUyIDAuODg1LDAuNzc3IGwgMCwxLjIwMyBjIDAsMC40MyAtMC4zOTEsMC43NzkgLTAuODg1LDAuNzc5IGwgLTcuMDY4LDAgMCw0LjQzOCA4LjQ1NSwwIGMgMC40OTMsMCAwLjg5LDAuMzUgMC44OSwwLjc4NiBsIDAsMS4yNTcgYyAxMGUtNCwwLjQ0MyAtMC4zOTcsMC43OTIgLTAuODksMC43OTIgbCAwLDAgeiBtIC0zMS42MDgsMCAtMS4zMzksMCBjIC0wLjQ4OSwwIC0wLjg4MiwtMC4zNSAtMC44ODIsLTAuNzkxIGwgMCwtMTMuNTE5IC00LjM2LDAgYyAtMC40ODgsMCAtMC44ODQsLTAuMzU0IC0wLjg4NCwtMC43OSBsIDAsLTEuMjYyIGMgMCwtMC40MzQgMC4zOTYsLTAuNzgzIDAuODg0LC0wLjc4MyBsIDExLjg0NSwwIGMgMC40ODgsMCAwLjg4NiwwLjM1IDAuODg2LDAuNzgzIGwgMCwxLjI2MiBjIDAsMC40MzYgLTAuMzk4LDAuNzkgLTAuODg2LDAuNzkgbCAtNC4zODEsMCAwLDEzLjUxOSBjIDAsMC40NDIgLTAuMzk3LDAuNzkxIC0wLjg4MywwLjc5MSBsIDAsMCB6IgogICAgIGlkPSJwYXRoMzI1NyIKICAgICBzdHlsZT0iZmlsbDojMDA5ZGNjO3N0cm9rZTpub25lIiAvPgo8L3N2Zz4KPCEtLSB2ZXJzaW9uOiAyMDExMDMxMSwgb3JpZ2luYWwgc2l6ZTogODYwLjQ4NDUgMjY2LjA3OTM4LCBib3JkZXI6IDMlIC0tPgo=";
const FREE_URL = "https://www.free.fr";
const ADMIN_URL = "https://mafreebox.freebox.fr";

const ICONS = {
  down: "M9,4H15V12H19.84L12,19.84L4.16,12H9V4Z",
  up: "M15,20H9V12H4.16L12,4.16L19.84,12H15V20Z",
  temp: "M15 13V5A3 3 0 0 0 9 5V13A5 5 0 1 0 15 13M12 4A1 1 0 0 1 13 5V8H11V5A1 1 0 0 1 12 4Z",
  fan: "M12,11A1,1 0 0,0 11,12A1,1 0 0,0 12,13A1,1 0 0,0 13,12A1,1 0 0,0 12,11M12.5,2C17,2 17.11,5.57 14.75,6.75C13.76,7.24 13.32,8.29 13.13,9.22C13.61,9.42 14.03,9.73 14.35,10.13C18.05,8.13 22.03,8.92 22.03,12.5C22.03,17 18.46,17.1 17.28,14.73C16.78,13.74 15.72,13.3 14.79,13.11C14.59,13.59 14.28,14 13.88,14.34C15.87,18.03 15.08,22 11.5,22C7,22 6.91,18.42 9.27,17.24C10.25,16.75 10.69,15.71 10.89,14.79C10.4,14.59 9.97,14.27 9.65,13.87C5.96,15.85 2,15.07 2,11.5C2,7 5.56,6.89 6.74,9.26C7.24,10.25 8.29,10.68 9.22,10.87C9.41,10.39 9.73,9.97 10.14,9.65C8.15,5.96 8.94,2 12.5,2Z",
  // mdi:speedometer, for the last speed test.
  speedtest: "M12,16A3,3 0 0,1 9,13C9,11.88 9.61,10.9 10.5,10.39L20.21,4.77L14.68,14.35C14.18,15.33 13.17,16 12,16M12,3C13.81,3 15.5,3.5 16.97,4.32L14.87,5.53C14,5.19 13,5 12,5A8,8 0 0,0 4,13C4,15.21 4.89,17.21 6.34,18.65H6.35C6.74,19.04 6.74,19.67 6.35,20.06C5.96,20.45 5.32,20.45 4.93,20.07V20.07C3.12,18.26 2,15.76 2,13A10,10 0 0,1 12,3M22,13C22,15.76 20.88,18.26 19.07,20.07V20.07C18.68,20.45 18.05,20.45 17.66,20.06C17.27,19.67 17.27,19.04 17.66,18.65V18.65C19.11,17.2 20,15.21 20,13C20,12 19.81,11 19.46,10.1L20.67,8C21.5,9.5 22,11.18 22,13Z",
  timer: "M12,20A7,7 0 0,1 5,13A7,7 0 0,1 12,6A7,7 0 0,1 19,13A7,7 0 0,1 12,20M19.03,7.39L20.45,5.97C20,5.46 19.55,5 19.04,4.56L17.62,6C16.07,4.74 14.12,4 12,4A9,9 0 0,0 3,13A9,9 0 0,0 12,22C17,22 21,17.97 21,13C21,10.88 20.26,8.93 19.03,7.39M11,14H13V8H11M15,1H9V3H15V1Z",
  network: "M13,19H14A1,1 0 0,1 15,20H22V22H15A1,1 0 0,1 14,23H10A1,1 0 0,1 9,22H2V20H9A1,1 0 0,1 10,19H11V17H4A1,1 0 0,1 3,16V12A1,1 0 0,1 4,11H20A1,1 0 0,1 21,12V16A1,1 0 0,1 20,17H13V19M4,3H20A1,1 0 0,1 21,4V8A1,1 0 0,1 20,9H4A1,1 0 0,1 3,8V4A1,1 0 0,1 4,3M9,7H10V5H9V7M9,15H10V13H9V15M5,5V7H7V5H5M5,13V15H7V13H5Z",
  ip: "M16.36,14C16.44,13.34 16.5,12.68 16.5,12C16.5,11.32 16.44,10.66 16.36,10H19.74C19.9,10.64 20,11.31 20,12C20,12.69 19.9,13.36 19.74,14M14.59,19.56C15.19,18.45 15.65,17.25 15.97,16H18.92C17.96,17.65 16.43,18.93 14.59,19.56M14.34,14H9.66C9.56,13.34 9.5,12.68 9.5,12C9.5,11.32 9.56,10.65 9.66,10H14.34C14.43,10.65 14.5,11.32 14.5,12C14.5,12.68 14.43,13.34 14.34,14M12,19.96C11.17,18.76 10.5,17.43 10.09,16H13.91C13.5,17.43 12.83,18.76 12,19.96M8,8H5.08C6.03,6.34 7.57,5.06 9.4,4.44C8.8,5.55 8.35,6.75 8,8M5.08,16H8C8.35,17.25 8.8,18.45 9.4,19.56C7.57,18.93 6.03,17.65 5.08,16M4.26,14C4.1,13.36 4,12.69 4,12C4,11.31 4.1,10.64 4.26,10H7.64C7.56,10.66 7.5,11.32 7.5,12C7.5,12.68 7.56,13.34 7.64,14M12,4.03C12.83,5.23 13.5,6.57 13.91,8H10.09C10.5,6.57 11.17,5.23 12,4.03M18.92,8H15.97C15.65,6.75 15.19,5.55 14.59,4.44C16.43,5.07 17.96,6.34 18.92,8M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z",
  devices: "M3,6H21V4H3C1.9,4 1,4.9 1,6V18A2,2 0 0,0 3,20H7V18H3V6M13,12H9V13.78C8.39,14.33 8,15.11 8,16C8,16.89 8.39,17.67 9,18.22V20H13V18.22C13.61,17.67 14,16.88 14,16C14,15.12 13.61,14.33 13,13.78V12M11,17.5A1.5,1.5 0 0,1 9.5,16A1.5,1.5 0 0,1 11,14.5A1.5,1.5 0 0,1 12.5,16A1.5,1.5 0 0,1 11,17.5M22,8H16A1,1 0 0,0 15,9V19A1,1 0 0,0 16,20H22A1,1 0 0,0 23,19V9A1,1 0 0,0 22,8M21,18H17V10H21V18Z",
  wifi: "M12,21L15.6,16.2C14.6,15.45 13.35,15 12,15C10.65,15 9.4,15.45 8.4,16.2L12,21M12,3C7.95,3 4.21,4.34 1.2,6.6L3,9C5.5,7.12 8.62,6 12,6C15.38,6 18.5,7.12 21,9L22.8,6.6C19.79,4.34 16.05,3 12,3M12,9C9.3,9 6.81,9.89 4.8,11.4L6.6,13.8C8.1,12.67 9.97,12 12,12C14.03,12 15.9,12.67 17.4,13.8L19.2,11.4C17.19,9.89 14.7,9 12,9Z",
  wifi_off: "M2.28,3L1,4.27L2.47,5.74C2.04,6 1.61,6.29 1.2,6.6L3,9C3.39,8.7 3.82,8.42 4.26,8.16L6.5,10.4C5.9,10.68 5.33,11 4.8,11.4L6.6,13.8C7.14,13.4 7.73,13.06 8.35,12.79L10.88,15.32C10,15.5 9.13,15.79 8.4,16.2L12,21L14.88,17.17L19.73,22L21,20.72L3.28,3H2.28M12,3C10.08,3 8.24,3.3 6.5,3.85L8.97,6.32C9.95,6.11 10.96,6 12,6C15.38,6 18.5,7.12 21,9L22.8,6.6C19.79,4.34 16.05,3 12,3M12,9C11.62,9 11.25,9 10.88,9.05L14.15,12.32C15.32,12.6 16.43,13.09 17.4,13.8L19.2,11.4C17.19,9.89 14.7,9 12,9Z",
  check: "M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.58L21,7Z",
  refresh: "M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z",
  restart: "M12,4C14.1,4 16.1,4.8 17.6,6.3C20.7,9.4 20.7,14.5 17.6,17.6C15.8,19.5 13.3,20.2 10.9,19.9L11.4,17.9C13.1,18.1 14.9,17.5 16.2,16.2C18.5,13.9 18.5,10.1 16.2,7.7C15.1,6.6 13.5,6 12,6V10.6L7,5.6L12,0.6V4M6.3,17.6C3.7,15 3.3,11 5.1,7.9L6.6,9.4C5.5,11.6 5.9,14.4 7.8,16.2C8.3,16.7 8.9,17.1 9.6,17.4L9,19.4C8,19 7.1,18.4 6.3,17.6Z",
  phone: "M6.62,10.79C8.06,13.62 10.38,15.94 13.21,17.38L15.41,15.18C15.69,14.9 16.08,14.82 16.43,14.93C17.55,15.3 18.75,15.5 20,15.5A1,1 0 0,1 21,16.5V20A1,1 0 0,1 20,21A17,17 0 0,1 3,4A1,1 0 0,1 4,3H7.5A1,1 0 0,1 8.5,4C8.5,5.25 8.7,6.45 9.07,7.57C9.18,7.92 9.1,8.31 8.82,8.59L6.62,10.79Z",
  phone_missed: "M23.71,16.67C20.66,13.77 16.54,12 12,12C7.46,12 3.34,13.77 0.29,16.67C0.11,16.85 0,17.1 0,17.38C0,17.66 0.11,17.9 0.29,18.08L2.77,20.56C2.95,20.74 3.2,20.85 3.5,20.85C3.75,20.85 4,20.75 4.18,20.57C4.97,19.83 5.86,19.21 6.84,18.71C7.17,18.55 7.4,18.21 7.4,17.81V14.71C8.85,14.24 10.39,14 12,14C13.6,14 15.15,14.24 16.6,14.72V17.82C16.6,18.22 16.83,18.56 17.16,18.72C18.14,19.21 19.04,19.84 19.82,20.58C20,20.76 20.25,20.86 20.5,20.86C20.8,20.86 21.05,20.75 21.23,20.57L23.71,18.09C23.89,17.91 24,17.66 24,17.38C24,17.1 23.89,16.85 23.71,16.67M6.5,5.5L12,11L19,4L18,3L12,9L7.5,4.5H11V3H5V9H6.5V5.5Z",
  database: "M12,3C7.58,3 4,4.79 4,7C4,9.21 7.58,11 12,11C16.42,11 20,9.21 20,7C20,4.79 16.42,3 12,3M4,9V12C4,14.21 7.58,16 12,16C16.42,16 20,14.21 20,12V9C20,11.21 16.42,13 12,13C7.58,13 4,11.21 4,9M4,14V17C4,19.21 7.58,21 12,21C16.42,21 20,19.21 20,17V14C20,16.21 16.42,18 12,18C7.58,18 4,16.21 4,14Z",
  // mdi:arrow-expand / mdi:arrow-collapse: the detail button of the mini card.
  expand: "M10,21V19H6.41L10.91,14.5L9.5,13.09L5,17.59V14H3V21H10M14.5,10.91L19,6.41V10H21V3H14V5H17.59L13.09,9.5L14.5,10.91Z",
  collapse: "M19.5,3.09L15,7.59V4H13V11H20V9H16.41L20.91,4.5L19.5,3.09M4,13V15H7.59L3.09,19.5L4.5,20.91L9,16.41V20H11V13H4Z",
  // mdi:lan-disconnect and mdi:chevron-down: the outages section and its foldable twelve months.
  outage: "M4,1C2.89,1 2,1.89 2,3V7C2,8.11 2.89,9 4,9H1V11H13V9H10C11.11,9 12,8.11 12,7V3C12,1.89 11.11,1 10,1H4M4,3H10V7H4V3M14,13C12.89,13 12,13.89 12,15V19C12,20.11 12.89,21 14,21H11V23H23V21H20C21.11,21 22,20.11 22,19V15C22,13.89 21.11,13 20,13H14M3.88,13.46L2.46,14.88L4.59,17L2.46,19.12L3.88,20.54L6,18.41L8.12,20.54L9.54,19.12L7.41,17L9.54,14.88L8.12,13.46L6,15.59L3.88,13.46M14,15H20V19H14V15Z",
  chevron: "M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z",
  services: "M12,15.5A3.5,3.5 0 0,1 8.5,12A3.5,3.5 0 0,1 12,8.5A3.5,3.5 0 0,1 15.5,12A3.5,3.5 0 0,1 12,15.5M19.43,12.97C19.47,12.65 19.5,12.33 19.5,12C19.5,11.67 19.47,11.34 19.43,11L21.54,9.37C21.73,9.22 21.78,8.95 21.66,8.73L19.66,5.27C19.54,5.05 19.27,4.96 19.05,5.05L16.56,6.05C16.04,5.66 15.5,5.32 14.87,5.07L14.5,2.42C14.46,2.18 14.25,2 14,2H10C9.75,2 9.54,2.18 9.5,2.42L9.13,5.07C8.5,5.32 7.96,5.66 7.44,6.05L4.95,5.05C4.73,4.96 4.46,5.05 4.34,5.27L2.34,8.73C2.21,8.95 2.27,9.22 2.46,9.37L4.57,11C4.53,11.34 4.5,11.67 4.5,12C4.5,12.33 4.53,12.65 4.57,12.97L2.46,14.63C2.27,14.78 2.21,15.05 2.34,15.27L4.34,18.73C4.46,18.95 4.73,19.03 4.95,18.95L7.44,17.94C7.96,18.34 8.5,18.68 9.13,18.93L9.5,21.58C9.54,21.82 9.75,22 10,22H14C14.25,22 14.46,21.82 14.5,21.58L14.87,18.93C15.5,18.67 16.04,18.34 16.56,17.94L19.05,18.95C19.27,19.03 19.54,18.95 19.66,18.73L21.66,15.27C21.78,15.05 21.73,14.78 21.54,14.63L19.43,12.97Z",
};


const RATE_UNITS = {
  en: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  fr: { bytes: ["o/s", "ko/s", "Mo/s", "Go/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  de: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  es: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  sr: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  "sr-Latn": { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  it: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  nl: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  pt: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  pl: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  ro: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  da: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  sv: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  bg: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  ru: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  uk: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  hu: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  sk: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  cs: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  sl: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  lv: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
  el: { bytes: ["B/s", "kB/s", "MB/s", "GB/s"], bits: ["b/s", "kb/s", "Mb/s", "Gb/s"] },
};

// Freebox models supported by the Freebox integration (Freebox OS), with their commercial name, detected
// from the model id (fbxgw9-r1) or the pretty name (Freebox v9 (r1)). The `model` option forces one by id.
const MODELS = [
  { id: "ultra", name: "Freebox Ultra", re: /fbxgw9|v9\b/i },
  { id: "pop", name: "Freebox Pop", re: /fbxgw8|v8\b/i },
  { id: "delta", name: "Freebox Delta", re: /fbxgw7|v7\b/i },
  { id: "revolution", name: "Freebox Revolution", re: /fbxgw-r|v6\b/i },
  { id: "mini_4k", name: "Freebox mini 4K", re: /fbxgw2|mini/i },
];

// Internet boxes supported, keyed by the Home Assistant integration platform that exposes them. Each operator maps
// the card's data slots to that integration's entity translation keys (`keys`), or to entity-id patterns for a
// legacy integration without translation keys (`legacy`), and carries the branding (name, accent colour, URLs,
// logo and model pictures). Freebox is the reference; the others are discovered the same way from their own keys.
// The box picture comes from the matched model; a box whose model is unknown (and no `model` option) shows none.
const OPERATORS = {
  freebox: {
    platform: "freebox", name: "Freebox", color: "#cd1e25", logo: IMG_LOGO,
    website: FREE_URL, admin: ADMIN_URL, models: MODELS,
    keys: { rate_down: "rate_down", rate_up: "rate_up", missed: "missed", wifi: "wifi", mark_read: "mark_calls_as_read", reboot: "reboot", partition: "partition_free_space", raid: "raid_degraded" },
    // Core versions whose Freebox entities have hardcoded English names and no translation key (juju35/ha-internet-box-card#112):
    // matched by entity-id suffix, only for entities without a key. Partitions and RAID arrays are on the disk devices.
    ids: {
      rate_down: /^sensor\..+_download_speed$/, rate_up: /^sensor\..+_upload_speed$/, missed: /^sensor\..+_missed_calls$/,
      wifi: /^switch\..+_wifi$/, mark_read: /^button\.(.+_)?mark_calls_as_read$/,
    },
    childIds: { partition: /^sensor\..+_free_space$/, raid: /^binary_sensor\..+_degraded$/ },
  },
  livebox: {
    platform: "livebox", name: "Livebox", color: "#ff7900", logo: IMG_ORANGE,
    website: "https://www.orange.fr", admin: "http://livebox.home",
    models: [
      { id: "livebox_7", name: "Livebox 7", re: /livebox\s*7|lb7/i },
      { id: "livebox_6", name: "Livebox 6", re: /livebox\s*6|lb6/i },
      // The "Livebox Fibre" (ProductClass) is a Livebox 5, by Arcadyan (ModelName ArcadyanLBFIBRE_OFR) or Sagemcom
      // (SagemcomFast5656_OFR).
      { id: "livebox_5", name: "Livebox 5", re: /livebox\s*5|lb5|arcadyanlbfibre|fast\s*5656/i },
      { id: "livebox_4", name: "Livebox 4", re: /livebox\s*4|lb4/i },
      { id: "livebox_s", name: "Livebox S", re: /livebox\s*s\b|lbs\b/i },
      // KPN (Netherlands) runs Livebox OS on its Box 12 (firmware V12.C…), supported by the same integration.
      { id: "kpn_box_12", name: "KPN Box 12", re: /kpn|box\s*12\b|^v12\./i, pic: "generic_hub", brand: "kpn" },
    ],
    // `wan`: the WAN connectivity binary sensor ("WAN Status", its link_type attribute gives the kind of line).
    // `missed`: the "call missed" binary sensor, whose `missed_calls` attribute lists the missed calls (the `callers`
    // sensor counts every call, missed or not: `missed_total` is only a fallback, filtered on status "missed").
    keys: {
      rate_down: "down_rate", rate_up: "up_rate", missed: "callmissed", missed_total: "callers", wifi: "wifi_switch",
      mark_read: "cmissed_clear_btn", reboot: "restart_btn", wan: "connectivity",
    },
    // On a fibre line (GPON or SFP) the integration creates no xDSL down_rate / up_rate sensor: the throughput comes
    // from the WAN interface statistics, whose translation keys are built from the interface name (WAN_GPON_rate_rx,
    // or just fiber_rate_rx on the boxes that name the interface "fiber", juju35/ha-internet-box-card#114).
    // `alt` holds patterns on the translation key, used when the canonical key is missing (never Wi-Fi or Ethernet
    // interfaces, nor the DS-Lite tunnel).
    alt: { rate_down: /^(wan_(gpon|sfp)|fiber)_rate_rx$/i, rate_up: /^(wan_(gpon|sfp)|fiber)_rate_tx$/i },
    // The box exposes fibre sensors (fiber_rx / fiber_tx byte counters, fiber_power_rx / fiber_power_tx): their mere
    // presence means the line is fibre, used when the WAN status has no (or an unrecognised) link_type attribute
    // (juju35/ha-internet-box-card#114).
    fiberKey: /^fiber(_power)?_[rt]x$/i,
    // Since Livebox 3.0.0 every interface shares one translation key (interface_rate_rx / _tx, the interface only a
    // placeholder of the name): the WAN interface is then told by its name in the entity id, generated from the name in
    // any language (sensor.livebox_wan_sfp_rate_rx, sensor.livebox_debit_recu_wan_sfp), never a sub-interface
    // (wan_gpon_internet…) nor the DS-Lite tunnel. `veip0` is the GPON interface of the boxes with a built-in ONT.
    // `optical_ont` is the WAN interface of the boxes behind an external ONT (Livebox 3 / 4: "Optical ONT").
    altIface: {
      keys: { rate_down: "interface_rate_rx", rate_up: "interface_rate_tx" },
      re: /(^|_)(wan_(gpon|sfp)|veip0|optical_ont|fiber)(_rate_[rt]x)?(_\d+)?$/i,
    },
    // A box without a rate sensor the card knows (a Livebox 4 on fibre, juju35/ha-internet-box-card#114: no xDSL rate on
    // a GPON line, and its WAN interface is not WAN_GPON / WAN_SFP / veip0) is still found by its WAN status binary
    // sensor or its restart button, entities of the box device only.
    anchorKeys: ["connectivity", "restart_btn"],
  },
  sfr_box: {
    platform: "sfr_box", name: "SFR Box", color: "#e2001a", logo: IMG_SFR,
    website: "https://www.sfr.fr", admin: "http://192.168.1.1",
    models: [
      { id: "sfr_box_8", name: "SFR Box 8", re: /box\s*8|nb8|fast\s*5[0-9]/i },
      { id: "sfr_box_7", name: "SFR Box 7", re: /box\s*7|nb7/i },
      { id: "sfr_nb6vac", name: "SFR Box", re: /nb6vac|box\s*(plus|power|fibre|thd)/i },
    ],
    // sfr_box exposes no throughput sensor, only the DSL line sync rates: they go to the `sync_*` slots, shown as
    // "Line rate" (no 24 h traffic curve), never as download / upload. The reboot button has no translation key
    // but device_class "restart" (matched below too). The link state comes from its connectivity binary sensors: the
    // WAN first, else the DSL or FTTH line (`lines`, by kind of line), with the DSL training and line status sensors
    // telling why a DSL line is down, and the access network (net_infra) its kind.
    keys: {
      sync_down: "dsl_rate_down", sync_up: "dsl_rate_up", reboot: "system_reboot",
      wan: "wan_status", lines: { dsl_status: "DSL", ftth_status: "FTTH" }, training: "dsl_training", line_status: "dsl_line_status", infra: "net_infra",
    },
  },
  // SFR Box Plus (Dujonkev/sfr-box-plus, custom, local, tested on the SFR Box 8): the same box and API as sfr_box, its
  // own translation keys. No throughput sensor: the box is found by its "internet" connectivity sensor (the WAN) or
  // its restart button (no key, device_class restart); the "fiber" connectivity sensor is the FTTH line.
  sfr_box_plus: {
    platform: "sfr_box_plus", name: "SFR Box", color: "#e2001a", logo: IMG_SFR,
    website: "https://www.sfr.fr", admin: "http://192.168.1.1",
    get models() {
      return OPERATORS.sfr_box.models;
    },
    keys: { wan: "internet", lines: { fiber: "FTTH" }, ip: "wan_ip", ip6: "wan_ipv6", boot: "last_boot", infra: "net_infra", wifi: "wifi" },
    anchorKeys: ["internet"],
    anchorRestart: true,
  },
  bbox: {
    platform: "bbox", name: "Bbox", color: "#1246a0", logo: IMG_BBOX,
    website: "https://www.bouyguestelecom.fr", admin: "https://mabbox.bytel.fr",
    models: [
      { id: "bbox_wifi7", name: "Bbox Wi-Fi 7", re: /wi-?fi\s*7|5696/i, pic: "generic_router" },
      { id: "bbox_fibre", name: "Bbox Fibre", re: /fibre|fiber/i },
      { id: "bbox_ultym", name: "Bbox Ultym", re: /ultym/i },
      { id: "bbox_miami", name: "Bbox Miami", re: /miami/i },
    ],
    // Legacy integration: hardcoded English names, no translation keys, so it is discovered by entity-id suffix.
    // The core `bbox` platform and its `custom_bbox` fork (hass_custom_bbox, for the firmwares that the core one can no
    // longer reach since Home Assistant 2022.7) create the same sensors, uptime included (a boot date).
    legacy: { rate_down: /_currently_used_download_bandwidth$/, rate_up: /_currently_used_upload_bandwidth$/, boot: /_uptime$/ },
    // The "Bouygues Bbox" integration (hass-bbox2, custom, config flow) shares the `bbox` domain but registers a
    // device and its entities. Its sensors have hardcoded English names and no translation key: they are matched by
    // entity-id suffix (`ids`, only for the box's own entities without a key); its Wi-Fi switches have keys.
    keys: { wifi: "wifi" },
    ids: {
      rate_down: /^sensor\..+_download_speed$/, rate_up: /^sensor\..+_upload_speed$/, boot: /^sensor\..+_uptime$/,
      ip: /^sensor\..+_ip_address$/, ip6: /^sensor\..+_ipv6_address$/, wan: /^binary_sensor\..+_link_status$/,
      reboot: /^button\..+_restart$/,
    },
  },
  // FRITZ!Box (fritz, built in): AVM / FRITZ! routers, sold by 1&1, O2, Telekom and many providers in Germany,
  // Austria, Switzerland and the Netherlands. Traffic rates in kB/s, the DSL line sync rates (kept as sync rates,
  // shown only without traffic sensors), the WAN connection, external IPs, the box uptime (device_uptime, no
  // translation key) and the main Wi-Fi switches (one per band: wi_fi_main_2_4ghz, wi_fi_main_5ghz…).
  fritz: {
    platform: "fritz", name: "FRITZ!Box", color: "#1f6fd1", logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbDpzcGFjZT0icHJlc2VydmUiIHdpZHRoPSI5ODkuODU3IiBoZWlnaHQ9IjMzNC4yNjciIHN0eWxlPSJjbGlwLXJ1bGU6ZXZlbm9kZDtmaWxsLXJ1bGU6ZXZlbm9kZDtzdHJva2UtbGluZWpvaW46cm91bmQ7c3Ryb2tlLW1pdGVybGltaXQ6MiI+PGcgdHJhbnNmb3JtPSJtYXRyaXgoMSAwIDAgMi4zNDU0MiAtNDQuMjgzIC0xMTA3LjY2MykiPjxjbGlwUGF0aCBpZD0iYSI+PHBhdGggZD0iTTQ0LjE0MiAzNzUuOTc2aDk4OS44NTd2MzM0LjI2OEg0NC4xNDJ6Ii8+PC9jbGlwUGF0aD48ZyBjbGlwLXBhdGg9InVybCgjYSkiPjxnIHN0eWxlPSJmaWxsOiNlMjAwMWE7ZmlsbC1vcGFjaXR5OjEiPjxwYXRoIGQ9Im0tLjc1LTcuNTUtMi42LjcuMSAxNy42aDYuNnYtMjEuNWgtNC45eiIgc3R5bGU9ImZpbGw6I2UyMDAxYTtmaWxsLW9wYWNpdHk6MTtmaWxsLXJ1bGU6bm9uemVybyIgdHJhbnNmb3JtPSJtYXRyaXgoMTEuNzcgMCAwIDUuMDE4MjggNDcwLjk0NiA1MzEuNzMzKSIvPjwvZz48ZyBzdHlsZT0iZmlsbDojZTIwMDFhO2ZpbGwtb3BhY2l0eToxIj48cGF0aCBkPSJNNDY5LjQgMjc2LjhjLS4zLTQuMi0zLjktNS4yLTcuNC01LjYtLjgtLjEtMS45LS4xLTMuMy0uMS0xLjcgMC0zLjYuMS01LjEuMWgtLjV2MjIuMmg2LjZWMjgzbDYuNiAxMSAuMy0uMmMxLjYtMS40IDMuMy0yLjggNC44LTQuNGwuMi0uMi01LjQtNi40YzIuNC0yIDMuNC0zLjggMy4yLTZtLTkuNiA1Ljh2LTYuN2gxYy41IDAgMiAuNyAyIDIuNHMtMS42IDMuMS0zIDQuMyIgc3R5bGU9ImZpbGw6I2UyMDAxYTtmaWxsLW9wYWNpdHk6MTtmaWxsLXJ1bGU6bm9uemVybyIgdHJhbnNmb3JtPSJtYXRyaXgoMTEuNzcgMCAwIDUuMDE4MjggLTUxMTQuNTA3IC04NjAuNTg5KSIvPjwvZz48ZyBzdHlsZT0iZmlsbDojZTIwMDFhO2ZpbGwtb3BhY2l0eToxIj48cGF0aCBkPSJNNTEzLjkgMjY2Yy00LjMtLjItOC42LS40LTEzLjEtLjRoLTMuM3Y1LjNINDc5djZsNS45LS4xdjE2LjVoNi44di0xNi41bDUuOS4xdi01LjNoLjNjMi41LS4xIDQuNS0uMSA2LjMtLjFoLjZsLTguNSAxNi41aDE3LjZ2LTZoLS4zYy0xLjcuMS0zLjQuMi01LjEuMkg1MDZsOC42LTE2LjJ6IiBzdHlsZT0iZmlsbDojZTIwMDFhO2ZpbGwtb3BhY2l0eToxO2ZpbGwtcnVsZTpub256ZXJvIiB0cmFuc2Zvcm09Im1hdHJpeCgxMS43NyAwIDAgNS4wMTgyOCAtNTExNC41MDcgLTg2MC41ODkpIi8+PC9nPjxnIHN0eWxlPSJmaWxsOiNlMjAwMWE7ZmlsbC1vcGFjaXR5OjEiPjxwYXRoIGQ9Ik02LjU1LTYuM3YtNS44bC0xMy4xLjN2MjMuOWg2LjlWMy42aDUuN1YtMkguMjV2LTQuM3oiIHN0eWxlPSJmaWxsOiNlMjAwMWE7ZmlsbC1vcGFjaXR5OjE7ZmlsbC1ydWxlOm5vbnplcm8iIHRyYW5zZm9ybT0ibWF0cml4KDExLjc3IDAgMCA1LjAxODI4IDEyMS4zNzcgNTMzLjk5MSkiLz48L2c+PGcgc3R5bGU9ImZpbGw6I2UyMDAxYTtmaWxsLW9wYWNpdHk6MSI+PHBhdGggZD0ibTMuMTUtNS40LTUuNi0uNC0uNyAxMS40IDQuNi4yeiIgc3R5bGU9ImZpbGw6I2UyMDAxYTtmaWxsLW9wYWNpdHk6MTtmaWxsLXJ1bGU6bm9uemVybyIgdHJhbnNmb3JtPSJtYXRyaXgoMTEuNzcgMCAwIDUuMDE4MjggOTk3LjA2NSA1MTguNDM1KSIvPjwvZz48ZyBzdHlsZT0iZmlsbDojZTIwMDFhO2ZpbGwtb3BhY2l0eToxIj48cGF0aCBkPSJtLTMuMy0uMzUgMyAzLjcgMy42LTMtMi45LTMuN3oiIHN0eWxlPSJmaWxsOiNlMjAwMWE7ZmlsbC1vcGFjaXR5OjE7ZmlsbC1ydWxlOm5vbnplcm8iIHRyYW5zZm9ybT0ibWF0cml4KDExLjc3IDAgMCA1LjAxODI4IDk4My41MyA1NjQuMzUyKSIvPjwvZz48L2c+PC9nPjwvc3ZnPgo=",
    website: "https://fritz.com", admin: "http://fritz.box", syncLine: "DSL",
    models: [
      { id: "fritz_box_cable", name: "FRITZ!Box Cable", re: /fritz!?\s*box\s*6\d{3}/i, pic: "generic_tower", fromDevice: true },
      { id: "fritz_box", name: "FRITZ!Box", re: /fritz/i, pic: "generic_router", fromDevice: true },
    ],
    keys: {
      rate_down: "kb_s_received", rate_up: "kb_s_sent", sync_down: "link_kb_s_received", sync_up: "link_kb_s_sent",
      wan: "is_connected", ip: "external_ip", ip6: "external_ipv6",
    },
    alt: { wifi: /^wi_fi_main/ },
    bootClass: true,
  },
  // Vodafone Station (vodafone_station, built in): Sercomm, Technicolor and UltraHub routers of Vodafone in Italy,
  // the United Kingdom, Ireland and Germany. Rates in kB/s, external IPs, active connection (DSL, fibre, Internet
  // Key), uptime (sys_uptime, no translation key), main Wi-Fi switch; its reconnect buttons are restart buttons too,
  // with a translation key, never taken for the reboot.
  vodafone_station: {
    platform: "vodafone_station", name: "Vodafone Station", color: "#e60000", logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZlcnNpb249IjEuMiIgdmlld0JveD0iNC42IDE4LjMgMTQwLjggMzQuOSI+PHN0eWxlPi5he2ZpbGw6I2U2MDAwMH08L3N0eWxlPjxwYXRoIGZpbGwtcnVsZT0iZXZlbm9kZCIgZD0iTTQuNiAzNS43YzAtOS42IDcuOC0xNy40IDE3LjQtMTcuNCA5LjUgMCAxNy4zIDcuOCAxNy4zIDE3LjQgMCA5LjctNy44IDE3LjUtMTcuMyAxNy41LTkuNiAwLTE3LjQtNy44LTE3LjQtMTcuNW03LjctLjljLjEgNi42IDUgMTAuNyA5LjggMTAuNyA1LjktLjEgOS40LTQuOSA5LjMtOS40IDAtNC40LTIuNC03LjYtNy43LTguOXYtLjNjMC0zLjMgMi41LTYuMyA1LjctNi45LS4zLS4xLS44LS4yLTEuMy0uMi0zLjYuMS03LjYgMS42LTEwLjUgNC0yLjkgMi41LTUuMyA2LjctNS4zIDExIiBjbGFzcz0iYSIvPjxwYXRoIGQ9Im01MC41IDQzLTUuMy0xMi44aDMuNWwzLjMgOC41IDMuMi04LjVoMy4zTDUzLjQgNDN6IiBjbGFzcz0iYSIvPjxwYXRoIGZpbGwtcnVsZT0iZXZlbm9kZCIgZD0iTTY5LjQgNDEuMXEtLjcgMS0xLjkgMS42LTEuMS41LTIuNi41dC0yLjctLjVxLTEuMS0uNi0xLjktMS42LS43LS45LTEuMS0yLjF0LS40LTIuNXEwLTEuMi40LTIuNHQxLjEtMi4xcS44LS45IDEuOS0xLjUgMS4yLS42IDIuNy0uNnQyLjYuNnExLjIuNiAxLjkgMS41LjguOSAxLjIgMi4xLjMgMS4yLjMgMi40IDAgMS4zLS4zIDIuNS0uNCAxLjItMS4yIDIuMU02NyAzMy44cS0uNC0uNS0uOS0uOHQtMS4yLS4zLTEuMy4zcS0uNS4zLS44LjgtLjQuNS0uNiAxLjJ0LS4yIDEuNXEwIC45LjIgMS42dC41IDEuMnEuNC41LjkuOC42LjMgMS4zLjN0MS4yLS4zLjktLjguNi0xLjJxLjEtLjcuMS0xLjYgMC0uOC0uMS0xLjUtLjItLjctLjYtMS4ybTEyLjcgOS4xcS0uNy4zLTEuNy4zLTEuNCAwLTIuMy0uNS0xLS42LTEuNy0xLjV0LTEuMS0yLjFxLS4zLTEuMi0uMy0yLjYgMC0xLjIuNC0yLjQuMy0xLjIgMS4xLTIuMS43LS45IDEuOC0xLjUgMS4yLS42IDIuNy0uNiAxIDAgMi4xLjR2LTQuOUg4NFY0M2gtM2wtLjEtMXEtLjUuNS0xLjIuOU03Ny41IDMzcS0uNi4zLS45LjgtLjQuNi0uNiAxLjMtLjIuNi0uMiAxLjQgMCAuNy4xIDEuNS4yLjcuNiAxLjIuMy42LjguOS42LjMgMS4zLjMuNiAwIDEuMi0uMy43LS4zLjktLjhWMzNxLS45LS4zLTEuNy0uMy0uOSAwLTEuNS4zTTkyIDQyLjlxLS45LjMtMS44LjN0LTEuNi0uMnEtLjgtLjMtMS4zLS44LS42LS41LTEtMS4zLS4zLS43LS4zLTEuNyAwLS45LjMtMS43LjQtLjcgMS0xLjIuNy0uNSAxLjUtLjh0MS43LS41cS42LS4xIDEuNC0uMi43LS4xIDEuMi0uMXYtLjJxMC0xLS41LTEuNS0uNS0uNC0xLjUtLjQtLjUgMC0xLjEuMS0uNS4xLS44LjMtLjQuMi0uNy40LS40LjItLjUuNGwtMS4xLTIuM3EuMi0uMi42LS41LjUtLjIgMS4xLS41LjYtLjIgMS40LS40LjctLjIgMS42LS4yIDEuMSAwIDIgLjMuOC4zIDEuNS45LjYuNi45IDEuNS40LjkuNCAyLjJ2OC4xaC0zbC0uMS0uOXEtLjUuNi0xLjMuOW0tMS01LjZxLTEgLjItMS40LjctLjUuNS0uNSAxLjF0LjUgMSAxLjMuNHEuNyAwIDEuMi0uMy42LS4yIDEuMS0uNlYzN3EtLjYgMC0xLjEuMS0uNiAwLTEuMS4yIiBjbGFzcz0iYSIvPjxwYXRoIGQ9Ik0xMDYuNSAyOC4zcS0uMi0uMS0uNy0uMy0uNC0uMS0xLjItLjEtLjcgMC0xLjEuNC0uNS40LS41IDEuM3YuNmgyLjh2Mi43SDEwM1Y0M2gtMy4yVjMyLjloLTEuN3YtMi43aDEuN3YtLjZxMC0xLjMuMy0yLjEuMy0uOS45LTEuNC41LS42IDEuMy0uOC44LS4zIDEuNy0uMyAxLjEgMCAxLjkuMi44LjMuOS4zeiIgY2xhc3M9ImEiLz48cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGQ9Ik0xMTcgNDEuMXEtLjcgMS0xLjkgMS42LTEuMS41LTIuNi41dC0yLjctLjVxLTEuMS0uNi0xLjktMS42LS43LS45LTEuMS0yLjF0LS40LTIuNXEwLTEuMi40LTIuNHQxLjEtMi4xcS44LS45IDEuOS0xLjUgMS4yLS42IDIuNy0uNnQyLjYuNnExLjIuNiAxLjkgMS41LjguOSAxLjIgMi4xdC4zIDIuNHEuMSAxLjMtLjMgMi41dC0xLjIgMi4xbS0yLjQtNy4zcS0uNC0uNS0uOS0uOHQtMS4yLS4zLTEuMy4zcS0uNS4zLS44LjgtLjQuNS0uNiAxLjJ0LS4yIDEuNXEwIC45LjIgMS42dC41IDEuMnEuNC41LjkuOC42LjMgMS4zLjN0MS4yLS4zLjktLjguNi0xLjJxLjEtLjcuMS0xLjYgMC0uOC0uMS0xLjUtLjItLjctLjYtMS4yIiBjbGFzcz0iYSIvPjxwYXRoIGQ9Ik0xMjguNyA0M3YtNy4zcTAtMS41LS42LTIuMi0uNi0uOC0xLjctLjgtLjggMC0xLjQuNC0uNy40LTEuMS44VjQzaC0zLjNWMzAuMmgzbC4xIDFxLjgtLjYgMS43LS45IDEtLjQgMi0uNHQxLjguM3EuOS4zIDEuNSAxIC42LjYuOSAxLjd0LjMgMi41VjQzeiIgY2xhc3M9ImEiLz48cGF0aCBmaWxsLXJ1bGU9ImV2ZW5vZGQiIGQ9Ik0xNDAuNSA0MC40cS42IDAgMS4yLS4xdDEtLjNxLjUtLjIuOC0uMy4zLS4yLjUtLjRsLjggMi43cS0uMS4xLS41LjMtLjUuMy0xLjEuNXQtMS40LjMtMS44LjFxLTEuMiAwLTIuMy0uNHQtMi0xLjJxLS44LS44LTEuMy0yLS41LTEuMy0uNS0zIDAtMS42LjQtMi45LjUtMS4yIDEuMy0yIC44LS45IDEuOS0xLjMgMS0uNSAyLjItLjUgMS4zIDAgMi4zLjR0MS44IDEuMnEuNy45IDEuMSAyLjIuNSAxLjMuNSAzLjF2LjZoLTguM3EuMiAxLjYgMSAyLjMuOS43IDIuNC43bS43LTcuM3EtLjMtLjMtLjctLjQtLjQtLjItLjgtLjItLjggMC0xLjYuNy0uNy42LS45IDEuOWg0LjlxLS4xLS43LS4zLTEuMnQtLjYtLjgiIGNsYXNzPSJhIi8+PC9zdmc+Cg==",
    website: "https://www.vodafone.com", admin: "http://192.168.1.1",
    models: [
      { id: "vodafone_gigabox", name: "Vodafone Gigabox", re: /gigabox/i, pic: "generic_tower" },
      { id: "vodafone_power_station", name: "Vodafone Power Station", re: /shg30[0-9]0|power\s*station/i, pic: "generic_tower" },
      { id: "vodafone_wifi6_station", name: "Vodafone WiFi 6 Station", re: /rhg3006|cga6444|wi-?fi\s*6\s*station/i, pic: "generic_hub" },
      { id: "vodafone_ultra_hub", name: "Vodafone Ultra Hub", re: /ultra\s*hub|fg4278|dgm4980/i, pic: "generic_tower" },
      { id: "vodafone_vox", name: "Vodafone Vox 3.0", re: /thg3000|vox/i, pic: "generic_hub" },
      { id: "vodafone_h300s", name: "Vodafone H300S", re: /h300s/i, pic: "generic_hub" },
    ],
    keys: { rate_down: "down_stream", rate_up: "up_stream", ip: "external_ipv4", ip6: "external_ipv6", infra: "active_connection", wifi: "main" },
    bootClass: true,
    infraLink: true,
  },
  // Swisscom Internet-Box (swisscom, built in): presence detection only, a device tracker per connected device and
  // no entity for the box itself. The box is the integration: its connected devices are counted.
  swisscom: {
    platform: "swisscom", name: "Swisscom Internet-Box", color: "#1b2f78", logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNTQxIiBoZWlnaHQ9IjQxNyIgdmVyc2lvbj0iMS4yIj48ZGVmcz48cmFkaWFsR3JhZGllbnQgaWQ9ImIiIGN4PSIwIiBjeT0iMCIgcj0iMSIgZ3JhZGllbnRUcmFuc2Zvcm09InRyYW5zbGF0ZSgxMzguNDE0IDc5LjczNilzY2FsZSg4Mi4yMjMpIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMDAzNzg5Ii8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjNWZjN2ZmIiBzdG9wLW9wYWNpdHk9Ii45OCIvPjwvcmFkaWFsR3JhZGllbnQ+PHJhZGlhbEdyYWRpZW50IGlkPSJjIiBjeD0iMCIgY3k9IjAiIHI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoMTkzLjU3IDY4LjYwNClzY2FsZSg5OC4xNjMpIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjZWMwYTFjIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjYmIwZTE1Ii8+PC9yYWRpYWxHcmFkaWVudD48cmFkaWFsR3JhZGllbnQgaWQ9ImQiIGN4PSIwIiBjeT0iMCIgcj0iMSIgZ3JhZGllbnRUcmFuc2Zvcm09InRyYW5zbGF0ZSgyODQuMTUgMjA4LjQ2OClzY2FsZSgxNjguNjA1KSIgZ3JhZGllbnRVbml0cz0idXNlclNwYWNlT25Vc2UiPjxzdG9wIG9mZnNldD0iMCIgc3RvcC1jb2xvcj0iIzViYzBmZiIgc3RvcC1vcGFjaXR5PSIuOTgiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiMwMDM3ODkiLz48L3JhZGlhbEdyYWRpZW50PjxyYWRpYWxHcmFkaWVudCBpZD0iZSIgY3g9IjAiIGN5PSIwIiByPSIxIiBncmFkaWVudFRyYW5zZm9ybT0idHJhbnNsYXRlKDY5LjY0NCAyNzYuMDM1KXNjYWxlKDExMC4xNDcpIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjNDJiNGYzIiBzdG9wLW9wYWNpdHk9Ii45OCIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzAwM2E4MCIvPjwvcmFkaWFsR3JhZGllbnQ+PHJhZGlhbEdyYWRpZW50IGlkPSJmIiBjeD0iMCIgY3k9IjAiIHI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoMjEwLjk3NiAxNDQuMjQ1KXNjYWxlKDE5NC42MTMpIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjNWZjN2ZmIi8+PHN0b3Agb2Zmc2V0PSIxIiBzdG9wLWNvbG9yPSIjMDAzNzg1IiBzdG9wLW9wYWNpdHk9Ii45OCIvPjwvcmFkaWFsR3JhZGllbnQ+PHJhZGlhbEdyYWRpZW50IGlkPSJnIiBjeD0iMCIgY3k9IjAiIHI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJ0cmFuc2xhdGUoNDIuNjk4IDEwNi42ODkpc2NhbGUoMjI0Ljk0MikiIGdyYWRpZW50VW5pdHM9InVzZXJTcGFjZU9uVXNlIj48c3RvcCBvZmZzZXQ9IjAiIHN0b3AtY29sb3I9IiNlYzBhMWMiLz48c3RvcCBvZmZzZXQ9IjEiIHN0b3AtY29sb3I9IiM5ZTBkMTgiLz48L3JhZGlhbEdyYWRpZW50PjxsaW5lYXJHcmFkaWVudCBpZD0iYSIgeDI9IjEiIGdyYWRpZW50VHJhbnNmb3JtPSJtYXRyaXgoLTM4LjQ1MiAtMTQ2LjcxNSA0Ny44ODggLTEyLjU1MSAxMzMuNzczIDM3NS4zNjcpIiBncmFkaWVudFVuaXRzPSJ1c2VyU3BhY2VPblVzZSI+PHN0b3Agb2Zmc2V0PSIwIiBzdG9wLWNvbG9yPSIjMzUwNzA2Ii8+PHN0b3Agb2Zmc2V0PSIuMzYiIHN0b3AtY29sb3I9IiMzZjA4MDgiLz48c3RvcCBvZmZzZXQ9Ii45OCIgc3RvcC1jb2xvcj0iIzViMGMwZSIvPjxzdG9wIG9mZnNldD0iMSIgc3RvcC1jb2xvcj0iIzVjMGMwZSIvPjwvbGluZWFyR3JhZGllbnQ+PC9kZWZzPjxwYXRoIGZpbGwtcnVsZT0iZXZlbm9kZCIgZD0iTTEwMTAuMyAxNjYuNHEtMy44LTEuNC03LjYtMi41VDk5NSAxNjJ0LTcuOS0xLjNxLTMuOS0uNC03LjktLjZjLTExLjggMC0yMS4xIDMuMS0yMS4xIDEzLjkgMCAyNS40IDY1LjUgOS44IDY1LjUgNjIuMSAwIDM1LjQtMjguOCA0OC45LTYxLjIgNDguOXEtNS41IDAtMTEtLjR0LTEwLjktMS4yLTEwLjgtMi0xMC43LTIuOGwyLjYtMzEuMXE0LjggMS42IDkuNiAyLjggNC45IDEuMyA5LjggMi4ydDkuOSAxLjVxNSAuNSAxMCAuN2MxMi41IDAgMjIuOC00IDIyLjgtMTQuOCAwLTI3LjMtNjUuNC05LjgtNjUuNC02MS45IDAtMzIuNyAyNy40LTQ2IDU3LjctNDZxNS4yLS4xIDEwLjUuMyA1LjIuNCAxMC4zIDEuMiA1LjIuOCAxMC4zIDIuMSA1LjEgMS4yIDEwIDIuOXptLTExOS42IDBxLTMuOC0xLjQtNy42LTIuNXQtNy43LTEuOS03LjgtMS4zcS00LS41LTgtLjdjLTExLjggMC0yMS4zIDMuMS0yMS4zIDEzLjkgMCAyNS40IDY1LjcgOS44IDY1LjcgNjIuMSAwIDM1LjUtMjkgNDktNjEuMSA0OXEtNS42IDAtMTEuMS0uNS01LjYtLjQtMTEuMS0xLjJ0LTEwLjktMnEtNS41LTEuMi0xMC44LTIuOGwyLjgtMzFxNC44IDEuNSA5LjcgMi44IDQuOSAxLjIgOS44IDIuMSA1IC45IDEwIDEuNSA1IC41IDEwIC44YzEyLjMgMCAyMi42LTQuMSAyMi42LTE0LjkgMC0yNy4yLTY1LjctOS44LTY1LjctNjEuOSAwLTMyLjYgMjcuNy00NiA1Ny43LTQ2cTUuMyAwIDEwLjYuNHQxMC41IDEuMiAxMC40IDJxNS4xIDEuMiAxMC4yIDIuOXptNjA0LjgtMzQuN2gtLjF6bTQ1IDQ5djEwMS4xaC0zNy45di05My4yYzAtMTUuMS00LjQtMjUuMi0yMC40LTI1LjJzLTMwLjMgMTQuMi0zMC4zIDM5LjZ2NzkuMWgtMzcuMnYtOTMuNWMwLTE0LjEtNC42LTI1LjItMjAuOC0yNS4yLTE2LjkgMC0zMCAxNS43LTMwIDQxLjFWMjgyaC0zOC41VjEzNC44YzI1LjEtMy4xIDM0LjYgNy4yIDM1LjcgMjMuNiAyLjItNC4xIDQuOS03LjkgOC4yLTExLjIgMy4yLTMuNCA2LjktNi4zIDExLTguNiA0LTIuNCA4LjMtNC4xIDEyLjktNS4zIDQuNS0xLjIgOS4xLTEuNyAxMy44LTEuNiAyNi40IDAgMzYuOSAxNC43IDQwLjggMjguNiA2LjQtMTQuNiAyMi44LTI4LjYgNDcuNi0yOC42IDI4LjUgMCA0NS4xIDE1LjUgNDUuMSA0OW0tODE5LTQ1LjljLTguMiA0My43LTI5LjMgMTEyLjUtNDIuNiAxNDcuMWgtNDBsLTI4LjMtOTcuOGgtLjVsLTI4LjIgOTcuOGgtMzkuOGMtMTIuOS0zNC4xLTM2LTEwNS4yLTQyLjYtMTQ3LjFoMzcuN0w1NjIuMSAyMzZoLjVsMjkuOC0xMDEuMmgzNy43bDI5IDEwMC40aC42bDI1LjEtMTAwLjR6bS0yNDQuNiAzMS42cS0zLjctMS40LTcuNS0yLjUtMy45LTEuMS03LjgtMS45dC03LjgtMS4zcS00LS41LTcuOS0uNmMtMTEuOSAwLTIwLjggMy4xLTIwLjggMTMuOCAwIDI1LjUgNjUuMiA5LjggNjUuMiA2Mi4yIDAgMzUuNC0yOC44IDQ4LjktNjEuMiA0OC45cS01LjUgMC0xMS0uNC01LjQtLjQtMTAuOS0xLjItNS40LS44LTEwLjgtMi01LjQtMS4zLTEwLjYtMi44bDIuMi0zMS4xcTQuOCAxLjYgOS43IDIuOHQ5LjkgMi4xcTQuOS45IDkuOSAxLjUgNS4xLjYgMTAuMS44YzEyLjUgMCAyMi44LTQuMSAyMi44LTE0LjkgMC0yNy4yLTY1LjItOS44LTY1LjItNjEuOSAwLTMyLjYgMjcuNC00NS45IDU3LjctNDUuOXE1LjItLjEgMTAuNS4zIDUuMi40IDEwLjMgMS4yIDUuMi44IDEwLjMgMiA1IDEuMyAxMCAyLjl6TTEyMzEuNSAyODVjLTQxLjggMC03MS4xLTIyLjgtNzEuMS03NC4xIDAtNDYgMzAuOC03OS4yIDc1LjUtNzkuMiA0MS42IDAgNjguNSAyMy41IDY4LjUgNzMuNCAwIDQ4LjEtMjkuMiA3OS45LTcyLjkgNzkuOW0xLjYtMTIwLjhjLTE3IDAtMzMuMSAxMi41LTMzLjEgNDQuOCAwIDI4IDEwLjUgNDMuNyAzMi42IDQzLjcgMTguNyAwIDMzLjEtMTUuMiAzMy4xLTQ0LjkgMC0yOC41LTEwLjMtNDMuNi0zMi42LTQzLjZtLTQ5NC40IDEuNWMwLTI3LjggMjAtMzIuNiAzNy44LTMwLjlWMjgyaC0zNy44em0xMS44LTUxLjJjLTIuOC0xLjItNS4zLTMtNy40LTUuMS0yLjEtMi4yLTMuOC00LjctNS03LjVzLTEuOC01LjgtMS44LTguOWMuMy02LjEgMi45LTExLjkgNy4zLTE2LjEgNC40LTQuMyAxMC4zLTYuNiAxNi40LTYuNiA2LjIgMCAxMi4xIDIuMyAxNi41IDYuNiA0LjQgNC4yIDcgMTAgNy4zIDE2LjEgMCAzLjItLjcgNi4zLTIgOS4yLTEuMiAyLjktMyA1LjUtNS4zIDcuN3MtNSAzLjktNy45IDVxLTQuNSAxLjY1LTkuMyAxLjVjLTMtLjEtNi0uNy04LjgtMS45bTM2MSAxNzAuMWMtNDMuNyAwLTcyLjItMjEuOC03Mi4yLTc0IDAtNDQuMiAyNC41LTc4LjMgNzguMS03OC4zcTQuNiAwIDkuMS40IDQuNi40IDkuMSAxLjJ0OSAxLjlxNC40IDEuMiA4LjcgMi43bC04LjEgMzAuOHEtMy4yLTEuMy02LjUtMi4yLTMuMy0xLTYuNi0xLjctMy40LS42LTYuOC0xdC02LjgtLjVjLTI3LjUgMC0zOC44IDE4LTM4LjggNDQuOSAwIDI2LjIgMTAuMyA0My42IDM3LjMgNDMuNnEzLjggMCA3LjYtLjR0Ny42LTEuM3EzLjctLjggNy40LTIgMy42LTEuMSA3LjEtMi43bDQuNCAzMC4zYy03LjQgNC43LTIzIDguMy0zOS40IDguM3oiIHN0eWxlPSJmaWxsOiMwMTUiLz48cGF0aCBkPSJNMTM5LjMgMTA3LjNjLTIuMy4zLTQuNi45LTYuOCAxLjctMi4xLjktNC4yIDIuMS02IDMuNS0xLjkgMS41LTMuNSAzLjEtNC45IDVzLTIuNiAzLjktMy40IDYuMWMtMy44IDguNC01LjggMTcuNi0xMS4zIDI1LjEtMTEuNSAxNS42LTQxIDEyLTQ1LjYgMzMuNS02LjYgMzEuNSAzNC40IDM4LjIgNDYuNiA2MC4yIDguOSAxNi4zIDQuNiA0MS4zIDIxLjUgNTIuN3EuOS43IDEuOSAxLjIgMS4xLjYgMi4xIDEgMS4xLjUgMi4yLjkgMSAuNCAyLjIuNy4yIDAgLjQuMS4yIDAgLjQuMWguNHEuMi4xLjQuMWMuMSAwLS4xLTE5MS45LS4xLTE5MS45IiBzdHlsZT0iZmlsbDojZmZmIi8+PHBhdGggZD0ibTEzOS40IDI5OS4zLTEuNi0uM3EtMS4yLS4zLTIuMy0uNy0xLS40LTIuMS0uOXQtMi4xLTFsLTItMS4yYy0xNi45LTExLjQtMTIuNS0zNi43LTIxLjQtNTIuOHEtMS4yLTEuOS0yLjUtMy43LTEuNC0xLjktMi45LTMuNi0xLjYtMS42LTMuMy0zLjItMS43LTEuNS0zLjUtMi44bC0uNS0uNGMtMS45IDItNC44IDUtOS41IDkuN3EtMS40IDEuNC0yLjcgMi44LTEuMyAxLjUtMi42IDIuOS0xLjMgMS41LTIuNSAzdC0yLjQgMy4xcTQuMSA0LjEgNy44IDguNSAzLjcgNC41IDcuMSA5LjJ0Ni40IDkuNnEzIDUgNS42IDEwLjJjOC4xIDE4LjMgMTAuMyAzOC4yIDE2LjcgNTcuMXEuOCAyLjYgMS44IDUuMnQyLjIgNS4xIDIuNSA0LjlxMS40IDIuNCAyLjkgNC43IDEgMS41IDIuMiAyLjh0Mi42IDIuNXExLjQgMS4xIDIuOSAyLjEgMS41LjkgMy4yIDEuNnYtNzQuNnoiIHN0eWxlPSJmaWxsOnVybCgjYSkiLz48cGF0aCBkPSJNMTE5LjMgNjcuMWMxLjggMiA0LjEgNC4zIDYuMSA2LjQgMiAyLjIgNC44IDUgNy44IDcuOSAxLjggMS43IDQuMSA0IDYgNS43Vi44cS0uOC0uMS0xLjUtLjItLjgtLjEtMS41LS4yaC0zLjFxLTEuOS4xLTMuOC40LTEuOS4yLTMuOC42dC0zLjguOWwtMy42IDEuMnEtMS42LjYtMy4yIDEuM3QtMy4xIDEuNXEtMS40LjktMi45IDEuOS0xLjQuOS0yLjcgMi0xLjUgMS4yLTIuNyAyLjYtMS4zIDEuNS0yLjMgMy4xdC0xLjcgMy40LTEuMSAzLjZxLS40IDIuNi0uNCA1LjMgMCAyLjYuNCA1LjIuNSAyLjYgMS4zIDUuMS45IDIuNSAyLjEgNC44bDEuNiAzLjJxLjggMS42IDEuNyAzLjF0MS45IDNsMiAzYy43LjkgMi4xIDIuNCAzLjIgMy43IDIuMyAyLjQgNC43IDUuMSA3LjEgNy44IiBzdHlsZT0iZmlsbDp1cmwoI2IpIi8+PHBhdGggZD0iTTI1Ni45IDEzMy44cS0uNC00LjktMS4yLTkuNy0uOC00LjktMi05LjYtMS4zLTQuOC0yLjktOS40dC0zLjctOS4xcS0xLjgtMy44LTMuOS03LjUtMi4xLTMuNi00LjUtNy4xLTIuNS0zLjUtNS4yLTYuNy0yLjctMy4zLTUuNy02LjNjLS44LS44LTEuNi0xLjYtMi40LTIuM3EtMS43LTEuNi0zLjQtMy4xLTEuOC0xLjUtMy42LTIuOXQtMy43LTIuN3EtMS45LTEuNC0zLjgtMi42dC0zLjktMi40cS0xLjktMS4xLTMuOS0yLjItMi0xLTQuMS0yLTItMS00LjEtMS45LTMuNS0xLjQtNy0yLjZ0LTcuMi0yLjFxLTMuNi0uOS03LjMtMS41LTMuNi0uNi03LjMtLjktMy41LS40LTYuOS0uMy0zLjQgMC02LjguNi0zLjQuNS02LjcgMS40LTMuMyAxLTYuNCAyLjR2NDMuNmM0LjkgNC41IDEwLjggOS45IDEzLjcgMTIuNSAyLjEgMS45IDQuMSAzLjYgNi4yIDUuNGw2LjEgNS4xIDYuMyA1LjRjMi42IDIuMiAxMiA5LjcgMTMuMSAxMC43bDEuOCAxLjQgMjMuNyAxOS4zLjUuNGMzLjIgMi41IDE5LjYgMTUuNyAyNy42IDIyLjZzMTQuMSAxMi4yIDE0LjYgMTIuOHEuNi0yLjcgMS4xLTUuMy42LTIuNyAxLTUuNWwuOC01LjRxLjQtMi43LjctNS41LjMtMy4zLjUtNi43dC4zLTYuOHEwLTMuNC0uMS02LjctLjEtMy40LS4zLTYuOCIgc3R5bGU9ImZpbGw6dXJsKCNjKSIvPjxwYXRoIGQ9Ik0zMDguMiAyNjAuM3EtMS00LTIuNC03Ljl0LTMuMS03LjdxLTEuNi0zLjgtMy42LTcuNS0yLTMuNi00LjItNy4xLTMuMi00LjktNi43LTkuNi0zLjQtNC43LTcuMS05LjJ0LTcuNy04LjgtOC4yLTguM2MtNC00LjEtOC4xLTcuOC0xMi4yLTExLjYtLjQgMS44LTEuNCA2LjItMy41IDEyLjgtMSAzLjUtMi45IDkuMi0zLjcgMTEuNC0xLjEgMy4xLTMuMiA4LjctNC42IDEyLjItMiA1LjEtNS4xIDEyLjItNy44IDE4LjItNCA4LjUtNi4zIDEyLjYtMTAuNyAyMC44LTIgMy42LTMuNyA3LjEtNi4yIDExLjQtLjkgMS41LTEuOCAzLTIuOCA0LjctLjUuNy01LjYgOS02LjEgMTAtMS4xIDEuNi0yLjIgMy40LTIuOSA0LjQtNi4yIDkuNC02LjcgOS45LTcuNyAxMS4zLTIuMiAzLjEuOS0xLjItMy41IDQuOWwtMTAuMiAxNC40Yy0xLjUgMi4xLTYuNiA4LjgtMTIuMiAxNS44LTUuNyA2LjktMTEuNCAxNC42LTE0IDE3LjZsLTE4IDIxLjJ2NDIuNmM3LjYtLjYgMTUuNS0xLjYgMjMuNi0zLjFxMy45LS43IDcuOC0xLjYgMy44LS44IDcuNy0xLjggMy44LS45IDcuNi0yIDMuOS0xIDcuNi0yLjIgMy40LTEuMSA2LjYtMi4yIDMuMy0xLjEgNi42LTIuMyAzLjItMS4yIDYuNS0yLjUgMy4yLTEuMyA2LjQtMi43bDUuNi0yLjZxMi45LTEuMyA1LjYtMi43IDIuOC0xLjQgNS42LTIuOSAyLjctMS41IDUuNC0zLjEgMy41LTIgNi45LTQuMSAzLjMtMi4yIDYuNi00LjV0Ni41LTQuN3EzLjEtMi41IDYuMi01LjEgMy40LTIuOSA2LjctNiAzLjItMy4xIDYuMi02LjQgMy0zLjQgNS44LTYuOXQ1LjQtNy4zIDQuOS03LjkgNC4zLTguNHExLjktNC4zIDMuNS04LjcgMS41LTQuNCAyLjctOWwxLjItNS4ycS41LTIuNy45LTUuMy40LTIuNy42LTUuNC4zLTIuNy40LTUuMy4xLTMuMS4xLTYuMS0uMS0zLS40LTYtLjItMy4xLS43LTYtLjUtMy0xLjMtNiIgc3R5bGU9ImZpbGw6dXJsKCNkKSIvPjxwYXRoIGQ9Ik0xMjguNSAzNjQuOXEtMS41LTIuMy0yLjktNC43dC0yLjYtNC45LTIuMi01LjEtMS43LTUuMmMtNi40LTE5LTguNC0zOS0xNi44LTU3LjFxLTIuNS01LjItNS41LTEwLjItMy00LjktNi40LTkuNnQtNy4xLTkuMnEtMy43LTQuNC03LjgtOC41LTEuMSAxLjQtMi4xIDIuOC0xLjEgMS40LTIgMi45LTEgMS41LTIgMi45bC0xLjggM3EtLjggMS40LTEuNSAyLjktLjggMS40LTEuNSAyLjhsLTEuMiAzLTEuMiAzcS0uMy44LS41IDEuNy0uMy45LS41IDEuN2wtLjQgMS44cS0uMi45LS40IDEuNy0uMSAxLS4zIDEuOWwtLjIgMS44LS4yIDEuOHEtLjEgMS0uMSAxLjl2Mi40cTAgMS4yLjEgMi4zIDAgMS4yLjIgMi40LjEgMS4yLjMgMi40LjIgMS4zLjUgMi42LjIgMS4zLjYgMi41LjMgMS4zLjcgMi42LjQgMS4yLjggMi41LjYgMS42IDEuMiAzLjEuNyAxLjYgMS40IDMuMS43IDEuNiAxLjUgMy4xdDEuNyAyLjlsMSAxLjdxMS44IDIuOSAzLjggNS42IDIgMi44IDQuMiA1LjQgMi4xIDIuNiA0LjUgNS4xIDIuNCAyLjQgNC45IDQuN2wyLjggMi42cTEuNSAxLjMgMyAyLjVsMyAyLjRxMS42IDEuMiAzLjEgMi4zYzIuOCAyIDUuNyA0LjEgOC42IDUuOCA0LjEgMi40IDggNC43IDEyIDYuOCA1LjYgMi45IDE0LjMgNi45IDE5LjkgOS4xcS0xLjctLjctMy4yLTEuNi0xLjUtMS0yLjktMi4xLTEuNC0xLjItMi42LTIuNXQtMi4yLTIuOCIgc3R5bGU9ImZpbGw6dXJsKCNlKSIvPjxwYXRoIGQ9Ik0yNTIuOSAxODIuNWMtLjUtLjUtNy4xLTYuNC0xNC42LTEyLjhzLTI0LjUtMjAuMS0yNy42LTIyLjZsLS41LS40LTIzLjctMTkuMnEtMS4zNS0xLjA1LTEuOC0xLjVjLTEuMS0uOS0xMC41LTguNS0xMy4xLTEwLjdsLTYuMy01LjMtNi4xLTVjLTIuMi0xLjgtNC0zLjYtNi4yLTUuNC0yLjktMi43LTguOC04LjItMTMuNy0xMi41LTEuOS0xLjgtNC4xLTQuMS01LjktNS43LTMtMi44LTUuMy01LjEtNy44LTcuOC0yLjYtMi43LTQuMy00LjUtNi4xLTYuNS0yLjYtMi43LTUtNS40LTcuMS03LjlsLTIuNS0yLjljMS40IDIuNCA0LjQgNi42IDUuOSA4LjggNC4xIDYgMy4zIDQuNyA3LjQgMTAuOCAyLjggNC4xIDcuNSAxMS43IDEwIDE2cS4yLjIuMy40dC4yLjVsLjIuNC4yLjQgMS4yIDIuMnEuNSAxLjIgMSAyLjMuNiAxLjIgMSAyLjMuNSAxLjIuOSAyLjQuMi41LjQgMS4xLjEuNS4zIDEuMS4xLjUuMiAxLjF0LjEgMS4ydjI2Ni42bDE4LTIxLjJjMi42LTMuMSA4LjQtMTAuNiAxNC0xNy43IDUuNS03LjEgMTAuNS0xMy43IDEyLjItMTUuN2wxMC4zLTE0LjZjNC4zLTYuMSAxLjItMS45IDMuNS01IC45LTEuNCAxLjUtMS44IDcuNi0xMS4ybDIuOS00LjVjLjUtLjkgNS42LTkuMiA2LjEtMTAgMS0xLjYgMS45LTMuMiAyLjgtNC43IDIuNS00LjMgNC4xLTcuNyA2LjItMTEuNCA0LjQtOC4xIDYuNi0xMi4yIDEwLjYtMjAuNyAyLjgtNiA1LjktMTMuMSA3LjgtMTguMiAxLjUtMy41IDMuNi05LjIgNC42LTEyLjIuOC0yLjIgMi43LTcuOSAzLjgtMTEuMyAyLTYuNyAzLTExLjEgMy40LTEyLjl6IiBzdHlsZT0iZmlsbDp1cmwoI2YpIi8+PHBhdGggZD0iTTc1LjQgMjUwLjJxMS4yLTEuNiAyLjUtMy4xIDEuMi0xLjUgMi41LTMgMS4zLTEuNCAyLjYtMi45IDEuMy0xLjQgMi43LTIuOGM0LjctNC43IDcuNS03LjcgOS41LTkuNy0xNi4zLTEyLjktMzguOS0yMi41LTMzLjktNDYuNSA0LjYtMjEuNCAzNC4xLTE3LjggNDUuNi0zMy40IDUuNS03LjUgNy41LTE2LjcgMTEuMy0yNS4xLjgtMi4yIDItNC4yIDMuNC02LjFzMy0zLjYgNC45LTVjMS44LTEuNCAzLjktMi42IDYtMy41IDIuMi0uOSA0LjUtMS40IDYuOC0xLjdxMC0uNi0uMS0xLjItLjEtLjUtLjItMS4xLS4yLS42LS4zLTEuMS0uMi0uNi0uNC0xLjEtLjQtMS4yLS45LTIuNC0uNS0xLjEtMS0yLjMtLjUtMS4xLTEtMi4zbC0xLjItMi4yLS4yLS40LS4yLS40cS0uMS0uMy0uMi0uNS0uMi0uMi0uMy0uNGMtMi41LTQuMy03LjItMTEuOC0xMC0xNi00LjEtNi4xLTMuMi00LjgtNy40LTEwLjgtMS41LTIuMi00LjUtNi41LTUuOS04LjhsLS4yLS4yLS4yLS4ycS0uMS0uMS0uMi0uMyAwLS4xLS4xLS4yLTEuMS0xLjQtMi4xLTIuOWwtMS44LTNxLS45LTEuNi0xLjgtMy4xLS44LTEuNi0xLjUtMy4ybC0xLjEtMi42LTEzLjIgOS44Yy0xMC41IDcuNy0yMSAxNS4yLTMxLjEgMjMuM0M1MCA3OSA0My40IDg0LjUgMzcuMiA5MC4xcS0yLjQgMi4xLTQuNiA0LjMtMi4zIDIuMS00LjUgNC40LTIuMSAyLjItNC4yIDQuNXQtNC4yIDQuN2MtMTAgMTIuMy0xOCAyNi0xOS4xIDQxLjZxLS4xIDEtLjEgMS45LS4xIDEtLjEgMiAwIC45LjEgMS45IDAgLjkuMSAxLjkgMCAxIC4xIDIgLjEgMS4xLjMgMi4xLjEgMSAuMyAyIC4xIDEgLjMgMiAuOCAzLjYgMS45IDcgMS4xIDMuNSAyLjcgNi44IDEuNSAzLjMgMy4zIDYuNCAxLjkgMy4xIDQuMSA1LjkgMi41IDMuMiA1LjIgNi4zIDIuNiAzIDUuNCA1Ljl0NS44IDUuNiA2LjEgNS4zbDQgMy42YzkuNiA4LjIgMTkuNCAxNi4zIDI4LjYgMjUuMyAyLjYgMi40IDUuMSA1IDcuNSA3LjZsLS43LS44eiIgc3R5bGU9ImZpbGw6dXJsKCNnKSIvPjwvc3ZnPgo=",
    website: "https://www.swisscom.ch", admin: "http://internetbox.home", trackersOnly: true, defaultModel: "internet_box",
    models: [{ id: "internet_box", name: "Internet-Box", re: /internet-?box/i, pic: "generic_hub" }],
    keys: {},
  },
  // Sagemcom F@st (sagemcom_fast, custom): the reboot button (device_class restart) on the gateway device, and a
  // tracker per connected device. The F@st routers are rebranded by many providers: the model gives the provider.
  sagemcom_fast: {
    platform: "sagemcom_fast", name: "Sagemcom F@st", color: "#00838f", logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCA1NCA3MiI+PGltYWdlIHdpZHRoPSI1NCIgaGVpZ2h0PSI3MiIgaHJlZj0iZGF0YTppbWFnZS9wbmc7YmFzZTY0LGlWQk9SdzBLR2dvQUFBQU5TVWhFVWdBQUFEWUFBQUJJQ0FZQUFBQzliUVpzQUFBUTRFbEVRVlJvM3UyYmVaQmVWWlhBZitmYzkrMjlKZW5zQVVKQ0NHYUJURUlJS3VLQ09DZ0dIQkZRWUFSaEJoU2R3ZzFGS1VFRkJwQnlHVUVHUkFIRkFlTkVCOFFDQnhGWkVrQkFBeVJDQXRrN0srbE9kNmY3NjI5NTc5NHpmM1FuaERYZjExbEdxenhWcityN3F1NTk5LzNldWZmY2M4ODVUOWdObWY3b2V0YkVDU1U4c1hsYUNsS29TQmp2WFpocUxrdzF0VWtHWTRFV0lEZlFyUXgwaWNrR3ZDeFhyODg1cjB0U3BxdTJGYTBuVWtmV2xOR3BpQmVQR2p2b1o1UEJkQnA5LzBhNnZhY1BUMHVPZklrdzNXczR4bHc0Mmx5WVlsRVlqck1zYXBnWTJHdEhsU0RnRmJ4VXhHczdYcGVxbDRmVTYrK3o2RFBiU2xMTWk5S29qczN2RzcxM3dTYmYxODc2YWt5dkR6VGtiRmhGd25GQnc4ZUNDMi9GaGFFV0diZ0FVUUJuaUJxSXZjNHdCa0d3ZnJCK3dFU1IvdDlkNHZWeDUrV09OSHBQc1NUdGpVNFpxaEZyamgrKzU4RkczcldGcmQ2VHoxaXV6OEpjcitIVDV1eElpMElhRjhBRjVGVmc3QUtNVjRHWkYwZ1V2Q0plWXZINmhBdDZmVUgxcm1KWmlxTlNqcllUV3ZjY1dQTi90OVBkNThrMjJkUlk3S0tnNGNNV2hUek9rS2dmcWg5bzk4RFlBVGFnelg0dGxqWG8zU25USzh1YndxTG00U202VDk0MW5PNnFRY1B0SGVUVFJPbWNuRkwxL0RJWVp4amtaYkFMdEk2cEpQMnZJQnVNazZ1ZStlbFdkMmJha1M3YzNyRjdZUG5iT25GS2ZrdWZYUmdIZmhoZ3N1MWxvTmNETkNBWUUrTEFkVjFsdmhhcE5PVi8yams0c01LdFhVUktZekhtbXo3STF3MmFaUjlEdlVaN1JrTVN1S2hZNWVwSUdWSzRwYnMrc0thYnR4RXArYjZZci92QUJRYnAvdytnTjlCZTVJMXorMkt1ZEdwTlRUZHZxdzFzeEk5N3lUaFNmVEdmODRIUEdFUi9EVkN2Z0RQVUI4NHB4ZkxsbEpJWmVYUHZtNE85YjM2WnpXY1hwTHZDU1VtUUwrMHBUUmxnWnYzWEh0UmNFcmlncDhwcHMwZUx2TzJPeWl2YVJEdi9lV2l6SjNkajc3UUVMak9sU1hZRDVPV0hrUDUxS1dJN2J6RzJtKzdQQUZ3aDhWeHkveHA3SmlUSm4xOFhiTUpOWmRxOUx4UzlYR3hxQiswT2tJQUpyQk5oc2NBU2dUVk9wQXZBbTdVWWNxQUowd3ltRzR5eEFUWVoxSmd5UHZaY25IZHkxc2dmbG5yYXpzMjlFbXpsdW9UMGNQbFFnQlByTmVrN0FWVUZlZFFoOHlMaGdRYlZ0VnNxbFRLUkk5bmUxZ3ppaE9HWlhMWlhiSHlDSE9QaGRJTWpERnc5Z0R1MmdzRHg1V0FudG5Yd3MxZk1nc052aVhtK054bFJDdmJyb0dHT2JQY2NvamZ3S0hiNmJWRkErdDJwSlpHejcyUlNkbWVQeEozWmxKQ1BoTEdwaUdjUG1vaUk3QUNic253NUwxVTl4UmpLc2RGZ3FlR1ZoSS82UkQ1cmlVNHdMOGpPM3NpYi9mYUtKWUlHZlN3cmN1TEVCdDJ5K094TXY4YWVXbE1sMWFKekRXYlZPL1g2YnkrL3lNQ2xmU0Y1TVdYS1Faa3N5NmRQb0F4c2ZaVUd0Z051bHpGUHI2QzdhbHZpdUhwdFZuTUxZK0dxZ0J4Yjk2d3hac2ZHOFlzMzI2MDdyR0pqUzlRY0FtY1lSQ0oxUVNVT3JpdUlucC9BaXdkazB4Um5UMkw1OUFrMVA5Q0dHUk1wSG5FUUk3STVxc0grbkJYOWhNSjhnWm90NkhZckdRS25OZVpwQU5DeDM0K3BCSnNkak5tdk1XbHZEb1dEbnhWVUwwbXdyaU9iTTZ5WmRlQ2dUZmhMY3c3a21OWU1pZG42bk9vRml2eTJIamo2M2E0NTFVUm1ISEo5Z3VZajBSRGtPS0JRaiswVmVDSXRjbWxzdHEzdm5lTjVlUHJZM2Q2ZmZqZDFMSlB5am5Ld0RXbVJDMFY0b1U0VDJlU045eDFZRU5HTnBUQWtCSTZxZFU0UHRPdEpJVmYwSmJhMitPNzk5Nmhuc1dUT2Zwd3dKazFwVTNGSmhIeExvR3IxV2NoM0xHejNqWm9FRGphWStMcTc2eHZjUUpGNzgwN3ZtOUlVdmNZWTdBbjUxZFJSak4ydmthektmQlY1cE03dWs2dUJDUnFNUXpGYWFuRURCcGo3SFB5azRxMzgzRkZqOXBwUHVQNDlZOWhXQ2QwT3VVMGdzZHF0NDdBUW1OWVBWb2VqSzdBa28vTFkxSlpvcnp1OHgrMlhJWUkvQ0t5dXcvYW5BMHhWTXc2cXg2d3FMSnd4Vkx1ZWZOdkl2UTcyMjFuRGFVbnBCa0dlckN2T1lVeFVZSFFkYmxNUTVPbDFmY0hZUjlLYldLTHdUSzJtMy9xdlVXbzdyNjlkUzBXRnRsWHZIYjJ2dUZqN2o4TVJXQTJFMnMyK05LcUlaT3NZcHhxTW5uMTVzR3hKTzRCdTJPRkg3M3BLQ2ltdGM1eGdWc2ViMjBOaU8yWll6VDJDbWxubERVK0pyNVdVMHgweCtIMG1DZzJ2UGhTLytkdVhrZ3BzcXlPRW1qVmoxTlFITnU4enFKSDNiaUxBT0FiT2FqVzlDTEd0aXJDcGpuR2lnRTM3eTRaNG40RU5TYXNhVEt2VmpSMW8wNllpckpBNmZER0R0dzRaNHZiSmRMeDBSUWZyK3NLd0FJZGI3VnVTaWZDQ0Npd0JmSzByTThDc1VyQ3ByZmR0Mk90ZzMxcGFvV3AyaEdHVDZ6QWRSUkgrb3FvOGpleTB6blo5ZzliRU9MVXBFdjFSVCs5ZWc1cXlZQ01GSnhsdmRqcVFrOXBOL1FZbkxOV1VzbFJnWlMzR1k4ZlJBUHZvaG5JNDlET1BkdTQxc09lM0pmVDQ4SzRBSDZqSHpSSGgyWHpFZW0zTlNyc0tqMGtkWHFiQnVCajdVbGFsTU9RUGJYc2NxbkIvR3dVbkl4UHNJc09hYXo0bkNpYkNBeDFWcWxwS0NLcjhGcXhzTlo3SEJyUjJVakhZZVMxTzNkQ0gxK3d4cUlZSDE1Qld5WlhOdmhxTW8rdnN2akZTZS9EOC9SMjYrWUlVNllqSFJYaTIxdERBQUZ3NndTNWVIeWRudExySU5TeGN4ZHhsNndZTk5QN0pOV1FmWGtVRXVXM2VmOGxqNXhsb1BURkdGUjRvcEZoKy9jZGNmNVRxVTlQY1ZxZk1rMzZYcVo3STBOQVkrKzZxdVBxRkNHbThkMnVKMWordHFCdHErSk1yYUt2R1JFSnJyNFhMQTN6RklDUDFCV3lMVHZtdllrSzhJL3cyZjdtM3RESmZoT2NIRVQ4ZmttQ1g5NWovVVNReTg1TG1NWkw1ODdLYStnOTllaG1wcDVZeDFxVmRKSEpVeWV5bjN2aHNQVkF2ZXh2OFBoUHh5QlhUTWk5blcxYWRsK0dENDlOdFR1MUdrZHFQNFR2QnBZTFpLVld6dXo3ZjJmYnZEbXFOd3prbnpGd1NsNzRkbTgwUDJQdnJtWDQ3R1kxdXAvYURZbUxGTHh3cnIwd2pMZHdVV3liaWRoVWVZckRwVkJqbnpTNkt6VTZ0cFYvWmFLMmEzZVRoZ2dBakdVVE9RQUFuM0pGUHlZUEhqY3k4TmorMjd0d3N4WmlPeUhHNUNpL1pJTk9wQXdPbWEzeXdDR2phbmJ5MmlDMU9SM3c3RGxhOTUyUHU5Uk4vazV1VmtYa2Vkc3JWSXJYRjgvWkVUbkN3SFFVNlU4b2xmVnY4OHVMNWhUZk9hQzQ5TTBkdmxaQkxjYU1UKzdHQUdYdXZqc21iaVExQ1dRTlFsVWk1YWxoT2ZqTngvOVN1YzlCYi82VUJIeWhtSXk1VllaNE02cFhXRmtVZHNGSkMvY1lpY2NxMURXbXU2NHRKVm53OFgxdlZRUEdjSnVMQUZ1ZnNjeUw4dkg3TldhMnRaQkNhaXAxd2JTSEZOK05nZlYxbk45Wlg1ekVxS3dSalV5N2kzNXpZRGJYRzBQZm1RaFNoSjFJdWIwamIxNUpBVCs5WkxmVVhzS3c1clptR1NQRkdlejRsRjBiS1Z3UTJXKzJacGxwaUdidThuYjNzTHExSUtaOXV6WEZsSENnV1B6NWs4Q1ZIWGFlM2NQYllITjRvSGptUzc2V1UwMVI0VUNDODJSTjU4TFdBNVp5WUlQYW1XdXFQWmY0eTdUaTV1dFZ1S3lYRXhkT0c3VHFHc2FzRzE3K3JmMkUrZCtkTElRNDhrRSt4dUNLY0ZlQmZEU2JaNjF2Q21rSjBXWkZRd3NMcmwxSGdSZmhUcEhKOUx1Slh2U1hyR1QzYXNmSEUxbG9qVzdWSng0ZEdNQ2J2Q01hV1pLTy9KdTM0b0ZNdVUxajZLZzJHQ0dtcmNlMFVnZlU3VHprUmVwM3dZS1I4S3VjNG9ScmJUM3lnNStQakNtdzhjZmplTFowZCtic05kSGxQNWNVKzh0TXorOGRxN3cwYWpzT0ZDZUxzd1hURUZYMHpEOTdsOGZyWVZhdmxrWTdxTzJMUFYvQ2FGeStQT2EvM3BkRS85UlRwemp2SHFGVEV5bU5HN1p1YTRPMHk1dUYxZFBxRUVvRnhEWkxxdGRBd05OS2U5VlpOS3JNbTc3TC85S1VyV0x5dFNxdWs4OEZFdDdiSHZTNmZKbWZLK0ZTYUpVZU4zcmZGenErV3FVKzFzZG5IZURHY2cvWlpFMnZ1ZStpUzFhd3JlVENoZ05KMnhIaitMbitYdjh0ZnZ3akFZYmRVNll3REprWTJiYng0WnY1dkhrd2J2bDNsbWMzR1BTY2p6V2x4TDI1T1NOM1F3NFRiZS82bXdTSVZjdW1JdVlmZFloL0FXVk5VMEtWTzdOYVZIZUVGZ0NsM2RkS1FFWUlFdW54ZytRZjZYWm9ESHR6US80bUhHb2MyT1g1OWFQK2VNM254Q2tRaEVXUDVsUDU2enMyVkVzZXVYVTlLaExJWktRRXhvVE1Kckg3THBCMFBjOERqYXdrQmhxcmptU05mTG1FNjdIZnRkRmY3UDBKWVBmZGxsK3FnTzNwb2NFcWNRTFhrYUU0TDNzT2lzekpJNnVycVo3M1lseVd5eDhXRnp1RENPOFhaaGt6S1RyYU0zMVNxQko3L1NKTWMwaHdodjloc28vSktoOGJFY1lLZHVML0lQY3ROQ3hIN1pTSTJhWmxLOE5pUmswV2VYbUpSU2htZlRyR3lHaE5LSmV6d1dTSkwvbUpVWTJ6bURKRkZ6MXRCSGZseVJLYzNra3FBZGc5RGNoVFVVVHhtUC9KM2I2U3ZDcXlxUW11T0tLMDBwb3hLYjRxK0V0aW5ta1d1S1JwT3NNL25STDZhV0twRmtPaXE2aU9teE9OYjdJTXJ0aVI5MldFMngyTW51TWkrNzdJK1ZDMmNaYzRPdzRWWW5kMDVJaXQzZDJqOGxsakM2ZVpzbkxqUTVTTDd4VTB0NHhkK3NySjhiQ3poek9Cc2tyaXdMbkxjVnE1V2wyVXo2ZW1KMmRsQWk4SVRCZ2VZeVdnSjhrRE9kTjZDeXNqS0ViNWpkcExJS2VhbDJRVjlLSVArajFXMUtJazJsUk01S1NUeWRnblM3b0xPcTZ6TkxpcU1TSm9yaVh3Q3I3UHdzbHdTM1daZVp1SjFkV1I2aTBSWFYyOElZaWRyWkQrWEtEeXRVWGloTWNPaUVVTjk4WVh1OEowZzRSU0o3RGNXaFFrNDJ5K2Z0bE5MNHE4eEYwWm9aQXVDQzdOd2xpMmsrS2VTU3k0eHRlbEU0VzZpY0RScVNWN2wzTDVnTnhvY0lMQWh3TnNGMW9uSlNrdmtIMUxJV1ZLSk9xcWUyeVJJTjRtK1pJbk9WSk5iRzgxZDBWT1JiNFpFVGhPdmk4M3JLTHlrMHNqcHZ1eU84RjYrb1VHZkNMSE1OSzhOR21TQnhUcEZUQmRweG5HWkNqOHc3RkJ2ZkRFT3pPdU03ZWJWblJ3U2pQY284c1BrdEdIbkluWTFXQzdBRklPRDA2TGZTSHJqODUzYUpZYU5LRnVZRnVBSUp6eVJFdjRZQ1FzTVpzVEdESU5KQWxlbFJjNEEyZ1QrczJCNmlzSDZZTXhLc0xORjJKSnpja0pyNUQ0VWlWeUkwVlQydkMzQXFVNzVSa3RhanM4S2N6RjZrc0M1QWVhbzh2allCajdzUk81eXlqUGpoL0FSSjNLYndKeklRQXVSM0pESmNtVmZvS1dxdkRmQi9xUHErYjA1UkdCanc3d09DMEk4VUlrYkNaaURyc2FtTkNXU1hpQkpqQWd6OWNhY1lJdzFBeEgrMTdBdUF3dG14WkpaV1NBT0lxVnQzc3JTLy9WZkNoZ2x3ckxlc2w4Zml4TGg3cXhpVHdYakVEQ0puQ3pBck54WFpxVnp1c1NNY1VDM1FLbXJRaGtvQVpWRHgxRnUyMEtmQVJwN3Z0TWIyNjA5RlRuWUtXR2dVTVE3WWFzSUhVRjR2OENVU0dRL0lES3NhR0JWczdjYVRCQmtCcEJ4UWtWRXlncjNGRlRPeWFoOEwrb3Z5ZHN5Y083YkthWnEyK05ZWWxBVmVDd1k3MG1sOUNSZ1pzWENkUUcrNjVUTklIMng1MHdSQ3Jtc3ZOMndvMVY0Q3FnQzBuVjJ3L2I3U3JtNll3eUpSTGpGNEtxSzU5ZlZLa1Z6Tkdna3Y4d3E5NW9TSjlpVkpjOWRDQW9FTlZtcHloMGVPN2NVN0hRVEduQ2tMVWk3RTI3MzJDZDdnNzNUZ28xVXRRVXBrWVdDbFVVa0dUaFpsNlYvTnlCQUJZalR5TTFsWTVvUFhPdk5ESkZPSjF6Y0V1a2Z0OFIyalJtZjlzWlB2ZkhQSWl4TEt6ZVY0V3M3UlFBcUFtVVJqUDRYVlJLK21KQWY0OGQ3dFJtNGtNZUYxZGtVVHljYSt1WWVndHkxT3BrUVN4aW5VWWh4UmpaaWtXU1NRb3dkbG1nb2t3cHZTU1JjNWh4em13dGhjVzhJczNGaHZEbmJuSFk4RVFubHF0bHNFVjVRMk9xTjJTS3N6U1hSeG1JSWh5dXlwVkxXVlhsemhVckNZZWExVVlNOFgrcXd0U09hTStTOGMxc3FZWEpXWlgyMTRrWVI2Q2hWcFQzcjNSUXhjVDFuTlMxdXZLRnZFa0VhajUzRW92c1hSL3VieVFIUmtMR0JVbUIxRW15MUFVNzdrMlRGYzVwNDRPZWRackJpNE1LQWJWMGwwcTJwODd4d3ZGUHU4TWE3UmFROUxXeEtqSW8zVytDTkJUcFFtK1FSRWxpZ0EzR0RCQjdUZ1JvaUQwK1l3ZXgwam1jcjFXS0FSdzFERUlhMU9sNTY5MmlHL0dhVE4zZ3VHQVN6YmhDbU5rY3M2N0RuZHR3ejhPTDJ1RVJpckxIQW1yb1BtbWNzM0NienUzdG1KQkt1TUdmVGNXR3JjM2JWOEt6T1czL2tBZUd2eGFYNlA5ZW9WMExuZzlWWkFBQUFBRWxGVGtTdVFtQ0MiLz48L3N2Zz4K",
    website: "https://www.sagemcom.com", admin: null, anchorRestart: true,
    models: [
      { id: "proximus_bbox3", name: "Proximus b-box 3", re: /3865/i, pic: "generic_tower", brand: "proximus" },
      { id: "kpn_experia_box_12", name: "KPN Experia Box 12", re: /5359|experia/i, pic: "generic_tower", brand: "kpn" },
      { id: "kpn_fast_4360", name: "KPN F@st 4360Air", re: /4360/i, pic: "generic_router", brand: "kpn" },
      { id: "delta_fast_3890", name: "DELTA F@st 3890V3", re: /3890/i, pic: "generic_tower", brand: "delta" },
      { id: "telekom_speedport_pro", name: "Telekom Speedport Pro", re: /speedport/i, pic: "generic_tower", brand: "telekom" },
      { id: "bt_smart_hub", name: "BT Smart Hub", re: /5364|smart\s*hub/i, pic: "generic_tower", brand: "bt" },
      { id: "eir_f3000", name: "eir F3000", re: /5366|f3000/i, pic: "generic_router", brand: "eir" },
      { id: "salt_fibrebox_x6", name: "Salt FibreBox X6", re: /5688|fibrebox/i, pic: "generic_tower", brand: "salt" },
      { id: "masmovil_fast_5655", name: "MásMóvil F@st 5655", re: /5655/i, pic: "generic_router", brand: "masmovil" },
      { id: "telia_fast_5370", name: "Telia F@st 5370e", re: /5370/i, pic: "generic_router", brand: "telia" },
      { id: "tdc_fast_5380", name: "TDC F@st 5380", re: /5380/i, pic: "generic_router", brand: "tdc" },
      { id: "bell_home_hub_4000", name: "Bell Home Hub 4000", re: /5689|home\s*hub\s*4000/i, pic: "generic_tower", brand: "bell" },
      { id: "bell_home_hub_3000", name: "Bell Home Hub 3000", re: /5566|home\s*hub\s*3000/i, pic: "generic_tower", brand: "bell" },
      { id: "optus_fast_3864", name: "Optus F@st 3864", re: /3864/i, pic: "generic_router", brand: "optus" },
      { id: "sagemcom_fast", name: "Sagemcom F@st", re: /f@st|sagemcom/i, pic: "generic_router", fromDevice: true },
    ],
    keys: {},
  },
  // Huawei LTE (huawei_lte, built in): 4G / 5G routers (B535, B818, H122…). Rates in B/s, mobile connection, WAN IPs,
  // uptime in seconds, Wi-Fi state (read only: a binary sensor), restart button (device_class restart, no key).
  huawei_lte: {
    platform: "huawei_lte", name: "Huawei LTE", color: "#c7000b", logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyMDAwIiBoZWlnaHQ9IjMyNCI+PHBhdGggZD0iTTQ2Ni44OTYgMzI0LjYzNGMtMzAuMzE0LTYuMzctNTIuODA3LTE3Ljk1Ny03MC41MTItMzYuMzI0LTEyLjA0NS0xMi40OTUtMTYuMDc3LTIxLjI0OS0yMC42MTctNDQuNzYtMi45NjQtODguNzgtMS45NjUtMTMxLjA3LTIuMzQyLTI0MC4zNzdoNzIuMWMuMTU2IDczLjEzLTUuNzcgMTU1Ljk0NiAzLjk5MiAyMjkuMzc4IDUuMjQ5IDIwLjQzOCAxNS43NyAzMi44MjMgMzMuNTA4IDM5LjQ0IDE4LjM3OCA2Ljg1NSA1Mi42NjggNy45NTMgNzUuNSAyLjQxNiAxOC40MDMtNC40NjIgMzEuODQyLTE1LjkwNiAzOC4xMzgtMzIuNDc2IDguMTQtODEuNDY3IDUuNzUtMTIwLjM4NyA2LjM2Mi0yMzguNzU4aDczczEuMiAxODEuMzgtMS44NDUgMjMyLjc4OGMtMy40NDkgMjUuNTE0LTkuMTAxIDM5LjMtMjEuNDA0IDUyLjIwNi0xMy40MTIgMTQuMDctMzEuNzI4IDI1LjE3OC01Mi4yNSAzMS42OTEtMjAuODI1IDYuNjEtMTkuOTIyIDYuNTI1LTczLjUgNi44MzMtNDguMDc3LjI3Ni00OS4yMS4yMzctNjAuMTMtMi4wNTdNMy41MjYgMy4xNzNoNzNWMTM1LjA1aDE2My4yNDJjLjE3Mi00My41LS4xNzEtODguMzc4IDAtMTMxLjg3OCAyNC4xNjctLjE3NSA0OC41OS4xNzUgNzIuNzU3IDBWMzI2LjA1aC03M3YtMTM0aC0xNjN2MTM0aC03M1ptNjg3Ljk5IDMyMi4wMDNjNTEuMjgtMTEzLjMzNiA5MC44NC0yMDAuMjMgMTQ2LjUxLTMyMi4wMDMgMjUuOTEuMTY1IDUxLjgyLS4xNjYgNzcuNzMgMEwxMDYzLjEgMzI1LjE3NmMtMjcuMDk3IDMuNzYxLTQyLjE3NyAwLTgwLjMxNyAwLTExLjM3LTI3LjQ3LTIxLjc5OC01MC42NjYtMzEuNzU5LTc1LjEyMmwtMTUyLS4wMDItMzAuODE4IDc1LjEyNGMtMjQuMzAzLTEuOTEtNTIuOTQyIDMuNDkyLTc2LjY5IDBtMjM1LjAxLTEzMy42NjFjLTE3LjI1LTQyLjQ3LTMyLjg5NS03NS4yOTMtNTEuMTktMTIwLjQ2NGwtLjk3LTIuNS01MC44NCAxMjIuOTFjMzMuOTA1LjAzNyA3OS41NjUgMi44NyAxMDMgLjA1NG05My0xODguMzQyYzI3LjQyNi0xLjEwMyA0OC4zNjggMCA3Ny45MzggMGw4MC45NSAyNDcuMzIzYy4yODQtLjI4NCAxNS42NjYtNTUuNzM4IDM0LjE4Mi0xMjMuMjMxTDEyNDYuMjYgMy4xNzNjMjguNzI0LS4xNzQgNTAuNzU2LjE3MyA4Ni4xNzIgMGw3OC4wOTcgMjQ2LjgxNiA3NC40MjMtMjQ2LjgxNmg3Ny4xOTRMMTQ1My44MDUgMzI1LjkzYy0zMC4wNjUuMTczLTYwLjEzLS4xNzQtOTAuMTk2IDAtMjYuMzctNzguNDMxLTQ2LjQyNi0xNjAuMjU1LTczLjk5MS0yMzguMTM1LTI0LjAzIDgxLjU0Mi00Mi44NzcgMTU4LjI0OC02NS4zNzEgMjM4LjEzNWgtODkuMjN6bTY4My42MTYgMzIxLjc4Yy01Ny44MzUtNi4xLTk5LjYzMi0zNy44OTYtMTE2LjU4OS04OC42OTItNi4zNjgtMTkuMDc2LTkuMDA4LTM4LjMzLTkuMDItNjUuNzg3LS4wMS0yMi4zODQgMS4xODQtMzYuMjI2IDQuNjA1LTUzLjQyMyAxMS41Ni01OC4xMDYgNDIuNTYtOTUuNTc1IDk4LjQwMy0xMDUuODgzIDc1LjEyNi0xMy44NjggOTUuNTM5LTcuNDYgMTgxLjk4NC03Ljk5NVY2MC4wNWMtNDQuMzQgMi4xMTEtOTEuNDg3LTMuMTE1LTEzNS41IDEuMDMyLTI3LjkzIDMuMTUyLTQ3LjYzNCAxNS4yMy01Ny40NTcgMzUuMjE3LTQuNjI0IDkuNDEtNy44MTkgMjAuOTUzLTguNzE4IDMxLjVsLS42MTggNy4yNWgyMDIuMjkzdjU2aC0yMDMuM2wuNjUzIDkuOTYzYzIuNDk5IDM4LjEzNCAxNi45NjYgNTcuODEyIDQ4LjY3MiA2Ni4yMDMgNTguNjA1IDQuMzUgNzguNTYgMi41NyAxNTMuOTc1IDIuOTJ2NTUuOTE1Yy01Mi4zMjQtMi40MjktMTE2LjI4NS0xLjMtMTU5LjM4My0xLjA5OHptMjI0LjM4My0zMjEuNzhoNzVWMzI2LjA1aC03NXoiIHN0eWxlPSJmaWxsOiMwMDAiLz48L3N2Zz4K",
    website: "https://consumer.huawei.com", admin: "http://192.168.8.1", line: "LTE",
    models: [{ id: "huawei_lte_router", name: "Huawei 4G / 5G router", re: /./, pic: "generic_mobile", fromDevice: true, prefix: "Huawei" }],
    keys: {
      rate_down: "current_download_rate", rate_up: "current_upload_rate", wan: "mobile_connection",
      ip: "wan_ip_address", ip6: "wan_ipv6_address", boot: "uptime", wifi: "wifi_status",
    },
  },
  // ZTE Hyperbox (zte_hyperbox, custom): MC8810 Hyperbox 5G Lite. Its sensors are matched by their kind (data rate,
  // restart button, connectivity), the integration's keys being unknown to the card.
  zte_hyperbox: {
    platform: "zte_hyperbox", name: "ZTE Hyperbox", color: "#0068b7", logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0MjYuNjY2IiBoZWlnaHQ9IjIwNi4xODYiIHZpZXdCb3g9IjAgMCA0MDAgMTkzLjMiPjxwYXRoIGQ9Ik0tMTE4Ny4wMyAxOTg4LjQxYy00LjE4Ni0uNTQzLTguMDA4LTMuMTkyLTkuOTU3LTYuOTAxLTEuODc3LTMuNTcyLTIuMDU3LTcuOTE4LS40NzYtMTEuNDc1LjI4Mi0uNjMzIDEzLjY2MS0yMS43OTUgMjkuNzMzLTQ3LjAyN2w0Mi40LTY2LjU3YzcuMjQ3LTExLjM4IDEzLjQwMS0yMS4yNDMgMTMuNjc1LTIxLjkxNyAxLjAxMy0yLjQ5NC43ODgtNS41NzUtLjU4My03Ljk3MS0uNzM0LTEuMjgzLTIuNTA5LTMuMDE4LTMuNzE5LTMuNjM1LTIuMTctMS4xMDgtLjg5Mi0xLjA2Ny0zMy42ODUtMS4wNzEtMzMuOTQ4IDAtMzEuOTMuMDgtMzUuMTE1LTEuNDg4LTUuNTc0LTIuNzQ4LTguNTMtOS40OTQtNi43NzctMTUuNDYuOTgtMy4zMzggMy43NjQtNi43IDYuNzctOC4xNzggMy4xMjUtMS41MzYtMS42NTEtMS40MjUgNTguMjUtMS4zNjRsNTMuODgzLjA1NCAxLjM1OS40NjRjNC4wNSAxLjM4NiA3LjM2MyA0LjczOCA4LjYyOCA4LjczMi4zNzIgMS4xNzQuNDY0IDEuOTYuNDYzIDMuOTcxIDAgMi43NC0uNDEyIDQuNDctMS41MTcgNi4zNzUtLjMuNTE3LTE5LjU0MiAzMC43NTYtNDIuNzYgNjcuMTk2LTIzLjIyIDM2LjQ0LTQyLjM5OSA2Ni42NjgtNDIuNjIyIDY3LjE3LS41MjYgMS4xOS0uNzA2IDMuODA0LS4zNjQgNS4yNzUuNjUyIDIuNzk5IDIuNTcyIDUuMTcgNS4yMDMgNi40MjdsMS41OTIuNzYgMzQuNTkxLjEwOGMzOC42NS4xMjEgMzUuMzg1LS4wMTYgMzguNjY3IDEuNjE2IDIuMDc1IDEuMDMgNC40MDIgMy4zMjcgNS40OTYgNS40MjQgMy4yMzYgNi4yIDEuNDAzIDEzLjUzOC00LjMzOSAxNy4zNzktMS43NyAxLjE4NC0zLjUxMyAxLjgyNC01Ljc1NSAyLjExNS0xLjkzMy4yNS0xMTEuMTA4LjI0Mi0xMTMuMDQxLS4wMXptMjg1LjcyMy0uMDg3Yy0xLjcwOS0uMzExLTQuMTY5LTEuMzk5LTUuNTUtMi40NTMtMS40MTgtMS4wODMtMy4wMS0zLjAzLTMuOC00LjY0Ni0xLjQ3Ny0zLjAyMS0xLjM1OSA1LjE0Mi0xLjMtODkuNzg3bC4wNTQtODUuNzg4LjU3LTEuNTYzYy43MS0xLjk0OCAyLjE1Ni00LjA4NyAzLjY5LTUuNDYzIDEuNDA5LTEuMjY0IDQuNDQ4LTIuNzg4IDYuMTc2LTMuMDk4Ljg1LS4xNTIgMTUuNDAyLS4yMjIgNDYuMzE1LS4yMjIgNDQuMjAzIDAgNDUuMTA1LjAxIDQ2LjY4OC40MTMgMi40NDYuNjI1IDMuOTU0IDEuNTIgNS45ODggMy41NSAxLjM3IDEuMzY2IDEuOTY3IDIuMTUyIDIuNTQ4IDMuMzUyIDEuNTM4IDMuMTc1IDEuNzg2IDYuODYyLjY4NCAxMC4xNDgtLjcwMiAyLjA5LTEuMzcgMy4yMDctMi44ODkgNC44My0xLjU4IDEuNjktMy4zNjggMi44NTgtNS40NzUgMy41NzZsLTEuNjcyLjU3LTMxLjAzOC4xMDdjLTI5LjQuMS0zMS4wOTguMTI3LTMyLjE4Ny40OS00LjYxNSAxLjU0MS04LjI1NiA1LjM3LTkuMjk0IDkuNzczLS40NjYgMS45OC0uNDcgMzQuMTE4LS4wMDQgMzYuMDk1IDEuMTIgNC43NTIgNC45ODUgOC42MjcgOS44NDMgOS44NyAxLjU2LjM5OCAyLjQyLjQxMSAyNi42MDcuNDE1IDI3LjkyNiAwIDI2LjU0LS4wNjYgMjkuNjkgMS40ODggMy4xOCAxLjU2NyA1Ljc2IDQuNjc3IDYuODI2IDguMjI3LjYwNSAyLjAxMi41MTUgNS41OTctLjE5MyA3LjczMy0xLjI5IDMuODg4LTQuNTgzIDcuMTktOC41MDYgOC41MjVsLTEuMzU5LjQ2My0yNi4xMjYuMTA0LTI2LjEyNi4xMDUtMS44MDEuNjQ1Yy0zLjUzMSAxLjI2NC02LjE5NyAzLjU2Ny03LjcyIDYuNjctMS41MDkgMy4wNzQtMS40NTIgMi4yNS0xLjQ1MiAyMS4wMTYgMCAxNS45NzguMDIxIDE2LjkzNC40MDQgMTguNDMzIDEuMjE3IDQuNzU5IDQuNzUyIDguMjggOS43MzMgOS42OTUgMS4xNTkuMzI5IDMuNDc4LjM1MiAzMC41MTUuMzAzIDIwLjg5Mi0uMDM4IDI5Ljc5NC4wMTUgMzEuMTIzLjE4NCA1LjgzMi43NDQgMTAuMzUgNC44NyAxMS41IDEwLjUwMi40MTQgMi4wMzEuNDE1IDMuMzIuMDAyIDUuMzItLjk4OCA0Ljc4LTQuMjcgOC40NjQtOC45NTggMTAuMDU0bC0xLjY4OC41NzItNDUuMTQ2LjAzNWMtMzYuODEzLjAzLTQ1LjQyNy0uMDE2LTQ2LjY3Mi0uMjQzbS04OC40NTItLjA0Yy0xLjE0NS0uMTkyLTMuMzExLS45ODgtNC41OTgtMS42OS0xLjc5My0uOTc4LTQuNzA2LTMuODg4LTUuNjk2LTUuNjlhMjEgMjEgMCAwIDEtMS4yMzUtMi44MjJsLS40ODktMS40NjMtLjEwOC03MS43OTVjLS4xLTY1LjM1NC0uMTQtNzEuODktLjQ0Ny03Mi44NzMtMS40OS00Ljc1NC00LjM4Mi03LjgyOS04Ljg1Mi05LjQwOGwtMS42Ny0uNTktMTQuMjEzLS4xMTRjLTEzLjAwMi0uMTAzLTE0LjMxLS4xNDUtMTUuMzYyLS40OTQtNC43MTUtMS41Ni04LjE3MS01LjI2OC05LjIwMy05Ljg3LS4zMjMtMS40NDMtLjI2NS00Ljc4Ny4xMS02LjI0MyAxLjA3My00LjE4NiA0LjIwMi03LjU5NiA4LjQ2Ni05LjIyNWwxLjU2Ny0uNTk5IDUzLjYxMS0uMDZjMzcuODIxLS4wNDIgNTQuMDExLjAxIDU0Ljk3LjE2OCAxLjgyOS4zMDUgNC44MiAxLjc4NSA2LjMxMiAzLjEyMyAxLjU2OCAxLjQwNyAzLjEgMy43MyAzLjczMiA1LjY2Mi40NCAxLjM0My41MSAxLjk0Ni41MDYgNC4zNzktLjAwMyAyLjQxNS0uMDczIDMuMDE3LS40ODggNC4xOC0xLjM5OCAzLjkxOS00LjYxOCA3LjA2OC04LjYgOC40MTItMS4zMy40NS0xLjY1Mi40NjEtMTUuNTcuNTc4LTE1LjgxOC4xMzMtMTQuOTQzLjA1My0xNy45NiAxLjYzLTIuOTk1IDEuNTY2LTUuNDMzIDQuNTQtNi42MjcgOC4wODYtLjIzMy42OTMtLjMgMTMuMTk5LS4zODkgNzIuNjMtLjEwMSA2OC4xNDgtLjEyNiA3MS44NTktLjQ4IDczLjA1LTEuNjI0IDUuNDU1LTUuNjE1IDkuNDYyLTEwLjcyNiAxMC43Ny0xLjUyNC4zODktNC45ODcuNTMtNi41Ni4yNjd6IiBzdHlsZT0iZmlsbDojMDBiZmZlO2ZpbGwtb3BhY2l0eToxIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxMTk4LjUzNCAtMTc5NS4zMDMpIi8+PC9zdmc+Cg==",
    website: "https://www.zte.com", admin: "http://192.168.0.1", line: "5G", guess: true, anchorRestart: true,
    models: [{ id: "zte_mc8810", name: "ZTE Hyperbox 5G Lite", re: /./, pic: "generic_mobile" }],
    keys: {},
    bootClass: true,
  },
  // Starlink (starlink, built in): the dish's throughput in bit/s, last restart (a date), connectivity (device_class
  // connectivity, no key) and reboot button.
  starlink: {
    platform: "starlink", name: "Starlink", color: "#3c4a5c", logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2OTkuMzkyIiBoZWlnaHQ9Ijg3MC4wODUiIHZpZXdCb3g9IjAgMCAxODUuMDQ4IDIzMC4yMSI+PGcgdHJhbnNmb3JtPSJtYXRyaXgoMyAwIDAgMyAtMjE3LjA1NiAtNTIuOTk3KSI+PHBhdGggZD0iTTEzMy41MjYgNDkuMzEzYTMwLjM0IDMwLjYxMyAwIDAgMS0zMC43MzIgMzAuMDc2IDMwLjM0IDMwLjYxMyAwIDAgMS0yOS45NC0zMC44NzggMzAuMzQgMzAuNjEzIDAgMCAxIDMwLjQ3LTMwLjM0NSAzMC4zNCAzMC42MTMgMCAwIDEgMzAuMjA2IDMwLjYxMyIgc3R5bGU9ImZpbGw6bm9uZTtzdHJva2U6IzAwMDtzdHJva2Utd2lkdGg6MTtzdHJva2UtbGluZWNhcDpzcXVhcmU7c3Ryb2tlLWxpbmVqb2luOnJvdW5kO3N0cm9rZS1taXRlcmxpbWl0OjA7c3Ryb2tlLWRhc2hhcnJheTpub25lO3N0cm9rZS1vcGFjaXR5OjE7cGFpbnQtb3JkZXI6c3Ryb2tlIG1hcmtlcnMgZmlsbCIvPjxwYXRoIGQ9Ik0xMjkuMTY0IDU0LjgwOGEyNS45ODggMjUuMDM0IDAgMCAxLTI2LjMyNSAyNC41OTQgMjUuOTg4IDI1LjAzNCAwIDAgMS0yNS42NDctMjUuMjUgMjUuOTg4IDI1LjAzNCAwIDAgMSAyNi4xLTI0LjgxNSAyNS45ODggMjUuMDM0IDAgMCAxIDI1Ljg3NiAyNS4wMzQiIHN0eWxlPSJmaWxsOm5vbmU7c3Ryb2tlOiMwMDA7c3Ryb2tlLXdpZHRoOjE7c3Ryb2tlLWxpbmVjYXA6c3F1YXJlO3N0cm9rZS1saW5lam9pbjpyb3VuZDtzdHJva2UtbWl0ZXJsaW1pdDowO3N0cm9rZS1kYXNoYXJyYXk6bm9uZTtzdHJva2Utb3BhY2l0eToxO3BhaW50LW9yZGVyOnN0cm9rZSBtYXJrZXJzIGZpbGwiLz48cGF0aCBkPSJNMTIyLjk3NyA0OS4zODNhMTkuODAyIDE5LjcyMSAwIDAgMS0yMC4wNTcgMTkuMzc1IDE5LjgwMiAxOS43MjEgMCAwIDEtMTkuNTQyLTE5Ljg5MSAxOS44MDIgMTkuNzIxIDAgMCAxIDE5Ljg4Ny0xOS41NDlBMTkuODAyIDE5LjcyMSAwIDAgMSAxMjIuOTggNDkuMDQiIHN0eWxlPSJmaWxsOm5vbmU7c3Ryb2tlOiMwMDA7c3Ryb2tlLXdpZHRoOjE7c3Ryb2tlLWxpbmVjYXA6c3F1YXJlO3N0cm9rZS1saW5lam9pbjpyb3VuZDtzdHJva2UtbWl0ZXJsaW1pdDowO3N0cm9rZS1kYXNoYXJyYXk6bm9uZTtzdHJva2Utb3BhY2l0eToxO3BhaW50LW9yZGVyOnN0cm9rZSBtYXJrZXJzIGZpbGwiLz48ZWxsaXBzZSBjeD0iMTAzLjE5MSIgY3k9IjI5LjI0MSIgcng9IjEuNDk1IiByeT0iMS40NjYiIHN0eWxlPSJmaWxsOiMwMDA7ZmlsbC1vcGFjaXR5OjE7c3Ryb2tlOm5vbmU7c3Ryb2tlLXdpZHRoOi4xODM5NDQ7c3Ryb2tlLW1pdGVybGltaXQ6MDtzdHJva2UtZGFzaGFycmF5Om5vbmU7c3Ryb2tlLW9wYWNpdHk6MTtwYWludC1vcmRlcjpzdHJva2UgbWFya2VycyBmaWxsIi8+PGVsbGlwc2UgY3g9IjEwMy4yMDYiIGN5PSI0OS4wNzUiIHJ4PSIyLjA3MyIgcnk9IjIuMTI4IiBzdHlsZT0iZmlsbDojMDAwO2ZpbGwtb3BhY2l0eToxO3N0cm9rZTpub25lO3N0cm9rZS13aWR0aDouMjYwOTA4O3N0cm9rZS1taXRlcmxpbWl0OjA7c3Ryb2tlLWRhc2hhcnJheTpub25lO3N0cm9rZS1vcGFjaXR5OjE7cGFpbnQtb3JkZXI6c3Ryb2tlIG1hcmtlcnMgZmlsbCIvPjxlbGxpcHNlIGN4PSIxMDMuMTciIGN5PSI3OS4zNzEiIHJ4PSIxLjA1MSIgcnk9IjEuMDMxIiBzdHlsZT0iZmlsbDojMDAwO2ZpbGwtb3BhY2l0eToxO3N0cm9rZTpub25lO3N0cm9rZS13aWR0aDouMTI5MzM0O3N0cm9rZS1taXRlcmxpbWl0OjA7c3Ryb2tlLWRhc2hhcnJheTpub25lO3N0cm9rZS1vcGFjaXR5OjE7cGFpbnQtb3JkZXI6c3Ryb2tlIG1hcmtlcnMgZmlsbCIvPjxwYXRoIGQ9Ik03Mi4zNTIgOTIuMDg0aDEuMjk3Yy4wNDYuNDE3LjE4NS42OTUuMzcuODM0LjE4NS4xODUuNTEuMjMxLjkyNi4yMzEuNzg3IDAgMS4xNTgtLjMyNCAxLjE1OC0uOTI2IDAtLjI3OC0uMDkzLS41MS0uMjMyLS42NDgtLjQxLS4zMi0uOTM5LS4zNS0xLjQzNS0uNDE3LTEuMjk3LS4yMzEtMS45NDUtLjg4LTEuOTQ1LTEuOTkxIDAtLjY0OC4yMzEtMS4yMDQuNjQ4LTEuNTc0LjQ2My0uMzcgMS4wMTktLjYwMiAxLjc2LS42MDJxMS4wNDEgMCAxLjY2Ny41NTVjLjQxNi4zNy42NDguOTI2LjY5NCAxLjU3NWgtMS4yOTZjMC0uMzctLjE0LS42MDItLjMyNC0uNzQxLS4xODYtLjE0LS40NjMtLjIzMi0uNzg4LS4yMzItLjM3IDAtLjYwMi4wOTMtLjc4Ny4yMzJxLS4yNzguMjA4LS4yNzguNjk0YS44OC44OCAwIDAgMCAuMjMyLjYwMmMuMTM5LjE0LjQxNy4yMzIuNzQuMzI0bC43NDIuMTRjMS4yNS4yMyAxLjg1Mi44OCAxLjg1MiAyLjAzN3EwIDEuMTEtLjY5NSAxLjY2N2MtLjQ2My4zNy0xLjA2NS41NTUtMS44NTIuNTU1LTEuNTEzLjA2MS0yLjMyNS0uODc4LTIuNDU0LTIuMzE1bTExLjM0NS0zLjc5N3Y2LjAyaC0xLjM5di02LjAyaC0xLjg1MnYtMS4yMDRoNS4wNDh2MS4yMDR6bTUuNzQyIDQuNTg0LS40MTcgMS4zOWgtMS40MzZsMi41NDctNy4xNzhoMS4xMTJsMi41NDYgNy4xNzhoLTEuNDM1bC0uNDE3LTEuMzl6bTEuMjUtMy44OS0uODggMi43OGgxLjc2em03LjczMyAyLjQwOXYyLjkxN2gtMS4zNDNWODcuMTNoMi43MzJxMS4wNDIgMCAxLjY2Ny41NTVjLjQxNy4zNy42NDguOTI2LjY0OCAxLjU3NSAwIC40NjMtLjA5Mi44OC0uMzI0IDEuMjA0LS4yMzEuMzI0LS41NTUuNTU1LS45MjYuNzRsMS41NzUgMy4xNWgtMS41NzVsLTEuMzQzLTIuOTE4aC0xLjExMXptMS4yOTctMS4xNThjLjMyNCAwIC41NTUtLjA5My43NC0uMjc4LjE4Ni0uMTg1LjI3OC0uNDE3LjI3OC0uNzRhLjk0Ljk0IDAgMCAwLS4yNzgtLjY5NWMtLjE4NS0uMTg2LS40MTYtLjI3OC0uNzQtLjI3OGgtMS4yOTd2MS45OTF6bTcuNDU1LTMuMTQ5djYuMDJoMy4xNDl2MS4yMDRoLTQuNDkyVjg3LjEzaDEuMzQzem04LjA1NiAwdjcuMjI0aC0xLjM0MlY4Ny4xM2gxLjM0M3ptOS4zMDggNy4yMjRoLTEuMzQzbC0yLjYzOS00LjQ5MnY0LjQ5MmgtMS40MzZWODcuMTNoMS4zNDNsMi42NCA0LjQ5MVY4Ny4xM2gxLjM0M3Y3LjE3N3ptNS4xODYtMy40MzZ2My4zOWgtMS4zNDJ2LTcuMTc4aDEuMzQydjMuNDE1bDIuNS0zLjQxNWgxLjYyMmwtMi41ODMgMy42MTEgMi43NjggMy41NjdoLTEuNTc1eiIvPjwvZz48L3N2Zz4K",
    website: "https://www.starlink.com", admin: "http://192.168.100.1", line: "SATELLITE",
    models: [{ id: "starlink", name: "Starlink", re: /./, pic: "generic_dish" }],
    keys: { rate_down: "downlink_throughput", rate_up: "uplink_throughput", boot: "last_restart" },
    wanClass: true,
  },
  // Cable Modem Monitor (cable_modem_monitor, custom): DOCSIS cable modems of any provider (Rogers, Shaw, Comcast,
  // Vodafone Kabel…). No throughput sensor: the modem reports channels, signal and errors. Its entities have hardcoded
  // English names and no translation key: the status sensor is told by its id or its `docsis_status` attribute
  // (`statusAttr`), the last boot time and the restart button by their entity-id suffix; each marks the box device
  // (`anchorIds`), so the modem stays found while its sensors are unavailable. Its default device name ("Cable Modem",
  // maybe followed by the model or the address) says nothing the header does not: left out (`plainDevice`).
  cable_modem_monitor: {
    platform: "cable_modem_monitor", name: "Cable Modem Monitor", color: "#5e35b1", logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI2NCIgaGVpZ2h0PSI2NCIgdmlld0JveD0iMCAwIDY0IDY0Ij48cmVjdCB4PSIxOCIgeT0iNiIgd2lkdGg9IjI4IiBoZWlnaHQ9IjQ0IiByeD0iNSIgZmlsbD0iIzVlMzViMSIvPjxjaXJjbGUgY3g9IjI1IiBjeT0iMTUiIHI9IjIiIGZpbGw9IiNmZmYiLz48Y2lyY2xlIGN4PSIzMiIgY3k9IjE1IiByPSIyIiBmaWxsPSIjZmZmIi8+PGNpcmNsZSBjeD0iMzkiIGN5PSIxNSIgcj0iMiIgZmlsbD0iI2ZmZiIvPjxyZWN0IHg9IjI0IiB5PSIyNCIgd2lkdGg9IjE2IiBoZWlnaHQ9IjIuNiIgcng9IjEuMyIgZmlsbD0iI2ZmZiIgb3BhY2l0eT0iLjU1Ii8+PHJlY3QgeD0iMjQiIHk9IjMwIiB3aWR0aD0iMTYiIGhlaWdodD0iMi42IiByeD0iMS4zIiBmaWxsPSIjZmZmIiBvcGFjaXR5PSIuNTUiLz48cmVjdCB4PSIyNCIgeT0iMzYiIHdpZHRoPSIxNiIgaGVpZ2h0PSIyLjYiIHJ4PSIxLjMiIGZpbGw9IiNmZmYiIG9wYWNpdHk9Ii41NSIvPjxwYXRoIGQ9Ik0zMiA1MHY0YzAgMy4zIDIuNyA2IDYgNmgxNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjNWUzNWIxIiBzdHJva2Utd2lkdGg9IjMuMiIgc3Ryb2tlLWxpbmVjYXA9InJvdW5kIi8+PGNpcmNsZSBjeD0iNTQiIGN5PSI2MCIgcj0iMi40IiBmaWxsPSIjNWUzNWIxIi8+PC9zdmc+Cg==",
    website: "https://github.com/solentlabs/cable_modem_monitor", admin: null, line: "DOCSIS", statusAttr: "docsis_status",
    anchorIds: true, plainDevice: /^cable modem\b/i,
    models: [{ id: "cable_modem", name: "Cable modem", re: /./, pic: "generic_tower", fromDevice: true }],
    keys: {},
    ids: { boot: /^sensor\..+_last_boot_time$/, reboot: /^button\..+_restart_modem$/ },
  },
};

// Link state of each state of the Cable Modem Monitor status sensor: [pill class, label key]. Locked and answering
// (ICMP Blocked: answering over TCP only) is online; a partial lock or a modem that answers only to ping is degraded; no
// lock, no signal or no answer at all is offline; a login or parsing failure says nothing about the line (unavailable).
// Any other state (a DOCSIS step title-cased by the integration) is still syncing.
const MODEM_LINK = {
  Operational: ["ok", "online"],
  "ICMP Blocked": ["ok", "online"],
  "Partial Lock": ["warn", "degraded"],
  Degraded: ["warn", "degraded"],
  "Not Locked": ["crit", "offline"],
  "No Signal": ["crit", "offline"],
  Unreachable: ["crit", "offline"],
  Unresponsive: ["crit", "offline"],
  "Auth Failed": ["off", "unavailable"],
  "Parser Error": ["off", "unavailable"],
};

// Internet providers that ship a box supported through another integration (its model's `brand`): their name,
// accent colour and links replace the integration's on the card. A provider with no admin address leaves the box's
// own configuration URL (the device's), as the Sagemcom F@st integration sets it.
const BRANDS = {
  kpn: { name: "KPN", color: "#009900", website: "https://www.kpn.com", admin: "http://192.168.2.254", logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbDpzcGFjZT0icHJlc2VydmUiIGlkPSJMYWFnXzEiIHg9IjAiIHk9IjAiIHZlcnNpb249IjEuMSIgdmlld0JveD0iMCAwIDExMCA0MiI+PHN0eWxlPi5zdDB7ZmlsbDojMDBjMzAwfTwvc3R5bGU+PGcgaWQ9Imtwbl9sb2dvXzAwMDAwMTA2MTE4NDQ0MzM3NjgwNzcyNTAwMDAwMDA4ODMxMzYyMTk2NDI4MzE2MzMwXyI+PHBhdGggZD0iTTEwMC43IDEzLjNjLTMuNCAwLTYuMi42LTguOCAxLjZWMzJoNS43VjE4LjNjLjgtLjQgMS45LS42IDIuOS0uNiAzLjEgMCAzLjcgMS45IDMuNyA1LjRWMzJoNS43di05LjdjLjEtNS41LTEuNy05LTkuMi05TTQ2IDYuOWg1LjdWMzJINDZ6bTE4LjUgN0g1OGwtNi4zIDguMiA2LjYgOS44aDYuOGwtNy4xLTEwem0xMi42LS43Yy0zIDAtNi4yLjctOC42IDEuNlYzOWg1Ljd2LTYuOWM3LjIgMS4zIDEzLTEuNyAxMi45LTkuNCAwLTYuMS0zLjItOS41LTEwLTkuNW0tLjMgMTQuOWMtLjkgMC0yLS4yLTIuNi0uNHYtOS42YzMuNC0xLjQgNy0uNCA3IDQuNiAwIDMuNS0xLjMgNS40LTQuNCA1LjRtLTYyLjMgMi44YzMuNy0xIDcuNy0xIDExLjUuMWwuOS0yLjZhMjQuMiAyNC4yIDAgMCAwLTEzLjYgMGwuOSAyLjZ6bTMuNC0xNi44IDIuMSAyLjIgMi4xLTIuMi0yLjEtMi4yem0tMy41IDYuMWMtLjIgMS40LjYgMy41IDIuMSA1LjkgMS0uMiAxLjktLjIgMi45LS4ybC0uMy0uNWMtMS42LTMuMS0xLjktNC0xLjktNC43IDAtMSAuOC0xLjEgMS45LTF2LTIuNGMtMi41LS44LTQuNS42LTQuNyAyLjltLTEuNy0uMWMtMS43LS4xLTMgMS0zIDIuNS0uMSAxLjEuNiAyLjQgMi43IDQuMi45LS4zIDEuOC0uNSAyLjctLjctMS42LTEuNi0yLjktMi45LTIuNy0zLjQgMC0uMSAwLS40LjUtLjVsLjQtLjFjLS4yLS43LS4zLTEuNC0uMi0yLjFoLS40em03LjkgNS44Yy45IDAgMS45LjEgMi45LjIgMS41LTIuNCAyLjMtNC41IDIuMS01LjktLjMtMi4zLTIuMy0zLjctNC43LTIuOHYyLjRjMS4xLS4xIDEuOSAwIDEuOSAxIDAgLjctLjMgMS42LTEuOSA0Ljd6bTQuNy0uMi0uNS41Yy45LjIgMS45LjQgMi43LjcgMi4xLTEuOCAyLjgtMy4xIDIuNy00LjIgMC0xLjctMS41LTIuNy0zLjMtMi41IDAgLjcgMCAxLjQtLjIgMi4xbC40LjFjLjUuMS41LjQuNS41IDAgLjQtLjMuOS0yLjMgMi44IiBjbGFzcz0ic3QwIi8+PHBhdGggZD0iTTYuNCAyMC42Yy41LS4zIDEuNS0xIDIuNy0xLjYtMS0yLjQtMS42LTQuNi0xLjYtNi4zIDAtMy42LjktNi42IDIuNC04LjEgNC00IDExLjggMS4xIDE1LjQgNi42IDEuMS0uMiAyLjQtLjQgMy41LS40QzI1LjQgNC40IDE4LjEgMCAxMy41IDBjLTYuMiAwLTkgNi40LTkgMTIuNyAwIDMuMSAxIDUuNSAxLjkgNy45bTIyLjktNy45Yy0xLjggMC0yLjkuMy0yLjkuMy40LjkuNyAyIC44IDMuMS43LS4xIDEuNC0uMiAyLjEtLjIgNCAwIDYuNCAyLjMgNi41IDUuMSAwIDEuNS0uOCAzLjUtMS42IDUuNC0uNCAxLTEuMSAyLjktMS41IDQuNS0uNyAyLjctMi42IDEwLjItNi45IDcuMy0xIC40LTIuMyAxLjEtMy40IDEuMyAyIDEuOCAzLjQgMi40IDUuNCAyLjQgNS4zIDAgNy4yLTcuNSA3LjktMTAuMy43LTMuMSAzLjMtNy40IDMuMi0xMC43IDAtNC45LTQuNS04LjQtOS42LTguMiIgY2xhc3M9InN0MCIvPjxwYXRoIGQ9Ik0yNC4zIDM2LjljLS44LS44LTEuNi0xLjYtMi4zLTIuNC01LjUgMi4xLTEyLjUtLjQtMTYuNS00LjMtMS40LTEuNC0yLjMtMy4xLTIuMy00LjMgMC0xLjguNi0zIDEuOC00bC0xLjItM2MtMi41IDEuNi0zLjggNC0zLjggNyAwIDIuMSAxLjEgNC41IDMuMiA2LjYgNC4yIDQuMiAxMy45IDguMSAyMS4xIDQuNCIgY2xhc3M9InN0MCIvPjwvZz48L3N2Zz4K" },
  proximus: { name: "Proximus", color: "#5c2d91", website: "https://www.proximus.be", admin: "http://192.168.1.1", logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMDI0IiBoZWlnaHQ9IjYzNCIgdmVyc2lvbj0iMS4wIiB2aWV3Qm94PSItMC45MjggLTAuOTI4IDUyLjk3OSAzMi43NzgiPjxwYXRoIGQ9Ik0zNDkuNDM4IDU0Ny44MjNoNTEuMTI0di0zMC45MjJoLTUxLjEyNHoiIHN0eWxlPSJmaWxsOiM0YzBlN2M7ZmlsbC1vcGFjaXR5OjE7ZmlsbC1ydWxlOm5vbnplcm87c3Ryb2tlOm5vbmUiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0zNDkuNDM4IC01MTYuOSkiLz48cGF0aCBkPSJNMzg3LjE1IDUyMC4xMTNjLS43My4wNjQtNi4yMTguMDY0LTE1LjUzIDEwLjM3NWwtLjQwNy0uOTY4aC0xLjQwNmwuODc1IDIuMDNjLS4wMzYuMDM2LS4wNTYuMDgyLS4wOTQuMTI2LTkuNTQxIDExLjA0NC0xNC41MTkgMTIuMjktMTYuMzEyIDEyLjYyNS0uMTM1LjAyNy0uMTUzLjEwOS4wMy4wOTQgMi4zMTgtLjE4NCA3LjY0Mi0xLjQ5MiAxNi43ODItMTEuOTA3bC41IDEuMTg4aDEuNDA2bC0uOTY4LTIuMjVjOS42Mi0xMC43NDkgMTQuNS0xMS4wOTkgMTUuMTU2LTExLjI1LjA3Mi0uMDE2LjAzNi0uMDY0LS4wMzEtLjA2M20tMzAuNDM3IDkuMzQ0Yy0uNTM3IDAtLjkwNy4yMzQtMS4yMTkuNjg4aC0uMDNsLjEyNC0uNjI1aC0xLjEyNWwtMS4wOTQgNS41M2gxLjIybC4zNDMtMS44NDNoLjAzMWMuMTAxLjM2OC40MzEuNTMxLjg0NC41MzEgMS4yMTkgMCAxLjgzLTEuMTA2IDIuMDMxLTIuMTI1LjA5OS0uNDk2LjE0NC0uOTk1LS4wMzEtMS40MzctLjE4OS0uNDcxLS41MzUtLjcxOS0xLjA5NC0uNzE5bTUuNTk0IDBjLS41MTktLjA0MS0uODg0LjQwNS0xLjA5NC44NDRsLjE1Ni0uNzgxaC0xLjEyNWwtLjgxMiA0LjE1NmgxLjE4N2wuMzEzLTEuNTk0Yy4xNDQtLjcyMS4zOTktMS40NTQgMS4zMTItMS40MDZsLjI1LTEuMjE5em0zLjc4MSAwYy0xLjI3OSAwLTIuMTY5LjkxOS0yLjQwNiAyLjEyNS0uMjM4IDEuMTkxLjI3NiAyLjE1NiAxLjU2MiAyLjE1NiAxLjIzNSAwIDIuMjA0LS45NDIgMi40MzgtMi4xMjUuMjQtMS4yMTMtLjI4Ni0yLjE1Ni0xLjU5NC0yLjE1Nm0xNS40MzggMGMtLjU0NyAwLTEuMDAyLjIzMS0xLjMxMy43MTloLS4wMzFsLjEyNS0uNjU2aC0xLjE1NmwtLjgxMyA0LjE1NmgxLjIxOWwuNDM3LTIuMTg4Yy4wOS0uNDUuMTc4LTEuMDkzLjgxMy0xLjA5My42MjYgMCAuNDI5LjY2LjM0NCAxLjA5M2wtLjQzOCAyLjE4OGgxLjIxOWwuNDM3LTIuMTg4Yy4wNDQtLjIyLjA4OC0uNTU2LjIyLS43NS4xMy0uMi4zOC0uMzEyLjU5My0uMzEyLjI1NiAwIC40MjEuMDQ3LjQzNy4zMTIuMDEuMTUzLS4wOTIuNTg3LS4xMjUuNzVsLS40MDYgMi4xODhoMS4xODhsLjUzLTIuNTk0Yy4wODMtLjQxNi4yMTgtLjg5NSAwLTEuMjE5LS4xOS0uMjkzLS41NjgtLjQwNi0uOTM3LS40MDYtLjUyIDAtMS4wMy4yMzEtMS4zNDMuNzE5LS4xNTMtLjQ4OC0uNDUtLjcxOS0xLS43MTltMTMuMTI1IDBjLS44OSAwLTEuODYuMzU1LTIuMDYzIDEuMzc1LS4xMDEuNTIzLjE2NC45MjMuNjI1IDEuMDk0LjI0Ni4wOTEuOTA1LjIxNyAxLjE4OC4yNS4yMTUuMDI1LjQ2LjA5Ny40MDYuMzc1LS4wNjEuMzEtLjU4MS4zNzUtLjgxMy4zNzUtLjM4OCAwLS44MTItLjE0LS44MTItLjU2M2wtMS4wOTQuMTU3Yy4wMzkuOTI3LjgxNiAxLjIxOCAxLjY4OCAxLjIxOC40NjUgMCAuOTQyLS4wODMgMS4zNzUtLjM0My40MDMtLjI1NC42NjUtLjYzLjc1LTEuMDYzLjM2Ny0xLjg1OS0yLjMxLS45NzQtMi4xNTctMS43NS4wNi0uMzA0LjQ0Mi0uMzc1LjY4OC0uMzc1LjM5NiAwIC42OS4xNjguNzE5LjU2M2wuOTM3LS4yNWMtLjEzNy0uNzc0LS42MTItMS4wNjMtMS40MzctMS4wNjNtLTE4LjkwNy4wNjMtLjgxMiA0LjE1NmgxLjIxOWwuODEyLTQuMTU2em0xMS41MzIgMC0uNSAyLjU5M2MtLjA4LjQtLjE5Mi44LS4wMzIgMS4xNTcuMTY3LjM3Ni41MTUuNDY4LjkzOC40NjguNTcgMCAxLjA0MS0uMjU4IDEuMzQ0LS43OGguMDNsLS4xNTUuNzE4aDEuMTI1bC44MTItNC4xNTZoLTEuMjE5bC0uNDM3IDIuMjE4Yy0uMDQ0LjIxMy0uMDY2LjQ3Mi0uMTg4LjY1N2EuOC44IDAgMCAxLS42ODcuMzc1Yy0uNDI4IDAtLjM3Ni0uMzIyLS4zMTMtLjY1N2wuNS0yLjU5M3ptLTIxLjM0NC43MThjLjI3OSAwIC40ODQuMTAzLjUzMS4zNzUuMDU0LjMxLS4wMy43MTctLjA5NCAxLjAzMi0uMDkzLjQ5Ny0uMjgzIDEuMzEyLS45NjggMS4zMTItLjY5MyAwLS40NjgtMS4wMzYtLjM3NS0xLjUuMDkyLS40NzEuMjUzLTEuMjE5LjkwNi0xLjIxOW0tOS43NS4wNjNjLjYxMiAwIC40OTEuODU5LjQwNiAxLjI4MS0uMDg0LjQxNS0uMzEyIDEuMzEzLS45MzcgMS4zMTNhLjUyLjUyIDAgMCAxLS40Ny0uMzEzYy0uMDkzLS4yMjkuMDEtLjU4Mi4wNjMtLjg0NGwuMDYzLS4zNzVjLjA0Ni0uMjQ1LjExNC0uNDk2LjI4MS0uNzE4LjE0OC0uMjA3LjM1NC0uMzQ0LjU5NC0uMzQ0bTIyLjI4MSA0LjkzN2MtLjM2NiAwLS41OTQuMjk0LS41OTQuNjI1IDAgLjM0NS4yMjguNjI1LjU5NC42MjUuMTQ5IDAgLjI1OS0uMDI3LjM3NS0uMTU2bC4wMzEuMTU2aC4xMjV2LS42NTZoLS41M3YuMTU2aC4zNDNjLS4wMDQuMjA0LS4xMjUuMzQ3LS4zNDQuMzQ0LS4yNjEgMC0uMzc1LS4yMzYtLjM3NS0uNDY5IDAtLjIxOC4xMTQtLjQzNy4zNzUtLjQzNy4xNTUgMCAuMjkxLjA5MS4zMTMuMjVoLjIxOGMtLjAzMy0uMjcxLS4yNjUtLjQzOC0uNTMtLjQzOG0zLjM0NCAwYy0uMzY1IDAtLjU5NC4yOTQtLjU5NC42MjUgMCAuMzQ1LjIyOS42MjUuNTk0LjYyNS4yOTIgMCAuNDgyLS4xOC41LS40NjhoLS4xODhjLS4wMTguMTc1LS4xMjIuMzEyLS4zMTIuMzEyLS4yNjMgMC0uMzc1LS4yMzYtLjM3NS0uNDY5IDAtLjIxOC4xMTItLjQzNy4zNzUtLjQzNy4xNzkgMCAuMjc2LjExMS4zMTIuMjVoLjE4OGMtLjAyNC0uMjYtLjIyOC0uNDM1LS41LS40MzhtMS42ODcgMGMtLjM2NSAwLS41OTMuMjk0LS41OTMuNjI1IDAgLjM0NS4yMjguNjI1LjU5My42MjVzLjU5NC0uMjguNTk0LS42MjVjMC0uMzMtLjIyOS0uNjI1LS41OTQtLjYyNW02LjQ3IDBjLS4zNjYgMC0uNTYzLjI5NC0uNTYzLjYyNSAwIC4zNDUuMTk3LjYyNS41NjIuNjI1cy41OTQtLjI4LjU5NC0uNjI1YzAtLjMzLS4yMjktLjYyNS0uNTk0LS42MjVtLTE2LjY1Ny4wMzJ2MS4yMThoLjU2MmMuMzE3IDAgLjQzOC0uMTUzLjQzOC0uMzQzIDAtLjE2NC0uMDcxLS4yOC0uMjE5LS4zMTMuMTEtLjA0NC4xNTYtLjEyOS4xNTYtLjI1IDAtLjIwMS0uMTI1LS4zMTItLjM0My0uMzEyem0xLjY1NiAwdjEuMjE4aC44NzV2LS4xODdoLS42NTZ2LS4zNzVoLjU5NHYtLjE1NmgtLjU5NHYtLjMxM2guNjU2di0uMTg3em0xLjUzMSAwdjEuMjE4aC44NDR2LS4xODdoLS42MjV2LTEuMDMxem0zLjUzMiAwLS40NyAxLjIxOGguMjJsLjA5My0uMzQzaC41bC4xMjUuMzQzaC4yMmwtLjQ3LTEuMjE4em00LjY4NyAwdjEuMjE4aC4yMTl2LS45MzdsLjM0NC45MzdoLjE1NmwuMzQ0LS45Mzd2LjkzN2guMjE4di0xLjIxOGgtLjMxMmwtLjMxMy45MzctLjM0My0uOTM3em0yLjc1IDB2MS4yMThoLjIxOXYtLjkzN2wuMzQ0LjkzN2guMTU2bC4zNDQtLjkzN3YuOTM3aC4yMTh2LTEuMjE4aC0uMzEybC0uMzEzLjkzNy0uMzQzLS45Mzd6bTMuNzUgMHYxLjIxOGguNTYzYy4zMTUgMCAuNDM3LS4xNTMuNDM3LS4zNDMgMC0uMTY0LS4wNjktLjI4LS4yMTktLjMxMy4xMTItLjA0NC4xNTctLjEyOS4xNTctLjI1IDAtLjIwMS0uMTI0LS4zMTItLjM0NC0uMzEyem0xLjY1NiAwdjEuMjE4aC4yMnYtMS4yMTh6bS45MzggMHYxLjIxOGguODEydi0uMTg3aC0uNTkzdi0xLjAzMXptMS40MzcgMHYxLjIxOGguODc1di0uMTg3aC0uNjU2di0uMzc1aC41OTR2LS4xNTZoLS41OTR2LS4zMTNoLjY1NnYtLjE4N3ptLTExLjc1LjE1NmMuMjYzIDAgLjM3NS4yMTkuMzc1LjQzNyAwIC4yMzMtLjExMi40Ny0uMzc1LjQ3LS4yNiAwLS4zNzUtLjIzNy0uMzc1LS40NyAwLS4yMTguMTE0LS40MzcuMzc1LS40MzdtNi40NyAwYy4yNiAwIC4zNzQuMjE5LjM3NC40MzcgMCAuMjMzLS4xMTQuNDctLjM3NS40Ny0uMjYyIDAtLjM3NS0uMjM3LS4zNzUtLjQ3IDAtLjIxOC4xMTMtLjQzNy4zNzUtLjQzN20tMTYuNDM4LjAzMWguMzQzYy4xMTcgMCAuMTg4LjAzNi4xODguMTU2IDAgLjEwOC0uMDg1LjE1Ny0uMTg4LjE1N2gtLjM0M3ptMTcuOTA2IDBoLjM0NGMuMTE3IDAgLjE4Ny4wMzYuMTg3LjE1NiAwIC4xMDgtLjA4NS4xNTctLjE4Ny4xNTdoLS4zNDR6bS0xMS4zMTMuMDMxLjE4OC41aC0uMzc1em0tNi41OTMuNDM4aC4zNzVjLjEyOCAwIC4xODcuMDcuMTg3LjE4NyAwIC4xMjItLjA1OS4xODgtLjE4Ny4xODhoLS4zNzV6bTE3LjkwNiAwaC4zNzVjLjEzIDAgLjE4Ny4wNy4xODcuMTg3IDAgLjEyMi0uMDU3LjE4OC0uMTg3LjE4OGgtLjM3NXoiIHN0eWxlPSJmaWxsOiNmZmY7ZmlsbC1vcGFjaXR5OjE7ZmlsbC1ydWxlOm5vbnplcm87c3Ryb2tlOm5vbmUiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC0zNDkuNDM4IC01MTYuOSkiLz48L3N2Zz4K" },
  delta: { name: "DELTA Fiber", color: "#008ecf", website: "https://www.delta.nl", admin: null, logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMjE4LjMgNjY2LjM4Ij48cGF0aCBmaWxsPSIjMDA4ZWNmIiBkPSJNNDU5LjEgMzI2LjY4YzAtOC4xIDMuNS0xMS41IDExLjUtMTEuNWg2NC41YzU5LjMgMCA5Mi4xIDM1LjcgOTIuMSAxMDAuN3MtMzIuOCAxMDAuNy05Mi4xIDEwMC43aC02NC41Yy04LjEgMC0xMS41LTMuNC0xMS41LTExLjV6bTc1LjkgMTUyLjJjMzAuOCAwIDQ2LjYtMjIuMiA0Ni42LTYzcy0xNS44LTYzLTQ2LjYtNjNoLTMxLjR2MTI2em0xMjAuMS0xNTIuMmMwLTguMSAzLjQtMTEuNSAxMS41LTExLjVoMTA1LjNjNiAwIDguNiA0LjMgOC42IDE0LjR2OC45YzAgMTAuMS0yLjYgMTQuNC04LjYgMTQuNGgtNzIuNXY0MS43aDY0LjdjNiAwIDguNiA0LjMgOC42IDE0LjR2OC45YzAgMTAuMS0yLjYgMTQuNC04LjYgMTQuNGgtNjQuN3Y0Ni42aDcyLjhjNiAwIDguNiA0LjMgOC42IDE0LjR2OC45YzAgMTAuMS0yLjYgMTQuNC04LjYgMTQuNEg2NjYuNmMtOC4xIDAtMTEuNS0zLjQtMTEuNS0xMS41em0xNTQuOS0yLjhjMC02IDUuMi05LjIgMTcuMy05LjJoOS44YzEyLjEgMCAxNy4zIDMuMiAxNy4zIDkuMlY0NzloNjQuMmM2IDAgOC42IDQuMyA4LjYgMTQuNHY4LjljMCAxMC4xLTIuNiAxNC40LTguNiAxNC40aC05N2MtOC4xIDAtMTEuNS0zLjQtMTEuNS0xMS41VjMyMy44OHptMjQyLjUtOC43SDkxNi40Yy02IDAtOC42IDQuMy04LjYgMTQuNHY4LjljMCAxMC4xIDIuNiAxNC40IDguNiAxNC40aDQ1Ljd2MTU4LjZhMy44IDMuOCAwIDAgMCAuMSAxLjFjLjEgMi41IDEuOCA0LjUgMy44IDQuNWgzNi45YzIuMSAwIDMuOC0yLjIgMy44LTQuOHYtMTU5LjRoNDUuN2M2IDAgOC42LTQuMyA4LjYtMTQuNHYtOC45Yy4xLTEwLjEtMi41LTE0LjQtOC41LTE0LjRtMTY0LjggMTk1LjdhMTkgMTkgMCAwIDAtLjktNS4ybC02My4zLTE4NWMtMS43LTQuNi04LjEtNi0xNi40LTZoLTE1Yy04LjMgMC0xNC43IDEuNS0xNi40IDZsLTYzLjMgMTg1YTE5LjQgMTkuNCAwIDAgMC0xLjEgNS4ydi4yYTYgNiAwIDAgMCA2IDYuMWgyOC43YTcuOCA3LjggMCAwIDAgMS42LS4yYzIuNi0uNSA0LjUtMS45IDUuOS01LjhsMTEuNS0zNS4xaDY3LjlsMTEuNSAzNS4xYzIuNSA2LjkgNy4xIDYuMiAxNC40IDYuMWgyMi44YTYgNiAwIDAgMCA2LTYuMXYtLjFhLjMuMyAwIDAgMCAuMS0uMm0tMTEwLjItNzIuOCAxNy01MS4yYzEuNy00LjkgNC4zLTE4LjQgNC4zLTE4LjRoMS4yczIuOSAxNC43IDQuMyAxOC40bDE2LjQgNTEuMnptLTc0Ny44LTI4Ni4zLTI3LjItMzcuOWE3LjIgNy4yIDAgMCAwLTEwLjQtMS40Yy0xMTEuMyA5Mi45LTE4My41IDIzNi0xODUuNiAzOTYuOWE3LjExIDcuMTEgMCAwIDAgNy4yIDcuMmg0Ni42YTcuMTMgNy4xMyAwIDAgMCA3LjEtNy4xYzItMTQwLjkgNjQuNi0yNjYuMyAxNjEuMi0zNDhhNy4yNCA3LjI0IDAgMCAwIDEuMS05LjdtLTc5LjYtMTEwLjlMMjUyLjUgM2E3LjE3IDcuMTcgMCAwIDAtMTAuMy0xLjQgNjM5IDYzOSAwIDAgMC02MC44IDU2QzY2IDE3OC41OCAxLjggMzM4Ljc4IDAgNTA5LjM4YTcuMTcgNy4xNyAwIDAgMCA3LjIgNy4yaDQ2LjZhNy4xMyA3LjEzIDAgMCAwIDcuMS03LjFjMS43LTE1NC45IDYwLTMwMC4yIDE2NC42LTQwOS45YTU5NCA1OTQgMCAwIDEgNTIuOS00OSA3LjE3IDcuMTcgMCAwIDAgMS4zLTkuN20xMzIgMTgzLjlhNy4xNCA3LjE0IDAgMCAwLTEwLjUtMS4yYy03Ny4xIDY3LjktMTI3IDE3MC42LTEyOSAyODUuOGE3LjExIDcuMTEgMCAwIDAgNy4yIDcuMkgzMjZhNy4yOCA3LjI4IDAgMCAwIDcuMi03LjFjMS45LTk1LjQgNDIuNC0xODAuNSAxMDQuOS0yMzcuM2E3LjIyIDcuMjIgMCAwIDAgMS4xLTkuNXptNTE2LjEgMzYzLjNoNTIuNnYxMC40aC00MC44djIyLjloNDB2MTAuM2gtNDB2MzQuN2gtMTEuN3YtNzguM3ptNjMuMyAwaDExLjd2NzguM2gtMTEuN3ptMjguMyAwaDM2LjdjMTQgMCAyMi4xIDguNiAyMi4xIDIwIDAgOS45LTYuNSAxNi40LTEzLjYgMTggOC4zIDEuMyAxNS4xIDkuNyAxNS4xIDE5LjIgMCAxMi4zLTguMiAyMS4xLTIyLjcgMjEuMWgtMzcuN3YtNzguM3ptMzQuNSAzMy4yYzcuOSAwIDEyLjItNC45IDEyLjItMTEuNHMtNC4zLTExLjUtMTIuMi0xMS41aC0yMi44djIyLjl6bS42IDM0LjhjOC4yIDAgMTMuMS00LjcgMTMuMS0xMi4zIDAtNi41LTQuNS0xMi4xLTEzLjEtMTIuMWgtMjMuNHYyNC40em0zOS02OGg1Mi42djEwLjRoLTQwLjh2MjIuOWg0MHYxMC4zaC00MHYyNC40aDQwLjh2MTAuM2gtNTIuNnptOTIuNSA0OC4xaC0xNC43djMwLjJoLTExLjd2LTc4LjNoMzNjMTQuOSAwIDI1LjEgOS42IDI1LjEgMjQuMSAwIDE0LjEtOS41IDIxLjYtMTkuNSAyMi45bDIwLjEgMzEuM2gtMTMuNnptNS4xLTM3LjdoLTE5LjdWNjI2aDE5LjdjOC41IDAgMTQuNi01LjUgMTQuNi0xMy43cy02LjItMTMuODItMTQuNi0xMy44MiIvPjwvc3ZnPgo=" },
  telekom: { name: "Telekom", color: "#e20074", website: "https://www.telekom.de", admin: "http://speedport.ip", logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyODguOTA5IiBoZWlnaHQ9IjE0MS44NjQiPjxwYXRoIGQ9Ik03MDkuOTcgNTcwLjc1NGgyOC44MjZ2MjguODI0SDcwOS45N3ptLTg2LjQ2OCAwaDI4LjgydjI4LjgyNGgtMjguODJ6bS04Ni40NzUgMGgyOC44MjV2MjguODI0aC0yOC44MjV6bS0xOC4zNDggNDYuMjQ4YzAgOS4xNDQgMS4zMzUgMTUuMDggNC4wMTQgMTcuODE2IDIuMjY0IDIuMzMyIDYuMTIzIDMuNzY4IDExLjUzMyA0LjMwMyAxLjYwNS4xMzUgNC4zNTYuMTk3IDguMjM5LjE5N3Y4LjAxMmgtNjkuNDUzdi04LjAxMmM1LjU3OSAwIDkuNjg4LS4yNjUgMTIuMzQ4LS44IDUuMzgxLTEuMTMyIDguNzczLTQuMjY4IDEwLjE2NS05LjQwOS43MjgtMi42NjQgMS4wOTktNi43MDEgMS4wOTktMTIuMTA3VjUxMi4yNzhxLTE3LjY3Ni40OTgtMjcuNjU0IDExLjcxMmMtNi4zMjEgNy4xNTQtMTAuMTc2IDE4LjEwNS0xMS41NzggMzIuODU3bC03LjUwNi0xLjI5NiAxLjM5OC01MC4wODVoMTEyLjkwOWwxLjQwMiA1MC4wODUtNy41MTYgMS4yOTZjLTEuMzk3LTE0Ljc1Mi01LjI4NS0yNS43MDMtMTEuNjMtMzIuODU3LTYuNjg3LTcuNDc3LTE1Ljk0Ny0xMS4zOC0yNy43Ny0xMS43MTJ6bS02OC42NTYtNDYuMjQ4aDI4LjgyNXYyOC44MjRoLTI4LjgyNXoiIHN0eWxlPSJmaWxsOiNlMjAwN2E7ZmlsbC1vcGFjaXR5OjE7ZmlsbC1ydWxlOm5vbnplcm87c3Ryb2tlOm5vbmUiIHRyYW5zZm9ybT0idHJhbnNsYXRlKC00NDkuODg2IC01MDUuNDY2KSIvPjwvc3ZnPgo=" },
  bt: { name: "BT", color: "#5514b4", website: "https://www.bt.com", admin: "http://192.168.1.254", logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbDpzcGFjZT0icHJlc2VydmUiIHdpZHRoPSI5OTkiIGhlaWdodD0iOTk5Ij48ZyBmaWxsPSIjNTUxNEI0Ij48cGF0aCBkPSJNNDk5LjUtLjA0QzIyMy42LS4wNCAwIDIyMy41NiAwIDQ5OS40NnMyMjMuNiA0OTkuNSA0OTkuNSA0OTkuNVM5OTkgNzc1LjI2IDk5OSA0OTkuNDYgNzc1LjMtLjA0IDQ5OS41LS4wNG0tLjIgNjEuNmMyNDIuMiAwIDQzOC41IDE5Ni4zIDQzOC41IDQzOC41cy0xOTYuMyA0MzguNS00MzguNSA0MzguNS00MzguNS0xOTYuNC00MzguNS00MzguNSAxOTYuMy00MzguNSA0MzguNS00MzguNSIvPjxwYXRoIGQ9Ik0yNTAuNSAzMjguNzZ2MzQwLjFoMTM4LjRjNjIuOSAwIDExMS4yLTM5LjMgMTExLjItMTAxLjUgMC01NC44LTQyLjgtNzUuOC00Mi44LTc1LjhzMzIuOS0yMSAzMi45LTY3LjZjMC01NC4yLTQyLjgtOTUuMi0xMDUuOS05NS4yem03Ni42IDY2LjRIMzY4YzI5LjEgMCA0MS43IDE0LjkgNDEuNyAzMy40IDAgMjAtMTQuNCAzMi43LTM5LjggMzIuN2gtNDIuOHptMCAxMzQuMkgzNjhjMjkuMSAwIDQxLjcgMTQuOSA0MS43IDMzLjQgMCAyMC0xNC40IDMyLjctMzkuOCAzMi43aC00Mi44em0yNzUuNyAxMzguNHYtMjYxaC03Ni41di03OC42aDIzOHY3OC42aC03OS44djI2MXoiLz48L2c+PC9zdmc+Cg==" },
  eir: { name: "eir", color: "#e40046", website: "https://www.eir.ie", admin: null, logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxMDkgNzIiPjxpbWFnZSB3aWR0aD0iMTA5IiBoZWlnaHQ9IjcyIiBocmVmPSJkYXRhOmltYWdlL3BuZztiYXNlNjQsaVZCT1J3MEtHZ29BQUFBTlNVaEVVZ0FBQUcwQUFBQklDQU1BQUFETFI0dmhBQUFDMzFCTVZFVUFBQURrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVia0FFYmtBRWJrQUVhS3FyTmpBQUFBOUhSU1RsTUFBQU04bDl2NC9PcTJYeElRZStQMHJqR1QwRGR3Ny92K3dCc3B5L0w5ZGdGcDd2YkhGQWVVNFBQNjdRK2kydVJPRENSR2JtTUludFBlNmZINVR5TlNpTG5vUHNyVjRldndCbWVxM0lOZXY4elk0czhab2JFbnBNSE5naGJHQkxQM1dNTVJkTDdJMGVic1JUQ3BFMldudTlhdlA5bDNOSmlyc0lRekhRdWFoUVZ0a0VkOE9FTzFWaGhkSVVGTVBRSjVwU2JVaVMzZGtYakpqaFdaSXIwY2k0RGxLRUppTXFNSlZQV3l4UXBidW5VN1dtL08wcmdOU0o5UXBvM0NxQjlFdElkeTV6ckVmYmNyR3ExS2xkOXJMdGQvSG94Z1NTeWRpbVJSWmc1NmttZzFTMEJjdkNVWGhpQXZuR3lQT1ZPV2ZvRk56ZElYNEFBQUNHRkpSRUZVV01PMW1QOURFK2NkeDMyaXlVWEZSSTNtaTVDWUpvZ2tVQ0tvU0Vpc2trWVNLbFVTS0MwcGhJTUpnUllxVWFwU2c3WFVMM09ycG9xbXhWcXQyRldOSXAyQTFMVW9iUkdaclhUNGJXMmR6bTV6blZ1M3VlMytnTjBsOE54ZHlDVkE0UGtON3NuenV1ZHpuOC83ODJYU3BORXZ3Sm84aGMxQnVGT25UUWRnMGdRdkVEV0RoL2tXZithc2ljYUJxTmtjYkdnSjVrd3dqVFZYS0JKRG5HVGVoT0pBZEl5VUk0TTBaTDU4SW1ueUozZ0tKUUpwV095Q0ViL25HTDV4M01KNHJrcE5takpoenNoQXZqVnFXdUtUU1JxaEVvRTR6cUlSb1pKVEZpOVptanA2MnJJMGJicU9BM0g2NVdGUmNVK3RXSm1oNVdPR3AwZE5TMTFwWEpWcGtrS2NlWEpvVmxiME02dXovU0VqZm5iMFhySm1iWTdGYXRJcDFZaVlBT2JtaFdKTlgvNWNQT25BK2FPUGdPZGZLTEJaTXRPRktxVmVMUktKWG1ReHN3cVhydVZqbEZVMCtoQ3dUeXVXNUt6U2FyZ0tuVlNGeHFZQUpsaHlTWUVlbzYzU01ZVDN6OVlWbDVVN0xGcHJoYUZTOEJJajdPVVgrRmpBcWhxTG1sUy9zcjZtMUNod3NwTTJiSlNENEt5NE5iV0JMQXg1ZFN3MEVMZHA3dVl0eFhXYnArVUJCbGpVYTlKaE1DeHo2OWkwRXRnWFBQVzhxNTVKSFVEaE52VndHUEw2OWpGS2MwZ2xBdFhMWklFb3ZyUHFqZXFKU0JlZ3ZrRkVSNW5LWG56VGxUVWhpUmV3NXFKVUZCcTdZMmZpMkRSNUpMUmRGUlNXY3ZmUEN5TkNoYzRlWU05YUNpejNGNGtSM1FyM3gxKyt0WGVmeTgxd0J1dHRNdFdLOWgrSXpJQ0F0WE5LcllxamF6eVlFdlFjY01nRFllcDNJcXdBUWVLN21zR3ptbllHTzhsK0dNSmsyeElqaEwxM2hBemIyUGRCa0t0bHd1ZEhqMFhtaFNEeENEVnNQN0FQMitFK0RrdUk1bDBSd3V4djAxS0k5c1N3SGZOeTRVYzdHQmNoN2NOMHV2RDlLdkE4VUFMTGFOdEhFY0tpaWttU3IwcFk2QTdZa25VU0ZuNnZuNHFRZHRwTCtwdU13SjBKS05sQXlwRDc2OCsrQ1NLVGlaYVpwQTNWQ0lFN21oenc4M05ESHF0ZEZxNC9BTlFWNVBGV0F6UWp5aEhoT0t5MVBrQkhqZ3h1TUpkK2JBL0hZdVg5K3Z5U2RXM25ublp0RDhJRGJXUjlyRklTT0d4TEZuM0xudmJCcTNkY0NHMUlBRG8vbWVJUUVva0owVGt2L21hNERHei9GRjdOYk9Zck9Xb0UrMHdlb1A2RDVVRkYxNlhMSUdRb2RkZnBxS24yODI1V3dQNzNiRENVMGswK25Qb1YraGI1cy83bjNwelNMMEtWL0dENmNXNUFhamQ4MlVJL0szcElJREVWcjZmU3JQSnkwcS9RVDZrKzYvZFhkbS92K1JCZEhYRHRGdzByV3J4WFUybTRmZkR1SmcvUGdPUFFva0w2S1l2OWhqUVp5L3QreTJ4SWNPMHJMTWhTTGFVRjc5Y3cvMnVjV2w2UFNlaHRvQmZsOW9YK3lpRE5tSE05bVJuV3VVMGNqSWF4RDFIZmNCRVVwWDZCaGNEMUxLZGRBQnpJOXZsamY3c3RaeHF6SWQzZm9GancxVUFObXIyUXhqWTZMQjZyb2VBYWpTYWY3OHNQM0E2Qm8rWUVveUhCNzdJWllKam5BR1hmTGxqV3M3dGlIQVBadkJzMFE0S2JBdUtaMU5LWXR1cFdIT1BWdHMrbUF2UjhTZ2N2dWsxNXg0K2cxOGEzZGhrRkF6bjBVWW43VmVLSHFIYkE2Y3k5dzN5MWx6WGs4UlhYVCsrNjNVcnlxQ0x2c2tDZjNKM1IxZFF4dTRWMnpPL1pSQ1R5a3BKcTJWWE1SYkY4QitraVRXL1pjY25LeTRmL21FbzVzVDREQ2xkTlhVWkJGMDJiUU11M2hDMTZ0SjdzN05yYnpENVNMWUZuZDh3aTVCR0FsMkJrRlVWUlh1czdjdDYwdnE2MUlaRkNBKzd2OGErcTVtYkd4L2ZIOTRXb1I2N0FmS3dxOFdzanVBbGJyNmJwbEJQdlF0Y1ZidG0vdXBzS0F4L0c0NS9jMUt6aFdhMzlmd2loSTAvQUltcDM1K0FCeDV4NGFpWVdKcmxIMlhsekZXbUZpL2Z2QVFwc0R1NlBhS1docDZLaXVlZnp2QkNDL0VlWUlSOE03Z0t6REpqTVQ3dEVUU21zZDBqUGJmMEI1Z2dBNU4wT0RPRW5WSnE0NlFaRC8rbFE2bDlIanBDR2FBLzBDQ0lqbHZpR25Kb21acEMxcEhSZE1reTgxVzFXUE9PWmhRcWNaNnJjbGh5S1ZncnJ0ZmVIaXAwK2hCaE5JQWdpL1JQRlhQSS9uNkhFaXZMSkt5MEV5dTQ2MTRvaXFKZXZrdXB3b0REbVVNZzAyZ1FWNHZLZ1lmNmlRRkVPUjYvWEk3WjVsRzhUZmZKaEwxWGkwdk52UFBQZzZzazBGQlBwT2FqU3g1TTJud3M5UUlSMzAwVDdqLzFya1ZmRjkzcVZTaVhuQzFLYndMSHJYUm5GVHJwOCsvOFN5eENSV284U1FOMXJxYUdMSHhqS1hwL2VnS2dqQ1FxaFRpcFZxYnphSCtCUHdZK0h5eVVaWjg1VUJOVlRQNC9EUVMrR2E2MUpSL3NiTGxQZzFBeXJJWjFibWFEQWtRMVowSXcvZnBaYlh0QmF2T1dDR1dQa2lVU3J3NDU5djRlbGZkb2pBRTYxRFdSYU5jMFZCa042WmU3Zmg1d1VYTjVzY1JoTEgwN2RjS21NejVRdzhONHdmRk96cVJrRzNIRjM1MXpiUUMzYjA1OXA1V21zYnd6V1FmZ1E2U3RyVXBxdFNKSlJQTE9xUU1VQVU5MWFFTDVkdTlkSEZqNXJaaFRaY2pzYW5aWWtkbmI4NERmQUo0d3JqSlU4ajFOZzdDMjdVSnovajUrYWdzSWExNlNPb0RlVUx5RmJNa1hNMnRKWW95M1gwZEU0ME9jTEhEeWlYQWU1eW9TSytLVEc5dkxTc3BvTmU5MHBVeFREV00zL1BER2lEaHVrVU1aZi9QYldoNUxTb2laais5RnVPWkVPd0wyU0lyRVlOWE0xV2t1YXJmenN3OXY0a0NYdWs5VW1Lb3JUK01FbSt3aWJYdFlOU3IrcDlraW1YcWdwNitwYjd2YUowdDE4d2l2VWZJV0I1N0drNVphM3RmamVvZVZmVi92WUNxV2V3emV4ang3KzkwMzNpRWNINEhJTWJTQ1ZYZFRhdC81cnR6eHV6K1Q3WGY0ZVNzeFJKUmlzMnFTTytjbGdxRCtwZjdUenp0MUYzVnNmZGNwSE5SRUJLK2pmUWFUcjZiMjE4dkZNQWZsdkdTcE5NRFRYdnRzSlJ0Z1FoYUJsL1VlUGhWa0lxako3bHJTTXg2Z0tKRDVHd3VGa29vSHpXZU16RndQVmo5VmhhR0xKUHZsNERlRkE0bitGSVdHS3c2NXhuUGlCckpJT1pwYW83SC9qTzhzRTRNUnNMb09IdFA5VU9ONmpURndQTjE0TWtyNzRCZCs0Sm1KdWl2TzI3aWd3VWR4VHBzaHB1Rk05UVROYUltU3JOODZ2U2t2QU8xVTkxMUYxZi9FMTk3aXkvZzhVNXphUkdYTVd2UUFBQUFCSlJVNUVya0pnZ2c9PSIvPjwvc3ZnPgo=" },
  salt: { name: "Salt", color: "#c8102e", website: "https://www.salt.ch", admin: null, logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbDpzcGFjZT0icHJlc2VydmUiIHZpZXdCb3g9IjAgMCAyODMuNSAxMDQuOSI+PHBhdGggZD0iTTAgMGgyODMuNXYxMDQuOUgweiIgc3R5bGU9ImZpbGw6bm9uZSIvPjxwYXRoIGQ9Ik0yNTAuNCA4Ny40YzAtOS4yIDcuNS0xNi42IDE2LjQtMTYuNiA5LjEgMCAxNi42IDcuNCAxNi42IDE2LjZzLTcuNSAxNi44LTE2LjYgMTYuOGMtOC45IDAtMTYuNC03LjYtMTYuNC0xNi44bS0xNzctMTQuN2MwLTM0LjUtNTIuMy0yNy4zLTUyLjMtNTAuNyAwLTcuNSA2LTEyLjkgMTYuMi0xMi45IDEyLjIgMCAxOC4yIDguNSAyMS42IDI3LjNsMi42LjMgNy40LTI1LjVDNjAuNiA3LjUgNTAuMiA1IDM4LjggNSAxNS40IDUgMS4yIDE5LjMgMS4yIDM3LjNjMCAzMiA1MS41IDI5LjkgNTEuNSA1MSAwIDctNi40IDEyLjUtMTYuNCAxMi41LTkuNSAwLTIxLjctNC4xLTI3LjctMzEuMkw2IDY5LjJsLTYgMjljNy42IDMuOSAyMC41IDYuNiAzNC4zIDYuNiAyNC4zIDAgMzkuMS0xNS40IDM5LjEtMzIuMW0zNi43IDIxLjJjLTQuNCAwLTguNC0zLjItOC40LTEwLjMgMC03LjMgMy40LTExLjkgMTIuNi0xNS4xVjg2YzAgMi4xLjEgNC4yLjUgNS45LTEuNSAxLjEtMyAyLTQuNyAybTE5LjIgMTAuNGM5LjEgMCAxNy00LjcgMjAuNC0xMS4zbC0xLjUtMS4xYy0xLjUgMi0zLjMgMy00LjkgMy0yLjEgMC0zLjYtMS42LTMuNi0zLjhWNTkuM2MwLTEyLjgtOS44LTIxLjctMjkuNC0yMS43LTE4LjcgMC0yNy4yIDYuNC0yNy4yIDE0LjYgMCA1LjYgNC4yIDkuNCA5LjcgOS40IDQuMiAwIDguNS0yLjIgMTAuNi03IDMtNi43LS4zLTEzLjYgNS44LTEzLjYgMy40IDAgNSAyIDUgOXYxNC40Yy0yNy40IDYuOC0zNC44IDE1LjgtMzQuOCAyNS41IDAgOS41IDcuOCAxNC41IDE1LjggMTQuNSA2LjkgMCAxNC44LTIuOCAyMC4zLTguNCAyLjIgNi4xIDYuOSA4LjMgMTMuOCA4LjNNMTgyLjguNWwtMS4xLS40LTMxLjQgNy44djEuNWMzLjctLjEgNy4yIDEuNSA3LjIgOC45djczLjZjMCA1LjktMy4yIDguMy02LjEgOC43djEuM2gzOC4zdi0xLjNjLTMuMy0uNC02LjktMi44LTYuOS04Ljd6bTU4LjEgNDMuN1Y0MGgtMTQuN1YxMS41aC0yYy00LjggMTIuNi0xOC43IDI3LTI5LjkgMzAuM3YyLjRoNi44Vjg4YzAgOS41IDYuNSAxNi4xIDE2LjMgMTYuMSAxMC41IDAgMTkuNi03LjYgMjQuNC0xNi44bC0xLjctMS4xYy0yIDMtNC40IDQuMy03LjEgNC4zLTMuNCAwLTYuNi0zLjEtNi42LTlWNDQuMnoiLz48L3N2Zz4K" },
  masmovil: { name: "MásMóvil", color: "#e5bd00", website: "https://www.masmovil.es", admin: null, logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxNDMgMjEuMzYiPjxwYXRoIGQ9Ik02MSAxLjQyYzAtLjYyLjUtMS4xNSAxLjA5LTEuMTVoLjI1Yy40NyAwIC44MS4yNyAxLjAzLjYybDYuOTYgMTEuMDlMNzcuMy44OWMuMjItLjM4LjU4LS42MiAxLjAzLS42MmguMjVjLjU4IDAgMS4wOS41MyAxLjA5IDEuMTV2MTguNTZjMCAuNjUtLjUgMS4xOC0xLjA5IDEuMThzLTEuMTEtLjU2LTEuMTEtMS4xOFY0LjU3bC02LjI0IDkuNzFjLS4yNS4zOC0uNTMuNTktLjkyLjU5cy0uNy0uMjEtLjk1LS41OUw2My4xNSA0LjZWMjBjMCAuNjUtLjQ3IDEuMTUtMS4wOSAxLjE1UzYxIDIwLjY1IDYxIDIwVjEuNDFabTM4LjkgOS4zMnYtLjA2YzAtNC42OS0zLjIzLTguNTMtNy42OS04LjUzcy03LjY0IDMuNzgtNy42NCA4LjQ3di4wNmMwIDQuNjkgMy4yMyA4LjUzIDcuNjkgOC41M3M3LjY0LTMuNzggNy42NC04LjQ3bS0xNy42MSAwdi0uMDZDODIuMjkgNC45OSA4Ni4zMyAwIDkyLjI2IDBzOS45MiA0LjkzIDkuOTIgMTAuNjJ2LjA2YzAgNS42OS00LjA0IDEwLjY4LTkuOTcgMTAuNjhzLTkuOTItNC45My05LjkyLTEwLjYybTI3LjcyIDkuNTMtNy41Mi0xOC4zOGExLjEgMS4xIDAgMCAxLS4xMS0uNTNjMC0uNTkuNS0xLjE1IDEuMTEtMS4xNS41NiAwIC45NS4zOCAxLjE0Ljg5bDYuNzQgMTcuMTEgNi43Ny0xNy4xN2MuMTktLjQxLjU4LS44MyAxLjA5LS44My42MSAwIDEuMDkuNTMgMS4wOSAxLjEyIDAgLjE4LS4wMy4zMi0uMDguNDdsLTcuNTUgMTguNDdjLS4yNS41OS0uNjQuOTctMS4yOC45N2gtLjExYy0uNjQgMC0xLjA2LS4zOC0xLjI4LS45N1ptMTIuNzQtMTguODhjMC0uNjUuNS0xLjE4IDEuMDktMS4xOHMxLjExLjUzIDEuMTEgMS4xOHYxOC41OWMwIC42NS0uNSAxLjE4LTEuMTEgMS4xOHMtMS4wOS0uNTMtMS4wOS0xLjE4em02LjkzIDBjMC0uNjUuNS0xLjE4IDEuMDktMS4xOHMxLjExLjUzIDEuMTEgMS4xOHYxNy40N2gxMC4xMWMuNTYgMCAxIC41IDEgMS4wOXMtLjQ1IDEuMDYtMSAxLjA2aC0xMS4yM2MtLjU5IDAtMS4wOS0uNTMtMS4wOS0xLjE4VjEuMzlaTTAgMi41MUMwIDEuMjQuOTUuMjMgMi4xNS4yM2guNDdjLjkyIDAgMS41Ni41IDEuOTUgMS4xOGw1LjE4IDguOTQgNS4yMS04Ljk3QzE1LjQuNjEgMTYuMDIuMjMgMTYuODguMjNoLjQ3YzEuMiAwIDIuMTUgMSAyLjE1IDIuMjd2MTYuNGMwIDEuMjctLjk1IDIuMjctMi4xNSAyLjI3cy0yLjEyLTEuMDMtMi4xMi0yLjI3VjguNmwtMy43NiA2LjE0Yy0uNDQuNzEtMSAxLjE1LTEuNzggMS4xNXMtMS4zNC0uNDQtMS43OC0xLjE1TDQuMiA4LjY5djEwLjI3YzAgMS4yNC0uOTUgMi4yMS0yLjEyIDIuMjFzLTIuMDktLjk3LTIuMDktMi4yMVYyLjUxWm0zMy40NCA5Ljg1LTIuNy02LjgxLTIuNyA2Ljgxem0tMTIuMDYgNS43MyA2LjgtMTYuMjZjLjQ3LTEuMTIgMS4zNC0xLjggMi41MS0xLjhoLjI1YzEuMTcgMCAyLjAxLjY4IDIuNDggMS44bDYuOCAxNi4yNmMuMTQuMzMuMjIuNjIuMjIuOTIgMCAxLjIxLS44OSAyLjE4LTIuMDMgMi4xOC0xIDAtMS42Ny0uNjItMi4wNi0xLjU2bC0xLjMxLTMuMjVoLTguNThsLTEuMzcgMy4zOWMtLjM2Ljg5LTEuMDggMS40Mi0xLjk4IDEuNDItMS4xMSAwLTEuOTgtLjk0LTEuOTgtMi4xMiAwLS4zMi4xMS0uNjUuMjUtLjk3Wm0yMC45OC43M2MtLjQ3LS4zNS0uODEtMS0uODEtMS43MSAwLTEuMTguODktMi4wOSAyLjAxLTIuMDkuNTYgMCAuOTUuMjEgMS4yMy40MSAxLjQ4IDEuMTUgMy4wOSAxLjg2IDQuOTkgMS44NiAxLjc2IDAgMi44MS0uNzQgMi44MS0xLjk1di0uMDZjMC0xLjE1LS42Ny0xLjc0LTMuOTMtMi42Mi0zLjkzLTEuMDYtNi40Ny0yLjIxLTYuNDctNi4zMXYtLjA2YzAtMy43NSAyLjg0LTYuMjMgNi44Mi02LjIzIDIuMzcgMCA0LjQzLjY1IDYuMTkgMS44My40Ny4zLjk1LjkxLjk1IDEuOCAwIDEuMTgtLjg5IDIuMDktMi4wMSAyLjA5LS40MiAwLS43NS0uMTItMS4wOS0uMzItMS40Mi0uODktMi43Ni0xLjM5LTQuMS0xLjM5LTEuNjQgMC0yLjUxLjgtMi41MSAxLjh2LjA2YzAgMS4zNi44NCAxLjggNC4yMSAyLjcxIDMuOTYgMS4wOSA2LjE5IDIuNTkgNi4xOSA2LjE5di4wNmMwIDQuMS0yLjk1IDYuNC03LjE2IDYuNC0yLjU3IDAtNS4xNi0uODMtNy4zMy0yLjQ4WiIgZGF0YS1uYW1lPSJDYXBhXzEiLz48L3N2Zz4K" },
  telia: { name: "Telia", color: "#990ae3", website: "https://www.telia.se", admin: null, logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbDpzcGFjZT0icHJlc2VydmUiIGlkPSJUZWxpYV9GaW5hbmNlIiB3aWR0aD0iNTQ3IiBoZWlnaHQ9IjIxNS43IiB4PSIwIiB5PSIwIiB2ZXJzaW9uPSIxLjEiPjxzdHlsZSBpZD0ic3R5bGU4MjQiIHR5cGU9InRleHQvY3NzIj4uc3Qwe2ZpbGw6Izk5MGFlM308L3N0eWxlPjxnIGlkPSJTeW1ib2wiPjxwYXRoIGlkPSJwYXRoODI2IiBkPSJNMTQxLjIgMTUxLjZjMjgtMTYuMiA1My4yLTQzLjcgNjEuMS02My4zIDIuMy0xNi4yIDIuNy0xOC4zIDMtMzYuMiAwLTIuNS0uMS00LjgtLjMtNy4xLTEuNiAyNi4yLTM1LjUgNTkuMi04MC40IDgwLjgtNTQuMSAyNi05NC43IDMzLTExMi44IDEzLjIgNi4zIDEyLjQgMTAuNCAxOC41IDE3LjUgMjcuNyAyMC44IDE4LjQgNjQuOCAxMi4yIDExMS45LTE1LjEiIGNsYXNzPSJzdDAiLz48cGF0aCBpZD0icGF0aDgyOCIgZD0iTTExOC4zIDEwNy4xYzUxLTI0LjYgODYuNi01OS42IDgwLjQtODIuOUMxODguNSA2LjcgMTY3LjkgMCAxNDUuOCAwIDgwLjMgMCAwIDQzLjEgMCA5OC4yYzAgNy4xIDEuNiAxNSA0LjQgMjMuMyAxNC45IDE5LjggNjAuNSAxMS40IDExMy45LTE0LjQiIGNsYXNzPSJzdDAiLz48cGF0aCBpZD0icGF0aDgzMCIgZD0iTTExNCAxODUuMWMtMzUuOSAxNC42LTU2LjQgOS45LTY3LjguOGwtLjItLjFjMTcuNiAxNy41IDM3LjYgMjkuOSA1NS4yIDI5LjkgMzAuOCAwIDcyLjktMzcuMyA5Mi44LTk1LjItMTEuMyAyMC45LTM1LjQgNDYuNi04MCA2NC42IiBjbGFzcz0ic3QwIi8+PC9nPjxnIGlkPSJXb3JkbWFyayI+PHBhdGggaWQ9InBhdGg4MzMiIGQ9Ik0zMjcuMyA3Ni4ySDI5NFYxNzBoLTIxLjFWNzYuMmgtMzMuNlY1Ny45aDg4eiIgY2xhc3M9InN0MCIvPjxwYXRoIGlkPSJwYXRoODM1IiBkPSJNMzkwLjcgMTM1LjVoLTU5YzIuMSAxMS44IDEwLjYgMTkuNyAyMS40IDE5LjcgOC4yIDAgMTQuNy0zLjcgMTguNy05LjhsMTUuNyA5LjRjLTggMTAuNy0yMS4xIDE3LjEtMzQuNCAxNy4xLTIxLjkgMC00MS0xNy40LTQxLTQyLjRzMTguOS00Mi4yIDQwLTQyLjJjMjcuNy4xIDQxLjMgMjIuMSAzOC42IDQ4LjJtLTU4LjQtMTQuOWgzOS40Yy0yLjQtMTAuNC05LjEtMTctMTkuNS0xNy05LjkuMS0xNy4yIDYuOC0xOS45IDE3IiBjbGFzcz0ic3QwIi8+PHBhdGggaWQ9InBhdGg4MzciIGQ9Ik00MzIuNiAxNzAuMmMtMyAuNi02LjIuOC05LjEuOC0xNC4xIDAtMjAuMy02LjctMjAuMy0yMC4zVjU3LjloMTkuN1YxNDhjMCA2LjkgNC4yIDcuOCA5LjggNy4ydjE1eiIgY2xhc3M9InN0MCIvPjxwYXRoIGlkPSJwYXRoODM5IiBkPSJNNDQyLjggNjcuMmMwLTYuMiA1LjQtMTEuNCAxMS43LTExLjQgNi4xIDAgMTEuNSA1LjEgMTEuNSAxMS40cy01LjQgMTEuNC0xMS41IDExLjRjLTYuMiAwLTExLjctNS4yLTExLjctMTEuNG0xLjggMTAyLjd2LTgwaDE5Ljd2ODB6IiBjbGFzcz0ic3QwIi8+PHBhdGggaWQ9InBhdGg4NDEiIGQ9Ik01NDcgMTEzLjN2NTYuNmgtMTguNHYtOS4zYy02LjIgOC4yLTE2LjIgMTEuMi0yNC41IDExLjItMTcuMyAwLTI3LjUtMTAuOS0yNy41LTI0LjUgMC0xNS41IDE3LjQtMjguMiAzOC43LTI4LjIgNC4yIDAgOC42LjMgMTIuNiAxLjZ2LTUuM2MwLTgtNC42LTEyLjItMTQuMS0xMi4yLTguNSAwLTE2IDQuMy0yMC42IDkuOUw0NzkuMyAxMDNjNy44LTkuMSAyMS4zLTE1LjUgMzQuOS0xNS41IDIxLjMgMCAzMi44IDkuMyAzMi44IDI1LjhNNTI3LjkgMTM5di0zLjVjLTMuMi0xLjEtNi42LTEuNC0xMC43LTEuNC0xNC40IDAtMjEuOCA1LjgtMjEuOCAxMi44IDAgNS44IDUgOS40IDEyLjUgOS40IDEwIDAgMjAtNS45IDIwLTE3LjMiIGNsYXNzPSJzdDAiLz48L2c+PC9zdmc+Cg==" },
  tdc: { name: "TDC", color: "#1f3a93", website: "https://tdc.dk", admin: null, logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHhtbDpzcGFjZT0icHJlc2VydmUiIHdpZHRoPSI1MzUiIGhlaWdodD0iNDU2IiB2ZXJzaW9uPSIxLjAiIHZpZXdCb3g9Ii0wLjY0MiAtMC45MzYgNTM1IDQ1NiI+PHBhdGggZD0iTTQxLjcyOCA0NTQuODg2Yy0xNC4wMTkgMC0yNS42Mi0uNDEyLTM0LjYzOC0xMC4yMTMtOS4xMjctOS43NjQtNy42Mi0yMC40MDgtNS40MTQtMzMuMTQzTDY3LjMxNyAzOS40MDFjMi4wNDMtMTEuNTIyIDQuMTE4LTIxLjE5IDE1LjQ1MS0zMC4xMzhDOTQuMTU5LjM2OSAxMDQuODg2IDAgMTE3LjYwOCAwbDM3NC43MTcuMDM1YzEzLjk4OCAwIDI1LjY1Ni40MDQgMzQuNjc4IDEwLjE3OCA5LjA0OSA5LjgyNiA3LjYxOSAyMC40NzkgNS4zNDQgMzMuMjA1bC02NS42MTEgMzcyLjA1OGMtMi4wNDMgMTEuNTMxLTQuMTQ4IDIxLjI0NC0xNS41MjEgMzAuMTQ2LTExLjM1OSA4Ljg4Ny0yMi4wNzggOS4yNjQtMzQuNzcgOS4yNjR6IiBzdHlsZT0iZmlsbDojMjk0MjkzO2ZpbGwtcnVsZTpldmVub2RkIi8+PHBhdGggZD0iTTQ1Ny4yNzQgMjc3LjgzOWMzLjQwNi0uMjgxIDYuMDI1LjE2OCA3LjgzMiAyLjA3NCAxLjg5OCAyLjAwNCAyLjIwOSA0LjI4MSAxLjYyOSA3LjcyN2wtMS4yNTIgNy4xMzdjLS41MTQgMy4wMDYtMS40MDIgNC43MzYtMy42MDcgNi42MDktMi4yMTkgMS44NzEtNS4wNDUgMi41ODQtOC40ODIgMy4xMjktNS44MTMuODE2LTEyLjMxNiAxLjM1NC0yMi40MjQgMS4zNTQtNTAuOTM4IDAtNzUuNTMzLTM0Ljc3LTc1LjUzMy03My41OTIgMC0zOC43OTUgMjQuNTk2LTczLjU3MyA3NS41MzMtNzMuNTczIDkuNSAwIDE0Ljg3NS40NDggMTguNzkxLjk4NCAzLjEyMy40MTMgNS41NDUgMS41MzggNy4wMzkgMy4xMDMgMS45MTIgMS45MDggMi40MTIgNC40NDcgMi40MTIgNy43ODd2NC41MjdjMCAzLjQ0NS0uMjcxIDUuNzQ4LTIuMTcgNy43OTUtMS45MzggMi4wMzktNC4xNTggMi41ODQtNy4zNTIgMi4zMzhsLTEuMzU5LS4wODhjLTI2LjE2OC0xLjkxNi01MC4xOTMgMTEuNjI5LTUwLjE5MyA0Ny4wMjEgMCAyOS45OCAxOC4xMDIgNDYuNTgyIDQzLjA3NCA0Ni41ODIgNC45NjcgMCAxMC41MTgtLjM2OSAxNC4zMjYtLjc0NnptLTMyMC4wNjYgMjYuNjc2YzMuNDA2IDAgNi4xOTItLjE0MSA4Ljg0Ni0yLjQ1MyAyLjU4NC0yLjM4MSAyLjY1NC00Ljk2NSAyLjY1NC04LjAyM3YtOTkuMTMzYzAtMy4wNTkuMTQ1LTUuNjQzIDIuNzI5LTcuOTk4IDIuNTg0LTIuMzgxIDUuNDEtMi40NDMgOC43NzYtMi40NDNoMTQuMTVjMy40MDYgMCA2LjIzMS0uMTA1IDguODItMi40NTEgMi41ODQtMi4zODMgMi42ODktNC45NjcgMi42ODktOC4wMjV2LTMuNjc0YzAtMy4xMDItLjEwNS01LjY2LTIuNjg5LTcuOTk4LTIuNTg4LTIuMzgyLTUuNDE0LTIuNDk2LTguODItMi40OTZoLTkzLjkxYy0zLjM3NSAwLTYuMTkyLjExNC04LjgxNSAyLjQ5Ni0yLjYyNCAyLjMzNy0yLjY4OSA0Ljg5Ni0yLjY4OSA3Ljk5OHYzLjY3NGMwIDMuMDU5LjA2NiA1LjY0MyAyLjY4OSA4LjAyNSAyLjYyNCAyLjM0NiA1LjQ0IDIuNDUxIDguODE1IDIuNDUxaDE0LjE1YzMuMzQgMCA2LjE5Mi4wNjMgOC44MiAyLjQ0MyAyLjU4NCAyLjM1NSAyLjY4OSA0LjkzOSAyLjY4OSA3Ljk5OHY5OS4xMzNjMCAzLjA1OS4wOTcgNS42NDMgMi42ODEgOC4wMjMgMi41NTMgMi4zMTMgNS40NDkgMi40NTMgOC44MTUgMi40NTN6bTYwLjY0NS0xMDUuMzU1YzAtMy4wMjMuMDk3LTUuNjQzIDIuNzItNy45OTggMi41ODQtMi4zMzggNS40MS0yLjQ0MyA4Ljc3Ni0yLjQ0M2gxNC43YzMuMzY2IDAgNi4yMzEtLjEwNSA4Ljc4LTIuNDYxIDIuNjI0LTIuMzczIDIuNzU1LTQuOTIyIDIuNzU1LTcuOTg4di03Ljk1NWMwLTMuMTAyLjA3LTUuNjYgMi42OTQtNy45OTggMi41NDQtMi4zODIgNS40MDEtMi40OTYgOC43NzYtMi40OTZoOS4yNWM1MS4yMTggMCA3NS41NzggMzAuNzAxIDc1LjU3OCA3Mi4zNTEgMCA0MS42NDMtMjQuMzU5IDcyLjM0NC03NS41NzggNzIuMzQ0aC00Ni45NTZjLTMuMzY2IDAtNi4xOTItLjE0MS04Ljc3Ni0yLjQ1My0yLjU4OC0yLjM4MS0yLjcyLTQuOTY1LTIuNzItOC4wMjN2LTk0Ljg4eiIgc3R5bGU9ImZpbGw6I2ZmZjtmaWxsLXJ1bGU6ZXZlbm9kZCIvPjxwYXRoIGQ9Ik0yMzguNTExIDI3MC4wMDljMCAzLjA5NC4xMDEgNS42NzggMi42ODkgNy45OTggMi42MjQgMi4zODEgNS40NCAyLjQ1MSA4LjgxNSAyLjQ1MWgxLjc2N2MyNS4xMTkgMCAzOS44NDYtMTguMTA1IDM5LjgxOC00Ny4zMzguMDI3LTI5LjI2OC0xNC42OTktNDcuMzczLTM5LjgxOC00Ny4zNzNoLTEuNzY3Yy0zLjM3NSAwLTYuMTkyLjExNS04LjgxNSAyLjQ2MS0yLjU4OCAyLjM0OC0yLjY4OSA0Ljk1Ny0yLjY4OSA3Ljk5eiIgc3R5bGU9ImZpbGw6IzI5NDI5MztmaWxsLXJ1bGU6ZXZlbm9kZCIvPjwvc3ZnPgo=" },
  bell: { name: "Bell", color: "#00549a", website: "https://www.bell.ca", admin: "http://192.168.2.1", logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIyNjkuNTUzIiBoZWlnaHQ9IjE1NC40MTIiPjxwYXRoIGZpbGw9IiMwMDY3QTQiIGQ9Ik0yMDAuMjk0IDg5LjE0NWMtMS40MTUtNi44NDItNC4xMjItMTIuNDk5LTguMDI3LTE3LjY0OS04LjAwMi0xMC41NjEtMjAuOTY0LTE3LjIzNi0zOC41MDgtMTcuMjM2LTI3LjI3NCAwLTQ0LjA0MyAxOC41MjEtNDkuMDA5IDM4LjA0NC00LjQ2LTEzLjc2Ni0xNi4zOTYtMjMuMDUzLTI5LjAwNC0yNi45NzcgOS40OS02LjkxOCAxNC40NTgtMTYuODE0IDE0LjQ1OC0yOC4xMTEgMC0xMC40ODYtNC4zNjUtMjAuMDMxLTExLjY3Mi0yNi4yNDNDNjcuODEyIDEuODYgNTMuMiAwIDM1LjE5NSAwSDB2MTUxLjk3NWM5Ljk3MiAwIDIwLjIyMi0uMDQ0IDMwLjIxNCAwIDguODkuMDQxIDE3LjU3Mi0uMDEyIDI1LjY2OC0uMzM2IDI1LjYyNi0xLjAyNyA0My4xNjYtMTMuOTI2IDQ4Ljc4LTMzLjI5NiAxLjkyOCA4LjYxMiA1LjYzNiAxNS42MzMgMTAuNDc4IDIwLjk2MSA5Ljg2OCAxMC44NjIgMjQuMTc1IDE1LjEwOCAzOC41ODMgMTUuMTA4IDE3Ljc0IDAgMzAuNTY2LTUuMTQ1IDM5LjMyOC0xMy4wMjlsLTEyLjU0MS0xNC43NGMtNi4zMTEgNC43NTgtMTQuNDIyIDcuNTYzLTIzLjUzMSA3LjU2My0xNy44NjUtLjA1Ni0yNS43NDMtMTEuMzYtMjYuNDQ5LTIyLjIyOWg2OS43NjN2MzkuOTk4aDI2LjEzMVYuNzU5aC0yNi4xMzF2ODguMzg2ek0yNi44NTEgMjAuNTMybDcuMjYxLS4wMDRjNy4wMTIgMCAxMi41NS43NTQgMTYuNTM4IDIuMzAyIDcuODc0IDMuMDU1IDExLjYxNyA5LjMxNiAxMS42MTcgMTcuMTM3LjAwOSA2LjYxMy0yLjUyMSAxNy4wMDUtMTYuNDMyIDE5Ljg0Ni0yLjMyNy40NzUtNS42NzkuNzM4LTEwLjQxNS43MzhoLTguNTY5em0yOS41NDEgMTA5LjJjLTMuMjcxLjU4OC03LjI3MS43MTktMTAuNTIuNzE5SDI2Ljg0OWwuMDAxLTQ5LjU4aDE3LjAyMWM1LjM3MiAwIDExLjQ1MS42MDQgMTQuOTM0IDEuNTE2IDExLjk0MSAzLjEzMyAxOC44MDEgMTEuNjk1IDE4LjgwMSAyMy4wMzMgMCAxMS43NC02LjMxNyAyMS42MjgtMjEuMjE0IDI0LjMxMm03NC42MTktMzYuNjVjMi4zMDMtMTEuMDcgMTAuNDg2LTE5LjAzOCAyMi41NDYtMTkuMDM4IDEyLjA3MyAwIDIwLjEwNCA3LjEzOSAyMi4xODUgMTkuMDM4ek0yNDMuODY4Ljc1OWgyNS42ODZ2MTUxLjIxNWgtMjUuNjg2eiIvPjwvc3ZnPgo=" },
  optus: { name: "Optus", color: "#008a8a", website: "https://www.optus.com.au", admin: null, logo: "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxMzIuMzU1IiBoZWlnaHQ9IjI3LjE3NiIgdmlld0JveD0iMCAwIDM1LjAxOSA3LjE5Ij48ZGVmcz48Y2xpcFBhdGggaWQ9ImIiIGNsaXBQYXRoVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNNDIuNTIgMjcuNTA4aDk4LjUxN3YxOS42MzNINDIuNTJaIi8+PC9jbGlwUGF0aD48Y2xpcFBhdGggaWQ9ImEiIGNsaXBQYXRoVW5pdHM9InVzZXJTcGFjZU9uVXNlIj48cGF0aCBkPSJNNDIuNTIgMjcuNTA4aDk4LjUxN3YxOS42MzNINDIuNTJaIi8+PC9jbGlwUGF0aD48L2RlZnM+PGcgY2xpcC1wYXRoPSJ1cmwoI2EpIiB0cmFuc2Zvcm09Im1hdHJpeCguMzUyNzggMCAwIC0uMzUyNzggLTE0Ljg2OCAxNi43NjMpIj48cGF0aCBkPSJNMCAwYzAtMi41OTItMS42MTEtMy44MjYtMy45MjctMy44MjZTLTcuNzUyLTIuNTkyLTcuNzUyIDB2MTAuMzQ1YzAgLjQ1My0uMDc2LjY4LS41NTQuODMxLS4zNzguMTI2LTEuMDA3LjIyNi0xLjgzOC4yMjYtLjgzIDAtMS40Ni0uMS0xLjgzNy0uMjI2LS40NzgtLjE1MS0uNTU0LS4zNzgtLjU1NC0uODMxVi0uMTUxYzAtNS4xODUgMy4yNDctOC4wMDQgOC42MDgtOC4wMDQgNS4zODcgMCA4LjY1OSAyLjgxOSA4LjY1OSA4LjAwNHYxMC40OTZjMCAuNDUzLS4wNzYuNjgtLjU1NC44MzEtLjM3Ny4xMjYtLjk4MS4yMjYtMS44MTIuMjI2cy0xLjQzNS0uMS0xLjgxMi0uMjI2Qy4wNzYgMTEuMDI1IDAgMTAuNzk4IDAgMTAuMzQ1WiIgc3R5bGU9ImZpbGw6IzNjYTZhZDtmaWxsLW9wYWNpdHk6MTtmaWxsLXJ1bGU6bm9uemVybztzdHJva2U6bm9uZSIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMTE2LjM0NCAzNS42NjQpIi8+PHBhdGggZD0iTTAgMGMuODMxIDAgMS40Ni4xMDEgMS44MzcuMjI3LjQ3OS4xNTEuNTU0LjM3Ny41NTQuODN2MTMuODY5aDQuOTg0Yy40NzggMCAuNjU0LjE3Ni43OC41NTQuMTAxLjMwMi4yMDIuODU2LjIwMiAxLjU2cy0uMTAxIDEuMjU5LS4yMDIgMS41NjFjLS4xMjYuMzc3LS4zMDIuNTU0LS43OC41NTRoLTE0Ljc1Yy0uNDc4IDAtLjY1NC0uMTc3LS43OC0uNTU0LS4xMDEtLjMwMi0uMjAyLS44NTYtLjIwMi0xLjU2MSAwLS43MDQuMTAxLTEuMjU4LjIwMi0xLjU2LjEyNi0uMzc4LjMwMi0uNTU0Ljc4LS41NTRoNC45ODRWMS4wNTdjMC0uNDUzLjA3NS0uNjc5LjU1NC0uODNDLTEuNDYuMTAxLS44MzEgMCAwIDAiIHN0eWxlPSJmaWxsOiMzY2E2YWQ7ZmlsbC1vcGFjaXR5OjE7ZmlsbC1ydWxlOm5vbnplcm87c3Ryb2tlOm5vbmUiIHRyYW5zZm9ybT0idHJhbnNsYXRlKDkyLjcxIDI3LjYxKSIvPjxwYXRoIGQ9Ik0wIDBjLTMuMTcxIDAtNS40MzcgMi4yNC01LjQzNyA1LjQ4N1MtMy4xNzEgMTAuOTc0IDAgMTAuOTc0czUuNDM3LTIuMjQgNS40MzctNS40ODdTMy4xNzIgMCAwIDBtMCAxNS4zMDRjLTYuMTE2IDAtMTAuNDIxLTQuMTU0LTEwLjQyMS05LjgxN1MtNi4xMTYtNC4zMjkgMC00LjMyOSAxMC40MjEtLjE3NiAxMC40MjEgNS40ODcgNi4xMTYgMTUuMzA0IDAgMTUuMzA0IiBzdHlsZT0iZmlsbDojM2NhNmFkO2ZpbGwtb3BhY2l0eToxO2ZpbGwtcnVsZTpub256ZXJvO3N0cm9rZTpub25lIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSg1Mi45NCAzMS44MzgpIi8+PHBhdGggZD0iTTAgMGgtMy42NXY1LjE4NUgwYzEuNzExIDAgMi43OTQtLjg4MSAyLjc5NC0yLjU5M0MyLjc5NC45MzEgMS43MTEgMCAwIDBtLjA3NiA5LjI2M2gtNy44NzljLS4zNzcgMC0uNjI5LS4yMjctLjYyOS0uNjNWLTguODM1YzAtLjQ1My4wNzUtLjY3OS41NTQtLjgzLjM3Ny0uMTI2IDEuMDA3LS4yMjcgMS44MzctLjIyN3MxLjQ2LjEwMSAxLjgzNy4yMjdjLjQ3OS4xNTEuNTU0LjM3Ny41NTQuODN2NC44MzNILjEyNmM0LjkwOCAwIDcuNTI2IDIuNjY4IDcuNTI2IDYuNTk0IDAgNC4wMjgtMi42MTggNi42NzEtNy41NzYgNi42NzEiIHN0eWxlPSJmaWxsOiMzY2E2YWQ7ZmlsbC1vcGFjaXR5OjE7ZmlsbC1ydWxlOm5vbnplcm87c3Ryb2tlOm5vbmUiIHRyYW5zZm9ybT0idHJhbnNsYXRlKDc1LjA2NSAzNy41MDEpIi8+PHBhdGggZD0iTTAgMGMyLjQ0Mi0xLjUxIDUuNjEzLTIuMjQgOC40MzItMi4yNCA0LjkzNCAwIDguNDMyIDIuNDQxIDguNDMyIDYuNDk0IDAgMy4wOTYtMi4yNCA0LjcwNy02LjQxOCA1LjQzNmwtLjg1Ni4xNTJjLTMuMTk3LjU1My00LjA1My45NTYtNC4wNTMgMS44MzcgMCAxLjAzMiAxLjE4MyAxLjYxMSAzLjIyMiAxLjYxMSAxLjYzNiAwIDMuMjIyLS4zNTMgNC44ODMtMS4xMDguNDAzLS4xNzYuNjU1LS4yMDEuOTU3LjEwMS41MDMuNTAzIDEuMjMzIDEuNzg3IDEuNDg1IDIuNjkzLjEyNi40NTMtLjAyNS43My0uMzc4LjkwNi0yLjAxMyAxLjAwNy00LjUwNSAxLjUxMS03LjAyMiAxLjUxMS01LjA4NSAwLTguMjA2LTIuMjY2LTguMjgxLTYuMDE2LS4wNzYtMy4zNDggMi4yMTUtNS4wMzQgNi4yOTItNS42NjNsLjk4Mi0uMTUxYzMuMDk2LS40NzkgMy45NzctLjg1NiAzLjk3Ny0xLjgzOCAwLTEuMTMzLTEuMjA4LTEuODM3LTMuMzQ4LTEuODM3LTEuOTYzIDAtMy45NTEuNjU0LTYuMjQyIDEuODYyLS40MjguMjI3LS42MjkuMjAyLS45NTYtLjEyNkMuNjA0IDMuMTIxLS4xMDEgMS44MTItLjM1My45MDYtLjQ3OC40NTMtLjMyNy4yMDEgMCAwIiBzdHlsZT0iZmlsbDojM2NhNmFkO2ZpbGwtb3BhY2l0eToxO2ZpbGwtcnVsZTpub256ZXJvO3N0cm9rZTpub25lIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxMjQuMTcyIDI5Ljc0OSkiLz48L2c+PGcgY2xpcC1wYXRoPSJ1cmwoI2IpIiB0cmFuc2Zvcm09Im1hdHJpeCguMzUyNzggMCAwIC0uMzUyNzggLTE0Ljg2OCAxNi43NjMpIj48cGF0aCBkPSJNMCAwYzAtMi41OTItMS42MTEtMy44MjYtMy45MjctMy44MjZTLTcuNzUyLTIuNTkyLTcuNzUyIDB2MTAuMzQ1YzAgLjQ1My0uMDc2LjY4LS41NTQuODMxLS4zNzguMTI2LTEuMDA3LjIyNi0xLjgzOC4yMjYtLjgzIDAtMS40Ni0uMS0xLjgzNy0uMjI2LS40NzgtLjE1MS0uNTU0LS4zNzgtLjU1NC0uODMxVi0uMTUxYzAtNS4xODUgMy4yNDctOC4wMDQgOC42MDgtOC4wMDQgNS4zODcgMCA4LjY1OSAyLjgxOSA4LjY1OSA4LjAwNHYxMC40OTZjMCAuNDUzLS4wNzYuNjgtLjU1NC44MzEtLjM3Ny4xMjYtLjk4MS4yMjYtMS44MTIuMjI2cy0xLjQzNS0uMS0xLjgxMi0uMjI2Qy4wNzYgMTEuMDI1IDAgMTAuNzk4IDAgMTAuMzQ1WiIgc3R5bGU9ImZpbGw6IzNjYTZhZDtmaWxsLW9wYWNpdHk6MTtmaWxsLXJ1bGU6bm9uemVybztzdHJva2U6bm9uZSIgdHJhbnNmb3JtPSJ0cmFuc2xhdGUoMTE2LjM0NCAzNS42NjQpIi8+PHBhdGggZD0iTTAgMGMuODMxIDAgMS40Ni4xMDEgMS44MzcuMjI3LjQ3OS4xNTEuNTU0LjM3Ny41NTQuODN2MTMuODY5aDQuOTg0Yy40NzggMCAuNjU0LjE3Ni43OC41NTQuMTAxLjMwMi4yMDIuODU2LjIwMiAxLjU2cy0uMTAxIDEuMjU5LS4yMDIgMS41NjFjLS4xMjYuMzc3LS4zMDIuNTU0LS43OC41NTRoLTE0Ljc1Yy0uNDc4IDAtLjY1NC0uMTc3LS43OC0uNTU0LS4xMDEtLjMwMi0uMjAyLS44NTYtLjIwMi0xLjU2MSAwLS43MDQuMTAxLTEuMjU4LjIwMi0xLjU2LjEyNi0uMzc4LjMwMi0uNTU0Ljc4LS41NTRoNC45ODRWMS4wNTdjMC0uNDUzLjA3NS0uNjc5LjU1NC0uODNDLTEuNDYuMTAxLS44MzEgMCAwIDAiIHN0eWxlPSJmaWxsOiMzY2E2YWQ7ZmlsbC1vcGFjaXR5OjE7ZmlsbC1ydWxlOm5vbnplcm87c3Ryb2tlOm5vbmUiIHRyYW5zZm9ybT0idHJhbnNsYXRlKDkyLjcxIDI3LjYxKSIvPjxwYXRoIGQ9Ik0wIDBjLTMuMTcxIDAtNS40MzcgMi4yNC01LjQzNyA1LjQ4N1MtMy4xNzEgMTAuOTc0IDAgMTAuOTc0czUuNDM3LTIuMjQgNS40MzctNS40ODdTMy4xNzIgMCAwIDBtMCAxNS4zMDRjLTYuMTE2IDAtMTAuNDIxLTQuMTU0LTEwLjQyMS05LjgxN1MtNi4xMTYtNC4zMjkgMC00LjMyOSAxMC40MjEtLjE3NiAxMC40MjEgNS40ODcgNi4xMTYgMTUuMzA0IDAgMTUuMzA0IiBzdHlsZT0iZmlsbDojM2NhNmFkO2ZpbGwtb3BhY2l0eToxO2ZpbGwtcnVsZTpub256ZXJvO3N0cm9rZTpub25lIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSg1Mi45NCAzMS44MzgpIi8+PHBhdGggZD0iTTAgMGgtMy42NXY1LjE4NUgwYzEuNzExIDAgMi43OTQtLjg4MSAyLjc5NC0yLjU5M0MyLjc5NC45MzEgMS43MTEgMCAwIDBtLjA3NiA5LjI2M2gtNy44NzljLS4zNzcgMC0uNjI5LS4yMjctLjYyOS0uNjNWLTguODM1YzAtLjQ1My4wNzUtLjY3OS41NTQtLjgzLjM3Ny0uMTI2IDEuMDA3LS4yMjcgMS44MzctLjIyN3MxLjQ2LjEwMSAxLjgzNy4yMjdjLjQ3OS4xNTEuNTU0LjM3Ny41NTQuODN2NC44MzNILjEyNmM0LjkwOCAwIDcuNTI2IDIuNjY4IDcuNTI2IDYuNTk0IDAgNC4wMjgtMi42MTggNi42NzEtNy41NzYgNi42NzEiIHN0eWxlPSJmaWxsOiMzY2E2YWQ7ZmlsbC1vcGFjaXR5OjE7ZmlsbC1ydWxlOm5vbnplcm87c3Ryb2tlOm5vbmUiIHRyYW5zZm9ybT0idHJhbnNsYXRlKDc1LjA2NSAzNy41MDEpIi8+PHBhdGggZD0iTTAgMGMyLjQ0Mi0xLjUxIDUuNjEzLTIuMjQgOC40MzItMi4yNCA0LjkzNCAwIDguNDMyIDIuNDQxIDguNDMyIDYuNDk0IDAgMy4wOTYtMi4yNCA0LjcwNy02LjQxOCA1LjQzNmwtLjg1Ni4xNTJjLTMuMTk3LjU1My00LjA1My45NTYtNC4wNTMgMS44MzcgMCAxLjAzMiAxLjE4MyAxLjYxMSAzLjIyMiAxLjYxMSAxLjYzNiAwIDMuMjIyLS4zNTMgNC44ODMtMS4xMDguNDAzLS4xNzYuNjU1LS4yMDEuOTU3LjEwMS41MDMuNTAzIDEuMjMzIDEuNzg3IDEuNDg1IDIuNjkzLjEyNi40NTMtLjAyNS43My0uMzc4LjkwNi0yLjAxMyAxLjAwNy00LjUwNSAxLjUxMS03LjAyMiAxLjUxMS01LjA4NSAwLTguMjA2LTIuMjY2LTguMjgxLTYuMDE2LS4wNzYtMy4zNDggMi4yMTUtNS4wMzQgNi4yOTItNS42NjNsLjk4Mi0uMTUxYzMuMDk2LS40NzkgMy45NzctLjg1NiAzLjk3Ny0xLjgzOCAwLTEuMTMzLTEuMjA4LTEuODM3LTMuMzQ4LTEuODM3LTEuOTYzIDAtMy45NTEuNjU0LTYuMjQyIDEuODYyLS40MjguMjI3LS42MjkuMjAyLS45NTYtLjEyNkMuNjA0IDMuMTIxLS4xMDEgMS44MTItLjM1My45MDYtLjQ3OC40NTMtLjMyNy4yMDEgMCAwIiBzdHlsZT0iZmlsbDojM2NhNmFkO2ZpbGwtb3BhY2l0eToxO2ZpbGwtcnVsZTpub256ZXJvO3N0cm9rZTpub25lIiB0cmFuc2Zvcm09InRyYW5zbGF0ZSgxMjQuMTcyIDI5Ljc0OSkiLz48L2c+PC9zdmc+Cg==" },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const lang = (hass, config) => {
  const l = (config?.language) || (hass && (hass.locale?.language || hass.language)) || "en";
  return STRINGS[l] ? l : STRINGS[l.split("-")[0]] ? l.split("-")[0] : "en";
};

const t = (hass, config, key) => STRINGS[lang(hass, config)][key] ?? STRINGS.en[key] ?? key;

/** Text agreeing with the count n: the `key_one/_few/_many` variant picked by Intl.PluralRules when the
 *  language defines it, else the plain key (which serves as the `_other` form). */
const tn = (hass, config, key, n) => {
  const l = lang(hass, config);
  let form = "other";
  try {
    // The Portuguese texts are European Portuguese: 0 takes the plural there (pt alone means pt-BR to Intl).
    form = new Intl.PluralRules(l === "pt" ? "pt-PT" : l).select(n);
  } catch (_) {}
  return STRINGS[l][`${key}_${form}`] ?? t(hass, config, key);
};

const num = (s) => {
  if (!s) return null;
  const v = parseFloat(s.state);
  return Number.isFinite(v) ? v : null;
};

/** True when Home Assistant has no value for the entity (unavailable, e.g. while the box restarts, or unknown):
 *  the card then shows it as unavailable, never as a real state (Wi-Fi off, 0 missed calls, offline, RAID OK). */
const noValue = (s) => !s || s.state === "unavailable" || s.state === "unknown";

/** Number of missed calls from the missed-calls entity, or null while it has no value. A counting sensor (Freebox)
 *  gives it as its state; a binary sensor listing the missed calls (Livebox `callmissed`) as the length of its
 *  `missed_calls` attribute (0 when off); the Livebox `callers` total only through its `callers` list, keeping the
 *  calls whose status is "missed". */
const missedCount = (s) => {
  if (noValue(s)) return null;
  const a = s.attributes || {};
  if (Array.isArray(a.missed_calls)) return a.missed_calls.length;
  if (s.entity_id?.startsWith("binary_sensor.")) return s.state === "on" ? null : 0;
  if (Array.isArray(a.callers)) return a.callers.filter((c) => c?.status === "missed").length;
  return num(s);
};

const RATE_FACTORS = {
  "b/s": 1, "bit/s": 1 / 8, "kbit/s": 125, "mbit/s": 125e3, "gbit/s": 125e6,
  "kb/s": 1e3, "mb/s": 1e6, "gb/s": 1e9, "kib/s": 1024, "mib/s": 1024 ** 2, "gib/s": 1024 ** 3,
};

/** Data rate of a sensor in bytes per second, whatever the unit chosen in Home Assistant. */
const toBps = (s) => {
  const v = num(s);
  if (v === null) return null;
  const unit = String(s.attributes.unit_of_measurement || "kB/s").toLowerCase();
  return v * (RATE_FACTORS[unit] ?? 1e3);
};

/** Locale for numbers: the card's language, refined by Home Assistant's own locale when they agree ("fr-CA"). The
 *  Portuguese texts are European Portuguese (pt alone means pt-BR to Intl). */
const numLang = (hass, config) => {
  const l = lang(hass, config);
  const ha = hass && (hass.locale?.language || hass.language);
  const loc = ha && ha.split("-")[0] === l ? ha : l;
  return loc === "pt" ? "pt-PT" : loc;
};

/** Rate with the language's units and decimal separator ("1,5 Mo/s" in French). */
const fmtRate = (bps, hass, config) => {
  if (bps === null || bps === undefined) return "—";
  const bits = config.rate_unit === "bits";
  const units = RATE_UNITS[lang(hass, config)][bits ? "bits" : "bytes"];
  let v = bits ? bps * 8 : bps;
  let i = 0;
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000;
    i++;
  }
  const d = v >= 100 || i === 0 ? 0 : 1;
  const n = new Intl.NumberFormat(numLang(hass, config), { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: false }).format(v);
  return `${n} ${units[i]}`;
};

const fmtUptime = (sec, hass, config) => {
  if (sec === null) return "—";
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d} ${t(hass, config, "days")} ${h} ${t(hass, config, "hours")}`;
  if (h > 0) return `${h} ${t(hass, config, "hours")} ${m} ${t(hass, config, "minutes")}`;
  return `${m} ${t(hass, config, "minutes")}`;
};

/** Offset of a time zone from UTC at a given instant, in minutes ("Europe/Paris" in summer -> 120).
 *  Cached per (time zone, minute): building an Intl.DateTimeFormat on every render is needless work. */
const _tzCache = new Map();
const tzOffset = (timeZone, ms) => {
  const key = `${timeZone}|${Math.floor(ms / 60000)}`;
  let off = _tzCache.get(key);
  if (off !== undefined) return off;
  const name = new Intl.DateTimeFormat("en-US", { timeZone, timeZoneName: "longOffset" })
    .formatToParts(new Date(ms))
    .find((p) => p.type === "timeZoneName")?.value;
  const m = /GMT([+-])(\d{1,2})(?::?(\d{2}))?/.exec(name || "");
  off = m ? (m[1] === "-" ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3] || 0)) : 0;
  if (_tzCache.size > 64) _tzCache.clear();
  _tzCache.set(key, off);
  return off;
};

/**
 * Parse a date. The Freebox integration exposes a naive datetime (no UTC offset), built with
 * datetime.fromtimestamp(), so in the system time zone of the Home Assistant process (its TZ variable),
 * which Home Assistant does not set itself. It is read in timeZone (hass.config.time_zone), not in the
 * browser's: both match on Home Assistant OS and Supervised, where the Supervisor passes TZ, but not in
 * a container started without TZ (see the README).
 */
const parseDate = (raw, timeZone) => {
  const str = String(raw).trim().replace(" ", "T");
  const naive = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(str);
  if (!naive || !timeZone) return Date.parse(str);
  const asUtc = Date.parse(`${str}Z`);
  if (!Number.isFinite(asUtc)) return Number.NaN;
  try {
    // Second pass: the offset of the resulting instant, right around daylight saving time changes.
    const first = asUtc - tzOffset(timeZone, asUtc) * 60e3;
    return asUtc - tzOffset(timeZone, first) * 60e3;
  } catch {
    return Date.parse(str);
  }
};

/** Seconds since the box started, from an uptime sensor: a boot date (device_class uptime / timestamp), or a duration
 *  (Huawei LTE: seconds, or the sensor's own time unit); null while it has no value. */
const bootSec = (s) => {
  if (noValue(s)) return null;
  const unit = String(s.attributes?.unit_of_measurement || "").toLowerCase();
  const v = Number(s.state);
  if (unit && Number.isFinite(v)) return Math.max(0, v * ({ ms: 1e-3, s: 1, min: 60, h: 3600, d: 86400 }[unit] ?? 1));
  const ms = Date.parse(s.state);
  return Number.isFinite(ms) ? Math.max(0, (Date.now() - ms) / 1000) : null;
};

/** Seconds since the boot date exposed by the router device tracker ("uptime" attribute). */
const uptimeSec = (tracker, timeZone) => {
  const raw = tracker?.attributes?.uptime;
  if (!raw) return null;
  const ms = parseDate(raw, timeZone);
  return Number.isFinite(ms) ? Math.max(0, (Date.now() - ms) / 1000) : null;
};

/**
 * Temperature sensor value: `raw` in the sensor's own unit (Home Assistant converts temperature sensors to the
 * user's unit system), `c` the same value in °C for the thresholds and the gauge, `unit` the unit to display.
 */
const temperature = (s) => {
  const raw = num(s);
  const unit = s?.attributes?.unit_of_measurement || "°C";
  if (raw === null) return { raw, c: null, unit };
  const u = unit.replace(/^°/, "").toUpperCase();
  const c = u === "F" ? ((raw - 32) * 5) / 9 : u === "K" ? raw - 273.15 : raw;
  return { raw, c, unit };
};

const level = (v, warn, crit) => (v === null ? "" : v >= crit ? "crit" : v >= warn ? "warn" : "ok");

// Default warning / critical thresholds: temperatures in °C, disk in % used. Each can be set in the card options
// (`temp_warning`, `temp_critical`, `disk_warning`, `disk_critical`), named as on the system-monitor card.
const THRESHOLDS = { temp_warning: 75, temp_critical: 90, disk_warning: 80, disk_critical: 90 };

// Options renamed in 2.8.0 (`storage_*` -> `disk_*`), still read under their old name; the new name wins when both are set.
const LEGACY_OPTIONS = { storage_warning: "disk_warning", storage_critical: "disk_critical" };
const normalizeConfig = (config) => {
  const out = { ...config };
  for (const [old, name] of Object.entries(LEGACY_OPTIONS)) {
    if (old in out) {
      if (out[name] === undefined) out[name] = out[old];
      delete out[old];
    }
  }
  return out;
};

/** A threshold option as a number, or its default when unset or not a number. */
const threshold = (config, key) => {
  const v = config?.[key];
  const n = v === "" || v === null || v === undefined ? Number.NaN : Number(v);
  return Number.isFinite(n) ? n : THRESHOLDS[key];
};

// Header icon of the kind of connection (fibre, xDSL, 4G / 5G, satellite, DOCSIS cable, else a generic box): a box body with what feeds it.
const BOX_BODY = '<rect x="3" y="12" width="18" height="8" rx="2"/><circle class="led" cx="7" cy="16" r="1.1"/><circle class="led" cx="10.5" cy="16" r="1.1"/>';
const LINE_ICONS = {
  box: '<path class="ln" d="M7 12V5M17 12V5"/>',
  fibre: '<circle cx="12" cy="6" r="2"/><path class="ln" d="M12 12V8.5M8 6H6M18 6h-2M9.2 3.2 8 2M14.8 3.2 16 2"/>',
  dsl: '<path class="ln" d="M12 12v-1.5l-2.5-1.8 5-2-5-2 2.5-1.7V1.5"/>',
  mobile: '<path class="ln" d="M12 12V6.5M8.6 5.6a4.8 4.8 0 0 1 6.8 0M6.2 3.2a8.2 8.2 0 0 1 11.6 0"/>',
  satellite: '<path class="ln" d="M12 12V8M7.5 3.5l9 4.5M9 2.6a5 5 0 0 0 6.4 7.6"/><circle cx="17.5" cy="3.5" r="1.3"/>',
  cable: '<path class="ln" d="M12 12V7.5a3.5 3.5 0 0 1 3.5-3.5H19"/><circle cx="20" cy="4" r="1.5"/>',
};
const lineOf = (type, model) => {
  const t = `${type || ""} ${model || ""}`.toLowerCase();
  return /ftth|fib|pon\b|ont\b|sfp\b/.test(t)
    ? "fibre"
    : /dsl/.test(t)
      ? "dsl"
      : /\b(4g|5g|lte|mobile|cell|internet.?key)/.test(t)
        ? "mobile"
        : /satellite|starlink/.test(t)
          ? "satellite"
          : /docsis|cable|coax/.test(t)
            ? "cable"
            : "box";
};
const lineIcon = (kind) => `<svg class="icon type" viewBox="0 0 24 24" aria-hidden="true">${BOX_BODY}${LINE_ICONS[kind]}</svg>`;
const svgIcon = (path, cls = "") => `<svg class="icon ${cls}" viewBox="0 0 24 24"><path d="${path}"/></svg>`;

// Same values, compared by identity: used to skip a render when nothing the card shows has changed.
const sameSig = (a, b) => !!a && !!b && a.length === b.length && a.every((v, i) => v === b[i]);

// Patch the shadow DOM in place from the new HTML: nodes whose tag is unchanged are kept, so keyboard
// focus, hover, embedded pictures and CSS transitions survive an update, and only the changed text and
// attributes are written. Rows of a list carry a data-key (their entity or row id) and are matched by it,
// wherever they moved, so a focused row keeps its own data when the list is reordered (a node matched by
// position would be rewritten with the row taking its place, and Enter would act on that row). Nodes
// without a data-key are matched by position.
const patchAttrs = (cur, next) => {
  for (const { name } of [...cur.attributes]) if (!next.hasAttribute(name)) cur.removeAttribute(name);
  for (const { name, value } of next.attributes) if (cur.getAttribute(name) !== value) cur.setAttribute(name, value);
};
const keyOf = (n) => (n.nodeType === 1 ? n.getAttribute("data-key") : null);
const sameNode = (a, b) => !!a && a.nodeType === b.nodeType && a.nodeName === b.nodeName;
// Moves a kept node. moveBefore (where supported) keeps its focus; insertBefore drops it, which is safe:
// Enter then does nothing rather than act on another row.
const place = (parent, node, ref) => {
  if (node === ref) return;
  try {
    if (parent.moveBefore && node.parentNode === parent) return parent.moveBefore(node, ref);
  } catch (_e) {
    /* fall back to insertBefore */
  }
  parent.insertBefore(node, ref);
};
const patchChildren = (cur, next) => {
  const old = [...cur.childNodes];
  const fresh = [...next.childNodes];
  const byKey = new Map();
  for (const o of old) {
    const k = keyOf(o);
    if (k !== null && !byKey.has(k)) byKey.set(k, o);
  }
  const used = new Set();
  fresh.forEach((n, i) => {
    const k = keyOf(n);
    let o = k !== null ? byKey.get(k) : old[i];
    if (!sameNode(o, n) || used.has(o) || (k === null && keyOf(o) !== null)) o = null;
    const ref = cur.childNodes[i] ?? null;
    if (!o) {
      cur.insertBefore(n, ref);
      return;
    }
    used.add(o);
    place(cur, o, ref);
    if (n.nodeType === 1) {
      patchAttrs(o, n);
      patchChildren(o, n);
    } else if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue;
  });
  while (cur.childNodes.length > fresh.length) cur.removeChild(cur.lastChild);
};
const morph = (root, html) => {
  const tpl = document.createElement("template");
  tpl.innerHTML = html;
  patchChildren(root, tpl.content);
};

// After the confirmation popup closes, clicks on the card are ignored for this long: the second click of a double
// click on its button would otherwise land on what lies under it.
const CONFIRM_GUARD_MS = 400;

// A click inside a dialog (more-info opened from the card, say) is not a click outside the card.
const inDialog = (path) => path.some((n) => ["ha-more-info-dialog", "ha-dialog", "dialog"].includes(n.localName));

const fireMoreInfo = (node, entityId) => {
  if (!entityId) return;
  node.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
};

// ---------------------------------------------------------------------------
// Entity discovery
// ---------------------------------------------------------------------------

const _cache = new WeakMap();
const _entries = new WeakMap();

const deviceName = (dev) => dev && (dev.name_by_user || dev.name);

/** Friendly name of an entity without its device name ("Freebox v9 (r1) Température CPU 0" -> "Température CPU 0").
 *  The literal "Freebox" prefix covers the legacy Freebox integration, whose entities carry it without a device name. */
const shortName = (hass, id, dev) => {
  const name = hass.states[id]?.attributes?.friendly_name || id.split(".")[1];
  for (const prefix of [dev?.name_by_user, dev?.name, "Freebox"]) {
    if (prefix && name.startsWith(`${prefix} `)) return name.slice(prefix.length + 1);
  }
  return name;
};

/** Without the device registry: keep the end of the name from its first temperature / fan word. */
const tail = (hass, id) => {
  const name = shortName(hass, id);
  return name.match(/(temp[ée]rature|temp\.|ventilateur|fan)\b.*$/i)?.[0] || name;
};

/** Registry entries of every supported operator, or [] when the registry is not exposed. */
let _withState; // last registry() result, keyed by the identity of hass.entities and hass.states
const registry = (hass) => {
  if (!hass.entities) return [];
  // The scan of the whole registry is cached on hass.entities, replaced only when the registry changes.
  let all = _entries.get(hass.entities);
  if (!all) {
    all = Object.values(hass.entities).filter((e) => OPERATORS[e.platform] && !e.hidden);
    _entries.set(hass.entities, all);
  }
  // registry() is called several times per discover() pass (listBoxes, legacyBoxes, opOfDevice):
  // reuse the filtered list while hass.entities and hass.states are the same objects.
  if (_withState && _withState.entities === hass.entities && _withState.states === hass.states) return _withState.list;
  const list = all.filter((e) => hass.states[e.entity_id]);
  _withState = { entities: hass.entities, states: hass.states, list };
  return list;
};

/** True when the entity's translation key matches the operator's alternate pattern for a slot: a rate slot (Livebox
 *  fibre, a sensor) or the Wi-Fi (the FRITZ!Box main Wi-Fi switches, one per band). */
const isAlt = (op, e, slot) =>
  !!(op.alt?.[slot] && (!/^rate_/.test(slot) || e.entity_id.startsWith("sensor.")) && op.alt[slot].test(e.translation_key || ""));
/** True when the entity is the WAN interface's rate for a slot under a translation key shared by every interface
 *  (Livebox 3.0.0 `interface_rate_rx`): the interface is read from the entity id (see `altIface`). */
const isIfaceRate = (op, e, slot) =>
  !!(op.altIface?.keys[slot] && e.translation_key === op.altIface.keys[slot] && e.entity_id.startsWith("sensor.") &&
    op.altIface.re.test(e.entity_id.slice(e.entity_id.indexOf(".") + 1)));
const isAltRate = (op, e, slot) => isAlt(op, e, slot) || isIfaceRate(op, e, slot);

// Integrations whose keys the card does not know (`guess`): rate sensors told apart by their translation key or id.
const GUESS_DOWN = /down|rx\b|_rx|receiv/i;
const GUESS_UP = /(^|[^a-z])up(load|link|_|$)|tx\b|_tx|sent|send/i;
/** "down" / "up" for a data-rate sensor of a `guess` operator, by its translation key or entity id, else null. */
const guessRate = (hass, e) => {
  if (!e.entity_id.startsWith("sensor.") || hass.states[e.entity_id]?.attributes?.device_class !== "data_rate") return null;
  const name = `${e.translation_key || ""} ${e.entity_id}`;
  return GUESS_DOWN.test(name) ? "down" : GUESS_UP.test(name) ? "up" : null;
};

/** True when an entity is the operator's "download rate" sensor (by translation key, an alternate key pattern, or
 *  entity id for a legacy one), or its downstream line sync rate for an operator without throughput sensors (SFR Box). */
const isRateDown = (op, e) =>
  (op.keys.rate_down && e.translation_key === op.keys.rate_down) ||
  (!e.translation_key && !!op.ids?.rate_down?.test(e.entity_id)) ||
  (op.keys.sync_down && e.translation_key === op.keys.sync_down) ||
  isAltRate(op, e, "rate_down") ||
  (op.legacy?.rate_down?.test(e.entity_id));

/** Slot of a box entity without translation key matched by the operator's entity-id suffixes (hass-bbox2), or undefined. */
const idSlot = (op, id) => op.ids && Object.keys(op.ids).find((slot) => op.ids[slot].test(id));

// Entity-id slug of a name, as Home Assistant builds it: accents stripped, lower case, any other run of characters "_".
const idSlug = (name) =>
  String(name || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

/** True when an entity is the modem status sensor of an operator whose entities have no translation key (Cable Modem
 *  Monitor): `sensor.<device name>_status`, the id Home Assistant gives its "Status" entity, which holds whatever the
 *  state (unavailable included); else, for a renamed entity, its `statusAttr` attribute (`docsis_status`), which only an
 *  available sensor carries. */
const isStatus = (hass, op, e) => {
  if (!op.statusAttr || e.translation_key || !e.entity_id.startsWith("sensor.")) return false;
  const dev = idSlug(hass.devices?.[e.device_id]?.name);
  if (dev && e.entity_id === `sensor.${dev}_status`) return true;
  return hass.states[e.entity_id]?.attributes?.[op.statusAttr] !== undefined;
};

/** True when an entity marks the box device: its download rate (see isRateDown), else one of the operator's own box
 *  entities (`anchorKeys`: the Livebox WAN status and restart button; the status sensor, see isStatus; with `anchorIds`,
 *  an entity its `ids` name, Cable Modem Monitor's last boot time and restart button), else, for an integration whose
 *  box has no rate sensor, its restart button (Sagemcom F@st), or a guessed download rate (ZTE Hyperbox). */
const isAnchor = (hass, op, e) =>
  isRateDown(op, e) ||
  isStatus(hass, op, e) ||
  (op.anchorIds && !e.translation_key && !!idSlot(op, e.entity_id)) ||
  (!!e.translation_key && !!op.anchorKeys?.includes(e.translation_key)) ||
  (op.anchorRestart && e.entity_id.startsWith("button.") && !e.translation_key && hass.states[e.entity_id]?.attributes?.device_class === "restart") ||
  (op.guess && guessRate(hass, e) === "down");

/** Boxes of the integrations that expose no entity for the box itself, only trackers (Swisscom): the integration is
 *  the box, keyed "platform:<integration>". */
const trackerBoxes = (hass) => {
  const out = [];
  for (const op of Object.values(OPERATORS)) {
    if (op.trackersOnly && registry(hass).some((e) => e.platform === op.platform && e.entity_id.startsWith("device_tracker.")))
      out.push({ value: `platform:${op.platform}`, label: op.name });
  }
  return out;
};

/** The operator of a device, from the platform of its registry entities, or undefined. */
const opOfDevice = (hass, deviceId) => {
  for (const e of registry(hass)) if (e.device_id === deviceId) return OPERATORS[e.platform];
  return undefined;
};

/** Entity ids in hass.states that match a legacy operator's download / upload patterns (Bbox has no registry).
 *  The result depends only on the set of entity ids, not on the states, but hass.states is replaced on every
 *  state change: the regex scan of all ids is cached and reused while the set of ids looks unchanged (same
 *  count and every cached match still present — entity additions and removals change the count). */
let _legacyIds; // { count, ids (sorted) }
const legacyStateIds = (hass) => {
  const states = hass.states || {};
  const keys = Object.keys(states);
  const hit = _legacyIds;
  if (hit && hit.count === keys.length && hit.ids.every((id) => id in states)) return hit.ids;
  const out = [];
  for (const op of Object.values(OPERATORS)) {
    if (!op.legacy) continue;
    for (const id of keys) if (op.legacy.rate_down?.test(id) || op.legacy.rate_up?.test(id)) out.push(id);
  }
  out.sort();
  _legacyIds = { count: keys.length, ids: out };
  return out;
};

/** Legacy operators have no entity registry (no unique_id): their box is found in hass.states by the entity-id
 *  pattern, keyed by the entity-id prefix left once the "download rate" suffix is removed. */
const legacyBoxes = (hass) => {
  const seen = new Map();
  for (const op of Object.values(OPERATORS)) {
    if (!op.legacy?.rate_down) continue;
    for (const id of Object.keys(hass.states || {})) {
      const m = op.legacy.rate_down.exec(id);
      if (m) {
        const prefix = id.slice(0, m.index) || id;
        if (!seen.has(prefix)) seen.set(prefix, op.name);
      }
    }
  }
  // Several legacy boxes of one operator (`name: Bbox`, `name: Bbox Salon`) get the prefix in their label.
  const names = [...seen.values()];
  return [...seen.entries()].map(([value, name]) => ({
    value,
    label: names.filter((n) => n === name).length > 1 ? `${name} (${value})` : name,
  }));
};

/** True when a legacy pattern matches the entity id right after the box prefix: "sensor.bbox" must not claim
 *  "sensor.bbox_salon_currently_used_download_bandwidth", whose suffix starts further on. */
const legacyOwn = (re, id, prefix) => !!re && id.startsWith(prefix) && re.exec(id)?.index === prefix.length;

/** List the boxes of every operator: the devices of their "download rate" sensors, plus legacy boxes from states. */
const listBoxes = (hass) => {
  const seen = new Map();
  for (const e of registry(hass)) {
    const op = OPERATORS[e.platform];
    if (op && isAnchor(hass, op, e) && e.device_id && !seen.has(e.device_id))
      seen.set(e.device_id, deviceName(hass.devices?.[e.device_id]) || e.device_id);
  }
  const list = [...seen.entries()].map(([value, label]) => ({ value, label }));
  for (const b of [...legacyBoxes(hass), ...trackerBoxes(hass)]) if (!seen.has(b.value)) list.push(b);
  return list;
};

/** Fill a box from hass.states for a legacy operator (no registry, no device): only the download / upload rates. */
const fillLegacy = (hass, box, prefix) => {
  const op = Object.values(OPERATORS).find(
    (o) => o.legacy?.rate_down && Object.keys(hass.states).some((id) => legacyOwn(o.legacy.rate_down, id, prefix))
  );
  if (!op) return;
  box.id = prefix;
  box.operator = op;
  box.device = null;
  for (const id of Object.keys(hass.states).sort()) {
    if (legacyOwn(op.legacy.rate_down, id, prefix)) box.scalars.rate_down = id;
    else if (legacyOwn(op.legacy.rate_up, id, prefix)) box.scalars.rate_up = id;
    else if (legacyOwn(op.legacy.boot, id, prefix)) box.scalars.boot = id;
  }
};

/** Fill a box of an integration that only has trackers (Swisscom): every tracker of the integration is counted. */
const fillTrackers = (hass, box, value) => {
  const op = OPERATORS[value.slice("platform:".length)];
  if (!op) return;
  box.id = value;
  box.operator = op;
  box.device = null;
  box.trackers = registry(hass)
    .filter((e) => e.platform === op.platform && e.entity_id.startsWith("device_tracker."))
    .map((e) => e.entity_id)
    .sort();
};

const emptyBox = () => ({ id: null, device: null, operator: null, lineType: null, scalars: {}, temps: [], fans: [], partitions: [], raids: [], trackers: [] });

/**
 * Map the entities of one box to a structured object of entity ids. The result is cached on the
 * registries (hass.entities, hass.devices) and the list of the operators' entities that have a state, not on
 * hass.states, which Home Assistant replaces on every state change.
 */
// The last speed test: download, upload (Mbit/s) and ping (ms) sensors, by translation key, of the Speedtest.net
// integration (else of Fast.com, download only). Not part of the box: the same for every box card. The `entities`
// option's `speedtest` sets the sensors of another speed test (LibreSpeed, Speedtest Tracker…), and `run` the entity
// that starts one (a button, a script…).
const SPEEDTEST_KEYS = ["download", "upload", "ping"];
const SPEEDTEST_PLATFORMS = ["speedtestdotnet", "fastdotcom"];
const isEntityId = (v) => typeof v === "string" && /^[a-z_]+\.[a-z0-9_]+$/.test(v);
const discoverSpeedtest = (hass, config) => {
  const byPlatform = {};
  for (const e of Object.values(hass.entities || {})) {
    if (!SPEEDTEST_PLATFORMS.includes(e.platform) || e.hidden || !e.entity_id.startsWith("sensor.") || !SPEEDTEST_KEYS.includes(e.translation_key)) continue;
    if (hass.states[e.entity_id]) (byPlatform[e.platform] ??= {})[e.translation_key] = e.entity_id;
  }
  const found = { ...(byPlatform.speedtestdotnet || byPlatform.fastdotcom || {}) };
  const own = config?.entities?.speedtest;
  if (own && typeof own === "object") {
    const chosen = SPEEDTEST_KEYS.filter((k) => isEntityId(own[k]));
    // Sensors of another speed test: theirs only, not mixed with Speedtest.net's
    if (chosen.length) for (const k of SPEEDTEST_KEYS) found[k] = isEntityId(own[k]) ? own[k] : undefined;
  }
  for (const k of SPEEDTEST_KEYS) if (!found[k]) delete found[k];
  if (!found.download && !found.upload) return null;
  // How to start a test: the entity set in `run`, else a refresh of the Speedtest.net / Fast.com sensors (their
  // integration runs a test on it); none for sensors of another speed test without `run`.
  if (isEntityId(own?.run)) found.run = own.run;
  else if (SPEEDTEST_PLATFORMS.includes(hass.entities?.[found.download || found.upload]?.platform)) found.run = found.download || found.upload;
  return found;
};

// The `entities` option's box values: sensors of the user's choice, replacing those found on the box.
const BOX_KEYS = ["rate_down", "rate_up", "sync_down", "sync_up", "ip", "boot", "wifi", "missed"];
const withEntitiesCache = new WeakMap();
const withEntities = (box, entities) => {
  if (!box || !entities || typeof entities !== "object") return box;
  const own = BOX_KEYS.filter((k) => isEntityId(entities[k]));
  if (!own.length) return box;
  const key = own.map((k) => `${k}=${entities[k]}`).join(",");
  const hit = withEntitiesCache.get(box);
  if (hit?.key === key) return hit.result;
  const result = { ...box, scalars: { ...box.scalars, ...Object.fromEntries(own.map((k) => [k, entities[k]])) } };
  withEntitiesCache.set(box, { key, result });
  return result;
};
// The editor's pickers of `entities`, and the option without the ones left empty (none: no option).
const EDITOR_ENTITIES = new Set(["rate_down", "rate_up", ...SPEEDTEST_KEYS, "run"]);
// A speed test started from the card is shown running until its sensors are written again, at most this long.
const SPEEDTEST_RUN_MS = 180e3;
// The service that starts a speed test with the `run` entity: a button is pressed, a script or an automation run,
// any other entity refreshed (homeassistant.update_entity).
const runService = (id) => {
  const domain = id.split(".")[0];
  if (domain === "button" || domain === "input_button") return [domain, "press"];
  if (domain === "script") return ["script", "turn_on"];
  if (domain === "automation") return ["automation", "trigger"];
  return ["homeassistant", "update_entity"];
};
const cleanEntities = (entities) => {
  if (!entities || typeof entities !== "object") return undefined;
  const out = {};
  for (const [k, v] of Object.entries(entities)) {
    const value = v && typeof v === "object" ? cleanEntities(v) : v;
    if (value !== "" && value !== undefined && value !== null) out[k] = value;
  }
  return Object.keys(out).length ? out : undefined;
};
// The box a card shows: the one found, with the sensors of the `entities` option.
const boxFor = (hass, config) => withEntities(discover(hass, config?.box), config?.entities);

const discover = (hass, boxId) => {
  const found = registry(hass);
  const holder = hass.entities || hass.states;
  let byBox = _cache.get(holder);
  if (!byBox) {
    byBox = new Map();
    _cache.set(holder, byBox);
  }
  const key = boxId || "";
  const stamp = found.map((e) => e.entity_id).join(",") + "|" + legacyStateIds(hass).join(",");
  const hit = byBox.get(key);
  if (hit && hit.devices === hass.devices && hit.stamp === stamp) return hit.box;

  const box = emptyBox();
  const entries = [...found].sort((a, b) => a.entity_id.localeCompare(b.entity_id));
  const routers = listBoxes(hass).map((b) => b.value);
  const router = boxId ? (routers.includes(boxId) ? boxId : null) : routers[0];
  const dev = router ? hass.devices?.[router] : null;
  if (router?.startsWith("platform:")) {
    // Integration without a box entity (Swisscom): its trackers only.
    fillTrackers(hass, box, router);
  } else if (router && !dev) {
    // Legacy operator (Bbox): no device, entities found in hass.states by their id pattern.
    fillLegacy(hass, box, router);
  } else if (router && dev) {
    {
      const op = opOfDevice(hass, router) || OPERATORS.freebox;
      const keys = op.keys;
      const legacy = op.legacy;
      const entryIds = new Set(dev?.config_entries || []);
      box.id = router;
      box.device = dev;
      box.operator = op;
      for (const e of entries) {
        const id = e.entity_id;
        const domain = id.split(".")[0];
        const d = hass.devices[e.device_id];
        const own = e.device_id === router;
        const sameEntry = d && (d.config_entries || []).some((c) => entryIds.has(c));
        // Disks are child devices of the router, of its own config entry; client trackers share that entry too.
        // Another integration's device linked to the router (a FRITZ!Box client merged with a NAS by its MAC
        // address, juju35/ha-nas-card#74) is not a child: its entities are left out. Without config entries in
        // the registry (old frontend, tests), the link alone decides.
        const child = d && d.via_device_id === router && (sameEntry || !entryIds.size || !d.config_entries?.length);
        if (e.platform !== op.platform) continue;
        if (domain === "device_tracker") {
          if (own) box.scalars.router = id;
          // Most client trackers have no device (Home Assistant gives one only when another integration
          // registered the MAC address): with a single box, they belong to it.
          else if (sameEntry || (!e.device_id && routers.length === 1)) box.trackers.push(id);
          continue;
        }
        if (!own && !child) continue;
        const k = e.translation_key;
        const a = hass.states[id].attributes;
        // Box sensors without translation key known by their entity-id suffix (hass-bbox2): the first one wins.
        const slot = own && !k ? idSlot(op, id) : undefined;
        if (slot) {
          box.scalars[slot] ??= id;
          continue;
        }
        // The modem status sensor (Cable Modem Monitor), told by its attribute: the state of the link.
        if (own && isStatus(hass, op, e)) {
          box.scalars.modem ??= id;
          continue;
        }
        // Each data slot is matched by the operator's translation key, or by an entity-id pattern for a legacy one.
        // The canonical rate key wins over an alternate one (the alternate only fills an empty slot), and the
        // missed-calls sensor over the total of calls.
        if ((keys.rate_down && k === keys.rate_down) || (legacy?.rate_down?.test(id))) box.scalars.rate_down = id;
        else if ((keys.rate_up && k === keys.rate_up) || (legacy?.rate_up?.test(id))) box.scalars.rate_up = id;
        else if (isAltRate(op, e, "rate_down")) box.scalars.rate_down ??= id;
        else if (isAltRate(op, e, "rate_up")) box.scalars.rate_up ??= id;
        else if (own && op.guess && guessRate(hass, e) === "down") box.scalars.rate_down ??= id;
        else if (own && op.guess && guessRate(hass, e) === "up") box.scalars.rate_up ??= id;
        else if (keys.sync_down && k === keys.sync_down) box.scalars.sync_down = id;
        else if (keys.sync_up && k === keys.sync_up) box.scalars.sync_up = id;
        else if (keys.missed && k === keys.missed) box.scalars.missed = id;
        else if (keys.missed_total && k === keys.missed_total) box.scalars.missed_total = id;
        else if (domain === "binary_sensor" && keys.wan && k === keys.wan) box.scalars.wan = id;
        // A connectivity binary sensor without translation key (Starlink, the guessed ZTE one) when the operator has
        // no keyed WAN sensor.
        else if (own && domain === "binary_sensor" && (op.wanClass || op.guess) && !k && a.device_class === "connectivity") box.scalars.wan ??= id;
        else if (domain === "sensor" && keys.ip && k === keys.ip) box.scalars.ip = id;
        else if (domain === "sensor" && keys.ip6 && k === keys.ip6) box.scalars.ip6 = id;
        else if (domain === "sensor" && keys.boot && k === keys.boot) box.scalars.boot = id;
        // The box uptime sensor without translation key (FRITZ!Box device_uptime, Vodafone sys_uptime): a boot date.
        else if (own && domain === "sensor" && op.bootClass && !k && (a.device_class === "uptime" || a.device_class === "timestamp")) box.scalars.boot ??= id;
        else if (domain === "binary_sensor" && keys.lines?.[k]) {
          box.scalars.line = id;
          box.lineType = keys.lines[k];
        } else if (domain === "sensor" && keys.training && k === keys.training) box.scalars.training = id;
        else if (domain === "sensor" && keys.line_status && k === keys.line_status) box.scalars.line_status = id;
        else if (domain === "sensor" && keys.infra && k === keys.infra) box.scalars.infra = id;
        else if (keys.wifi && k === keys.wifi) box.scalars.wifi = id;
        else if (isAlt(op, e, "wifi")) box.scalars.wifi ??= id;
        else if (own && domain === "button" && keys.mark_read && k === keys.mark_read) box.scalars.mark_read = id;
        // A restart button with a translation key of its own is a reconnect button (FRITZ!Box `reconnect`, Vodafone
        // `dsl_reconnect`…), never the reboot.
        else if (own && domain === "button" && ((keys.reboot && k === keys.reboot) || (!k && a.device_class === "restart"))) box.scalars.reboot = id;
        else if ((keys.partition && k === keys.partition) || (!k && op.childIds?.partition?.test(id))) box.partitions.push({ id, device: d });
        else if ((keys.raid && k === keys.raid) || (!k && op.childIds?.raid?.test(id))) box.raids.push(id);
        // Temperatures: the box's temperature sensors, with a key (FRITZ!Box cpu_temperature) or not (Freebox).
        else if (own && domain === "sensor" && a.device_class === "temperature") box.temps.push({ id, name: shortName(hass, id, dev) });
        else if (own && domain === "sensor" && !k && /^(rpm|tr\/min)$/i.test(a.unit_of_measurement || ""))
          box.fans.push({ id, name: shortName(hass, id, dev) });
        // A fibre sensor (fiber_rx / fiber_tx / fiber_power_*) is proof the line is fibre, for a box whose WAN
        // status gives no usable link_type (juju35/ha-internet-box-card#114).
        else if (own && op.fiberKey && k && op.fiberKey.test(k)) box.lineType ??= "fibre";
      }
      // The DSL line sync rates of a box that has them tell its kind of line (FRITZ!Box on DSL).
      if (op.syncLine && box.scalars.sync_down) box.lineType ??= op.syncLine;
    }
  } else if (!entries.length && !boxId) {
    // No registry (old frontend, tests): fall back on the default English entity ids.
    for (const id of Object.keys(hass.states).sort()) {
      const s = hass.states[id];
      const a = s.attributes || {};
      if (id.startsWith("device_tracker.") && a.connection_type !== undefined && a.firmware_version) box.scalars.router ??= id;
      else if (/^sensor\.freebox.*_download_speed$/.test(id)) box.scalars.rate_down ??= id;
      else if (/^sensor\.freebox.*_upload_speed$/.test(id)) box.scalars.rate_up ??= id;
      else if (/^sensor\.freebox.*_missed_calls$/.test(id)) box.scalars.missed ??= id;
      else if (/^button\.freebox.*_mark_calls_as_read$/.test(id)) box.scalars.mark_read ??= id;
      else if (/^button\.freebox.*_reboot$/.test(id) || (id.startsWith("button.freebox") && a.device_class === "restart")) box.scalars.reboot ??= id;
      else if (/^switch\.freebox.*_wifi$/.test(id)) box.scalars.wifi ??= id;
      else if (/^sensor\.freebox/.test(id) && a.device_class === "temperature") box.temps.push({ id, name: tail(hass, id) });
      else if (/^sensor\.freebox/.test(id) && /^rpm$/i.test(a.unit_of_measurement || "")) box.fans.push({ id, name: tail(hass, id) });
    }
    if (box.scalars.rate_down) {
      box.id = "freebox";
      box.operator = OPERATORS.freebox;
    }
  }
  byBox.set(key, { devices: hass.devices, stamp, box });
  return box;
};

/** Model of the box detected from its device, among its operator's models (Freebox when none is known), or undefined. */
const detectModel = (box) => {
  const models = box?.operator?.models ?? MODELS;
  const dev = box?.device;
  const ids = [dev?.model_id, dev?.hw_version, dev?.model, dev?.name].filter(Boolean).join(" ");
  return ids ? models.find((m) => m.re.test(ids)) : undefined;
};

/** Model of the box: the one set with the `model` option, else the detected one, else the operator's default model
 *  (an integration without device, whose box has a single kind of picture: Swisscom). A model whose `fromDevice` is
 *  set takes the device's own model as its name (a "FRITZ!Box 7590" rather than "FRITZ!Box"). */
const boxModel = (box, config) => {
  const models = box?.operator?.models ?? MODELS;
  const m =
    models.find((x) => x.id === config?.model) ??
    detectModel(box) ??
    (box?.operator?.defaultModel ? models.find((x) => x.id === box.operator.defaultModel) : undefined);
  if (!m?.fromDevice) return m;
  const own = box?.device?.model;
  return own ? { ...m, name: /^\s*[a-z]?\d/i.test(own) && m.prefix ? `${m.prefix} ${own}` : own } : m;
};

/** Branding of the box: its operator's, overridden by the brand of its model when the model belongs to another
 *  internet provider than the integration's (a KPN Box 12 on the Livebox integration, a Bell Home Hub on Sagemcom). */
const brandOf = (box, config) => {
  const op = box?.operator || OPERATORS.freebox;
  const brand = BRANDS[boxModel(box, config)?.brand];
  return brand ? { ...op, ...brand } : op;
};

/** Label of a partition: its friendly name without the device name and the "free space" words, as the core
 *  Freebox integration names them (partition_free_space). Italian, Dutch, Polish, Romanian, Danish, Bulgarian,
 *  Russian, Ukrainian, Slovenian, Latvian and Greek have no translation of that name in core and fall back to
 *  the English one. */
const partitionLabel = (hass, p, fallback = "Disk") =>
  shortName(hass, p.id, p.device)
    .replace(
      /\s*(free space|espace libre( de| sur)?|freier speicher(platz)?|espacio libre( de| en)?|espaço livre( em| de)?|fritt utrymme|szabad hely|voľný priestor|(- )?volné místo)\s*/gi,
      " "
    )
    .trim() || deviceName(p.device) || fallback;

// ---------------------------------------------------------------------------
// Outages history: the internet link's state history from the recorder, cut into outages, laid on the days of the
// month and the last twelve months, in Home Assistant's time zone.
// ---------------------------------------------------------------------------

// Fetched again every 5 minutes; an outage under 30 minutes is a short one (amber), longer a long one (red). A boot
// of the box within 2 minutes of an outage makes it a restart, not a line cut.
const OUT_REFRESH = 5 * 60000;
const OUT_TINY = 5 * 60000;
const OUT_SHORT = 30 * 60000;
const OUT_BOOT_SLACK = 2 * 60000;
const OUT_MONTHS = 12;

/** Year, month (0-11) and day of an instant in `tz` (Home Assistant's time zone; the browser's without one). */
const outParts = (ms, tz) => {
  const off = tz ? tzOffset(tz, ms) : -new Date(ms).getTimezoneOffset();
  const d = new Date(ms + off * 60e3);
  return { y: d.getUTCFullYear(), mo: d.getUTCMonth(), d: d.getUTCDate() };
};

/** Midnight of a calendar day in `tz` (months and days out of range roll over, as with Date.UTC). */
const outWall = (y, mo, d, tz) => {
  const day = new Date(Date.UTC(y, mo, d)).toISOString().slice(0, 19);
  return tz ? parseDate(day, tz) : new Date(y, mo, d).getTime();
};

/** Whether a state of the link entity means the internet is down: true, false, or null for no value. A WAN or line
 *  binary sensor is down when off, a router tracker when away, a cable modem on its offline states. */
const outDown = (id, state) => {
  if (state === undefined || state === null || state === "unavailable" || state === "unknown" || state === "") return null;
  const domain = String(id).split(".")[0];
  if (domain === "binary_sensor") return state === "off";
  if (domain === "device_tracker") return state === "not_home";
  if (MODEM_LINK[state]) return MODEM_LINK[state][0] === "crit";
  return state === "off" || state === "offline" || state === "disconnected";
};

/** Time (ms) and state of a history row: the compressed rows of `minimal_response` ({ s, lu | lc } in seconds) or full
 *  states ({ state, last_changed }). */
const outRow = (r) => {
  const at = r.lu ?? r.lc;
  return { at: at !== undefined ? at * 1000 : Date.parse(r.last_changed ?? r.last_updated), state: r.s ?? r.state };
};

/** The outages of a state history: { start, end, open } in time order (an outage still running ends now, open), and
 *  `from`, the first instant the history knows (null without any row). */
const outSpans = (rows, id, now) => {
  const list = (rows || []).map(outRow).filter((r) => Number.isFinite(r.at)).sort((a, b) => a.at - b.at);
  const spans = [];
  let start = null;
  for (const r of list) {
    const down = outDown(id, r.state);
    if (down && start === null) start = r.at;
    else if (!down && start !== null) {
      spans.push({ start, end: r.at, open: false });
      start = null;
    }
  }
  if (start !== null) spans.push({ start, end: now, open: true });
  return { spans, from: list.length ? list[0].at : null };
};

const OUT_UPDATE_SLACK = 15 * 60000;

/** "update" when the box booted around the outage (`boots`: boot instants in ms) and its firmware changed around it
 *  too (`updates`: instants the installed version changed), "restart" when it only booted, else "line". */
const outCause = (span, boots, updates = []) => {
  if (!boots.some((b) => b >= span.start - OUT_BOOT_SLACK && b <= span.end + OUT_BOOT_SLACK)) return "line";
  return updates.some((u) => u >= span.start - OUT_UPDATE_SLACK && u <= span.end + OUT_UPDATE_SLACK) ? "update" : "restart";
};

/** The instants a firmware version changed in a full history (rows with attributes): the `installed_version` of an
 *  update entity, the `firmware_version` of a router tracker, else the state of a firmware sensor. */
const outUpdates = (rows) => {
  const out = [];
  let prev;
  for (const r of rows || []) {
    const a = r.a ?? r.attributes ?? {};
    const v = a.installed_version ?? a.firmware_version ?? (a.connection_type === undefined ? (r.s ?? r.state) : undefined);
    if (v === undefined || v === null || v === "" || v === "unavailable" || v === "unknown") continue;
    if (prev !== undefined && v !== prev) out.push(outRow(r).at);
    prev = v;
  }
  return out.filter(Number.isFinite);
};

// Time down within [a, b).
const outWithin = (spans, a, b) => spans.reduce((n, s) => n + Math.max(0, Math.min(s.end, b) - Math.max(s.start, a)), 0);

/** The month of `now` day by day: each day's time down and its level (none, tiny, short, long, future, nodata), the
 *  month's availability (over the time the history covers), its outages, the longest one, and today's index. */
const outMonth = (spans, from, now, tz) => {
  const p = outParts(now, tz);
  const days = [];
  for (let d = 1; ; d++) {
    const start = outWall(p.y, p.mo, d, tz);
    if (outParts(start, tz).mo !== p.mo) break;
    const end = outWall(p.y, p.mo, d + 1, tz);
    const down = outWithin(spans, start, Math.min(end, now));
    let level = "none";
    if (start > now) level = "future";
    else if (from === null || end <= from) level = "nodata";
    else if (down > 0) {
      // The day's level is its longest outage: under 5 min, under 30 min, longer.
      const top = Math.max(...spans.filter((s) => s.start < end && s.end > start).map((s) => s.end - s.start));
      level = top >= OUT_SHORT ? "long" : top >= OUT_TINY ? "short" : "tiny";
    }
    days.push({ d, start, down, level });
  }
  const start = days[0].start;
  const end = outWall(p.y, p.mo + 1, 1, tz);
  const seen = from === null ? 0 : Math.max(0, now - Math.max(start, from));
  const down = outWithin(spans, start, now);
  const inMonth = spans.filter((s) => s.end > start && s.start < end);
  const longest = inMonth.reduce((a, s) => (!a || s.end - s.start > a.end - a.start ? s : a), null);
  return { days, today: p.d - 1, availability: seen ? Math.max(0, 1 - down / seen) : null, count: inMonth.length, longest, start };
};

/** The last twelve months, this one last: the time down in each and whether the history covers it, and the
 *  availability over the whole time it covers. */
const outYear = (spans, from, now, tz) => {
  const p = outParts(now, tz);
  const months = [];
  let seen = 0;
  let down = 0;
  for (let k = OUT_MONTHS - 1; k >= 0; k--) {
    const start = outWall(p.y, p.mo - k, 1, tz);
    const end = Math.min(now, outWall(p.y, p.mo - k + 1, 1, tz));
    const covered = from !== null && end > from;
    const d = covered ? outWithin(spans, start, end) : 0;
    if (covered) {
      seen += end - Math.max(start, from);
      down += d;
    }
    months.push({ start, down: d, covered });
  }
  return { months, availability: seen ? Math.max(0, 1 - down / seen) : null };
};

/** Start of the history asked for: the first day of the month eleven months ago. */
const outFrom = (now, tz) => {
  const p = outParts(now, tz);
  return outWall(p.y, p.mo - (OUT_MONTHS - 1), 1, tz);
};

// ---------------------------------------------------------------------------
// Shared styles
// ---------------------------------------------------------------------------

const BASE_STYLE = `
  :host { display: block; }
  /* ha-card is the size container of the width queries: its content gives it no width, so in a parent that sizes to
     its content (inline-block, grid auto column: button-card, layout-card) the card would fall to a few pixels. This
     empty, zero-height grid gives the card a natural (max-content) width of 400 px (240 px for the compact mini card)
     without any minimum (its min-content width is 0): in a "1fr 1fr" grid (grid card, horizontal-stack,
     layout-card), wrapped in a <div> or not, the card still shrinks to its column. contain-intrinsic-inline-size or a
     min-width on the host would be a minimum and overflow there. */
  :host::before { content: ""; display: grid; grid-template-columns: minmax(0, 400px); height: 0; }
  :host { --ibc-red: #cd1e25; --ibc-ok: var(--success-color, #43a047); --ibc-warn: var(--warning-color, #ffa600); --ibc-crit: var(--error-color, #db4437); }
  /* Readable colours: the operator accent and the state colours stay as they are on fills, dots and tints; icons
     and graphics mix 40 % of the theme text colour (3:1), text 50 % (4.5:1). Mixing with --primary-text-color darkens
     them in a light theme and lightens them in a dark one (e.g. the dark blue Bbox accent on a dark card). Declared on
     ha-card, which carries the operator's --ibc-red. */
  ha-card { overflow: hidden; position: relative; container-type: inline-size; container-name: ibc-card;
            --ibc-accent: color-mix(in srgb, var(--ibc-red) 60%, var(--primary-text-color)); }
  .icon { width: 18px; height: 18px; fill: currentColor; flex: none; }
  .muted { color: var(--secondary-text-color); }
  .clickable { cursor: pointer; }
  [role="button"]:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
  .ok { --c: var(--ibc-ok); } .warn { --c: var(--ibc-warn); } .crit { --c: var(--ibc-crit); } .off { --c: var(--disabled-text-color, #9e9e9e); }
  .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--c, var(--ibc-ok)); flex: none; display: inline-block; }
  .chip { display: inline-flex; align-items: center; gap: 4px; padding: 1px 8px; border-radius: 12px; font-size: 11px; font-weight: 500;
          background: color-mix(in srgb, var(--c, var(--ibc-ok)) 15%, transparent);
          color: color-mix(in srgb, var(--c, var(--ibc-ok)) 50%, var(--primary-text-color)); }
  .chip .icon { width: 14px; height: 14px; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 4px; }
  .chip.wifi { padding-right: 3px; }
  .chip > [role="button"] { display: inline-flex; align-items: center; gap: 4px; }
  /* Wi-Fi on / off switch: outlined track, tinted when on, never filled. */
  .toggle { all: unset; flex: none; position: relative; box-sizing: border-box; width: 28px; height: 16px; border-radius: 8px; cursor: pointer;
            border: 1.5px solid color-mix(in srgb, var(--secondary-text-color) 70%, transparent); }
  .toggle::after { content: ""; position: absolute; top: 2px; left: 2px; width: 9px; height: 9px; border-radius: 50%;
                   background: var(--secondary-text-color); transition: transform .2s ease; }
  .toggle[aria-checked="true"] { border-color: color-mix(in srgb, var(--ibc-ok) 70%, var(--primary-text-color)); background: color-mix(in srgb, var(--ibc-ok) 15%, transparent); }
  .toggle[aria-checked="true"]::after { transform: translateX(12px); background: color-mix(in srgb, var(--ibc-ok) 70%, var(--primary-text-color)); }
  .toggle:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
  @media (prefers-reduced-motion: reduce) { .toggle::after { transition: none; } }
  .bar { height: 4px; border-radius: 3px; background: var(--divider-color, rgba(127,127,127,.25)); overflow: hidden; }
  .bar > div { height: 100%; border-radius: 3px; background: var(--c, var(--ibc-accent)); transition: width .6s ease; }
  @media (prefers-reduced-motion: reduce) { .bar > div { transition: none; } }
  .header { display: flex; align-items: center; gap: 10px; padding: 12px 12px 8px; }
  /* The status pill sits right of the title line, centred on it; the subtitle and chips stay under the title. */
  /* Narrow cards: the title block shrinks but keeps about 4 characters of the 16 px title (48 px), the box picture
     gets smaller (hidden up to 340 px on the full card), the status pill truncates its text (only its dot below 245 px) and the icon
     buttons never shrink. */
  .titles { flex: 1 1 0; min-width: 48px; display: grid; grid-template-columns: minmax(0, 1fr) auto; }
  :host([hide-title]) .titles > .name, :host([hide-subtitle]) .titles > .sub { display: none; }
  .titles > * { grid-column: 1; }
  .titles > .chip { grid-column: 2; grid-row: 1; align-self: center; margin-left: 10px; white-space: nowrap; min-width: 0; max-width: 100%; }
  /* The status pill right after the title, when the whole title and the pill's whole label fit on that row (measured,
     see _fitPill); otherwise on a line of its own under the subtitle (which keeps one line), else its dot alone. */
  .trow { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .trow > .name { flex: 0 1 auto; min-width: 0; }
  .trow > .chip.status { flex: none; max-width: none; margin: 0; white-space: nowrap; }
  /* The box picture giving way to the title and its pill (measured, see _fitPill). */
  .header.pic-small .box { height: 26px; }
  .header.pic-none .box-link { display: none; }
  .header:not(.banner) .titles.below .trow { display: contents; }
  .header:not(.banner) .titles.below .trow > .chip.status { grid-row: 3; justify-self: start; max-width: 100%; margin-top: 4px; }
  .header:not(.banner) .titles.below .sub { max-height: 15px; line-height: 15px; }
  .header:not(.banner) .titles.dot-only .trow > .chip.status { padding: 5px; } .header:not(.banner) .titles.dot-only .chip.status .txt { display: none; }
  @container ibc-card (max-width: 200px) { .header:not(.banner) .trow > .chip.status { padding: 5px; } .header:not(.banner) .chip.status .txt { display: none; } }
  .chip.status { overflow: hidden; }
  .chip.status .txt { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .titles .chips { margin-top: 4px; }
  .logo-link { position: relative; display: flex; align-items: center; justify-content: center; flex: none; align-self: flex-start;
               width: 40px; height: 40px; border-radius: 50%; background: color-mix(in srgb, var(--ibc-tint) 16%, transparent);
               --ibc-tint: var(--c, var(--ibc-red)); --ibc-icon: color-mix(in srgb, var(--ibc-tint) 60%, var(--primary-text-color));
               transition: background-color .3s ease; }
  /* The pill takes the colour of the link state (.ok / .warn / .crit / .off set --c), the operator's without one. */
  .logo-link .icon.type { width: 24px; height: 24px; fill: var(--ibc-icon); stroke: var(--ibc-icon); stroke-width: 0; transition: fill .3s ease, stroke .3s ease; }
  .logo-link .icon.type .ln { fill: none; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .logo-link .icon.type .led { fill: color-mix(in srgb, var(--ibc-tint) 16%, var(--card-background-color, #fff)); }
  @media (prefers-reduced-motion: reduce) { .logo-link, .logo-link .icon.type { transition: none; } }
  .logo { position: absolute; right: -4px; bottom: -4px; display: block; width: 18px; height: 18px; object-fit: contain; border-radius: 5px; padding: 1px;
          box-sizing: border-box; background: #fff;
          box-shadow: 0 0 0 1px var(--divider-color, rgba(0,0,0,.12)), 0 0 0 3px var(--card-background-color, #fff); }
  .name { font-size: 16px; font-weight: 500; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sub { font-size: 12px; color: var(--secondary-text-color); overflow: hidden; }
  /* Device name and firmware on one line when they fit, else one per line: the "·" separator that starts a line
     sits in the negative margin, clipped by .sub. */
  .sub .parts { display: flex; flex-wrap: wrap; margin-left: -10px; }
  .sub .parts span { min-width: 0; max-width: 100%; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sub .parts span::before { content: "·"; display: inline-block; width: 10px; text-align: center; }
  /* The box picture gives way before the buttons: it shrinks (object-fit) rather than push them out of the card. */
  .box-link { display: flex; flex: 0 1 auto; min-width: 0; max-width: 40%; }
  @container (max-width: 200px) { .box-link { display: none; } }
  .box { height: 48px; width: auto; max-width: 100%; object-fit: contain; filter: drop-shadow(0 4px 6px rgba(0,0,0,.25)); }
  .tile { display: flex; align-items: center; gap: 8px; padding: 6px 10px; border-radius: 10px; min-width: 0;
          background: var(--secondary-background-color, rgba(127,127,127,.08)); position: relative; overflow: hidden; }
  .tile > :not(.spark) { position: relative; }
  /* 24 h curve in its own 24 px band under the icon and the text, never behind them. */
  .tile:has(> .spark) { padding-bottom: 30px; }
  .tile .spark { position: absolute; inset: auto 0 0; width: 100%; height: 24px; pointer-events: none; }
  .spark-a { fill: color-mix(in srgb, var(--c) 12%, transparent); }
  .spark-l { fill: none; stroke: color-mix(in srgb, var(--c) 50%, transparent); stroke-width: 1.2; vector-effect: non-scaling-stroke; }
  .tile .icon { color: color-mix(in srgb, var(--c, var(--ibc-red)) 60%, var(--primary-text-color)); }
  .tile > div { min-width: 0; }
  .tile .k { font-size: 11px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .tile .v { font-size: 14px; font-weight: 500; white-space: nowrap; }
  .tile.down { --c: var(--ibc-ok); }
  .tile.up { --c: var(--info-color, #039be5); }
  .warning { padding: 16px; color: color-mix(in srgb, var(--ibc-warn) 50%, var(--primary-text-color)); }
  .zoom { all: unset; flex: none; cursor: pointer; width: 24px; height: 24px; margin: -4px -4px -4px 0; border-radius: 50%;
          display: grid; place-items: center; color: var(--secondary-text-color); }
  .zoom .icon { width: 16px; height: 16px; }
  .zoom:hover { background: color-mix(in srgb, var(--secondary-text-color) 16%, transparent); color: var(--primary-text-color); }
  .zoom:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 1px; }
  /* Header action button (restart): round, tinted on hover, never filled. */
  .action { all: unset; flex: none; cursor: pointer; width: 24px; height: 24px; margin: -4px 0; border-radius: 50%;
            display: grid; place-items: center; color: var(--secondary-text-color); }
  .action .icon { width: 16px; height: 16px; }
  .action:hover { background: color-mix(in srgb, var(--ibc-red) 16%, transparent); color: var(--ibc-accent); }
  .action:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 1px; }
  .action:disabled { cursor: default; opacity: .4; }
  .action:disabled:hover { background: none; color: var(--secondary-text-color); }
`;

// Illustrated header (the default; `illustration: false` keeps the classic one): a 90 px banner, the icon, title,
// status and subtitle on the sky at its left, the internet scene at its right (at most 200 px wide, 62 % of the
// card), and a 10 px network strip under the whole banner, edge to edge. Day and night colours.
// The width of an element's whole text in its own font, in fractional pixels (scrollWidth is rounded).
let textCtx;
const textWidth = (el) => {
  const cs = getComputedStyle(el);
  textCtx ??= document.createElement("canvas").getContext?.("2d");
  if (!textCtx) return el.scrollWidth;
  textCtx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  const pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
  return Math.max(el.scrollWidth, textCtx.measureText(el.textContent.trim()).width + pad);
};
// A text's whole width (px, fractional), cut or not: its text measured by a range, which neither the ellipsis nor the
// box clips — scrollWidth and clientWidth are whole pixels, so a text cut by less than one went unseen.
const ibTextWidth = (el) => {
  let w = 0;
  try {
    const range = el.ownerDocument.createRange();
    range.selectNodeContents(el);
    w = range.getBoundingClientRect().width;
  } catch {
    // No range (an old engine): the box's measures below.
  }
  return Math.max(w, el.scrollWidth > el.clientWidth ? el.scrollWidth : el.getBoundingClientRect().width);
};

const BANNER_STYLE = `
  .banner { position: relative; overflow: hidden; height: 90px; padding: 0; gap: 0; display: block;
            --g: 10px; --scene-w: min(200px, 62%); --sky-text: #0d2a45; --sky-muted: #3b5b78;
            --sc-bg: #eaf2fb; --sc-dot: #c9dcf2; --sc-bed: #b9c9dc; --sc-dev: #fff; --sc-dev-line: #c9d2de; --sc-dev-icon: #5f6b7a;
            --sc-wave: #2f80ed; --sc-pk: #43a047; --sc-dim: #9aa3ae;
            background: var(--sc-bg); color: var(--sky-text); }
  .banner.night { --sky-text: #fff; --sky-muted: rgba(255,255,255,.78);
                  --sc-bg: #101827; --sc-dot: #22324d; --sc-bed: #2a3446; --sc-dev: #1d2a3d; --sc-dev-line: #33465f; --sc-dev-icon: #9fb3cf; }
  .banner .scene { position: absolute; right: 0; bottom: var(--g); height: calc(100% - var(--g)); width: var(--scene-w); }
  .banner .htext { position: absolute; left: 0; top: 0; bottom: var(--g); z-index: 1;
                   display: flex; align-items: center; gap: 10px; padding: 0 8px 0 14px; min-width: 0; }
  .banner .titles { flex: 1 1 0; display: grid; grid-template-columns: minmax(0, 1fr); align-content: center; min-width: 48px; }
  .banner .name { color: var(--sky-text); }
  /* One subtitle line: device and firmware side by side, or the device alone when both do not fit. */
  .banner .sub { color: var(--sky-muted); flex: none; height: 15px; line-height: 15px; }
  /* The status pill on the title's row, in the state colour of the icon on frosted glass, when the whole title and the
     pill's whole label fit there (measured, see _fitPill); otherwise the pill goes on a line of its own under the
     subtitle; when that does not fit above the strip, or on a card of 200 px or less, its dot alone. */
  .banner .trow { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .banner .trow > .name { flex: 0 1 auto; min-width: 0; }
  .banner .trow > .chip.status { flex: none; max-width: none; margin: 0; padding: 1px 8px; font-size: 11px; font-weight: 500; line-height: 16px;
                                 white-space: nowrap; box-sizing: border-box;
                                 background: color-mix(in srgb, var(--c) 18%, rgba(255,255,255,.78)); color: color-mix(in srgb, var(--c) 45%, #0d2a45); }
  .banner.night .trow > .chip.status { background: color-mix(in srgb, var(--c) 30%, rgba(8,18,38,.55)); color: color-mix(in srgb, var(--c) 35%, #ffffff); }
  .banner .trow > .chip.status .dot { width: 7px; height: 7px; }
  .banner .trow > .chip.status .txt { display: block; }
  .banner .titles.below .trow { display: contents; }
  .banner .titles.below .trow > .chip.status { grid-row: 3; justify-self: start; max-width: 100%; margin-top: 3px; }
  .banner .titles.dot-only .trow > .chip.status { padding: 4px; } .banner .titles.dot-only .trow > .chip.status .txt { display: none; }
  @container ibc-card (max-width: 200px) { .banner .trow > .chip.status { padding: 4px; } .banner .trow > .chip.status .txt { display: none; } }
  .banner + .content { padding-top: 12px; }
  /* Round icon on the sky: translucent white, the icon in the state colour (online, syncing, offline, unavailable). */
  .banner .logo-link { align-self: center; background: rgba(255,255,255,.62); box-shadow: inset 0 0 0 1px rgba(47,128,237,.18);
                       --ibc-icon: color-mix(in srgb, var(--ibc-tint) 72%, #0d2a45); }
  .banner.night .logo-link { background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14);
                             --ibc-icon: color-mix(in srgb, var(--ibc-tint) 62%, #fff); }
  .banner .logo-link .icon.type .led { fill: #fff; }
  .banner.night .logo-link .icon.type .led { fill: #1d2a3d; }
  .banner .logo { box-shadow: 0 0 0 1px rgba(13,42,69,.16), 0 1px 3px rgba(13,42,69,.18); }
  /* Restart and detail buttons, top right over the scene. */
  .banner .hbtns { position: absolute; top: 5px; right: 5px; z-index: 2; display: flex; gap: 4px; }
  .banner .hbtns .action, .banner .hbtns .zoom { margin: 0; width: 24px; height: 24px; padding: 0; border-radius: 50%; box-sizing: border-box;
                                                 display: grid; place-items: center; color: #33506b; background: rgba(255,255,255,.55);
                                                 box-shadow: inset 0 0 0 1px rgba(255,255,255,.7); backdrop-filter: blur(4px); }
  .banner .hbtns .icon { width: 16px; height: 16px; }
  .banner.night .hbtns .action, .banner.night .hbtns .zoom { color: #fff; background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); }
  .banner .hbtns .action:hover, .banner .hbtns .zoom:hover { background: rgba(255,255,255,.75); }
  .banner.night .hbtns .action:hover, .banner.night .hbtns .zoom:hover { background: rgba(255,255,255,.22); }
  .banner .hbtns .action:disabled { opacity: .5; }
  /* The scene. */
  .sc-dots { fill: var(--sc-dot); }
  .sc-fibre-bed { stroke: var(--sc-bed); stroke-width: 4; stroke-linecap: round; fill: none; }
  .sc-fibre { stroke: var(--sc-link); stroke-width: 2; stroke-linecap: round; fill: none; stroke-dasharray: 3 4; }
  .sc-fibre.flow { stroke-dasharray: 4 26; animation: sc-flow 1.4s linear infinite; }
  .sc-wait .sc-fibre.flow { animation-duration: 2.6s; }
  .sc-wire { stroke: var(--sc-dim); stroke-width: 1; fill: none; stroke-dasharray: 2 3; }
  .sc-wire.on { stroke: var(--sc-pk); }
  .sc-pk { fill: var(--sc-pk); animation: sc-packet 1.4s linear infinite; }
  .sc-dev { fill: var(--sc-dev); stroke: var(--sc-dev-line); }
  .sc-dev-i { fill: none; stroke: var(--sc-dev-icon); stroke-width: 1.3; }
  .sc-waves { fill: none; stroke: var(--sc-dim); stroke-width: 1.8; stroke-linecap: round; }
  .sc-waves.on { stroke: var(--sc-wave); }
  .sc-waves.on path { animation: sc-blink 1.5s infinite; }
  .sc-waves.on .w2 { animation-delay: .25s; } .sc-waves.on .w3 { animation-delay: .5s; }
  .sc-cut circle { fill: #e5484d; } .sc-cut path { stroke: #fff; stroke-width: 1.6; }
  .sc-box { filter: drop-shadow(0 2px 2px rgba(0,0,0,.22)); }
  /* At night a soft glow keeps the dark boxes (Livebox, Bbox) apart from the sky. */
  .night .sc-box { filter: drop-shadow(0 0 3px rgba(150,185,230,.45)); }
  a.sc-box { cursor: pointer; }
  a.sc-box:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); }
  /* The network strip: a cable with its light pulses, red and grey when the link is down. */
  .ground { position: absolute; left: 0; right: 0; bottom: 0; height: var(--g); }
  .g-net { background: #1e3a5f; background-image: repeating-linear-gradient(90deg, #4fc3f7 0 14px, transparent 14px 22px);
           background-size: 100% 2px; background-repeat: no-repeat; background-position: 0 50%; box-shadow: inset 0 2px 0 #2f5a8a; }
  .night .g-net { background-color: #0f1d33; box-shadow: inset 0 2px 0 #1e3a5f; }
  .g-netdown { background: #5a6370; background-image: repeating-linear-gradient(90deg, #e5484d 0 6px, transparent 6px 16px);
               background-size: 100% 2px; background-repeat: no-repeat; background-position: 0 50%; box-shadow: inset 0 2px 0 #77808c; }
  .night .g-netdown { background-color: #2c323b; box-shadow: inset 0 2px 0 #3a414c; }
  /* With the outages section: the strip is the month, a segment a day in the colour of its outages, today outlined. */
  .g-month { background: #1e3a5f; box-shadow: inset 0 2px 0 #2f5a8a; }
  .night .g-month { background: #0f1d33; box-shadow: inset 0 2px 0 #1e3a5f; }
  .g-month svg { position: absolute; inset: 0; width: 100%; height: 100%; }
  .gm { fill: #2f5a8a; } .night .gm { fill: #1e3a5f; }
  .gm.none { fill: #43a047; } .gm.tiny { fill: #f5c542; } .gm.short { fill: #fb8c3c; } .gm.long { fill: #e5484d; }
  .gm-today { fill: none; stroke: #fff; stroke-width: 1; }
  @keyframes sc-flow { to { stroke-dashoffset: -30; } }
  @keyframes sc-blink { 50% { opacity: .2; } }
  @keyframes sc-packet { from { offset-distance: 0%; opacity: 0; } 15% { opacity: 1; } 85% { opacity: 1; } to { offset-distance: 100%; opacity: 0; } }
  @media (prefers-reduced-motion: reduce) {
    .sc-fibre.flow, .sc-waves.on path { animation: none; }
    .sc-pk { display: none; }
  }
  /* Narrow card: a smaller scene, then the sky alone (the text keeps the room left of the buttons). */
  /* The text stops where the scene starts (its open sky, x < 80, stays under the text), and before the buttons. */
  .banner { --text-r: calc(var(--scene-w) * .6); --btns-w: 0px; }
  .banner:has(.hbtns > *) { --btns-w: 36px; }
  .banner:has(.hbtns > :nth-child(2)) { --btns-w: 64px; }
  /* The scene moves left of the buttons: its devices and Wi-Fi waves stay clear of them. */
  .banner .scene { right: var(--btns-w); }
  .banner .htext { right: calc(var(--text-r) + var(--btns-w)); }
  /* Narrower, a lower scene: its top stays under the buttons, it keeps to the right edge. */
  @container (max-width: 400px) { .banner { --scene-w: 40%; --text-r: calc(var(--scene-w) * .5); } .banner .scene { right: 0; }
                                  .banner .htext { right: max(var(--text-r), var(--btns-w)); }
                                  .banner:has(.hbtns > *) .scene { height: calc(100% - var(--g) - 28px); } }
  @container (max-width: 200px) { .banner .scene { display: none; } .banner { --text-r: var(--btns-w); } }
`;

// Night picture: forced by `illustration_theme`, else Home Assistant's dark theme alone (a light theme keeps the day
// picture after sunset).
const isNight = (hass, config) => {
  const theme = config?.illustration_theme;
  if (theme === "night") return true;
  if (theme === "day") return false;
  return !!hass?.themes?.darkMode;
};

// In-card confirmation popup, at the top of the card so it stays in view when the card is long.
const DIALOG_STYLE = `
  .backdrop { position: absolute; inset: 0; background: rgba(0,0,0,.45); display: flex; align-items: flex-start; justify-content: center;
              padding-top: 12px; box-sizing: border-box; z-index: 9; border-radius: inherit; }
  .modal { background: var(--card-background-color, #1c1c1c); color: var(--primary-text-color); width: min(92%, 340px); max-height: calc(100% - 24px);
           box-sizing: border-box; border-radius: 14px; padding: 16px; box-shadow: 0 8px 30px rgba(0,0,0,.4); display: flex; flex-direction: column; gap: 10px; }
  .modal h3 { margin: 0; font-size: 16px; font-weight: 500; display: flex; align-items: center; gap: 8px; }
  .modal h3 .icon { width: 20px; height: 20px; color: var(--ibc-accent); }
  .modal .hint { font-size: 13px; color: var(--secondary-text-color); line-height: 1.4; }
  .modal-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 2px; }
  /* No filled button (ha-* charter): an outline on a see-through face; the confirmation in red. The padding is 1 px
     less than before the outline, so the buttons keep their size. */
  .modal button.act { box-sizing: border-box; border: 1px solid color-mix(in srgb, var(--primary-text-color, #212121) 18%, transparent);
                      border-radius: 18px; padding: 7px 13px; font: inherit; font-size: 13px; font-weight: 500; cursor: pointer;
                      background: transparent; color: var(--primary-text-color); }
  .modal button.cancel:hover { background: color-mix(in srgb, var(--ibc-accent) 8%, transparent); border-color: color-mix(in srgb, var(--ibc-accent) 40%, transparent); }
  .modal button.danger { border-color: color-mix(in srgb, var(--ibc-red) 60%, transparent); color: color-mix(in srgb, var(--ibc-red) 40%, var(--primary-text-color, #212121)); }
  .modal button.danger:hover { background: color-mix(in srgb, var(--ibc-red) 8%, transparent); }
`;

// Sparkline of a series of [time (ms), value] points (24 h of 5-minute rate means), on a real time axis: x is the
// point's time over the 24 h window ending at `end`, y its value scaled from 0 to the series' peak. Points more than
// two periods apart are not joined: the curve breaks where the recorder has no data. Runs of a single point are not
// drawn; nothing at all without a run of two points.
const HIST_REFRESH = 5 * 60000;
const HIST_WINDOW = 864e5;
const HIST_PERIOD = 5 * 60000;
function spark(points, end) {
  if (!points || points.length < 2) return "";
  const start = end - HIST_WINDOW;
  const inWindow = points.filter(([at]) => at >= start && at <= end).sort((a, b) => a[0] - b[0]);
  const runs = [];
  let run = [];
  for (const p of inWindow) {
    if (run.length && p[0] - run[run.length - 1][0] > 2 * HIST_PERIOD) {
      runs.push(run);
      run = [];
    }
    run.push(p);
  }
  runs.push(run);
  const drawn = runs.filter((r) => r.length >= 2);
  if (!drawn.length) return "";
  const peak = Math.max(...drawn.flat().map(([, v]) => v)) || 1;
  const x = (at) => (((at - start) / HIST_WINDOW) * 100).toFixed(2);
  const y = (v) => (30 - (Math.max(0, v) / peak) * 28).toFixed(2);
  const lines = drawn.map((r) => `M${r.map(([at, v]) => `${x(at)},${y(v)}`).join("L")}`);
  const areas = drawn.map((r, i) => `M${x(r[0][0])},30L${lines[i].slice(1)}L${x(r[r.length - 1][0])},30Z`);
  return `<svg class="spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path class="spark-a" d="${areas.join("")}"/><path class="spark-l" d="${lines.join(
    ""
  )}"/></svg>`;
}

/** Time of a recorder statistics row in ms: a number (Home Assistant 2023.3 and later) or an ISO date string. */
const statTime = (p) => (typeof p.start === "number" ? p.start : Date.parse(p.start));

// "A click elsewhere" is caught on the pointer, not only on the click event: on iOS (Safari and the companion app)
// a tap on something that is not clickable (the background, an empty spot, a card with no action) sends no click to
// the page. The handler runs when the press and the release are both outside the card (a slider dragged out of the
// card does not count, and a scroll cancels the pointer); keyboard clicks (no click count) still go through the click
// event. The handler keeps its own checks (dialogs opened from the card…). `tap(ev)` is for the tests.
const watchOutside = (card, handler) => {
  let downOutside = false;
  const outside = (ev) => !ev.composedPath().includes(card);
  const onDown = (ev) => {
    downOutside = outside(ev);
  };
  const onUp = (ev) => {
    if (downOutside && outside(ev)) handler(ev);
    downOutside = false;
  };
  const onClick = (ev) => {
    if (ev.detail === 0) handler(ev);
  };
  return {
    on() {
      document.addEventListener("pointerdown", onDown, true);
      document.addEventListener("pointerup", onUp, true);
      document.addEventListener("click", onClick, true);
    },
    off() {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointerup", onUp, true);
      document.removeEventListener("click", onClick, true);
    },
    tap(ev) {
      onDown(ev);
      onUp(ev);
    },
  };
};

class InternetBoxBase extends HTMLElement {
  // The speed tests started from the cards, by the entity that starts them: { at, mark }.
  static speedtestRuns = new Map();

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._html = "";
    this._dialog = null;
    this.shadowRoot.addEventListener("click", (ev) => {
      // Just closed: the rest of a double click on the popup's button does nothing.
      if (!this._dialog && Date.now() - (this._dialogClosedAt ?? 0) < CONFIRM_GUARD_MS) {
        ev.stopImmediatePropagation();
        return;
      }
      const path = ev.composedPath();
      const action = path.find((n) => n.dataset?.action);
      // While the confirmation popup is open, only its own buttons and the backdrop act; any other click closes it.
      if (this._dialog) {
        if (action?.dataset.action === "dialog-ok") {
          const run = this._dialog.onOk;
          this._closeDialog();
          run?.();
        } else if (action?.dataset.action === "dialog-cancel" || path[0] === action) {
          this._closeDialog();
        }
        return;
      }
      // The restart button opens a confirmation popup before pressing the box's reboot button.
      if (action?.dataset.action === "restart") return this._confirmRestart();
      // The Wi-Fi switch turns the Wi-Fi on at once, and off after a confirmation popup.
      if (action?.dataset.action === "wifi") return this._toggleWifi();
      // The speed test button starts a test (nothing while one runs).
      if (action?.dataset.action === "speedtest") return this._runSpeedtest();
      // The outages' twelve months fold and unfold.
      if (action?.dataset.action === "outfold") {
        this._outOpen = !this._outOpen;
        return this._update();
      }
      const press = path.find((n) => n.dataset?.press);
      if (press) {
        this._press(press.dataset.press);
        return;
      }
      const el = path.find((n) => n.dataset?.entity);
      if (el) fireMoreInfo(this, el.dataset.entity);
    });
    // Keyboard access: Enter or Space on a focusable non-button element acts as a click.
    this.shadowRoot.addEventListener("keydown", (ev) => {
      if ((ev.key === "Enter" || ev.key === " ") && ev.target.getAttribute?.("role") === "button") {
        ev.preventDefault();
        ev.target.click();
      }
    });
    // Escape closes the confirmation popup (as Cancel). Listened on the window while the popup is open: a re-render
    // or a click on its text can take the focus out of the card. Tab and Shift+Tab stay on the popup's two buttons.
    this._onKey = (ev) => {
      if (!this._dialog) return;
      if (ev.key === "Tab") {
        const btns = [...this.shadowRoot.querySelectorAll(".modal button.act")];
        if (!btns.length) return;
        ev.preventDefault();
        const i = btns.indexOf(this.shadowRoot.activeElement);
        btns[(i + (ev.shiftKey ? -1 : 1) + btns.length) % btns.length].focus({ preventScroll: true });
        return;
      }
      if (ev.key !== "Escape") return;
      ev.stopPropagation();
      this._closeDialog();
    };
  }

  connectedCallback() {
    // A click elsewhere on the page closes the confirmation popup; the focus goes where that click put it. The click
    // goes on to its target; the mini card only keeps its zoomed view on it (this listener runs before the mini's).
    this._onDialogOutside ??= (ev) => {
      if (this._dialog && !ev.composedPath().includes(this)) {
        this._dialogClosingClick = ev;
        this._closeDialog(false);
      }
    };
    (this._onDialogOutsideWatch ??= watchOutside(this, (ev) => this._onDialogOutside(ev))).on();
    // Back on the page after leaving it: rendered again in its default state.
    this._update?.();
    if (!this._fitObserver && typeof ResizeObserver === "function") this._fitObserver = new ResizeObserver(() => this._fitPill?.());
    this._fitObserver?.observe(this);
    document.fonts?.ready?.then(() => this._fitPill?.());
    // Reattached with the popup still open (view switch, editor): Escape keeps closing it.
    if (this._dialog) window.addEventListener("keydown", this._onKey);
  }

  disconnectedCallback() {
    this._onDialogOutsideWatch?.off();
    this._fitObserver?.disconnect();
    // Left (another dashboard view, a conditional card hidden): back to the default state, so that the card does
    // not come back unfolded or with its popup open.
    this._dialog = null;
    window.removeEventListener("keydown", this._onKey);
    clearTimeout(this._speedtestTimer);
  }

  // Calls a Home Assistant service on an entity. A failed call is logged (Home Assistant already shows a toast) and
  // `onError` run.
  _call(domain, service, entityId, onError) {
    Promise.resolve()
      .then(() => this._hass?.callService(domain, service, { entity_id: entityId }))
      .catch((err) => {
        console.error(`internet-box-card: ${domain}.${service} failed`, err);
        onError?.();
      });
  }

  // Presses a Home Assistant button entity.
  _press(entityId) {
    this._call("button", "press", entityId);
  }

  // When the speed test's results last came. Speedtest.net and Fast.com: when their sensor was last written
  // (last_reported: also with the same values), the refresh that runs the test writing it once done. Another speed
  // test: when its values last changed (last_updated), its integration may write them again on every poll.
  _speedtestMark(sp) {
    const st = this._s(sp.download) || this._s(sp.upload);
    const refreshed = sp.run === sp.download || sp.run === sp.upload;
    return `${refreshed ? (st?.last_reported ?? "") : ""}|${st?.last_updated ?? ""}`;
  }

  // A speed test started from a card runs until its results come, or SPEEDTEST_RUN_MS at most. Shared by the cards of
  // the page (keyed by the entity that starts it): each shows it running.
  _speedtestRunning(sp) {
    const run = sp?.run && InternetBoxBase.speedtestRuns.get(sp.run);
    if (!run) return false;
    if (Date.now() - run.at < SPEEDTEST_RUN_MS && this._speedtestMark(sp) === run.mark) return true;
    InternetBoxBase.speedtestRuns.delete(sp.run);
    return false;
  }

  _runSpeedtest() {
    const sp = discoverSpeedtest(this._hass, this._config);
    if (!sp?.run || this._speedtestRunning(sp)) return;
    const run = { at: Date.now(), mark: this._speedtestMark(sp) };
    InternetBoxBase.speedtestRuns.set(sp.run, run);
    const [domain, service] = runService(sp.run);
    // A failed call: shown as stopped at once.
    this._call(domain, service, sp.run, () => {
      if (InternetBoxBase.speedtestRuns.get(sp.run) !== run) return;
      InternetBoxBase.speedtestRuns.delete(sp.run);
      this._update();
    });
    // Shown as stopped at the latest when the time is up, even without any state change.
    clearTimeout(this._speedtestTimer);
    this._speedtestTimer = setTimeout(() => this._update(), SPEEDTEST_RUN_MS + 50);
    this._update();
  }

  // Turns the box's Wi-Fi switch on, or opens a confirmation popup before turning it off (wireless devices lose
  // their connection). Nothing while the switch is unavailable, nor for an entity that is not a switch.
  _toggleWifi() {
    const wifi = this._s(boxFor(this._hass, this._config).scalars.wifi);
    if (!wifi?.entity_id?.startsWith("switch.") || noValue(wifi)) return;
    const id = wifi.entity_id;
    if (wifi.state !== "on") return this._call("switch", "turn_on", id);
    this._openDialog({
      body: `<h3 id="dialog-title">${svgIcon(ICONS.wifi_off)}${esc(this._t("wifi_turn_off"))}</h3>
        <div class="hint" id="dialog-msg">${esc(this._t("wifi_off_confirm"))}</div>`,
      ok: this._t("wifi_off_btn"),
      onOk: () => this._call("switch", "turn_off", id),
      from: "wifi",
    });
  }

  // Small on / off switch for the Wi-Fi, next to its tile, chip or footer item; none while the switch is
  // unavailable. Its name is "Wi-Fi", its tooltip the action it does.
  _wifiToggle(wifi) {
    // Only a Wi-Fi switch can be turned on and off (the Huawei LTE Wi-Fi state is a read-only binary sensor).
    if (!wifi || noValue(wifi) || !wifi.entity_id.startsWith("switch.")) return "";
    const on = wifi.state === "on";
    return `<button type="button" class="toggle" role="switch" aria-checked="${on}" data-action="wifi" title="${esc(
      this._t(on ? "wifi_turn_off" : "wifi_turn_on")
    )}" aria-label="${esc(this._t("wifi"))}"></button>`;
  }

  // Opens the restart confirmation popup; on confirmation, presses the box's reboot button.
  _confirmRestart() {
    const box = boxFor(this._hass, this._config);
    const reboot = box.scalars.reboot;
    if (!reboot || this._s(reboot)?.state === "unavailable") return;
    this._openDialog({
      body: `<h3 id="dialog-title">${svgIcon(ICONS.restart)}${esc(this._t("restart"))}</h3>
        <div class="hint" id="dialog-msg">${esc(this._t("restart_confirm"))}</div>`,
      ok: this._t("restart_btn"),
      onOk: () => this._press(reboot),
      from: "restart",
    });
  }

  _openDialog(dialog) {
    this._dialog = dialog;
    window.addEventListener("keydown", this._onKey);
    this._update();
    // After a re-render: no scroll of the page towards the card.
    this.shadowRoot.querySelector(".modal .danger")?.focus({ preventScroll: true });
  }

  // Closes the popup and gives the focus back to the button that opened it (`from`: its data-action), looked up
  // again after the render, which may have re-created it.
  _closeDialog(restoreFocus = true) {
    if (!this._dialog) return;
    const { from } = this._dialog;
    this._dialog = null;
    this._dialogClosedAt = Date.now();
    window.removeEventListener("keydown", this._onKey);
    this._update();
    if (restoreFocus && from) this.shadowRoot.querySelector(`[data-action="${from}"]`)?.focus({ preventScroll: true });
  }

  _dialogHtml() {
    const d = this._dialog;
    if (!d) return "";
    return `<style>${DIALOG_STYLE}</style><div class="backdrop" data-action="dialog-backdrop">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="dialog-title" aria-describedby="dialog-msg">
        ${d.body}
        <div class="modal-actions">
          <button type="button" class="act cancel" data-action="dialog-cancel">${esc(this._t("cancel"))}</button>
          <button type="button" class="act danger" data-action="dialog-ok">${esc(d.ok)}</button>
        </div>
      </div>
    </div>`;
  }

  // Round restart button for the header: shown only when the box exposes a reboot button.
  // Disabled while the reboot button is unavailable (a button never pressed is "unknown": that is its normal state).
  _restartBtn(box) {
    if (!box.scalars.reboot) return "";
    const label = esc(this._t("restart"));
    const disabled = this._s(box.scalars.reboot)?.state === "unavailable" ? " disabled" : "";
    return `<button class="action" data-action="restart" title="${label}" aria-label="${label}"${disabled}>${svgIcon(ICONS.restart)}</button>`;
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._config) return;
    // Render only when a state the card shows has changed, not on every state change of Home Assistant.
    const sig = this._signature();
    if (sameSig(sig, this._sig)) return;
    this._update(sig);
  }

  get hass() {
    return this._hass;
  }

  setConfig(config) {
    if (!config) throw new Error("Invalid configuration");
    this._config = normalizeConfig(config);
    // show_title / show_subtitle: the header's title / subtitle, hidden by the stylesheet
    this.toggleAttribute?.("hide-title", config.show_title === false);
    this.toggleAttribute?.("hide-subtitle", config.show_subtitle === false);
    this._html = "";
    this._update();
  }

  _t(key) {
    return t(this._hass, this._config, key);
  }

  _tn(key, n) {
    return tn(this._hass, this._config, key, n);
  }

  _s(id) {
    return id ? this._hass.states[id] : undefined;
  }

  _rate(id) {
    return fmtRate(toBps(this._s(id)), this._hass, this._config);
  }

  // Missed calls sensor, its count (null while unavailable) and the "mark as read" button (only when there are some
  // and the button is available), or null without the sensor.
  _missedCalls(sc) {
    const missed = this._s(sc.missed) || this._s(sc.missed_total);
    if (!missed) return null;
    const n = missedCount(missed);
    const button = this._s(sc.mark_read);
    const markRead = n > 0 && button?.state !== "unavailable" && button;
    const reset = markRead
      ? `<button class="reset" data-press="${markRead.entity_id}" title="${esc(this._t("mark_read"))}" aria-label="${esc(
          this._t("mark_read")
        )}">${svgIcon(ICONS.check)}</button>`
      : "";
    return { missed, n, reset };
  }

  // Level ("ok", "warn", "crit", or "" without value) of a temperature in °C or a storage use in %, against the
  // configured thresholds.
  _level(v, metric) {
    return level(v, threshold(this._config, `${metric}_warning`), threshold(this._config, `${metric}_critical`));
  }

  // Seconds since the box started: the router tracker's boot date (Freebox), else the box's uptime sensor, a boot
  // date (FRITZ!Box, Vodafone, Starlink, Bbox) or a number of seconds (Huawei LTE).
  _uptime(router, box) {
    const fromTracker = uptimeSec(router, this._hass.config?.time_zone);
    if (fromTracker !== null || !box?.scalars.boot) return fromTracker;
    return bootSec(this._s(box.scalars.boot));
  }

  // Entity opened by a click on the uptime: the router tracker when it gives it, else the uptime sensor.
  _uptimeEntity(router, box) {
    return router?.attributes?.uptime ? router.entity_id : box?.scalars.boot || router?.entity_id;
  }

  // Download / upload rate tile, shared by the full and the mini card.
  _rateTile(id, cls, icon, k, hist) {
    // A tile without its sensor opens no more-info: not focusable.
    const attrs = id ? `clickable ${cls}" role="button" tabindex="0" data-entity="${id}"` : `${cls}"`;
    return `<div class="tile ${attrs}>${spark(hist?.[id], hist?.end)}${svgIcon(icon)}<div><div class="k">${k}</div><div class="v">${this._rate(
      id
    )}</div></div></div>`;
  }

  // The download / upload tiles, with their 24 h curves (`hist`). A box without throughput sensors (SFR Box) gets
  // its DSL line sync rates instead, labelled "Line rate" and without curve: the sync rate is not traffic.
  _rateTiles(sc, hist) {
    if (sc.rate_down || sc.rate_up)
      return `${this._rateTile(sc.rate_down, "down", ICONS.down, this._t("download"), hist)}${this._rateTile(sc.rate_up, "up", ICONS.up, this._t("upload"), hist)}`;
    const k = this._t("line_rate");
    return `${this._rateTile(sc.sync_down, "down sync", ICONS.down, `${k} ↓`, null)}${this._rateTile(sc.sync_up, "up sync", ICONS.up, `${k} ↑`, null)}`;
  }

  // What the render depends on: registries, language, the states of the box entities and the
  // minute, for the uptime shown in days, hours and minutes.
  _signature() {
    const h = this._hass;
    const sig = [h.entities, h.devices, h.language, h.locale?.language, h.config?.time_zone, h.themes?.darkMode];
    const box = boxFor(h, this._config);
    if (!box.id) return sig;
    const ids = [
      ...Object.values(box.scalars),
      ...box.temps.map((x) => x.id),
      ...box.fans.map((x) => x.id),
      ...box.partitions.map((x) => x.id),
      ...box.raids,
      ...box.trackers,
    ];
    for (const id of ids) sig.push(h.states[id]);
    const sp = discoverSpeedtest(h, this._config);
    for (const id of Object.values(sp || {})) sig.push(h.states[id]);
    sig.push(this._speedtestRunning(sp));
    if (this._s(box.scalars.router)?.attributes?.uptime || box.scalars.boot || this._config.show_outages) sig.push(Math.floor(Date.now() / 60e3));
    return sig;
  }

  // 24 h of 5-minute means from the recorder's statistics, fetched again every 5 minutes, as { [id]: [[time, mean]…],
  // end }. Returns what is already there (nothing at first): the card renders again when the answer comes.
  _history(ids) {
    const key = ids.join(",");
    if (key && this._hass.callWS && (this._histKey !== key || Date.now() - this._histAt > HIST_REFRESH)) {
      this._histKey = key;
      const end = Date.now();
      this._histAt = end;
      this._hass
        .callWS({
          type: "recorder/statistics_during_period",
          start_time: new Date(end - HIST_WINDOW).toISOString(),
          statistic_ids: ids,
          period: "5minute",
          types: ["mean"],
        })
        .then((r) => {
          if (this._histKey !== key) return;
          // [time, mean] pairs; the window ends at the request time, so the curves stay put until the next fetch.
          const series = ids.map((id) => [id, (r?.[id] || []).map((p) => [statTime(p), p.mean]).filter(([at, v]) => Number.isFinite(at) && Number.isFinite(v))]);
          this._hist = { ...Object.fromEntries(series), end };
          this._update();
        })
        // No statistics (sensor without state_class, recorder off): try again in a minute, no curve meanwhile.
        .catch(() => {
          this._histAt = Date.now() - HIST_REFRESH + 60000;
        });
    }
    return this._histKey === key ? this._hist : null;
  }

  // The internet outages (`show_outages`): the link entity's state history (`outage_entity`, else the entity of the
  // status pill) since the first day of the month eleven months ago, fetched again every 5 minutes, with the history of
  // the box's boot sensor to tell a restart from a line cut. Returns null when off or without a link entity,
  // { loading } until the first answer, else { spans, from, month, year, last, down } (worked out once a minute).
  _outages(box) {
    const c = this._config;
    if (!c.show_outages || !this._hass?.callWS) return null;
    const id = c.outage_entity || this._link(box)?.entity;
    if (!id) return null;
    const boot = box.scalars.boot;
    // Where the firmware version is kept, to tell a restart for an update: the box's update entities (installed
    // version), the router tracker's firmware attribute (Freebox).
    const devId = box.device?.id;
    const fw = [
      ...Object.values(this._hass.entities || {})
        .filter((e) => devId && e.device_id === devId && e.entity_id.startsWith("update."))
        .map((e) => e.entity_id),
      ...(this._s(box.scalars.router)?.attributes?.firmware_version !== undefined ? [box.scalars.router] : []),
    ];
    const key = [id, boot || "", ...fw].join(",");
    const now = Date.now();
    const tz = this._hass.config?.time_zone;
    if (this._outKey !== key || now - this._outAt > OUT_REFRESH) {
      this._outKey = key;
      this._outAt = now;
      const period = { type: "history/history_during_period", start_time: new Date(outFrom(now, tz)).toISOString(), end_time: new Date(now).toISOString(), significant_changes_only: false };
      Promise.resolve()
        .then(() =>
          Promise.all([
            this._hass.callWS({ ...period, entity_ids: [id, boot].filter(Boolean), minimal_response: true, no_attributes: true }),
            // With their attributes: the versions are attributes. A failure only loses the update causes.
            fw.length ? this._hass.callWS({ ...period, entity_ids: fw, minimal_response: false, no_attributes: false }).catch(() => ({})) : {},
          ])
        )
        .then(([r, f]) => {
          if (this._outKey !== key) return;
          this._outFw = fw.flatMap((e) => outUpdates(f?.[e]));
          this._outHist = r || {};
          this._outCalc = null;
          this._update();
        })
        // No history (recorder off): tried again in a minute, nothing shown meanwhile.
        .catch(() => {
          this._outAt = Date.now() - OUT_REFRESH + 60000;
        });
    }
    if (this._outKey !== key || !this._outHist) return { loading: true };
    const minute = Math.floor(now / 60e3);
    if (this._outCalc?.minute === minute && this._outCalc.hist === this._outHist) return this._outCalc.data;
    const { spans, from } = outSpans(this._outHist[id], id, now);
    // Boot instants: the boot sensor's history (dates, or seconds since boot), and the box's current uptime.
    const boots = (boot ? this._outHist[boot] || [] : []).map(outRow).map(({ at, state }) => {
      const n = Number(state);
      return Number.isFinite(n) && String(state).trim() !== "" ? at - n * 1000 : parseDate(state, tz);
    });
    const up = this._uptime(this._s(box.scalars.router), box);
    if (up !== null) boots.push(now - up * 1000);
    const last = spans
      .slice(-3)
      .reverse()
      .map((s) => ({ ...s, cause: outCause(s, boots.filter(Number.isFinite), this._outFw || []) }));
    const data = { spans, from, month: outMonth(spans, from, now, tz), year: outYear(spans, from, now, tz), last, down: spans.at(-1)?.open === true };
    this._outCalc = { minute, hist: this._outHist, data };
    return data;
  }

  // The banner's ground strip as the month of outages: a segment a day, today outlined.
  // A date of the outages in Home Assistant's time zone and the card's language.
  _outFmt(opts, ms) {
    const tz = this._hass?.config?.time_zone;
    try {
      // The time format of the user's profile (12 / 24 h), else the language's.
      const tf = this._hass?.locale?.time_format;
      const cycle = opts.hour && (tf === "24" || tf === "12") ? { hourCycle: tf === "24" ? "h23" : "h12" } : {};
      return new Intl.DateTimeFormat(numLang(this._hass, this._config), { ...opts, ...cycle, timeZone: tz || undefined }).format(new Date(ms));
    } catch {
      return new Date(ms).toLocaleString();
    }
  }

  _outGround(out) {
    const days = out.month.days;
    const w = 310 / days.length;
    const segs = days
      .map((d, i) => {
        const level = out.down && i === out.month.today ? "long" : d.level;
        return `<rect class="gm ${level === "future" || level === "nodata" ? "" : level}" x="${(i * w + 1.2).toFixed(2)}" y="4" width="${(w - 2.4).toFixed(2)}" height="3" rx="1.5"/>`;
      })
      .join("");
    const tx = (out.month.today * w + 0.4).toFixed(2);
    return `<div class="ground g-month"><svg viewBox="0 0 310 10" preserveAspectRatio="none" aria-hidden="true">${segs}<rect class="gm-today" x="${tx}" y="2.6" width="${(w - 0.8).toFixed(2)}" height="5.8" rx="2.9"/></svg></div>`;
  }

  _update(sig) {
    if (!this._hass || !this._config) return;
    this._sig = sig ?? this._signature();
    let html = this._render();
    // The confirmation popup lives inside the ha-card (positioned over it), added after the content.
    if (this._dialog) html = html.replace(/<\/ha-card>(?![\s\S]*<\/ha-card>)/, `${this._dialogHtml()}</ha-card>`);
    // The same HTML (a render the minute tick of the uptime asked for, say): nothing written, the pill already fitted.
    if (html === this._html) return;
    this._html = html;
    morph(this.shadowRoot, html);
    this._fitPill();
  }

  // The banner's status pill, measured after each render and on a new width (in every language): it sits on the
  // title's row, right after the title, only when the whole title and the pill's whole label fit there; otherwise it
  // takes a line of its own under the subtitle (.below), the title whole on its row (cut only when it does not fit
  // alone) and the subtitle on one line. When the three lines do not fit in the banner above the ground strip, or
  // the label does not fit its line, the pill shows its dot alone (.dot-only): beside the title when the whole title
  // leaves it room, else under the subtitle.
  _fitPill() {
    // Home Assistant's <ha-card> (a Lit element) shows its content only from its first update, a microtask after it
    // is connected: measured before, everything is 0 px wide and the pill lands on the wrong line. Fitted then.
    const haCard = this.shadowRoot?.querySelector?.("ha-card");
    if (haCard && haCard.hasUpdated === false) {
      this._pillWait ??= (haCard.updateComplete?.then ? haCard.updateComplete : new Promise((r) => requestAnimationFrame(r))).then(() => {
        this._pillWait = null;
        this._fitPill();
      });
      return;
    }
    for (const t of this.shadowRoot?.querySelectorAll?.(".header .titles") || []) {
      const row = t.querySelector(".trow");
      const chips = row ? [...row.querySelectorAll(":scope > .chip.status")] : [];
      if (!chips[0]?.getBoundingClientRect) continue;
      t.classList.remove("below", "dot-only");
      const name = row.querySelector(".name");
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      const outer = (c) => c.getBoundingClientRect().width + (parseFloat(getComputedStyle(c).marginLeft) || 0) + (parseFloat(getComputedStyle(c).marginRight) || 0);
      const others = [...row.children].filter((c) => c !== name && !chips.includes(c) && c.getClientRects().length);
      const roomOf = () => row.getBoundingClientRect().width - others.reduce((w, c) => w + outer(c) + gap, 0);
      const title = name && getComputedStyle(name).display !== "none" ? textWidth(name) + gap : 0;
      const pills = () => chips.reduce((w, c) => w + c.getBoundingClientRect().width, gap * (chips.length - 1));
      // The classic header's box picture gives way to the title and its pill: smaller (.pic-small), then hidden
      // (.pic-none), the first step that leaves the whole title and the pill's whole label on one row. When none does,
      // the first step that leaves the whole title and the whole pill each on its own line, else no picture.
      const header = t.closest(".header");
      const pic = !header.classList.contains("banner") && header.querySelector(":scope > .box-link");
      header.classList.remove("pic-small", "pic-none");
      const steps = pic && pic.getClientRects().length ? ["", "pic-small", "pic-none"] : [""];
      const set = (step) => {
        header.classList.remove("pic-small", "pic-none");
        if (step) header.classList.add(step);
      };
      const beside = steps.find((step) => (set(step), title + pills() <= roomOf()));
      if (beside !== undefined) continue;
      set(steps.find((step) => (set(step), title - gap <= row.getBoundingClientRect().width && pills() <= t.getBoundingClientRect().width + 0.5)) ?? steps.at(-1));
      const room = roomOf();
      t.classList.add("below");
      const banner = t.closest(".banner") || t;
      const ground = banner.querySelector(".ground");
      const floor = ground ? ground.getBoundingClientRect().top : banner.getBoundingClientRect().bottom;
      const box = t.getBoundingClientRect();
      // Whole: the label not cut and the pill not past the title block (into the picture).
      const whole = chips.every((c) => {
        const tx = c.querySelector(".txt");
        return (!tx || ibTextWidth(tx) <= tx.getBoundingClientRect().width + 0.05) && c.getBoundingClientRect().right <= box.right + 0.5;
      });
      if (whole && box.bottom <= floor + 0.5 && box.top >= banner.getBoundingClientRect().top - 0.5) continue;
      t.classList.add("dot-only");
      if (title + pills() <= room) t.classList.remove("below");
    }
  }

  // Kind of line ("FTTH", "XDSL"…): the router's connection type (Freebox), the WAN sensor's link type (Livebox), the
  // access network sensor (SFR Box), else the kind of the line sensor found (SFR Box DSL / FTTH); "" when unknown.
  _linkType(box) {
    const sc = box.scalars;
    const infra = this._s(sc.infra);
    const type =
      this._s(sc.router)?.attributes?.connection_type ||
      this._s(sc.wan)?.attributes?.link_type ||
      (infra && !noValue(infra) ? infra.state : "") ||
      box.lineType ||
      box.operator?.line;
    return type ? String(type).replace(/_/g, " ").toUpperCase() : "";
  }

  // State of the internet link: { entity, cls, key, type }, or null when the box exposes nothing about it. Read from
  // the integration's own link entities when it has some (WAN status, else the DSL / FTTH line status); a link that
  // is down says why when the DSL line tells it (still training: "Syncing"; a line defect: "Line fault"). Without
  // them (or while they are unavailable), the router tracker's presence, as before.
  _link(box) {
    const sc = box.scalars;
    const type = this._linkType(box);
    const real = [this._s(sc.wan), this._s(sc.line)].find((s) => s && !noValue(s));
    if (real) {
      if (real.state === "on") return { entity: real.entity_id, cls: "ok", key: "online", type };
      const training = this._s(sc.training);
      if (training && !noValue(training) && !["showtime", "idle"].includes(training.state))
        return { entity: training.entity_id, cls: "warn", key: "syncing", type };
      const line = this._s(sc.line_status);
      if (line && !noValue(line) && line.state !== "no_defect") return { entity: line.entity_id, cls: "crit", key: "line_fault", type };
      return { entity: real.entity_id, cls: "crit", key: "offline", type };
    }
    // A modem status sensor (Cable Modem Monitor): its state, from the DOCSIS lock and the health probes.
    // Unavailable when the integration cannot poll the modem.
    const modem = this._s(sc.modem);
    if (modem) {
      if (noValue(modem)) return { entity: modem.entity_id, cls: "off", key: "unavailable", type };
      const [cls, key] = MODEM_LINK[modem.state] || ["warn", "syncing"];
      return { entity: modem.entity_id, cls, key, type };
    }
    // An integration whose only link entity names the active line (Vodafone Station `active_connection`: dsl, fiber,
    // internet_key) is online while it names one; without one (unknown) the card says nothing rather than guess.
    const infra = this._s(sc.infra);
    if (!sc.router && box.operator?.infraLink && infra && !noValue(infra))
      return { entity: infra.entity_id, cls: "ok", key: "online", type };
    const router = this._s(sc.router);
    const fallback = router || this._s(sc.wan) || this._s(sc.line);
    if (!fallback || noValue(fallback)) return fallback ? { entity: fallback.entity_id, cls: "off", key: "unavailable", type } : null;
    const online = router.state === "home";
    return { entity: router.entity_id, cls: online ? "ok" : "crit", key: online ? "online" : "offline", type };
  }

  // Status pill right of the title (connection state and type), or "" when the box exposes no link state.
  // `since`: the outage running now (show_outages), its length in place of the connection type.
  _statusPill(box, since = null) {
    const link = this._link(box);
    if (!link) return "";
    const tail = since ? fmtUptime(Math.max(60, (Date.now() - since) / 1000), this._hass, this._config) : link.type;
    const text = link.cls === "off" ? this._t("unavailable") : `${this._t(link.key)}${tail ? ` · ${tail}` : ""}`;
    // The text is also the tooltip and accessible name: on a narrow card only the coloured dot is shown.
    return `<span class="chip status clickable ${link.cls}" role="button" tabindex="0" data-entity="${
      link.entity
    }" title="${esc(text)}" aria-label="${esc(text)}"><span class="dot"></span><span class="txt">${esc(text)}</span></span>`;
  }

  // Info chips under the title (Wi-Fi state). The Services section (shown unless disabled) already has a Wi-Fi
  // tile, so the header chip would duplicate it: it is shown only when that section is hidden.
  _chips(box) {
    const sc = box.scalars;
    const chips = [];
    const wifi = this._s(sc.wifi);
    if (wifi && this._config.show_services === false) {
      const on = wifi.state === "on";
      const text = noValue(wifi) ? `${this._t("wifi")} · ${this._t("unavailable")}` : on ? this._t("wifi_on") : this._t("wifi_off");
      chips.push(
        `<span class="chip wifi clickable ${on ? "ok" : "off"}" data-entity="${wifi.entity_id}"><span role="button" tabindex="0">${svgIcon(
          on ? ICONS.wifi : ICONS.wifi_off
        )}${esc(text)}</span>${this._wifiToggle(wifi)}</span>`
      );
    }
    return chips.length ? `<div class="chips">${chips.join("")}</div>` : "";
  }

  _header(box, withChips) {
    const c = this._config;
    const model = boxModel(box, c);
    const op = brandOf(box, c);
    const router = this._s(box.scalars.router);
    const firmware = box.device?.sw_version || router?.attributes?.firmware_version;
    const devName = op.plainDevice?.test(deviceName(box.device) || "") ? null : deviceName(box.device);
    const name = c.title || model?.name || devName || op.name;
    const adminUrl = /^https?:\/\//i.test(c.admin_url || "") ? c.admin_url : op.admin || box.device?.configuration_url || "";
    // The device name is left out when the title already contains it ("Huawei B535-232" over "B535-232").
    const sub = [devName && !name.toLowerCase().includes(devName.toLowerCase()) ? devName : null, firmware ? `${this._t("firmware")} ${firmware}` : null].filter(Boolean);
    // Icon of the kind of connection, tinted with the state of the internet link (online, syncing, offline,
    // unavailable) — the operator colour when the box exposes no link state — with the operator logo (every supported
    // operator has one) as a badge, opening its website.
    const line = lineIcon(lineOf(this._linkType(box), model?.name));
    const state = this._link(box)?.cls;
    const brand = `<a class="logo-link${state ? ` ${state}` : ""}" href="${esc(op.website)}" target="_blank" rel="noopener noreferrer" title="${esc(op.name)}">${
      op.logo ? `<img class="logo" src="${op.logo}" alt="${esc(op.name)}">` : ""
    }${line}</a>`;
    // The box picture only when the operator has a matching model drawing.
    // The generic form factors take the provider's colour; the French operators' drawings keep their own.
    const boxImg = modelPic(model, op.color) || null;
    if (c.illustration !== false) {
      // Illustrated banner: the status pill on the title's row (under the device / firmware when there is no room); the
      // header chips (Wi-Fi, when the Services section is hidden) move to the top of the content.
      const link = this._link(box);
      const wifi = this._s(box.scalars.wifi);
      const scene = { ok: "ok", warn: "wait", crit: "down", off: "off" }[link?.cls] || "ok";
      const svg = sceneSvg({
        state: scene,
        wifi: !wifi || wifi.state !== "off",
        pic: c.show_image !== false ? boxImg : null,
        fit: boxImg ? PIC_FIT[model.pic ?? model.id] : null,
        href: adminUrl,
        label: `${model?.name || op.name} · ${this._t("admin")}`,
      });
      const btns = `${withChips ? this._restartBtn(box) : ""}${this._headerEnd()}`;
      const out = this._outages(box);
      // During an outage (show_outages): "Offline · 12 min", and "Outage since 21:12 · FTTH" under the title.
      const since = out?.down ? out.spans.at(-1).start : null;
      const bsub = since
        ? [`${this._t("outage_since")} ${this._outFmt({ hour: "2-digit", minute: "2-digit" }, since)}${link?.type ? ` · ${link.type}` : ""}`]
        : sub;
      return `
      <div class="header banner${isNight(this._hass, c) ? " night" : ""}">
        ${svg}
        ${out?.month ? this._outGround(out) : `<div class="ground ${scene === "down" ? "g-netdown" : "g-net"}"></div>`}
        <div class="htext">
          ${c.show_logo !== false ? brand : ""}
          <div class="titles">
            <div class="trow"><div class="name">${esc(name)}</div>${this._statusPill(box, since)}</div>
            ${bsub.length ? `<div class="sub"><div class="parts">${bsub.map((x) => `<span>${esc(x)}</span>`).join("")}</div></div>` : ""}
          </div>
        </div>
        ${btns ? `<div class="hbtns">${btns}</div>` : ""}
      </div>`;
    }
    return `
      <div class="header">
        ${c.show_logo !== false ? brand : ""}
        <div class="titles">
          <div class="trow"><div class="name">${esc(name)}</div>${this._statusPill(box)}</div>
          <div class="sub" title="${esc(sub.join(" · "))}"><div class="parts">${sub.map((x) => `<span>${esc(x)}</span>`).join("")}</div></div>
          ${withChips ? this._chips(box) : ""}
        </div>
        ${
          c.show_image !== false && boxImg
            ? `<a class="box-link" href="${esc(adminUrl)}" target="_blank" rel="noopener noreferrer" title="${esc(
                this._t("admin")
              )}"><img class="box" src="${boxImg}" alt="${esc(model.name)}"></a>`
            : ""
        }
        ${withChips ? this._restartBtn(box) : ""}
        ${this._headerEnd()}
      </div>`;
  }

  // End of the header, top right (the detail button of the mini card).
  _headerEnd() {
    return "";
  }

  _noBox() {
    return `<style>${BASE_STYLE}</style><ha-card><div class="warning">${esc(
      this._config.box ? `${this._t("unknown_box")}: ${this._config.box}` : this._t("no_box")
    )}</div></ha-card>`;
  }
}

// ---------------------------------------------------------------------------
// Full card
// ---------------------------------------------------------------------------

const ring = (pct) => {
  const r = 26;
  const c = 2 * Math.PI * r;
  const p = pct === null ? 0 : Math.max(0, Math.min(100, pct));
  return `<svg class="ring" viewBox="0 0 64 64">
    <circle cx="32" cy="32" r="${r}" class="track"/>
    <circle cx="32" cy="32" r="${r}" class="value" stroke-dasharray="${((p / 100) * c).toFixed(1)} ${c.toFixed(1)}"/>
  </svg>`;
};

const FULL_STYLE = `
  .content { padding: 0 12px 12px; display: flex; flex-direction: column; gap: 12px; }
  .section-title { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 500; text-transform: uppercase;
                   letter-spacing: .04em; color: var(--secondary-text-color); margin-bottom: 6px; }
  .section-title .icon { width: 16px; height: 16px; }
  .grid2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; }
  @container (max-width: 260px) { .grid2 { grid-template-columns: minmax(0, 1fr); } }
  .tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 6px; }
  .facts { display: flex; flex-wrap: wrap; gap: 4px 12px; font-size: 12px; margin-top: 6px; }
  .facts > span { display: inline-flex; align-items: center; gap: 4px; min-width: 0; }
  .facts .icon { width: 14px; height: 14px; color: var(--secondary-text-color); }
  .facts .speedtest-fact > span { display: inline-flex; align-items: center; gap: 4px; }
  .facts .run { display: grid; place-items: center; width: 20px; height: 20px; padding: 0; margin-left: 2px; box-sizing: border-box;
    border: 1px solid color-mix(in srgb, var(--primary-text-color, #212121) 18%, transparent); border-radius: 50%; cursor: pointer;
    background: transparent; color: inherit; }
  .facts .run:hover:not([aria-disabled]) { background: color-mix(in srgb, var(--ibc-accent) 8%, transparent); border-color: color-mix(in srgb, var(--ibc-accent) 40%, transparent); }
  .facts .run[aria-disabled] { cursor: progress; }
  .gauges { display: grid; grid-template-columns: repeat(auto-fit, minmax(68px, 1fr)); gap: 6px; }
  .gauge { display: flex; flex-direction: column; align-items: center; position: relative; }
  .gauge .val .icon { width: 12px; height: 12px; }
  .ring { width: 52px; height: 52px; transform: rotate(-90deg); }
  .ring circle { fill: none; stroke-width: 6; }
  .ring .track { stroke: var(--divider-color, rgba(127,127,127,.25)); }
  .ring .value { stroke: var(--c, var(--ibc-accent)); stroke-linecap: round; transition: stroke-dasharray .6s ease; }
  .gauge .val { position: absolute; top: 0; height: 52px; display: flex; align-items: center; justify-content: center; }
  .gauge .val b { font-size: 14px; font-weight: 500; }
  .gauge .lbl { font-size: 12px; color: var(--secondary-text-color); margin-top: 0; text-align: center; white-space: nowrap;
                overflow: hidden; text-overflow: ellipsis; max-width: 100%; }
  .fans { margin-top: 8px; gap: 6px; }
  .part { margin-bottom: 8px; display: grid; grid-template-columns: minmax(0, 1fr) auto; column-gap: 8px; align-items: center; }
  .part .row { grid-column: 1; grid-row: 1; }
  .part:last-child { margin-bottom: 0; }
  .row { display: flex; align-items: center; gap: 8px; font-size: 13px; }
  /* The partition name is the row's identifier: it keeps 5em, the disk model gives way (ellipsis). */
  .row .grow { flex: 1 1 auto; min-width: 5em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .row .muted { flex: 0 1 auto; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .part .bar { margin: 4px 0 0; grid-column: 1 / -1; grid-row: 2; }
  .part .detail { font-size: 11px; color: var(--secondary-text-color); display: flex; justify-content: flex-end; grid-column: 2; grid-row: 1; gap: 8px; }
  /* Narrow card: used / free under the bar, so the partition name keeps the whole first line. */
  @container (max-width: 300px) {
    .part .row { grid-column: 1 / -1; }
    .part .detail { grid-column: 1 / -1; grid-row: 3; justify-content: space-between; margin-top: 2px; }
  }
  .tile.svc { --c: var(--secondary-text-color); }
  .tile.svc.ok { --c: var(--ibc-ok); } .tile.svc.warn { --c: var(--ibc-warn); }
  .tiles.svc-row { display: flex; flex-wrap: wrap; }
  .tiles.svc-row .tile { flex: 1 1 auto; }
  .tile:has(.reset, .toggle) { padding-right: 6px; }
  .tile .toggle { margin-left: auto; }
  .tile:has(.reset) .v { overflow: hidden; text-overflow: ellipsis; }
  /* No filled button (ha-* charter): an outline on a see-through face, the icon in the tile's color. */
  .tile .reset { margin-left: auto; flex: none; display: grid; place-items: center; width: 22px; height: 22px; padding: 0; box-sizing: border-box;
    border: 1px solid color-mix(in srgb, var(--primary-text-color, #212121) 18%, transparent); border-radius: 50%; cursor: pointer;
    color: color-mix(in srgb, var(--c) 60%, var(--primary-text-color)); background: transparent; }
  .tile .reset:hover { background: color-mix(in srgb, var(--c) 8%, transparent); border-color: color-mix(in srgb, var(--c) 40%, transparent); }
  .tile .reset .icon { width: 14px; height: 14px; }
  /* Outages: three figures, the month's calendar (a day's colour: its outages), the last ones, the twelve months. */
  .out-tiles { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 8px; }
  .out-tiles .tile { flex-direction: column; align-items: flex-start; gap: 0; padding: 8px 10px; min-height: 0; }
  .out-tiles .k, .out-tiles .s { font-size: 11px; color: var(--secondary-text-color); }
  .out-tiles .s { margin-top: 1px; }
  .out-tiles .v { font-size: 15px; font-weight: 700; white-space: nowrap; }
  .out-tiles .v.ok { color: color-mix(in srgb, var(--ibc-ok) 78%, var(--primary-text-color)); }
  .out-tiles .v.warn { color: color-mix(in srgb, var(--ibc-warn) 78%, var(--primary-text-color)); }
  .out-tiles .v.crit { color: color-mix(in srgb, var(--ibc-crit) 85%, var(--primary-text-color)); }
  .out-sub { margin: 14px 2px 8px; font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--secondary-text-color); }
  /* The month: a pastel tile a day, the same in both themes (the mock-up's palette). */
  .cal { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 4px; }
  .cal span { height: 22px; border-radius: 5px; display: grid; place-items: center; font-size: 10px; color: #5d6472; background: #eef1f6; }
  .cal .none, .legend .none { background: #dcefe2; } .cal .tiny, .legend .tiny { background: #f3d9a6; }
  .cal .short, .legend .short { background: #f0b38a; } .cal .long, .legend .long { background: #e08585; }
  .legend { display: flex; flex-wrap: wrap; gap: 4px 10px; margin-top: 6px; font-size: 11px; color: var(--secondary-text-color); }
  .legend span { display: inline-flex; align-items: center; gap: 6px; }
  .legend i { width: 8px; height: 8px; border-radius: 50%; display: inline-block; flex: none; }
  /* No data (older than the recorder keeps): greyed, hatched, apart from the days to come. */
  .cal .nodata, .legend .nodata { background: repeating-linear-gradient(135deg, #e3e6eb 0 3px, #eef1f6 3px 6px); }
  .cal .nodata { color: #9aa1ad; }
  .kept { margin-top: 4px; font-size: 11px; color: var(--secondary-text-color); opacity: .8; }
  .outs .row { gap: 10px; padding: 7px 2px; border-bottom: 1px solid color-mix(in srgb, var(--primary-text-color) 7%, transparent); }
  .outs .row.crit { --c: #cc3b3b; } .outs .row.warn { --c: #c27400; }
  .outs .badge { width: 30px; height: 30px; border-radius: 50%; flex: none; display: grid; place-items: center; background: color-mix(in srgb, var(--c) 16%, transparent); }
  .outs .badge .icon { width: 17px; height: 17px; color: var(--c); }
  .outs .when { display: flex; flex-direction: column; min-width: 0; flex: 1; }
  .outs .when > span { font-weight: 600; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .outs .when small { font-size: 11.5px; color: var(--secondary-text-color); }
  .outs .dur { font-weight: 700; font-size: 13px; color: var(--c); white-space: nowrap; }
  .fold { all: unset; display: flex; align-items: center; gap: 4px; width: 100%; box-sizing: border-box; cursor: pointer; margin-top: 12px;
          font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .06em; color: var(--secondary-text-color); }
  .fold:focus-visible { outline: 2px solid var(--primary-color, #03a9f4); outline-offset: 2px; }
  .fold .icon { width: 18px; height: 18px; color: #7a818e; transform: rotate(-90deg); transition: transform .2s ease; }
  .fold[aria-expanded="true"] .icon { transform: none; }
  .fold .end { margin-left: auto; text-transform: none; letter-spacing: 0; font-weight: 400; font-size: 12px; }
  @media (prefers-reduced-motion: reduce) { .fold .icon { transition: none; } }
  .ybars { display: flex; gap: 4px; margin-top: 8px; }
  .ybars > div { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; min-width: 0; }
  .ybars b { width: 100%; height: 46px; display: flex; align-items: flex-end; }
  .ybars i { width: 100%; border-radius: 4px 4px 2px 2px; background: color-mix(in srgb, #cc3b3b 40%, transparent); }
  .ybars .now i { background: #cc3b3b; }
  .ybars .nodata i { background: color-mix(in srgb, var(--primary-text-color) 10%, transparent); }
  .ybars span { font-size: 10.5px; color: var(--secondary-text-color); }
  .spin { animation: spin 1.6s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  @media (prefers-reduced-motion: reduce) { .spin { animation: none; } .ring .value { transition: none; } }
  /* Full card only (and the zoomed mini, which uses this style): its header also carries the status pill and the
     restart button, so on a narrow card the box picture gets smaller to leave room for the title, then is hidden.
     The compact mini keeps its full-size picture (MINI_STYLE). */
  @container (max-width: 460px) { .box { height: 38px; } }
  @container (max-width: 380px) { .box { height: 32px; } }
  /* Up to 340 px (9 to 12 columns of a phone section) the title, the status pill under it and the restart button
     need the whole header: with the picture the title block would be narrower than the whole pill text (up to
     135 px, "Fuera de línea · FTTH"). */
  @container (max-width: 340px) { .box-link { display: none; } }
  /* At 6 columns of a narrow section: the dot goes to the subtitle line, the title takes the whole first line. */
  @container (max-width: 200px) {
    .titles > .name { grid-column: 1 / -1; }
    .titles > .chip.status { grid-row: 2; }
    /* The zoomed mini card has both the restart and the detail buttons: the logo gives them its place. */
    .header:has(.zoom) .logo-link { display: none; }
  }
`;

class InternetBoxCard extends InternetBoxBase {
  static getConfigElement() {
    return document.createElement("internet-box-card-editor");
  }

  static getStubConfig(hass) {
    const box = hass ? listBoxes(hass)[0] : null;
    return box ? { box: box.value } : {};
  }

  getCardSize() {
    return 7;
  }

  // Below 9 columns (about 240 px in a narrow section) the full card's tiles and gauges no longer fit.
  getGridOptions() {
    return { columns: 12, min_columns: 9 };
  }

  _render() {
    const box = boxFor(this._hass, this._config);
    if (!box.id) return this._noBox();
    const c = this._config;
    const parts = [];
    if (c.show_network !== false) parts.push(this._network(box));
    if (c.show_outages) parts.push(this._outagesSection(box));
    if (c.show_system !== false) parts.push(this._system(box));
    if (c.show_storage !== false) parts.push(this._storage(box));
    if (c.show_services !== false) parts.push(this._services(box));
    // With the illustrated banner, the header chips open the content.
    if (c.illustration !== false) parts.unshift(this._chips(box));
    return `<style>${BASE_STYLE}${FULL_STYLE}${c.illustration !== false ? BANNER_STYLE : ""}</style>
      <ha-card style="--ibc-red:${brandOf(box, this._config).color}">
        ${this._header(box, true)}
        <div class="content">${parts.filter(Boolean).join("")}</div>
      </ha-card>`;
  }

  _network(box) {
    const sc = box.scalars;
    const rates = sc.rate_down || sc.rate_up || sc.sync_down || sc.sync_up;
    const router = this._s(sc.router);
    const facts = [];
    // Public IP: the router tracker's attributes (Freebox), else the integration's external IP sensors.
    const ip4 = this._s(sc.ip);
    const ip6 = this._s(sc.ip6);
    const ip = router?.attributes?.IPv4
      ? { entity: router.entity_id, v4: router.attributes.IPv4, v6: router.attributes.IPv6 }
      : ip4 && !noValue(ip4)
        ? { entity: ip4.entity_id, v4: ip4.state, v6: ip6 && !noValue(ip6) ? ip6.state : "" }
        : null;
    if (ip)
      facts.push(
        `<span class="clickable" role="button" tabindex="0" data-entity="${ip.entity}" title="${esc(ip.v6 || "")}">${svgIcon(ICONS.ip)}${esc(ip.v4)}</span>`
      );
    const up = this._uptime(router, box);
    if (up !== null)
      facts.push(
        `<span class="clickable" role="button" tabindex="0" data-entity="${this._uptimeEntity(router, box)}">${svgIcon(ICONS.timer)}${this._t("uptime")} ${fmtUptime(
          up,
          this._hass,
          this._config
        )}</span>`
      );
    const sp = this._config.show_speedtest !== false ? discoverSpeedtest(this._hass, this._config) : null;
    if (sp) {
      const dl = this._s(sp.download);
      const ul = this._s(sp.upload);
      const ping = Number.parseFloat(this._s(sp.ping)?.state);
      const parts = [
        dl ? `↓ ${fmtRate(toBps(dl), this._hass, this._config)}` : "",
        ul ? `↑ ${fmtRate(toBps(ul), this._hass, this._config)}` : "",
        Number.isFinite(ping) ? `${Math.round(ping)} ms` : "",
      ].filter(Boolean);
      const when = (dl || ul)?.last_changed;
      facts.push(
        `<span class="speedtest-fact"><span class="clickable speedtest" role="button" tabindex="0" data-entity="${sp.download || sp.upload}" title="${esc(
          `${this._t("speedtest")}${when ? ` · ${new Date(when).toLocaleString(numLang(this._hass, this._config))}` : ""}`
        )}">${svgIcon(ICONS.speedtest)}${esc(parts.join(" · "))}</span>${this._speedtestButton(sp)}</span>`
      );
    }
    // Without any rate or sync sensor, the IP address and the uptime are still shown.
    if (!rates && !facts.length) return "";
    const hist = !rates || this._config.show_history === false ? null : this._history([sc.rate_down, sc.rate_up].filter(Boolean));
    return `<div>
      <div class="section-title">${svgIcon(ICONS.network)}${this._t("network")}</div>
      ${rates ? `<div class="grid2">${this._rateTiles(sc, hist)}</div>` : ""}
      ${facts.length ? `<div class="facts">${facts.join("")}</div>` : ""}
    </div>`;
  }

  // The button that starts a speed test, its icon turning while the test runs. aria-disabled, not disabled, while it
  // runs: the button keeps the keyboard focus.
  _speedtestButton(sp) {
    if (!sp.run || this._s(sp.run)?.state === "unavailable") return "";
    const running = this._speedtestRunning(sp);
    const label = esc(this._t(running ? "speedtest_running" : "run_speedtest"));
    return `<button type="button" class="run" data-action="speedtest" title="${label}" aria-label="${label}"${
      running ? ' aria-busy="true" aria-disabled="true"' : ""
    }>${svgIcon(ICONS.refresh, running ? "spin" : "")}</button>`;
  }

  connectedCallback() {
    super.connectedCallback?.();
    // A click elsewhere folds the outages' twelve months back.
    (this._outWatch ??= watchOutside(this, () => {
      if (!this._outOpen) return;
      this._outOpen = false;
      this._update();
    })).on();
  }

  disconnectedCallback() {
    super.disconnectedCallback?.();
    this._outWatch?.off();
    // Left (another view, a conditional card hidden): comes back folded.
    this._outOpen = false;
  }

  // The outages section: the month's availability, outages and longest one, its days, the last three outages and,
  // folded, the downtime of the last twelve months.
  _outagesSection(box) {
    const out = this._outages(box);
    if (!out) return "";
    const title = `<div class="section-title">${svgIcon(ICONS.outage)}${esc(this._t("outages"))}</div>`;
    if (out.loading) return `<div>${title}<div class="muted">…</div></div>`;
    if (out.from === null) return `<div>${title}<div class="muted">${esc(this._t("no_history"))}</div></div>`;
    const fmt = (opts, ms) => this._outFmt(opts, ms);
    const min = (ms) => fmtUptime(Math.max(60, ms / 1000), this._hass, this._config);
    const dur = (s) => min(s.end - s.start);
    const loc = numLang(this._hass, this._config);
    const pct = (a) => (a === null ? "—" : `${(Math.floor(a * 10000) / 100).toLocaleString(loc, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`);
    // Red from 30 min, amber below.
    const sev = (ms) => (ms >= OUT_SHORT ? "crit" : "warn");
    const m = out.month;
    const longest = m.longest;
    const tile = (k, v, sub, cls = "") =>
      `<div class="tile"><div class="k">${esc(k)}</div><div class="v ${cls}">${esc(v)}</div>${sub ? `<div class="s">${esc(sub)}</div>` : ""}</div>`;
    const monthName = fmt({ month: "long" }, m.start);
    const avail = m.availability === null ? "" : m.availability >= 0.99 ? "ok" : m.availability >= 0.95 ? "warn" : "crit";
    const tiles = `<div class="out-tiles">${tile(this._t("availability"), pct(m.availability), monthName, avail)}${tile(this._t("outages"), String(m.count))}${tile(
      this._t("longest"),
      longest ? dur(longest) : "—",
      longest ? fmt({ day: "numeric", month: "short" }, longest.start) : "",
      longest ? sev(longest.end - longest.start) : ""
    )}</div>`;
    const cal = `<div class="out-sub">${esc(monthName)}</div><div class="cal" role="img" aria-label="${esc(`${this._t("outages")} · ${monthName}`)}">${m.days
      .map((d, i) => `<span class="${out.down && i === m.today ? "long" : d.level}" title="${esc(d.down ? min(d.down) : "")}">${d.d}</span>`)
      .join("")}</div>`;
    // The legend: none, under 5 min, under 30 min, longer (and "no data" when the history starts within the month).
    const keys = [
      ["none", this._t("outage_none")],
      ["tiny", `< ${min(OUT_TINY)}`],
      ["short", `< ${min(OUT_SHORT)}`],
      ["long", this._t("outage_long")],
      ...(m.days.some((d) => d.level === "nodata") ? [["nodata", this._t("outage_nodata")]] : []),
    ];
    const legend = `<div class="legend">${keys.map(([k, v]) => `<span><i class="${k}"></i>${esc(v)}</span>`).join("")}</div>`;
    // Days the recorder no longer keeps: greyed, and how long it keeps the history.
    const kept =
      m.days.some((d) => d.level === "nodata") || out.year.months.some((x) => !x.covered)
        ? `<div class="kept">${esc(this._t("history_kept"))} ${esc(this._outDays(Math.max(1, Math.round((Date.now() - out.from) / 864e5))))}</div>`
        : "";
    // A line cut says which line went down (the kind of connection the card knows).
    const lineKey = { fibre: "cause_fibre", dsl: "cause_dsl", cable: "cause_cable", mobile: "cause_mobile", satellite: "cause_satellite" }[lineOf(this._linkType(box))] || "cause_line";
    const cause = (c) => this._t(c === "update" ? "cause_update" : c === "restart" ? "cause_restart" : lineKey);
    const rows = out.last.length
      ? `<div class="out-sub">${esc(this._t("last_outages"))}</div><div class="outs">${out.last
          .map((s) => {
            const when = `${fmt({ day: "numeric", month: "short" }, s.start)} · ${fmt({ hour: "2-digit", minute: "2-digit" }, s.start)}`;
            return `<div class="row ${s.open ? "crit" : sev(s.end - s.start)}"><span class="badge">${svgIcon(ICONS.outage)}</span><div class="when"><span>${esc(
              when
            )}</span><small>${esc(cause(s.cause))}</small></div><span class="dur">${esc(
              s.open ? `${this._t("ongoing")} · ${dur(s)}` : dur(s)
            )}</span></div>`;
          })
          .join("")}</div>`
      : `<div class="muted" style="margin-top:8px">${esc(this._t("no_outage"))}</div>`;
    const y = out.year;
    const peak = Math.max(1, ...y.months.map((x) => x.down));
    const bars = this._outOpen
      ? `<div class="ybars">${y.months
          .map((x, i) => {
            const h = x.covered && x.down ? Math.max(3, (x.down / peak) * 46) : 3;
            return `<div class="${x.covered ? "" : "nodata"}${i === y.months.length - 1 ? " now" : ""}" title="${esc(
              x.covered ? fmtUptime(x.down / 1000, this._hass, this._config) : this._t("outage_nodata")
            )}"><b><i style="height:${h.toFixed(0)}px"></i></b><span>${esc(fmt({ month: "narrow" }, x.start + 864e5))}</span></div>`;
          })
          .join("")}</div>`
      : "";
    const fold = `<button type="button" class="fold" data-action="outfold" aria-expanded="${!!this._outOpen}">${svgIcon(ICONS.chevron)}${esc(
      this._t("outage_months")
    )}<span class="end">${esc(pct(y.availability))}</span></button>${bars}`;
    return `<div>${title}${tiles}${cal}${legend}${kept}${rows}${fold}</div>`;
  }

  // "10 days" in the card's language.
  _outDays(n) {
    try {
      return new Intl.NumberFormat(numLang(this._hass, this._config), { style: "unit", unit: "day", unitDisplay: "long" }).format(n);
    } catch {
      return `${n} d`;
    }
  }

  _system(box) {
    if (!box.temps.length && !box.fans.length) return "";
    // "Température CPU 0" -> "CPU 0", "Température 1" -> "Temp. 1"; CPU sensors first.
    const temps = box.temps
      .map(({ id, name }) => {
        const short = name.replace(/^(temp[ée]rature|temp\.?)\s+/i, "");
        return { id, name, label: /^\d+$/.test(short) ? `${this._t("temperature")} ${short}` : short };
      })
      .sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true }));
    const gauges = temps.map(({ id, name, label }) => {
      // Thresholds and gauge (0-100) in °C, whatever unit the sensor reports; the value in its own unit.
      const { raw, c } = temperature(this._s(id));
      return `<div class="gauge clickable ${this._level(c, "temp")}" role="button" tabindex="0" data-key="${id}" data-entity="${id}" title="${esc(name)}">
        ${ring(c)}
        <div class="val"><b>${raw === null ? "—" : `${Math.round(raw)}°`}</b></div>
        <div class="lbl">${esc(label)}</div>
      </div>`;
    });
    const fans = box.fans.map(({ id, name }) => {
      const rpm = num(this._s(id));
      return `<div class="tile clickable" role="button" tabindex="0" data-key="${id}" data-entity="${id}">${svgIcon(ICONS.fan, rpm ? "spin" : "")}<div><div class="k">${esc(
        name
      )}</div><div class="v">${rpm === null ? "—" : `${Math.round(rpm)} ${this._t("rpm")}`}</div></div></div>`;
    });
    return `<div>
      <div class="section-title">${svgIcon(ICONS.temp)}${this._t("system")}</div>
      ${gauges.length ? `<div class="gauges">${gauges.join("")}</div>` : ""}
      ${fans.length ? `<div class="tiles fans">${fans.join("")}</div>` : ""}
    </div>`;
  }

  _storage(box) {
    const rows = box.partitions.map((p) => {
      const free = num(this._s(p.id));
      const used = free === null ? null : Math.max(0, Math.min(100, 100 - free));
      const cls = this._level(used, "disk");
      return `<div class="part clickable ${cls}" role="button" tabindex="0" data-key="${p.id}" data-entity="${p.id}">
        <div class="row"><span class="dot ${used === null ? "off" : cls || "ok"}"></span><span class="grow">${esc(partitionLabel(this._hass, p, this._t("disk")))}</span>
          <span class="muted">${esc(p.device?.model || "")}</span></div>
        <div class="bar"><div style="width:${used ?? 0}%"></div></div>
        <div class="detail"><span>${used === null ? "—" : `${Math.round(used)}% ${this._t("used")}`}</span>
          <span>${free === null ? "" : `${Math.round(free)}% ${this._t("free")}`}</span></div>
      </div>`;
    });
    for (const id of box.raids) {
      const degraded = this._s(id)?.state === "on";
      const cls = noValue(this._s(id)) ? "off" : degraded ? "crit" : "ok";
      const text = cls === "off" ? "unavailable" : degraded ? "raid_degraded" : "raid_ok";
      rows.push(`<div class="row clickable" role="button" tabindex="0" data-key="${id}" data-entity="${id}"><span class="dot ${cls}"></span>
        <span class="grow">${esc(shortName(this._hass, id, box.device))}</span>
        <span class="chip ${cls}">${this._t(text)}</span></div>`);
    }
    if (!rows.length) return "";
    return `<div><div class="section-title">${svgIcon(ICONS.database)}${this._t("storage")}</div>${rows.join("")}</div>`;
  }

  _services(box) {
    const sc = box.scalars;
    const tiles = [];
    const wifi = this._s(sc.wifi);
    if (wifi) {
      const on = wifi.state === "on";
      const unknown = noValue(wifi);
      // As on the Calls tile, the keyboard target is the label: the switch must not sit inside a role="button".
      tiles.push(`<div class="tile svc clickable ${on ? "ok" : unknown ? "off" : ""}" data-key="${wifi.entity_id}" data-entity="${
        wifi.entity_id
      }">${svgIcon(on || unknown ? ICONS.wifi : ICONS.wifi_off)}<div role="button" tabindex="0"><div class="k">${this._t("wifi")}</div><div class="v">${this._t(
        unknown ? "unavailable" : on ? "on" : "off"
      )}</div></div>${this._wifiToggle(wifi)}</div>`);
    }
    const calls = this._missedCalls(sc);
    if (calls) {
      const { missed, n, reset } = calls;
      // The keyboard target is the label, not the whole tile: the "mark as read" button must not sit inside
      // a role="button" element. A click anywhere on the tile still opens the more-info dialog (data-entity).
      const value = n === null ? this._t("unavailable") : `${n} ${this._tn("missed", n)}`;
      tiles.push(`<div class="tile svc clickable ${n > 0 ? "warn" : n === null ? "off" : ""}" data-key="${missed.entity_id}" data-entity="${
        missed.entity_id
      }">${svgIcon(n > 0 ? ICONS.phone_missed : ICONS.phone)}<div role="button" tabindex="0"><div class="k">${this._t(
        "calls"
      )}</div><div class="v">${value}</div></div>${reset}</div>`);
    }
    if (box.trackers.length) {
      // Unavailable / unknown trackers are left out of the count; when none is known, the tile says so.
      const known = box.trackers.filter((id) => !noValue(this._s(id)));
      const home = known.filter((id) => this._s(id).state === "home").length;
      tiles.push(`<div class="tile svc ${known.length ? "ok" : "off"}" data-key="devices"><span>${svgIcon(ICONS.devices)}</span><div><div class="k">${this._t(
        "devices_short"
      )}</div><div class="v">${known.length ? `${home} / ${known.length}` : this._t("unavailable")}</div></div></div>`);
    }
    if (!tiles.length) return "";
    return `<div><div class="section-title">${svgIcon(ICONS.services)}${this._t("services")}</div><div class="tiles svc-row">${tiles.join(
      ""
    )}</div></div>`;
  }
}

// ---------------------------------------------------------------------------
// Mini card
// ---------------------------------------------------------------------------

const MINI_STYLE = `
  :host::before { grid-template-columns: minmax(0, 240px); }
  .box-link { max-width: 35%; }
  .box { height: 44px; }
  @container (max-width: 260px) { .box { height: 28px; } }
  .name { font-size: 16px; }
  .content { padding: 0 12px 12px; display: flex; flex-direction: column; gap: 8px; }
  .grid2 { display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px; }
  /* Too narrow for two rates side by side: one under the other. */
  @container (max-width: 260px) { .grid2 { grid-template-columns: minmax(0, 1fr); } }
  .tile { padding: 6px 8px; gap: 8px; }
  .tile .v { font-size: 14px; }
  .foot { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 4px 8px; font-size: 12px;
          color: var(--secondary-text-color); margin-top: 2px; }
  .foot span { display: inline-flex; align-items: center; gap: 3px; }
  .foot .icon { width: 14px; height: 14px; }
  .foot .ok .icon { color: color-mix(in srgb, var(--ibc-ok) 60%, var(--primary-text-color)); }
  .foot .warn { color: color-mix(in srgb, var(--ibc-warn) 50%, var(--primary-text-color)); }
  .foot .crit { color: color-mix(in srgb, var(--ibc-crit) 50%, var(--primary-text-color)); }
  .foot .reset { display: grid; place-items: center; width: 18px; height: 18px; padding: 0; margin-left: 3px; box-sizing: border-box;
    border: 1px solid color-mix(in srgb, var(--primary-text-color, #212121) 18%, transparent); border-radius: 50%; cursor: pointer;
    color: color-mix(in srgb, var(--ibc-warn) 60%, var(--primary-text-color)); background: transparent; }
  .foot .reset:hover { background: color-mix(in srgb, var(--ibc-warn) 8%, transparent); border-color: color-mix(in srgb, var(--ibc-warn) 40%, transparent); }
  .foot .reset .icon { width: 12px; height: 12px; }
  .foot .toggle { margin-left: 3px; width: 24px; height: 14px; }
  .foot .toggle::after { width: 7px; height: 7px; }
  .foot .toggle[aria-checked="true"]::after { transform: translateX(10px); }
`;

// The detail button (top right, `zoom: false` removes it) switches the mini card to the full card, with the
// same configuration, and back; a click anywhere outside the card (or a dialog opened from it) brings it back too.
class InternetBoxMiniCard extends InternetBoxCard {
  static getConfigElement() {
    return document.createElement("internet-box-mini-card-editor");
  }

  constructor() {
    super();
    this._zoomed = false;
    this.shadowRoot.addEventListener("click", (ev) => {
      if (!ev.composedPath().some((n) => n.classList?.contains("zoom"))) return;
      ev.stopPropagation();
      this._zoom(!this._zoomed);
      // Keyboard use (Enter / Space: no click count) keeps the focus on the button of the new view.
      // The button is a new element after the re-render: moving the focus to it must not scroll the page.
      if (ev.detail === 0) this.shadowRoot.querySelector(".zoom")?.focus({ preventScroll: true });
    });
    this._onOutside = (ev) => {
      const path = ev.composedPath();
      // The click that closed the restart popup only closes it.
      if (ev === this._dialogClosingClick) return;
      if (this._zoomed && !path.includes(this) && !inDialog(path)) this._zoom(false);
    };
  }

  connectedCallback() {
    super.connectedCallback?.();
    (this._onOutsideWatch ??= watchOutside(this, (ev) => this._onOutside(ev))).on();
    // Back on the page after leaving it: rendered again in its default state.
    this._update?.();
  }

  disconnectedCallback() {
    super.disconnectedCallback?.();
    this._onOutsideWatch?.off();
    // Left (another dashboard view, a conditional card hidden): back to the default state, so that the card does
    // not come back unfolded or with its popup open.
    this._zoomed = false;
  }

  getCardSize() {
    return this._zoomed ? super.getCardSize() : 3;
  }

  getGridOptions() {
    return this._zoomed ? super.getGridOptions() : { columns: 6, min_columns: 6 };
  }

  _zoom(on) {
    if (this._zoomed === on) return;
    this._zoomed = on;
    this._update();
  }

  _headerEnd() {
    if (this._config.zoom === false) return "";
    const label = esc(this._t(this._zoomed ? "zoom_out" : "zoom_in"));
    return `<button class="zoom" title="${label}" aria-label="${label}">${svgIcon(this._zoomed ? ICONS.collapse : ICONS.expand)}</button>`;
  }

  _render() {
    return this._zoomed ? super._render() : this._renderMini();
  }

  _renderMini() {
    const box = boxFor(this._hass, this._config);
    if (!box.id) return this._noBox();
    const c = this._config;
    const sc = box.scalars;
    const parts = [];
    if (c.show_network !== false && (sc.rate_down || sc.rate_up || sc.sync_down || sc.sync_up)) {
      // The same 24 h curves as the full card, behind the compact rate tiles.
      const hist = c.show_history === false ? null : this._history([sc.rate_down, sc.rate_up].filter(Boolean));
      parts.push(`<div class="grid2">${this._rateTiles(sc, hist)}</div>`);
    }
    const foot = [];
    const router = this._s(sc.router);
    const link = this._link(box);
    if (link) {
      // The kind of line when the link is up or plainly down (coloured), the reason when the DSL line gives one.
      const text =
        link.cls === "off" ? this._t("unavailable") : (["online", "offline"].includes(link.key) && link.type) || this._t(link.key).toUpperCase();
      foot.push(`<span class="clickable ${link.cls}" role="button" tabindex="0" data-key="router" data-entity="${link.entity}"><span class="dot"></span>&nbsp;${esc(
        text
      )}</span>`);
    }
    if (c.show_system !== false && box.temps.length) {
      let hottest = null;
      for (const tmp of box.temps) {
        const v = temperature(this._s(tmp.id));
        if (v.c !== null && (!hottest || v.c > hottest.c)) hottest = { ...v, id: tmp.id };
      }
      if (hottest)
        foot.push(`<span class="clickable ${this._level(hottest.c, "temp")}" role="button" tabindex="0" data-key="hottest" data-entity="${hottest.id}">${svgIcon(ICONS.temp)}${Math.round(
          hottest.raw
        )}${esc(hottest.unit)}</span>`);
    }
    const wifi = this._s(sc.wifi);
    if (wifi) {
      // Unavailable: a neutral Wi-Fi icon and "—", the state in the tooltip and accessible name.
      const on = wifi.state === "on";
      const unknown = noValue(wifi);
      const label = unknown ? ` title="${esc(`${this._t("wifi")} · ${this._t("unavailable")}`)}" aria-label="${esc(`${this._t("wifi")} · ${this._t("unavailable")}`)}"` : "";
      foot.push(`<span class="clickable ${on ? "ok" : unknown ? "off" : ""}" data-key="${wifi.entity_id}" data-entity="${wifi.entity_id}"><span role="button" tabindex="0"${label}>${svgIcon(
        on || unknown ? ICONS.wifi : ICONS.wifi_off
      )}${this._t("wifi")}${unknown ? " —" : ""}</span>${this._wifiToggle(wifi)}</span>`);
    }
    // Missed calls, always shown when the box reports them: in orange with "mark as read" when there are some,
    // plain at 0, as on the Calls tile of the full card.
    const calls = this._missedCalls(sc);
    if (calls) {
      const { missed, n, reset } = calls;
      // Same as the tile of the full card: the "mark as read" button stays outside the role="button" element.
      const label = `${this._t("calls")} · ${n === null ? this._t("unavailable") : `${n} ${this._tn("missed", n)}`}`;
      foot.push(`<span class="clickable ${n > 0 ? "warn" : n === null ? "off" : ""}" data-key="${missed.entity_id}" data-entity="${missed.entity_id}" title="${esc(
        label
      )}"><span role="button" tabindex="0" aria-label="${esc(label)}">${svgIcon(n > 0 ? ICONS.phone_missed : ICONS.phone)}${n ?? "—"}</span>${reset}</span>`);
    }
    const up = this._uptime(router, box);
    if (up !== null) foot.push(`<span data-key="uptime">${svgIcon(ICONS.timer)}${fmtUptime(up, this._hass, this._config)}</span>`);
    return `<style>${BASE_STYLE}${MINI_STYLE}${c.illustration !== false ? BANNER_STYLE : ""}</style>
      <ha-card style="--ibc-red:${brandOf(box, this._config).color}">
        ${this._header(box, false)}
        <div class="content">
          ${parts.join("")}
          ${foot.length ? `<div class="foot">${foot.join("")}</div>` : ""}
        </div>
      </ha-card>`;
  }
}

// ---------------------------------------------------------------------------
// Visual editors (ha-form)
// ---------------------------------------------------------------------------

class InternetBoxEditorBase extends HTMLElement {
  static get toggles() {
    return [];
  }

  setConfig(config) {
    this._config = normalizeConfig(config);
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  _schema() {
    const boxOptions = this._hass ? listBoxes(this._hass) : [];
    const tr = (k) => t(this._hass, this._config, k);
    const box = this._hass ? discover(this._hass, this._config.box) : undefined;
    const detected = box ? detectModel(box) : undefined;
    const autoModel = detected ? `${tr("model_auto")} (${detected.name})` : tr("model_auto");
    return [
      {
        name: "box",
        selector: { select: { mode: "dropdown", custom_value: true, options: boxOptions } },
      },
      { name: "title", selector: { text: {} } },
      {
        name: "model",
        selector: {
          select: {
            mode: "dropdown",
            options: [
              { value: "", label: autoModel },
              ...(box?.operator?.models ?? MODELS).map((m) => ({ value: m.id, label: m.name })),
            ],
          },
        },
      },
      { name: "admin_url", selector: { text: { type: "url" } } },
      // The entity whose history gives the outages (show_outages), else the status pill's.
      ...(this.constructor.toggles.includes("show_outages") ? [{ name: "outage_entity", selector: { entity: { domain: ["binary_sensor", "device_tracker", "sensor"] } } }] : []),
      {
        type: "grid",
        name: "",
        schema: [
          { name: "show_title", selector: { boolean: {} } },
          { name: "show_subtitle", selector: { boolean: {} } },
          { name: "show_image", selector: { boolean: {} } },
          { name: "show_logo", selector: { boolean: {} } },
          { name: "illustration", selector: { boolean: {} } },
          ...this.constructor.toggles.map((name) => ({ name, selector: { boolean: {} } })),
        ],
      },
      // Day / night picture of the illustrated header: automatic (Home Assistant's theme) unless forced.
      {
        name: "illustration_theme",
        selector: { select: { mode: "dropdown", options: ["auto", "day", "night"].map((v) => ({ value: v, label: tr(`theme_${v}`) })) } },
      },
      // Warning / critical thresholds, shown at their default values.
      {
        type: "grid",
        name: "",
        schema: Object.keys(THRESHOLDS).map((name) => ({
          name,
          selector: { number: { min: 0, max: name.startsWith("temp") ? 150 : 100, step: 1, mode: "box", unit_of_measurement: name.startsWith("temp") ? "°C" : "%" } },
        })),
      },
      // Sensors of the user's choice: the box's rates, and another speed test than Speedtest.net (LibreSpeed…). Saved under
      // `entities`, as the YAML option (which takes the other box values too).
      {
        type: "expandable",
        name: "entities",
        title: tr("entities"),
        schema: [
          ...["rate_down", "rate_up"].map((name) => ({ name, selector: { entity: { domain: "sensor" } } })),
          {
            type: "expandable",
            name: "speedtest",
            title: tr("speedtest"),
            schema: [
              ...SPEEDTEST_KEYS.map((name) => ({ name, selector: { entity: { domain: "sensor" } } })),
              { name: "run", selector: { entity: { domain: ["button", "input_button", "script", "automation"] } } },
            ],
          },
        ],
      },
      {
        name: "rate_unit",
        selector: {
          select: {
            mode: "dropdown",
            options: [
              { value: "bytes", label: tr("unit_bytes") },
              { value: "bits", label: tr("unit_bits") },
            ],
          },
        },
      },
      {
        name: "language",
        selector: {
          select: {
            mode: "dropdown",
            options: [
              { value: "", label: tr("lang_auto") },
              { value: "en", label: "English" },
              { value: "fr", label: "Français" },
              { value: "de", label: "Deutsch" },
              { value: "es", label: "Español" },
              { value: "sr", label: "Српски" },
              { value: "sr-Latn", label: "Srpski (latinica)" },
              { value: "it", label: "Italiano" },
              { value: "nl", label: "Nederlands" },
              { value: "pt", label: "Português (Portugal)" },
              { value: "pl", label: "Polski" },
              { value: "ro", label: "Română" },
              { value: "da", label: "Dansk" },
              { value: "sv", label: "Svenska" },
              { value: "bg", label: "Български" },
              { value: "ru", label: "Русский" },
              { value: "uk", label: "Українська" },
              { value: "hu", label: "Magyar" },
              { value: "sk", label: "Slovenčina" },
              { value: "cs", label: "Čeština" },
              { value: "sl", label: "Slovenščina" },
              { value: "lv", label: "Latviešu" },
              { value: "el", label: "Ελληνικά" },
            ],
          },
        },
      },
    ];
  }

  _render() {
    if (!this._hass || !this._config) return;
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.addEventListener("value-changed", (ev) => {
        ev.stopPropagation();
        const config = { ...ev.detail.value, entities: cleanEntities(ev.detail.value.entities) };
        // Another box of another operator: a model picked for the former one is not among the new operator's
        // models (and would be silently ignored), so it is cleared.
        if (config.box !== this._config.box && config.model) {
          const models = discover(this._hass, config.box).operator?.models ?? MODELS;
          if (!models.some((m) => m.id === config.model)) delete config.model;
        }
        for (const [k, v] of Object.entries(config)) {
          // Keep the YAML minimal: drop empty values and options left at their default.
          if (
            v === "" ||
            v === undefined ||
            v === null ||
            ((k.startsWith("show_") || k === "zoom" || k === "illustration") && k !== "show_outages" && v === true) ||
            // The outages section is off unless asked for.
            (k === "show_outages" && v === false) ||
            (k === "illustration_theme" && v === "auto") ||
            (k === "rate_unit" && v === "bytes") ||
            THRESHOLDS[k] === v
          )
            delete config[k];
        }
        this._config = config;
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
      });
      this.appendChild(this._form);
    }
    // No box set: the card shows the first one found, so the editor selects it and writes it to the config.
    if (!this._config.box) {
      const first = listBoxes(this._hass)[0]?.value;
      if (first) {
        this._config = { ...this._config, box: first };
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: this._config }, bubbles: true, composed: true }));
      }
    }
    const data = { rate_unit: "bytes", model: "", illustration_theme: "auto", ...THRESHOLDS, ...this._config };
    for (const name of ["show_title", "show_subtitle", "show_image", "show_logo", "illustration", ...this.constructor.toggles]) if (data[name] === undefined) data[name] = name !== "show_outages";
    this._form.hass = this._hass;
    // A new data object re-renders the whole form: handed over only when the config changed, not on every state change.
    if (this._dataFor !== this._config) {
      this._dataFor = this._config;
      this._form.data = data;
    }
    // The schema is rebuilt on every hass update (every state change) but only handed to the form when its
    // options (boxes, models, detected model, language) changed, so ha-form does not re-render for nothing. It carries
    // translated option labels: it is set again once the language's translations have loaded after a first render in
    // English, with new label functions so that the field names are translated again as well.
    const schema = this._schema();
    const key = JSON.stringify([lang(this._hass, this._config), schema]);
    if (key !== this._schemaKey) {
      this._schemaKey = key;
      // The pickers of `entities` share their names with no other field: their own labels.
      this._form.computeLabel = (s) => t(this._hass, this._config, EDITOR_ENTITIES.has(s.name) ? `ent_${s.name}` : s.name);
      this._form.computeHelper = (s) => (STRINGS.en[`${s.name}_helper`] ? t(this._hass, this._config, `${s.name}_helper`) : undefined);
      this._form.schema = schema;
    }
  }
}

class InternetBoxCardEditor extends InternetBoxEditorBase {
  static get toggles() {
    return ["show_network", "show_history", "show_speedtest", "show_outages", "show_system", "show_storage", "show_services"];
  }
}

class InternetBoxMiniCardEditor extends InternetBoxEditorBase {
  static get toggles() {
    // The detail view is the full card: its sections' options too (README: "both").
    return ["show_network", "show_history", "show_speedtest", "show_outages", "show_system", "show_storage", "show_services", "zoom"];
  }
}

// ---------------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------------

const define = (name, cls) => {
  if (!customElements.get(name)) pickerDefine(name, cls);
};
define("internet-box-card", InternetBoxCard);
define("internet-box-mini-card", InternetBoxMiniCard);
// Former types, kept so that existing dashboards keep working: same cards under another name. A custom element class
// can only be defined once, hence the subclasses.
for (const [name, base] of [
  ["freebox-card", InternetBoxCard],
  ["freebox-mini-card", InternetBoxMiniCard],
])
  define(name, class extends base {});
define("internet-box-card-editor", InternetBoxCardEditor);
define("internet-box-mini-card-editor", InternetBoxMiniCardEditor);

localCards = localCards || [];
for (const card of [
  {
    type: "internet-box-card",
    name: "Internet Box Card",
    description: "Monitor an internet box (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink): download / upload, temperatures, fans, storage, Wi-Fi, calls and connected devices.",
  },
  {
    type: "internet-box-mini-card",
    name: "Internet Box Mini Card",
    description: "Compact internet box overview (Freebox, Livebox, SFR Box, Bbox, FRITZ!Box, Vodafone Station, Swisscom, Sagemcom F@st, Huawei LTE, ZTE Hyperbox, Starlink): download / upload, connection, temperature, Wi-Fi and uptime, with a button to show the full card.",
  },
]) {
  if (!localCards.some((c) => c.type === card.type))
    localCards.push({ ...card, preview: true, documentationURL: "https://github.com/juju35/ha-internet-box-card" });
}

console.info(
  `%c INTERNET-BOX-CARD %c v${VERSION} `,
  "color: white; background: #455a64; font-weight: 700;",
  "color: #455a64; background: white; font-weight: 700;"
);

export const instances = listBoxes;
