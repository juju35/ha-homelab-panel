// Private registry keeps dashboard resources and panel versions independent.
let localCards = [];
const hlRegistry = globalThis.customElements;
const customElements = {
  get: tag => hlRegistry.get("hl2-" + tag),
  define: (tag, cls, opts) => hlRegistry.define("hl2-" + tag, cls, opts)
};
/*! ha-media-server-card v1.1.2 — https://github.com/juju35/ha-media-server-card */
{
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

/**
 * Shared by the media server cards (its names are used by the other src/ files): the server's sessions, counts and lists, i18n helpers,
 * the base card (header, tiles, tap / hold), the mini card, the visual editor and the common styles. Same base as ha-room-card.
 * https://github.com/juju35/ha-media-server-card
 */
const RC_VERSION = "1.1.2";

const RC_HOLD_MS = 500;
const RC_MOVE_PX = 8;
// A held arrow key repeats some 30 times a second: one brightness step every RC_REPEAT_MS at most.
const RC_REPEAT_MS = 150;

// ── Overviews ────────────────────────────────────────────────────────────────
// Shared by room-overview-card and room-environment-overview-card.

// The zoom / detail button: the same icons on the overviews and the mini cards.
const rcZoomIcon = (card) => (card._zoomed ? "mdi:arrow-collapse" : "mdi:arrow-expand");

// Back to the compact view (mini card, or overview showing the rooms needing a look), when zoomed in.
const rcUnzoom = (card) => {
  if (!card._zoomed) return;
  card._zoomed = false;
  card._sig = null;
  card._render();
};

// True for a click outside `card` that is not in a dialog opened from it (more-info, say): it folds the card back.
const rcOutside = (card, ev) => !ev.composedPath().includes(card) && !rcInDialog(ev);

// "A click elsewhere" is caught on the pointer, not only on the click event: on iOS (Safari and the companion app)
// a tap on something that is not clickable (the background, an empty spot, a card with no action) sends no click to
// the page. The handler runs when the press and the release are both outside the card (a slider dragged out of the
// card does not count), and a scroll does not count (the browser cancels the pointer); keyboard clicks still go
// through the click event. The handler keeps its own checks (outside of the card, not in a dialog).
const watchOutside = (card, handler) => {
  let downOutside = false;
  const onDown = (ev) => {
    downOutside = !ev.composedPath().includes(card);
  };
  const onUp = (ev) => {
    if (downOutside) handler(ev);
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
    // A tap (press and release at the same spot), for the tests.
    tap(ev) {
      onDown(ev);
      onUp(ev);
    },
  };
};

// A click on the detail button: every room, or back to the rooms needing a look. True when handled.
const rcZoomClick = (card, ev) => {
  if (!ev.target.closest?.(".zoom")) return false;
  ev.stopPropagation();
  card._zoomed = !card._zoomed;
  card._sig = null;
  card._render();
  if (ev.detail === 0) card.shadowRoot.querySelector(".zoom")?.focus({ preventScroll: true });
  return true;
};

// Strings shared by the cards; a card's own dictionary wins over these.
const RC_I18N = {
  en: {
    unavailable: "Unavailable",
    turn_all_off: "Turn everything off",
    ed_title: "Title",
    ed_show_title: "Show title",
    ed_advanced: "Advanced",
    ed_language: "Language",
    ed_language_helper: "Empty: the Home Assistant language",
    ed_language_auto: "Automatic",
    ed_navigation_path: "Navigation path",
    err_config: "Set `area` or `entities`",
    zoom_in: "Show the full card",
    zoom_out: "Back to the compact view",
    ed_zoom: "Zoom button",
    ed_zoom_helper: "Switches the mini card to the full card and back",
  },
  fr: {
    unavailable: "Indisponible",
    turn_all_off: "Tout éteindre",
    ed_title: "Titre",
    ed_show_title: "Afficher le titre",
    ed_advanced: "Avancé",
    ed_language: "Langue",
    ed_language_helper: "Vide : la langue de Home Assistant",
    ed_language_auto: "Automatique",
    ed_navigation_path: "Chemin de navigation",
    err_config: "Définis `area` ou `entities`",
    zoom_in: "Afficher la carte complète",
    zoom_out: "Revenir à la vue compacte",
    ed_zoom: "Bouton zoom",
    ed_zoom_helper: "Bascule la mini-carte en carte complète, et inversement",
  },
  de: {
    unavailable: "Nicht verfügbar",
    turn_all_off: "Alles ausschalten",
    ed_title: "Titel",
    ed_show_title: "Titel anzeigen",
    ed_advanced: "Erweitert",
    ed_language: "Sprache",
    ed_language_helper: "Leer: die Sprache von Home Assistant",
    ed_language_auto: "Automatisch",
    ed_navigation_path: "Navigationspfad",
    err_config: "Lege `area` oder `entities` fest",
    zoom_in: "Vollständige Karte anzeigen",
    zoom_out: "Zurück zur kompakten Ansicht",
    ed_zoom: "Zoom-Schaltfläche",
    ed_zoom_helper: "Wechselt von der Mini-Karte zur vollständigen Karte und zurück",
  },
  es: {
    unavailable: "No disponible",
    turn_all_off: "Apagar todo",
    ed_title: "Título",
    ed_show_title: "Mostrar el título",
    ed_advanced: "Avanzado",
    ed_language: "Idioma",
    ed_language_helper: "Vacío: el idioma de Home Assistant",
    ed_language_auto: "Automático",
    ed_navigation_path: "Ruta de navegación",
    err_config: "Define `area` o `entities`",
    zoom_in: "Mostrar la tarjeta completa",
    zoom_out: "Volver a la vista compacta",
    ed_zoom: "Botón de zoom",
    ed_zoom_helper: "Cambia de la minitarjeta a la tarjeta completa y viceversa",
  },
  sr: {
    unavailable: "Недоступно",
    turn_all_off: "Искључи све",
    ed_title: "Наслов",
    ed_show_title: "Прикажи наслов",
    ed_advanced: "Напредно",
    ed_language: "Језик",
    ed_language_helper: "Празно: језик Home Assistant-а",
    ed_language_auto: "Аутоматски",
    ed_navigation_path: "Путања за навигацију",
    err_config: "Подесите `area` или `entities`",
    zoom_in: "Прикажи целу картицу",
    zoom_out: "Назад на компактни приказ",
    ed_zoom: "Дугме за увећање",
    ed_zoom_helper: "Пребацује мини картицу на пун приказ и назад",
  },
  "sr-Latn": {
    unavailable: "Nedostupno",
    turn_all_off: "Isključi sve",
    ed_title: "Naslov",
    ed_show_title: "Prikaži naslov",
    ed_advanced: "Napredno",
    ed_language: "Jezik",
    ed_language_helper: "Prazno: jezik Home Assistant-a",
    ed_language_auto: "Automatski",
    ed_navigation_path: "Putanja za navigaciju",
    err_config: "Podesite `area` ili `entities`",
    zoom_in: "Prikaži celu karticu",
    zoom_out: "Nazad na kompaktni prikaz",
    ed_zoom: "Dugme za uvećanje",
    ed_zoom_helper: "Prebacuje mini karticu na pun prikaz i nazad",
  },
  it: {
    unavailable: "Non disponibile",
    turn_all_off: "Spegni tutto",
    ed_title: "Titolo",
    ed_show_title: "Mostra il titolo",
    ed_advanced: "Avanzate",
    ed_language: "Lingua",
    ed_language_helper: "Vuoto: la lingua di Home Assistant",
    ed_language_auto: "Automatica",
    ed_navigation_path: "Percorso di navigazione",
    err_config: "Imposta `area` o `entities`",
    zoom_in: "Mostra la scheda completa",
    zoom_out: "Torna alla vista compatta",
    ed_zoom: "Pulsante zoom",
    ed_zoom_helper: "Passa dalla mini scheda alla scheda completa e viceversa",
  },
  nl: {
    unavailable: "Niet beschikbaar",
    turn_all_off: "Alles uitschakelen",
    ed_title: "Titel",
    ed_show_title: "Titel tonen",
    ed_advanced: "Geavanceerd",
    ed_language: "Taal",
    ed_language_helper: "Leeg: de taal van Home Assistant",
    ed_language_auto: "Automatisch",
    ed_navigation_path: "Navigatiepad",
    err_config: "Stel `area` of `entities` in",
    zoom_in: "Volledige kaart tonen",
    zoom_out: "Terug naar de compacte weergave",
    ed_zoom: "Zoomknop",
    ed_zoom_helper: "Schakelt de minikaart naar de volledige kaart en terug",
  },
  pt: {
    unavailable: "Indisponível",
    turn_all_off: "Desligar tudo",
    ed_title: "Título",
    ed_show_title: "Mostrar o título",
    ed_advanced: "Avançado",
    ed_language: "Idioma",
    ed_language_helper: "Vazio: o idioma do Home Assistant",
    ed_language_auto: "Automático",
    ed_navigation_path: "Caminho de navegação",
    err_config: "Defina `area` ou `entities`",
    zoom_in: "Mostrar o cartão completo",
    zoom_out: "Voltar à vista compacta",
    ed_zoom: "Botão de zoom",
    ed_zoom_helper: "Alterna entre o minicartão e o cartão completo",
  },
  pl: {
    unavailable: "Niedostępne",
    turn_all_off: "Wyłącz wszystko",
    ed_title: "Tytuł",
    ed_show_title: "Pokaż tytuł",
    ed_advanced: "Zaawansowane",
    ed_language: "Język",
    ed_language_helper: "Puste: język Home Assistanta",
    ed_language_auto: "Automatyczny",
    ed_navigation_path: "Ścieżka nawigacji",
    err_config: "Ustaw `area` lub `entities`",
    zoom_in: "Pokaż pełną kartę",
    zoom_out: "Wróć do widoku kompaktowego",
    ed_zoom: "Przycisk powiększenia",
    ed_zoom_helper: "Przełącza minikartę na pełną kartę i z powrotem",
  },
  ro: {
    unavailable: "Indisponibil",
    turn_all_off: "Oprește tot",
    ed_title: "Titlu",
    ed_show_title: "Afișează titlul",
    ed_advanced: "Avansat",
    ed_language: "Limbă",
    ed_language_helper: "Gol: limba Home Assistant",
    ed_language_auto: "Automată",
    ed_navigation_path: "Cale de navigare",
    err_config: "Setează `area` sau `entities`",
    zoom_in: "Afișează cardul complet",
    zoom_out: "Înapoi la vizualizarea compactă",
    ed_zoom: "Buton de zoom",
    ed_zoom_helper: "Comută între mini-card și cardul complet",
  },
  da: {
    unavailable: "Utilgængelig",
    turn_all_off: "Sluk alt",
    ed_title: "Titel",
    ed_show_title: "Vis titel",
    ed_advanced: "Avanceret",
    ed_language: "Sprog",
    ed_language_helper: "Tomt: Home Assistants sprog",
    ed_language_auto: "Automatisk",
    ed_navigation_path: "Navigationssti",
    err_config: "Angiv `area` eller `entities`",
    zoom_in: "Vis hele kortet",
    zoom_out: "Tilbage til den kompakte visning",
    ed_zoom: "Zoomknap",
    ed_zoom_helper: "Skifter fra minikortet til hele kortet og tilbage",
  },
  sv: {
    unavailable: "Ej tillgänglig",
    turn_all_off: "Stäng av allt",
    ed_title: "Titel",
    ed_show_title: "Visa rubrik",
    ed_advanced: "Avancerat",
    ed_language: "Språk",
    ed_language_helper: "Tomt: Home Assistants språk",
    ed_language_auto: "Automatiskt",
    ed_navigation_path: "Navigeringssökväg",
    err_config: "Ange `area` eller `entities`",
    zoom_in: "Visa hela kortet",
    zoom_out: "Tillbaka till kompakt vy",
    ed_zoom: "Zoomknapp",
    ed_zoom_helper: "Växlar mellan minikortet och hela kortet",
  },
  bg: {
    unavailable: "Недостъпно",
    turn_all_off: "Изключи всичко",
    ed_title: "Заглавие",
    ed_show_title: "Показване на заглавието",
    ed_advanced: "Разширени",
    ed_language: "Език",
    ed_language_helper: "Празно: езикът на Home Assistant",
    ed_language_auto: "Автоматично",
    ed_navigation_path: "Път за навигация",
    err_config: "Задайте `area` или `entities`",
    zoom_in: "Покажи пълната карта",
    zoom_out: "Обратно към компактния изглед",
    ed_zoom: "Бутон за увеличение",
    ed_zoom_helper: "Превключва от мини картата към пълната карта и обратно",
  },
  ru: {
    unavailable: "Недоступно",
    turn_all_off: "Выключить всё",
    ed_title: "Заголовок",
    ed_show_title: "Показывать заголовок",
    ed_advanced: "Дополнительно",
    ed_language: "Язык",
    ed_language_helper: "Пусто: язык Home Assistant",
    ed_language_auto: "Автоматически",
    ed_navigation_path: "Путь навигации",
    err_config: "Укажите `area` или `entities`",
    zoom_in: "Показать полную карточку",
    zoom_out: "Вернуться к компактному виду",
    ed_zoom: "Кнопка масштаба",
    ed_zoom_helper: "Переключает мини-карточку на полную карточку и обратно",
  },
  uk: {
    unavailable: "Недоступно",
    turn_all_off: "Вимкнути все",
    ed_title: "Заголовок",
    ed_show_title: "Показувати заголовок",
    ed_advanced: "Додатково",
    ed_language: "Мова",
    ed_language_helper: "Порожньо: мова Home Assistant",
    ed_language_auto: "Автоматично",
    ed_navigation_path: "Шлях навігації",
    err_config: "Вкажіть `area` або `entities`",
    zoom_in: "Показати повну картку",
    zoom_out: "Повернутися до компактного вигляду",
    ed_zoom: "Кнопка масштабу",
    ed_zoom_helper: "Перемикає міні-картку на повну картку й назад",
  },
  hu: {
    unavailable: "Nem elérhető",
    turn_all_off: "Minden kikapcsolása",
    ed_title: "Cím",
    ed_show_title: "Cím megjelenítése",
    ed_advanced: "Speciális",
    ed_language: "Nyelv",
    ed_language_helper: "Üres: a Home Assistant nyelve",
    ed_language_auto: "Automatikus",
    ed_navigation_path: "Navigációs útvonal",
    err_config: "Állítsd be az `area` vagy az `entities` értékét",
    zoom_in: "A teljes kártya megjelenítése",
    zoom_out: "Vissza a kompakt nézethez",
    ed_zoom: "Nagyítás gomb",
    ed_zoom_helper: "Vált a mini kártya és a teljes kártya között",
  },
  sk: {
    unavailable: "Nedostupné",
    turn_all_off: "Vypnúť všetko",
    ed_title: "Názov",
    ed_show_title: "Zobraziť názov",
    ed_advanced: "Rozšírené",
    ed_language: "Jazyk",
    ed_language_helper: "Prázdne: jazyk Home Assistanta",
    ed_language_auto: "Automaticky",
    ed_navigation_path: "Navigačná cesta",
    err_config: "Nastavte `area` alebo `entities`",
    zoom_in: "Zobraziť celú kartu",
    zoom_out: "Späť na kompaktné zobrazenie",
    ed_zoom: "Tlačidlo priblíženia",
    ed_zoom_helper: "Prepína minikartu na celú kartu a späť",
  },
  cs: {
    unavailable: "Nedostupné",
    turn_all_off: "Vypnout vše",
    ed_title: "Název",
    ed_show_title: "Zobrazit název",
    ed_advanced: "Pokročilé",
    ed_language: "Jazyk",
    ed_language_helper: "Prázdné: jazyk Home Assistanta",
    ed_language_auto: "Automaticky",
    ed_navigation_path: "Navigační cesta",
    err_config: "Nastavte `area` nebo `entities`",
    zoom_in: "Zobrazit celou kartu",
    zoom_out: "Zpět na kompaktní zobrazení",
    ed_zoom: "Tlačítko přiblížení",
    ed_zoom_helper: "Přepíná minikartu na celou kartu a zpět",
  },
  sl: {
    unavailable: "Ni na voljo",
    turn_all_off: "Izklopi vse",
    ed_title: "Naslov",
    ed_show_title: "Prikaži naslov",
    ed_advanced: "Napredno",
    ed_language: "Jezik",
    ed_language_helper: "Prazno: jezik Home Assistanta",
    ed_language_auto: "Samodejno",
    ed_navigation_path: "Navigacijska pot",
    err_config: "Nastavite `area` ali `entities`",
    zoom_in: "Prikaži celotno kartico",
    zoom_out: "Nazaj na strnjen pogled",
    ed_zoom: "Gumb za povečavo",
    ed_zoom_helper: "Preklopi mini kartico v celotno kartico in nazaj",
  },
  lv: {
    unavailable: "Nav pieejams",
    turn_all_off: "Izslēgt visu",
    ed_title: "Virsraksts",
    ed_show_title: "Rādīt virsrakstu",
    ed_advanced: "Papildu",
    ed_language: "Valoda",
    ed_language_helper: "Tukšs: Home Assistant valoda",
    ed_language_auto: "Automātiski",
    ed_navigation_path: "Navigācijas ceļš",
    err_config: "Iestatiet `area` vai `entities`",
    zoom_in: "Rādīt pilno karti",
    zoom_out: "Atpakaļ uz kompakto skatu",
    ed_zoom: "Tālummaiņas poga",
    ed_zoom_helper: "Pārslēdz mini karti uz pilno karti un atpakaļ",
  },
  el: {
    unavailable: "Μη διαθέσιμο",
    turn_all_off: "Απενεργοποίηση όλων",
    ed_title: "Τίτλος",
    ed_show_title: "Εμφάνιση τίτλου",
    ed_advanced: "Για προχωρημένους",
    ed_language: "Γλώσσα",
    ed_language_helper: "Κενό: η γλώσσα του Home Assistant",
    ed_language_auto: "Αυτόματα",
    ed_navigation_path: "Διαδρομή πλοήγησης",
    err_config: "Ορίστε `area` ή `entities`",
    zoom_in: "Εμφάνιση της πλήρους κάρτας",
    zoom_out: "Επιστροφή στη συμπαγή προβολή",
    ed_zoom: "Κουμπί ζουμ",
    ed_zoom_helper: "Εναλλάσσει τη μίνι κάρτα με την πλήρη κάρτα",
  },
};

// Strings of the media server cards; the shared ones above (editor basics) complete them.
const MS_I18N = {
  en: {
    title: "Media server",
    st_playing: "Playing: {n}",
    st_downloading: "Downloading",
    st_idle: "Idle",
    st_offline: "Unavailable",
    c_streams: "Streams",
    c_coming: "Coming up",
    c_downloads: "Downloading",
    c_requests: "Requests",
    sub_transcode: "transcoding: {n}",
    sub_next: "next {d}",
    sub_queued: "in the queue",
    sub_wanted: "wanted: {n}",
    sub_pending: "waiting for approval",
    sub_none: "nothing",
    now_playing: "Now playing",
    queue: "Queue",
    free: "{v} free",
    nothing_playing: "Nothing playing",
    nothing_coming: "Nothing coming up",
    nothing_queued: "Nothing downloading",
    nothing_requested: "No pending request",
    no_list: "The list needs the integration's actions (Home Assistant 2025.2 or later)",
    paused: "paused",
    today: "Today",
    tomorrow: "Tomorrow",
    back: "Back to the overview",
    episode: "S{s} E{e}",
    by: "by {u}",
    req_pending: "Pending",
    req_approved: "Approved",
    req_processing: "Processing",
    req_available: "Available",
    req_declined: "Declined",
    req_failed: "Failed",
    no_server: "No media server found",
    chip_next: "Next: {t} · {d}",
    ed_players: "Players",
    ed_players_helper: "The media players of the server's sessions (Jellyfin, Plex, Emby); empty: all of them",
    ed_max_items: "Items per list",
    ed_max_items_helper: "How many items each list shows",
    ed_show_requests: "Requests",
    ed_show_subtitle: "Show subtitle",
    ed_illustration: "Illustrated header",
    ed_illustration_theme: "Header theme",
    ed_theme_auto: "Automatic (follows the theme)",
    ed_theme_day: "Day",
    ed_theme_night: "Night",
    ed_animations: "Animations",
    ed_entities: "Entities (YAML)",
    ed_entities_helper: "Overrides of the found sensors, by role: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Empty: Media server",
    approve: "Approve",
    decline: "Decline",
    approve_title: "Approve “{t}”",
    decline_title: "Decline “{t}”",
    decline_confirm: "Decline the request for “{t}”?",
    decline_confirm_by: "Decline the request for “{t}” by {u}?",
    cancel: "Cancel",
    approve_failed: "Could not approve “{t}”: {e}",
    decline_failed: "Could not decline “{t}”: {e}",
    ed_requests_actions: "Approve / decline buttons",
    ed_requests_actions_helper: "On each pending request. Their actions are set in YAML: approve_action, decline_action",
  },
  fr: {
    title: "Serveur multimédia",
    st_playing: "En lecture : {n}",
    st_downloading: "Téléchargement",
    st_idle: "Au repos",
    st_offline: "Indisponible",
    c_streams: "Lectures",
    c_coming: "À venir",
    c_downloads: "Téléchargements",
    c_requests: "Demandes",
    sub_transcode: "transcodage : {n}",
    sub_next: "prochain {d}",
    sub_queued: "dans la file",
    sub_wanted: "recherchés : {n}",
    sub_pending: "en attente de validation",
    sub_none: "rien",
    now_playing: "En lecture",
    queue: "File",
    free: "{v} libres",
    nothing_playing: "Aucune lecture",
    nothing_coming: "Rien à venir",
    nothing_queued: "Aucun téléchargement",
    nothing_requested: "Aucune demande en attente",
    no_list: "La liste demande les actions de l'intégration (Home Assistant 2025.2 ou plus récent)",
    paused: "en pause",
    today: "Aujourd'hui",
    tomorrow: "Demain",
    back: "Retour à la vue d'ensemble",
    episode: "S{s} E{e}",
    by: "par {u}",
    req_pending: "En attente",
    req_approved: "Validée",
    req_processing: "En cours",
    req_available: "Disponible",
    req_declined: "Refusée",
    req_failed: "Échec",
    no_server: "Aucun serveur multimédia trouvé",
    chip_next: "Prochain : {t} · {d}",
    ed_players: "Lecteurs",
    ed_players_helper: "Les lecteurs multimédias des sessions du serveur (Jellyfin, Plex, Emby) ; vide : tous",
    ed_max_items: "Éléments par liste",
    ed_max_items_helper: "Combien d'éléments chaque liste affiche",
    ed_show_requests: "Demandes",
    ed_show_subtitle: "Afficher le sous-titre",
    ed_illustration: "En-tête illustré",
    ed_illustration_theme: "Thème de l'en-tête",
    ed_theme_auto: "Automatique (suit le thème)",
    ed_theme_day: "Jour",
    ed_theme_night: "Nuit",
    ed_animations: "Animations",
    ed_entities: "Entités (YAML)",
    ed_entities_helper: "Remplace les capteurs trouvés, par rôle : watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Vide : Serveur multimédia",
    approve: "Approuver",
    decline: "Refuser",
    approve_title: "Approuver « {t} »",
    decline_title: "Refuser « {t} »",
    decline_confirm: "Refuser la demande « {t} » ?",
    decline_confirm_by: "Refuser la demande « {t} » de {u} ?",
    cancel: "Annuler",
    approve_failed: "Impossible d’approuver « {t} » : {e}",
    decline_failed: "Impossible de refuser « {t} » : {e}",
    ed_requests_actions: "Boutons Approuver / Refuser",
    ed_requests_actions_helper: "Sur chaque demande en attente. Leurs actions se règlent en YAML : approve_action, decline_action",
  },
  de: {
    title: "Medienserver",
    st_playing: "Wiedergabe: {n}",
    st_downloading: "Download läuft",
    st_idle: "Leerlauf",
    st_offline: "Nicht verfügbar",
    c_streams: "Streams",
    c_coming: "Demnächst",
    c_downloads: "Downloads",
    c_requests: "Anfragen",
    sub_transcode: "Transkodierung: {n}",
    sub_next: "nächste {d}",
    sub_queued: "in der Warteschlange",
    sub_wanted: "gesucht: {n}",
    sub_pending: "wartet auf Freigabe",
    sub_none: "nichts",
    now_playing: "Läuft gerade",
    queue: "Warteschlange",
    free: "{v} frei",
    nothing_playing: "Keine Wiedergabe",
    nothing_coming: "Nichts demnächst",
    nothing_queued: "Kein Download",
    nothing_requested: "Keine offene Anfrage",
    no_list: "Die Liste braucht die Aktionen der Integration (Home Assistant 2025.2 oder neuer)",
    paused: "pausiert",
    today: "Heute",
    tomorrow: "Morgen",
    back: "Zurück zur Übersicht",
    episode: "S{s} E{e}",
    by: "von {u}",
    req_pending: "Offen",
    req_approved: "Genehmigt",
    req_processing: "In Bearbeitung",
    req_available: "Verfügbar",
    req_declined: "Abgelehnt",
    req_failed: "Fehlgeschlagen",
    no_server: "Kein Medienserver gefunden",
    chip_next: "Nächste: {t} · {d}",
    ed_players: "Player",
    ed_players_helper: "Die Mediaplayer der Sitzungen des Servers (Jellyfin, Plex, Emby); leer: alle",
    ed_max_items: "Einträge pro Liste",
    ed_max_items_helper: "Wie viele Einträge jede Liste zeigt",
    ed_show_requests: "Anfragen",
    ed_show_subtitle: "Untertitel anzeigen",
    ed_illustration: "Illustrierte Kopfzeile",
    ed_illustration_theme: "Design der Kopfzeile",
    ed_theme_auto: "Automatisch (folgt dem Design)",
    ed_theme_day: "Tag",
    ed_theme_night: "Nacht",
    ed_animations: "Animationen",
    ed_entities: "Entitäten (YAML)",
    ed_entities_helper: "Ersetzt die gefundenen Sensoren, nach Rolle: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Leer: Medienserver",
    approve: "Genehmigen",
    decline: "Ablehnen",
    approve_title: "„{t}“ genehmigen",
    decline_title: "„{t}“ ablehnen",
    decline_confirm: "Die Anfrage für „{t}“ ablehnen?",
    decline_confirm_by: "Die Anfrage für „{t}“ von {u} ablehnen?",
    cancel: "Abbrechen",
    approve_failed: "„{t}“ konnte nicht genehmigt werden: {e}",
    decline_failed: "„{t}“ konnte nicht abgelehnt werden: {e}",
    ed_requests_actions: "Schaltflächen Genehmigen / Ablehnen",
    ed_requests_actions_helper: "Bei jeder offenen Anfrage. Ihre Aktionen werden in YAML festgelegt: approve_action, decline_action",
  },
  es: {
    title: "Servidor multimedia",
    st_playing: "Reproduciendo: {n}",
    st_downloading: "Descargando",
    st_idle: "En reposo",
    st_offline: "No disponible",
    c_streams: "Reproducciones",
    c_coming: "Próximamente",
    c_downloads: "Descargas",
    c_requests: "Solicitudes",
    sub_transcode: "transcodificando: {n}",
    sub_next: "siguiente {d}",
    sub_queued: "en la cola",
    sub_wanted: "buscados: {n}",
    sub_pending: "esperando aprobación",
    sub_none: "nada",
    now_playing: "Reproduciendo ahora",
    queue: "Cola",
    free: "{v} libres",
    nothing_playing: "Nada en reproducción",
    nothing_coming: "Nada próximamente",
    nothing_queued: "Ninguna descarga",
    nothing_requested: "Ninguna solicitud pendiente",
    no_list: "La lista necesita las acciones de la integración (Home Assistant 2025.2 o posterior)",
    paused: "en pausa",
    today: "Hoy",
    tomorrow: "Mañana",
    back: "Volver a la vista general",
    episode: "T{s} E{e}",
    by: "por {u}",
    req_pending: "Pendiente",
    req_approved: "Aprobada",
    req_processing: "En curso",
    req_available: "Disponible",
    req_declined: "Rechazada",
    req_failed: "Fallida",
    no_server: "No se encontró ningún servidor multimedia",
    chip_next: "Siguiente: {t} · {d}",
    ed_players: "Reproductores",
    ed_players_helper: "Los reproductores multimedia de las sesiones del servidor (Jellyfin, Plex, Emby); vacío: todos",
    ed_max_items: "Elementos por lista",
    ed_max_items_helper: "Cuántos elementos muestra cada lista",
    ed_show_requests: "Solicitudes",
    ed_show_subtitle: "Mostrar subtítulo",
    ed_illustration: "Encabezado ilustrado",
    ed_illustration_theme: "Tema del encabezado",
    ed_theme_auto: "Automático (sigue el tema)",
    ed_theme_day: "Día",
    ed_theme_night: "Noche",
    ed_animations: "Animaciones",
    ed_entities: "Entidades (YAML)",
    ed_entities_helper: "Sustituye los sensores encontrados, por rol: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Vacío: Servidor multimedia",
    approve: "Aprobar",
    decline: "Rechazar",
    approve_title: "Aprobar «{t}»",
    decline_title: "Rechazar «{t}»",
    decline_confirm: "¿Rechazar la solicitud de «{t}»?",
    decline_confirm_by: "¿Rechazar la solicitud de «{t}» de {u}?",
    cancel: "Cancelar",
    approve_failed: "No se pudo aprobar «{t}»: {e}",
    decline_failed: "No se pudo rechazar «{t}»: {e}",
    ed_requests_actions: "Botones Aprobar / Rechazar",
    ed_requests_actions_helper: "En cada solicitud pendiente. Sus acciones se configuran en YAML: approve_action, decline_action",
  },
  sr: {
    title: "Медијски сервер",
    st_playing: "Репродукује: {n}",
    st_downloading: "Преузимање",
    st_idle: "Мирује",
    st_offline: "Недоступно",
    c_streams: "Стримови",
    c_coming: "Ускоро",
    c_downloads: "Преузимања",
    c_requests: "Захтеви",
    sub_transcode: "транскодовање: {n}",
    sub_next: "следеће {d}",
    sub_queued: "у реду",
    sub_wanted: "тражено: {n}",
    sub_pending: "чека одобрење",
    sub_none: "ништа",
    now_playing: "Тренутно се пушта",
    queue: "Ред",
    free: "{v} слободно",
    nothing_playing: "Ништа се не пушта",
    nothing_coming: "Ништа ускоро",
    nothing_queued: "Нема преузимања",
    nothing_requested: "Нема захтева на чекању",
    no_list: "Листи су потребне акције интеграције (Home Assistant 2025.2 или новији)",
    paused: "паузирано",
    today: "Данас",
    tomorrow: "Сутра",
    back: "Назад на преглед",
    episode: "С{s} Е{e}",
    by: "од {u}",
    req_pending: "На чекању",
    req_approved: "Одобрено",
    req_processing: "У току",
    req_available: "Доступно",
    req_declined: "Одбијено",
    req_failed: "Неуспело",
    no_server: "Није пронађен медијски сервер",
    chip_next: "Следеће: {t} · {d}",
    ed_players: "Плејери",
    ed_players_helper: "Медијски плејери сесија сервера (Jellyfin, Plex, Emby); празно: сви",
    ed_max_items: "Ставки по листи",
    ed_max_items_helper: "Колико ставки приказује свака листа",
    ed_show_requests: "Захтеви",
    ed_show_subtitle: "Прикажи поднаслов",
    ed_illustration: "Илустровано заглавље",
    ed_illustration_theme: "Тема заглавља",
    ed_theme_auto: "Аутоматски (прати тему)",
    ed_theme_day: "Дан",
    ed_theme_night: "Ноћ",
    ed_animations: "Анимације",
    ed_entities: "Ентитети (YAML)",
    ed_entities_helper: "Замењује пронађене сензоре, по улози: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Празно: Медијски сервер",
    approve: "Одобри",
    decline: "Одбиј",
    approve_title: "Одобри „{t}”",
    decline_title: "Одбиј „{t}”",
    decline_confirm: "Одбити захтев за „{t}”?",
    decline_confirm_by: "Одбити захтев за „{t}” од {u}?",
    cancel: "Откажи",
    approve_failed: "Није могуће одобрити „{t}”: {e}",
    decline_failed: "Није могуће одбити „{t}”: {e}",
    ed_requests_actions: "Дугмад Одобри / Одбиј",
    ed_requests_actions_helper: "На сваком захтеву на чекању. Њихове радње се подешавају у YAML-у: approve_action, decline_action",
  },
  "sr-Latn": {
    title: "Medijski server",
    st_playing: "Reprodukuje: {n}",
    st_downloading: "Preuzimanje",
    st_idle: "Miruje",
    st_offline: "Nedostupno",
    c_streams: "Strimovi",
    c_coming: "Uskoro",
    c_downloads: "Preuzimanja",
    c_requests: "Zahtevi",
    sub_transcode: "transkodovanje: {n}",
    sub_next: "sledeće {d}",
    sub_queued: "u redu",
    sub_wanted: "traženo: {n}",
    sub_pending: "čeka odobrenje",
    sub_none: "ništa",
    now_playing: "Trenutno se pušta",
    queue: "Red",
    free: "{v} slobodno",
    nothing_playing: "Ništa se ne pušta",
    nothing_coming: "Ništa uskoro",
    nothing_queued: "Nema preuzimanja",
    nothing_requested: "Nema zahteva na čekanju",
    no_list: "Listi su potrebne akcije integracije (Home Assistant 2025.2 ili noviji)",
    paused: "pauzirano",
    today: "Danas",
    tomorrow: "Sutra",
    back: "Nazad na pregled",
    episode: "S{s} E{e}",
    by: "od {u}",
    req_pending: "Na čekanju",
    req_approved: "Odobreno",
    req_processing: "U toku",
    req_available: "Dostupno",
    req_declined: "Odbijeno",
    req_failed: "Neuspelo",
    no_server: "Nije pronađen medijski server",
    chip_next: "Sledeće: {t} · {d}",
    ed_players: "Plejeri",
    ed_players_helper: "Medijski plejeri sesija servera (Jellyfin, Plex, Emby); prazno: svi",
    ed_max_items: "Stavki po listi",
    ed_max_items_helper: "Koliko stavki prikazuje svaka lista",
    ed_show_requests: "Zahtevi",
    ed_show_subtitle: "Prikaži podnaslov",
    ed_illustration: "Ilustrovano zaglavlje",
    ed_illustration_theme: "Tema zaglavlja",
    ed_theme_auto: "Automatski (prati temu)",
    ed_theme_day: "Dan",
    ed_theme_night: "Noć",
    ed_animations: "Animacije",
    ed_entities: "Entiteti (YAML)",
    ed_entities_helper: "Zamenjuje pronađene senzore, po ulozi: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Prazno: Medijski server",
    approve: "Odobri",
    decline: "Odbij",
    approve_title: "Odobri „{t}”",
    decline_title: "Odbij „{t}”",
    decline_confirm: "Odbiti zahtev za „{t}”?",
    decline_confirm_by: "Odbiti zahtev za „{t}” od {u}?",
    cancel: "Otkaži",
    approve_failed: "Nije moguće odobriti „{t}”: {e}",
    decline_failed: "Nije moguće odbiti „{t}”: {e}",
    ed_requests_actions: "Dugmad Odobri / Odbij",
    ed_requests_actions_helper: "Na svakom zahtevu na čekanju. Njihove radnje se podešavaju u YAML-u: approve_action, decline_action",
  },
  it: {
    title: "Server multimediale",
    st_playing: "In riproduzione: {n}",
    st_downloading: "Download in corso",
    st_idle: "Inattivo",
    st_offline: "Non disponibile",
    c_streams: "Riproduzioni",
    c_coming: "In arrivo",
    c_downloads: "Download",
    c_requests: "Richieste",
    sub_transcode: "transcodifica: {n}",
    sub_next: "prossimo {d}",
    sub_queued: "in coda",
    sub_wanted: "cercati: {n}",
    sub_pending: "in attesa di approvazione",
    sub_none: "niente",
    now_playing: "In riproduzione",
    queue: "Coda",
    free: "{v} liberi",
    nothing_playing: "Nessuna riproduzione",
    nothing_coming: "Niente in arrivo",
    nothing_queued: "Nessun download",
    nothing_requested: "Nessuna richiesta in attesa",
    no_list: "L'elenco richiede le azioni dell'integrazione (Home Assistant 2025.2 o successivo)",
    paused: "in pausa",
    today: "Oggi",
    tomorrow: "Domani",
    back: "Torna alla panoramica",
    episode: "S{s} E{e}",
    by: "da {u}",
    req_pending: "In attesa",
    req_approved: "Approvata",
    req_processing: "In corso",
    req_available: "Disponibile",
    req_declined: "Rifiutata",
    req_failed: "Non riuscita",
    no_server: "Nessun server multimediale trovato",
    chip_next: "Prossimo: {t} · {d}",
    ed_players: "Lettori",
    ed_players_helper: "I lettori multimediali delle sessioni del server (Jellyfin, Plex, Emby); vuoto: tutti",
    ed_max_items: "Elementi per elenco",
    ed_max_items_helper: "Quanti elementi mostra ogni elenco",
    ed_show_requests: "Richieste",
    ed_show_subtitle: "Mostra sottotitolo",
    ed_illustration: "Intestazione illustrata",
    ed_illustration_theme: "Tema dell'intestazione",
    ed_theme_auto: "Automatico (segue il tema)",
    ed_theme_day: "Giorno",
    ed_theme_night: "Notte",
    ed_animations: "Animazioni",
    ed_entities: "Entità (YAML)",
    ed_entities_helper: "Sostituisce i sensori trovati, per ruolo: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Vuoto: Server multimediale",
    approve: "Approva",
    decline: "Rifiuta",
    approve_title: "Approva «{t}»",
    decline_title: "Rifiuta «{t}»",
    decline_confirm: "Rifiutare la richiesta di «{t}»?",
    decline_confirm_by: "Rifiutare la richiesta di «{t}» di {u}?",
    cancel: "Annulla",
    approve_failed: "Impossibile approvare «{t}»: {e}",
    decline_failed: "Impossibile rifiutare «{t}»: {e}",
    ed_requests_actions: "Pulsanti Approva / Rifiuta",
    ed_requests_actions_helper: "Su ogni richiesta in attesa. Le loro azioni si impostano in YAML: approve_action, decline_action",
  },
  nl: {
    title: "Mediaserver",
    st_playing: "Speelt af: {n}",
    st_downloading: "Downloaden",
    st_idle: "Inactief",
    st_offline: "Niet beschikbaar",
    c_streams: "Streams",
    c_coming: "Binnenkort",
    c_downloads: "Downloads",
    c_requests: "Verzoeken",
    sub_transcode: "transcoderen: {n}",
    sub_next: "volgende {d}",
    sub_queued: "in de wachtrij",
    sub_wanted: "gezocht: {n}",
    sub_pending: "wacht op goedkeuring",
    sub_none: "niets",
    now_playing: "Speelt nu",
    queue: "Wachtrij",
    free: "{v} vrij",
    nothing_playing: "Er speelt niets",
    nothing_coming: "Niets binnenkort",
    nothing_queued: "Geen download",
    nothing_requested: "Geen openstaand verzoek",
    no_list: "De lijst heeft de acties van de integratie nodig (Home Assistant 2025.2 of nieuwer)",
    paused: "gepauzeerd",
    today: "Vandaag",
    tomorrow: "Morgen",
    back: "Terug naar het overzicht",
    episode: "S{s} A{e}",
    by: "door {u}",
    req_pending: "In afwachting",
    req_approved: "Goedgekeurd",
    req_processing: "Bezig",
    req_available: "Beschikbaar",
    req_declined: "Afgewezen",
    req_failed: "Mislukt",
    no_server: "Geen mediaserver gevonden",
    chip_next: "Volgende: {t} · {d}",
    ed_players: "Spelers",
    ed_players_helper: "De mediaspelers van de sessies van de server (Jellyfin, Plex, Emby); leeg: allemaal",
    ed_max_items: "Items per lijst",
    ed_max_items_helper: "Hoeveel items elke lijst toont",
    ed_show_requests: "Verzoeken",
    ed_show_subtitle: "Ondertitel tonen",
    ed_illustration: "Geïllustreerde koptekst",
    ed_illustration_theme: "Thema van de koptekst",
    ed_theme_auto: "Automatisch (volgt het thema)",
    ed_theme_day: "Dag",
    ed_theme_night: "Nacht",
    ed_animations: "Animaties",
    ed_entities: "Entiteiten (YAML)",
    ed_entities_helper: "Vervangt de gevonden sensoren, per rol: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Leeg: Mediaserver",
    approve: "Goedkeuren",
    decline: "Afwijzen",
    approve_title: "‘{t}’ goedkeuren",
    decline_title: "‘{t}’ afwijzen",
    decline_confirm: "Het verzoek voor ‘{t}’ afwijzen?",
    decline_confirm_by: "Het verzoek voor ‘{t}’ van {u} afwijzen?",
    cancel: "Annuleren",
    approve_failed: "Kon ‘{t}’ niet goedkeuren: {e}",
    decline_failed: "Kon ‘{t}’ niet afwijzen: {e}",
    ed_requests_actions: "Knoppen Goedkeuren / Afwijzen",
    ed_requests_actions_helper: "Bij elk openstaand verzoek. Hun acties stel je in YAML in: approve_action, decline_action",
  },
  pt: {
    title: "Servidor multimédia",
    st_playing: "A reproduzir: {n}",
    st_downloading: "A transferir",
    st_idle: "Inativo",
    st_offline: "Indisponível",
    c_streams: "Reproduções",
    c_coming: "Brevemente",
    c_downloads: "Transferências",
    c_requests: "Pedidos",
    sub_transcode: "a transcodificar: {n}",
    sub_next: "próximo {d}",
    sub_queued: "na fila",
    sub_wanted: "procurados: {n}",
    sub_pending: "a aguardar aprovação",
    sub_none: "nada",
    now_playing: "A reproduzir agora",
    queue: "Fila",
    free: "{v} livres",
    nothing_playing: "Nada a reproduzir",
    nothing_coming: "Nada brevemente",
    nothing_queued: "Nenhuma transferência",
    nothing_requested: "Nenhum pedido pendente",
    no_list: "A lista precisa das ações da integração (Home Assistant 2025.2 ou posterior)",
    paused: "em pausa",
    today: "Hoje",
    tomorrow: "Amanhã",
    back: "Voltar à vista geral",
    episode: "T{s} E{e}",
    by: "por {u}",
    req_pending: "Pendente",
    req_approved: "Aprovado",
    req_processing: "Em curso",
    req_available: "Disponível",
    req_declined: "Recusado",
    req_failed: "Falhou",
    no_server: "Nenhum servidor multimédia encontrado",
    chip_next: "Próximo: {t} · {d}",
    ed_players: "Leitores",
    ed_players_helper: "Os leitores multimédia das sessões do servidor (Jellyfin, Plex, Emby); vazio: todos",
    ed_max_items: "Itens por lista",
    ed_max_items_helper: "Quantos itens cada lista mostra",
    ed_show_requests: "Pedidos",
    ed_show_subtitle: "Mostrar subtítulo",
    ed_illustration: "Cabeçalho ilustrado",
    ed_illustration_theme: "Tema do cabeçalho",
    ed_theme_auto: "Automático (segue o tema)",
    ed_theme_day: "Dia",
    ed_theme_night: "Noite",
    ed_animations: "Animações",
    ed_entities: "Entidades (YAML)",
    ed_entities_helper: "Substitui os sensores encontrados, por função: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Vazio: Servidor multimédia",
    approve: "Aprovar",
    decline: "Recusar",
    approve_title: "Aprovar «{t}»",
    decline_title: "Recusar «{t}»",
    decline_confirm: "Recusar o pedido de «{t}»?",
    decline_confirm_by: "Recusar o pedido de «{t}» feito por {u}?",
    cancel: "Cancelar",
    approve_failed: "Não foi possível aprovar «{t}»: {e}",
    decline_failed: "Não foi possível recusar «{t}»: {e}",
    ed_requests_actions: "Botões Aprovar / Recusar",
    ed_requests_actions_helper: "Em cada pedido pendente. As suas ações definem-se em YAML: approve_action, decline_action",
  },
  pl: {
    title: "Serwer multimediów",
    st_playing: "Odtwarzanie: {n}",
    st_downloading: "Pobieranie",
    st_idle: "Bezczynny",
    st_offline: "Niedostępne",
    c_streams: "Strumienie",
    c_coming: "Wkrótce",
    c_downloads: "Pobierane",
    c_requests: "Prośby",
    sub_transcode: "transkodowanie: {n}",
    sub_next: "następne {d}",
    sub_queued: "w kolejce",
    sub_wanted: "poszukiwane: {n}",
    sub_pending: "czeka na zatwierdzenie",
    sub_none: "nic",
    now_playing: "Teraz odtwarzane",
    queue: "Kolejka",
    free: "{v} wolne",
    nothing_playing: "Nic nie jest odtwarzane",
    nothing_coming: "Nic wkrótce",
    nothing_queued: "Brak pobierania",
    nothing_requested: "Brak oczekujących próśb",
    no_list: "Lista wymaga akcji integracji (Home Assistant 2025.2 lub nowszy)",
    paused: "wstrzymane",
    today: "Dziś",
    tomorrow: "Jutro",
    back: "Wróć do przeglądu",
    episode: "S{s} O{e}",
    by: "od {u}",
    req_pending: "Oczekuje",
    req_approved: "Zatwierdzona",
    req_processing: "W toku",
    req_available: "Dostępna",
    req_declined: "Odrzucona",
    req_failed: "Nieudana",
    no_server: "Nie znaleziono serwera multimediów",
    chip_next: "Następne: {t} · {d}",
    ed_players: "Odtwarzacze",
    ed_players_helper: "Odtwarzacze multimediów sesji serwera (Jellyfin, Plex, Emby); puste: wszystkie",
    ed_max_items: "Elementy na listę",
    ed_max_items_helper: "Ile elementów pokazuje każda lista",
    ed_show_requests: "Prośby",
    ed_show_subtitle: "Pokaż podtytuł",
    ed_illustration: "Ilustrowany nagłówek",
    ed_illustration_theme: "Motyw nagłówka",
    ed_theme_auto: "Automatycznie (zgodnie z motywem)",
    ed_theme_day: "Dzień",
    ed_theme_night: "Noc",
    ed_animations: "Animacje",
    ed_entities: "Encje (YAML)",
    ed_entities_helper: "Zastępuje znalezione czujniki, według roli: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Puste: Serwer multimediów",
    approve: "Zatwierdź",
    decline: "Odrzuć",
    approve_title: "Zatwierdź „{t}”",
    decline_title: "Odrzuć „{t}”",
    decline_confirm: "Odrzucić prośbę o „{t}”?",
    decline_confirm_by: "Odrzucić prośbę o „{t}” od {u}?",
    cancel: "Anuluj",
    approve_failed: "Nie udało się zatwierdzić „{t}”: {e}",
    decline_failed: "Nie udało się odrzucić „{t}”: {e}",
    ed_requests_actions: "Przyciski Zatwierdź / Odrzuć",
    ed_requests_actions_helper: "Przy każdej oczekującej prośbie. Ich akcje ustawia się w YAML: approve_action, decline_action",
  },
  ro: {
    title: "Server media",
    st_playing: "Redare: {n}",
    st_downloading: "Descărcare",
    st_idle: "Inactiv",
    st_offline: "Indisponibil",
    c_streams: "Redări",
    c_coming: "În curând",
    c_downloads: "Descărcări",
    c_requests: "Cereri",
    sub_transcode: "transcodare: {n}",
    sub_next: "următorul {d}",
    sub_queued: "în coadă",
    sub_wanted: "căutate: {n}",
    sub_pending: "așteaptă aprobarea",
    sub_none: "nimic",
    now_playing: "Se redă acum",
    queue: "Coadă",
    free: "{v} liberi",
    nothing_playing: "Nimic în redare",
    nothing_coming: "Nimic în curând",
    nothing_queued: "Nicio descărcare",
    nothing_requested: "Nicio cerere în așteptare",
    no_list: "Lista are nevoie de acțiunile integrării (Home Assistant 2025.2 sau mai nou)",
    paused: "în pauză",
    today: "Azi",
    tomorrow: "Mâine",
    back: "Înapoi la prezentare",
    episode: "S{s} E{e}",
    by: "de {u}",
    req_pending: "În așteptare",
    req_approved: "Aprobată",
    req_processing: "În curs",
    req_available: "Disponibilă",
    req_declined: "Respinsă",
    req_failed: "Eșuată",
    no_server: "Nu s-a găsit niciun server media",
    chip_next: "Următorul: {t} · {d}",
    ed_players: "Playere",
    ed_players_helper: "Playerele media ale sesiunilor serverului (Jellyfin, Plex, Emby); gol: toate",
    ed_max_items: "Elemente pe listă",
    ed_max_items_helper: "Câte elemente arată fiecare listă",
    ed_show_requests: "Cereri",
    ed_show_subtitle: "Afișează subtitlul",
    ed_illustration: "Antet ilustrat",
    ed_illustration_theme: "Tema antetului",
    ed_theme_auto: "Automat (urmează tema)",
    ed_theme_day: "Zi",
    ed_theme_night: "Noapte",
    ed_animations: "Animații",
    ed_entities: "Entități (YAML)",
    ed_entities_helper: "Înlocuiește senzorii găsiți, după rol: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Gol: Server media",
    approve: "Aprobă",
    decline: "Respinge",
    approve_title: "Aprobă „{t}”",
    decline_title: "Respinge „{t}”",
    decline_confirm: "Respingi cererea pentru „{t}”?",
    decline_confirm_by: "Respingi cererea pentru „{t}” de la {u}?",
    cancel: "Anulează",
    approve_failed: "„{t}” nu a putut fi aprobată: {e}",
    decline_failed: "„{t}” nu a putut fi respinsă: {e}",
    ed_requests_actions: "Butoane Aprobă / Respinge",
    ed_requests_actions_helper: "La fiecare cerere în așteptare. Acțiunile lor se setează în YAML: approve_action, decline_action",
  },
  da: {
    title: "Medieserver",
    st_playing: "Afspiller: {n}",
    st_downloading: "Downloader",
    st_idle: "Inaktiv",
    st_offline: "Utilgængelig",
    c_streams: "Streams",
    c_coming: "Kommer snart",
    c_downloads: "Downloads",
    c_requests: "Anmodninger",
    sub_transcode: "transkoder: {n}",
    sub_next: "næste {d}",
    sub_queued: "i køen",
    sub_wanted: "eftersøgt: {n}",
    sub_pending: "venter på godkendelse",
    sub_none: "intet",
    now_playing: "Afspilles nu",
    queue: "Kø",
    free: "{v} ledig",
    nothing_playing: "Intet afspilles",
    nothing_coming: "Intet på vej",
    nothing_queued: "Ingen download",
    nothing_requested: "Ingen ventende anmodning",
    no_list: "Listen kræver integrationens handlinger (Home Assistant 2025.2 eller nyere)",
    paused: "pauset",
    today: "I dag",
    tomorrow: "I morgen",
    back: "Tilbage til oversigten",
    episode: "S{s} A{e}",
    by: "af {u}",
    req_pending: "Afventer",
    req_approved: "Godkendt",
    req_processing: "I gang",
    req_available: "Tilgængelig",
    req_declined: "Afvist",
    req_failed: "Mislykket",
    no_server: "Ingen medieserver fundet",
    chip_next: "Næste: {t} · {d}",
    ed_players: "Afspillere",
    ed_players_helper: "Medieafspillerne for serverens sessioner (Jellyfin, Plex, Emby); tom: alle",
    ed_max_items: "Elementer pr. liste",
    ed_max_items_helper: "Hvor mange elementer hver liste viser",
    ed_show_requests: "Anmodninger",
    ed_show_subtitle: "Vis undertitel",
    ed_illustration: "Illustreret overskrift",
    ed_illustration_theme: "Overskriftens tema",
    ed_theme_auto: "Automatisk (følger temaet)",
    ed_theme_day: "Dag",
    ed_theme_night: "Nat",
    ed_animations: "Animationer",
    ed_entities: "Enheder (YAML)",
    ed_entities_helper: "Erstatter de fundne sensorer, efter rolle: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Tom: Medieserver",
    approve: "Godkend",
    decline: "Afvis",
    approve_title: "Godkend “{t}”",
    decline_title: "Afvis “{t}”",
    decline_confirm: "Afvis anmodningen om “{t}”?",
    decline_confirm_by: "Afvis anmodningen om “{t}” fra {u}?",
    cancel: "Annuller",
    approve_failed: "Kunne ikke godkende “{t}”: {e}",
    decline_failed: "Kunne ikke afvise “{t}”: {e}",
    ed_requests_actions: "Knapper Godkend / Afvis",
    ed_requests_actions_helper: "Ved hver ventende anmodning. Deres handlinger angives i YAML: approve_action, decline_action",
  },
  sv: {
    title: "Medieserver",
    st_playing: "Spelar: {n}",
    st_downloading: "Laddar ner",
    st_idle: "Inaktiv",
    st_offline: "Otillgänglig",
    c_streams: "Strömmar",
    c_coming: "Kommer snart",
    c_downloads: "Nedladdningar",
    c_requests: "Förfrågningar",
    sub_transcode: "omkodar: {n}",
    sub_next: "nästa {d}",
    sub_queued: "i kön",
    sub_wanted: "eftersökta: {n}",
    sub_pending: "väntar på godkännande",
    sub_none: "inget",
    now_playing: "Spelas nu",
    queue: "Kö",
    free: "{v} ledigt",
    nothing_playing: "Inget spelas",
    nothing_coming: "Inget på gång",
    nothing_queued: "Ingen nedladdning",
    nothing_requested: "Ingen väntande förfrågan",
    no_list: "Listan kräver integrationens åtgärder (Home Assistant 2025.2 eller senare)",
    paused: "pausad",
    today: "I dag",
    tomorrow: "I morgon",
    back: "Tillbaka till översikten",
    episode: "S{s} A{e}",
    by: "av {u}",
    req_pending: "Väntar",
    req_approved: "Godkänd",
    req_processing: "Pågår",
    req_available: "Tillgänglig",
    req_declined: "Avvisad",
    req_failed: "Misslyckad",
    no_server: "Ingen medieserver hittades",
    chip_next: "Nästa: {t} · {d}",
    ed_players: "Spelare",
    ed_players_helper: "Mediaspelarna för serverns sessioner (Jellyfin, Plex, Emby); tom: alla",
    ed_max_items: "Objekt per lista",
    ed_max_items_helper: "Hur många objekt varje lista visar",
    ed_show_requests: "Förfrågningar",
    ed_show_subtitle: "Visa underrubrik",
    ed_illustration: "Illustrerad rubrik",
    ed_illustration_theme: "Rubrikens tema",
    ed_theme_auto: "Automatiskt (följer temat)",
    ed_theme_day: "Dag",
    ed_theme_night: "Natt",
    ed_animations: "Animationer",
    ed_entities: "Entiteter (YAML)",
    ed_entities_helper: "Ersätter de hittade sensorerna, per roll: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Tom: Medieserver",
    approve: "Godkänn",
    decline: "Avslå",
    approve_title: "Godkänn ”{t}”",
    decline_title: "Avslå ”{t}”",
    decline_confirm: "Avslå förfrågan om ”{t}”?",
    decline_confirm_by: "Avslå förfrågan om ”{t}” från {u}?",
    cancel: "Avbryt",
    approve_failed: "Kunde inte godkänna ”{t}”: {e}",
    decline_failed: "Kunde inte avslå ”{t}”: {e}",
    ed_requests_actions: "Knappar Godkänn / Avslå",
    ed_requests_actions_helper: "På varje väntande förfrågan. Deras åtgärder anges i YAML: approve_action, decline_action",
  },
  bg: {
    title: "Медиен сървър",
    st_playing: "Възпроизвежда: {n}",
    st_downloading: "Изтегляне",
    st_idle: "Неактивен",
    st_offline: "Недостъпно",
    c_streams: "Потоци",
    c_coming: "Предстои",
    c_downloads: "Изтегляния",
    c_requests: "Заявки",
    sub_transcode: "транскодиране: {n}",
    sub_next: "следващо {d}",
    sub_queued: "в опашката",
    sub_wanted: "търсени: {n}",
    sub_pending: "чака одобрение",
    sub_none: "нищо",
    now_playing: "Сега се възпроизвежда",
    queue: "Опашка",
    free: "{v} свободни",
    nothing_playing: "Нищо не се възпроизвежда",
    nothing_coming: "Нищо предстоящо",
    nothing_queued: "Няма изтегляне",
    nothing_requested: "Няма чакащи заявки",
    no_list: "Списъкът изисква действията на интеграцията (Home Assistant 2025.2 или по-нов)",
    paused: "на пауза",
    today: "Днес",
    tomorrow: "Утре",
    back: "Обратно към прегледа",
    episode: "С{s} Е{e}",
    by: "от {u}",
    req_pending: "Чакаща",
    req_approved: "Одобрена",
    req_processing: "В процес",
    req_available: "Налична",
    req_declined: "Отхвърлена",
    req_failed: "Неуспешна",
    no_server: "Не е намерен медиен сървър",
    chip_next: "Следващо: {t} · {d}",
    ed_players: "Плейъри",
    ed_players_helper: "Медийните плейъри на сесиите на сървъра (Jellyfin, Plex, Emby); празно: всички",
    ed_max_items: "Елементи в списък",
    ed_max_items_helper: "Колко елемента показва всеки списък",
    ed_show_requests: "Заявки",
    ed_show_subtitle: "Показване на подзаглавие",
    ed_illustration: "Илюстрирано заглавие",
    ed_illustration_theme: "Тема на заглавието",
    ed_theme_auto: "Автоматично (следва темата)",
    ed_theme_day: "Ден",
    ed_theme_night: "Нощ",
    ed_animations: "Анимации",
    ed_entities: "Обекти (YAML)",
    ed_entities_helper: "Замества намерените сензори, по роля: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Празно: Медиен сървър",
    approve: "Одобри",
    decline: "Отхвърли",
    approve_title: "Одобри „{t}“",
    decline_title: "Отхвърли „{t}“",
    decline_confirm: "Да се отхвърли ли заявката за „{t}“?",
    decline_confirm_by: "Да се отхвърли ли заявката за „{t}“ от {u}?",
    cancel: "Отказ",
    approve_failed: "„{t}“ не може да бъде одобрена: {e}",
    decline_failed: "„{t}“ не може да бъде отхвърлена: {e}",
    ed_requests_actions: "Бутони Одобри / Отхвърли",
    ed_requests_actions_helper: "При всяка чакаща заявка. Действията им се задават в YAML: approve_action, decline_action",
  },
  ru: {
    title: "Медиасервер",
    st_playing: "Воспроизведение: {n}",
    st_downloading: "Загрузка",
    st_idle: "Простой",
    st_offline: "Недоступно",
    c_streams: "Потоки",
    c_coming: "Скоро",
    c_downloads: "Загрузки",
    c_requests: "Запросы",
    sub_transcode: "транскодирование: {n}",
    sub_next: "следующий {d}",
    sub_queued: "в очереди",
    sub_wanted: "в розыске: {n}",
    sub_pending: "ждёт одобрения",
    sub_none: "ничего",
    now_playing: "Сейчас играет",
    queue: "Очередь",
    free: "{v} свободно",
    nothing_playing: "Ничего не воспроизводится",
    nothing_coming: "Ничего не ожидается",
    nothing_queued: "Нет загрузок",
    nothing_requested: "Нет ожидающих запросов",
    no_list: "Списку нужны действия интеграции (Home Assistant 2025.2 или новее)",
    paused: "на паузе",
    today: "Сегодня",
    tomorrow: "Завтра",
    back: "Назад к обзору",
    episode: "С{s} Э{e}",
    by: "от {u}",
    req_pending: "Ожидает",
    req_approved: "Одобрен",
    req_processing: "В работе",
    req_available: "Доступен",
    req_declined: "Отклонён",
    req_failed: "Ошибка",
    no_server: "Медиасервер не найден",
    chip_next: "Далее: {t} · {d}",
    ed_players: "Плееры",
    ed_players_helper: "Медиаплееры сеансов сервера (Jellyfin, Plex, Emby); пусто: все",
    ed_max_items: "Элементов в списке",
    ed_max_items_helper: "Сколько элементов показывает каждый список",
    ed_show_requests: "Запросы",
    ed_show_subtitle: "Показывать подзаголовок",
    ed_illustration: "Иллюстрированный заголовок",
    ed_illustration_theme: "Тема заголовка",
    ed_theme_auto: "Автоматически (по теме)",
    ed_theme_day: "День",
    ed_theme_night: "Ночь",
    ed_animations: "Анимации",
    ed_entities: "Объекты (YAML)",
    ed_entities_helper: "Заменяет найденные датчики, по роли: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Пусто: Медиасервер",
    approve: "Одобрить",
    decline: "Отклонить",
    approve_title: "Одобрить «{t}»",
    decline_title: "Отклонить «{t}»",
    decline_confirm: "Отклонить запрос «{t}»?",
    decline_confirm_by: "Отклонить запрос «{t}» от {u}?",
    cancel: "Отмена",
    approve_failed: "Не удалось одобрить «{t}»: {e}",
    decline_failed: "Не удалось отклонить «{t}»: {e}",
    ed_requests_actions: "Кнопки «Одобрить» / «Отклонить»",
    ed_requests_actions_helper: "У каждого ожидающего запроса. Их действия задаются в YAML: approve_action, decline_action",
  },
  uk: {
    title: "Медіасервер",
    st_playing: "Відтворення: {n}",
    st_downloading: "Завантаження",
    st_idle: "Простій",
    st_offline: "Недоступно",
    c_streams: "Потоки",
    c_coming: "Незабаром",
    c_downloads: "Завантаження",
    c_requests: "Запити",
    sub_transcode: "транскодування: {n}",
    sub_next: "наступний {d}",
    sub_queued: "у черзі",
    sub_wanted: "у розшуку: {n}",
    sub_pending: "чекає схвалення",
    sub_none: "нічого",
    now_playing: "Зараз грає",
    queue: "Черга",
    free: "{v} вільно",
    nothing_playing: "Нічого не відтворюється",
    nothing_coming: "Нічого не очікується",
    nothing_queued: "Немає завантажень",
    nothing_requested: "Немає запитів, що очікують",
    no_list: "Списку потрібні дії інтеграції (Home Assistant 2025.2 або новіший)",
    paused: "на паузі",
    today: "Сьогодні",
    tomorrow: "Завтра",
    back: "Назад до огляду",
    episode: "С{s} Е{e}",
    by: "від {u}",
    req_pending: "Очікує",
    req_approved: "Схвалено",
    req_processing: "Виконується",
    req_available: "Доступно",
    req_declined: "Відхилено",
    req_failed: "Помилка",
    no_server: "Медіасервер не знайдено",
    chip_next: "Далі: {t} · {d}",
    ed_players: "Плеєри",
    ed_players_helper: "Медіаплеєри сеансів сервера (Jellyfin, Plex, Emby); порожньо: усі",
    ed_max_items: "Елементів у списку",
    ed_max_items_helper: "Скільки елементів показує кожен список",
    ed_show_requests: "Запити",
    ed_show_subtitle: "Показувати підзаголовок",
    ed_illustration: "Ілюстрований заголовок",
    ed_illustration_theme: "Тема заголовка",
    ed_theme_auto: "Автоматично (за темою)",
    ed_theme_day: "День",
    ed_theme_night: "Ніч",
    ed_animations: "Анімації",
    ed_entities: "Об'єкти (YAML)",
    ed_entities_helper: "Замінює знайдені датчики, за роллю: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Порожньо: Медіасервер",
    approve: "Схвалити",
    decline: "Відхилити",
    approve_title: "Схвалити «{t}»",
    decline_title: "Відхилити «{t}»",
    decline_confirm: "Відхилити запит «{t}»?",
    decline_confirm_by: "Відхилити запит «{t}» від {u}?",
    cancel: "Скасувати",
    approve_failed: "Не вдалося схвалити «{t}»: {e}",
    decline_failed: "Не вдалося відхилити «{t}»: {e}",
    ed_requests_actions: "Кнопки «Схвалити» / «Відхилити»",
    ed_requests_actions_helper: "Біля кожного запиту в очікуванні. Їхні дії задаються в YAML: approve_action, decline_action",
  },
  hu: {
    title: "Médiaszerver",
    st_playing: "Lejátszás: {n}",
    st_downloading: "Letöltés",
    st_idle: "Tétlen",
    st_offline: "Nem elérhető",
    c_streams: "Lejátszások",
    c_coming: "Hamarosan",
    c_downloads: "Letöltések",
    c_requests: "Kérések",
    sub_transcode: "átkódolás: {n}",
    sub_next: "következő {d}",
    sub_queued: "a sorban",
    sub_wanted: "keresett: {n}",
    sub_pending: "jóváhagyásra vár",
    sub_none: "semmi",
    now_playing: "Most szól",
    queue: "Sor",
    free: "{v} szabad",
    nothing_playing: "Nincs lejátszás",
    nothing_coming: "Semmi sem várható",
    nothing_queued: "Nincs letöltés",
    nothing_requested: "Nincs függő kérés",
    no_list: "A listához az integráció műveletei kellenek (Home Assistant 2025.2 vagy újabb)",
    paused: "szüneteltetve",
    today: "Ma",
    tomorrow: "Holnap",
    back: "Vissza az áttekintéshez",
    episode: "{s}. évad {e}. rész",
    by: "kérte: {u}",
    req_pending: "Függőben",
    req_approved: "Jóváhagyva",
    req_processing: "Folyamatban",
    req_available: "Elérhető",
    req_declined: "Elutasítva",
    req_failed: "Sikertelen",
    no_server: "Nem található médiaszerver",
    chip_next: "Következő: {t} · {d}",
    ed_players: "Lejátszók",
    ed_players_helper: "A szerver munkameneteinek médialejátszói (Jellyfin, Plex, Emby); üres: mind",
    ed_max_items: "Elemek listánként",
    ed_max_items_helper: "Hány elemet mutat az egyes listák",
    ed_show_requests: "Kérések",
    ed_show_subtitle: "Alcím megjelenítése",
    ed_illustration: "Illusztrált fejléc",
    ed_illustration_theme: "Fejléc témája",
    ed_theme_auto: "Automatikus (követi a témát)",
    ed_theme_day: "Nappal",
    ed_theme_night: "Éjszaka",
    ed_animations: "Animációk",
    ed_entities: "Entitások (YAML)",
    ed_entities_helper: "Felülírja a talált érzékelőket, szerepkör szerint: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Üres: Médiaszerver",
    approve: "Jóváhagyás",
    decline: "Elutasítás",
    approve_title: "„{t}” jóváhagyása",
    decline_title: "„{t}” elutasítása",
    decline_confirm: "Elutasítja a(z) „{t}” kérést?",
    decline_confirm_by: "Elutasítja {u} „{t}” kérését?",
    cancel: "Mégse",
    approve_failed: "„{t}” jóváhagyása nem sikerült: {e}",
    decline_failed: "„{t}” elutasítása nem sikerült: {e}",
    ed_requests_actions: "Jóváhagyás / Elutasítás gombok",
    ed_requests_actions_helper: "Minden függő kérésnél. A műveleteik YAML-ben állíthatók: approve_action, decline_action",
  },
  sk: {
    title: "Mediálny server",
    st_playing: "Prehráva sa: {n}",
    st_downloading: "Sťahovanie",
    st_idle: "Nečinný",
    st_offline: "Nedostupné",
    c_streams: "Streamy",
    c_coming: "Čoskoro",
    c_downloads: "Sťahovania",
    c_requests: "Žiadosti",
    sub_transcode: "prekódovanie: {n}",
    sub_next: "ďalší {d}",
    sub_queued: "vo fronte",
    sub_wanted: "hľadané: {n}",
    sub_pending: "čaká na schválenie",
    sub_none: "nič",
    now_playing: "Práve hrá",
    queue: "Front",
    free: "{v} voľných",
    nothing_playing: "Nič sa neprehráva",
    nothing_coming: "Nič čoskoro",
    nothing_queued: "Žiadne sťahovanie",
    nothing_requested: "Žiadna čakajúca žiadosť",
    no_list: "Zoznam potrebuje akcie integrácie (Home Assistant 2025.2 alebo novší)",
    paused: "pozastavené",
    today: "Dnes",
    tomorrow: "Zajtra",
    back: "Späť na prehľad",
    episode: "S{s} E{e}",
    by: "od {u}",
    req_pending: "Čaká",
    req_approved: "Schválená",
    req_processing: "Prebieha",
    req_available: "Dostupná",
    req_declined: "Zamietnutá",
    req_failed: "Zlyhala",
    no_server: "Nenašiel sa žiadny mediálny server",
    chip_next: "Ďalší: {t} · {d}",
    ed_players: "Prehrávače",
    ed_players_helper: "Mediálne prehrávače relácií servera (Jellyfin, Plex, Emby); prázdne: všetky",
    ed_max_items: "Položky v zozname",
    ed_max_items_helper: "Koľko položiek zobrazí každý zoznam",
    ed_show_requests: "Žiadosti",
    ed_show_subtitle: "Zobraziť podnadpis",
    ed_illustration: "Ilustrovaná hlavička",
    ed_illustration_theme: "Téma hlavičky",
    ed_theme_auto: "Automaticky (podľa témy)",
    ed_theme_day: "Deň",
    ed_theme_night: "Noc",
    ed_animations: "Animácie",
    ed_entities: "Entity (YAML)",
    ed_entities_helper: "Nahrádza nájdené senzory, podľa roly: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Prázdne: Mediálny server",
    approve: "Schváliť",
    decline: "Zamietnuť",
    approve_title: "Schváliť „{t}“",
    decline_title: "Zamietnuť „{t}“",
    decline_confirm: "Zamietnuť žiadosť o „{t}“?",
    decline_confirm_by: "Zamietnuť žiadosť o „{t}“ od {u}?",
    cancel: "Zrušiť",
    approve_failed: "„{t}“ sa nepodarilo schváliť: {e}",
    decline_failed: "„{t}“ sa nepodarilo zamietnuť: {e}",
    ed_requests_actions: "Tlačidlá Schváliť / Zamietnuť",
    ed_requests_actions_helper: "Pri každej čakajúcej žiadosti. Ich akcie sa nastavujú v YAML: approve_action, decline_action",
  },
  cs: {
    title: "Mediální server",
    st_playing: "Přehrává se: {n}",
    st_downloading: "Stahování",
    st_idle: "Nečinný",
    st_offline: "Nedostupné",
    c_streams: "Streamy",
    c_coming: "Brzy",
    c_downloads: "Stahování",
    c_requests: "Žádosti",
    sub_transcode: "překódování: {n}",
    sub_next: "další {d}",
    sub_queued: "ve frontě",
    sub_wanted: "hledané: {n}",
    sub_pending: "čeká na schválení",
    sub_none: "nic",
    now_playing: "Právě hraje",
    queue: "Fronta",
    free: "{v} volných",
    nothing_playing: "Nic se nepřehrává",
    nothing_coming: "Nic brzy",
    nothing_queued: "Žádné stahování",
    nothing_requested: "Žádná čekající žádost",
    no_list: "Seznam potřebuje akce integrace (Home Assistant 2025.2 nebo novější)",
    paused: "pozastaveno",
    today: "Dnes",
    tomorrow: "Zítra",
    back: "Zpět na přehled",
    episode: "S{s} E{e}",
    by: "od {u}",
    req_pending: "Čeká",
    req_approved: "Schválena",
    req_processing: "Probíhá",
    req_available: "Dostupná",
    req_declined: "Zamítnuta",
    req_failed: "Selhala",
    no_server: "Nebyl nalezen žádný mediální server",
    chip_next: "Další: {t} · {d}",
    ed_players: "Přehrávače",
    ed_players_helper: "Mediální přehrávače relací serveru (Jellyfin, Plex, Emby); prázdné: všechny",
    ed_max_items: "Položky v seznamu",
    ed_max_items_helper: "Kolik položek zobrazí každý seznam",
    ed_show_requests: "Žádosti",
    ed_show_subtitle: "Zobrazit podtitul",
    ed_illustration: "Ilustrovaná hlavička",
    ed_illustration_theme: "Motiv hlavičky",
    ed_theme_auto: "Automaticky (podle motivu)",
    ed_theme_day: "Den",
    ed_theme_night: "Noc",
    ed_animations: "Animace",
    ed_entities: "Entity (YAML)",
    ed_entities_helper: "Nahrazuje nalezené senzory, podle role: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Prázdné: Mediální server",
    approve: "Schválit",
    decline: "Zamítnout",
    approve_title: "Schválit „{t}“",
    decline_title: "Zamítnout „{t}“",
    decline_confirm: "Zamítnout žádost o „{t}“?",
    decline_confirm_by: "Zamítnout žádost o „{t}“ od {u}?",
    cancel: "Zrušit",
    approve_failed: "„{t}“ se nepodařilo schválit: {e}",
    decline_failed: "„{t}“ se nepodařilo zamítnout: {e}",
    ed_requests_actions: "Tlačítka Schválit / Zamítnout",
    ed_requests_actions_helper: "U každé čekající žádosti. Jejich akce se nastavují v YAML: approve_action, decline_action",
  },
  sl: {
    title: "Medijski strežnik",
    st_playing: "Predvaja se: {n}",
    st_downloading: "Prenašanje",
    st_idle: "Nedejaven",
    st_offline: "Ni na voljo",
    c_streams: "Predvajanja",
    c_coming: "Kmalu",
    c_downloads: "Prenosi",
    c_requests: "Zahteve",
    sub_transcode: "prekodiranje: {n}",
    sub_next: "naslednje {d}",
    sub_queued: "v vrsti",
    sub_wanted: "iskano: {n}",
    sub_pending: "čaka na odobritev",
    sub_none: "nič",
    now_playing: "Zdaj se predvaja",
    queue: "Vrsta",
    free: "{v} prosto",
    nothing_playing: "Nič se ne predvaja",
    nothing_coming: "Nič kmalu",
    nothing_queued: "Ni prenosov",
    nothing_requested: "Ni čakajočih zahtev",
    no_list: "Seznam potrebuje dejanja integracije (Home Assistant 2025.2 ali novejši)",
    paused: "zaustavljeno",
    today: "Danes",
    tomorrow: "Jutri",
    back: "Nazaj na pregled",
    episode: "S{s} E{e}",
    by: "od {u}",
    req_pending: "Čaka",
    req_approved: "Odobreno",
    req_processing: "V teku",
    req_available: "Na voljo",
    req_declined: "Zavrnjeno",
    req_failed: "Ni uspelo",
    no_server: "Medijski strežnik ni bil najden",
    chip_next: "Naslednje: {t} · {d}",
    ed_players: "Predvajalniki",
    ed_players_helper: "Medijski predvajalniki sej strežnika (Jellyfin, Plex, Emby); prazno: vsi",
    ed_max_items: "Elementov na seznam",
    ed_max_items_helper: "Koliko elementov pokaže vsak seznam",
    ed_show_requests: "Zahteve",
    ed_show_subtitle: "Prikaži podnaslov",
    ed_illustration: "Ilustrirana glava",
    ed_illustration_theme: "Tema glave",
    ed_theme_auto: "Samodejno (sledi temi)",
    ed_theme_day: "Dan",
    ed_theme_night: "Noč",
    ed_animations: "Animacije",
    ed_entities: "Entitete (YAML)",
    ed_entities_helper: "Nadomesti najdene senzorje, po vlogi: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Prazno: Medijski strežnik",
    approve: "Odobri",
    decline: "Zavrni",
    approve_title: "Odobri »{t}«",
    decline_title: "Zavrni »{t}«",
    decline_confirm: "Zavrnem zahtevo za »{t}«?",
    decline_confirm_by: "Zavrnem zahtevo za »{t}« uporabnika {u}?",
    cancel: "Prekliči",
    approve_failed: "»{t}« ni bilo mogoče odobriti: {e}",
    decline_failed: "»{t}« ni bilo mogoče zavrniti: {e}",
    ed_requests_actions: "Gumba Odobri / Zavrni",
    ed_requests_actions_helper: "Pri vsaki čakajoči zahtevi. Njuni dejanji se nastavita v YAML: approve_action, decline_action",
  },
  lv: {
    title: "Mediju serveris",
    st_playing: "Atskaņo: {n}",
    st_downloading: "Lejupielāde",
    st_idle: "Dīkstāvē",
    st_offline: "Nav pieejams",
    c_streams: "Straumes",
    c_coming: "Drīzumā",
    c_downloads: "Lejupielādes",
    c_requests: "Pieprasījumi",
    sub_transcode: "pārkodēšana: {n}",
    sub_next: "nākamais {d}",
    sub_queued: "rindā",
    sub_wanted: "meklēti: {n}",
    sub_pending: "gaida apstiprinājumu",
    sub_none: "nekas",
    now_playing: "Tagad atskaņo",
    queue: "Rinda",
    free: "{v} brīvi",
    nothing_playing: "Nekas netiek atskaņots",
    nothing_coming: "Nekas drīzumā",
    nothing_queued: "Nav lejupielāžu",
    nothing_requested: "Nav gaidošu pieprasījumu",
    no_list: "Sarakstam vajag integrācijas darbības (Home Assistant 2025.2 vai jaunāks)",
    paused: "pauzēts",
    today: "Šodien",
    tomorrow: "Rīt",
    back: "Atpakaļ uz pārskatu",
    episode: "S{s} E{e}",
    by: "no {u}",
    req_pending: "Gaida",
    req_approved: "Apstiprināts",
    req_processing: "Notiek",
    req_available: "Pieejams",
    req_declined: "Noraidīts",
    req_failed: "Neizdevās",
    no_server: "Mediju serveris nav atrasts",
    chip_next: "Nākamais: {t} · {d}",
    ed_players: "Atskaņotāji",
    ed_players_helper: "Servera sesiju mediju atskaņotāji (Jellyfin, Plex, Emby); tukšs: visi",
    ed_max_items: "Vienumi sarakstā",
    ed_max_items_helper: "Cik vienumu rāda katrs saraksts",
    ed_show_requests: "Pieprasījumi",
    ed_show_subtitle: "Rādīt apakšvirsrakstu",
    ed_illustration: "Ilustrēta galvene",
    ed_illustration_theme: "Galvenes motīvs",
    ed_theme_auto: "Automātiski (pēc motīva)",
    ed_theme_day: "Diena",
    ed_theme_night: "Nakts",
    ed_animations: "Animācijas",
    ed_entities: "Entītijas (YAML)",
    ed_entities_helper: "Aizstāj atrastos sensorus, pēc lomas: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Tukšs: Mediju serveris",
    approve: "Apstiprināt",
    decline: "Noraidīt",
    approve_title: "Apstiprināt “{t}”",
    decline_title: "Noraidīt “{t}”",
    decline_confirm: "Noraidīt pieprasījumu “{t}”?",
    decline_confirm_by: "Noraidīt {u} pieprasījumu “{t}”?",
    cancel: "Atcelt",
    approve_failed: "Neizdevās apstiprināt “{t}”: {e}",
    decline_failed: "Neizdevās noraidīt “{t}”: {e}",
    ed_requests_actions: "Pogas Apstiprināt / Noraidīt",
    ed_requests_actions_helper: "Pie katra gaidošā pieprasījuma. To darbības iestata YAML: approve_action, decline_action",
  },
  el: {
    title: "Διακομιστής πολυμέσων",
    st_playing: "Αναπαραγωγή: {n}",
    st_downloading: "Λήψη",
    st_idle: "Αδρανής",
    st_offline: "Μη διαθέσιμο",
    c_streams: "Ροές",
    c_coming: "Έρχονται",
    c_downloads: "Λήψεις",
    c_requests: "Αιτήματα",
    sub_transcode: "μετακωδικοποίηση: {n}",
    sub_next: "επόμενο {d}",
    sub_queued: "στην ουρά",
    sub_wanted: "αναζητούνται: {n}",
    sub_pending: "αναμένει έγκριση",
    sub_none: "τίποτα",
    now_playing: "Παίζει τώρα",
    queue: "Ουρά",
    free: "{v} ελεύθερα",
    nothing_playing: "Δεν παίζει τίποτα",
    nothing_coming: "Τίποτα σύντομα",
    nothing_queued: "Καμία λήψη",
    nothing_requested: "Κανένα αίτημα σε αναμονή",
    no_list: "Η λίστα χρειάζεται τις ενέργειες της ενσωμάτωσης (Home Assistant 2025.2 ή νεότερο)",
    paused: "σε παύση",
    today: "Σήμερα",
    tomorrow: "Αύριο",
    back: "Πίσω στην επισκόπηση",
    episode: "Σ{s} Ε{e}",
    by: "από {u}",
    req_pending: "Σε αναμονή",
    req_approved: "Εγκρίθηκε",
    req_processing: "Σε εξέλιξη",
    req_available: "Διαθέσιμο",
    req_declined: "Απορρίφθηκε",
    req_failed: "Απέτυχε",
    no_server: "Δεν βρέθηκε διακομιστής πολυμέσων",
    chip_next: "Επόμενο: {t} · {d}",
    ed_players: "Συσκευές αναπαραγωγής",
    ed_players_helper: "Οι συσκευές αναπαραγωγής των συνεδριών του διακομιστή (Jellyfin, Plex, Emby)· κενό: όλες",
    ed_max_items: "Στοιχεία ανά λίστα",
    ed_max_items_helper: "Πόσα στοιχεία δείχνει κάθε λίστα",
    ed_show_requests: "Αιτήματα",
    ed_show_subtitle: "Εμφάνιση υπότιτλου",
    ed_illustration: "Εικονογραφημένη κεφαλίδα",
    ed_illustration_theme: "Θέμα κεφαλίδας",
    ed_theme_auto: "Αυτόματο (ακολουθεί το θέμα)",
    ed_theme_day: "Ημέρα",
    ed_theme_night: "Νύχτα",
    ed_animations: "Κινούμενα σχέδια",
    ed_entities: "Οντότητες (YAML)",
    ed_entities_helper: "Αντικαθιστά τους αισθητήρες που βρέθηκαν, ανά ρόλο: watching, transcoding, bandwidth, upcoming, queue, wanted, diskspace, requests",
    ed_title_helper: "Κενό: Διακομιστής πολυμέσων",
    approve: "Έγκριση",
    decline: "Απόρριψη",
    approve_title: "Έγκριση «{t}»",
    decline_title: "Απόρριψη «{t}»",
    decline_confirm: "Απόρριψη του αιτήματος για «{t}»;",
    decline_confirm_by: "Απόρριψη του αιτήματος για «{t}» από {u};",
    cancel: "Ακύρωση",
    approve_failed: "Δεν ήταν δυνατή η έγκριση του «{t}»: {e}",
    decline_failed: "Δεν ήταν δυνατή η απόρριψη του «{t}»: {e}",
    ed_requests_actions: "Κουμπιά Έγκριση / Απόρριψη",
    ed_requests_actions_helper: "Σε κάθε αίτημα σε αναμονή. Οι ενέργειές τους ορίζονται σε YAML: approve_action, decline_action",
  },
};

// ── i18n ─────────────────────────────────────────────────────────────────────

// ── Media server ─────────────────────────────────────────────────────────────
// What the media server is doing, from the integrations already in Home Assistant: the sessions' media players
// (Jellyfin, Plex, Emby), Tautulli's stream counts and bandwidth, the *arr apps' sensors (Sonarr, Radarr, Lidarr:
// upcoming, queue, wanted, disk space) and Seerr's pending requests. The lists (what is coming up, the download queue,
// the requests) come from the integrations' actions when Home Assistant has them (sonarr.get_upcoming,
// sonarr.get_queue, radarr.get_queue, overseerr.get_requests…), called with return_response; else the counts alone.
const MS_PLAYERS = ["jellyfin", "plex", "emby"];
const MS_APPS = ["tautulli", "sonarr", "radarr", "lidarr", "overseerr"];
const MS_NAMES = { jellyfin: "Jellyfin", plex: "Plex", emby: "Emby", tautulli: "Tautulli", sonarr: "Sonarr", radarr: "Radarr", lidarr: "Lidarr", overseerr: "Seerr" };
// A sensor's role, from "<translation key> <entity id>".
const MS_ROLES = {
  requests: /pending_requests|requests_pending/,
  transcoding: /transcod/,
  bandwidth: /total_bandwidth|bandwidth/,
  watching: /watching|stream_count|current_streams|active_clients/,
  upcoming: /upcoming/,
  queue: /queue/,
  wanted: /wanted|missing/,
  diskspace: /disk_?space/,
};
// The actions that list items, by domain: [action, kind of list].
const MS_ACTIONS = [
  ["sonarr", "get_upcoming", "coming"],
  ["radarr", "get_upcoming", "coming"],
  ["lidarr", "get_upcoming", "coming"],
  ["sonarr", "get_queue", "queue"],
  ["radarr", "get_queue", "queue"],
  ["lidarr", "get_queue", "queue"],
  ["overseerr", "get_requests", "requests"],
];

// The days Sonarr's upcoming episodes are read ahead (its action's `days`, 1 to 30; Home Assistant's default is 1).
const MS_UPCOMING_DAYS = 7;
const msDays = (v) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && v !== null && v !== "" ? Math.max(1, Math.min(30, n)) : MS_UPCOMING_DAYS;
};

const msNum = (st) => {
  if (!st || ["unavailable", "unknown", ""].includes(st.state)) return null;
  const v = Number(st.state);
  return Number.isFinite(v) ? v : null;
};

// The players of the sessions and the sensors of each role (several apps can each have one: Sonarr's and Radarr's
// queues), with the platforms found. `overrides` (the `entities` option) gives the ids of a role.
const msFind = (hass, overrides = {}) => {
  const reg = hass.entities || {};
  const out = { players: [], roles: {}, platforms: [] };
  for (const id of Object.keys(reg)) {
    const p = reg[id].platform;
    if (MS_PLAYERS.includes(p) && id.startsWith("media_player.")) out.players.push(id);
    else if (MS_APPS.includes(p) && id.startsWith("sensor.")) {
      const key = `${reg[id].translation_key || ""} ${id}`;
      const role = Object.keys(MS_ROLES).find((r) => MS_ROLES[r].test(key));
      if (role) (out.roles[role] ||= []).push(id);
    } else continue;
    if (!out.platforms.includes(p)) out.platforms.push(p);
  }
  for (const [role, ids] of Object.entries(overrides || {})) if (ids) out.roles[role] = [].concat(ids);
  return out;
};

// The config entries an integration's actions may need, from the devices of its entities (hass.devices, readable by
// every user, unlike the entity registry's details): the device's primary entry first, then its other entries.
const msEntries = (hass, domain) => {
  const reg = hass.entities || {};
  const out = [];
  for (const id of Object.keys(reg)) {
    if (reg[id].platform !== domain) continue;
    const dev = hass.devices?.[reg[id].device_id];
    for (const e of [dev?.primary_config_entry, ...(dev?.config_entries || [])]) if (e && !out.includes(e)) out.push(e);
  }
  return out;
};

// A session of a media player: what plays, on which device, how far.
const msSession = (st) => {
  const a = st.attributes || {};
  const series = a.media_series_title;
  const ep = a.media_season != null && a.media_episode != null ? { s: a.media_season, e: a.media_episode } : null;
  return {
    id: st.entity_id,
    title: series || a.media_title || a.media_album_name || "",
    episode: series && a.media_title !== series ? a.media_title : "",
    ep,
    device: a.friendly_name || st.entity_id,
    paused: st.state === "paused",
    progress: Number(a.media_duration) > 0 ? Math.min(1, Math.max(0, Number(a.media_position || 0) / Number(a.media_duration))) : null,
  };
};

// The items of an action's response, whatever its shape: a list of records, or records keyed by their title, possibly
// one level down ({ shows: {…} }, { episodes: […] }). A record is kept when it has a title.
const MS_TITLE = ["series_title", "title", "series", "show", "movie_title", "album_title", "name"];
const msItems = (resp, kind) => {
  const out = [];
  const pick = (o, keys) => keys.map((k) => o?.[k]).find((v) => v != null && v !== "");
  const record = (o, key) => {
    if (!o || typeof o !== "object" || Array.isArray(o)) return false;
    // A container (every value an object or a list: { shows: {…} }) is walked into, never a record itself.
    if (Object.values(o).every((x) => x && typeof x === "object")) return false;
    const title = pick(o, MS_TITLE) ?? (typeof o.series === "object" ? o.series?.title : undefined) ?? (typeof o.media === "object" ? (o.media?.title ?? o.media?.name) : undefined) ?? key;
    if (typeof title !== "string" || !title) return false;
    const s = o.season_number ?? o.seasonNumber ?? o.season;
    const e = o.episode_number ?? o.episodeNumber ?? o.episode;
    const size = Number(o.size);
    const left = Number(o.sizeleft ?? o.size_left);
    let progress = o.progress ?? o.percent ?? o.percentage;
    if (typeof progress === "string") progress = Number.parseFloat(progress);
    if (progress == null && size > 0 && Number.isFinite(left)) progress = ((size - left) / size) * 100;
    const date = pick(o, ["air_date_utc", "airDateUtc", "air_date", "airDate", "release_date", "digital_release", "physical_release", "in_cinemas", "created_at", "createdAt"]);
    const user = o.requested_by?.display_name ?? o.requestedBy?.displayName ?? o.requested_by ?? o.user;
    out.push({
      title,
      ep: typeof s === "number" && typeof e === "number" ? { s, e } : null,
      episode: typeof o.episode_title === "string" ? o.episode_title : typeof o.title === "string" && o.series_title ? o.title : "",
      date: date ? new Date(date).getTime() : null,
      progress: Number.isFinite(Number(progress)) ? Math.min(100, Math.max(0, Number(progress))) : null,
      left: Number.isFinite(left) ? left : null,
      status: typeof o.status === "string" ? o.status.toLowerCase() : typeof o.status === "number" ? ["", "pending", "approved", "declined", "failed", "completed"][o.status] || "" : "",
      user: typeof user === "string" ? user : "",
      type: o.media_type ?? o.type ?? o.mediaType ?? (typeof o.media === "object" ? (o.media?.media_type ?? o.media?.mediaType) : undefined) ?? "",
      // The record's own id (a Seerr request's, which the approve / decline actions receive).
      id: typeof o.id === "number" || (typeof o.id === "string" && o.id) ? o.id : null,
      kind,
    });
    return true;
  };
  const walk = (v, depth, key) => {
    if (depth > 3 || v == null || typeof v !== "object") return;
    if (Array.isArray(v)) {
      for (const x of v) if (!record(x)) walk(x, depth + 1);
      return;
    }
    if (key !== undefined && record(v, key)) return;
    for (const [k, x] of Object.entries(v)) if (x && typeof x === "object") walk(x, depth + 1, Array.isArray(v) ? undefined : k);
  };
  walk(resp, 0);
  return out;
};

// An abstract thumbnail for a title: two colours from its name, never the real artwork.
const MS_HUES = [
  ["#7048e8", "#e64980"],
  ["#1098ad", "#74c0fc"],
  ["#f08c00", "#ffd43b"],
  ["#2f9e44", "#a9e34b"],
  ["#d6336c", "#ff8787"],
  ["#4263eb", "#91a7ff"],
];
const msHue = (title) => {
  let h = 0;
  for (const c of String(title)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return MS_HUES[h % MS_HUES.length];
};

// The Intl formats, made once per language and options (a render formats many dates).
const msIntlCache = new Map();
const msIntl = (Kind, lang, opts) => {
  const key = `${Kind.name}|${lang}|${JSON.stringify(opts)}`;
  if (!msIntlCache.has(key)) msIntlCache.set(key, new Kind(lang, opts));
  return msIntlCache.get(key);
};

// ── Helpers ──────────────────────────────────────────────────────────────────

const rcLang = (i18n, hass, config) => {
  // The full tag when the card has it (sr-Latn), else its base language (fr-FR → fr, pt-BR → pt), else English.
  const l = config?.language || hass?.locale?.language || hass?.language || "en";
  const base = l.split("-")[0];
  return i18n[l] ? l : i18n[base] ? base : "en";
};

const rcT = (i18n, lang, key, vars = {}) => {
  const s = i18n[lang]?.[key] ?? RC_I18N[lang]?.[key] ?? i18n.en[key] ?? RC_I18N.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
};

const rcEsc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );

const rcMoreInfo = (node, entityId) => {
  const ev = new Event("hass-more-info", { bubbles: true, composed: true });
  ev.detail = { entityId };
  node.dispatchEvent(ev);
};

const rcNavigate = (path) => {
  history.pushState(null, "", path);
  window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
};

// Wires a card header to its `navigation_path`: click, and Enter on the header itself.
const rcBindNav = (head, path) => {
  head.addEventListener("click", () => rcNavigate(path));
  head.addEventListener("keydown", (ev) => {
    if (ev.key === "Enter" && ev.target === head) rcNavigate(path);
  });
};

// HA's callService already shows a toast when the call fails, then rejects: the rejection is only swallowed here
// so that it does not end up as "Uncaught (in promise)".
const rcCall = (hass, domain, service, data) => Promise.resolve(hass.callService(domain, service, data)).catch(() => {});

// A click inside a dialog (more-info opened from the card, say) is not a click outside the card.
const rcInDialog = (ev) => ev.composedPath().some((n) => ["ha-more-info-dialog", "ha-dialog", "dialog"].includes(n.localName));

// `fn()`, computed again only when one of `deps` is no longer the same object (or value) as last time.
const rcMemo = (store, key, deps, fn) => {
  const hit = store[key];
  if (hit && hit.deps.length === deps.length && hit.deps.every((d, i) => d === deps[i])) return hit.value;
  const value = fn();
  store[key] = { deps, value };
  return value;
};

// ── Base card ────────────────────────────────────────────────────────────────

class RcCard extends HTMLElement {
  static getStubConfig(hass) {
    const areas = Object.keys(hass?.areas ?? {});
    return { area: areas[0] ?? "" };
  }

  // Subclasses set: static i18n, static defaults, static tag, static styles.
  static getConfigElement() {
    // biome-ignore lint/complexity/noThisInStatic: each subclass opens its own editor.
    return document.createElement(`${this.tag}-editor`);
  }

  setConfig(config) {
    if (this.constructor.needsArea && !config.area && !config.entities?.length && !config.include?.length) {
      throw new Error(rcT(this.constructor.i18n, rcLang(this.constructor.i18n, this._hass, config), "err_config"));
    }
    this._config = { ...this.constructor.defaults, ...config };
    // show_title: the header's title, hidden by the stylesheet
    this.toggleAttribute?.("hide-title", config.show_title === false);
    if (!this.shadowRoot) this._attach();
    this._sig = null;
    this._render();
  }

  // The shadow root, and no rewrite of the card between a press anywhere in it and the end of the click: Home
  // Assistant updates the card several times a second, and a rewrite under the pointer replaces the element pressed,
  // so that the click lands on the card itself and does nothing (the tiles already hold it, see _bindPress; this
  // covers the rest: header button, detail button, rows, popup). The pending update is rendered once released.
  _attach() {
    const root = this.attachShadow({ mode: "open" });
    this._onPressEnd = () => {
      window.removeEventListener("pointerup", this._onPressEnd, true);
      window.removeEventListener("pointercancel", this._onPressEnd, true);
      // After the click, which comes in the same task as the release.
      setTimeout(() => {
        if (this._pressing) this._released();
      }, 0);
    };
    root.addEventListener("pointerdown", (ev) => {
      this._byPointer = true;
      if (ev.button !== 0) return;
      this._pressing = true;
      window.addEventListener("pointerup", this._onPressEnd, true);
      window.addEventListener("pointercancel", this._onPressEnd, true);
    });
    // The focus is kept across rewrites for the keyboard only (no focus ring after a mouse click or a tap).
    root.addEventListener("keydown", () => {
      this._byPointer = false;
    });
  }

  disconnectedCallback() {
    super.disconnectedCallback?.();
    window.removeEventListener("pointerup", this._onPressEnd, true);
    window.removeEventListener("pointercancel", this._onPressEnd, true);
    // A press cut short by the detach never gets its release: rendered now, and the next updates too.
    if (this._pressing) this._released();
  }

  set hass(hass) {
    this._hass = hass;
    // No re-render during a drag or a press: it would replace the tile under the finger.
    if (this._dragging || this._pressing) this._deferred = true;
    else this._render();
  }

  // The tiles actually shown (`only_on` / `only_alerts` applied), nothing when the card is hidden.
  getCardSize() {
    if (this.style.display === "none") return 0;
    const n = this._shown ?? this._items?.length ?? 0;
    if (!n || !this._config) return 1;
    // A row of large tiles (`layout: tiles`) is about one and a half rows of compact ones.
    const rows = Math.ceil(n / this._cols());
    return 1 + (this._tiles() ? Math.ceil(rows * 1.5) : rows);
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6, rows: "auto" };
  }

  _lang() {
    return rcLang(this.constructor.i18n, this._hass, this._config);
  }

  _t(key, vars) {
    return rcT(this.constructor.i18n, this._lang(), key, vars);
  }

  _areaName() {
    const c = this._config;
    return c.area ? (this._hass.areas?.[c.area]?.name ?? c.area) : "";
  }

  // Re-render only when something visible changed.
  _changed(parts) {
    const sig = JSON.stringify([this._config, this._lang(), parts]);
    if (sig === this._sig) return false;
    this._sig = sig;
    return true;
  }

  // Subclasses implement `_collect()` (the tiles) and `_draw(items)`.
  _render() {
    if (!this._config || !this._hass || !this.shadowRoot) return;
    this._items = this._collect();
    this._draw(this._items);
  }

  _cols() {
    return Math.min(4, Math.max(1, Number(this._config.columns) || 2));
  }

  // `layout: tiles`: one large tile per entity, the size of Home Assistant's Tile card (easier to tap on a phone).
  _tiles() {
    return this._config?.layout === "tiles";
  }

  _paint(level, head, tiles, extraClass = "") {
    // The tile or control with the keyboard focus keeps it through the redraw (a toggle, a step or a two-tap
    // confirmation from the keyboard): tiles by their data-id, controls by their data-k.
    const active = this._byPointer ? null : this.shadowRoot.activeElement;
    const focused = active?.dataset?.id;
    const focusKey = active?.dataset?.k;
    this.shadowRoot.innerHTML = `
      <style>${RC_BASE_STYLES}${this.constructor.styles}</style>
      <ha-card class="lvl-${level}${extraClass}${this._tiles() ? " layout-tiles" : ""}">
        ${head}
        ${tiles ? `<div class="grid" style="--cols:${this._cols()}">${tiles}</div>` : ""}
        ${this._afterGrid()}
      </ha-card>`;
    const root = this.shadowRoot;
    root.querySelector(".pill.action")?.addEventListener("click", (ev) => this._allOff(ev));
    if (this._config.navigation_path) rcBindNav(root.querySelector(".head"), this._config.navigation_path);
    for (const el of root.querySelectorAll(".tile")) {
      this._bindTile(el, (this._items || []).find((i) => i.id === el.dataset.id));
      if (focused && el.dataset.id === focused) el.focus({ preventScroll: true });
    }
    this._bindAfter(root);
    if (focusKey) root.querySelector(`[data-k="${focusKey}"]`)?.focus({ preventScroll: true });
  }

  // What a card adds under its tiles (the Lights card's scenes), and its event wiring.
  _afterGrid() {
    return "";
  }

  _bindAfter() {}

  // The "turn everything off" button of the header (full card) or of the status (mini card).
  _allOff(ev) {
    ev.stopPropagation();
    const ids = (this._items || []).filter((i) => i.on).map((i) => i.id);
    if (!ids.length) return;
    // A host card may ask first (the Overview confirms before turning plugs off); otherwise off at once.
    if (this._confirmOff) this._confirmOff(ids);
    else rcCall(this._hass, "homeassistant", "turn_off", { entity_id: ids });
  }

  // Tap, hold for more-info, and an optional horizontal drag ({ move(x), end(x), step(delta), flush() }). From the
  // keyboard: Enter / Space tap, Shift+Enter or the context-menu key open the details, ←/→ step the drag by ∓/±10
  // (a held key at most every RC_REPEAT_MS), and releasing the arrow calls `flush`.
  _bindPress(el, { onTap, onHold, drag }) {
    let start = null;
    let mode = null; // null | "hold" | "drag"
    let timer = null;
    let lastStep = 0;
    el.addEventListener("pointerdown", (ev) => {
      if (ev.button !== 0) return;
      start = { x: ev.clientX, y: ev.clientY };
      mode = null;
      this._pressing = true;
      clearTimeout(timer);
      timer = setTimeout(() => {
        // The card may have been detached mid-press (nothing else clears this timer): no hold on a dead node.
        if (mode || !this.isConnected) return;
        mode = "hold";
        // The press is settled (no tap): the details may open over the tile, so its pointerup may never come.
        this._released();
        onHold();
      }, RC_HOLD_MS);
    });
    el.addEventListener("pointermove", (ev) => {
      if (!start || mode === "hold") return;
      const dx = ev.clientX - start.x;
      const dy = ev.clientY - start.y;
      if (!mode && drag && Math.abs(dx) > RC_MOVE_PX && Math.abs(dx) > Math.abs(dy)) {
        mode = "drag";
        clearTimeout(timer);
        this._dragging = true;
        el.setPointerCapture(ev.pointerId);
        el.classList.add("dragging");
      } else if (!mode && (Math.abs(dx) > RC_MOVE_PX || Math.abs(dy) > RC_MOVE_PX)) {
        clearTimeout(timer); // scrolling, or dragging what cannot be dragged: not a tap
        start = null;
        this._released();
      }
      if (mode === "drag") drag.move(ev.clientX);
    });
    const end = (ev, cancelled) => {
      clearTimeout(timer);
      if (!start) return;
      const wasDrag = mode === "drag";
      if (wasDrag) {
        this._dragging = false;
        el.classList.remove("dragging");
        if (!cancelled) drag.end(ev.clientX);
        this._sig = null;
      } else if (!mode && !cancelled) {
        onTap();
      }
      start = null;
      mode = null;
      // After a drag, the next update redraws (the bar keeps the new level until the light reports it).
      this._released(!wasDrag);
    };
    // The mouse leaving the tile mid-press (no capture outside a drag) cancels it: neither a tap nor a hold.
    el.addEventListener("pointerleave", () => {
      if (!start || mode) return;
      clearTimeout(timer);
      start = null;
      this._released();
    });
    el.addEventListener("pointerup", (ev) => end(ev, false));
    el.addEventListener("pointercancel", (ev) => end(ev, true));
    el.addEventListener("contextmenu", (ev) => ev.preventDefault());
    el.addEventListener("keydown", (ev) => {
      if ((ev.key === "Enter" && ev.shiftKey) || ev.key === "ContextMenu") {
        ev.preventDefault();
        if (!ev.repeat) onHold();
      } else if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        if (!ev.repeat) onTap();
      } else if (drag?.step && (ev.key === "ArrowLeft" || ev.key === "ArrowRight")) {
        ev.preventDefault();
        if (ev.repeat && ev.timeStamp - lastStep < RC_REPEAT_MS) return;
        lastStep = ev.timeStamp;
        drag.step(ev.key === "ArrowRight" ? 10 : -10);
      }
    });
    // The arrow released: the stepped level goes out now rather than after the pause.
    el.addEventListener("keyup", (ev) => {
      if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") drag?.flush?.();
    });
  }

  // End of a press: renders now what an update brought during it.
  _released(flush = true) {
    this._pressing = false;
    if (!this._deferred || this._dragging) return;
    this._deferred = false;
    if (flush) this._render();
  }

  // Default tile: tap toggles, hold opens the details.
  _bindTile(el, item) {
    this._bindPress(el, {
      onTap: () => !item?.unavailable && rcCall(this._hass, "homeassistant", "toggle", { entity_id: el.dataset.id }),
      onHold: () => rcMoreInfo(this, el.dataset.id),
    });
  }
}

// ── Mini cards ───────────────────────────────────────────────────────────────
// A mini card shows what its full card (`Base`) shows on two lines: the room badge, title and status, then one chip
// per entity. Its zoom button (top right, `zoom: false` removes it) switches it to the full card and back; a click
// anywhere else brings it back too.
// The subclass implements `_drawMini(items)`, which builds the chips and calls `_paintMini`.
// Zoomed in, everything is shown (`only_alerts` and `hide_when_clear` only apply to the compact view). With
// `alertsOnly`, the compact view always shows only what needs a look (no `only_alerts` option then): quiet entities
// show once zoomed in.

const rcMini = (Base, tag, styles, { alertsOnly = false } = {}) =>
  class extends Base {
    static tag = tag;
    static defaults = (({ only_alerts, ...rest }) => ({ ...rest, ...(alertsOnly ? {} : { only_alerts }), zoom: true }))(
      Base.defaults,
    );
    static styles = `${Base.styles}${RC_MINI_STYLES}${styles}`;

    constructor() {
      super();
      // A click anywhere else brings the card back to its compact view.
      this._onUnzoom = (ev) => {
        if (rcOutside(this, ev)) rcUnzoom(this);
      };
    }

    connectedCallback() {
      super.connectedCallback?.();
      this._unzoom ??= watchOutside(this, this._onUnzoom);
      this._unzoom.on();
    }

    disconnectedCallback() {
      super.disconnectedCallback?.();
      this._unzoom?.off();
      // Left (another dashboard view, a conditional card hidden): back to the compact view.
      rcUnzoom(this);
    }

    getCardSize() {
      if (this._zoomed) return super.getCardSize();
      return this.style.display === "none" ? 0 : 1;
    }

    getGridOptions() {
      return { columns: 12, min_columns: 6, rows: "auto" };
    }

    _draw(items) {
      const config = this._config;
      // The base card's own filter does the work: off zoomed in, always on in an `alertsOnly` compact view.
      if (this._zoomed) this._config = { ...config, only_alerts: false, hide_when_clear: false };
      else if (alertsOnly) this._config = { ...config, only_alerts: true };
      try {
        if (this._zoomed) super._draw(items);
        else this._drawMini(items);
      } finally {
        this._config = config;
      }
      this._addZoom();
    }

    _paintMini({ level, icon, status, chips, cls = "", allOff = false }) {
      const c = this._config;
      const nav = c.navigation_path;
      // With `allOff` the status is the "turn everything off" button, like the full card's pill.
      const st = allOff
        ? `<button class="st action" title="${rcEsc(this._t("turn_all_off"))}"><ha-icon icon="mdi:power"></ha-icon><span class="pt">${rcEsc(status)}</span></button>`
        : `<span class="st" title="${rcEsc(status)}"><span class="pt">${rcEsc(status)}</span></span>`;
      this.shadowRoot.innerHTML = `
        <style>${RC_BASE_STYLES}${this.constructor.styles}</style>
        <ha-card class="lvl-${level}${cls}">
          <div class="mini">
            <div class="badge" title="${rcEsc(status)}"><ha-icon icon="${rcEsc(icon)}"></ha-icon></div>
            <div class="body">
              <div class="head${nav ? " nav" : ""}"${nav ? ' role="link" tabindex="0"' : ""}>
                <div class="title">${rcEsc(c.title || this._areaName() || this._t("title"))}</div>
                ${st}
              </div>
              <div class="rs">${chips}</div>
            </div>
          </div>
        </ha-card>`;
      const root = this.shadowRoot;
      if (nav) rcBindNav(root.querySelector(".head"), nav);
      root.querySelector(".st.action")?.addEventListener("click", (ev) => this._allOff(ev));
      // A chip with no entity to open is plain text.
      for (const el of root.querySelectorAll(".r[data-id]")) el.addEventListener("click", () => rcMoreInfo(this, el.dataset.id));
    }

    // Zoom button at the end of the header, top right in both views, added once per render.
    // Its click is the overviews' (rcZoomClick): stop the tap on the title (navigation_path), toggle, keep the
    // keyboard focus (Enter / Space: no click count) on the button that replaced this one.
    _addZoom() {
      const head = this._config.zoom && this.shadowRoot.querySelector(".head");
      if (!head || head.querySelector(".zoom")) return;
      const button = document.createElement("button");
      button.className = "zoom";
      button.title = this._t(this._zoomed ? "zoom_out" : "zoom_in");
      button.innerHTML = `<ha-icon icon="${rcZoomIcon(this)}"></ha-icon>`;
      button.addEventListener("click", (ev) => rcZoomClick(this, ev));
      head.appendChild(button);
    }
  };

const rcBooleans = (...names) => names.map((name) => ({ name, selector: { boolean: {} } }));

const rcAdvanced = (i18n, lang, ...names) => [
  {
    name: "advanced",
    type: "expandable",
    flatten: true,
    schema: names.map((name) =>
      name === "language"
        ? {
            name,
            selector: {
              select: {
                mode: "dropdown",
                options: [
                  { value: "", label: rcT(i18n, lang, "ed_language_auto") },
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
          }
        : { name, selector: { object: {} } },
    ),
  },
];
// `schema(lang, hass, config)` lists the fields; options left at the card's default are not written to the YAML
// (list defaults such as `exclude: []` are not shown in the form: an empty list is never written anyway).
// `autos` maps an option to its default worked out from the config (`(hass, config) => value`): shown in the form
// while unset, and kept out of the YAML when left at it.
// Entity lists the form edits with an entity picker (ids only): an item written `{ entity, name, icon }` in YAML shows as its entity,
// and gets its name and icon back when the form changes the list (ha-room-card#77).
const RC_ENTITY_LISTS = ["include"];
const rcListIds = (list) => (Array.isArray(list) ? list.map((e) => (typeof e === "string" ? e : e?.entity)).filter(Boolean) : list);
const rcListKeep = (ids, before) =>
  Array.isArray(ids) ? ids.map((id) => (Array.isArray(before) ? before.find((e) => typeof e === "object" && e?.entity === id) : undefined) ?? id) : ids;

const rcEditor = ({ card, helpers, schema, autos = {} }) => {
  const i18n = card.i18n;
  const defaults = { show_title: true, ...Object.fromEntries(Object.entries(card.defaults).filter(([, v]) => !Array.isArray(v))) };
  return class extends HTMLElement {
    setConfig(config) {
      this._config = config;
      this._update();
    }

    set hass(hass) {
      this._hass = hass;
      this._update();
    }

    _update() {
      if (!this._hass || !this._config) return;
      const lang = rcLang(i18n, this._hass, this._config);
      // Read by the label and helper callbacks, set once on the form: a language change must reach them too.
      this._lang = lang;
      if (!this._form) {
        this._form = document.createElement("ha-form");
        this._form.computeHelper = (s) =>
          helpers.includes(s.name) ? rcT(i18n, this._lang, `ed_${s.name}_helper`) : undefined;
        this._form.addEventListener("value-changed", (ev) => {
          const config = { ...ev.detail.value };
          for (const k of RC_ENTITY_LISTS) if (k in config) config[k] = rcListKeep(config[k], this._config[k]);
          for (const k of Object.keys(config)) {
            const v = config[k];
            if (v === "" || v == null || (Array.isArray(v) && !v.length) || defaults[k] === v) delete config[k];
          }
          for (const [k, auto] of Object.entries(autos)) {
            const untouched = this._config[k] === undefined && config[k] === auto(this._hass, this._config);
            if (untouched || config[k] === auto(this._hass, config)) delete config[k];
          }
          this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
        });
        this.appendChild(this._form);
      }
      this._form.hass = this._hass;
      // A new data or schema object re-renders the whole form: the data only changes with the config.
      const memo = (this._memo ||= {});
      const h = this._hass;
      this._form.data = rcMemo(memo, "data", [this._config, h.areas], () => {
        const data = { ...defaults, ...this._config };
        for (const k of RC_ENTITY_LISTS) if (k in data) data[k] = rcListIds(data[k]);
        for (const [k, auto] of Object.entries(autos)) data[k] ??= auto(h, this._config);
        return data;
      });
      // The schema and its labels, set again when they change, the translated texts included: the same language
      // reads other texts once its file is in (scripts/i18n-split.mjs), and the form only redraws its labels for a new
      // schema or a new computeLabel.
      // Built at each update (a short list, no discovery), set on the form only when it reads differently.
      const form = schema(lang, h, this._config);
      const names = form.flatMap((f) => [f.name, ...(f.schema || []).map((x) => x.name)]);
      const key = JSON.stringify([lang, form, names.map((n) => rcT(i18n, lang, `ed_${n}`))]);
      if (key !== this._schemaKey) {
        this._schemaKey = key;
        this._form.computeLabel = (s) => rcT(i18n, this._lang, `ed_${s.name}`);
        this._form.schema = form;
      }
    }
  };
};

const rcRegister = (card, editor, name, description) => {
  if (customElements.get(card.tag)) return;
  pickerDefine(card.tag, card);
  pickerDefine(`${card.tag}-editor`, editor);
  localCards = localCards || [];
  localCards.push({
    type: card.tag,
    name,
    description,
    preview: true,
    documentationURL: "https://github.com/juju35/ha-media-server-card",
  });
};

if (!customElements.get("media-server-card")) {
  
}

// ── Common styles ────────────────────────────────────────────────────────────
const RC_BASE_STYLES = `
  :host {
    --rc-ok: var(--success-color, #43a047);
    --rc-warn: var(--warning-color, #ffa600);
    --rc-alert: var(--error-color, #db4437);
    --rc-info: var(--info-color, #039be5);
    --rc-light: var(--state-light-active-color, #ffb300);
    --rc-plug: var(--state-switch-on-color, var(--primary-color, #03a9f4));
    --rc-idle: var(--secondary-text-color, #9e9e9e);
    --rc-na: var(--disabled-color, #9e9e9e);
    display: block;
    min-width: 0;
  }
  /* The card answers its own width (container queries). That containment drops its content from its natural width: in
     a wrapper sized by its content (inline-block, a grid's auto column, a flex row: layout-card, button-card…) it would
     shrink to its padding. The empty grid below (no height) gives the host a natural width of 344 px there, as a
     preferred width only: its column is minmax(0, …), so the card still shrinks to its column in a grid card, a
     horizontal stack or a 1fr column, even wrapped in a <div> (hui-card in layout-card). contain-intrinsic-inline-size
     or a min-width in px would be a minimum there, and the card would overflow. */
  :host::before { content: ""; display: grid; grid-template-columns: minmax(0, 344px); height: 0; }
  ha-card { padding: 12px; overflow: hidden; container-type: inline-size; }
  ha-card.lvl-alert { box-shadow: 0 0 0 1px color-mix(in srgb, var(--rc-alert) 45%, transparent), var(--ha-card-box-shadow, none); }

  .head { display: flex; align-items: center; gap: 10px; }
  .head.nav { cursor: pointer; }
  .head.nav:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; border-radius: 4px; }
  .badge { flex: none; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center;
           background: color-mix(in srgb, var(--c) 16%, transparent); color: var(--c); }
  .badge ha-icon { --mdc-icon-size: 24px; }
  .lvl-alert .badge { animation: rc-pulse 1.6s ease-in-out infinite; }
  /* Narrow header: the title keeps a few letters (never 0 px), the status pill shrinks and ellipsises, the icon buttons
     (zoom, power) never shrink; under 200 px the pill is only its coloured dot, its text kept for screen readers. */
  .title { flex: 1 1 0; min-width: 5ch; font-size: 16px; font-weight: 500; color: var(--primary-text-color);
           white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
           /* show_title: false keeps the title's room (the pill and buttons stay in place) */
  :host([hide-title]) .head > .title { visibility: hidden; }
  .pill { all: unset; flex: 0 1 auto; min-width: 0; box-sizing: border-box; position: relative;
          display: inline-flex; align-items: center; gap: 3px; font-size: 11px; font-weight: 500;
          padding: 1px 8px; border-radius: 999px; background: color-mix(in srgb, var(--c) 14%, transparent);
          /* Coloured text is half the accent, half the text colour: 4.5:1 on its tint in light and dark themes, where
             the bare accent (amber above all) is not. */
          color: color-mix(in srgb, var(--c) 50%, var(--primary-text-color, #212121)); }
  .pt { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .pill ha-icon { flex: none; }
  /* A card this narrow (6 columns of the Sections view on a phone): the title is at its few letters already, so the
     status pill goes to a line of its own under it, where its whole label fits, rather than end with "…". */
  @container (max-width: 260px) {
    .head { flex-wrap: wrap; row-gap: 4px; }
    .head::after { content: ""; order: 1; flex: 1 0 100%; }
    .head > .pill { order: 2; margin-left: 50px; max-width: calc(100% - 50px); }
  }
  @container (max-width: 200px) {
    /* Under 200 px the pill is only its dot again: back on the title's line. */
    .head { flex-wrap: nowrap; }
    .head::after { content: none; }
    .head > .pill { order: 0; margin-left: 0; max-width: none; }
    .head > .pill .pt, .st .pt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    .head > .pill:not(.action), .st { flex: none; padding: 0; width: 18px; height: 18px; justify-content: center; background: none; }
    .head > .pill:not(.action)::before, .st::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
    .head > .pill.action { padding: 1px 4px; }
    /* A full card this narrow (6 columns of the Sections view on a phone): a smaller badge, no side chip in the header. */
    .head { gap: 6px; }
    .head > .badge { width: 32px; height: 32px; }
    .head > .badge ha-icon { --mdc-icon-size: 20px; }
    .head > .chip { display: none; }
  }
  .pill.action { cursor: pointer; }
  .pill.action:hover { background: color-mix(in srgb, var(--c) 24%, transparent); }
  .pill.action:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  .pill ha-icon { --mdc-icon-size: 12px; margin-left: -2px; }

  .grid { display: grid; grid-template-columns: repeat(var(--cols), minmax(0, 1fr)); gap: 6px; margin-top: 8px; }
  .tile { all: unset; position: relative; overflow: hidden; box-sizing: border-box; cursor: pointer; min-width: 0;
          display: flex; align-items: center; gap: 8px; padding: 5px 8px 5px 5px; border-radius: 10px;
          touch-action: pan-y; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none;
          background: color-mix(in srgb, var(--t) 9%, var(--secondary-background-color, transparent));
          border: 1px solid color-mix(in srgb, var(--t) 22%, transparent); transition: background .2s, border-color .2s; }
  .tile.off, .tile.na { background: var(--secondary-background-color, transparent); border-color: transparent; }
  .tile.na { --t: var(--rc-na); opacity: .7; }
  .tile:hover { background: color-mix(in srgb, var(--t) 15%, var(--secondary-background-color, transparent)); }
  .tile:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  .ic, .txt { position: relative; }
  .ic { flex: none; width: 28px; height: 28px; border-radius: 50%; display: grid; place-items: center;
        color: var(--t); background: color-mix(in srgb, var(--t) 20%, transparent); }
  .ic ha-icon { --mdc-icon-size: 16px; }
  .txt { display: flex; flex-direction: column; min-width: 0; }
  .name { font-size: 13px; font-weight: 500; line-height: 1.2; color: var(--primary-text-color);
          white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  /* A reading is never cut: on a narrow tile it goes on to a second line (the name, a label, keeps its ellipsis). */
  .state { font-size: 11px; line-height: 1.2; color: var(--secondary-text-color); overflow-wrap: break-word; }
  /* A card this narrow (a phone, 6 columns of the Sections view): one tile per row, whatever the columns option. */
  @container (max-width: 260px) { .grid { grid-template-columns: minmax(0, 1fr); } }
  /* layout: tiles — the size of Home Assistant's Tile card — 56 px high, a 40 px icon, the name over the state. */
  .layout-tiles .grid { gap: 8px; }
  .layout-tiles .tile { min-height: 56px; gap: 10px; padding: 8px 10px 8px 8px; border-radius: 10px; }
  .layout-tiles .ic { width: 40px; height: 40px; }
  .layout-tiles .ic ha-icon { --mdc-icon-size: 24px; }
  .layout-tiles .txt { gap: 2px; }
  .layout-tiles .name { font-size: 14px; line-height: 1.25; }
  .layout-tiles .state { font-size: 12px; line-height: 1.25; }

  @keyframes rc-blink { 0%, 100% { opacity: 1 } 50% { opacity: .35 } }
  @keyframes rc-pulse { 0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--c) 45%, transparent) }
                        50% { box-shadow: 0 0 0 7px transparent } }
  @media (prefers-reduced-motion: reduce) { .tile, .lvl-alert .badge { animation: none; transition: none; } }
`;

// Mini cards: layout, chips and zoom button. A chip is plain (icon and text) until it needs a look: then a tinted pill.
// The zoom / detail button of the mini cards and the overviews.
const RC_ZOOM_STYLES = `
  /* 40 px to tap, laid out as the 24 px it looks (the negative margins). */
  .zoom { all: unset; flex: none; cursor: pointer; width: 40px; height: 40px; margin: -12px -12px -12px -8px; border-radius: 50%;
          display: grid; place-items: center; color: var(--secondary-text-color); }
  .zoom ha-icon { --mdc-icon-size: 16px; }
  .zoom:hover { background: color-mix(in srgb, var(--rc-idle) 16%, transparent); color: var(--primary-text-color); }
  .zoom:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 1px; }
`;

const RC_MINI_STYLES = `${RC_ZOOM_STYLES}
  /* The badge sits 12px from the card's top-left corner, like the other ha-* cards, beside the title and the readings. */
  ha-card:has(.mini) { padding: 12px; }
  .mini { display: flex; align-items: flex-start; gap: 10px; }
  /* The badge keeps the full card's size (40 px, icon 24 px): the body is at least as tall, a lone title line centred
     beside it. */
  .body { flex: 1; min-width: 0; min-height: 40px; display: flex; flex-direction: column; justify-content: center; gap: 4px; }
  .mini .head { gap: 8px; }
  .mini .title { line-height: 1.25; }
  .st { flex: 0 1 auto; min-width: 0; position: relative; display: inline-flex; align-items: center;
        margin-left: auto; font-size: 11px; font-weight: 500; color: var(--c); }
  .rs { display: flex; flex-wrap: wrap; gap: 2px 4px; margin-left: -4px; }
  .rs:empty { display: none; }
  /* A chip never runs past the card: a long name ends with an ellipsis. */
  .r { all: unset; cursor: pointer; display: inline-flex; align-items: baseline; gap: 1px; padding: 0 5px 0 4px;
       box-sizing: border-box; min-width: 0; max-width: 100%; overflow: hidden;
       border-radius: 999px; font-size: 12px; font-weight: 500; line-height: 24px; white-space: nowrap; --t: var(--rc-ok);
       color: var(--primary-text-color); }
  .r ha-icon { --mdc-icon-size: 13px; flex: none; color: var(--t); align-self: center; margin-right: 2px; }
  .r > span { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
  .r.pill { color: color-mix(in srgb, var(--t) 50%, var(--primary-text-color, #212121)); background: color-mix(in srgb, var(--t) 14%, transparent); }
  .r:hover { background: color-mix(in srgb, var(--t) 20%, var(--secondary-background-color, transparent)); }
  .r:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
`;

// ── media-server-card ──
{
/**
 * media-server-card / media-server-mini-card: what the media server is doing. Four counters (streams, coming up,
 * downloading, requests) that open their list, what is playing and the download queue.
 * https://github.com/juju35/ha-media-server-card
 */

// The badge's icon of each state (its colour is the stylesheet's).
const MS_ICONS = { playing: "mdi:play-box-multiple", downloading: "mdi:download-box", idle: "mdi:play-box-multiple-outline", offline: "mdi:lan-disconnect", none: "mdi:play-box-multiple-outline" };
const MS_TABS = [
  ["playing", "c_streams", "mdi:play"],
  ["coming", "c_coming", "mdi:calendar-clock"],
  ["queue", "c_downloads", "mdi:download"],
  ["requests", "c_requests", "mdi:account-clock"],
];
// One loop of the banner's animation (s): the screen's picture breathes while something plays.
const MS_LOOP = 3;
// How often the lists are fetched again (ms); a count that changes fetches them MS_DEBOUNCE later, once for a burst of
// changes; an action that never answered is tried again after MS_RETRY.
const MS_REFRESH = 5 * 60 * 1000;
const MS_DEBOUNCE = 2000;
const MS_RETRY = 15 * 60 * 1000;
// A request id the buttons can carry in data-rid and a selector (Seerr's are numbers).
const MS_RID = /^[\w-]{1,64}$/;

// ── Banner ───────────────────────────────────────────────────────────────────
// The illustrated header's scene: 200 × 80, drawn to the banner's right edge. A living room: the television on its
// stand, a speaker, a lamp and the arm of the sofa. While something plays, the screen shows a picture that breathes
// and a play sign; idle, the screen is off. By night (the dark theme), the room is dark and the lamp is lit.
const msScene = ({ night, playing, animate, uid }) => {
  const wall = night ? "#2a2433" : "#efe8f4";
  const tv = night ? "#0e0c13" : "#1d1b26";
  const sofa = night ? ["#4b3f6b", "#40365c"] : ["#8e7cc3", "#7b68b0"];
  const glow = animate && playing ? `<animate attributeName="opacity" values=".12;.32;.12" dur="${MS_LOOP}s" repeatCount="indefinite"/>` : "";
  const shift = animate && playing ? `<animateTransform attributeName="gradientTransform" type="translate" values="0 0;.25 0;0 0" dur="${MS_LOOP}s" repeatCount="indefinite"/>` : "";
  const screen = playing
    ? `<rect x="73" y="13" width="80" height="44" rx="1" fill="url(#s${uid})"/>
       <circle cx="96" cy="30" r="9" fill="#fff" opacity=".18">${glow}</circle>
       <path d="M74 54 L96 38 L112 48 L130 34 L152 50 L152 56 L74 56Z" fill="#000" opacity=".18"/>
       <path d="M108 30 L108 42 L118 36Z" fill="#fff" opacity=".9"/>`
    : `<rect x="73" y="13" width="80" height="44" rx="1" fill="${night ? "#16131d" : "#2b2836"}"/><path d="M78 16 L100 16 L80 34Z" fill="#fff" opacity=".05"/>`;
  return `<defs><linearGradient id="s${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7048e8"/><stop offset="1" stop-color="#e64980"/>${shift}</linearGradient></defs>
    <rect width="200" height="80" fill="${wall}" opacity=".0"/>
    <rect x="70" y="10" width="86" height="50" rx="3" fill="${tv}"/>${screen}
    <rect x="104" y="60" width="18" height="4" fill="${tv}"/>
    <rect x="60" y="64" width="110" height="6" rx="1" fill="${night ? "#4a372f" : "#6d4c41"}"/>
    <rect x="164" y="34" width="12" height="30" rx="2" fill="${night ? "#241f2c" : "#3b3346"}"/><circle cx="170" cy="44" r="3" fill="#6b5f7a"/><circle cx="170" cy="55" r="4" fill="#6b5f7a"/>
    <path d="M8 80 V58 Q8 50 16 50 H52 Q60 50 60 58 V80Z" fill="${sofa[0]}"/><rect x="4" y="60" width="60" height="20" rx="6" fill="${sofa[1]}"/>
    <rect x="182" y="40" width="3" height="28" fill="#6b5f7a"/><path d="M176 40 H192 L188 30 H180Z" fill="${night ? "#ffd75e" : "#ffe8a3"}"/>
    ${night ? `<path d="M178 40 L170 72 H198 L190 40Z" fill="#ffd75e" opacity=".12"/>` : ""}`;
};

// The status pill's place, decided by measurement after each render and each new width (the same rule on every
// card): on the title row, right after the title, only when the whole title and the pill's whole label fit there;
// otherwise on its own line under the subtitle (clamped to one line). When the label is still cut there, or the text
// block leaves the banner or runs over its ground strip, the pill keeps its dot alone, on the title row (its label
// stays in title and aria-label). A card of 200 px or less shows the dot alone anyway (CSS), beside the title.
// A text's whole width (px, fractional), cut or not: its text measured by a range, which neither the ellipsis nor the
// box clips — scrollWidth and clientWidth are whole pixels, so a text cut by less than one went unseen.
const msTextWidth = (el) => {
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
const msPlacePill = (head, row, ground) => {
  if (!head) return;
  head.removeAttribute("data-wrap");
  head.removeAttribute("data-dot");
  const pill = row.querySelector(":scope > .bpill, :scope > .pill");
  const text = pill?.querySelector(".bpt, .pt");
  if (!text?.getBoundingClientRect || text.getBoundingClientRect().width <= 1) return;
  const name = row.querySelector(".title");
  const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
  const title = name ? msTextWidth(name) + gap : 0;
  if (title + pill.getBoundingClientRect().width <= row.getBoundingClientRect().width + 0.05) return;
  head.setAttribute("data-wrap", "");
  const box = row.parentElement.getBoundingClientRect();
  const frame = head.getBoundingClientRect();
  const out = ground && (box.bottom > ground.getBoundingClientRect().top + 0.5 || box.top < frame.top - 0.5);
  if (msTextWidth(text) > text.getBoundingClientRect().width + 0.05 || out) {
    head.removeAttribute("data-wrap");
    head.setAttribute("data-dot", "");
  }
};

// ── Card ─────────────────────────────────────────────────────────────────────
class MediaServerCard extends RcCard {
  static tag = "media-server-card";
  static i18n = MS_I18N;
  static defaults = { illustration: true, illustration_theme: "auto", show_subtitle: true, show_requests: true, requests_actions: false, animations: true, max_items: 4 };

  static getStubConfig() {
    return {};
  }

  getCardSize() {
    return 7;
  }

  connectedCallback() {
    super.connectedCallback?.();
    this._timer ??= setInterval(() => this._fetch(), MS_REFRESH);
    // A click elsewhere on the page closes the confirmation popup (as Cancel).
    this._outside ??= watchOutside(this, (ev) => {
      if (this._confirm && rcOutside(this, ev)) this._closeConfirm(false);
    });
    this._outside.on();
    // A new width: the status pill is fitted again (in the next frame, and only for a new width).
    if (typeof ResizeObserver !== "function") return;
    this._resize ??= new ResizeObserver((entries) => {
      // The exact width: a CSS breakpoint crossed by a fraction of a pixel changes the header too.
      const w = entries.at(-1).contentRect.width;
      if (w === this._fitWidth) return;
      this._fitWidth = w;
      cancelAnimationFrame(this._fitFrame);
      this._fitFrame = requestAnimationFrame(() => this._fitPill());
    });
    this._resize.observe(this);
  }

  disconnectedCallback() {
    super.disconnectedCallback?.();
    clearInterval(this._timer);
    this._timer = undefined;
    clearTimeout(this._soon);
    this._soon = undefined;
    this._resize?.disconnect();
    this._fitWidth = undefined;
    if (this._fitFrame) cancelAnimationFrame(this._fitFrame);
    // Left (another view): back to the overview, the confirmation popup closed.
    this._tab = null;
    this._outside?.off();
    this._confirm = null;
    window.removeEventListener("keydown", this._onConfirmKey);
  }

  // The lists from the integrations' actions (with return_response), for the platforms found, all at once. A second
  // request while one runs is done right after it.
  async _fetch() {
    const h = this._hass;
    if (!h?.callWS) return;
    if (this._busy) {
      this._again = true;
      return;
    }
    this._busy = true;
    const started = Date.now();
    const lists = { coming: [], queue: [], requests: [] };
    let any = false;
    try {
      this._ways ||= {};
      this._failed ||= {};
      const now = Date.now();
      const jobs = MS_ACTIONS.filter(([d, s]) => h.services?.[d]?.[s] && !(now - (this._failed[`${d}.${s}`] ?? -Infinity) < MS_RETRY));
      const done = await Promise.all(jobs.map(([d, s, kind]) => this._call(h, d, s).then((resp) => [d, kind, resp])));
      for (const [domain, kind, resp] of done) {
        if (!resp) continue;
        any = true;
        lists[kind].push(...msItems(resp.response ?? resp, kind).map((x) => ({ ...x, app: domain })));
      }
    } finally {
      this._busy = false;
    }
    this._lists = any ? lists : null;
    this._listsAt = Date.now();
    // A request approved or declined before this fetch started is no longer pending in its answer: its row goes.
    for (const [rid, done] of Object.entries(this._acted || {})) if (done.at <= started) delete this._acted[rid];
    this._sig = null;
    this._render();
    if (this._again) {
      this._again = false;
      this._fetch();
    }
  }

  // One action: called the way that answered last time, else each way in turn (the integration's config entries ×
  // the entry field's two names × Seerr's filter) until one answers, which is kept. When none answers, the action
  // waits MS_RETRY before it is tried again; with no config entry known yet (the registry still loading), nothing is
  // kept and it is tried at the next fetch.
  async _call(h, domain, service) {
    const key = `${domain}.${service}`;
    // Sonarr's calendar looks one day ahead by default, often empty: `upcoming_days` (7 by default, 1 to 30)
    const ahead = domain === "sonarr" && service === "get_upcoming" ? { days: msDays(this._config?.upcoming_days) } : {};
    const call = (w) => h.callWS({ type: "call_service", domain, service, service_data: { [w.field]: w.entry, ...w.more, ...ahead }, return_response: true }).catch(() => null);
    const known = this._ways[key];
    if (known) {
      const resp = await call(known);
      if (resp) return resp;
      delete this._ways[key];
    }
    const entries = msEntries(h, domain);
    if (!entries.length) return null;
    const extra = domain === "overseerr" ? [{ status: "pending" }, {}] : [{}];
    for (const entry of entries)
      for (const field of ["entry_id", "config_entry_id"])
        for (const more of extra) {
          const way = { entry, field, more };
          const resp = await call(way);
          if (resp) {
            this._ways[key] = way;
            delete this._failed[key];
            return resp;
          }
        }
    this._failed[key] = Date.now();
    return null;
  }

  _fmt(v, digits) {
    try {
      return msIntl(Intl.NumberFormat, this._lang(), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v);
    } catch {
      return v.toFixed(digits);
    }
  }

  _pct(v) {
    try {
      return msIntl(Intl.NumberFormat, this._lang(), { style: "percent", maximumFractionDigits: 0 }).format(Math.round(v) / 100);
    } catch {
      return `${Math.round(v)}%`;
    }
  }

  // A disk size: in TB from 1000 GB on.
  _size(v, unit) {
    if (/^GB$/i.test(unit) && v >= 1000) return `${this._fmt(v / 1000, 1)} TB`;
    return `${this._fmt(v, v >= 100 ? 0 : 1)} ${unit}`;
  }

  // A date as a day and a time: "Today 21:00", "Tomorrow 20:30", "Friday 22:00".
  _when(t) {
    if (t == null) return "";
    const lang = this._lang();
    const d0 = new Date();
    d0.setHours(0, 0, 0, 0);
    const days = Math.floor((t - d0.getTime()) / 864e5);
    const time = msIntl(Intl.DateTimeFormat, lang, { hour: "numeric", minute: "2-digit" }).format(new Date(t));
    const day = days === 0 ? this._t("today") : days === 1 ? this._t("tomorrow") : msIntl(Intl.DateTimeFormat, lang, days < 7 && days > 0 ? { weekday: "long" } : { day: "numeric", month: "short" }).format(new Date(t));
    return `${day} ${time}`;
  }

  // The sessions, the counts and the lists.
  _collect() {
    const h = this._hass;
    const c = this._config;
    const found = rcMemo((this._memo ||= {}), "find", [c.entities, h.entities], () => msFind(h, c.entities || {}));
    const players = (c.players?.length ? c.players : found.players).filter((id) => h.states[id]);
    const sessions = players
      .map((id) => h.states[id])
      .filter((st) => st.state === "playing" || st.state === "paused")
      .map(msSession)
      .sort((a, b) => a.paused - b.paused);
    const sum = (role) => {
      const vals = (found.roles[role] || []).map((id) => msNum(h.states[id])).filter((v) => v != null);
      return vals.length ? vals.reduce((a, b) => a + b, 0) : null;
    };
    const counts = { upcoming: sum("upcoming"), queue: sum("queue"), wanted: sum("wanted"), requests: sum("requests"), transcoding: sum("transcoding"), watching: sum("watching") };
    const bwSt = (found.roles.bandwidth || []).map((id) => h.states[id]).find((st) => msNum(st) != null);
    const diskSt = (found.roles.diskspace || []).map((id) => h.states[id]).find((st) => msNum(st) != null);
    // The lists, fetched at first, every MS_REFRESH and shortly after a count changes (see MS_DEBOUNCE).
    const key = JSON.stringify(counts);
    const stale = !this._listsAt || Date.now() - this._listsAt > MS_REFRESH;
    if (h.callWS && !this._soon && (this._listsKey !== key || (stale && !this._busy))) {
      this._listsKey = key;
      if (!this._listsAt && !this._busy) this._fetch();
      else
        this._soon = setTimeout(() => {
          this._soon = undefined;
          this._fetch();
        }, MS_DEBOUNCE);
    }
    const L = this._lists;
    const now = Date.now();
    const coming = (L?.coming || []).filter((x) => x.date == null || x.date >= now - 3 * 3.6e6).sort((a, b) => (a.date ?? Infinity) - (b.date ?? Infinity));
    const queue = (L?.queue || []).slice().sort((a, b) => (b.progress ?? -1) - (a.progress ?? -1));
    const requests = (L?.requests || []).filter((x) => !x.status || /pending|1/.test(x.status) || x.status === "pending");
    const streams = sessions.length || counts.watching || 0;
    const nComing = L ? coming.length : (counts.upcoming ?? 0);
    const nQueue = L ? queue.length : (counts.queue ?? 0);
    const nReq = L?.requests.length ? requests.length : (counts.requests ?? 0);
    const none = !found.platforms.length && !players.length;
    const playing = sessions.some((s) => !s.paused) || (!sessions.length && streams > 0);
    const state = none ? "none" : streams > 0 ? "playing" : nQueue > 0 ? "downloading" : "idle";
    const unit = bwSt?.attributes?.unit_of_measurement || "kbit/s";
    const mbps = bwSt ? (/^Mbit/i.test(unit) ? msNum(bwSt) : /^Gbit/i.test(unit) ? msNum(bwSt) * 1000 : msNum(bwSt) / 1000) : null;
    return {
      none,
      state,
      playing,
      name: c.title || this._t("title"),
      sub: found.platforms.map((p) => MS_NAMES[p]).join(" · "),
      sessions,
      streams,
      transcoding: counts.transcoding,
      mbps,
      disk: diskSt ? this._size(msNum(diskSt), diskSt.attributes?.unit_of_measurement || "GB") : null,
      coming,
      queue,
      requests,
      nComing,
      nQueue,
      nReq,
      wanted: counts.wanted,
      hasLists: !!L,
      roles: found.roles,
    };
  }

  _dark() {
    return !!this._hass.themes?.darkMode;
  }

  // The banner's night: forced by `illustration_theme`, else Home Assistant's dark theme alone.
  _night() {
    const theme = this._config.illustration_theme;
    if (theme === "night" || theme === "day") return theme === "night";
    return this._dark();
  }

  _animate() {
    if (this._config.animations === false) return false;
    try {
      return !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    } catch {
      return true;
    }
  }

  // Unique per card: the SVG ids of several cards on one page never clash.
  _id() {
    this._uid ||= Math.random().toString(36).slice(2, 8);
    return this._uid;
  }

  _status(m) {
    return m.state === "playing" ? this._t("st_playing", { n: m.streams }) : this._t(`st_${m.state === "none" ? "offline" : m.state}`);
  }

  // The illustrated header: the badge (the state's icon, in the state's colour), the title and `sub` on the wall at
  // the left, the living room at the right, a 10 px parquet strip edge to edge.
  _banner(m, sub, pill = "") {
    const nav = this._config.navigation_path;
    const night = this._night();
    const scene = msScene({ night, playing: m.playing, animate: this._animate(), uid: this._id() });
    const chip = pill ? `<span class="bpill" title="${rcEsc(pill)}" aria-label="${rcEsc(pill)}"><span class="bdot"></span><span class="bpt">${rcEsc(pill)}</span></span>` : "";
    return `
      <div class="banner${night ? " night" : ""}">
        <div class="head${nav ? " nav" : ""}"${nav ? ' role="link" tabindex="0"' : ""}>
          <div class="badge"><ha-icon icon="${MS_ICONS[m.state]}"></ha-icon></div>
          <div class="tt"><div class="trow"><div class="title">${rcEsc(m.name)}</div>${chip}</div>${sub}</div>
        </div>
        <svg class="room" viewBox="0 0 200 80" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${scene}</svg>
        <div class="ground"></div>
      </div>`;
  }

  // The status pill's place, on the banner and on the classic header (see msPlacePill).
  _fitPill() {
    for (const row of this.shadowRoot?.querySelectorAll?.(".trow") || []) {
      const banner = row.closest(".banner");
      msPlacePill(banner || row.closest(".head"), row, banner?.querySelector(".ground"));
    }
  }

  _ep(x) {
    return x.ep ? this._t("episode", { s: x.ep.s, e: x.ep.e }) : "";
  }

  _thumb(title) {
    const [a, b] = msHue(title);
    return `<span class="th" style="background:linear-gradient(135deg, ${a}, ${b})" aria-hidden="true"></span>`;
  }

  _bar(p, cls = "") {
    return p == null ? "" : `<span class="bar${cls}"><span style="width:${Math.round(p)}%"></span></span>`;
  }

  // The four counters, each opening its list.
  _counters(m) {
    const c = this._config;
    const subs = {
      playing: m.streams ? [m.mbps != null && `${this._fmt(m.mbps, m.mbps >= 100 ? 0 : 1)} Mb/s`, m.transcoding ? this._t("sub_transcode", { n: m.transcoding }) : null].filter(Boolean).join(" · ") || this._t("now_playing") : this._t("sub_none"),
      coming: m.coming[0]?.date ? this._t("sub_next", { d: this._when(m.coming[0].date) }) : m.nComing ? "" : this._t("sub_none"),
      queue: m.nQueue ? this._t("sub_queued") : m.wanted ? this._t("sub_wanted", { n: m.wanted }) : this._t("sub_none"),
      requests: m.nReq ? this._t("sub_pending") : this._t("sub_none"),
    };
    const value = { playing: m.streams, coming: m.nComing, queue: m.nQueue, requests: m.nReq };
    return `<div class="ctr">${MS_TABS.filter(([k]) => k !== "requests" || c.show_requests !== false)
      .map(
        ([k, label, icon]) =>
          `<button class="cn c-${k}${this._tab === k ? " on" : ""}" data-tab="${k}" data-toggle="1" data-k="tab-${k}" aria-pressed="${this._tab === k}"><span class="cl"><ha-icon icon="${icon}"></ha-icon>${rcEsc(this._t(label))}</span><span class="cv">${value[k]}</span><span class="cs">${rcEsc(subs[k])}</span></button>`,
      )
      .join("")}</div>`;
  }

  _rows(kind, m) {
    const max = Math.max(1, Math.min(20, Number(this._config.max_items) || 4));
    if (kind === "playing") {
      if (!m.sessions.length) return `<div class="empty">${rcEsc(this._t("nothing_playing"))}</div>`;
      return `<div class="pl">${m.sessions
        .slice(0, max)
        .map(
          (s) =>
            `<button class="ps" data-id="${rcEsc(s.id)}">${this._thumb(s.title)}<span class="pt2"><span class="tl">${rcEsc(s.title)}</span><span class="sb">${rcEsc([this._ep(s), s.device, s.paused ? this._t("paused") : ""].filter(Boolean).join(" · "))}</span>${this._bar(s.progress == null ? null : s.progress * 100)}</span></button>`,
        )
        .join("")}</div>`;
    }
    if (!m.hasLists) return `<div class="empty">${rcEsc(this._t("no_list"))}</div>`;
    const list = { coming: m.coming, queue: m.queue, requests: m.requests }[kind];
    if (!list.length) return `<div class="empty">${rcEsc(this._t({ coming: "nothing_coming", queue: "nothing_queued", requests: "nothing_requested" }[kind]))}</div>`;
    return `<div class="li">${list
      .slice(0, max)
      .map((x) => {
        const title = [x.title, this._ep(x)].filter(Boolean).join(" ");
        if (kind === "queue")
          return `<div class="qi"><span class="tl">${rcEsc(title)}</span><span class="pc">${x.progress == null ? "" : this._pct(x.progress)}</span>${this._bar(x.progress, " dl")}</div>`;
        if (kind === "coming") return `<div class="ci">${this._thumb(x.title)}<span class="pt2"><span class="tl">${rcEsc(title)}</span><span class="sb">${rcEsc([x.episode, MS_NAMES[x.app]].filter(Boolean).join(" · "))}</span></span><span class="wh">${rcEsc(this._when(x.date))}</span></div>`;
        const rid = x.id == null ? "" : String(x.id);
        const done = this._acted?.[rid]?.status;
        const st = done ? this._t(`req_${done}`) : x.status && this._t(`req_${x.status}`) !== `req_${x.status}` ? this._t(`req_${x.status}`) : this._t("req_pending");
        const acts = !done && MS_RID.test(rid) ? this._reqButtons(rid, title) : "";
        return `<div class="ci">${this._thumb(x.title)}<span class="pt2"><span class="tl">${rcEsc(title)}</span><span class="sb">${rcEsc(x.user ? this._t("by", { u: x.user }) : "")}</span></span>${acts || `<span class="rq${done ? ` ${done}` : ""}">${rcEsc(st)}</span>`}</div>`;
      })
      .join("")}</div>`;
  }

  // Under the counters: the overview (what is playing, the queue), or the list of the counter tapped, with its tabs.
  _panel(m) {
    if (this._tab) {
      const tabs = MS_TABS.filter(([k]) => k !== "requests" || this._config.show_requests !== false)
        .map(([k, label]) => `<button class="tb${this._tab === k ? " on" : ""}" data-tab="${k}" data-k="tb-${k}" aria-pressed="${this._tab === k}">${rcEsc(this._t(label))}</button>`)
        .join("");
      return `<div class="box"><div class="tabs"><div class="tbs" role="group">${tabs}</div><button class="tb back" data-tab="" data-k="tb-back" title="${rcEsc(this._t("back"))}" aria-label="${rcEsc(this._t("back"))}"><ha-icon icon="mdi:close"></ha-icon></button></div>${this._rows(this._tab, m)}</div>`;
    }
    const playing = `<div class="box"><div class="bh"><span><ha-icon icon="mdi:play"></ha-icon>${rcEsc(this._t("now_playing"))}</span></div>${this._rows("playing", m)}</div>`;
    const queue = m.nQueue || m.disk ? `<div class="box"><div class="bh"><span><ha-icon icon="mdi:download"></ha-icon>${rcEsc(this._t("queue"))}</span>${m.disk ? `<span>${rcEsc(this._t("free", { v: m.disk }))}</span>` : ""}</div>${this._rows("queue", m)}</div>` : "";
    return playing + queue;
  }

  _draw(m) {
    const c = this._config;
    const status = this._status(m);
    if (!this._changed([m, this._tab, this._night(), this._dark(), this._confirm, this._acting, this._acted])) return;
    const sub = c.show_subtitle !== false && m.sub ? `<div class="subt">${rcEsc(m.sub)}</div>` : "";
    const head =
      c.illustration !== false
        ? this._banner(m, sub, m.none ? "" : status)
        : `<div class="head${c.navigation_path ? " nav" : ""}"${c.navigation_path ? ' role="link" tabindex="0"' : ""}>
            <div class="badge"><ha-icon icon="${MS_ICONS[m.state]}"></ha-icon></div>
            <div class="tt"><div class="trow"><div class="title">${rcEsc(m.name)}</div>${m.none ? "" : `<span class="pill" title="${rcEsc(status)}" aria-label="${rcEsc(status)}"><span class="pt">${rcEsc(status)}</span></span>`}</div>${sub}</div>
          </div>`;
    const dk = this._dark() ? " dk" : "";
    if (m.none) {
      this._paint("none", `${head}<div class="box empty">${rcEsc(this._t("no_server"))}</div>`, "", dk);
      this._fitPill();
      return;
    }
    this._paint(m.state, head + this._counters(m) + this._panel(m), "", `${dk}${this._confirm ? " dialog-open" : ""}`);
    this._fitPill();
  }

  _bindAfter(root) {
    for (const b of root.querySelectorAll("[data-tab]") || [])
      b.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const tab = b.dataset.tab || null;
        // A counter opens its list, and closes it when it is the one open; a tab opens its list; the cross closes.
        this._tab = b.dataset.toggle && tab === this._tab ? null : tab;
        this._sig = null;
        this._render();
      });
    for (const b of root.querySelectorAll(".ps[data-id]") || []) b.addEventListener("click", () => rcMoreInfo(this, b.dataset.id));
    // A narrow card scrolls its tab list sideways: the open tab is brought into view (that list only, never the page).
    const open = root.querySelector(".tb.on:not(.back)");
    const list = open?.parentElement;
    if (list && list.scrollWidth > list.clientWidth) list.scrollLeft = Math.max(0, open.offsetLeft - list.offsetLeft + open.offsetWidth - list.clientWidth);
    // Approve at once; decline after the confirmation popup.
    for (const b of root.querySelectorAll(".ra[data-act]") || [])
      b.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const req = this._request(b.dataset.rid);
        if (!req || this._acting?.[b.dataset.rid]) return;
        if (b.dataset.act === "decline") this._openConfirm(req);
        else this._act("approve", req);
      });
    const backdrop = root.querySelector(".backdrop");
    backdrop?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const act = ev.target?.closest?.("[data-confirm]")?.dataset.confirm;
      if (act === "ok") {
        const req = this._request(this._confirm?.rid);
        this._closeConfirm();
        if (req) this._act("decline", req);
      } else if (act === "cancel" || ev.target === backdrop) this._closeConfirm();
    });
  }

  // ── Approve / decline (requests_actions) ──
  // The action of `approve` or `decline` when it is set (YAML: approve_action, decline_action), else null.
  _reqAction(kind) {
    const a = this._config.requests_actions ? this._config[`${kind}_action`] : null;
    return a && typeof a === "object" && a.action && a.action !== "none" ? a : null;
  }

  // A pending request's buttons, for the actions that are set: green Approve, red Decline (outlined, never filled).
  // While its action runs, the button pressed spins and both wait.
  _reqButtons(rid, title) {
    const busy = this._acting?.[rid];
    const btn = (kind, icon) => {
      if (!this._reqAction(kind)) return "";
      const label = this._t(kind);
      const aria = this._t(`${kind}_title`, { t: title });
      return `<button class="ra ${kind}${busy === kind ? " busy" : ""}" data-act="${kind}" data-rid="${rid}" data-k="${kind}-${rid}" title="${rcEsc(aria)}" aria-label="${rcEsc(aria)}"${busy ? ` disabled${busy === kind ? ' aria-busy="true"' : ""}` : ""}><ha-icon icon="${busy === kind ? "mdi:loading" : icon}"></ha-icon><span class="rl">${rcEsc(label)}</span></button>`;
    };
    const out = btn("approve", "mdi:check") + btn("decline", "mdi:close");
    return out ? `<span class="ras">${out}</span>` : "";
  }

  _request(rid) {
    return rid ? (this._items?.requests || []).find((x) => x.id != null && String(x.id) === rid) : undefined;
  }

  // Runs the action with the request's id, title, type and who asked as its data (a script's variables, a
  // rest_command's template variables): perform-action (or call-service) is awaited, its failure shown in a toast;
  // any other action goes to Home Assistant's action handler. Done, the row says so until the list is fetched again.
  async _act(kind, req) {
    const a = this._reqAction(kind);
    const rid = String(req.id);
    if (!a || this._acting?.[rid]) return;
    const vars = { request_id: req.id, media_title: req.title, media_type: req.type || "", requested_by: req.user || "" };
    this._acting = { ...this._acting, [rid]: kind };
    this._sig = null;
    this._render();
    try {
      if (a.action === "perform-action" || a.action === "call-service") {
        const [domain, service] = String(a.perform_action ?? a.service ?? "").split(".");
        if (!domain || !service) throw new Error("perform_action");
        // notifyOnError false: the card's own toast says which request failed.
        await this._hass.callService(domain, service, { ...(a.data ?? a.service_data ?? {}), ...vars }, a.target, false);
      } else {
        this.dispatchEvent(new CustomEvent("hass-action", { bubbles: true, composed: true, detail: { config: { tap_action: a, ...vars }, action: "tap" } }));
      }
      this._acted = { ...this._acted, [rid]: { status: kind === "approve" ? "approved" : "declined", at: Date.now() } };
      clearTimeout(this._soon);
      this._soon = setTimeout(() => {
        this._soon = undefined;
        this._fetch();
      }, MS_DEBOUNCE);
    } catch (err) {
      const message = this._t(`${kind}_failed`, { t: req.title, e: err?.message || err?.code || String(err) });
      this.dispatchEvent(new CustomEvent("hass-notification", { bubbles: true, composed: true, detail: { message } }));
    } finally {
      const { [rid]: _, ...rest } = this._acting || {};
      this._acting = rest;
      this._sig = null;
      this._render();
    }
  }

  // The confirmation before declining, at the top of the card: Cancel, Escape, the backdrop or a click elsewhere
  // close it without acting. Tab stays on its two buttons.
  _openConfirm(req) {
    this._confirm = { rid: String(req.id), title: [req.title, this._ep(req)].filter(Boolean).join(" "), user: req.user || "" };
    this._onConfirmKey ??= (ev) => {
      if (!this._confirm) return;
      if (ev.key === "Escape") {
        ev.stopPropagation();
        this._closeConfirm();
      } else if (ev.key === "Tab") {
        const btns = [...(this.shadowRoot.querySelectorAll(".modal .mb") || [])];
        if (!btns.length) return;
        ev.preventDefault();
        const i = btns.indexOf(this.shadowRoot.activeElement);
        btns[(i + (ev.shiftKey ? -1 : 1) + btns.length) % btns.length].focus({ preventScroll: true });
      }
    };
    window.addEventListener("keydown", this._onConfirmKey);
    this._sig = null;
    this._render();
    // The keyboard lands on Decline; no focus ring after a tap.
    if (this._byPointer === false) this.shadowRoot.querySelector(".modal .mb.ok")?.focus?.({ preventScroll: true });
  }

  _closeConfirm(restoreFocus = true) {
    const rid = this._confirm?.rid;
    this._confirm = null;
    window.removeEventListener("keydown", this._onConfirmKey);
    this._sig = null;
    this._render();
    if (restoreFocus && rid && !this._byPointer) this.shadowRoot.querySelector(`[data-k="decline-${rid}"]`)?.focus?.({ preventScroll: true });
  }

  _afterGrid() {
    const c = this._confirm;
    if (!c) return "";
    const msg = this._t(c.user ? "decline_confirm_by" : "decline_confirm", { t: c.title, u: c.user });
    return `<div class="backdrop"><div class="modal" role="dialog" aria-modal="true" aria-labelledby="ms-confirm"><div class="mh"><ha-icon icon="mdi:account-cancel"></ha-icon><span id="ms-confirm">${rcEsc(msg)}</span></div><div class="mbs"><button type="button" class="mb" data-confirm="cancel">${rcEsc(this._t("cancel"))}</button><button type="button" class="mb ok" data-confirm="ok"><ha-icon icon="mdi:close"></ha-icon>${rcEsc(this._t("decline"))}</button></div></div></div>`;
  }

  static styles = `
    :host { --ms-play: #ae3ec9; --ms-coming: #7048e8; --ms-dl: #1c7ed6; --ms-req: #d9480f; }
    ha-card.lvl-playing { --c: var(--ms-play); }
    ha-card.lvl-downloading { --c: var(--ms-dl); }
    ha-card.lvl-idle, ha-card.lvl-offline, ha-card.lvl-none { --c: var(--rc-idle); }
    .tt { flex: 1 1 0; min-width: 5ch; display: flex; flex-direction: column; }
    .tt .title { flex: none; }
    .subt { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    :host([hide-title]) .head .tt { visibility: hidden; }
    .ctr { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin-top: 12px; }
    .cn { all: unset; box-sizing: border-box; cursor: pointer; min-width: 0; display: flex; flex-direction: column; gap: 3px; padding: 10px 12px; border-radius: 10px;
          --t: var(--ms-play); background: var(--secondary-background-color, rgba(127,127,127,.08)); box-shadow: inset 0 0 0 1px transparent; }
    .cn.c-coming { --t: var(--ms-coming); } .cn.c-queue { --t: var(--ms-dl); } .cn.c-requests { --t: var(--ms-req); }
    .cn:hover { background: color-mix(in srgb, var(--t) 15%, var(--card-background-color, #fff)); }
    .cn.on { box-shadow: inset 0 0 0 2px color-mix(in srgb, var(--t) 70%, transparent); }
    .cn:focus-visible, .ps:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
    .cl { display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--primary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .cl ha-icon { --mdc-icon-size: 18px; color: var(--t); flex: none; }
    .cv { font-size: 26px; font-weight: 500; line-height: 1.1; color: var(--primary-text-color); }
    .cs { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; min-height: 15px; }
    .box { margin-top: 10px; border-radius: 10px; padding: 10px 12px; background: var(--secondary-background-color, rgba(127,127,127,.08)); }
    .box.empty, .empty { font-size: 13px; color: var(--secondary-text-color); }
    .bh { display: flex; justify-content: space-between; gap: 8px; font-size: 13px; color: var(--secondary-text-color); margin-bottom: 8px; }
    .bh span { display: inline-flex; align-items: center; gap: 6px; }
    .bh ha-icon { --mdc-icon-size: 16px; color: var(--c); }
    .pl { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
    .ps { all: unset; cursor: pointer; display: flex; gap: 8px; align-items: center; min-width: 0; border-radius: 8px; }
    .th { flex: none; width: 36px; height: 50px; border-radius: 8px; }
    .pt2 { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 3px; }
    .tl { font-size: 13px; font-weight: 500; color: var(--primary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .sb { font-size: 11px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .bar { display: block; height: 6px; border-radius: 3px; overflow: hidden; background: color-mix(in srgb, var(--ms-play) 16%, transparent); }
    .bar span { display: block; height: 100%; background: var(--ms-play); }
    .bar.dl { grid-column: 1 / -1; background: color-mix(in srgb, var(--ms-dl) 16%, transparent); }
    .bar.dl span { background: var(--ms-dl); }
    .li { display: flex; flex-direction: column; gap: 8px; }
    .qi { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 10px; font-size: 13px; }
    .pc { color: var(--secondary-text-color); font-size: 12px; }
    .ci { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .ci .th { width: 28px; height: 40px; border-radius: 6px; }
    .wh { flex: none; font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; }
    .rq { flex: none; font-size: 11px; font-weight: 500; padding: 1px 8px; border-radius: 999px; color: color-mix(in srgb, var(--ms-req) 55%, var(--primary-text-color, #212121)); background: color-mix(in srgb, var(--ms-req) 14%, transparent); }
    .rq.approved { color: color-mix(in srgb, var(--rc-ok) 55%, var(--primary-text-color, #212121)); background: color-mix(in srgb, var(--rc-ok) 14%, transparent); }
    .rq.declined { color: color-mix(in srgb, var(--rc-alert) 55%, var(--primary-text-color, #212121)); background: color-mix(in srgb, var(--rc-alert) 14%, transparent); }
    /* Buttons (the tabs' cross, Approve / Decline, the popup's): never filled (ha-* charter), the same on every ha-* card — a
       see-through face with a 1 px outline at 18 % of the text colour at rest, a light accent tint on hover; the active
       one (Approve, Decline, the popup's Decline) has its outline, icon and text in its accent. Border-box:
       the outline keeps their height. */
    .tb.back, .ra, .mb { all: unset; box-sizing: border-box; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 4px;
                    border-radius: 999px; font-weight: 500; white-space: nowrap; color: var(--primary-text-color); background: transparent;
                    border: 1px solid color-mix(in srgb, var(--primary-text-color, #212121) 18%, transparent); --a: var(--c, var(--primary-color)); }
    .tb.back:hover, .ra:not([disabled]):hover, .mb:hover { background: color-mix(in srgb, var(--a) 8%, transparent); border-color: color-mix(in srgb, var(--a) 40%, transparent); }
    .ra, .mb.ok { border-color: color-mix(in srgb, var(--a) 60%, transparent); color: color-mix(in srgb, var(--a) 40%, var(--primary-text-color, #212121)); }
    .tb.back ha-icon, .ra ha-icon, .mb ha-icon { flex: none; --mdc-icon-size: 16px; }
    .ra ha-icon, .mb.ok ha-icon { color: var(--a); }
    .tb:focus-visible, .ra:focus-visible, .mb:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
    /* Approve (green) and Decline (red) on each pending request. */
    .ras { flex: none; display: inline-flex; gap: 6px; }
    .ra { height: 30px; padding: 0 9px 0 7px; font-size: 12px; --a: var(--rc-ok); }
    .ra.decline, .mb.ok { --a: var(--rc-alert); }
    .ra[disabled] { cursor: default; opacity: .45; }
    .ra.busy { opacity: 1; }
    .ra.busy ha-icon { animation: ms-spin 1s linear infinite; }
    @keyframes ms-spin { to { transform: rotate(360deg); } }
    /* Narrow card: the buttons keep their icon alone (the label stays in title and aria-label). */
    @container (max-width: 400px) { .ra { width: 30px; padding: 0; } .ra .rl { display: none; } }
    /* The confirmation popup, at the top of the card over a backdrop (never centred: a long card keeps it in view). */
    ha-card.dialog-open { position: relative; min-height: 150px; }
    .backdrop { position: absolute; inset: 0; z-index: 9; display: flex; align-items: flex-start; justify-content: center; padding-top: 12px;
                box-sizing: border-box; background: rgba(0,0,0,.45); border-radius: inherit; }
    .modal { width: min(92%, 340px); box-sizing: border-box; display: flex; flex-direction: column; gap: 12px; padding: 14px 16px; border-radius: 14px;
             background: var(--card-background-color, #fff); color: var(--primary-text-color); box-shadow: 0 8px 30px rgba(0,0,0,.4); }
    .mh { display: flex; align-items: flex-start; gap: 10px; font-size: 14px; line-height: 1.4; }
    .mh ha-icon { --mdc-icon-size: 20px; flex: none; width: 32px; height: 32px; display: grid; place-items: center; border-radius: 50%;
                  color: var(--rc-alert); background: color-mix(in srgb, var(--rc-alert) 14%, transparent); }
    .mbs { display: flex; justify-content: flex-end; gap: 8px; }
    .mb { height: 32px; padding: 0 13px; font-size: 13px; }
    .mb.ok { padding-left: 9px; }
    /* Under the popup's veil, the mini card's collapse button too: no frosted layer of its own (WebKit composites a
       backdrop-filter above later siblings), out of reach until the popup closes. */
    ha-card.dialog-open .banner .zoom { z-index: 0; backdrop-filter: none; -webkit-backdrop-filter: none; pointer-events: none; }
    /* Tabs, as on the other ha-* cards with tabs (ha-zigbee-card, ha-bluetooth-card): plain text over a divider, no
       face and no outline; the open one in the primary text colour, underlined in the card's colour. One line, scrolled
       sideways when narrow; the cross (a button) stays at the end. */
    .tabs { display: flex; align-items: center; gap: 8px; margin-bottom: 10px; border-bottom: 1px solid var(--divider-color, rgba(127,127,127,.2)); }
    .tbs { flex: 1 1 auto; min-width: 0; display: flex; gap: 18px; overflow-x: auto; scrollbar-width: none; }
    .tbs::-webkit-scrollbar { display: none; }
    .tb:not(.back) { all: unset; cursor: pointer; flex: none; white-space: nowrap; padding: 9px 0 7px; margin-bottom: -1px; font-size: 14px; font-weight: 500;
                     color: var(--secondary-text-color); border-bottom: 2px solid transparent; }
    .tb:not(.back):hover { color: var(--primary-text-color); }
    .tb.on:not(.back) { color: var(--primary-text-color); border-bottom-color: var(--c); }
    .tb:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
    .tb.back { flex: none; margin-bottom: 4px; width: 32px; height: 32px; padding: 0; }
    .tb.back ha-icon { --mdc-icon-size: 18px; }
    @container (max-width: 300px) {
      .pl { grid-template-columns: minmax(0, 1fr); }
      .cv { font-size: 22px; }
    }
    /* Illustrated header (banner): 90 px, edge to edge, the title on the wall, the living room at the right,
       a 10 px parquet strip at the bottom. The badge's icon is in the state's colour, grey when idle, by day and night. */
    .banner { position: relative; display: flex; height: 90px; margin: -12px -12px 0; overflow: hidden;
              background: linear-gradient(180deg, #f3eef7 0%, #e9e1f1 100%);
              --bt: #0d2a45; --bs: #3b5b78; --ic: color-mix(in srgb, var(--c) 85%, #10283f); --sw: min(200px, 56%); }
    .banner.night { background: linear-gradient(180deg, #231e2c 0%, #2b2436 100%); --bt: #fff; --bs: rgba(255,255,255,.78); --ic: color-mix(in srgb, var(--c) 72%, #fff); }
    .lvl-idle .banner, .lvl-offline .banner, .lvl-none .banner { --ic: #6b7680; }
    .lvl-idle .banner.night, .lvl-offline .banner.night, .lvl-none .banner.night { --ic: #a7b0b8; }
    .banner .head { position: relative; z-index: 1; flex: 1; min-width: 0; height: 80px; box-sizing: border-box;
                    padding: 0 calc(var(--sw) + 4px) 0 14px; flex-wrap: nowrap; }
    .banner .head::after { content: none; }
    .banner .badge { position: relative; color: var(--ic); background: rgba(255,255,255,.62); box-shadow: inset 0 0 0 1px rgba(13,42,69,.12); }
    .banner.night .badge { background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); }
    .banner .title { color: var(--bt); }
    .banner .subt { color: var(--bs); font-size: 13px; }
    .banner .room { position: absolute; right: 0; bottom: 10px; width: var(--sw); height: calc(80px * var(--sk, 1)); }
    .banner .ground { position: absolute; left: 0; right: 0; bottom: 0; height: 10px; background: repeating-linear-gradient(90deg, #8d6e63 0 26px, #9c7b6f 26px 52px); }
    .banner.night .ground { background: repeating-linear-gradient(90deg, #3e2f2a 0 26px, #4a3830 26px 52px); }
    /* The mini card's expand / collapse button: 24 px, frosted, 5 px from the banner's top right corner. */
    .banner .zoom { position: absolute; z-index: 2; top: 5px; right: 5px; width: 24px; height: 24px; margin: 0; color: #33506b;
                    background: rgba(255,255,255,.55); box-shadow: inset 0 0 0 1px rgba(255,255,255,.7); backdrop-filter: blur(4px); }
    .banner.night .zoom { color: #fff; background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); }
    .banner .zoom:hover { background: rgba(255,255,255,.75); color: #33506b; }
    .banner.night .zoom:hover { background: rgba(255,255,255,.22); color: #fff; }
    .banner .tt { min-width: 0; flex: 1 1 auto; }
    /* Status pill right after the title (see msPlacePill). */
    .trow { display: flex; align-items: center; gap: 8px; min-width: 0; }
    .trow > .title { flex: 0 1 auto; min-width: 0; }
    .trow > .bpill, .trow > .pill { flex: none; max-width: none; }
    :host([hide-title]) .trow .title { visibility: hidden; }
    .head:has(.trow) { flex-wrap: nowrap; }
    .head:has(.trow)::after { content: none; }
    .bpill { display: inline-flex; align-items: center; gap: 4px; min-width: 0; box-sizing: border-box; overflow: hidden;
             white-space: nowrap; padding: 1px 8px; border-radius: 12px; font-size: 11px; font-weight: 500; line-height: 16px;
             background: color-mix(in srgb, var(--c) 18%, rgba(255,255,255,.78)); color: color-mix(in srgb, var(--c) 45%, #0d2a45); }
    .banner.night .bpill { background: color-mix(in srgb, var(--c) 30%, rgba(8,18,38,.55)); color: color-mix(in srgb, var(--c) 35%, #ffffff); }
    .bdot { width: 7px; height: 7px; border-radius: 50%; background: var(--c); flex: none; }
    .bpt { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    [data-wrap] .trow { display: contents; }
    [data-wrap] .trow > .bpill, [data-wrap] .trow > .pill { order: 9; align-self: flex-start; max-width: 100%; margin-top: 3px; }
    .banner[data-wrap] .trow > .bpill { max-width: calc(100cqw - 80px); }
    [data-wrap] .subt { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    [data-dot] .bpill { padding: 0; background: none; }
    [data-dot] .bpt, [data-dot] .trow > .pill .pt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    [data-dot] .trow > .pill { padding: 0; width: 18px; height: 18px; justify-content: center; background: none; }
    [data-dot] .trow > .pill::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
    @container (max-width: 200px) {
      .bpill { padding: 0; background: none; }
      .bpt, .trow > .pill .pt { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
      .trow > .pill { padding: 0; width: 18px; height: 18px; justify-content: center; background: none; }
      .trow > .pill::before { content: ""; width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
    }
    /* The mini card: the banner alone, its readings as chips on the wall. */
    ha-card.bn { padding: 0; }
    ha-card.bn > .banner { margin: 0; --sw: min(200px, 46%); }
    /* Narrower cards: the room is drawn smaller (75 %, 62 %, then 50 % of its height, its left part cropped). */
    @container (max-width: 420px) { .banner, ha-card.bn > .banner { --sw: 150px; --sk: .75; } }
    @container (max-width: 340px) { .banner, ha-card.bn > .banner { --sw: 112px; --sk: .62; } }
    @container (max-width: 260px) { .banner, ha-card.bn > .banner { --sw: 70px; --sk: .5; } }
    /* The chips that do not fit wrap to a second line, hidden: never a chip cut to "R…". */
    .banner .rs { display: flex; flex-wrap: wrap; gap: 4px; height: 20px; margin: 3px 0 0 -2px; min-width: 0; overflow: hidden; }
    .banner .r { flex: none; line-height: 20px; padding: 0 7px; color: var(--bt); background: rgba(255,255,255,.62); }
    .banner.night .r { background: rgba(10,20,40,.4); }
    .banner span.r { cursor: default; }
    .banner .ringb { position: absolute; inset: 0; }
    /* Home Assistant's dark theme: the sun's colours on a dark tile. */
    ha-card.dk { --sf-l1: #4a3d1f; --sf-l2: #7a5a1c; --sf-l3: #b07818; --sf-l4: #e08a18; --sf-l5: #f76707; }
  `;
}

// ── Editor ───────────────────────────────────────────────────────────────────
const msSchema = (booleans) => (lang) => [
  { name: "title", selector: { text: {} } },
  { name: "navigation_path", selector: { navigation: {} } },
  { name: "players", selector: { entity: { domain: "media_player", multiple: true } } },
  { name: "max_items", selector: { number: { min: 1, max: 20, step: 1, mode: "box" } } },
  ...rcBooleans(...booleans),
  {
    name: "illustration_theme",
    selector: { select: { mode: "dropdown", options: ["auto", "day", "night"].map((value) => ({ value, label: rcT(MS_I18N, lang, `ed_theme_${value}`) })) } },
  },
  ...rcAdvanced(MS_I18N, lang, "entities", "language"),
];

const MS_HELPERS = ["title", "players", "max_items", "requests_actions", "zoom", "entities", "language"];

const MediaServerCardEditor = rcEditor({
  card: MediaServerCard,
  helpers: MS_HELPERS,
  schema: msSchema(["show_title", "show_subtitle", "illustration", "show_requests", "requests_actions", "animations"]),
});

rcRegister(MediaServerCard, MediaServerCardEditor, "Media Server Card", "What the media server is doing: streams, coming up, downloads and requests from Jellyfin, Plex, Emby, Tautulli, the *arr apps and Seerr");

// ── Mini card ────────────────────────────────────────────────────────────────
// The server on two lines: the state as the pill (what plays), the next episode or film as a chip; the zoom button
// opens the full card in place.
class MediaServerMiniCard extends rcMini(MediaServerCard, "media-server-mini-card", "") {
  getCardSize() {
    return this._zoomed ? super.getCardSize() : 1;
  }

  _drawMini(m) {
    // Folded back: no confirmation left open for the full card's next zoom.
    if (this._confirm) {
      this._confirm = null;
      window.removeEventListener("keydown", this._onConfirmKey);
    }
    const night = this._night();
    const next = m.coming[0];
    if (!this._changed(["mini", m.state, m.streams, m.playing, next?.title, next?.date, night, this._dark()])) return;
    const status = this._status(m);
    const chip = m.none
      ? this._t("no_server")
      : next
        ? this._t("chip_next", { t: [next.title, this._ep(next)].filter(Boolean).join(" "), d: this._when(next.date) })
        : m.sessions[0]
          ? m.sessions[0].title
          : "";
    const c = this._config;
    const chips = chip ? `<span class="r" title="${rcEsc(chip)}"><span>${rcEsc(chip)}</span></span>` : "";
    // `illustration: false`: the plain mini card, like the full card's plain header.
    if (c.illustration === false) {
      this._paintMini({ level: m.state, icon: MS_ICONS[m.state], status: m.none ? "" : status, chips, cls: this._dark() ? " dk" : "" });
      return;
    }
    this.shadowRoot.innerHTML = `<style>${RC_BASE_STYLES}${this.constructor.styles}</style>
      <ha-card class="lvl-${m.state} bn${this._dark() ? " dk" : ""}">${this._banner(m, chips ? `<div class="rs">${chips}</div>` : "", m.none ? "" : status)}</ha-card>`;
    if (c.navigation_path) rcBindNav(this.shadowRoot.querySelector(".head"), c.navigation_path);
    this._fitPill();
  }
}

const MediaServerMiniCardEditor = rcEditor({
  card: MediaServerMiniCard,
  helpers: MS_HELPERS,
  schema: msSchema(["show_title", "show_subtitle", "illustration", "show_requests", "requests_actions", "animations", "zoom"]),
});

rcRegister(MediaServerMiniCard, MediaServerMiniCardEditor, "Media Server Mini Card", "The media server on two lines: what plays and what comes next, with a zoom to the full card");
}

}

export const instances = () => [];
