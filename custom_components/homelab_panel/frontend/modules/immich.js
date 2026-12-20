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
    st_ok: "Online",
    st_update: "Update available",
    st_high: "Disk filling up",
    st_full: "Disk almost full",
    st_offline: "Offline",
    update_to: "{version} available",
    unreachable: "Server unreachable",
    n_items: "{n} photos and videos",
    memories: "photos and videos",
    n_photos: "{n} photos",
    n_videos: "{n} videos",
    photos: "Photos",
    videos: "Videos",
    other: "Other",
    used: "Used",
    free: "Free",
    free_of: "{free} free",
    used_of: "{used} of {size} used",
    disk_unknown: "Disk space unknown",
    storage: "Storage",
    server: "Server",
    version: "Version {version}",
    version_unknown: "Version unknown",
    up_to_date: "Up to date",
    install: "Update",
    installing: "Updating",
    release_notes: "Release notes",
    web_ui: "Web interface",
    open: "Open",
    open_web: "Open Immich",
    no_data: "Nothing to show: no Immich server found. Add the Immich integration first.",
    server_field: "Server",
    url: "Immich address (optional)",
    url_helper: "Opened from the header icon; the address known by the integration by default",
    disk_warning: "Disk warning",
    disk_warning_helper: "Disk use (%) from which the storage turns orange (default 80)",
    disk_critical: "Disk critical",
    disk_critical_helper: "Disk use (%) from which the storage turns red (default 90)",
    show_stats: "Show the summary",
    show_storage_field: "Show the storage",
    show_server_field: "Show the server",
    show_update: "Show the update button",
    zoom_in: "Show details",
    zoom_out: "Show less",
    title: "Title (optional)",
    language: "Language",
    lang_auto: "Automatic",
    collapsed: "Sections folded by default",
    zoom: "Detail button",
    zoom_helper: "Switches the mini card to the full card's content",
    show_title: "Show title",
    show_subtitle: "Show subtitle",
    no_registry: "This card needs Home Assistant 2024.8 or later.",
    unavailable: "Unavailable",
    illustration: "Animated illustration",
    illustration_theme: "Illustration theme",
    theme_auto: "Automatic: night with a dark theme, day with a light theme",
    theme_day: "Day",
    theme_night: "Night",
    cancel: "Cancel",
    left: "{time} left",
    today_at: "today {time}",
    tomorrow_at: "tomorrow {time}",
    yesterday_at: "yesterday {time}",
  },
  fr: {
    st_ok: "En ligne",
    st_update: "Mise à jour disponible",
    st_high: "Disque bientôt plein",
    st_full: "Disque presque plein",
    st_offline: "Hors ligne",
    update_to: "{version} disponible",
    unreachable: "Serveur injoignable",
    n_items: "{n} photos et vidéos",
    memories: "photos et vidéos",
    n_photos: "{n} photos",
    n_videos: "{n} vidéos",
    photos: "Photos",
    videos: "Vidéos",
    other: "Autres",
    used: "Utilisé",
    free: "Libre",
    free_of: "{free} libres",
    used_of: "{used} utilisés sur {size}",
    disk_unknown: "Espace disque inconnu",
    storage: "Stockage",
    server: "Serveur",
    version: "Version {version}",
    version_unknown: "Version inconnue",
    up_to_date: "À jour",
    install: "Mettre à jour",
    installing: "Mise à jour en cours",
    release_notes: "Notes de version",
    web_ui: "Interface web",
    open: "Ouvrir",
    open_web: "Ouvrir Immich",
    no_data: "Rien à afficher : aucun serveur Immich trouvé. Ajoutez d'abord l'intégration Immich.",
    server_field: "Serveur",
    url: "Adresse d'Immich (facultatif)",
    url_helper: "Ouverte depuis l'icône de l'en-tête ; par défaut, l'adresse connue de l'intégration",
    disk_warning: "Seuil d'alerte disque",
    disk_warning_helper: "Occupation du disque (%) à partir de laquelle le stockage passe en orange (80 par défaut)",
    disk_critical: "Seuil critique disque",
    disk_critical_helper: "Occupation du disque (%) à partir de laquelle le stockage passe en rouge (90 par défaut)",
    show_stats: "Afficher le résumé",
    show_storage_field: "Afficher le stockage",
    show_server_field: "Afficher le serveur",
    show_update: "Afficher le bouton de mise à jour",
    zoom_in: "Afficher les détails",
    zoom_out: "Réduire",
    title: "Titre (facultatif)",
    language: "Langue",
    lang_auto: "Automatique",
    collapsed: "Sections repliées par défaut",
    zoom: "Bouton de détail",
    zoom_helper: "Bascule la mini carte vers le contenu de la carte complète",
    show_title: "Afficher le titre",
    show_subtitle: "Afficher le sous-titre",
    no_registry: "Cette carte nécessite Home Assistant 2024.8 ou plus récent.",
    unavailable: "Indisponible",
    illustration: "Illustration animée",
    illustration_theme: "Thème de l'illustration",
    theme_auto: "Automatique : nuit avec un thème sombre, jour avec un thème clair",
    theme_day: "Jour",
    theme_night: "Nuit",
    cancel: "Annuler",
    left: "{time} restantes",
    today_at: "aujourd'hui {time}",
    tomorrow_at: "demain {time}",
    yesterday_at: "hier {time}",
  },
  de: {
    st_ok: "Online",
    st_update: "Update verfügbar",
    st_high: "Speicher füllt sich",
    st_full: "Speicher fast voll",
    st_offline: "Offline",
    update_to: "{version} verfügbar",
    unreachable: "Server nicht erreichbar",
    n_items: "{n} Fotos und Videos",
    memories: "Fotos und Videos",
    n_photos: "{n} Fotos",
    n_videos: "{n} Videos",
    photos: "Fotos",
    videos: "Videos",
    other: "Sonstiges",
    used: "Belegt",
    free: "Frei",
    free_of: "{free} frei",
    used_of: "{used} von {size} belegt",
    disk_unknown: "Speicherplatz unbekannt",
    storage: "Speicher",
    server: "Server",
    version: "Version {version}",
    version_unknown: "Version unbekannt",
    up_to_date: "Aktuell",
    install: "Aktualisieren",
    installing: "Wird aktualisiert",
    release_notes: "Versionshinweise",
    web_ui: "Weboberfläche",
    open: "Öffnen",
    open_web: "Immich öffnen",
    no_data: "Nichts anzuzeigen: Kein Immich-Server gefunden. Füge zuerst die Immich-Integration hinzu.",
    server_field: "Server",
    url: "Immich-Adresse (optional)",
    url_helper: "Wird über das Symbol in der Kopfzeile geöffnet; standardmäßig die der Integration bekannte Adresse",
    disk_warning: "Speicherwarnung",
    disk_warning_helper: "Speicherbelegung (%), ab der der Speicher orange wird (Standard 80)",
    disk_critical: "Speicher kritisch",
    disk_critical_helper: "Speicherbelegung (%), ab der der Speicher rot wird (Standard 90)",
    show_stats: "Zusammenfassung anzeigen",
    show_storage_field: "Speicher anzeigen",
    show_server_field: "Server anzeigen",
    show_update: "Update-Schaltfläche anzeigen",
    zoom_in: "Details anzeigen",
    zoom_out: "Weniger anzeigen",
    title: "Titel (optional)",
    language: "Sprache",
    lang_auto: "Automatisch",
    collapsed: "Standardmäßig eingeklappte Bereiche",
    zoom: "Detail-Schaltfläche",
    zoom_helper: "Wechselt von der Minikarte zum Inhalt der vollständigen Karte",
    show_title: "Titel anzeigen",
    show_subtitle: "Untertitel anzeigen",
    no_registry: "Diese Karte erfordert Home Assistant 2024.8 oder neuer.",
    unavailable: "Nicht verfügbar",
    illustration: "Animierte Illustration",
    illustration_theme: "Illustrationsdesign",
    theme_auto: "Automatisch: Nacht bei dunklem Theme, Tag bei hellem Theme",
    theme_day: "Tag",
    theme_night: "Nacht",
    cancel: "Abbrechen",
    left: "noch {time}",
    today_at: "heute {time}",
    tomorrow_at: "morgen {time}",
    yesterday_at: "gestern {time}",
  },
  es: {
    st_ok: "En línea",
    st_update: "Actualización disponible",
    st_high: "Disco llenándose",
    st_full: "Disco casi lleno",
    st_offline: "Sin conexión",
    update_to: "{version} disponible",
    unreachable: "Servidor inaccesible",
    n_items: "{n} fotos y vídeos",
    memories: "fotos y vídeos",
    n_photos: "{n} fotos",
    n_videos: "{n} vídeos",
    photos: "Fotos",
    videos: "Vídeos",
    other: "Otros",
    used: "Usado",
    free: "Libre",
    free_of: "{free} libres",
    used_of: "{used} de {size} usados",
    disk_unknown: "Espacio en disco desconocido",
    storage: "Almacenamiento",
    server: "Servidor",
    version: "Versión {version}",
    version_unknown: "Versión desconocida",
    up_to_date: "Actualizado",
    install: "Actualizar",
    installing: "Actualizando",
    release_notes: "Notas de la versión",
    web_ui: "Interfaz web",
    open: "Abrir",
    open_web: "Abrir Immich",
    no_data: "Nada que mostrar: no se encontró ningún servidor Immich. Añade primero la integración de Immich.",
    server_field: "Servidor",
    url: "Dirección de Immich (opcional)",
    url_helper: "Se abre desde el icono de la cabecera; por defecto, la dirección conocida por la integración",
    disk_warning: "Aviso de disco",
    disk_warning_helper: "Uso del disco (%) a partir del cual el almacenamiento se vuelve naranja (80 por defecto)",
    disk_critical: "Disco crítico",
    disk_critical_helper: "Uso del disco (%) a partir del cual el almacenamiento se vuelve rojo (90 por defecto)",
    show_stats: "Mostrar el resumen",
    show_storage_field: "Mostrar el almacenamiento",
    show_server_field: "Mostrar el servidor",
    show_update: "Mostrar el botón de actualización",
    zoom_in: "Mostrar detalles",
    zoom_out: "Mostrar menos",
    title: "Título (opcional)",
    language: "Idioma",
    lang_auto: "Automático",
    collapsed: "Secciones plegadas por defecto",
    zoom: "Botón de detalle",
    zoom_helper: "Cambia de la minitarjeta al contenido de la tarjeta completa",
    show_title: "Mostrar el título",
    show_subtitle: "Mostrar el subtítulo",
    no_registry: "Esta tarjeta requiere Home Assistant 2024.8 o posterior.",
    unavailable: "No disponible",
    illustration: "Ilustración animada",
    illustration_theme: "Tema de la ilustración",
    theme_auto: "Automático: noche con un tema oscuro, día con un tema claro",
    theme_day: "Día",
    theme_night: "Noche",
    cancel: "Cancelar",
    left: "quedan {time}",
    today_at: "hoy {time}",
    tomorrow_at: "mañana {time}",
    yesterday_at: "ayer {time}",
  },
  it: {
    st_ok: "Online",
    st_update: "Aggiornamento disponibile",
    st_high: "Disco in riempimento",
    st_full: "Disco quasi pieno",
    st_offline: "Offline",
    update_to: "{version} disponibile",
    unreachable: "Server non raggiungibile",
    n_items: "{n} foto e video",
    memories: "foto e video",
    n_photos: "{n} foto",
    n_videos: "{n} video",
    photos: "Foto",
    videos: "Video",
    other: "Altro",
    used: "Usato",
    free: "Libero",
    free_of: "{free} liberi",
    used_of: "{used} usati su {size}",
    disk_unknown: "Spazio su disco sconosciuto",
    storage: "Archiviazione",
    server: "Server",
    version: "Versione {version}",
    version_unknown: "Versione sconosciuta",
    up_to_date: "Aggiornato",
    install: "Aggiorna",
    installing: "Aggiornamento in corso",
    release_notes: "Note di rilascio",
    web_ui: "Interfaccia web",
    open: "Apri",
    open_web: "Apri Immich",
    no_data: "Niente da mostrare: nessun server Immich trovato. Aggiungi prima l'integrazione Immich.",
    server_field: "Server",
    url: "Indirizzo di Immich (facoltativo)",
    url_helper: "Aperto dall'icona nell'intestazione; per impostazione predefinita, l'indirizzo noto all'integrazione",
    disk_warning: "Avviso disco",
    disk_warning_helper: "Utilizzo del disco (%) oltre il quale l'archiviazione diventa arancione (predefinito 80)",
    disk_critical: "Disco critico",
    disk_critical_helper: "Utilizzo del disco (%) oltre il quale l'archiviazione diventa rossa (predefinito 90)",
    show_stats: "Mostra il riepilogo",
    show_storage_field: "Mostra l'archiviazione",
    show_server_field: "Mostra il server",
    show_update: "Mostra il pulsante di aggiornamento",
    zoom_in: "Mostra dettagli",
    zoom_out: "Mostra meno",
    title: "Titolo (facoltativo)",
    language: "Lingua",
    lang_auto: "Automatica",
    collapsed: "Sezioni compresse per impostazione predefinita",
    zoom: "Pulsante dettagli",
    zoom_helper: "Passa dalla mini scheda al contenuto della scheda completa",
    show_title: "Mostra il titolo",
    show_subtitle: "Mostra il sottotitolo",
    no_registry: "Questa scheda richiede Home Assistant 2024.8 o successivo.",
    unavailable: "Non disponibile",
    illustration: "Illustrazione animata",
    illustration_theme: "Tema dell'illustrazione",
    theme_auto: "Automatico: notte con un tema scuro, giorno con un tema chiaro",
    theme_day: "Giorno",
    theme_night: "Notte",
    cancel: "Annulla",
    left: "{time} rimanenti",
    today_at: "oggi {time}",
    tomorrow_at: "domani {time}",
    yesterday_at: "ieri {time}",
  },
  nl: {
    st_ok: "Online",
    st_update: "Update beschikbaar",
    st_high: "Schijf raakt vol",
    st_full: "Schijf bijna vol",
    st_offline: "Offline",
    update_to: "{version} beschikbaar",
    unreachable: "Server onbereikbaar",
    n_items: "{n} foto's en video's",
    memories: "foto's en video's",
    n_photos: "{n} foto's",
    n_videos: "{n} video's",
    photos: "Foto's",
    videos: "Video's",
    other: "Overig",
    used: "Gebruikt",
    free: "Vrij",
    free_of: "{free} vrij",
    used_of: "{used} van {size} gebruikt",
    disk_unknown: "Schijfruimte onbekend",
    storage: "Opslag",
    server: "Server",
    version: "Versie {version}",
    version_unknown: "Versie onbekend",
    up_to_date: "Up-to-date",
    install: "Bijwerken",
    installing: "Bezig met bijwerken",
    release_notes: "Release-opmerkingen",
    web_ui: "Webinterface",
    open: "Openen",
    open_web: "Immich openen",
    no_data: "Niets om weer te geven: geen Immich-server gevonden. Voeg eerst de Immich-integratie toe.",
    server_field: "Server",
    url: "Immich-adres (optioneel)",
    url_helper: "Geopend via het pictogram in de koptekst; standaard het adres dat de integratie kent",
    disk_warning: "Schijfwaarschuwing",
    disk_warning_helper: "Schijfgebruik (%) vanaf wanneer de opslag oranje wordt (standaard 80)",
    disk_critical: "Schijf kritiek",
    disk_critical_helper: "Schijfgebruik (%) vanaf wanneer de opslag rood wordt (standaard 90)",
    show_stats: "Samenvatting tonen",
    show_storage_field: "Opslag tonen",
    show_server_field: "Server tonen",
    show_update: "Updateknop tonen",
    zoom_in: "Details tonen",
    zoom_out: "Minder tonen",
    title: "Titel (optioneel)",
    language: "Taal",
    lang_auto: "Automatisch",
    collapsed: "Standaard ingeklapte secties",
    zoom: "Detailknop",
    zoom_helper: "Schakelt van de minikaart naar de inhoud van de volledige kaart",
    show_title: "Titel tonen",
    show_subtitle: "Ondertitel tonen",
    no_registry: "Deze kaart vereist Home Assistant 2024.8 of nieuwer.",
    unavailable: "Niet beschikbaar",
    illustration: "Geanimeerde illustratie",
    illustration_theme: "Thema van de illustratie",
    theme_auto: "Automatisch: nacht bij een donker thema, dag bij een licht thema",
    theme_day: "Dag",
    theme_night: "Nacht",
    cancel: "Annuleren",
    left: "nog {time}",
    today_at: "vandaag {time}",
    tomorrow_at: "morgen {time}",
    yesterday_at: "gisteren {time}",
  },
  pt: {
    st_ok: "Online",
    st_update: "Atualização disponível",
    st_high: "Disco a encher",
    st_full: "Disco quase cheio",
    st_offline: "Offline",
    update_to: "{version} disponível",
    unreachable: "Servidor inacessível",
    n_items: "{n} fotografias e vídeos",
    memories: "fotografias e vídeos",
    n_photos: "{n} fotografias",
    n_videos: "{n} vídeos",
    photos: "Fotografias",
    videos: "Vídeos",
    other: "Outros",
    used: "Utilizado",
    free: "Livre",
    free_of: "{free} livres",
    used_of: "{used} de {size} utilizados",
    disk_unknown: "Espaço em disco desconhecido",
    storage: "Armazenamento",
    server: "Servidor",
    version: "Versão {version}",
    version_unknown: "Versão desconhecida",
    up_to_date: "Atualizado",
    install: "Atualizar",
    installing: "A atualizar",
    release_notes: "Notas de versão",
    web_ui: "Interface web",
    open: "Abrir",
    open_web: "Abrir o Immich",
    no_data: "Nada para mostrar: nenhum servidor Immich encontrado. Adicione primeiro a integração Immich.",
    server_field: "Servidor",
    url: "Endereço do Immich (opcional)",
    url_helper: "Aberto a partir do ícone do cabeçalho; por predefinição, o endereço conhecido pela integração",
    disk_warning: "Aviso de disco",
    disk_warning_helper: "Utilização do disco (%) a partir da qual o armazenamento fica laranja (predefinição 80)",
    disk_critical: "Disco crítico",
    disk_critical_helper: "Utilização do disco (%) a partir da qual o armazenamento fica vermelho (predefinição 90)",
    show_stats: "Mostrar o resumo",
    show_storage_field: "Mostrar o armazenamento",
    show_server_field: "Mostrar o servidor",
    show_update: "Mostrar o botão de atualização",
    zoom_in: "Mostrar detalhes",
    zoom_out: "Mostrar menos",
    title: "Título (opcional)",
    language: "Idioma",
    lang_auto: "Automático",
    collapsed: "Secções recolhidas por predefinição",
    zoom: "Botão de detalhe",
    zoom_helper: "Alterna do cartão mini para o conteúdo do cartão completo",
    show_title: "Mostrar o título",
    show_subtitle: "Mostrar o subtítulo",
    no_registry: "Este cartão requer o Home Assistant 2024.8 ou posterior.",
    unavailable: "Indisponível",
    illustration: "Ilustração animada",
    illustration_theme: "Tema da ilustração",
    theme_auto: "Automático: noite com um tema escuro, dia com um tema claro",
    theme_day: "Dia",
    theme_night: "Noite",
    cancel: "Cancelar",
    left: "faltam {time}",
    today_at: "hoje {time}",
    tomorrow_at: "amanhã {time}",
    yesterday_at: "ontem {time}",
  },
  pl: {
    st_ok: "Online",
    st_update: "Dostępna aktualizacja",
    st_high: "Dysk się zapełnia",
    st_full: "Dysk prawie pełny",
    st_offline: "Offline",
    update_to: "Dostępna {version}",
    unreachable: "Serwer niedostępny",
    n_items: "{n} zdjęcia i filmy",
    memories: "zdjęcia i filmy",
    n_photos: "Zdjęć: {n}",
    n_videos: "Filmów: {n}",
    photos: "Zdjęcia",
    videos: "Filmy",
    other: "Inne",
    used: "Zajęte",
    free: "Wolne",
    free_of: "Wolne: {free}",
    used_of: "Zajęte {used} z {size}",
    disk_unknown: "Nieznane miejsce na dysku",
    storage: "Pamięć masowa",
    server: "Serwer",
    version: "Wersja {version}",
    version_unknown: "Nieznana wersja",
    up_to_date: "Aktualny",
    install: "Aktualizuj",
    installing: "Aktualizowanie",
    release_notes: "Informacje o wydaniu",
    web_ui: "Interfejs WWW",
    open: "Otwórz",
    open_web: "Otwórz Immich",
    no_data: "Brak danych do wyświetlenia: nie znaleziono serwera Immich. Najpierw dodaj integrację Immich.",
    server_field: "Serwer",
    url: "Adres Immich (opcjonalnie)",
    url_helper: "Otwierany z ikony w nagłówku; domyślnie adres znany integracji",
    disk_warning: "Ostrzeżenie o dysku",
    disk_warning_helper: "Zajętość dysku (%), od której pamięć masowa robi się pomarańczowa (domyślnie 80)",
    disk_critical: "Dysk krytyczny",
    disk_critical_helper: "Zajętość dysku (%), od której pamięć masowa robi się czerwona (domyślnie 90)",
    show_stats: "Pokaż podsumowanie",
    show_storage_field: "Pokaż pamięć masową",
    show_server_field: "Pokaż serwer",
    show_update: "Pokaż przycisk aktualizacji",
    zoom_in: "Pokaż szczegóły",
    zoom_out: "Pokaż mniej",
    title: "Tytuł (opcjonalnie)",
    language: "Język",
    lang_auto: "Automatycznie",
    collapsed: "Sekcje domyślnie zwinięte",
    zoom: "Przycisk szczegółów",
    zoom_helper: "Przełącza mini kartę na zawartość pełnej karty",
    show_title: "Pokaż tytuł",
    show_subtitle: "Pokaż podtytuł",
    no_registry: "Ta karta wymaga Home Assistant 2024.8 lub nowszego.",
    unavailable: "Niedostępne",
    illustration: "Animowana ilustracja",
    illustration_theme: "Motyw ilustracji",
    theme_auto: "Automatycznie: noc z ciemnym motywem, dzień z jasnym motywem",
    theme_day: "Dzień",
    theme_night: "Noc",
    cancel: "Anuluj",
    left: "Pozostało {time}",
    today_at: "dziś {time}",
    tomorrow_at: "jutro {time}",
    yesterday_at: "wczoraj {time}",
  },
  sr: {
    st_ok: "На мрежи",
    st_update: "Доступно ажурирање",
    st_high: "Диск се пуни",
    st_full: "Диск скоро пун",
    st_offline: "Ван мреже",
    update_to: "Доступна је {version}",
    unreachable: "Сервер није доступан",
    n_items: "{n} фотографије и видео снимци",
    memories: "фотографије и видео снимци",
    n_photos: "{n} фотографија",
    n_videos: "{n} видео снимака",
    photos: "Фотографије",
    videos: "Видео снимци",
    other: "Остало",
    used: "Заузето",
    free: "Слободно",
    free_of: "{free} слободно",
    used_of: "{used} од {size} заузето",
    disk_unknown: "Простор на диску је непознат",
    storage: "Складиште",
    server: "Сервер",
    version: "Верзија {version}",
    version_unknown: "Верзија је непозната",
    up_to_date: "Ажурно",
    install: "Ажурирај",
    installing: "Ажурирање у току",
    release_notes: "Напомене о издању",
    web_ui: "Веб интерфејс",
    open: "Отвори",
    open_web: "Отвори Immich",
    no_data: "Нема шта да се прикаже: Immich сервер није пронађен. Прво додајте Immich интеграцију.",
    server_field: "Сервер",
    url: "Immich адреса (необавезно)",
    url_helper: "Отвара се са иконе у заглављу; подразумевано је адреса коју интеграција познаје",
    disk_warning: "Упозорење о диску",
    disk_warning_helper: "Заузетост диска (%) од које складиште постаје наранџасто (подразумевано 80)",
    disk_critical: "Критичан диск",
    disk_critical_helper: "Заузетост диска (%) од које складиште постаје црвено (подразумевано 90)",
    show_stats: "Прикажи сажетак",
    show_storage_field: "Прикажи складиште",
    show_server_field: "Прикажи сервер",
    show_update: "Прикажи дугме за ажурирање",
    zoom_in: "Прикажи детаље",
    zoom_out: "Прикажи мање",
    title: "Наслов (необавезно)",
    language: "Језик",
    lang_auto: "Аутоматски",
    collapsed: "Подразумевано скупљени одељци",
    zoom: "Дугме за детаље",
    zoom_helper: "Пребацује мини картицу на садржај пуне картице",
    show_title: "Прикажи наслов",
    show_subtitle: "Прикажи поднаслов",
    no_registry: "Ова картица захтева Home Assistant 2024.8 или новији.",
    unavailable: "Недоступно",
    illustration: "Анимирана илустрација",
    illustration_theme: "Тема илустрације",
    theme_auto: "Аутоматски: ноћ уз тамну тему, дан уз светлу тему",
    theme_day: "Дан",
    theme_night: "Ноћ",
    cancel: "Откажи",
    left: "преостало {time}",
    today_at: "данас {time}",
    tomorrow_at: "сутра {time}",
    yesterday_at: "јуче {time}",
  },
  "sr-Latn": {
    st_ok: "Na mreži",
    st_update: "Dostupno ažuriranje",
    st_high: "Disk se puni",
    st_full: "Disk skoro pun",
    st_offline: "Van mreže",
    update_to: "Dostupna je {version}",
    unreachable: "Server nije dostupan",
    n_items: "{n} fotografije i video snimci",
    memories: "fotografije i video snimci",
    n_photos: "{n} fotografija",
    n_videos: "{n} video snimaka",
    photos: "Fotografije",
    videos: "Video snimci",
    other: "Ostalo",
    used: "Zauzeto",
    free: "Slobodno",
    free_of: "{free} slobodno",
    used_of: "{used} od {size} zauzeto",
    disk_unknown: "Prostor na disku je nepoznat",
    storage: "Skladište",
    server: "Server",
    version: "Verzija {version}",
    version_unknown: "Verzija je nepoznata",
    up_to_date: "Ažurno",
    install: "Ažuriraj",
    installing: "Ažuriranje u toku",
    release_notes: "Napomene o izdanju",
    web_ui: "Veb interfejs",
    open: "Otvori",
    open_web: "Otvori Immich",
    no_data: "Nema šta da se prikaže: Immich server nije pronađen. Prvo dodajte Immich integraciju.",
    server_field: "Server",
    url: "Immich adresa (neobavezno)",
    url_helper: "Otvara se sa ikone u zaglavlju; podrazumevano je adresa koju integracija poznaje",
    disk_warning: "Upozorenje o disku",
    disk_warning_helper: "Zauzetost diska (%) od koje skladište postaje narandžasto (podrazumevano 80)",
    disk_critical: "Kritičan disk",
    disk_critical_helper: "Zauzetost diska (%) od koje skladište postaje crveno (podrazumevano 90)",
    show_stats: "Prikaži sažetak",
    show_storage_field: "Prikaži skladište",
    show_server_field: "Prikaži server",
    show_update: "Prikaži dugme za ažuriranje",
    zoom_in: "Prikaži detalje",
    zoom_out: "Prikaži manje",
    title: "Naslov (neobavezno)",
    language: "Jezik",
    lang_auto: "Automatski",
    collapsed: "Podrazumevano skupljeni odeljci",
    zoom: "Dugme za detalje",
    zoom_helper: "Prebacuje mini karticu na sadržaj pune kartice",
    show_title: "Prikaži naslov",
    show_subtitle: "Prikaži podnaslov",
    no_registry: "Ova kartica zahteva Home Assistant 2024.8 ili noviji.",
    unavailable: "Nedostupno",
    illustration: "Animirana ilustracija",
    illustration_theme: "Tema ilustracije",
    theme_auto: "Automatski: noć uz tamnu temu, dan uz svetlu temu",
    theme_day: "Dan",
    theme_night: "Noć",
    cancel: "Otkaži",
    left: "preostalo {time}",
    today_at: "danas {time}",
    tomorrow_at: "sutra {time}",
    yesterday_at: "juče {time}",
  },
  ro: {
    st_ok: "Online",
    st_update: "Actualizare disponibilă",
    st_high: "Discul se umple",
    st_full: "Disc aproape plin",
    st_offline: "Offline",
    update_to: "{version} disponibilă",
    unreachable: "Server inaccesibil",
    n_items: "{n} fotografii și videoclipuri",
    memories: "fotografii și videoclipuri",
    n_photos: "{n} fotografii",
    n_videos: "{n} videoclipuri",
    photos: "Fotografii",
    videos: "Videoclipuri",
    other: "Altele",
    used: "Folosit",
    free: "Liber",
    free_of: "{free} liberi",
    used_of: "{used} din {size} folosiți",
    disk_unknown: "Spațiu pe disc necunoscut",
    storage: "Stocare",
    server: "Server",
    version: "Versiunea {version}",
    version_unknown: "Versiune necunoscută",
    up_to_date: "La zi",
    install: "Actualizează",
    installing: "Se actualizează",
    release_notes: "Note de lansare",
    web_ui: "Interfață web",
    open: "Deschide",
    open_web: "Deschide Immich",
    no_data: "Nimic de afișat: nu a fost găsit niciun server Immich. Adaugă mai întâi integrarea Immich.",
    server_field: "Server",
    url: "Adresa Immich (opțional)",
    url_helper: "Se deschide din pictograma din antet; implicit, adresa cunoscută de integrare",
    disk_warning: "Avertisment disc",
    disk_warning_helper: "Utilizarea discului (%) de la care stocarea devine portocalie (implicit 80)",
    disk_critical: "Disc critic",
    disk_critical_helper: "Utilizarea discului (%) de la care stocarea devine roșie (implicit 90)",
    show_stats: "Afișează rezumatul",
    show_storage_field: "Afișează stocarea",
    show_server_field: "Afișează serverul",
    show_update: "Afișează butonul de actualizare",
    zoom_in: "Afișează detaliile",
    zoom_out: "Afișează mai puțin",
    title: "Titlu (opțional)",
    language: "Limbă",
    lang_auto: "Automat",
    collapsed: "Secțiuni restrânse implicit",
    zoom: "Buton de detalii",
    zoom_helper: "Comută de la cardul mini la conținutul cardului complet",
    show_title: "Afișează titlul",
    show_subtitle: "Afișează subtitlul",
    no_registry: "Acest card necesită Home Assistant 2024.8 sau mai nou.",
    unavailable: "Indisponibil",
    illustration: "Ilustrație animată",
    illustration_theme: "Tema ilustrației",
    theme_auto: "Automat: noapte cu o temă închisă, zi cu o temă deschisă",
    theme_day: "Zi",
    theme_night: "Noapte",
    cancel: "Anulează",
    left: "mai sunt {time}",
    today_at: "azi {time}",
    tomorrow_at: "mâine {time}",
    yesterday_at: "ieri {time}",
  },
  da: {
    st_ok: "Online",
    st_update: "Opdatering tilgængelig",
    st_high: "Disken fyldes op",
    st_full: "Disken er næsten fuld",
    st_offline: "Offline",
    update_to: "{version} tilgængelig",
    unreachable: "Serveren kan ikke nås",
    n_items: "{n} fotos og videoer",
    memories: "fotos og videoer",
    n_photos: "{n} fotos",
    n_videos: "{n} videoer",
    photos: "Fotos",
    videos: "Videoer",
    other: "Andet",
    used: "Brugt",
    free: "Ledig",
    free_of: "{free} ledig",
    used_of: "{used} af {size} brugt",
    disk_unknown: "Diskplads ukendt",
    storage: "Lager",
    server: "Server",
    version: "Version {version}",
    version_unknown: "Version ukendt",
    up_to_date: "Opdateret",
    install: "Opdater",
    installing: "Opdaterer",
    release_notes: "Udgivelsesnoter",
    web_ui: "Webgrænseflade",
    open: "Åbn",
    open_web: "Åbn Immich",
    no_data: "Intet at vise: ingen Immich-server fundet. Tilføj først Immich-integrationen.",
    server_field: "Server",
    url: "Immich-adresse (valgfri)",
    url_helper: "Åbnes fra ikonet i overskriften; som standard den adresse, integrationen kender",
    disk_warning: "Diskadvarsel",
    disk_warning_helper: "Diskforbrug (%), hvor lageret bliver orange (standard 80)",
    disk_critical: "Disk kritisk",
    disk_critical_helper: "Diskforbrug (%), hvor lageret bliver rødt (standard 90)",
    show_stats: "Vis oversigten",
    show_storage_field: "Vis lageret",
    show_server_field: "Vis serveren",
    show_update: "Vis opdateringsknappen",
    zoom_in: "Vis detaljer",
    zoom_out: "Vis mindre",
    title: "Titel (valgfri)",
    language: "Sprog",
    lang_auto: "Automatisk",
    collapsed: "Sektioner foldet sammen som standard",
    zoom: "Detaljeknap",
    zoom_helper: "Skifter fra minikortet til det fulde korts indhold",
    show_title: "Vis titel",
    show_subtitle: "Vis undertitel",
    no_registry: "Dette kort kræver Home Assistant 2024.8 eller nyere.",
    unavailable: "Utilgængelig",
    illustration: "Animeret illustration",
    illustration_theme: "Illustrationens tema",
    theme_auto: "Automatisk: nat med et mørkt tema, dag med et lyst tema",
    theme_day: "Dag",
    theme_night: "Nat",
    cancel: "Annuller",
    left: "{time} tilbage",
    today_at: "i dag {time}",
    tomorrow_at: "i morgen {time}",
    yesterday_at: "i går {time}",
  },
  sv: {
    st_ok: "Online",
    st_update: "Uppdatering tillgänglig",
    st_high: "Disken fylls upp",
    st_full: "Disken nästan full",
    st_offline: "Offline",
    update_to: "{version} tillgänglig",
    unreachable: "Servern kan inte nås",
    n_items: "{n} foton och videor",
    memories: "foton och videor",
    n_photos: "{n} foton",
    n_videos: "{n} videor",
    photos: "Foton",
    videos: "Videor",
    other: "Övrigt",
    used: "Använt",
    free: "Ledigt",
    free_of: "{free} ledigt",
    used_of: "{used} av {size} använt",
    disk_unknown: "Diskutrymme okänt",
    storage: "Lagring",
    server: "Server",
    version: "Version {version}",
    version_unknown: "Version okänd",
    up_to_date: "Uppdaterad",
    install: "Uppdatera",
    installing: "Uppdaterar",
    release_notes: "Versionsanteckningar",
    web_ui: "Webbgränssnitt",
    open: "Öppna",
    open_web: "Öppna Immich",
    no_data: "Inget att visa: ingen Immich-server hittades. Lägg först till Immich-integrationen.",
    server_field: "Server",
    url: "Immich-adress (valfritt)",
    url_helper: "Öppnas från ikonen i rubriken; som standard den adress som integrationen känner till",
    disk_warning: "Diskvarning",
    disk_warning_helper: "Diskanvändning (%) då lagringen blir orange (standard 80)",
    disk_critical: "Disk kritisk",
    disk_critical_helper: "Diskanvändning (%) då lagringen blir röd (standard 90)",
    show_stats: "Visa sammanfattningen",
    show_storage_field: "Visa lagringen",
    show_server_field: "Visa servern",
    show_update: "Visa uppdateringsknappen",
    zoom_in: "Visa detaljer",
    zoom_out: "Visa mindre",
    title: "Titel (valfritt)",
    language: "Språk",
    lang_auto: "Automatiskt",
    collapsed: "Sektioner hopfällda som standard",
    zoom: "Detaljknapp",
    zoom_helper: "Växlar från minikortet till det fullständiga kortets innehåll",
    show_title: "Visa titel",
    show_subtitle: "Visa undertitel",
    no_registry: "Det här kortet kräver Home Assistant 2024.8 eller senare.",
    unavailable: "Otillgänglig",
    illustration: "Animerad illustration",
    illustration_theme: "Illustrationens tema",
    theme_auto: "Automatiskt: natt med ett mörkt tema, dag med ett ljust tema",
    theme_day: "Dag",
    theme_night: "Natt",
    cancel: "Avbryt",
    left: "{time} kvar",
    today_at: "idag {time}",
    tomorrow_at: "imorgon {time}",
    yesterday_at: "igår {time}",
  },
  bg: {
    st_ok: "На линия",
    st_update: "Налична е актуализация",
    st_high: "Дискът се пълни",
    st_full: "Дискът е почти пълен",
    st_offline: "Офлайн",
    update_to: "Налична е {version}",
    unreachable: "Сървърът е недостъпен",
    n_items: "{n} снимки и видеа",
    memories: "снимки и видеа",
    n_photos: "{n} снимки",
    n_videos: "{n} видеа",
    photos: "Снимки",
    videos: "Видеа",
    other: "Други",
    used: "Използвано",
    free: "Свободно",
    free_of: "{free} свободно",
    used_of: "{used} от {size} използвано",
    disk_unknown: "Мястото на диска е неизвестно",
    storage: "Хранилище",
    server: "Сървър",
    version: "Версия {version}",
    version_unknown: "Неизвестна версия",
    up_to_date: "Актуален",
    install: "Актуализирай",
    installing: "Актуализиране",
    release_notes: "Бележки по версията",
    web_ui: "Уеб интерфейс",
    open: "Отвори",
    open_web: "Отвори Immich",
    no_data: "Няма какво да се покаже: не е намерен сървър на Immich. Първо добавете интеграцията Immich.",
    server_field: "Сървър",
    url: "Адрес на Immich (по избор)",
    url_helper: "Отваря се от иконата в заглавната част; по подразбиране адресът, известен на интеграцията",
    disk_warning: "Предупреждение за диска",
    disk_warning_helper: "Заетост на диска (%), от която хранилището става оранжево (по подразбиране 80)",
    disk_critical: "Критичен диск",
    disk_critical_helper: "Заетост на диска (%), от която хранилището става червено (по подразбиране 90)",
    show_stats: "Показване на обобщението",
    show_storage_field: "Показване на хранилището",
    show_server_field: "Показване на сървъра",
    show_update: "Показване на бутона за актуализация",
    zoom_in: "Показване на подробности",
    zoom_out: "Показване на по-малко",
    title: "Заглавие (по избор)",
    language: "Език",
    lang_auto: "Автоматично",
    collapsed: "Секции, свити по подразбиране",
    zoom: "Бутон за подробности",
    zoom_helper: "Превключва мини картата към съдържанието на пълната карта",
    show_title: "Показване на заглавието",
    show_subtitle: "Показване на подзаглавието",
    no_registry: "Тази карта изисква Home Assistant 2024.8 или по-нов.",
    unavailable: "Недостъпно",
    illustration: "Анимирана илюстрация",
    illustration_theme: "Тема на илюстрацията",
    theme_auto: "Автоматично: нощ с тъмна тема, ден със светла тема",
    theme_day: "Ден",
    theme_night: "Нощ",
    cancel: "Отказ",
    left: "остават {time}",
    today_at: "днес {time}",
    tomorrow_at: "утре {time}",
    yesterday_at: "вчера {time}",
  },
  ru: {
    st_ok: "В сети",
    st_update: "Доступно обновление",
    st_high: "Диск заполняется",
    st_full: "Диск почти заполнен",
    st_offline: "Не в сети",
    update_to: "Доступна {version}",
    unreachable: "Сервер недоступен",
    n_items: "{n} фото и видео",
    memories: "фото и видео",
    n_photos: "Фото: {n}",
    n_videos: "Видео: {n}",
    photos: "Фото",
    videos: "Видео",
    other: "Другое",
    used: "Занято",
    free: "Свободно",
    free_of: "Свободно {free}",
    used_of: "Занято {used} из {size}",
    disk_unknown: "Объём диска неизвестен",
    storage: "Хранилище",
    server: "Сервер",
    version: "Версия {version}",
    version_unknown: "Версия неизвестна",
    up_to_date: "Актуальная версия",
    install: "Обновить",
    installing: "Обновление",
    release_notes: "Примечания к выпуску",
    web_ui: "Веб-интерфейс",
    open: "Открыть",
    open_web: "Открыть Immich",
    no_data: "Нечего показывать: сервер Immich не найден. Сначала добавьте интеграцию Immich.",
    server_field: "Сервер",
    url: "Адрес Immich (необязательно)",
    url_helper: "Открывается по значку в заголовке; по умолчанию используется адрес, известный интеграции",
    disk_warning: "Предупреждение о диске",
    disk_warning_helper: "Заполнение диска (%), с которого хранилище становится оранжевым (по умолчанию 80)",
    disk_critical: "Критическое заполнение диска",
    disk_critical_helper: "Заполнение диска (%), с которого хранилище становится красным (по умолчанию 90)",
    show_stats: "Показывать сводку",
    show_storage_field: "Показывать хранилище",
    show_server_field: "Показывать сервер",
    show_update: "Показывать кнопку обновления",
    zoom_in: "Показать подробности",
    zoom_out: "Показать меньше",
    title: "Заголовок (необязательно)",
    language: "Язык",
    lang_auto: "Автоматически",
    collapsed: "Разделы, свёрнутые по умолчанию",
    zoom: "Кнопка подробностей",
    zoom_helper: "Переключает мини-карточку на содержимое полной карточки",
    show_title: "Показывать заголовок",
    show_subtitle: "Показывать подзаголовок",
    no_registry: "Для этой карточки нужен Home Assistant 2024.8 или новее.",
    unavailable: "Недоступно",
    illustration: "Анимированная иллюстрация",
    illustration_theme: "Тема иллюстрации",
    theme_auto: "Автоматически: ночь с тёмной темой, день со светлой темой",
    theme_day: "День",
    theme_night: "Ночь",
    cancel: "Отмена",
    left: "осталось {time}",
    today_at: "сегодня {time}",
    tomorrow_at: "завтра {time}",
    yesterday_at: "вчера {time}",
  },
  uk: {
    st_ok: "У мережі",
    st_update: "Доступне оновлення",
    st_high: "Диск заповнюється",
    st_full: "Диск майже заповнений",
    st_offline: "Не в мережі",
    update_to: "Доступна {version}",
    unreachable: "Сервер недоступний",
    n_items: "{n} фото та відео",
    memories: "фото та відео",
    n_photos: "Фото: {n}",
    n_videos: "Відео: {n}",
    photos: "Фото",
    videos: "Відео",
    other: "Інше",
    used: "Зайнято",
    free: "Вільно",
    free_of: "Вільно {free}",
    used_of: "Зайнято {used} з {size}",
    disk_unknown: "Обсяг диска невідомий",
    storage: "Сховище",
    server: "Сервер",
    version: "Версія {version}",
    version_unknown: "Версія невідома",
    up_to_date: "Актуальна версія",
    install: "Оновити",
    installing: "Оновлення",
    release_notes: "Примітки до випуску",
    web_ui: "Вебінтерфейс",
    open: "Відкрити",
    open_web: "Відкрити Immich",
    no_data: "Нічого показувати: сервер Immich не знайдено. Спочатку додайте інтеграцію Immich.",
    server_field: "Сервер",
    url: "Адреса Immich (необов’язково)",
    url_helper: "Відкривається за значком у заголовку; за замовчуванням адреса, відома інтеграції",
    disk_warning: "Попередження про диск",
    disk_warning_helper: "Заповнення диска (%), з якого сховище стає помаранчевим (за замовчуванням 80)",
    disk_critical: "Критичне заповнення диска",
    disk_critical_helper: "Заповнення диска (%), з якого сховище стає червоним (за замовчуванням 90)",
    show_stats: "Показувати підсумок",
    show_storage_field: "Показувати сховище",
    show_server_field: "Показувати сервер",
    show_update: "Показувати кнопку оновлення",
    zoom_in: "Показати подробиці",
    zoom_out: "Показати менше",
    title: "Заголовок (необов’язково)",
    language: "Мова",
    lang_auto: "Автоматично",
    collapsed: "Розділи, згорнуті за замовчуванням",
    zoom: "Кнопка подробиць",
    zoom_helper: "Перемикає міні-картку на вміст повної картки",
    show_title: "Показувати заголовок",
    show_subtitle: "Показувати підзаголовок",
    no_registry: "Для цієї картки потрібен Home Assistant 2024.8 або новіший.",
    unavailable: "Недоступно",
    illustration: "Анімована ілюстрація",
    illustration_theme: "Тема ілюстрації",
    theme_auto: "Автоматично: ніч із темною темою, день зі світлою темою",
    theme_day: "День",
    theme_night: "Ніч",
    cancel: "Скасувати",
    left: "залишилось {time}",
    today_at: "сьогодні {time}",
    tomorrow_at: "завтра {time}",
    yesterday_at: "учора {time}",
  },
  hu: {
    st_ok: "Online",
    st_update: "Frissítés érhető el",
    st_high: "A lemez telik",
    st_full: "A lemez majdnem megtelt",
    st_offline: "Offline",
    update_to: "{version} elérhető",
    unreachable: "A szerver nem érhető el",
    n_items: "{n} fotók és videók",
    memories: "fotók és videók",
    n_photos: "{n} fotó",
    n_videos: "{n} videó",
    photos: "Fotók",
    videos: "Videók",
    other: "Egyéb",
    used: "Használt",
    free: "Szabad",
    free_of: "{free} szabad",
    used_of: "{used} használt ennyiből: {size}",
    disk_unknown: "A lemezterület ismeretlen",
    storage: "Tárhely",
    server: "Szerver",
    version: "{version} verzió",
    version_unknown: "Ismeretlen verzió",
    up_to_date: "Naprakész",
    install: "Frissítés",
    installing: "Frissítés folyamatban",
    release_notes: "Kiadási megjegyzések",
    web_ui: "Webes felület",
    open: "Megnyitás",
    open_web: "Immich megnyitása",
    no_data: "Nincs megjeleníthető adat: nem található Immich szerver. Először adja hozzá az Immich integrációt.",
    server_field: "Szerver",
    url: "Immich címe (nem kötelező)",
    url_helper: "A fejlécben lévő ikonról nyílik meg; alapértelmezés szerint az integráció által ismert cím",
    disk_warning: "Lemezfigyelmeztetés",
    disk_warning_helper: "Lemezhasználat (%), amelytől a tárhely narancssárga lesz (alapértelmezés: 80)",
    disk_critical: "Kritikus lemezállapot",
    disk_critical_helper: "Lemezhasználat (%), amelytől a tárhely piros lesz (alapértelmezés: 90)",
    show_stats: "Összegzés megjelenítése",
    show_storage_field: "Tárhely megjelenítése",
    show_server_field: "Szerver megjelenítése",
    show_update: "Frissítés gomb megjelenítése",
    zoom_in: "Részletek megjelenítése",
    zoom_out: "Kevesebb megjelenítése",
    title: "Cím (nem kötelező)",
    language: "Nyelv",
    lang_auto: "Automatikus",
    collapsed: "Alapértelmezetten összecsukott szakaszok",
    zoom: "Részletek gomb",
    zoom_helper: "A minikártyáról a teljes kártya tartalmára vált",
    show_title: "Cím megjelenítése",
    show_subtitle: "Alcím megjelenítése",
    no_registry: "Ehhez a kártyához Home Assistant 2024.8 vagy újabb szükséges.",
    unavailable: "Nem érhető el",
    illustration: "Animált illusztráció",
    illustration_theme: "Illusztráció témája",
    theme_auto: "Automatikus: éjszaka sötét témánál, nappal világos témánál",
    theme_day: "Nappal",
    theme_night: "Éjszaka",
    cancel: "Mégse",
    left: "{time} van hátra",
    today_at: "ma {time}",
    tomorrow_at: "holnap {time}",
    yesterday_at: "tegnap {time}",
  },
  sk: {
    st_ok: "Online",
    st_update: "Dostupná aktualizácia",
    st_high: "Disk sa napĺňa",
    st_full: "Disk takmer plný",
    st_offline: "Offline",
    update_to: "Dostupná {version}",
    unreachable: "Server je nedostupný",
    n_items: "{n} fotky a videá",
    memories: "fotky a videá",
    n_photos: "Fotky: {n}",
    n_videos: "Videá: {n}",
    photos: "Fotky",
    videos: "Videá",
    other: "Iné",
    used: "Použité",
    free: "Voľné",
    free_of: "Voľné: {free}",
    used_of: "Použité {used} z {size}",
    disk_unknown: "Miesto na disku nie je známe",
    storage: "Úložisko",
    server: "Server",
    version: "Verzia {version}",
    version_unknown: "Verzia nie je známa",
    up_to_date: "Aktuálne",
    install: "Aktualizovať",
    installing: "Aktualizuje sa",
    release_notes: "Poznámky k vydaniu",
    web_ui: "Webové rozhranie",
    open: "Otvoriť",
    open_web: "Otvoriť Immich",
    no_data: "Nie je čo zobraziť: nenašiel sa žiadny server Immich. Najprv pridajte integráciu Immich.",
    server_field: "Server",
    url: "Adresa Immich (voliteľné)",
    url_helper: "Otvára sa z ikony v hlavičke; predvolene adresa známa integrácii",
    disk_warning: "Upozornenie na disk",
    disk_warning_helper: "Využitie disku (%), od ktorého sa úložisko zafarbí na oranžovo (predvolene 80)",
    disk_critical: "Kritický disk",
    disk_critical_helper: "Využitie disku (%), od ktorého sa úložisko zafarbí na červeno (predvolene 90)",
    show_stats: "Zobraziť súhrn",
    show_storage_field: "Zobraziť úložisko",
    show_server_field: "Zobraziť server",
    show_update: "Zobraziť tlačidlo aktualizácie",
    zoom_in: "Zobraziť podrobnosti",
    zoom_out: "Zobraziť menej",
    title: "Názov (voliteľné)",
    language: "Jazyk",
    lang_auto: "Automaticky",
    collapsed: "Predvolene zbalené sekcie",
    zoom: "Tlačidlo podrobností",
    zoom_helper: "Prepne mini kartu na obsah plnej karty",
    show_title: "Zobraziť názov",
    show_subtitle: "Zobraziť podnadpis",
    no_registry: "Táto karta vyžaduje Home Assistant 2024.8 alebo novší.",
    unavailable: "Nedostupné",
    illustration: "Animovaná ilustrácia",
    illustration_theme: "Téma ilustrácie",
    theme_auto: "Automaticky: noc s tmavou témou, deň so svetlou témou",
    theme_day: "Deň",
    theme_night: "Noc",
    cancel: "Zrušiť",
    left: "Zostáva {time}",
    today_at: "dnes {time}",
    tomorrow_at: "zajtra {time}",
    yesterday_at: "včera {time}",
  },
  cs: {
    st_ok: "Online",
    st_update: "K dispozici je aktualizace",
    st_high: "Disk se zaplňuje",
    st_full: "Disk je téměř plný",
    st_offline: "Offline",
    update_to: "K dispozici je {version}",
    unreachable: "Server je nedostupný",
    n_items: "{n} fotky a videa",
    memories: "fotky a videa",
    n_photos: "Fotky: {n}",
    n_videos: "Videa: {n}",
    photos: "Fotky",
    videos: "Videa",
    other: "Ostatní",
    used: "Použito",
    free: "Volno",
    free_of: "Volno: {free}",
    used_of: "Použito {used} z {size}",
    disk_unknown: "Místo na disku není známo",
    storage: "Úložiště",
    server: "Server",
    version: "Verze {version}",
    version_unknown: "Verze není známa",
    up_to_date: "Aktuální",
    install: "Aktualizovat",
    installing: "Aktualizuje se",
    release_notes: "Poznámky k vydání",
    web_ui: "Webové rozhraní",
    open: "Otevřít",
    open_web: "Otevřít Immich",
    no_data: "Není co zobrazit: nebyl nalezen žádný server Immich. Nejprve přidejte integraci Immich.",
    server_field: "Server",
    url: "Adresa Immich (volitelné)",
    url_helper: "Otevírá se z ikony v záhlaví; ve výchozím stavu adresa známá integraci",
    disk_warning: "Upozornění na disk",
    disk_warning_helper: "Využití disku (%), od kterého se úložiště zbarví oranžově (výchozí 80)",
    disk_critical: "Kritický disk",
    disk_critical_helper: "Využití disku (%), od kterého se úložiště zbarví červeně (výchozí 90)",
    show_stats: "Zobrazit souhrn",
    show_storage_field: "Zobrazit úložiště",
    show_server_field: "Zobrazit server",
    show_update: "Zobrazit tlačítko aktualizace",
    zoom_in: "Zobrazit podrobnosti",
    zoom_out: "Zobrazit méně",
    title: "Název (volitelné)",
    language: "Jazyk",
    lang_auto: "Automaticky",
    collapsed: "Ve výchozím stavu sbalené sekce",
    zoom: "Tlačítko podrobností",
    zoom_helper: "Přepne mini kartu na obsah plné karty",
    show_title: "Zobrazit název",
    show_subtitle: "Zobrazit podnadpis",
    no_registry: "Tato karta vyžaduje Home Assistant 2024.8 nebo novější.",
    unavailable: "Nedostupné",
    illustration: "Animovaná ilustrace",
    illustration_theme: "Motiv ilustrace",
    theme_auto: "Automaticky: noc s tmavým motivem, den se světlým motivem",
    theme_day: "Den",
    theme_night: "Noc",
    cancel: "Zrušit",
    left: "Zbývá {time}",
    today_at: "dnes {time}",
    tomorrow_at: "zítra {time}",
    yesterday_at: "včera {time}",
  },
  sl: {
    st_ok: "Na spletu",
    st_update: "Na voljo je posodobitev",
    st_high: "Disk se polni",
    st_full: "Disk je skoraj poln",
    st_offline: "Brez povezave",
    update_to: "Na voljo je {version}",
    unreachable: "Strežnik ni dosegljiv",
    n_items: "{n} fotografije in videoposnetki",
    memories: "fotografije in videoposnetki",
    n_photos: "Fotografij: {n}",
    n_videos: "Videoposnetkov: {n}",
    photos: "Fotografije",
    videos: "Videoposnetki",
    other: "Drugo",
    used: "Uporabljeno",
    free: "Prosto",
    free_of: "Prosto: {free}",
    used_of: "Uporabljeno {used} od {size}",
    disk_unknown: "Prostor na disku ni znan",
    storage: "Shramba",
    server: "Strežnik",
    version: "Različica {version}",
    version_unknown: "Različica ni znana",
    up_to_date: "Posodobljeno",
    install: "Posodobi",
    installing: "Posodabljanje",
    release_notes: "Opombe ob izdaji",
    web_ui: "Spletni vmesnik",
    open: "Odpri",
    open_web: "Odpri Immich",
    no_data: "Ni česa prikazati: strežnik Immich ni bil najden. Najprej dodajte integracijo Immich.",
    server_field: "Strežnik",
    url: "Naslov Immicha (neobvezno)",
    url_helper: "Odpre se z ikone v glavi; privzeto naslov, ki ga pozna integracija",
    disk_warning: "Opozorilo o disku",
    disk_warning_helper: "Zasedenost diska (%), od katere shramba postane oranžna (privzeto 80)",
    disk_critical: "Kritičen disk",
    disk_critical_helper: "Zasedenost diska (%), od katere shramba postane rdeča (privzeto 90)",
    show_stats: "Pokaži povzetek",
    show_storage_field: "Pokaži shrambo",
    show_server_field: "Pokaži strežnik",
    show_update: "Pokaži gumb za posodobitev",
    zoom_in: "Pokaži podrobnosti",
    zoom_out: "Pokaži manj",
    title: "Naslov (neobvezno)",
    language: "Jezik",
    lang_auto: "Samodejno",
    collapsed: "Privzeto strnjeni razdelki",
    zoom: "Gumb za podrobnosti",
    zoom_helper: "Preklopi z mini kartice na vsebino polne kartice",
    show_title: "Pokaži naslov",
    show_subtitle: "Pokaži podnaslov",
    no_registry: "Ta kartica zahteva Home Assistant 2024.8 ali novejši.",
    unavailable: "Ni na voljo",
    illustration: "Animirana ilustracija",
    illustration_theme: "Tema ilustracije",
    theme_auto: "Samodejno: noč s temno temo, dan s svetlo temo",
    theme_day: "Dan",
    theme_night: "Noč",
    cancel: "Prekliči",
    left: "Še {time}",
    today_at: "danes {time}",
    tomorrow_at: "jutri {time}",
    yesterday_at: "včeraj {time}",
  },
  lv: {
    st_ok: "Tiešsaistē",
    st_update: "Pieejams atjauninājums",
    st_high: "Disks pildās",
    st_full: "Disks gandrīz pilns",
    st_offline: "Bezsaistē",
    update_to: "Pieejama {version}",
    unreachable: "Serveris nav sasniedzams",
    n_items: "{n} fotoattēli un video",
    memories: "fotoattēli un video",
    n_photos: "Fotoattēli: {n}",
    n_videos: "Video: {n}",
    photos: "Fotoattēli",
    videos: "Video",
    other: "Citi",
    used: "Aizņemts",
    free: "Brīvs",
    free_of: "Brīvs: {free}",
    used_of: "Aizņemts {used} no {size}",
    disk_unknown: "Diska vieta nav zināma",
    storage: "Krātuve",
    server: "Serveris",
    version: "Versija {version}",
    version_unknown: "Versija nav zināma",
    up_to_date: "Atjaunināts",
    install: "Atjaunināt",
    installing: "Notiek atjaunināšana",
    release_notes: "Laidiena piezīmes",
    web_ui: "Tīmekļa saskarne",
    open: "Atvērt",
    open_web: "Atvērt Immich",
    no_data: "Nav ko rādīt: Immich serveris nav atrasts. Vispirms pievienojiet Immich integrāciju.",
    server_field: "Serveris",
    url: "Immich adrese (neobligāti)",
    url_helper: "Tiek atvērta no ikonas galvenē; pēc noklusējuma integrācijai zināmā adrese",
    disk_warning: "Diska brīdinājums",
    disk_warning_helper: "Diska aizpildījums (%), no kura krātuve kļūst oranža (noklusējums 80)",
    disk_critical: "Kritisks disks",
    disk_critical_helper: "Diska aizpildījums (%), no kura krātuve kļūst sarkana (noklusējums 90)",
    show_stats: "Rādīt kopsavilkumu",
    show_storage_field: "Rādīt krātuvi",
    show_server_field: "Rādīt serveri",
    show_update: "Rādīt atjaunināšanas pogu",
    zoom_in: "Rādīt detaļas",
    zoom_out: "Rādīt mazāk",
    title: "Nosaukums (neobligāti)",
    language: "Valoda",
    lang_auto: "Automātiski",
    collapsed: "Pēc noklusējuma sakļautās sadaļas",
    zoom: "Detaļu poga",
    zoom_helper: "Pārslēdz mini kartīti uz pilnās kartītes saturu",
    show_title: "Rādīt nosaukumu",
    show_subtitle: "Rādīt apakšvirsrakstu",
    no_registry: "Šai kartītei nepieciešams Home Assistant 2024.8 vai jaunāks.",
    unavailable: "Nav pieejams",
    illustration: "Animēta ilustrācija",
    illustration_theme: "Ilustrācijas motīvs",
    theme_auto: "Automātiski: nakts ar tumšu motīvu, diena ar gaišu motīvu",
    theme_day: "Diena",
    theme_night: "Nakts",
    cancel: "Atcelt",
    left: "Atlicis {time}",
    today_at: "šodien {time}",
    tomorrow_at: "rīt {time}",
    yesterday_at: "vakar {time}",
  },
  el: {
    st_ok: "Σε σύνδεση",
    st_update: "Διαθέσιμη ενημέρωση",
    st_high: "Ο δίσκος γεμίζει",
    st_full: "Ο δίσκος είναι σχεδόν γεμάτος",
    st_offline: "Εκτός σύνδεσης",
    update_to: "Διαθέσιμη η {version}",
    unreachable: "Ο διακομιστής δεν είναι προσβάσιμος",
    n_items: "{n} φωτογραφίες και βίντεο",
    memories: "φωτογραφίες και βίντεο",
    n_photos: "{n} φωτογραφίες",
    n_videos: "{n} βίντεο",
    photos: "Φωτογραφίες",
    videos: "Βίντεο",
    other: "Άλλα",
    used: "Σε χρήση",
    free: "Ελεύθερα",
    free_of: "{free} ελεύθερα",
    used_of: "{used} από {size} σε χρήση",
    disk_unknown: "Άγνωστος χώρος δίσκου",
    storage: "Αποθήκευση",
    server: "Διακομιστής",
    version: "Έκδοση {version}",
    version_unknown: "Άγνωστη έκδοση",
    up_to_date: "Ενημερωμένο",
    install: "Ενημέρωση",
    installing: "Γίνεται ενημέρωση",
    release_notes: "Σημειώσεις έκδοσης",
    web_ui: "Διεπαφή ιστού",
    open: "Άνοιγμα",
    open_web: "Άνοιγμα του Immich",
    no_data: "Δεν υπάρχει τίποτα για εμφάνιση: δεν βρέθηκε διακομιστής Immich. Προσθέστε πρώτα την ενσωμάτωση Immich.",
    server_field: "Διακομιστής",
    url: "Διεύθυνση Immich (προαιρετικό)",
    url_helper: "Ανοίγει από το εικονίδιο στην κεφαλίδα· από προεπιλογή, η διεύθυνση που γνωρίζει η ενσωμάτωση",
    disk_warning: "Προειδοποίηση δίσκου",
    disk_warning_helper: "Χρήση δίσκου (%) από την οποία η αποθήκευση γίνεται πορτοκαλί (προεπιλογή 80)",
    disk_critical: "Κρίσιμος δίσκος",
    disk_critical_helper: "Χρήση δίσκου (%) από την οποία η αποθήκευση γίνεται κόκκινη (προεπιλογή 90)",
    show_stats: "Εμφάνιση της σύνοψης",
    show_storage_field: "Εμφάνιση της αποθήκευσης",
    show_server_field: "Εμφάνιση του διακομιστή",
    show_update: "Εμφάνιση του κουμπιού ενημέρωσης",
    zoom_in: "Εμφάνιση λεπτομερειών",
    zoom_out: "Εμφάνιση λιγότερων",
    title: "Τίτλος (προαιρετικό)",
    language: "Γλώσσα",
    lang_auto: "Αυτόματα",
    collapsed: "Ενότητες συμπτυγμένες από προεπιλογή",
    zoom: "Κουμπί λεπτομερειών",
    zoom_helper: "Εναλλάσσει τη μίνι κάρτα με το περιεχόμενο της πλήρους κάρτας",
    show_title: "Εμφάνιση τίτλου",
    show_subtitle: "Εμφάνιση υπότιτλου",
    no_registry: "Αυτή η κάρτα απαιτεί Home Assistant 2024.8 ή νεότερο.",
    unavailable: "Μη διαθέσιμο",
    illustration: "Κινούμενη εικόνα",
    illustration_theme: "Θέμα εικόνας",
    theme_auto: "Αυτόματα: νύχτα με σκούρο θέμα, ημέρα με ανοιχτό θέμα",
    theme_day: "Ημέρα",
    theme_night: "Νύχτα",
    cancel: "Ακύρωση",
    left: "απομένουν {time}",
    today_at: "σήμερα {time}",
    tomorrow_at: "αύριο {time}",
    yesterday_at: "χθες {time}",
  },
};

/*
 * Immich Card for Home Assistant
 * https://github.com/juju35/ha-immich-card
 *
 * Lovelace cards for an Immich photo and video server: how many photos and videos it keeps, the disk they fill
 * against its size, the server version with the update waiting, and whether it is online. The servers come from
 * Home Assistant's Immich integration, found through the entity and device registries (whatever the entity ids or
 * the language); any sensor can also be set in the configuration.
 */

const VERSION = "1.0.2";

const CARD_ICONS = {
  // Immich's own mark, drawn as four petals turning round the centre.
  immich:
    "M12,2.2C13.9,2.2 15.3,3.8 15.3,5.6C15.3,7.3 14.3,9 12,11.2C9.7,9 8.7,7.3 8.7,5.6C8.7,3.8 10.1,2.2 12,2.2M21.8,12C21.8,13.9 20.2,15.3 18.4,15.3C16.7,15.3 15,14.3 12.8,12C15,9.7 16.7,8.7 18.4,8.7C20.2,8.7 21.8,10.1 21.8,12M12,21.8C10.1,21.8 8.7,20.2 8.7,18.4C8.7,16.7 9.7,15 12,12.8C14.3,15 15.3,16.7 15.3,18.4C15.3,20.2 13.9,21.8 12,21.8M2.2,12C2.2,10.1 3.8,8.7 5.6,8.7C7.3,8.7 9,9.7 11.2,12C9,14.3 7.3,15.3 5.6,15.3C3.8,15.3 2.2,13.9 2.2,12Z",
  photos: "M22,16V4A2,2 0 0,0 20,2H8A2,2 0 0,0 6,4V16A2,2 0 0,0 8,18H20A2,2 0 0,0 22,16M11,12L13.03,14.71L16,11L20,16H8M2,6V20A2,2 0 0,0 4,22H18V20H4V6",
  photo: "M8.5,13.5L11,16.5L14.5,12L19,18H5M21,19V5C21,3.89 20.1,3 19,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19Z",
  video: "M17,10.5V7A1,1 0 0,0 16,6H4A1,1 0 0,0 3,7V17A1,1 0 0,0 4,18H16A1,1 0 0,0 17,17V13.5L21,17.5V6.5L17,10.5Z",
  disk: "M6,2H18A2,2 0 0,1 20,4V20A2,2 0 0,1 18,22H6A2,2 0 0,1 4,20V4A2,2 0 0,1 6,2M12,4A6,6 0 0,0 6,10C6,13.31 8.69,16 12.1,16L11.22,13.77C10.95,13.29 11.11,12.68 11.59,12.4L12.45,11.9C12.93,11.63 13.54,11.79 13.82,12.27L15.74,14.69C17.12,13.59 18,11.9 18,10A6,6 0 0,0 12,4M12,9A1,1 0 0,1 13,10A1,1 0 0,1 12,11A1,1 0 0,1 11,10A1,1 0 0,1 12,9M7,18A1,1 0 0,0 6,19A1,1 0 0,0 7,20A1,1 0 0,0 8,19A1,1 0 0,0 7,18M12.09,13.27L14.58,19.58L17.17,18.08L12.95,12.77L12.09,13.27Z",
  server:
    "M4,1H20A1,1 0 0,1 21,2V6A1,1 0 0,1 20,7H4A1,1 0 0,1 3,6V2A1,1 0 0,1 4,1M4,9H20A1,1 0 0,1 21,10V14A1,1 0 0,1 20,15H4A1,1 0 0,1 3,14V10A1,1 0 0,1 4,9M4,17H20A1,1 0 0,1 21,18V22A1,1 0 0,1 20,23H4A1,1 0 0,1 3,22V18A1,1 0 0,1 4,17M9,5H10V3H9V5M9,13H10V11H9V13M9,21H10V19H9V21M5,3V5H7V3H5M5,11V13H7V11H5M5,19V21H7V19H5Z",
  tag: "M5.5,7A1.5,1.5 0 0,1 4,5.5A1.5,1.5 0 0,1 5.5,4A1.5,1.5 0 0,1 7,5.5A1.5,1.5 0 0,1 5.5,7M21.41,11.58L12.41,2.58C12.05,2.22 11.55,2 11,2H4C2.89,2 2,2.89 2,4V11C2,11.55 2.22,12.05 2.59,12.42L11.58,21.42C11.95,21.78 12.45,22 13,22C13.55,22 14.05,21.78 14.41,21.41L21.41,14.41C21.78,14.05 22,13.55 22,13C22,12.44 21.77,11.94 21.41,11.58Z",
  upgrade: "M12,22A10,10 0 0,1 2,12A10,10 0 0,1 12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22M12,7L7,12H10V16H14V12H17L12,7Z",
  open: "M14,3V5H17.59L7.76,14.83L9.17,16.24L19,6.41V10H21V3M19,19H5V5H12V3H5C3.89,3 3,3.9 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V12H19V19Z",
  offline: "M17,3A2,2 0 0,1 19,5V15A2,2 0 0,1 17,17H13V19H14A1,1 0 0,1 15,20H22V22H15A1,1 0 0,1 14,23H10A1,1 0 0,1 9,22H2V20H9A1,1 0 0,1 10,19H11V17H7C5.89,17 5,16.1 5,15V5A2,2 0 0,1 7,3H17M7,5V15H17V5H7M9.41,6.5L12,9.09L14.59,6.5L16,7.91L13.41,10.5L16,13.09L14.59,14.5L12,11.91L9.41,14.5L8,13.09L10.59,10.5L8,7.91L9.41,6.5Z",
};

// The Immich integration (Home Assistant 2025.6 and later): its platform, and the translation key of each part.
const PLATFORM = "immich";
const PART_KEYS = {
  size: "disk_size",
  avail: "disk_avail",
  used: "disk_use",
  usage: "disk_usage",
  photos: "photos_count",
  videos: "videos_count",
  by_photos: "usage_by_photos",
  by_videos: "usage_by_videos",
};
// When the translation key is missing (an older release, a sensor set by hand), the part is told by its name.
const PART_NAMES = {
  size: /disk_size|taille_du_disque/,
  avail: /disk_avail|disk_available|disque_disponible/,
  used: /disk_use(d)?$|disk_use(d)?_|disque_utilise$/,
  usage: /disk_usage|utilisation_du_disque/,
  photos: /photos_count|number_of_photos|nombre_de_photos/,
  videos: /videos_count|number_of_videos|nombre_de_videos/,
  by_photos: /usage_by_photos|par_les_photos/,
  by_videos: /usage_by_videos|par_les_videos/,
};
// Disk use (%) from which the storage turns orange, then red.
const DISK_WARNING = 80;
const DISK_CRITICAL = 90;
// update.install is offered when the update entity supports it (UpdateEntityFeature.INSTALL).
const UPDATE_INSTALL = 1;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const BASE_ICONS = {
  chevron_down: "M7.41,8.58L12,13.17L16.59,8.58L18,10L12,16L6,10L7.41,8.58Z",
  expand: "M10,21V19H6.41L10.91,14.5L9.5,13.09L5,17.59V14H3V21H10M14.5,10.91L19,6.41V10H21V3H14V5H17.59L13.09,9.5L14.5,10.91Z",
  collapse: "M19.5,3.09L15,7.59V4H13V11H20V9H16.41L20.91,4.5L19.5,3.09M4,13V15H7.59L3.09,19.5L4.5,20.91L9,16.41V20H11V13H4Z",
  alert: "M11,15H13V17H11V15M11,7H13V13H11V7M12,2C6.47,2 2,6.5 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M12,20A8,8 0 0,1 4,12A8,8 0 0,1 12,4A8,8 0 0,1 20,12A8,8 0 0,1 12,20Z",
  plus: "M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z",
  minus: "M19,13H5V11H19V13Z",
  play: "M8,5.14V19.14L19,12.14L8,5.14Z",
  pause: "M14,19H18V5H14M6,19H10V5H6V19Z",
  stop: "M18,18H6V6H18V18Z",
  check: "M21,7L9,19L3.5,13.5L4.91,12.09L9,16.17L19.59,5.59L21,7Z",
  close: "M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z",
};
const ICONS = { ...BASE_ICONS, ...CARD_ICONS };

const esc = (v) =>
  String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const lang = (hass, config) => {
  const l = config?.language || (hass && (hass.locale?.language || hass.language)) || "en";
  return STRINGS[l] ? l : STRINGS[l.split("-")[0]] ? l.split("-")[0] : "en";
};

// Locale for Intl: the card's language, or Home Assistant's full locale when it has the same base (pt-BR, de-CH).
// A bare "pt" (Home Assistant's code for European Portuguese) becomes "pt-PT", otherwise Intl formats it the Brazilian way.
const intlLocale = (hass, config) => {
  const l = lang(hass, config);
  const src = config?.language || (hass && (hass.locale?.language || hass.language)) || "";
  const out = src && src.split("-")[0] === l.split("-")[0] ? src : l;
  return out === "pt" ? "pt-PT" : out;
};

const t = (hass, config, key, vars = {}) =>
  String(STRINGS[lang(hass, config)][key] ?? STRINGS.en[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");

const valid = (s) => !!s && !["unknown", "unavailable", ""].includes(s.state);


const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
// Attributes of an element that opens an entity's more-info (nothing without an entity).
const moreInfo = (id) => (id ? ` role="button" tabindex="0" data-entity="${esc(id)}"` : "");
const svgIcon = (path, cls = "") => `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const domainOf = (id) => String(id || "").split(".")[0];
const asList = (v) => (Array.isArray(v) ? v : v ? [v] : []);
const DAY_MS = 8.64e7;


// "8:12", "1:05:00": a countdown, rounded up to the second.
const fmtCountdown = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};

// A time stamp (ISO string, sensor state or input_datetime "YYYY-MM-DD HH:MM:SS") in ms; null otherwise.
const parseTime = (v) => {
  if (v === null || v === undefined || v === "" || v === "unknown" || v === "unavailable") return null;
  if (typeof v === "number") return v > 1e11 ? v : v * 1000;
  const s = String(v);
  const ms = Date.parse(/^\d{4}-\d{2}-\d{2} \d/.test(s) ? s.replace(" ", "T") : s);
  return Number.isFinite(ms) ? ms : null;
};

const startOfDay = (ms) => {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

const fmtTime = (hass, config, ms) =>
  new Intl.DateTimeFormat(intlLocale(hass, config), { hour: "numeric", minute: "2-digit" }).format(new Date(ms));

// "today 18:00", "tomorrow 06:00", "yesterday 21:00", "Tue 06:00", "Jun 24, 06:00".
const fmtWhen = (hass, config, ms) => {
  const day = Math.round((startOfDay(ms) - startOfDay(Date.now())) / DAY_MS);
  const time = fmtTime(hass, config, ms);
  if (day === 0) return t(hass, config, "today_at", { time });
  if (day === 1) return t(hass, config, "tomorrow_at", { time });
  if (day === -1) return t(hass, config, "yesterday_at", { time });
  const locale = intlLocale(hass, config);
  if (Math.abs(day) < 7) return `${new Intl.DateTimeFormat(locale, { weekday: "short" }).format(new Date(ms))} ${time}`;
  return new Intl.DateTimeFormat(locale, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(ms));
};


// A length of time in its largest unit: "45 min", "7 h", "3 d" (the unit names from Intl).
const fmtSpan = (hass, config, ms) => {
  const locale = intlLocale(hass, config);
  const unit = (n, u) => new Intl.NumberFormat(locale, { style: "unit", unit: u, unitDisplay: "narrow" }).format(n);
  if (ms < 3.6e6) return unit(Math.max(0, Math.round(ms / 6e4)), "minute");
  if (ms < 2 * DAY_MS) return unit(Math.round(ms / 3.6e6), "hour");
  return unit(Math.round(ms / DAY_MS), "day");
};

// Registries: entries by device, names, areas.
const _byDevice = new WeakMap();
const byDevice = (hass) => {
  let map = _byDevice.get(hass.entities);
  if (map) return map;
  map = new Map();
  for (const e of Object.values(hass.entities || {})) {
    if (!e.device_id) continue;
    if (!map.has(e.device_id)) map.set(e.device_id, []);
    map.get(e.device_id).push(e);
  }
  _byDevice.set(hass.entities, map);
  return map;
};
const devName = (d) => d?.name_by_user || d?.name || "";
const nameOf = (hass, id, fallback) => fallback || hass.states[id]?.attributes?.friendly_name || id;
// What an entity is called, to recognise it: its id, translation key and names (registry and state), as snake_case.
const keyText = (e, hass) =>
  [e.entity_id, e.translation_key, e.name, hass.states[e.entity_id]?.attributes?.friendly_name]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_");
const deviceClass = (hass, id) => hass.states[id]?.attributes?.device_class;
// Name of an entity without its device's name in front ("Kitchen Pasta" on the device "Kitchen" → "Pasta").
const shortName = (hass, id) => {
  const name = nameOf(hass, id);
  const dev = devName(hass.devices?.[hass.entities?.[id]?.device_id]);
  return dev && name.startsWith(`${dev} `) && name.length > dev.length + 1 ? name.slice(dev.length + 1) : name;
};

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

const BASE_STYLE = `
  :host { --im-accent: #4250af; --im-ok: var(--success-color, #43a047); --im-warn: var(--warning-color, #ffa600);
          --im-crit: var(--error-color, #db4437); --im-idle: var(--secondary-text-color, #9e9e9e); --im-active: var(--info-color, #039be5);
          /* Text in a state color is mixed with the text color so that it reads at 4.5:1 at least. */
          --im-accent-text: color-mix(in srgb, var(--im-accent) 50%, var(--primary-text-color)); }
  ha-card { overflow: hidden; container: im-card / inline-size; }
  /* Natural width in a parent that sizes to its content (inline-block, grid "auto" column), without a minimum. */
  :host { display: block; min-width: 0; --im-natural-width: 380px; }
  :host::before { content: ""; display: grid; grid-template-columns: minmax(0, var(--im-natural-width)); height: 0; }
  .icon { width: 18px; height: 18px; fill: currentColor; flex: none; }
  .muted { color: var(--secondary-text-color); }
  .clickable { cursor: pointer; }
  [role="button"]:focus-visible { outline: 2px solid var(--primary-color, var(--im-accent)); outline-offset: 2px; border-radius: 4px; }
  .ok { --c: var(--im-ok); } .warn { --c: var(--im-warn); } .crit { --c: var(--im-crit); } .idle { --c: var(--im-idle); }
  .active { --c: var(--im-active); } .accent { --c: var(--im-accent); }
  .dot { width: 6px; height: 6px; border-radius: 50%; background: var(--c, var(--im-ok)); flex: none; display: inline-block; }
  .chip { display: inline-flex; align-items: center; gap: 4px; padding: 1px 8px; border-radius: 12px; font-size: 11px; font-weight: 500; white-space: nowrap;
          background: color-mix(in srgb, var(--c, var(--im-ok)) 15%, transparent); color: color-mix(in srgb, var(--c, var(--im-ok)) 50%, var(--primary-text-color));
          flex: 0 1 auto; min-width: 0; max-width: 50%; overflow: hidden; box-sizing: border-box; }
  .chip-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .header { display: flex; align-items: center; gap: 10px; padding: 12px 12px 0; }
  .header .zoom { align-self: flex-start; margin-top: 10px; }
  .header > .titles { display: grid; grid-template-columns: minmax(0, 1fr); align-content: center; }
  /* The status pill right after the title, its whole label on one line, while the title stays whole beside it
     (measured by the card, see _fitPill); otherwise on its own line under a one-line subtitle, and with its dot alone
     when even that does not fit the header. */
  .ctline { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .ctline > .name { flex: 0 1 auto; min-width: 0; }
  .ctline > .chip { flex: none; max-width: none; }
  .ctline > .chip .chip-text { white-space: nowrap; overflow: visible; }
  .header > .titles.below { display: grid; grid-template-columns: minmax(0, 1fr); align-content: center; }
  .header > .titles.below > .ctline { display: contents; }
  .header > .titles.below > .ctline > .chip { order: 3; justify-self: start; align-self: start; margin-top: 3px; }
  .header > .titles.below > .sub { order: 2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .header > .titles.dot-only > .ctline { display: flex; }
  .header > .titles.dot-only > .ctline > .chip { order: 0; margin-top: 0; align-self: center; padding: 4px; }
  .header > .titles.dot-only > .ctline > .chip .chip-text { display: none; }
  .type-icon { position: relative; width: 40px; height: 40px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex: none;
               --im-tint: var(--c, var(--im-accent)); background: color-mix(in srgb, var(--im-tint) 16%, transparent); transition: background-color .3s ease; }
  .type-icon .icon { width: 24px; height: 24px; fill: color-mix(in srgb, var(--im-tint) 60%, var(--primary-text-color)); transition: fill .3s ease; }
  .titles { flex: 1 1 0; min-width: 5ch; }
  :host([hide-title]) .titles > .name, :host([hide-title]) .titles > :is(.ctline, .tline) > .name, :host([hide-subtitle]) .titles > .sub { display: none; }
  .name { font-size: 16px; font-weight: 500; line-height: 1.25; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sub { font-size: 12px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .warning { padding: 16px; color: color-mix(in srgb, var(--im-warn) 50%, var(--primary-text-color)); }
  /* No filled button (ha-* charter): an outline on a see-through face, the icon in the accent color; the padding is
     1 px less than before the outline, so the buttons keep their size. */
  .btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; cursor: pointer; font: inherit; font-size: 13px;
         font-weight: 500; padding: 5px 11px; border-radius: 18px; box-sizing: border-box; background: transparent;
         border: 1px solid color-mix(in srgb, var(--primary-text-color, #212121) 18%, transparent);
         color: var(--primary-text-color); min-width: 0; }
  .btn span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .btn:not(:disabled):hover { background: color-mix(in srgb, var(--im-accent) 8%, transparent); border-color: color-mix(in srgb, var(--im-accent) 40%, transparent); }
  .btn .icon { width: 18px; height: 18px; color: var(--im-accent); }
  .btn.primary { border-color: color-mix(in srgb, var(--im-accent) 60%, transparent); color: color-mix(in srgb, var(--im-accent) 40%, var(--primary-text-color, #212121)); }
  .btn.active { border-color: color-mix(in srgb, var(--im-active) 60%, transparent); color: color-mix(in srgb, var(--im-active) 40%, var(--primary-text-color, #212121)); }
  .btn.active .icon { color: var(--im-active); }
  .btn.round { width: 36px; height: 36px; padding: 0; border-radius: 50%; flex: none; }
  .btn:disabled { opacity: .45; cursor: default; }
  .btn:focus-visible { outline: 2px solid var(--primary-color, var(--im-accent)); outline-offset: 2px; }
  .zoom { all: unset; flex: none; cursor: pointer; width: 24px; height: 24px; margin: -4px -4px -4px 0; border-radius: 50%;
          display: grid; place-items: center; color: var(--secondary-text-color); }
  .zoom .icon { width: 16px; height: 16px; }
  .zoom:hover { background: color-mix(in srgb, var(--im-idle) 16%, transparent); color: var(--primary-text-color); }
  .zoom:focus-visible { outline: 2px solid var(--primary-color, var(--im-accent)); outline-offset: 1px; }
  .line { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--secondary-text-color); min-width: 0; }
  .line .icon { width: 16px; height: 16px; }
  .line span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .line.ok, .line.warn, .line.crit, .line.active, .line.accent { color: color-mix(in srgb, var(--c) 50%, var(--primary-text-color)); }
  .line.ok .icon, .line.warn .icon, .line.crit .icon, .line.active .icon, .line.accent .icon { color: var(--c); }
  .info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; }
  .num { font-variant-numeric: tabular-nums; }
  .content { padding: 8px 12px 12px; display: flex; flex-direction: column; gap: 12px; }
  .section-title { display: flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 500; text-transform: uppercase;
                   letter-spacing: .04em; color: var(--secondary-text-color); margin-bottom: 6px; }
  .section-title.toggle { cursor: pointer; user-select: none; }
  .section-title .icon { width: 16px; height: 16px; }
  .section-title span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .section-title .count { margin-left: 2px; text-transform: none; letter-spacing: 0; font-weight: 400; }
  .section-title.toggle[aria-expanded="false"] { margin-bottom: 0; }
  /* Folded: the chevron points right; unfolded: down. */
  .section-title .chevron { margin-left: auto; width: 16px; height: 16px; transition: transform .2s ease; }
  .section-title.toggle[aria-expanded="false"] .chevron { transform: rotate(-90deg); }
  .empty { font-size: 13px; color: var(--secondary-text-color); padding: 2px 0; }
  .ring-svg { position: absolute; inset: 0; transform: rotate(-90deg); }
  .ring-svg circle { fill: none; }
  .ring-svg .track { stroke: color-mix(in srgb, var(--c, var(--im-accent)) 18%, transparent); }
  .ring-svg .prog { stroke: var(--c, var(--im-accent)); stroke-linecap: round; transition: stroke-dashoffset 1s linear; }
  /* Hero, as on the garden and tempo cards: a flat illustration on the left, a big value and a few colored lines on the right. */
  .hero { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .hero-art { flex: none; width: 120px; display: grid; place-items: center; }
  .hero-art svg { width: 100%; height: auto; display: block; }
  .hero-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 5px; }
  .hero-kick { font-size: 12px; color: var(--secondary-text-color); }
  .big { display: flex; align-items: baseline; gap: 6px; min-width: 0; }
  .big .icon { width: 24px; height: 24px; align-self: center; color: var(--c, var(--im-accent)); }
  .big b { font-size: 30px; font-weight: 400; line-height: 1; font-variant-numeric: tabular-nums; white-space: nowrap; }
  .big span { font-size: 14px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .hero .line { font-size: 12.5px; }
  /* Rows, as the watering zones: a round icon (grey at rest, tinted otherwise, a ring while it runs), name, colored state, a button. */
  .row { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .row-icon { position: relative; width: 40px; height: 40px; border-radius: 50%; flex: none; display: grid; place-items: center;
              --t: var(--c, var(--im-idle)); background: color-mix(in srgb, var(--t) 18%, transparent); color: color-mix(in srgb, var(--t) 70%, var(--primary-text-color)); }
  .row-icon.idle { background: color-mix(in srgb, var(--primary-text-color) 8%, transparent); color: var(--secondary-text-color); }
  .row-icon > .icon, .row-icon > ha-icon { width: 22px; height: 22px; --mdc-icon-size: 22px; }
  .row-icon .ring-svg { inset: -2px; width: 44px; height: 44px; }
  .badge { position: absolute; right: -3px; bottom: -3px; width: 17px; height: 17px; border-radius: 50%; display: grid; place-items: center;
           background: var(--b, var(--im-ok)); color: #fff; box-shadow: 0 0 0 2px var(--ha-card-background, var(--card-background-color, #fff)); }
  .badge .icon { width: 11px; height: 11px; }
  .row-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
  .row-name { font-size: 14px; font-weight: 500; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .row-state { font-size: 12.5px; color: var(--secondary-text-color); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .row-state.ok, .row-state.warn, .row-state.crit, .row-state.active, .row-state.accent { color: color-mix(in srgb, var(--c) 60%, var(--primary-text-color)); }
  .rows { display: flex; flex-direction: column; gap: 8px; }
  /* Tiles, as on room overview: grey, tinted with a border when they need a look; small badges below. */
  .tiles { display: grid; gap: 8px; grid-template-columns: repeat(var(--cols, 2), minmax(0, 1fr)); }
  .tile { min-width: 0; display: flex; flex-direction: column; gap: 6px; padding: 8px; border-radius: 10px; box-sizing: border-box;
          background: var(--secondary-background-color, rgba(127,127,127,.12)); border: 1px solid transparent; }
  .tile.tint { background: color-mix(in srgb, var(--c) 13%, var(--secondary-background-color, rgba(127,127,127,.12)));
               border-color: color-mix(in srgb, var(--c) 30%, transparent); }
  .tile-head { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .tile .row-icon { width: 30px; height: 30px; } .tile .row-icon > .icon { width: 18px; height: 18px; }
  .tile .row-state { font-size: 12px; }
  .badges { display: flex; gap: 4px; flex-wrap: wrap; }
  .pill { display: inline-flex; align-items: center; gap: 3px; font-size: 12px; padding: 1px 7px; border-radius: 10px;
          color: color-mix(in srgb, var(--c, var(--im-idle)) 60%, var(--primary-text-color)); background: color-mix(in srgb, var(--c, var(--im-idle)) 14%, transparent); }
  .pill .icon { width: 14px; height: 14px; color: var(--c, var(--im-idle)); }
  @media (prefers-reduced-motion: reduce) { *, *::before, *::after { transition: none !important; animation: none !important; } }
  @container im-card (max-width: 230px) {
    .header { gap: 6px; }
  }
  @container im-card (max-width: 200px) {
    .chip { padding: 4px; flex: none; }
    .chip-text { display: none; }
  }
`;

// Popup at the top of the card, over a backdrop: it stays in view on a long card.
const DIALOG_STYLE = `
  ha-card.dialog-open { position: relative; min-height: 220px; }
  .backdrop { position: absolute; inset: 0; background: rgba(0,0,0,.45); display: flex; align-items: flex-start; justify-content: center;
              padding-top: 12px; box-sizing: border-box; z-index: 9; border-radius: inherit; }
  .modal { background: var(--card-background-color, #1c1c1c); color: var(--primary-text-color); width: min(92%, 340px); max-height: calc(100% - 24px);
           box-sizing: border-box; border-radius: 14px; padding: 16px; box-shadow: 0 8px 30px rgba(0,0,0,.4); display: flex; flex-direction: column; gap: 12px; }
  .modal .msg { font-size: 15px; font-weight: 500; line-height: 1.3; overflow-wrap: anywhere; }
  .modal-actions { display: flex; justify-content: flex-end; gap: 8px; flex-wrap: wrap; }
  .stepper { display: flex; align-items: center; justify-content: center; gap: 14px; }
  .stepper .val { font-size: 28px; font-weight: 400; min-width: 4ch; text-align: center; }
  .stepper .val small { font-size: 14px; color: var(--secondary-text-color); margin-left: 2px; }
  .presets { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; }
  .preset { font: inherit; font-size: 12px; padding: 4px 10px; border-radius: 14px; cursor: pointer; color: var(--primary-text-color);
            background: transparent; border: 1px solid color-mix(in srgb, var(--primary-text-color, #212121) 18%, transparent); }
  .preset:hover { background: color-mix(in srgb, var(--im-accent) 8%, transparent); border-color: color-mix(in srgb, var(--im-accent) 40%, transparent); }
  .preset.on { border-color: color-mix(in srgb, var(--im-accent) 60%, transparent); color: color-mix(in srgb, var(--im-accent) 40%, var(--primary-text-color, #212121)); font-weight: 500; }
  .field { font: inherit; font-size: 15px; width: 100%; box-sizing: border-box; padding: 10px 12px; border-radius: 10px; color: var(--primary-text-color);
           background: transparent; border: 1px solid color-mix(in srgb, var(--primary-text-color) 20%, transparent); }
  .field:focus { outline: 2px solid var(--primary-color, var(--im-accent)); outline-offset: -1px; }
`;

// The mini card: header and a compact row; its detail button switches it to the full card's content.
const MINI_STYLE = `
  :host { --im-natural-width: 300px; }
  .content.mini { flex-direction: row; align-items: center; gap: 12px; }
  .mini .info { gap: 4px; }
  .mini .line .icon { width: 14px; height: 14px; }
  .controls { display: flex; gap: 6px; flex: none; }
  @container (max-width: 300px) {
    .content.mini { flex-wrap: wrap; row-gap: 8px; }
    .mini .controls { flex-basis: 100%; justify-content: flex-end; }
  }
`;

// Element names of Home Assistant dialogs (a more-info opened from the card): a click there is not "elsewhere".
const DIALOG_TAGS = new Set(["HA-MORE-INFO-DIALOG", "HA-DIALOG", "DIALOG"]);
// The width of an element's whole text in fractional pixels, even while an ellipsis cuts it.
const textWidth = (el) => {
  const range = document.createRange();
  range.selectNodeContents(el);
  return range.getBoundingClientRect().width || el.scrollWidth;
};

const isOutside = (card, ev) => {
  const path = ev.composedPath();
  return !path.includes(card) && !path.some((n) => DIALOG_TAGS.has(n.tagName));
};

// "A click elsewhere" is caught on the pointer, not only on the click event: on iOS (Safari and the companion app) a
// tap on something that is not clickable (the background, an empty spot, a card with no action) sends no click to the
// page. It counts when the press and the release are both outside the card (a slider dragged out of the card does not
// fold it), and a scroll does not count (the browser cancels the pointer). Keyboard clicks still go through the click
// event. `tap(ev)` (a press and a release at the same spot) is for the tests.
const watchOutside = (isOut, handler) => {
  let downOutside = false;
  const onDown = (ev) => {
    downOutside = isOut(ev);
  };
  const onUp = (ev) => {
    if (downOutside && isOut(ev)) handler(ev);
    downOutside = false;
  };
  const onClick = (ev) => {
    if (ev.detail === 0 && isOut(ev)) handler(ev);
  };
  return {
    on() {
      document.addEventListener("pointerdown", onDown, true);
      document.addEventListener("pointerup", onUp, true);
      document.addEventListener("click", onClick, true);
    },
    tap(ev) {
      onDown(ev);
      onUp(ev);
    },
    off() {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("pointerup", onUp, true);
      document.removeEventListener("click", onClick, true);
    },
  };
};
// After a popup closes, clicks on the card are ignored this long (the second click of a double click).
const CONFIRM_GUARD_MS = 400;
// Elements a click acts on, and how one is told from the others across renders (focus kept for keyboard users).
const FOCUS_SELECTOR = "[data-action], [data-entity], [data-keep]";
const focusKey = (el) => {
  const data = Object.entries({ ...el.dataset });
  return data.length ? `${el.tagName}|${JSON.stringify(data)}` : "";
};
// A progress ring (SVG, size × size, stroke width w) whose progress `p` (0..1) is drawn; `end` and `total` (ms) make it
// count down every second in place (see _syncCountdown).
const ring = (size, w, p, { end, total } = {}) => {
  const r = (size - w) / 2;
  const c = 2 * Math.PI * r;
  const live = end && total ? ` data-end="${end}" data-total="${total}" data-c="${c.toFixed(2)}"` : "";
  return `<svg class="ring-svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle class="track" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${w}"/><circle class="prog" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-width="${w}" stroke-dasharray="${c.toFixed(2)}" style="stroke-dashoffset:${(c * (1 - clamp(p, 0, 1))).toFixed(2)}"${live}/></svg>`;
};

// ---------------------------------------------------------------------------
// Card base
// ---------------------------------------------------------------------------

// What every card of this file shares: rendering only when something shown changed, no rewrite under a press, focus
// kept for keyboard users, folding sections, a popup at the top of the card, live countdowns, service calls.
// A card defines _build() (its model from the registries and the configuration), _entityIds(m), _render(), and may
// define _action(action, el, ev), _dialogHtml() / _dialogAction(action, el), _extraDeps(), _onConnect() / _onDisconnect().
class CardBase extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._html = "";
    this._inputs = {};
    // No rewrite of the card between a press and its click: Home Assistant updates the card several times a second,
    // and a rewrite under the pointer replaces the element pressed, so that the click lands on the card itself and
    // does nothing. The update held back is drawn once released: by the click (registered before the card's own
    // handler, which renders at once), else right after the release.
    this._onPress = () => {
      this._byPointer = true;
      this._pressing = true;
      window.addEventListener("pointerup", this._onPressEnd, true);
      window.addEventListener("pointercancel", this._onPressEnd, true);
    };
    this._onPressEnd = () => {
      window.removeEventListener("pointerup", this._onPressEnd, true);
      window.removeEventListener("pointercancel", this._onPressEnd, true);
      setTimeout(() => {
        this._pressing = false;
        if (this._dirty) this._update();
      }, 0);
    };
    this._onPressClick = (ev) => {
      if (ev.detail === 0) this._byPointer = false;
      this._pressing = false;
    };
    this.shadowRoot.addEventListener("pointerdown", this._onPress);
    this.shadowRoot.addEventListener("click", this._onPressClick);
    // From the keyboard, the focus is kept across rewrites (with the pointer it would draw the focus ring).
    this.shadowRoot.addEventListener("keydown", () => {
      this._byPointer = false;
    });
    this.shadowRoot.addEventListener("click", (ev) => this._onClick(ev));
    // Text typed in a field of the card is kept across rewrites (see _update); Enter in it acts as its button.
    this.shadowRoot.addEventListener("input", (ev) => {
      const key = ev.target?.dataset?.keep;
      if (key) this._inputs[key] = ev.target.value;
    });
    this.shadowRoot.addEventListener("keydown", (ev) => {
      const el = ev.target;
      if (ev.key === "Enter" && el?.dataset?.keep && el.dataset.submit) {
        ev.preventDefault();
        this._onClick({ composedPath: () => [{ dataset: { action: el.dataset.submit } }], stopPropagation() {}, detail: 0 });
        return;
      }
      // Enter / Space on an element with the button role acts as a click, as on a <button>.
      if ((ev.key !== "Enter" && ev.key !== " ") || el?.getAttribute?.("role") !== "button") return;
      ev.preventDefault();
      el.click();
    });
    this._onKey = (ev) => {
      if (ev.key !== "Escape" || !this._dialog) return;
      ev.stopPropagation();
      this._closeDialog();
    };
  }

  static getStubConfig() {
    return {};
  }

  getCardSize() {
    return 6;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  setConfig(config) {
    if (!config) throw new Error("Invalid configuration");
    this._config = { ...config };
    this.toggleAttribute?.("hide-title", config.show_title === false);
    this.toggleAttribute?.("hide-subtitle", config.show_subtitle === false);
    this._html = "";
    this._lastDeps = null;
    this._model = null;
    this._configChanged?.();
    this._update();
  }

  // Home Assistant pushes a new hass on every state change of the whole instance: the card is only rebuilt when
  // something it shows changed (see _deps).
  set hass(hass) {
    this._hass = hass;
    const deps = this._deps();
    const prev = this._lastDeps;
    if (deps && prev && deps.length === prev.length && deps.every((d, i) => d === prev[i])) return;
    this._lastDeps = deps;
    this._update();
  }

  get hass() {
    return this._hass;
  }

  // The registries, the language, the theme, the state objects the card reads, its own data and the minute (the
  // "12 min ago" texts move on their own).
  _deps() {
    const h = this._hass;
    if (!h || !this._config) return null;
    const m = this._resolve();
    const ids = m ? this._entityIds(m) : [];
    return [h.entities, h.devices, h.areas, h.language, h.locale, h.themes?.darkMode, Math.floor(Date.now() / 6e4), ...this._extraDeps(), ...ids.map((id) => h.states[id])];
  }

  _extraDeps() {
    return [];
  }

  _modelExtra() {
    return null;
  }

  // The model is rebuilt when the registries or the set of entities change (a new entity, a device renamed), and
  // by the subclass's own extra key (_modelExtra).
  _resolve() {
    const h = this._hass;
    if (!h?.entities || !h?.devices) return null;
    const key = [h.entities, h.devices, h.areas, Object.keys(h.states).length, this._modelExtra()];
    if (this._model && this._modelKey?.every((k, i) => k === key[i])) return this._model;
    this._modelKey = key;
    this._model = this._build();
    return this._model;
  }

  // The header's status pill goes right after the title, on its row, only while the title stays whole and the
  // pill's whole label fits beside it; otherwise it takes a line of its own under the subtitle (.below), the title
  // whole on its row (cut only when it does not fit alone). There, in the banner, the subtitle keeps one line; if the
  // text still does not fit above the ground strip, the pill keeps its dot alone (.dot-only, its label in its tooltip
  // and for screen readers). Measured after each render and on each new width, whatever the language: no fixed
  // width threshold.
  _fitPill() {
    if (!this.isConnected) return;
    for (const t of this.shadowRoot?.querySelectorAll?.(".titles") || []) {
      const row = t.querySelector(".tline, .ctline");
      const pills = row ? [...row.children].filter((n) => n.matches(".chip")) : [];
      if (!pills.length || !pills[0].getBoundingClientRect) continue;
      t.classList.remove("below", "dot-only");
      const name = row.querySelector(".name");
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      const title = name && getComputedStyle(name).display !== "none" ? textWidth(name) + gap : 0;
      const need = pills.reduce((w, p) => w + p.getBoundingClientRect().width + gap, title - gap);
      if (need > t.getBoundingClientRect().width - 0.05) {
        t.classList.add("below");
        const banner = t.closest(".banner");
        if (banner) {
          const b = banner.getBoundingClientRect();
          // Each element as it shows: its box cut by its ancestors that hide their overflow (a clamped line).
          const out = [...t.querySelectorAll("*")].some((n) => {
            let { top, bottom } = n.getBoundingClientRect();
            for (let p = n.parentElement; p && p !== t; p = p.parentElement) {
              if (getComputedStyle(p).overflowY === "visible") continue;
              top = Math.max(top, p.getBoundingClientRect().top);
              bottom = Math.min(bottom, p.getBoundingClientRect().bottom);
            }
            return bottom - top > 0.5 && (top < b.top - 0.5 || bottom > b.bottom - (parseFloat(getComputedStyle(banner).getPropertyValue("--g")) || 10) + 0.5);
          });
          if (out) t.classList.add("dot-only");
        }
      }
      // A subtitle cut by its ellipsis keeps its whole text in its tooltip.
      const s = t.querySelector(".sub");
      if (s && (!s.hasAttribute("title") || s.dataset.fit)) {
        const cut = s.scrollWidth > s.clientWidth + 1;
        s.toggleAttribute("data-fit", cut);
        if (cut) s.title = s.textContent.trim();
        else s.removeAttribute("title");
      }
    }
  }

  connectedCallback() {
    // A click elsewhere on the page folds the sections back to their defaults and closes the popup.
    this._outside ??= watchOutside(
      (ev) => isOutside(this, ev),
      () => {
        if (!this._toggled?.size && !this._dialog) return;
        this._toggled = new Map();
        if (this._dialog) this._closeDialog();
        else this._update();
      },
    );
    this._outside.on();
    // A new width (or the web font loaded): the status pill is fitted again, in the next frame.
    if (typeof ResizeObserver === "function") {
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
    document.fonts?.ready?.then(() => this._fitPill());
    if (this._dialog) window.addEventListener("keydown", this._onKey);
    clearInterval(this._tick);
    this._tick = setInterval(() => {
      if (this._hass) this.hass = this._hass;
    }, 60000);
    this._onConnect?.();
    this._update();
  }

  disconnectedCallback() {
    this._pressing = this._dirty = false;
    this._resize?.disconnect();
    this._fitWidth = null;
    window.removeEventListener("pointerup", this._onPressEnd, true);
    window.removeEventListener("pointercancel", this._onPressEnd, true);
    clearInterval(this._tick);
    clearInterval(this._countdown);
    this._tick = this._countdown = null;
    this._outside?.off();
    window.removeEventListener("keydown", this._onKey);
    this._onDisconnect?.();
    // Left (another dashboard view, a conditional card hidden): back to the defaults, so that the card does not come
    // back unfolded or with its popup open.
    this._toggled = new Map();
    this._dialog = null;
  }

  _t(key, vars) {
    return t(this._hass, this._config, key, vars);
  }

  _locale() {
    return intlLocale(this._hass, this._config);
  }

  _s(id) {
    return id ? this._hass.states[id] : undefined;
  }

  // Service call whose failure Home Assistant already reports (toast): handled here so that it does not end up as
  // "Uncaught (in promise)".
  _call(domain, service, data) {
    const r = this._hass.callService(domain, service, data);
    if (r && typeof r.catch === "function") r.catch(() => {});
    return r;
  }

  // A websocket command, through hass.callWS (or the connection), resolved with null on error.
  async _ws(msg) {
    const h = this._hass;
    try {
      if (h.callWS) return await h.callWS(msg);
      if (h.connection?.sendMessagePromise) return await h.connection.sendMessagePromise(msg);
    } catch {
      return null;
    }
    return null;
  }

  _update() {
    if (!this._hass || !this._config) return;
    // Held back under a press (see the constructor): drawn once released.
    if (this._pressing) {
      this._dirty = true;
      return;
    }
    this._dirty = false;
    let html = this._render();
    if (this._dialog) {
      html = html.replace(/<ha-card(\s[^>]*)?>([\s\S]*)<\/ha-card>\s*$/, (_, attrs = "", inner) => {
        const a = attrs.includes('class="') ? attrs.replace('class="', 'class="dialog-open ') : `${attrs} class="dialog-open"`;
        return `<ha-card${a}>${inner}<style>${DIALOG_STYLE}</style>${this._dialogHtml()}</ha-card>`;
      });
    }
    if (html !== this._html) {
      const active = this.shadowRoot.activeElement;
      const field = active?.dataset?.keep ? { key: active.dataset.keep, start: active.selectionStart, end: active.selectionEnd } : null;
      const focused = this._dialog && active?.dataset?.action;
      const kept = this._dialog || this._byPointer ? null : this._focusedSpot();
      this._html = html;
      this.shadowRoot.innerHTML = html;
      this._fitPill();
      // Fields get back what was typed, and the caret when one had the focus.
      for (const el of this.shadowRoot.querySelectorAll?.("[data-keep]") || []) {
        const v = this._inputs[el.dataset.keep];
        if (v !== undefined) el.value = v;
      }
      if (field) {
        const el = this.shadowRoot.querySelector(`[data-keep="${field.key}"]`);
        el?.focus?.({ preventScroll: true });
        el?.setSelectionRange?.(field.start, field.end);
      } else if (kept) this._restoreFocus(kept);
      if (this._dialog && !field) {
        const sel = focused ? `.modal [data-action="${focused}"]` : ".modal [data-keep], .modal .primary";
        this.shadowRoot.querySelector(sel)?.focus?.({ preventScroll: true });
      }
    }
    this._syncCountdown();
    this._afterUpdate?.();
  }

  // Countdowns move every second in place (no re-render, which would restart the animations): the text of [data-end]
  // elements, and the arc of rings (data-total and data-c). The card is redrawn once a countdown ends.
  _syncCountdown() {
    const els = [...(this.shadowRoot.querySelectorAll?.("[data-end]") || [])];
    if (!els.length) {
      clearInterval(this._countdown);
      this._countdown = null;
      return;
    }
    if (this._countdown) return;
    this._countdown = setInterval(() => {
      const now = Date.now();
      let ended = false;
      for (const el of this.shadowRoot.querySelectorAll("[data-end]")) {
        const left = Number(el.dataset.end) - now;
        if (left <= 0) ended = true;
        if (el.dataset.total) {
          const offset = (Number(el.dataset.c) * (1 - clamp(left / Number(el.dataset.total), 0, 1))).toFixed(2);
          if (el.style.strokeDashoffset !== offset) el.style.strokeDashoffset = offset;
        } else {
          const text = el.dataset.fmt === "left" ? this._t("left", { time: fmtCountdown(left) }) : fmtCountdown(left);
          if (el.textContent !== text) el.textContent = text;
        }
      }
      if (ended) {
        clearInterval(this._countdown);
        this._countdown = null;
        this._lastDeps = null;
        this._update();
      }
    }, 1000);
  }

  _focusedSpot() {
    const el = this.shadowRoot.activeElement;
    if (!el?.dataset) return null;
    const key = focusKey(el);
    if (!key) return null;
    const index = this._focusables(key).indexOf(el);
    return index < 0 ? null : { key, index };
  }

  _focusables(key) {
    return [...this.shadowRoot.querySelectorAll(FOCUS_SELECTOR)].filter((n) => focusKey(n) === key);
  }

  _restoreFocus({ key, index }) {
    this._focusables(key)[index]?.focus({ preventScroll: true });
  }

  _onClick(ev) {
    const path = ev.composedPath();
    const el = path.find((n) => n.dataset && (n.dataset.entity || n.dataset.action));
    if (!this._dialog && Date.now() - (this._dialogClosedAt ?? 0) < CONFIRM_GUARD_MS) {
      ev.stopPropagation();
      return;
    }
    if (this._dialog) {
      ev.stopPropagation();
      const action = el?.dataset.action;
      if (action === "dialog_cancel" || (action === "dialog_backdrop" && path[0] === el)) return this._closeDialog();
      if (action) this._dialogAction(action, el);
      return;
    }
    if (!el) return;
    ev.stopPropagation();
    const { action, entity } = el.dataset;
    if (action === "zoom") return this._toggleZoom(ev);
    if (action === "toggle_section") {
      const key = el.dataset.section;
      this._toggled = new Map(this._toggled).set(key, !this._isCollapsed(key));
      return this._update();
    }
    if (action && this._action(action, el, ev)) return;
    if (entity) this._moreInfo(entity);
  }

  _moreInfo(entityId) {
    this.dispatchEvent(new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }));
  }

  _action() {
    return false;
  }

  _dialogAction() {}

  _dialogHtml() {
    return "";
  }

  _openDialog(d) {
    this._dialog = d;
    window.addEventListener("keydown", this._onKey);
    this._update();
    this.shadowRoot.querySelector(".modal [data-keep], .modal .primary")?.focus?.();
  }

  _closeDialog() {
    this._dialog = null;
    this._dialogClosedAt = Date.now();
    window.removeEventListener("keydown", this._onKey);
    this._update();
  }

  // The popup's frame: a message, the content and its buttons (cancel, then the main action).
  _modal(title, body, okLabel, okIcon, okDisabled = false) {
    return `<div class="backdrop" data-action="dialog_backdrop">
      <div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="msg">${esc(title)}</div>
        ${body}
        <div class="modal-actions">
          <button class="btn" data-action="dialog_cancel"><span>${esc(this._t("cancel"))}</span></button>
          <button class="btn primary" data-action="dialog_ok"${okDisabled ? " disabled" : ""}>${okIcon ? svgIcon(okIcon) : ""}<span>${esc(okLabel)}</span></button>
        </div>
      </div>
    </div>`;
  }

  _isCollapsed(key) {
    if (this._toggled?.has(key)) return this._toggled.get(key);
    return asList(this._config.collapsed ?? this.constructor.defaultCollapsed ?? []).includes(key);
  }

  _sectionTitle(key, icon, label, count = "") {
    const closed = this._isCollapsed(key);
    return `<div class="section-title toggle" role="button" tabindex="0" data-action="toggle_section" data-section="${key}" aria-expanded="${!closed}">${svgIcon(icon)}<span>${esc(
      label,
    )}</span>${count !== "" ? `<span class="count">${esc(count)}</span>` : ""}${svgIcon(ICONS.chevron_down, "chevron")}</div>`;
  }

  // A folding section: its title, and its body unless folded.
  _section(key, icon, label, count, body) {
    return `<div class="section">${this._sectionTitle(key, icon, label, count)}${this._isCollapsed(key) ? "" : body}</div>`;
  }

  // The model ready to draw, or the error card to draw instead: no registries (Home Assistant too old), or nothing to
  // show (_emptyKey(m) names the message).
  _ready() {
    const m = this._resolve();
    if (!m) return { error: this._errorCard("no_registry") };
    const empty = this._emptyKey(m);
    return empty ? { error: this._errorCard(empty) } : { m };
  }

  _emptyKey() {
    return null;
  }

  _errorCard(key) {
    return `<style>${BASE_STYLE}</style><ha-card><div class="warning">${esc(this._t(key))}</div></ha-card>`;
  }

  // Header: the tinted round icon (its tint follows `cls`), the title and subtitle, the status chip on the title's line.
  _header({ icon, cls = "accent", title, sub, chip, extra = "" }) {
    return `
      <div class="header">
        <div class="type-icon ${cls}">${extra}${svgIcon(icon)}</div>
        <div class="titles">
          <div class="ctline"><div class="name">${esc(title)}</div>${
            chip
              ? `<span class="chip ${chip.cls}${chip.entity ? " clickable" : ""}"${moreInfo(chip.entity)} title="${esc(chip.text)}" aria-label="${esc(
                  chip.text,
                )}"><span class="dot"></span><span class="chip-text">${esc(chip.text)}</span></span>`
              : ""
          }</div>
          ${sub ? `<div class="sub">${esc(sub)}</div>` : ""}
        </div>
        ${this._zoomButton()}
      </div>`;
  }

  _zoomButton() {
    return "";
  }

  _toggleZoom() {}
}

// The mini card is the full card drawn compact: its detail button (top right, `zoom: false` removes it) switches it
// to the full card's content and back, and a click anywhere else on the page brings the compact view back.
const withMini = (Full) =>
  class extends Full {
    constructor() {
      super();
      this._unzoom = watchOutside(
        (ev) => isOutside(this, ev),
        () => {
          if (this._zoomed && !this._dialog) this._setZoom(false);
        },
      );
    }

    connectedCallback() {
      super.connectedCallback();
      this._unzoom.on();
    }

    disconnectedCallback() {
      super.disconnectedCallback();
      this._unzoom.off();
      // Back to the compact view once off the screen (see the full card).
      this._zoomed = false;
    }

    getCardSize() {
      return this._zoomed ? super.getCardSize() : 3;
    }

    getGridOptions() {
      return { ...(this._zoomed ? super.getGridOptions() : { columns: 6, min_columns: 6 }), rows: "auto" };
    }

    _zoomButton() {
      if (this._config.zoom === false) return "";
      const z = this._zoomed;
      const label = esc(this._t(z ? "zoom_out" : "zoom_in"));
      return `<button class="zoom" data-action="zoom" title="${label}" aria-label="${label}">${svgIcon(z ? ICONS.collapse : ICONS.expand)}</button>`;
    }

    _setZoom(on) {
      this._zoomed = on;
      this._update();
      this.dispatchEvent(new CustomEvent("iron-resize", { bubbles: true, composed: true }));
    }

    _toggleZoom(ev) {
      this._setZoom(!this._zoomed);
      if (ev.detail === 0) this.shadowRoot.querySelector(".zoom")?.focus({ preventScroll: true });
    }

    _render() {
      return this._zoomed ? super._render() : this._renderMini();
    }
  };

// ---------------------------------------------------------------------------
// Visual editors (ha-form)
// ---------------------------------------------------------------------------

const LANGUAGES = [
  ["en", "English"],
  ["fr", "Français"],
  ["de", "Deutsch"],
  ["es", "Español"],
  ["sr", "Српски"],
  ["sr-Latn", "Srpski (latinica)"],
  ["it", "Italiano"],
  ["nl", "Nederlands"],
  ["pt", "Português (Portugal)"],
  ["pl", "Polski"],
  ["ro", "Română"],
  ["da", "Dansk"],
  ["sv", "Svenska"],
  ["bg", "Български"],
  ["ru", "Русский"],
  ["uk", "Українська"],
  ["hu", "Magyar"],
  ["sk", "Slovenčina"],
  ["cs", "Čeština"],
  ["sl", "Slovenščina"],
  ["lv", "Latviešu"],
  ["el", "Ελληνικά"],
];

// An editor is a ha-form: `fields` (the card's options), `toggles` ([name, default] booleans), `defaults` (options
// left out of the YAML when at their default), `sections` (the foldable sections, for `collapsed`). Options written
// in YAML that the form does not show are kept.
class EditorBase extends HTMLElement {
  static get toggles() {
    return [];
  }

  static get defaults() {
    return {};
  }

  static get sections() {
    return [];
  }

  setConfig(config) {
    this._config = { ...config };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  _fields() {
    return [];
  }

  _schemaKey() {
    return "";
  }

  _schema() {
    const tr = (k) => t(this._hass, this._config, k);
    const toggles = this.constructor.toggles;
    const sections = this.constructor.sections;
    return [
      { name: "title", selector: { text: {} } },
      ...this._fields(),
      ...(toggles.length ? [{ type: "grid", name: "", schema: toggles.map(([name]) => ({ name, selector: { boolean: {} } })) }] : []),
      ...(sections.length ? [{ name: "collapsed", selector: { select: { multiple: true, mode: "list", options: sections.map((value) => ({ value, label: tr(value) })) } } }] : []),
      { name: "language", selector: { select: { mode: "dropdown", options: [{ value: "", label: tr("lang_auto") }, ...LANGUAGES.map(([value, label]) => ({ value, label }))] } } },
    ];
  }

  _render() {
    if (!this._hass || !this._config) return;
    const toggles = this.constructor.toggles;
    const defaults = { ...Object.fromEntries(toggles), ...this.constructor.defaults };
    if (!this._form) {
      this._form = document.createElement("ha-form");
      this._form.addEventListener("value-changed", (ev) => {
        ev.stopPropagation();
        const config = { ...ev.detail.value };
        for (const [k, v] of Object.entries(config)) {
          // Keep the YAML minimal: no empty values, no options left at their default.
          if (v === "" || v === undefined || v === null || (Array.isArray(v) && !v.length) || (k in defaults && JSON.stringify(v) === JSON.stringify(defaults[k]))) delete config[k];
        }
        this._config = config;
        this.dispatchEvent(new CustomEvent("config-changed", { detail: { config }, bubbles: true, composed: true }));
      });
      this.appendChild(this._form);
    }
    this._form.hass = this._hass;
    if (this._formConfig !== this._config) {
      this._formConfig = this._config;
      this._form.data = { ...defaults, ...this._config };
    }
    // The schema follows the language and, for a card whose fields depend on the configuration, its _schemaKey(). It
    // carries translated option labels: it is set again when they change too, e.g. once the language's translations
    // have loaded after a first render in English, with new label functions so that the field names are translated
    // again as well.
    const schema = this._schema();
    const key = JSON.stringify([lang(this._hass, this._config), this._schemaKey(), schema]);
    if (this._schemaLang !== key) {
      this._schemaLang = key;
      // A field's label is its `<name>_field` text when the card also uses `<name>` for something else (a section).
      this._form.computeLabel = (s) => t(this._hass, this._config, STRINGS.en[`${s.name}_field`] ? `${s.name}_field` : s.name);
      this._form.computeHelper = (s) => (STRINGS.en[`${s.name}_helper`] ? t(this._hass, this._config, `${s.name}_helper`) : undefined);
      this._form.schema = schema;
    }
  }
}

// ---------------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------------

const define = (name, cls) => {
  if (!customElements.get(name)) pickerDefine(name, cls);
};

const register = (cards, url) => {
  for (const [name, cls] of cards) define(name, cls);
  localCards = localCards || [];
  for (const [type, , card] of cards) {
    if (card && !localCards.some((c) => c.type === type)) localCards.push({ type, ...card, preview: true, documentationURL: url });
  }
};

// ---------------------------------------------------------------------------
// Discovery
// ---------------------------------------------------------------------------

// A size in bytes from a value and its unit (the integration's sensors are in GiB; any data size is read).
const UNIT_BYTES = { b: 1, kb: 1e3, mb: 1e6, gb: 1e9, tb: 1e12, kib: 1024, mib: 1024 ** 2, gib: 1024 ** 3, tib: 1024 ** 4 };
const toBytes = (v, unit) => {
  const n = parseFloat(String(v ?? "").replace(",", "."));
  if (!Number.isFinite(n)) return null;
  const m = /([kmgt]?i?b)\b/i.exec(unit || "");
  return n * (UNIT_BYTES[(m?.[1] || "gib").toLowerCase()] ?? 1);
};

// The parts of a server among the registry entries of its device: by translation key first, else by name.
const findParts = (hass, list) => {
  const parts = {};
  for (const [part, key] of Object.entries(PART_KEYS)) {
    const sensors = list.filter((e) => domainOf(e.entity_id) === "sensor");
    parts[part] = (sensors.find((e) => e.translation_key === key) || sensors.find((e) => !e.translation_key && PART_NAMES[part].test(keyText(e, hass))))?.entity_id;
  }
  parts.update = list.find((e) => domainOf(e.entity_id) === "update")?.entity_id;
  return parts;
};

// The devices of the Immich integration, one per server: the integration adds an entry (and a device) per user
// account, so two accounts on the same server share its address and only the first device is kept.
const imServerDevices = (hass, devices = byDevice(hass)) => {
  const out = [];
  const seen = new Set();
  const addresses = new Set();
  for (const e of Object.values(hass.entities || {})) {
    if (e.platform !== PLATFORM || !e.device_id || seen.has(e.device_id)) continue;
    seen.add(e.device_id);
    const d = hass.devices?.[e.device_id];
    const address = String(d?.configuration_url || "").replace(/\/+$/, "").toLowerCase();
    if (address && addresses.has(address)) continue;
    if (address) addresses.add(address);
    out.push({ device_id: e.device_id, d, list: (devices.get(e.device_id) || []).filter((x) => x.platform === PLATFORM) });
  }
  return out;
};

// The Immich servers: one per device of the integration, in the order of the registry, and the one `server` names
// (its device name or id) first. `entities` (a map of part → entity id) replaces or completes what was found, and
// makes a server of its own when no device is found.
const _cache = new WeakMap();
const resolve = (hass, config) => {
  const key = JSON.stringify([config.server || "", config.entities || {}]);
  // The cache follows both registries: a renamed device or a new address is seen at once.
  let slot = _cache.get(hass.entities);
  if (!slot || slot.devices !== hass.devices) {
    slot = { devices: hass.devices, map: new Map() };
    _cache.set(hass.entities, slot);
  }
  const cached = slot.map.get(key);
  if (cached) return cached;
  const devices = byDevice(hass);
  const servers = [];
  for (const { device_id, d, list } of imServerDevices(hass, devices)) {
    servers.push({ id: device_id, name: devName(d) || "Immich", url: d?.configuration_url || "", version: d?.sw_version || "", parts: findParts(hass, list) });
  }
  const want = String(config.server || "").toLowerCase();
  let picked = want ? servers.find((s) => s.id === config.server || s.name.toLowerCase() === want) : servers[0];
  const own = Object.fromEntries(Object.entries(config.entities || {}).filter(([k, v]) => (k in PART_KEYS || k === "update") && typeof v === "string" && v));
  if (Object.keys(own).length) picked = { id: picked?.id || "custom", name: picked?.name || "Immich", url: picked?.url || "", version: picked?.version || "", parts: { ...(picked?.parts || {}), ...own } };
  const out = picked || null;
  slot.map.set(key, out);
  return out;
};

const num = (s) => {
  const n = parseFloat(s?.state);
  return valid(s) && Number.isFinite(n) ? n : null;
};
const bytes = (s) => (valid(s) ? toBytes(s.state, s.attributes?.unit_of_measurement) : null);

// The server now: counts, disk, version and status. Status: offline (no sensor answers), full (disk use at the
// critical level), high (at the warning level), update (a new version waits), ok.
const serverState = (hass, srv, { warning = DISK_WARNING, critical: crit = DISK_CRITICAL } = {}) => {
  const critical = Math.max(crit, warning);
  const st = (part) => (srv.parts[part] ? hass.states[srv.parts[part]] : undefined);
  const photos = num(st("photos"));
  const videos = num(st("videos"));
  let size = bytes(st("size"));
  let avail = bytes(st("avail"));
  let used = bytes(st("used"));
  if (used === null && size !== null && avail !== null) used = Math.max(0, size - avail);
  if (avail === null && size !== null && used !== null) avail = Math.max(0, size - used);
  if (size === null && used !== null && avail !== null) size = used + avail;
  let usage = num(st("usage"));
  if (usage === null && size && used !== null) usage = (used / size) * 100;
  const byPhotos = bytes(st("by_photos"));
  const byVideos = bytes(st("by_videos"));
  const up = srv.parts.update ? hass.states[srv.parts.update] : undefined;
  const update = up?.state === "on";
  const installed = up?.attributes?.installed_version || srv.version || "";
  const latest = up?.attributes?.latest_version || "";
  const installing = !!up?.attributes?.in_progress;
  const canInstall = !!up && ((Number(up.attributes?.supported_features) || 0) & UPDATE_INSTALL) !== 0;
  const answered = Object.keys(PART_KEYS).some((p) => valid(st(p)));
  const status = !answered ? "offline" : usage !== null && usage >= critical ? "full" : usage !== null && usage >= warning ? "high" : update ? "update" : "ok";
  return { status, photos, videos, size, avail, used, usage, byPhotos, byVideos, update, installed, latest, installing, canInstall, releaseUrl: up?.attributes?.release_url || "" };
};

const SIZE_UNITS = ["B", "KiB", "MiB", "GiB", "TiB", "PiB"];
const fmtSize = (bytes, locale) => {
  let i = 0;
  let v = bytes;
  while (v >= 1024 && i < SIZE_UNITS.length - 1) {
    v /= 1024;
    i++;
  }
  const digits = i === 0 || v >= 100 ? 0 : v >= 10 ? 1 : 2;
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(v)} ${SIZE_UNITS[i]}`;
};
const fmtCount = (n, locale) => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(n);
const CLS = { offline: "crit", full: "crit", high: "warn", update: "active", ok: "ok" };

// ---------------------------------------------------------------------------
// Styles
// ---------------------------------------------------------------------------

// The illustration of the hero: three prints fanned out, the top one with Immich's flower, and a badge with the
// status. Colors come from the theme so that it reads in light and dark modes.
const art = (status) => {
  const badge =
    {
      offline: '<circle cx="100" cy="82" r="11" fill="var(--im-crit)"/><path d="M100 76 v7 M100 87 v.5" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
      full: '<circle cx="100" cy="82" r="11" fill="var(--im-crit)"/><path d="M100 76 v7 M100 87 v.5" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
      high: '<circle cx="100" cy="82" r="11" fill="var(--im-warn)"/><path d="M100 76 v7 M100 87 v.5" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
      update: '<circle cx="100" cy="82" r="11" fill="var(--im-active)"/><path d="M100 87 v-10 M95.5 81.5 l4.5 -4.5 l4.5 4.5" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
      ok: '<circle cx="100" cy="82" r="11" fill="var(--im-ok)"/><path d="M95 82 l3.5 3.5 l6.5 -7" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    }[status] || "";
  const print = (rot, x, y, inner) =>
    `<g transform="rotate(${rot} ${x + 26} ${y + 30})"><rect x="${x}" y="${y}" width="52" height="60" rx="3" fill="var(--im-paper)" stroke="var(--im-paper-line)" stroke-width="1.5"/>${inner}</g>`;
  const off = status === "offline" ? ' class="off"' : "";
  return `<svg viewBox="0 0 120 100" aria-hidden="true"><g${off}>
    ${print(-14, 14, 22, '<rect x="19" y="27" width="42" height="38" rx="1.5" fill="color-mix(in srgb, var(--im-ok) 35%, var(--im-paper))"/><path d="M19 65 L32 48 L40 56 L47 50 L61 65Z" fill="var(--im-ok)"/>')}
    ${print(10, 52, 20, '<rect x="57" y="25" width="42" height="38" rx="1.5" fill="color-mix(in srgb, var(--im-active) 30%, var(--im-paper))"/><path d="M72 37 L82 44 L72 51Z" fill="var(--im-active)"/>')}
    ${print(-2, 32, 14, `<rect x="37" y="19" width="42" height="38" rx="1.5" fill="var(--im-photo-bg)"/>${imFlower(46, 26, 1)}`)}
    </g>${badge}</svg>`;
};

const IMMICH_STYLE = `
  :host { --im-paper: var(--card-background-color, #fff); --im-paper-line: color-mix(in srgb, var(--primary-text-color) 22%, transparent);
          --im-photo-bg: color-mix(in srgb, var(--primary-text-color) 6%, var(--card-background-color, #fff)); }
  svg .off { filter: grayscale(1); opacity: .6; }
  .big b { letter-spacing: -.01em; }
  /* The disk bar: photos, videos and the rest of the used space, then the free space. */
  .bar { position: relative; display: flex; height: 10px; border-radius: 5px; overflow: hidden; background: color-mix(in srgb, var(--primary-text-color) 10%, transparent); }
  .bar > i { display: block; height: 100%; }
  .bar .seg-photos { background: var(--im-accent); } .bar .seg-videos { background: color-mix(in srgb, var(--im-accent) 55%, #fff); }
  .bar .seg-used { background: var(--c, var(--im-accent)); }
  .bar .seg-other { background: color-mix(in srgb, var(--primary-text-color) 30%, transparent); }
  .legend { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 8px; font-size: 12px; color: var(--secondary-text-color); }
  .legend span { display: inline-flex; align-items: center; gap: 5px; white-space: nowrap; }
  .legend .sw { width: 8px; height: 8px; border-radius: 2px; flex: none; }
  .legend b { font-weight: 500; color: var(--primary-text-color); font-variant-numeric: tabular-nums; }
  .row .btn { flex: none; }
  a.btn { text-decoration: none; }
  .mini-art { flex: none; width: 84px; }
  .mini-art svg { width: 84px; height: auto; display: block; }
  .mini .line .num { flex: none; margin-left: auto; }
  .mini .bar { height: 6px; margin-top: 2px; }
  .btn .icon.turn { animation: im-spin 1.2s linear infinite; }
  @keyframes im-spin { to { transform: rotate(360deg); } }
  @container (max-width: 300px) {
    .hero-art { width: 64px; }
    .big { flex-wrap: wrap; row-gap: 2px; }
    .big b { font-size: 24px; }
    .big span { white-space: normal; flex-basis: 100%; }
    .row { gap: 8px; }
    .row .btn span { display: none; }
    .row .btn { width: 36px; height: 36px; padding: 0; border-radius: 50%; }
  }
  @container (max-width: 200px) {
    .hero-art, .mini-art { display: none; }
  }
`;

// ---------------------------------------------------------------------------
// Illustrated header
// ---------------------------------------------------------------------------

// The banner: the title on the left, over the wall of a living room; on the right (a 200 × 80 picture drawn to the
// right edge, its empty left part cropped on a narrow card) a gallery wall — a big frame whose picture changes like a
// slideshow (a mountain, the sea, a flower), a portrait and a video — and the Immich server standing on the floor,
// its four petals on the front and its disk gauge at the bottom. Its state: online (the slideshow runs, a green
// light), update (a blue arrow over the server), high or full disk (an amber or red mark, the gauge in that color),
// offline (the frames grey and still, a red light blinking). A 10 px floor strip runs edge to edge under it.

// Night picture: forced by illustration_theme, else Home Assistant's dark mode alone.
const imIsNight = (hass, config) => {
  const theme = config?.illustration_theme;
  if (theme === "night") return true;
  if (theme === "day") return false;
  return !!hass?.themes?.darkMode;
};

// The four petals of Immich's mark (24 × 24), each in its own color.
const IM_PETALS = [
  ["M12,2.2C13.9,2.2 15.3,3.8 15.3,5.6C15.3,7.3 14.3,9 12,11.2C9.7,9 8.7,7.3 8.7,5.6C8.7,3.8 10.1,2.2 12,2.2Z", "#fa2921"],
  ["M21.8,12C21.8,13.9 20.2,15.3 18.4,15.3C16.7,15.3 15,14.3 12.8,12C15,9.7 16.7,8.7 18.4,8.7C20.2,8.7 21.8,10.1 21.8,12Z", "#ffb400"],
  ["M12,21.8C10.1,21.8 8.7,20.2 8.7,18.4C8.7,16.7 9.7,15 12,12.8C14.3,15 15.3,16.7 15.3,18.4C15.3,20.2 13.9,21.8 12,21.8Z", "#18c249"],
  ["M2.2,12C2.2,10.1 3.8,8.7 5.6,8.7C7.3,8.7 9,9.7 11.2,12C9,14.3 7.3,15.3 5.6,15.3C3.8,15.3 2.2,13.9 2.2,12Z", "#1e83f7"],
];
const imFlower = (x, y, scale, cls = "") =>
  `<g class="im-flower ${cls}" transform="translate(${x} ${y}) scale(${scale})">${IM_PETALS.map(([d, c]) => `<path d="${d}" fill="${c}"/>`).join("")}</g>`;

// `state`: ok, update, high, full or offline; `usage` (0..100 or null) fills the gauge; `uid` keeps each card's ids
// apart on a page with several cards.
const imSceneSvg = (state, usage, uid) => {
  const slides = [
    // a mountain under the sun
    '<rect x="105" y="11" width="42" height="32" fill="#bfe3f7"/><circle cx="138" cy="18" r="3.4" fill="#ffc940"/><path d="M105 43 L119 24 L127 33 L133 27 L147 43Z" fill="#5c9e6e"/><path d="M119 24 L123 29.5 L116 28Z" fill="#fff"/>',
    // the sea at sunset
    '<rect x="105" y="11" width="42" height="32" fill="#ffd3a8"/><circle cx="126" cy="31" r="6" fill="#ff8a5b"/><rect x="105" y="31" width="42" height="12" fill="#4a90c8"/><path d="M109 35h8M122 38h10M136 35h7" stroke="#cfe6f7" stroke-width="1" stroke-linecap="round"/>',
    // a flower: Immich's own
    `<rect x="105" y="11" width="42" height="32" fill="#f3eee6"/>${imFlower(117, 17, 0.75)}`,
  ]
    .map((s, i) => `<g class="im-slide" style="animation-delay:-${(i * 1.2).toFixed(1)}s">${s}</g>`)
    .join("");
  const pct = usage === null || usage === undefined ? 0 : Math.max(0, Math.min(100, usage));
  const gauge = (24 * pct) / 100;
  const mark = (cls, x, y) => `<g class="im-mark ${cls}" transform="translate(${x} ${y})"><circle r="6.5"/><path class="im-mark-line" d="M0 -3.2v3.6M0 2.8v.3"/></g>`;
  const badge =
    {
      update: '<g class="im-mark active im-bob" transform="translate(184 53)"><circle r="6.5"/><path class="im-mark-line" d="M0 3V-3M-2.6 -.4L0 -3L2.6 -.4"/></g>',
      high: mark("warn", 184, 53),
      full: mark("crit", 184, 53),
      offline: mark("crit blink", 184, 53),
    }[state] || "";
  return `<svg class="im-scene ${state}" viewBox="0 0 200 80" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">
    <defs><clipPath id="im-pic-${uid}"><rect x="105" y="11" width="42" height="32"/></clipPath></defs>
    <path class="im-lamp-light" d="M118 5 L134 5 L150 46 L102 46Z"/>
    <rect class="im-lamp" x="118" y="3" width="16" height="3" rx="1.5"/>
    <rect class="im-frame" x="102" y="8" width="48" height="38" rx="1.5"/>
    <g class="im-pics" clip-path="url(#im-pic-${uid})">${slides}</g>
    <rect class="im-frame" x="156" y="12" width="18" height="22" rx="1.2"/>
    <g class="im-pics"><rect x="158" y="14" width="14" height="18" fill="#d9c7f2"/><circle cx="165" cy="20.5" r="3" fill="#8a6fc4"/><path d="M159 32 a6 5.5 0 0 1 12 0Z" fill="#8a6fc4"/></g>
    <rect class="im-frame" x="178" y="32" width="18" height="14" rx="1.2"/>
    <g class="im-pics"><rect x="180" y="34" width="14" height="10" fill="#3d4a5c"/><path d="M185.5 36.5 L190 39 L185.5 41.5Z" fill="#fff"/></g>
    <rect class="im-server" x="150" y="52" width="34" height="28" rx="3"/>
    <rect class="im-face" x="153" y="55" width="28" height="17" rx="2"/>
    ${imFlower(161, 56.5, 0.5, "im-logo")}
    <circle class="im-led" cx="178" cy="58" r="1.3"/>
    <rect class="im-gauge-track" x="155" y="75" width="24" height="2.4" rx="1.2"/><rect class="im-gauge ${state}" x="155" y="75" width="${gauge.toFixed(1)}" height="2.4" rx="1.2"/>
    ${badge}
  </svg>`;
};

const IM_BANNER_STYLE = `
  .banner { position: relative; overflow: hidden; height: 90px; --g: 10px; --sw: min(200px, max(104px, 42%));
            background: #efe9e1; color: #2a2118; }
  .banner.night { background: #262430; color: #fff; }
  .im-scene { position: absolute; right: 0; bottom: var(--g); height: calc(100% - var(--g)); width: var(--sw); }
  .im-ground { position: absolute; left: 0; right: 0; bottom: 0; height: var(--g); background: #b08a64; box-shadow: inset 0 2px 0 #c49d77; }
  .night .im-ground { background: #4a3a2c; box-shadow: inset 0 2px 0 #5a4837; }
  .htext { position: absolute; z-index: 1; left: 12px; top: 0; bottom: var(--g); right: calc(var(--sw) + 4px); display: flex; align-items: center; gap: 10px; min-width: 0; }
  .htext .titles { flex: 1 1 0; align-self: stretch; min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr);
                   align-content: center; row-gap: 2px; }
  /* The status pill right after the title, its whole label on one line, while the title stays whole beside it
     (measured by the card, see _fitPill); otherwise on its own line under a one-line subtitle, and with its dot alone
     when even that does not fit the header. */
  .tline { display: flex; align-items: center; gap: 8px; min-width: 0; }
  .tline > .name { flex: 0 1 auto; min-width: 0; }
  .tline > .chip { flex: none; max-width: none; }
  .tline > .chip .chip-text { white-space: nowrap; overflow: visible; }
  .htext .titles.below { display: grid; grid-template-columns: minmax(0, 1fr); align-content: center; }
  .htext .titles.below > .tline { display: contents; }
  .htext .titles.below > .tline > .chip { order: 3; justify-self: start; align-self: start; margin-top: 3px; }
  .htext .titles.below > .sub { order: 2; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .htext .titles.dot-only > .tline { display: flex; }
  .htext .titles.dot-only > .tline > .chip { order: 0; margin-top: 0; align-self: center; padding: 4px; }
  .htext .titles.dot-only > .tline > .chip .chip-text { display: none; }
  .banner .chip { margin: 0; padding: 1px 8px; border-radius: 12px; font-size: 11px; font-weight: 500; line-height: 16px;
                  background: color-mix(in srgb, var(--c) 18%, rgba(255,255,255,.78)); color: color-mix(in srgb, var(--c) 45%, #2a2118); }
  .banner.night .chip { background: color-mix(in srgb, var(--c) 30%, rgba(20,16,30,.55)); color: color-mix(in srgb, var(--c) 35%, #ffffff); }
  .banner .chip .dot { width: 7px; height: 7px; }
  @container im-card (max-width: 200px) { .banner .chip { padding: 4px; } .banner .chip .chip-text { display: none; } }
  .htext .name { font-size: 16px; font-weight: 500; }
  .htext .sub { font-size: 13px; color: #6b5a48; }
  .night .htext .sub { color: rgba(255,255,255,.78); }
  .banner .type-icon { background: rgba(255,255,255,.62); box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--im-tint) 22%, transparent); }
  .banner .type-icon .icon { fill: color-mix(in srgb, var(--im-tint) 82%, #2a2118); }
  .banner.night .type-icon { background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.14); }
  .banner.night .type-icon .icon { fill: color-mix(in srgb, var(--im-tint) 72%, #fff); }
  .banner .zoom { position: absolute; z-index: 2; top: 5px; right: 5px; margin: 0; width: 24px; height: 24px; color: #5a4837; background: rgba(255,255,255,.55);
                  box-shadow: inset 0 0 0 1px rgba(255,255,255,.7); -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px); }
  .banner .zoom:hover { background: rgba(255,255,255,.75); color: #5a4837; }
  .banner.night .zoom { color: #fff; background: rgba(255,255,255,.12); box-shadow: inset 0 0 0 1px rgba(255,255,255,.2); }
  .banner.night .zoom:hover { background: rgba(255,255,255,.22); color: #fff; }
  .im-frame { fill: #fff; stroke: #8a6a4a; stroke-width: 1.4; }
  .night .im-frame { fill: #3a3440; stroke: #6d5a46; }
  .im-lamp { fill: #6d5a46; } .im-lamp-light { fill: #fff6cf; opacity: 0; }
  .night .im-lamp-light { opacity: .16; }
  .night .im-pics { filter: brightness(.82); }
  .offline .im-pics { filter: grayscale(1) brightness(.85); }
  .im-slide { opacity: 0; animation: im-slide 3.6s linear infinite; } .im-slide:first-child { opacity: 1; }
  .offline .im-slide { animation: none; } .offline .im-slide:first-child { opacity: 1; }
  .im-server { fill: #2f3440; } .night .im-server { fill: #1f232b; stroke: #3c4558; stroke-width: .8; }
  .im-face { fill: #f4f5f7; } .night .im-face { fill: #2c313b; }
  .offline .im-logo { filter: grayscale(1); opacity: .5; }
  .im-led { fill: #43c463; animation: im-blink 1.2s steps(2) infinite; } .offline .im-led { fill: var(--im-crit); }
  .im-gauge-track { fill: #4a505c; } .im-gauge { fill: var(--im-ok); }
  .im-gauge.high { fill: var(--im-warn); } .im-gauge.full, .im-gauge.offline { fill: var(--im-crit); }
  .im-mark circle { fill: var(--c); }
  .im-mark-line { fill: none; stroke: #fff; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
  .im-mark.blink { animation: im-blink 1.2s steps(2) infinite; }
  .im-bob { animation: im-bob 1.2s ease-in-out infinite; }
  @keyframes im-slide { 0%, 30% { opacity: 1; } 33.4%, 96.6% { opacity: 0; } 100% { opacity: 1; } }
  @keyframes im-blink { 50% { opacity: .25; } }
  @keyframes im-bob { 50% { transform: translate(184px, 51px); } }
  /* Still: the first picture of the slideshow stays. */
  @media (prefers-reduced-motion: reduce) { .im-slide:first-child { opacity: 1; } }
  /* Too narrow for the picture beside the title and the status pill: the wall alone stays. */
  @container (max-width: 260px) { .im-scene { display: none; } .htext { right: 36px; } }
`;

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------

let imUid = 0;
// Only web addresses become links: an http(s) URL from the configuration, the device or the update entity.
const imSafeUrl = (u) => (/^https?:\/\//i.test(String(u || "")) ? String(u) : "");

class ImmichCard extends CardBase {
  static getConfigElement() {
    return document.createElement("immich-card-editor");
  }

  getCardSize() {
    return 5;
  }

  _build() {
    return resolve(this._hass, this._config);
  }

  _entityIds(m) {
    return Object.values(m.parts).filter(Boolean);
  }

  _emptyKey(m) {
    return m ? null : "no_data";
  }

  // The model may be null (no server): the base card names the message.
  _ready() {
    if (!this._hass?.entities || !this._hass?.devices) return { error: this._errorCard("no_registry") };
    const m = this._resolve();
    return m ? { m } : { error: this._errorCard("no_data") };
  }

  _resolve() {
    const h = this._hass;
    if (!h?.entities || !h?.devices) return null;
    return super._resolve();
  }

  _now(m) {
    const c = this._config;
    return serverState(this._hass, m, { warning: Number(c.disk_warning) || DISK_WARNING, critical: Number(c.disk_critical) || DISK_CRITICAL });
  }

  _size(b) {
    return b === null || b === undefined ? "–" : fmtSize(b, this._locale());
  }

  _count(n) {
    return n === null || n === undefined ? "–" : fmtCount(n, this._locale());
  }

  _pct(v) {
    return new Intl.NumberFormat(this._locale(), { style: "percent", maximumFractionDigits: 0 }).format(v / 100);
  }

  _statusText(s) {
    if (s.status === "update") return this._t("update_to", { version: s.latest });
    return this._t(`st_${s.status}`);
  }

  // The subtitle: how many photos and videos, and the version (or nothing while offline).
  _sub(s) {
    if (s.status === "offline") return this._t("unreachable");
    const total = (s.photos || 0) + (s.videos || 0);
    return [s.photos !== null || s.videos !== null ? this._t("n_items", { n: this._count(total) }) : "", s.installed].filter(Boolean).join(" · ");
  }

  // The illustrated banner (`illustration: false`: the classic header, with the status chip). The round icon opens the
  // Immich web interface (`url`, else the device's configuration URL), the pill the entity it is about.
  _head(m, s, sub) {
    const c = this._config;
    const title = c.title || m.name || "Immich";
    const cls = CLS[s.status];
    const chipEntity = s.status === "update" ? m.parts.update : s.status === "high" || s.status === "full" ? m.parts.usage || m.parts.avail : m.parts.photos;
    const chip = { cls, text: this._statusText(s), entity: chipEntity };
    const url = imSafeUrl(c.url || m.url);
    const iconAttrs = url ? ` role="button" tabindex="0" data-action="open" title="${esc(this._t("open_web"))}" aria-label="${esc(this._t("open_web"))}"` : "";
    if (c.illustration === false) {
      const head = this._header({ icon: ICONS.immich, cls, title, sub, chip });
      return url ? head.replace('<div class="type-icon', `<div${iconAttrs} class="clickable type-icon`) : head;
    }
    this._uid ??= ++imUid;
    const pill = `<span class="chip ${cls}${chip.entity ? " clickable" : ""}"${moreInfo(chip.entity)} title="${esc(chip.text)}" aria-label="${esc(chip.text)}"><span class="dot"></span><span class="chip-text">${esc(chip.text)}</span></span>`;
    return `<div class="banner${imIsNight(this._hass, c) ? " night" : ""}">${imSceneSvg(s.status, s.usage, this._uid)}<div class="im-ground" aria-hidden="true"></div>
      <div class="htext"><div class="type-icon ${cls}${url ? " clickable" : ""}"${iconAttrs}>${svgIcon(ICONS.immich)}</div>
        <div class="titles"><div class="tline"><div class="name">${esc(title)}</div>${pill}</div>${sub ? `<div class="sub">${esc(sub)}</div>` : ""}</div></div>${this._zoomButton()}</div>`;
  }

  _bannerStyle() {
    return this._config.illustration === false ? "" : IM_BANNER_STYLE;
  }

  _diskCls(s) {
    return s.status === "full" || s.status === "high" ? CLS[s.status] : "accent";
  }

  // The disk line: "3.3 TiB of 7 TiB used · 47 %".
  _diskText(s) {
    if (s.used === null && s.usage === null) return this._t("disk_unknown");
    const parts = [];
    if (s.used !== null && s.size !== null) parts.push(this._t("used_of", { used: this._size(s.used), size: this._size(s.size) }));
    if (s.usage !== null) parts.push(this._pct(s.usage));
    return parts.join(" · ");
  }

  _hero(m, s) {
    const line = (cls, icon, text, entity) => `<div class="line ${cls}${entity ? " clickable" : ""}"${moreInfo(entity)}>${svgIcon(icon)}<span>${esc(text)}</span></div>`;
    const total = s.photos === null && s.videos === null ? null : (s.photos || 0) + (s.videos || 0);
    const big =
      s.status === "offline"
        ? `<div class="big crit">${svgIcon(ICONS.offline)}<b>${esc(this._t("st_offline"))}</b></div>`
        : `<div class="big ok">${svgIcon(ICONS.photos)}<b>${esc(this._count(total))}</b><span>${esc(this._t("memories"))}</span></div>`;
    const lines = [
      line("", ICONS.photo, this._t("n_photos", { n: this._count(s.photos) }), m.parts.photos),
      line("", ICONS.video, this._t("n_videos", { n: this._count(s.videos) }), m.parts.videos),
      line(this._diskCls(s) === "accent" ? "" : this._diskCls(s), ICONS.disk, this._diskText(s), m.parts.usage || m.parts.used),
    ];
    if (s.update) lines.push(line("active", ICONS.upgrade, this._t("update_to", { version: s.latest }), m.parts.update));
    return `<div class="hero"><div class="hero-art">${art(s.status)}</div><div class="hero-body">${big}${lines.join("")}</div></div>`;
  }

  // The disk: one bar (photos, videos and the rest when the integration gives them, else the used space), its legend.
  _storage(m, s) {
    if (s.size === null && s.usage === null) return `<div class="empty">${esc(this._t("disk_unknown"))}</div>`;
    const size = s.size || 0;
    const w = (b) => (size ? clamp((b / size) * 100, 0, 100) : 0);
    let segs;
    const legend = [];
    const sw = (color) => `<i class="sw" style="background:${color}"></i>`;
    if (size && s.used !== null && (s.byPhotos !== null || s.byVideos !== null)) {
      const other = Math.max(0, s.used - (s.byPhotos || 0) - (s.byVideos || 0));
      segs = `<i class="seg-photos" style="width:${w(s.byPhotos || 0).toFixed(2)}%"></i><i class="seg-videos" style="width:${w(s.byVideos || 0).toFixed(2)}%"></i><i class="seg-other" style="width:${w(other).toFixed(2)}%"></i>`;
      if (s.byPhotos !== null) legend.push(`<span>${sw("var(--im-accent)")}${esc(this._t("photos"))} <b>${esc(this._size(s.byPhotos))}</b></span>`);
      if (s.byVideos !== null) legend.push(`<span>${sw("color-mix(in srgb, var(--im-accent) 55%, #fff)")}${esc(this._t("videos"))} <b>${esc(this._size(s.byVideos))}</b></span>`);
      legend.push(`<span>${sw("color-mix(in srgb, var(--primary-text-color) 30%, transparent)")}${esc(this._t("other"))} <b>${esc(this._size(other))}</b></span>`);
    } else {
      const pct = s.usage !== null ? s.usage : w(s.used || 0);
      segs = `<i class="seg-used ${this._diskCls(s)}" style="width:${clamp(pct, 0, 100).toFixed(2)}%"></i>`;
      if (s.used !== null) legend.push(`<span>${sw("var(--c, var(--im-accent))")}${esc(this._t("used"))} <b>${esc(this._size(s.used))}</b></span>`);
    }
    if (s.avail !== null) legend.push(`<span>${sw("color-mix(in srgb, var(--primary-text-color) 10%, transparent)")}${esc(this._t("free"))} <b>${esc(this._size(s.avail))}</b></span>`);
    const target = m.parts.usage || m.parts.used || m.parts.size;
    return `<div class="${this._diskCls(s)}"><div class="bar clickable"${moreInfo(target)} role="img" aria-label="${esc(this._diskText(s))}">${segs}</div><div class="legend">${legend.join("")}</div></div>`;
  }

  // The server: its version, up to date or with the update waiting, and what can be done about it.
  _server(m, s) {
    const c = this._config;
    let btn = "";
    if (s.update && c.show_update !== false) {
      if (s.canInstall) {
        const label = s.installing ? this._t("installing") : this._t("install");
        btn = `<button class="btn${s.installing ? " active" : " primary"}" data-action="install"${s.installing ? " disabled" : ""} title="${esc(label)}" aria-label="${esc(label)}">${svgIcon(
          ICONS.upgrade,
          s.installing ? "turn" : "",
        )}<span>${esc(label)}</span></button>`;
      } else if (imSafeUrl(s.releaseUrl)) {
        btn = `<a class="btn" href="${esc(imSafeUrl(s.releaseUrl))}" target="_blank" rel="noopener noreferrer">${svgIcon(ICONS.open)}<span>${esc(this._t("release_notes"))}</span></a>`;
      }
    }
    const cls = s.update ? "active" : s.status === "offline" ? "crit" : "ok";
    const state = s.status === "offline" ? this._t("st_offline") : s.update ? this._t("update_to", { version: s.latest }) : this._t("up_to_date");
    const rows = [
      `<div class="row"><div class="row-icon ${cls}">${svgIcon(ICONS.tag)}</div><div class="row-text clickable"${moreInfo(m.parts.update)}><div class="row-name">${esc(
        s.installed ? this._t("version", { version: s.installed }) : this._t("version_unknown"),
      )}</div><div class="row-state ${cls}">${esc(state)}</div></div>${btn}</div>`,
    ];
    const url = imSafeUrl(c.url || m.url);
    if (url) {
      rows.push(
        `<div class="row"><div class="row-icon idle">${svgIcon(ICONS.immich)}</div><div class="row-text"><div class="row-name">${esc(this._t("web_ui"))}</div><div class="row-state">${esc(
          url.replace(/^https?:\/\//, "").replace(/\/$/, ""),
        )}</div></div><a class="btn" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${svgIcon(ICONS.open)}<span>${esc(this._t("open"))}</span></a></div>`,
      );
    }
    return `<div class="rows">${rows.join("")}</div>`;
  }

  _render() {
    const { m, error } = this._ready();
    if (error) return error;
    const c = this._config;
    const s = this._now(m);
    const parts = [];
    if (c.show_stats !== false) parts.push(this._hero(m, s));
    if (c.show_storage !== false) parts.push(this._section("storage", ICONS.disk, this._t("storage"), s.usage !== null ? this._pct(s.usage) : "", this._storage(m, s)));
    if (c.show_server !== false) parts.push(this._section("server", ICONS.server, this._t("server"), "", this._server(m, s)));
    return `<style>${BASE_STYLE}${IMMICH_STYLE}${this._bannerStyle()}</style>
      <ha-card>
        ${this._head(m, s, this._sub(s))}
        ${parts.length ? `<div class="content">${parts.join("")}</div>` : ""}
      </ha-card>`;
  }

  _action(action) {
    const m = this._resolve();
    if (!m) return false;
    if (action === "open") {
      const url = imSafeUrl(this._config.url || m.url);
      if (url) window.open(url, "_blank", "noopener");
      return true;
    }
    if (action === "install" && m.parts.update) {
      this._call("update", "install", { entity_id: m.parts.update });
      return true;
    }
    return false;
  }
}

class ImmichMiniCard extends withMini(ImmichCard) {
  static getConfigElement() {
    return document.createElement("immich-mini-card-editor");
  }

  _renderMini() {
    const { m, error } = this._ready();
    if (error) return error;
    const s = this._now(m);
    const line = (cls, icon, label, value, entity) =>
      `<div class="line ${cls}${entity ? " clickable" : ""}"${moreInfo(entity)}>${svgIcon(icon)}<span>${esc(label)}</span><span class="num">${esc(value)}</span></div>`;
    const dcls = this._diskCls(s);
    const lines = [
      line("", ICONS.photo, this._t("photos"), this._count(s.photos), m.parts.photos),
      line("", ICONS.video, this._t("videos"), this._count(s.videos), m.parts.videos),
      line(dcls === "accent" ? "" : dcls, ICONS.disk, s.avail !== null ? this._t("free_of", { free: this._size(s.avail) }) : this._t("storage"), s.usage !== null ? this._pct(s.usage) : "–", m.parts.usage || m.parts.avail),
    ].join("");
    const bar = s.usage !== null ? `<div class="${dcls}"><div class="bar"><i class="seg-used" style="width:${clamp(s.usage, 0, 100).toFixed(2)}%"></i></div></div>` : "";
    return `<style>${BASE_STYLE}${IMMICH_STYLE}${MINI_STYLE}${this._bannerStyle()}</style>
      <ha-card>
        ${this._head(m, s, "")}
        <div class="content mini">
          <div class="mini-art">${art(s.status)}</div>
          <div class="info">${lines}${bar}</div>
        </div>
      </ha-card>`;
  }
}

// ---------------------------------------------------------------------------
// Visual editors
// ---------------------------------------------------------------------------

class ImmichCardEditor extends EditorBase {
  static get toggles() {
    return [
      ["illustration", true],
      ["show_title", true],
      ["show_subtitle", true],
      ["show_stats", true],
      ["show_storage", true],
      ["show_server", true],
      ["show_update", true],
    ];
  }

  static get sections() {
    return ["storage", "server"];
  }

  static get defaults() {
    return { illustration_theme: "auto", disk_warning: 80, disk_critical: 90 };
  }

  // The Immich servers known to Home Assistant, for the server list (several Immich entries).
  _servers() {
    if (!this._hass?.entities) return [];
    return imServerDevices(this._hass).map(({ device_id, d }) => ({ value: device_id, label: devName(d) || "Immich" }));
  }

  _schemaKey() {
    return this._servers()
      .map((s) => s.value)
      .join(",");
  }

  _fields() {
    const tr = (k) => t(this._hass, this._config, k);
    const servers = this._servers();
    return [
      ...(servers.length > 1 ? [{ name: "server", selector: { select: { mode: "dropdown", options: servers } } }] : []),
      { name: "url", selector: { text: { type: "url" } } },
      { name: "disk_warning", selector: { number: { min: 1, max: 100, mode: "box", unit_of_measurement: "%" } } },
      { name: "disk_critical", selector: { number: { min: 1, max: 100, mode: "box", unit_of_measurement: "%" } } },
      { name: "illustration_theme", selector: { select: { mode: "dropdown", options: ["auto", "day", "night"].map((value) => ({ value, label: tr(`theme_${value}`) })) } } },
    ];
  }
}

// The mini card's detail view is the full card: its editor offers the full card's options, plus the detail button.
class ImmichMiniCardEditor extends ImmichCardEditor {
  static get toggles() {
    return [...ImmichCardEditor.toggles, ["zoom", true]];
  }
}

register(
  [
    ["immich-card", ImmichCard, { name: "Immich Card", description: "Your Immich photo server: photos and videos, disk space, version and update." }],
    ["immich-mini-card", ImmichMiniCard, { name: "Immich Mini Card", description: "Compact Immich: photos, videos and free space at a glance, with a detail button." }],
    ["immich-card-editor", ImmichCardEditor],
    ["immich-mini-card-editor", ImmichMiniCardEditor],
  ],
  "https://github.com/juju35/ha-immich-card",
);



export const instances = h => imServerDevices(h).map(x=>({value:x.device_id}));
