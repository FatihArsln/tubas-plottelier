let cart = [];
let currentCategory = null;
const CONTACT_EMAIL = "info@plottelier.de";
const WHATSAPP_NUMBER = "491715222727";
const FREE_SHIPPING_FROM = 50;
const ORDER_HINT = "Die Bestellung erfolgt individuell per WhatsApp oder E\u2011Mail. Vor der Fertigung erhältst du einen Entwurf und ein verbindliches Angebot.";

const CATEGORIES = [
  { id: "taschen", label: "Taschen", heading: "Jutetaschen mit Namen", priceText: "Beutel ab 9,90 €, Jutetaschen ab 14,90 €", exampleId: 1, blurb: "Jutetaschen und Beutel mit Namen, Initiale oder Motiv – als Geschenk, für die Kita oder für dich. Maße findest du in der Größenübersicht." },
  { id: "kleidung-gestalten", label: "Kleidung selbst gestalten", exampleId: 19, blurb: "Shirts, Polos, Hoodies, Jacken und Kappen: Du wählst Text, Schrift und Folienfarbe, vorne und hinten. Ein Logo entwerfen wir dir auf Wunsch, oder du schickst uns deins." },
  { id: "baby-kind", label: "Baby & Kind", exampleId: 81, blurb: "Bodys, Babyshirts, Lätzchen, Hüte und Kindershirts mit Namen: Du wählst Text, Schrift und Farbe und siehst sofort die Vorschau." },
  { id: "textilien", label: "Vorlagen von Kunden", exampleId: 18, blurb: "Echte Aufträge unserer Kundinnen und Kunden zum Nachmachen. Such dir eine Vorlage aus, wir passen Namen, Farben und Motiv für dich an. Der Preis richtet sich nach dem Artikel, den du dafür wählst." },
  { id: "geschenke", label: "Geschenke", heading: "Geschenke mit Namen", exampleId: 88, blurb: "Küchenschürzen und Reiseorganizer mit Namen oder Spruch, für Geburtstag, als Dankeschön oder einfach so. Dazu Beispiele aus früheren Arbeiten." },
  { id: "events", label: "Events", heading: "Spiegel-Beschriftung für Hochzeit & Verlobung", exampleId: 49, blurb: "Spiegel-Beschriftung als Aufkleber für Verlobung, Hochzeit und Feier, mit euren Namen und eurem Datum. Dazu Beispiele aus früheren Arbeiten." },
  { id: "aufkleber", label: "Aufkleber", heading: "Aufkleber nach Maß", exampleId: 40, blurb: "Aufkleber zum Selbstanbringen. Nach Maß für Auto und Wand, ein einfacher Schriftzug samt Entwurf ist inklusive. Dazu Motive für Waschmaschine und Trockner." }
];
const CART_KEY = "plottelier-auswahl";
const INQUIRY_FIELDS = "Name/Text: \nFarbe/Schrift: \nAnlass & Wunschtermin: \nPLZ für den Versand: ";
const EU_NOTICE_SRC = "img/eu-hinweis-gesetzliche-gewaehrleistung-de.svg";
const EU_NOTICE_HREF = "https://europa.eu/youreurope/citizens/consumers/shopping/guarantees-returns/index_de.htm";
const EU_NOTICE_ALT = "Harmonisierte Mitteilung zur gesetzlichen Gewährleistung: Mindestens zwei Jahre gesetzliche Gewährleistung der Vertragsmäßigkeit für Waren, die in der Europäischen Union verkauft werden. In einigen Ländern gilt ein längerer Zeitraum; für gebrauchte Waren kann ein kürzerer Zeitraum gelten, jedoch nicht weniger als ein Jahr. Verbraucherinnen und Verbraucher können ihre Rechte geltend machen, zum Beispiel wenn die Ware nicht der Beschreibung entspricht oder nicht bestimmungsgemäß funktioniert. Der Verkäufer haftet für jede Vertragswidrigkeit, die zum Zeitpunkt der Lieferung bestand und innerhalb der Gewährleistungsfrist erkennbar wird, und muss kostenlose Nachbesserung oder kostenlose Ersatzlieferung, in bestimmten Fällen eine Preisminderung oder die vollständige Erstattung des Kaufpreises anbieten. Bei vertragswidriger Ware den Verkäufer so bald wie möglich informieren und einen Kaufnachweis vorlegen. Weitere Informationen über den QR-Code oder beim Verkäufer. Der Hinweis erklärt außerdem, dass Verkäufer und Hersteller zusätzlich gewerbliche Garantien gewähren können, die unabhängig von der gesetzlichen Gewährleistung gelten.";

function euGuaranteeNotice() {
  const figure = document.createElement("figure");
  figure.className = "eu-guarantee-notice";
  const image = document.createElement("img");
  image.src = EU_NOTICE_SRC;
  image.width = 595;
  image.height = 842;
  image.alt = EU_NOTICE_ALT;
  image.decoding = "async";
  const caption = document.createElement("figcaption");
  const link = document.createElement("a");
  link.href = EU_NOTICE_HREF;
  link.textContent = "Weitere Informationen zur gesetzlichen Gewährleistung";
  caption.append(link);
  figure.append(image, caption);
  return figure;
}

const STICKER_TIERS = {
  auto: [
    { max: 20, cents: 990 },
    { max: 30, cents: 1290 },
    { max: 50, cents: 1690 },
    { max: 80, cents: 2290 }
  ],
  wand: [
    { max: 40, cents: 1490 },
    { max: 60, cents: 1890 },
    { max: 100, cents: 2490 },
    { max: 150, cents: 3490 }
  ]
};

function init() {
  const generalHref = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(generalInquiryText());
  document.querySelectorAll("#whatsappDirectBtn, a.js-whatsapp, .sidebar-whatsapp, #waFloat").forEach(link => {
    link.href = generalHref;
  });
  loadCart();
  mountHeroSlides();
  setupSlideshow();
  renderCategoryBar();
  renderAreaTiles();
  setupFloatButton();
  setupEventListeners();
  updateCartDisplay();
  const pageCategory = document.body.dataset.category;
  const legacy = { "shirts-gestalten": "kleidung-gestalten" };
  const rawStart = location.hash.replace(/^#/, "");
  const start = legacy[rawStart] || rawStart;
  if (pageCategory && CATEGORIES.some(category => category.id === pageCategory)) {
    openCategory(pageCategory, { historyMode: "none" });
    if (start) document.getElementById(start)?.scrollIntoView();
  } else if (CATEGORIES.some(category => category.id === start)) {
    // Ältere Links wie plottelier.de/#taschen führen zur eigenen Seite des Bereichs.
    location.replace(categoryUrl(start));
  } else if (start) {
    document.getElementById(start)?.scrollIntoView();
  }
}

function setupSlideshow() {
  const root = document.getElementById("heroSlideshow");
  const dots = document.getElementById("heroDots");
  const pauseBtn = document.getElementById("heroPause");
  if (!root || !dots || !pauseBtn) return;
  const slides = [...root.querySelectorAll(".hero-slide")];
  if (slides.length < 2) return;
  let index = Math.max(0, slides.findIndex(slide => slide.classList.contains("is-active")));
  let timer = null;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let paused = reduce;

  slides.forEach((slide, i) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "hero-dot";
    dot.setAttribute("aria-label", "Bild " + (i + 1) + " von " + slides.length);
    dot.addEventListener("click", () => show(i));
    dots.append(dot);
  });

  function show(next) {
    index = (next + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const active = i === index;
      slide.classList.toggle("is-active", active);
      slide.toggleAttribute("aria-hidden", !active);
      if (active) ensureSlide(slide);
    });
    [...dots.children].forEach((dot, i) => {
      if (i === index) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
    if (timer) restart();
  }

  function stop() {
    clearInterval(timer);
    timer = null;
  }

  function start() {
    if (paused || reduce) return;
    stop();
    timer = setInterval(() => show(index + 1), 5000);
  }

  function restart() {
    stop();
    start();
  }

  function setPaused(next) {
    paused = next;
    pauseBtn.setAttribute("aria-pressed", paused ? "true" : "false");
    pauseBtn.textContent = paused ? "Weiter" : "Pause";
    if (paused) stop();
    else start();
  }

  document.getElementById("heroPrev")?.addEventListener("click", () => show(index - 1));
  document.getElementById("heroNext")?.addEventListener("click", () => show(index + 1));
  pauseBtn.addEventListener("click", () => setPaused(!paused));
  root.addEventListener("mouseenter", stop);
  root.addEventListener("mouseleave", () => { if (!root.contains(document.activeElement)) start(); });
  root.addEventListener("focusin", stop);
  root.addEventListener("focusout", event => {
    if (!root.contains(event.relatedTarget)) start();
  });
  root.addEventListener("keydown", event => {
    if (lightboxOpen()) return;
    if (event.key === "ArrowRight") { event.preventDefault(); show(index + 1); }
    if (event.key === "ArrowLeft") { event.preventDefault(); show(index - 1); }
  });
  const stage = root.querySelector(".hero-slides");
  if (stage) {
    stage.tabIndex = 0;
    stage.setAttribute("role", "button");
    stage.setAttribute("aria-label", "Großansicht des Bildes");
    const openHero = () => {
      const name = slides[index].querySelector("img")?.alt || slides[index].dataset.alt || "";
      openLightbox({
        images: slides.map(slideJpg),
        alts: slides.map(slide => slide.querySelector("img")?.alt || slide.dataset.alt || ""),
        name: name,
        inquiry: productInquiryText(name),
        index: index
      }, stage);
    };
    stage.addEventListener("click", openHero);
    stage.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openHero();
      }
    });
  }
  show(index);
  if (reduce) setPaused(true);
  else start();
}

const HERO_EXTRAS = [
  { src: "img/jutetasche-klein.jpg", alt: "Personalisierte Jutetasche mit Initiale und Namen" },
  { src: "img/schmuckkaestchen.jpg", alt: "Schmuckkästchen mit Blumenmotiv" }
];

function slideJpg(slide) {
  const image = slide.querySelector ? slide.querySelector("img") : null;
  return (image && image.getAttribute("src")) || slide.dataset.src || "";
}

function ensureSlide(picture) {
  if (!picture || picture.querySelector("img") || !picture.dataset.src) return;
  const src = picture.dataset.src;
  const source = document.createElement("source");
  source.type = "image/webp";
  const stem = src.replace(/\.jpe?g$/i, "");
  source.srcset = stem + "-640.webp 640w, " + stem + "-1280.webp 1280w";
  source.sizes = "(max-width: 959px) 92vw, 460px";
  const image = document.createElement("img");
  image.src = src;
  image.alt = picture.dataset.alt || "";
  image.decoding = "async";
  picture.append(source, image);
}

function mountHeroSlides() {
  const stage = document.querySelector("#heroSlideshow .hero-slides");
  if (!stage) return;
  HERO_EXTRAS.forEach(item => {
    const picture = document.createElement("picture");
    picture.className = "hero-slide";
    picture.dataset.src = item.src;
    picture.dataset.alt = item.alt;
    picture.setAttribute("aria-hidden", "true");
    stage.append(picture);
  });
}

// Bildmaße aus den fertigen Produktkarten im HTML, damit neu gebaute Karten sie behalten.
const IMAGE_SIZES = new Map([...document.querySelectorAll("#productsGrid img[width][height]")]
  .map(img => [img.getAttribute("src"), { width: Number(img.getAttribute("width")), height: Number(img.getAttribute("height")) }]));

function photoElement(src, alt, options) {
  const opts = { ...IMAGE_SIZES.get(src), ...options };
  const picture = document.createElement("picture");
  const source = document.createElement("source");
  source.type = "image/webp";
  const stem = src.replace(/\.jpe?g$/i, "");
  source.srcset = stem + "-640.webp 640w, " + stem + "-1280.webp 1280w";
  source.sizes = opts.sizes || "(max-width: 720px) 92vw, 320px";
  const image = document.createElement("img");
  image.src = src;
  image.alt = alt || "";
  image.decoding = "async";
  image.loading = opts.eager ? "eager" : "lazy";
  if (opts.className) image.className = opts.className;
  if (opts.width) image.width = opts.width;
  if (opts.height) image.height = opts.height;
  picture.append(source, image);
  return picture;
}

function getProductImages(product) {
  if (product.images && product.images.length) return product.images;
  if (product.image) return [product.image];
  return [];
}

function formatPrice(value) {
  const product = value && typeof value === "object" ? value : { price: value };
  if (product.isSizeGuide || product.price === 0) return "";
  if (typeof product.price !== "number") return product.priceNote || "Preis auf Anfrage";
  const amount = product.price.toFixed(2).replace(".", ",") + " €";
  const text = (product.priceFrom ? "ab " : "") + amount;
  return product.priceNote ? text + " " + product.priceNote : text;
}

// Beispielarbeit gilt nur, solange kein Herstellername eingetragen ist.
// Mit hersteller.name kommen Preis, Auswahl, Gestalter und Offer ohne weitere Änderung zurück.
function isBeispielarbeit(product) {
  if (!product || product.beispielarbeit !== true) return false;
  const name = product.hersteller && product.hersteller.name;
  return !(typeof name === "string" && name.trim());
}

function priceOrExample(product) {
  return isBeispielarbeit(product) ? "Beispielarbeit" : formatPrice(product);
}

function shippingHref() {
  const path = location.pathname.replace(/\/index\.html$/, "/");
  if (path === "/" || path === "/index.html") return "#versand";
  return "/#versand";
}

function taxNoteElement() {
  const note = element("p", "price-tax-note");
  note.append(document.createTextNode("Endpreis, keine USt. gem. § 19 UStG, "));
  const link = document.createElement("a");
  link.href = shippingHref();
  link.textContent = "zzgl. Versand";
  note.append(link, document.createTextNode(", ab " + FREE_SHIPPING_FROM + " € versandkostenfrei"));
  return note;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function productRank(product) {
  if (product.designerLead) return 0;
  if (product.isSizeGuide) return 1;
  return 2;
}

function productsIn(categoryId) {
  return products
    .filter(product => product.category === categoryId && !product.hidden)
    .sort((a, b) => productRank(a) - productRank(b) || (a.shirtOrder || 0) - (b.shirtOrder || 0) || a.id - b.id);
}

function categoryFromPrice(categoryId) {
  const prices = products
    .filter(product => product.category === categoryId && !product.hidden && !isBeispielarbeit(product) && typeof product.price === "number" && product.price > 0)
    .map(product => product.price);
  if (!prices.length) return "";
  return "ab " + Math.min.apply(null, prices).toFixed(2).replace(".", ",") + " €";
}

function productAlt(product, index) {
  if (product.alts && product.alts[index]) return product.alts[index];
  if (product.description) return product.name + ": " + product.description.replace(/\.$/, "");
  return product.name || "";
}

// Bereich-ID -> Adresse, wo sie abweicht (z. B. /vorlagen/ für „Vorlagen von Kunden“)
const CATEGORY_PATHS = { textilien: "vorlagen" };

function categoryUrl(id) {
  return "/" + (CATEGORY_PATHS[id] || id) + "/";
}

function renderCategoryBar() {
  const nav = document.getElementById("kategorien");
  if (!nav) return;
  nav.replaceChildren();
  CATEGORIES.forEach(category => {
    const button = document.createElement("a");
    button.href = categoryUrl(category.id);
    button.className = "category-link";
    button.dataset.category = category.id;
    button.append(element("span", "category-name", category.label));
    const hint = categoryFromPrice(category.id);
    if (hint) button.append(element("span", "category-price", hint));
    nav.append(button);
  });
}

function renderAreaTiles() {
  const nav = document.getElementById("areaTiles");
  if (!nav) return;
  nav.replaceChildren();
  CATEGORIES.forEach(category => {
    const button = document.createElement("a");
    button.href = categoryUrl(category.id);
    button.className = "area-tile";
    button.dataset.category = category.id;
    const example = products.find(product => product.id === category.exampleId);
    const frame = element("span", "area-tile-photo");
    const src = example && (example.images && example.images[0] || example.image);
    if (typeof src === "string" && src.startsWith("img/")) {
      frame.append(photoElement(src, productAlt(example, 0), { className: "area-tile-img", sizes: "(max-width: 720px) 46vw, 240px", eager: true }));
    } else if (src === "sticker") {
      frame.append(stickerMark("product-sticker-mark"));
    } else if (isGarmentMark(src)) {
      frame.append(garmentMark("product-garment-mark", src));
      frame.append(element("span", "area-tile-sample", "Dein Name"));
      frame.append(element("span", "area-tile-badge", "Vorschau"));
    }
    const caption = element("span", "area-tile-caption");
    caption.append(element("span", "area-tile-name", category.label));
    const hint = categoryFromPrice(category.id);
    if (hint) caption.append(element("span", "area-tile-price", hint));
    button.append(frame, caption);
    nav.append(button);
  });
}

function markCategory(id) {
  document.querySelectorAll(".category-link").forEach(button => {
    const active = button.dataset.category === id;
    if (active) button.setAttribute("aria-current", "true");
    else button.removeAttribute("aria-current");
  });
  if (!id) return;
  document.querySelector('.category-link[data-category="' + id + '"]')?.scrollIntoView({ inline: "nearest", block: "nearest" });
}

function stickerMark(className) {
  const wrap = element("div", className);
  wrap.setAttribute("aria-hidden", "true");
  wrap.append(element("span", "sticker-glyph"));
  return wrap;
}

function bagMark(className) {
  const wrap = element("div", className);
  wrap.setAttribute("aria-hidden", "true");
  if (typeof createTotePreview === "function") wrap.append(createTotePreview());
  return wrap;
}

const GARMENT_MARKS = ["shirt", "hoodie", "langarm", "polo", "jacke", "heavy", "fleece", "kappe", "kappe-kinder", "baby-shirt", "baby-body", "laetzchen", "anglerhut", "kinder-shirt", "kinder-polo", "baby-langarm", "kinder-langarm", "schuerze"];

function isGarmentMark(value) {
  return GARMENT_MARKS.indexOf(value) !== -1;
}

function garmentMark(className, mockupId) {
  const wrap = element("div", className);
  wrap.setAttribute("aria-hidden", "true");
  if (typeof createGarmentPreview === "function") wrap.append(createGarmentPreview(mockupId));
  return wrap;
}

function formatEuro(cents) {
  const abs = Math.abs(cents);
  const euros = Math.floor(abs / 100);
  const rest = String(abs % 100).padStart(2, "0");
  return (cents < 0 ? "-" : "") + euros + "," + rest + " €";
}

function parseCm(value) {
  const match = String(value || "").trim().replace(",", ".").match(/^\d+(?:\.\d+)?/);
  if (!match) return null;
  const number = Number(match[0]);
  if (!Number.isFinite(number) || number <= 0 || number > 1000) return null;
  return number;
}

function formatCm(value) {
  const rounded = Math.round(value * 10) / 10;
  return String(rounded).replace(".", ",") + " cm";
}

function cmFieldText(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed) return "—";
  return /cm\s*$/i.test(trimmed) ? trimmed : trimmed + " cm";
}

function textLineCount(value) {
  return String(value || "").split(/\r?\n/).map(line => line.trim()).filter(Boolean).length;
}

function extraColorCount(value) {
  const parts = String(value || "").trim().split(/\s*(?:,|;|\/|\bund\b)\s*/i).map(part => part.trim()).filter(Boolean);
  if (parts.length < 2 || parts.some(part => part.length > 24)) return 0;
  return parts.length - 1;
}

function stickerQuote(input) {
  const type = input.type === "wand" ? "wand" : "auto";
  const width = parseCm(input.width);
  const height = parseCm(input.height);
  const measure = type === "auto"
    ? width
    : (width == null && height == null ? null : Math.max(width || 0, height || 0));
  const extraLines = type === "auto" ? Math.max(0, textLineCount(input.text) - 1) : 0;
  const extraColors = extraColorCount(input.color);
  const design = input.design === "motiv" || input.design === "datei" ? input.design : "schrift";
  const film = input.film === "reflex" || input.film === "glitzer" ? input.film : "standard";
  const limit = type === "auto" ? 80 : 150;

  if (measure != null && measure > limit) {
    return {
      kind: "request",
      label: "auf Anfrage",
      parts: [],
      note: type === "auto"
        ? "Über 80 cm Breite gibt es keinen Staffelpreis. Den Preis bekommst du auf Anfrage, vor der Fertigung. Der verbindliche Gesamtpreis steht im Angebot vor der Fertigung."
        : "Über 150 cm an der größeren Seite gibt es keinen Staffelpreis. Den Preis bekommst du auf Anfrage, vor der Fertigung. Der verbindliche Gesamtpreis steht im Angebot vor der Fertigung."
    };
  }

  const tiers = STICKER_TIERS[type];
  const tier = measure == null ? tiers[0] : tiers.find(item => measure <= item.max);
  const parts = [(measure == null ? "Startpreis bis " : "Staffel bis ") + tier.max + " cm: " + formatEuro(tier.cents)];
  let cents = tier.cents;
  if (extraLines) {
    const add = extraLines * 200;
    cents += add;
    parts.push(extraLines + (extraLines === 1 ? " weitere Textzeile: " : " weitere Textzeilen: ") + formatEuro(add));
  }
  if (extraColors) {
    const add = extraColors * 690;
    cents += add;
    parts.push(extraColors + (extraColors === 1 ? " Zusatzfarbe: " : " Zusatzfarben: ") + formatEuro(add));
  }
  if (measure != null && film !== "standard") {
    const add = measure <= (type === "auto" ? 50 : 100) ? 490 : 790;
    cents += add;
    parts.push("Spezialfolie: " + formatEuro(add));
  }
  if (design === "motiv") {
    cents += 2490;
    parts.push("aufwendiges Motiv oder Logo: " + formatEuro(2490));
  }

  const notes = [];
  if (measure == null) {
    notes.push(type === "auto"
      ? "Ohne Breite gilt der Startpreis der Autostaffel."
      : "Ohne Maß gilt der Startpreis der Wandstaffel.");
  } else if (type === "auto") {
    notes.push("Gerechnet mit " + formatCm(measure) + " Breite.");
  } else {
    notes.push("Gerechnet mit " + formatCm(measure) + ", der größeren Seite.");
  }
  if (measure == null && film !== "standard") {
    notes.push("Spezialfolie kommt je nach Größe noch dazu: 4,90 € oder 7,90 €.");
  }
  if (design === "motiv") {
    notes.push("In den 24,90 € sind 2 Korrekturen enthalten. Jede weitere kostet 10,00 € und fehlt in diesem Richtpreis.");
  }
  notes.push("Unverbindlicher Richtpreis. Der verbindliche Gesamtpreis steht im Angebot vor der Fertigung.");
  return { kind: "price", label: "ab " + formatEuro(cents), parts: parts, note: notes.join(" ") };
}

function stickerFilmLabel(film) {
  if (film === "reflex") return "Reflexfolie";
  if (film === "glitzer") return "Glitzer oder Hologramm";
  return "Standardfolie";
}

function stickerDesignLabel(design) {
  if (design === "motiv") return "Ja, aufwendiges Motiv oder Logo";
  if (design === "datei") return "Nein, eigene schnittfähige Datei";
  return "Nein, einfacher Schriftzug (inklusive)";
}

function stickerInquiry(input, quote) {
  const lines = [
    "Hallo, ich möchte einen Aufkleber nach Maß anfragen.",
    "",
    "Typ: " + (input.type === "wand" ? "Wandaufkleber" : "Autoaufkleber"),
    "Breite: " + cmFieldText(input.width),
    "Höhe: " + cmFieldText(input.height),
    "Text oder Motiv: " + (String(input.text || "").trim() || "—"),
    "Farbe: " + (String(input.color || "").trim() || "—"),
    "Folie: " + stickerFilmLabel(input.film),
    "Design: " + stickerDesignLabel(input.design),
    "Richtpreis: " + quote.label
  ];
  if (quote.parts.length) lines.push("Zusammensetzung: " + quote.parts.join("; "));
  lines.push("", "Der Richtpreis ist unverbindlich. Der verbindliche Gesamtpreis steht im Angebot vor der Fertigung. Versand mit DHL innerhalb von 3–10 Werktagen nach Freigabe und Zahlung.");
  return lines.join("\n");
}

function readStickerForm(form) {
  const data = new FormData(form);
  return {
    type: data.get("type") === "wand" ? "wand" : "auto",
    width: String(data.get("width") || ""),
    height: String(data.get("height") || ""),
    text: String(data.get("text") || ""),
    color: String(data.get("color") || ""),
    film: String(data.get("film") || "standard"),
    design: String(data.get("design") || "schrift")
  };
}

function stickerControl(tag, id, name, options) {
  const control = document.createElement(tag);
  control.id = id;
  control.name = name;
  if (options.rows) control.rows = options.rows;
  if (options.placeholder) control.placeholder = options.placeholder;
  if (options.inputMode) control.inputMode = options.inputMode;
  if (tag === "input") {
    control.type = "text";
    control.autocomplete = "off";
  }
  return control;
}

function stickerField(id, labelText, control, hint) {
  const wrap = element("div", "sticker-field");
  const label = document.createElement("label");
  label.htmlFor = id;
  label.textContent = labelText;
  wrap.append(label, control);
  if (hint) wrap.append(element("p", "sticker-hint", hint));
  return wrap;
}

function stickerSelect(id, name, options) {
  const select = document.createElement("select");
  select.id = id;
  select.name = name;
  options.forEach(option => {
    const node = document.createElement("option");
    node.value = option.value;
    node.textContent = option.label;
    select.append(node);
  });
  return select;
}

function stickerPriceTable(type, title, caption) {
  const block = element("section", "sticker-table-block");
  const heading = element("h3", null, title);
  heading.id = "stickerTitle-" + type;
  const table = document.createElement("table");
  table.className = "sticker-table";
  table.setAttribute("aria-labelledby", heading.id);
  const headRow = document.createElement("tr");
  ["Größe", "Preis"].forEach(text => {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = text;
    headRow.append(cell);
  });
  const head = document.createElement("thead");
  head.append(headRow);
  const body = document.createElement("tbody");
  STICKER_TIERS[type].forEach(tier => {
    const row = document.createElement("tr");
    const size = document.createElement("th");
    size.scope = "row";
    size.textContent = "bis " + tier.max + " cm";
    const price = document.createElement("td");
    price.textContent = "ab " + formatEuro(tier.cents);
    row.append(size, price);
    body.append(row);
  });
  const over = document.createElement("tr");
  const overSize = document.createElement("th");
  overSize.scope = "row";
  overSize.textContent = "darüber";
  const overPrice = document.createElement("td");
  overPrice.textContent = "auf Anfrage";
  over.append(overSize, overPrice);
  body.append(over);
  table.append(head, body);
  block.append(heading, element("p", "sticker-caption", caption), table);
  return block;
}

function stickerRule(title, items) {
  const block = element("div");
  block.append(element("h3", null, title));
  const list = document.createElement("ul");
  items.forEach(item => list.append(element("li", null, item)));
  block.append(list);
  return block;
}

function buildStickerPanel() {
  const panel = element("div", "sticker-panel");
  const intro = element("p", "sticker-intro");
  intro.append(
    document.createTextNode("Einfarbig, inklusive Transferfolie und einer kurzen Anleitung. Endpreis, keine USt. gem. § 19 UStG, ")
  );
  const shippingLink = document.createElement("a");
  shippingLink.href = shippingHref();
  shippingLink.textContent = "zzgl. Versand";
  intro.append(shippingLink, document.createTextNode(", ab " + FREE_SHIPPING_FROM + " € versandkostenfrei."));
  panel.append(intro);

  const tables = element("div", "sticker-tables");
  const auto = stickerPriceTable("auto", "Autoaufkleber", "Nach der Breite des Motivs");
  auto.append(element("p", "sticker-footnote", "Jede weitere Textzeile +2,00 €."));
  tables.append(auto, stickerPriceTable("wand", "Wandaufkleber", "Nach der größeren Seite"));
  panel.append(tables);

  const rules = element("div", "sticker-rules");
  rules.append(
    stickerRule("Design", [
      "Einfacher Schriftzug inklusive Entwurf zur Freigabe: inklusive",
      "Aufwendiges Motiv oder Logo: 24,90 € Pauschale, inklusive 2 Korrekturen. Jede weitere Korrektur 10,00 €",
      "Fertige schnittfähige Datei von dir: kein Aufpreis"
    ]),
    stickerRule("Extras", [
      "Jede Zusatzfarbe +6,90 €",
      "Spezialfolie, Reflex oder Glitzer/Hologramm: +4,90 € bis 50 cm beim Auto und bis 100 cm an der Wand, darüber +7,90 €",
      "Chromfolie gibt es nicht"
    ])
  );
  panel.append(rules);

  const shipping = element("details", "sticker-shipping");
  const shippingText = element("p", null, "Versand mit DHL innerhalb von 3–10 Werktagen nach Freigabe und Zahlung. Nur Aufkleber, ohne andere Artikel? Dann verschicken wir auf Wunsch günstig per Brief mit der Deutschen Post, bis 31.12.2026 zum Beispiel als Großbrief für 1,80 €, ab 01.01.2027 zum Beispiel als Großbrief für 2,35 €. Ein Brief hat keine Bestätigung, dass er angekommen ist. ");
  const letterLink = document.createElement("a");
  letterLink.href = shippingHref();
  letterLink.textContent = "Preise und Quelle stehen beim Versand";
  shippingText.append(letterLink, document.createTextNode("."));
  shipping.append(element("summary", null, "Versand von Aufklebern"), shippingText);
  panel.append(shipping);

  const form = document.createElement("form");
  form.id = "stickerForm";
  form.className = "sticker-form";
  form.autocomplete = "off";
  form.append(element("h3", null, "Anfrage"));

  const types = document.createElement("fieldset");
  types.className = "sticker-types";
  const legend = document.createElement("legend");
  legend.textContent = "Typ";
  const options = element("div", "sticker-type-options");
  [["auto", "Auto"], ["wand", "Wand"]].forEach((pair, index) => {
    const label = document.createElement("label");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "type";
    input.value = pair[0];
    input.checked = index === 0;
    label.append(input, document.createTextNode(pair[1]));
    options.append(label);
  });
  types.append(legend, options);
  form.append(types);

  const sizeRow = element("div", "sticker-row");
  sizeRow.append(
    stickerField("stickerWidth", "Breite in cm", stickerControl("input", "stickerWidth", "width", { inputMode: "decimal", placeholder: "z. B. 25" })),
    stickerField("stickerHeight", "Höhe in cm", stickerControl("input", "stickerHeight", "height", { inputMode: "decimal", placeholder: "z. B. 8" }))
  );
  form.append(sizeRow, element("p", "sticker-hint", "Beim Auto zählt die Breite für den Richtpreis, bei der Wand die größere Seite."));
  form.append(stickerField("stickerText", "Text oder Motiv", stickerControl("textarea", "stickerText", "text", { rows: 3, placeholder: "Name, Spruch oder Motiv. Jede Zeile zählt." }), "Beim Autoaufkleber kostet jede weitere Textzeile +2,00 €."));
  form.append(stickerField("stickerColor", "Farbe", stickerControl("input", "stickerColor", "color", { placeholder: "z. B. Schwarz" }), "Mehrere Farben mit Komma trennen. Jede weitere Farbe +6,90 €."));
  form.append(stickerField("stickerFilm", "Folie", stickerSelect("stickerFilm", "film", [
    { value: "standard", label: "Standardfolie, inklusive" },
    { value: "reflex", label: "Reflexfolie" },
    { value: "glitzer", label: "Glitzer oder Hologramm" }
  ]), "Chromfolie gibt es nicht."));
  form.append(stickerField("stickerDesign", "Design gewünscht?", stickerSelect("stickerDesign", "design", [
    { value: "schrift", label: "Nein, einfacher Schriftzug (inklusive)" },
    { value: "motiv", label: "Ja, aufwendiges Motiv oder Logo (24,90 €)" },
    { value: "datei", label: "Nein, eigene schnittfähige Datei" }
  ]), "Beim Motiv sind 2 Korrekturen dabei. Jede weitere kostet 10,00 € und steht nicht im Richtpreis."));

  const quote = element("div", "sticker-quote");
  const price = element("p", "sticker-quote-price", "ab 9,90 €");
  price.id = "stickerQuotePrice";
  price.setAttribute("aria-live", "polite");
  const detail = element("p", "sticker-quote-detail");
  detail.id = "stickerQuoteDetail";
  quote.append(element("p", "sticker-quote-kicker", "Unverbindlicher Richtpreis"), price, taxNoteElement(), detail);

  const actions = element("div", "category-cta sticker-actions");
  const whatsapp = document.createElement("a");
  whatsapp.id = "stickerWhatsapp";
  whatsapp.className = "whatsapp-direct-btn";
  whatsapp.target = "_blank";
  whatsapp.rel = "noopener";
  whatsapp.textContent = "Per WhatsApp anfragen";
  const mail = document.createElement("a");
  mail.id = "stickerMail";
  mail.className = "text-link";
  mail.textContent = "Per E-Mail anfragen";
  actions.append(whatsapp, element("p", "order-hint", ORDER_HINT), mail);
  form.append(quote, actions);
  panel.append(form);
  return panel;
}

function bindStickerForm(form) {
  const price = form.querySelector("#stickerQuotePrice");
  const detail = form.querySelector("#stickerQuoteDetail");
  const whatsapp = form.querySelector("#stickerWhatsapp");
  const mail = form.querySelector("#stickerMail");
  const refresh = () => {
    const input = readStickerForm(form);
    const quote = stickerQuote(input);
    const text = stickerInquiry(input, quote);
    price.textContent = quote.label;
    detail.textContent = (quote.parts.length > 1 ? quote.parts.join(", ") + ". " : "") + quote.note;
    whatsapp.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(text);
    mail.href = "mailto:" + CONTACT_EMAIL + "?subject=" + encodeURIComponent("Anfrage Aufkleber nach Maß") + "&body=" + encodeURIComponent(text);
  };
  form.addEventListener("input", refresh);
  form.addEventListener("change", refresh);
  form.addEventListener("submit", event => event.preventDefault());
  refresh();
}

function renderOffer(category) {
  const box = document.getElementById("categoryOffer");
  if (!box) return;
  box.replaceChildren();
  if (category.id !== "aufkleber") {
    box.hidden = true;
    return;
  }
  const panel = buildStickerPanel();
  // Überschriften-Struktur: h1 → h2 → h3 (die Zwischenüberschrift ist nur für Screenreader)
  box.append(element("h2", "visually-hidden", "Preise und Anfrage nach Maß"), panel);
  box.hidden = false;
  bindStickerForm(panel.querySelector("#stickerForm"));
}

function designTarget(product) {
  if (!product || isBeispielarbeit(product)) return null;
  if (product.template) {
    const target = products.find(item => item.id === product.templateFor);
    return target && target.designer && !isBeispielarbeit(target) ? target : null;
  }
  return product.designOnly && product.designer ? product : null;
}

function renderProducts(list) {
  const grid = document.getElementById("productsGrid");
  if (!grid) return;
  grid.replaceChildren();
  const hasLead = list.some(product => product.designerLead);
  let examplesPlaced = false;
  list.forEach(product => {
    if (hasLead && !product.designerLead && !product.isSizeGuide && !examplesPlaced) {
      examplesPlaced = true;
      grid.append(element("h3", "product-examples-title", "Beispiele & fertige Designs"));
    }
    const card = document.createElement("article");
    card.className = product.isSizeGuide ? "product-card size-guide-card" : "product-card";
    if (product.designerLead) card.classList.add("product-card-lead");
    const images = getProductImages(product);
    const frame = element("div", "product-image");
    const photos = [];
    images.forEach((src, index) => {
      if (typeof src === "string" && src.startsWith("img/")) {
        photos.push({ src: src, alt: productAlt(product, index) });
      }
    });
    const first = images[0];
    if (typeof first === "string" && first.startsWith("img/")) {
      const photoOptions = { className: "product-img", sizes: "(max-width: 720px) 46vw, 320px" };
      if (product.isSizeGuide) {
        photoOptions.sizes = "(max-width: 768px) 92vw, 720px";
        photoOptions.width = 1600;
        photoOptions.height = 900;
      }
      frame.append(photoElement(first, photos[0].alt, photoOptions));
      if (photos.length > 1) frame.append(element("span", "image-count-badge", String(photos.length)));
    } else if (first === "sticker") {
      frame.append(stickerMark("product-sticker-mark"));
    } else if (first === "tasche") {
      frame.append(bagMark("product-bag-mark"));
    } else if (isGarmentMark(first)) {
      frame.append(garmentMark("product-garment-mark", first));
    } else if (first) {
      frame.append(element("span", "product-emoji", String(first)));
    }
    const info = element("div", "product-info");
    info.append(element("h3", "product-name", product.name), element("p", "product-description", product.description));
    if (product.note) info.append(element("p", "product-note", product.note));
    if (product.template) {
      const target = products.find(item => item.id === product.templateFor);
      const hint = element("p", "product-note template-note");
      if (target) {
        hint.append(document.createTextNode("Passender Artikel: "));
        const link = document.createElement("a");
        link.href = categoryUrl(target.category);
        link.textContent = target.name + " (" + formatPrice(target) + ")";
        hint.append(link);
      } else {
        hint.textContent = "Vorlage aus einem Kundenauftrag. Preis nennen wir dir auf Anfrage.";
      }
      info.append(hint);
    }
    if (productDetailsReady(product)) info.append(productDetails(product));
    const maker = manufacturerBlock(product);
    if (maker) info.append(maker);
    const fibre = materialLine(product);
    if (fibre) info.append(fibre);
    if (!product.isSizeGuide) {
      if (isBeispielarbeit(product)) {
        info.append(element("p", "product-price product-example", "Beispielarbeit"));
      } else {
        const priceText = formatPrice(product);
        info.append(element("p", "product-price", priceText));
        const actions = element("div", "card-actions");
        const wa = document.createElement("a");
        wa.className = "card-whatsapp";
        wa.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(productInquiryText(product.name, priceText));
        wa.target = "_blank";
        wa.rel = "noopener";
        wa.setAttribute("aria-label", "Per WhatsApp anfragen");
        const waIcon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        waIcon.setAttribute("width", "18");
        waIcon.setAttribute("height", "18");
        waIcon.setAttribute("viewBox", "0 0 24 24");
        waIcon.setAttribute("aria-hidden", "true");
        const waUse = document.createElementNS("http://www.w3.org/2000/svg", "use");
        waUse.setAttribute("href", "#icon-whatsapp");
        waIcon.append(waUse);
        wa.append(waIcon);
        const add = document.createElement("button");
        add.type = "button";
        add.className = "card-select-btn";
        add.dataset.id = String(product.id);
        add.setAttribute("aria-label", "In die Auswahl");
        const icon = element("span", "select-icon", "+");
        icon.setAttribute("aria-hidden", "true");
        const label = element("span", "select-label", "In die Auswahl");
        add.append(icon, label);
        add.addEventListener("click", () => {
          addToCart(product);
          add.classList.add("added");
          label.textContent = "Dabei";
          icon.textContent = "✓";
          add.setAttribute("aria-label", "Zur Auswahl hinzugefügt");
          setTimeout(() => {
            add.classList.remove("added");
            label.textContent = "In die Auswahl";
            icon.textContent = "+";
            add.setAttribute("aria-label", "In die Auswahl");
          }, 1200);
        });
        const directDesign = designTarget(product);
        const designButton = directDesign && typeof createDesignerButton === "function"
          ? createDesignerButton(directDesign, "designer-launch designer-launch-card")
          : null;
        if (designButton) {
          actions.append(wa);
          info.append(actions);
          info.append(designButton);
        } else {
          actions.append(wa, add);
        }
        if (directDesign) {
          // Kundenfotos führen direkt in den Gestalter, nicht in die Auswahl.
        } else if (product.designerLead && product.designer && typeof createDesignerButton === "function") {
          const leadButton = createDesignerButton(product, "designer-launch designer-launch-card designer-launch-lead");
          if (leadButton) info.append(leadButton);
        }
        if (!directDesign) {
          info.append(actions);
          if (!product.designerLead && product.designer && typeof createDesignerButton === "function") {
            const cardButton = createDesignerButton(product, "designer-launch designer-launch-card");
            if (cardButton) info.append(cardButton);
          }
        }
      }
    }
    const container = element("div", "product-image-container");
    container.append(frame);
    if (product.designerLead) container.append(element("span", "designer-badge", "Selbst gestalten"));
    if (photos.length) {
      container.tabIndex = 0;
      container.setAttribute("role", "button");
      container.setAttribute("aria-label", "Großansicht: " + product.name + (photos.length > 1 ? ", " + photos.length + " Fotos" : "") + (product.designerLead ? ", Selbst gestalten" : ""));
      const open = () => openLightbox({
        images: photos.map(photo => photo.src),
        alts: photos.map(photo => photo.alt),
        name: product.name,
        priceText: product.isSizeGuide ? "" : priceOrExample(product),
        inquiry: product.isSizeGuide || isBeispielarbeit(product) ? "" : productInquiryText(product.name, formatPrice(product)),
        product: product.isSizeGuide ? null : product,
        index: 0
      }, container);
      container.addEventListener("click", open);
      container.addEventListener("keydown", event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          open();
        }
      });
    }
    card.append(container, info);
    grid.append(card);
  });
}

let lightboxItems = [];
let lightboxIndex = 0;
let lightboxOpener = null;

function generalInquiryText() {
  return "Hallo, ich hätte gern: \n" + INQUIRY_FIELDS;
}

function productInquiryText(name, priceText) {
  const item = (name || "—") + (priceText ? " (" + priceText + ")" : "");
  return "Hallo, ich interessiere mich für: " + item + "\n" + INQUIRY_FIELDS;
}

function designNoteText(design) {
  if (!design || (!design.text && !design.imageNote)) return "";
  const parts = [];
  if (design.text) parts.push("Text: " + String(design.text).replace(/\n/g, " / "));
  if (design.fontLabel) parts.push("Schrift: " + design.fontLabel);
  if (design.colorLabel) parts.push("Farbe: " + design.colorLabel);
  if (design.shirtLabel) parts.push((design.garmentLegend || "Shirt") + ": " + design.shirtLabel);
  if (design.sizeNote) parts.push("Größe: " + design.sizeNote);
  if (design.garmentSize) parts.push("Kleidergröße: " + design.garmentSize);
  if (design.garmentSizeNote) parts.push(design.garmentSizeNote);
  if (design.place) parts.push("Position: " + design.place);
  if (design.imageNote) parts.push(design.imageNote);
  return parts.join(", ");
}

function cartLineKey(item) {
  const design = item && item.design;
  const mark = design && (design.text || design.imageNote)
    ? [design.text, design.font, design.color, design.size, design.shirt, design.garmentSize, design.place, design.code || ""].join("|")
    : "";
  return String(item.id) + (mark ? "#" + mark : "");
}

function materialLine(product) {
  const material = product && product.details && product.details.material;
  if (!material) return null;
  return element("p", "product-material", "Material: " + material);
}

function productDetailsReady(product) {
  const detail = product && product.details;
  if (!detail) return false;
  if (detail.gewicht || detail.passform || detail.masse || detail.pflege) return true;
  if (Array.isArray(detail.merkmale) && detail.merkmale.length) return true;
  const sizes = product.designer && product.designer.garmentSizes;
  return Boolean(sizes && sizes.length);
}

function manufacturerMail(email) {
  const mail = document.createElement("a");
  mail.href = "mailto:" + email;
  const at = String(email).indexOf("@");
  if (at > 0) {
    mail.append(String(email).slice(0, at + 1), document.createElement("wbr"), String(email).slice(at + 1));
  } else {
    mail.textContent = email;
  }
  return mail;
}

function manufacturerBlock(product) {
  const maker = product && product.hersteller;
  if (!maker || !maker.name || !maker.anschrift || !maker.email) return null;
  const box = element("div", "product-manufacturer");
  box.append(element("p", "product-manufacturer-title", "Hersteller"));
  box.append(element("p", null, maker.name));
  box.append(element("p", null, maker.anschrift));
  box.append(manufacturerMail(maker.email));
  if (maker.euName && maker.euAnschrift && maker.euEmail) {
    box.append(element("p", "product-manufacturer-title", "Verantwortliche Person in der EU"));
    box.append(element("p", null, maker.euName));
    box.append(element("p", null, maker.euAnschrift));
    box.append(manufacturerMail(maker.euEmail));
  }
  if (maker.warnhinweis) box.append(element("p", "product-manufacturer-warning", maker.warnhinweis));
  return box;
}

function productDetails(product) {
  const detail = product.details;
  const box = document.createElement("details");
  box.className = "product-details";
  box.append(element("summary", null, "Details und Größen"));
  const list = document.createElement("dl");
  [["Material", detail.material], ["Gewicht", detail.gewicht], ["Maße", detail.masse], ["Passform", detail.passform], ["Pflege", detail.pflege]].forEach(row => {
    if (!row[1]) return;
    list.append(element("dt", null, row[0]), element("dd", null, row[1]));
  });
  const sizes = product.designer && product.designer.garmentSizes;
  if (sizes && sizes.length) {
    const sizeNote = product.designer.garmentSizesNote;
    const sizeText = sizes.join(", ") + (sizeNote ? " (" + sizeNote + ")" : "");
    list.append(element("dt", null, "Größen"), element("dd", null, sizeText));
  }
  box.append(list);
  if (Array.isArray(detail.merkmale) && detail.merkmale.length) {
    const features = document.createElement("ul");
    detail.merkmale.forEach(text => features.append(element("li", null, text)));
    box.append(features);
  }
  return box;
}

function selectionInquiryText() {
  const lines = cart.map(item => {
    const price = formatPrice(item);
    const label = item.name + (price ? " (" + price + ")" : "");
    const qty = item.quantity > 1 ? label + " × " + item.quantity : label;
    const note = designNoteText(item.design);
    const hasShot = item.design && item.design.preview && (item.design.preview.vorne || item.design.preview.hinten);
    const text = note ? qty + " — " + note : qty;
    if (item.design && item.design.code && typeof DESIGN_LINK === "string") return text + "\nEntwurf ansehen: " + DESIGN_LINK + item.design.code + "\n";
    return hasShot ? text + " (Entwurfsbild hänge ich an)" : text;
  });
  if (lines.length <= 1) {
    return "Hallo, ich interessiere mich für: " + (lines[0] || "") + "\n" + INQUIRY_FIELDS;
  }
  return "Hallo, ich interessiere mich für:\n" + lines.map(line => "- " + line).join("\n") + "\n" + INQUIRY_FIELDS;
}

function whatsAppLink(text, className) {
  const link = document.createElement("a");
  link.className = "whatsapp-direct-btn" + (className ? " " + className : "");
  link.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(text);
  link.target = "_blank";
  link.rel = "noopener";
  link.textContent = "Per WhatsApp anfragen";
  return link;
}

function lightboxOpen() {
  return document.getElementById("imagePopup")?.classList.contains("active");
}

function showLightboxImage() {
  const popupImage = document.getElementById("popupImage");
  const item = lightboxItems[lightboxIndex];
  if (!popupImage || !item) return;
  const image = document.createElement("img");
  image.src = item.src.replace(/\.jpe?g$/i, "-1280.webp");
  image.alt = item.alt;
  image.addEventListener("error", () => {
    if (image.getAttribute("src") !== item.src) image.src = item.src;
  }, { once: true });
  image.className = item.src.includes("groessenuebersicht") ? "popup-img is-size-guide" : "popup-img";
  if (image.classList.contains("is-size-guide")) {
    image.width = 1600;
    image.height = 900;
  }
  popupImage.replaceChildren(
    image,
    element("span", "zoom-hint", "Zum Vergrößern antippen"),
    document.getElementById("prevImageBtn"),
    document.getElementById("nextImageBtn")
  );
  setupImageZoom(popupImage, image);
  const multi = lightboxItems.length > 1;
  document.getElementById("prevImageBtn").hidden = !multi;
  document.getElementById("nextImageBtn").hidden = !multi;
}

function openLightbox(detail, opener) {
  const popup = document.getElementById("imagePopup");
  if (!popup) return;
  const items = (detail.images || [])
    .map((src, index) => ({ src: src, alt: (detail.alts && detail.alts[index]) || detail.name || "" }))
    .filter(item => typeof item.src === "string" && item.src.startsWith("img/"));
  if (!items.length) return;
  lightboxItems = items;
  lightboxIndex = Math.min(Math.max(detail.index || 0, 0), items.length - 1);
  lightboxOpener = opener || null;
  document.getElementById("popupProductName").textContent = detail.name || items[lightboxIndex].alt;
  const actions = document.getElementById("popupActions");
  if (actions) {
    actions.replaceChildren();
    const example = isBeispielarbeit(detail.product);
    if (detail.priceText) actions.append(element("p", example ? "product-price product-example" : "product-price", detail.priceText));
    const maker = manufacturerBlock(detail.product);
    if (maker) actions.append(maker);
    const fibre = materialLine(detail.product);
    if (fibre) actions.append(fibre);
    if (!example && (detail.priceText || detail.inquiry)) actions.append(taxNoteElement());
    const lightboxDesign = designTarget(detail.product);
    if (!example && lightboxDesign && typeof createDesignerButton === "function") {
      const go = element("button", "designer-launch designer-launch-popup", "Selbst gestalten");
      go.type = "button";
      go.addEventListener("click", () => {
        closeLightbox();
        openDesigner(lightboxDesign, go);
      });
      actions.append(go);
    } else if (!example && detail.product && !detail.product.isSizeGuide && detail.product.id != null) {
      const add = document.createElement("button");
      add.type = "button";
      add.className = "add-to-cart-btn popup-select-btn";
      add.dataset.id = String(detail.product.id);
      add.setAttribute("aria-label", "In die Auswahl");
      const icon = element("span", "select-icon", "+");
      icon.setAttribute("aria-hidden", "true");
      const label = element("span", "select-label", "In die Auswahl");
      add.append(icon, label);
      add.addEventListener("click", () => {
        addToCart(detail.product);
        add.classList.add("added");
        label.textContent = "Dabei";
        icon.textContent = "✓";
        add.setAttribute("aria-label", "Zur Auswahl hinzugefügt");
        setTimeout(() => {
          add.classList.remove("added");
          label.textContent = "In die Auswahl";
          icon.textContent = "+";
          add.setAttribute("aria-label", "In die Auswahl");
        }, 1200);
      });
      actions.append(add);
      if (detail.product.designer && typeof createDesignerButton === "function") {
        const popupDesign = createDesignerButton(detail.product, "designer-launch designer-launch-popup");
        if (popupDesign) actions.append(popupDesign);
      }
    }
    if (!example && detail.inquiry) {
      actions.append(
        whatsAppLink(detail.inquiry),
        element("p", "order-hint", ORDER_HINT)
      );
    }
  }
  showLightboxImage();
  popup.classList.add("active");
  document.body.classList.add("popup-open");
  document.getElementById("closeLightboxBtn")?.focus();
}

function closeLightbox() {
  const popup = document.getElementById("imagePopup");
  popup?.classList.remove("active");
  document.body.classList.remove("popup-open");
  const popupImage = document.getElementById("popupImage");
  if (popupImage) {
    popupImage.replaceChildren(
      document.getElementById("prevImageBtn"),
      document.getElementById("nextImageBtn")
    );
  }
  document.getElementById("popupActions")?.replaceChildren();
  lightboxItems = [];
  if (lightboxOpener) lightboxOpener.focus();
  lightboxOpener = null;
}

function stepLightbox(delta) {
  if (lightboxItems.length < 2) return;
  lightboxIndex = (lightboxIndex + delta + lightboxItems.length) % lightboxItems.length;
  showLightboxImage();
}

/* Größenabhängiger Preis, zum Beispiel bei der selbst gestalteten Jutetasche. */
function sizeVariant(product, design) {
  const sizes = product && product.designer && product.designer.sizes;
  if (!Array.isArray(sizes) || !design || !design.size) return null;
  return sizes.find(item => item.id === design.size) || null;
}

function applySizePrice(entry) {
  const variant = sizeVariant(entry, entry.design);
  if (!variant) return entry;
  entry.price = variant.price;
  entry.priceFrom = false;
  return entry;
}

function addToCart(product, design) {
  if (!product || product.hidden || product.isSizeGuide || isBeispielarbeit(product)) return;
  if (design && design.shirt && design.garmentSize) {
    const checked = limitStoredGarmentSize(product, Object.assign({}, design));
    if (!checked.garmentSize) return;
  }
  const entry = Object.assign({}, product, { quantity: 1 });
  if (design && (design.text || design.imageNote)) entry.design = design;
  applySizePrice(entry);
  const existing = cart.find(item => cartLineKey(item) === cartLineKey(entry));
  if (existing) existing.quantity += 1;
  else cart.push(entry);
  saveCart();
  updateCartDisplay();
}

function loadCart() {
  cart = [];
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    if (!Array.isArray(saved)) return;
    saved.forEach(entry => {
      const product = products.find(item => item.id === entry.id && !item.hidden && !item.isSizeGuide && !isBeispielarbeit(item));
      const quantity = Math.max(1, Number(entry.quantity) || 1);
      if (!product) return;
      const stored = Object.assign({}, product, { quantity: quantity });
      const design = readStoredDesign(entry.design);
      if (design) stored.design = limitStoredGarmentSize(product, design);
      cart.push(applySizePrice(stored));
    });
    saveCart();
  } catch (error) {
    cart = [];
  }
}

function saveCart() {
  try {
    const compact = cart.map(item => {
      const row = { id: item.id, quantity: item.quantity || 1 };
      if (item.design && (item.design.text || item.design.imageNote)) row.design = item.design;
      return row;
    });
    localStorage.setItem(CART_KEY, JSON.stringify(compact));
  } catch (error) {
    /* Auswahl bleibt für diesen Besuch erhalten. */
  }
}

let updateFloat = function () {};

function setupFloatButton() {
  const button = document.getElementById("waFloat");
  const hero = document.querySelector(".hero");
  const overview = document.getElementById("uebersicht");
  if (!button || !hero) return;
  updateFloat = () => {
    const overviewOpen = overview && !overview.hidden;
    // In den Bereichen hat jede Karte einen eigenen WhatsApp-Knopf, dort würde der schwebende ihn verdecken.
    const past = overviewOpen && hero.getBoundingClientRect().bottom < 8;
    button.classList.toggle("is-visible", past);
  };
  updateFloat();
  window.addEventListener("scroll", updateFloat, { passive: true });
  window.addEventListener("resize", updateFloat);
}

function pageHasOwnUrl() {
  return Boolean(document.body.dataset.category);
}

// Einleitung plus Kleinstpreis und Lieferzeit, gleicher Wortlaut wie lead_text() in tools/erzeuge-seiten.py.
function leadText(category) {
  const from = categoryFromPrice(category.id);
  if (!from) return category.blurb;
  const price = (category.priceText || from.replace(/^ab/, "Ab")).replace(/ €/g, "\u00a0€");
  return category.blurb + " " + price + ", Versand innerhalb von 3–10 Werktagen nach Freigabe und Zahlung.";
}

function openCategory(id, options) {
  const settings = options || {};
  const category = CATEGORIES.find(item => item.id === id);
  if (!category || typeof products === "undefined") return;
  const list = productsIn(id);
  currentCategory = id;
  const overviewBox = document.getElementById("uebersicht");
  if (overviewBox) overviewBox.hidden = true;
  document.getElementById("kategorie").hidden = false;
  document.getElementById("categoryTitle").textContent = category.heading || category.label;
  document.getElementById("categoryLead").textContent = leadText(category);
  renderOffer(category);
  renderProducts(list);
  markCategory(id);
  if (settings.historyMode === "push") {
    history.pushState({ view: "category", category: id }, "", "#" + id);
  }
  if (!pageHasOwnUrl()) window.scrollTo(0, 0);
  updateFloat();
  if (settings.focusBack) document.getElementById("backToOverview")?.focus();
}

function showOverview(options) {
  const settings = options || {};
  const returnTo = settings.focusCategory ? currentCategory : null;
  currentCategory = null;
  markCategory(null);
  const overviewBack = document.getElementById("uebersicht");
  if (overviewBack) overviewBack.hidden = false;
  document.getElementById("kategorie").hidden = true;
  document.getElementById("productsGrid")?.replaceChildren();
  if (settings.historyMode === "push") {
    history.pushState({ view: "overview" }, "", location.pathname + location.search);
  }
  if (returnTo) document.querySelector('.category-link[data-category="' + returnTo + '"]')?.focus();
  else window.scrollTo(0, 0);
  updateFloat();
}

function updateCartDisplay() {
  const count = cart.reduce((sum, item) => sum + (item.quantity || 1), 0);
  const el = document.getElementById("cartCount");
  const button = document.getElementById("cartHeaderBtn");
  if (el) el.textContent = String(count);
  if (button) {
    button.classList.toggle("has-items", count > 0);
    const piece = count === 1 ? "Stück" : "Stücke";
    button.setAttribute("aria-label", "Deine Auswahl, " + count + " " + piece);
  }
}

function cartQuantity(item) {
  return Math.max(1, Number(item && item.quantity) || 1);
}

function setCartQuantity(key, nextQuantity, focusSelector) {
  const item = cart.find(entry => cartLineKey(entry) === key);
  if (!item) return;
  if (nextQuantity < 1) cart = cart.filter(entry => cartLineKey(entry) !== key);
  else item.quantity = Math.min(99, nextQuantity);
  saveCart();
  updateCartDisplay();
  renderCart();
  if (nextQuantity < 1) {
    const fallback = document.querySelector(".cart-item-remove") || document.getElementById("closeCartBtn");
    fallback?.focus();
    return;
  }
  const row = Array.from(document.querySelectorAll(".cart-item")).find(function (node) {
    return node.dataset.line === key;
  });
  row?.querySelector(focusSelector || ".cart-qty-minus")?.focus();
}

function readStoredPreview(value) {
  const out = {};
  if (!value || typeof value !== "object") return out;
  ["vorne", "hinten"].forEach(side => {
    const data = value[side];
    if (typeof data === "string" && data.length < 150000 && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(data)) out[side] = data;
  });
  return out;
}

const previewUrls = {};

/* data:-Bilder sind per CSP gesperrt, deshalb daraus eine blob:-Adresse bauen. */
function previewBlobUrl(data) {
  if (previewUrls[data]) return previewUrls[data];
  try {
    const bytes = atob(data.slice(data.indexOf(",") + 1));
    const array = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i += 1) array[i] = bytes.charCodeAt(i);
    previewUrls[data] = URL.createObjectURL(new Blob([array], { type: "image/jpeg" }));
  } catch (error) {
    previewUrls[data] = "";
  }
  return previewUrls[data];
}

function cartPreviews() {
  const list = [];
  cart.forEach(item => {
    const preview = item.design && item.design.preview;
    if (!preview) return;
    ["vorne", "hinten"].forEach(side => {
      if (preview[side]) list.push({ name: item.name, side: side, data: preview[side] });
    });
  });
  return list;
}

function downloadCartPreviews() {
  cartPreviews().forEach((entry, index) => {
    const url = previewBlobUrl(entry.data);
    if (!url) return;
    setTimeout(() => {
      const link = document.createElement("a");
      link.href = url;
      link.download = "plottelier-entwurf-" + (index + 1) + "-" + entry.side + ".jpg";
      document.body.append(link);
      link.click();
      link.remove();
    }, index * 350);
  });
}

// Gespeicherte Größe leeren, wenn die Farbe diese Größe nicht hat. Nicht still auf die Obergrenze setzen.
function limitStoredGarmentSize(product, design) {
  const designer = product && product.designer;
  const limits = designer && designer.colorSizeMax;
  const sizes = designer && designer.garmentSizes;
  if (!design || !limits || !Array.isArray(sizes) || !design.shirt || !design.garmentSize) return design;
  const max = limits[design.shirt];
  if (!max) return design;
  const maxIndex = sizes.indexOf(max);
  const sizeIndex = sizes.indexOf(design.garmentSize);
  if (maxIndex < 0 || sizeIndex < 0 || sizeIndex <= maxIndex) return design;
  const color = design.shirtLabel || design.shirt;
  design.garmentSize = "";
  design.garmentSizeNote = "Bitte Größe neu wählen: " + color + " gibt es bis " + max + ".";
  return design;
}

function readStoredDesign(value) {
  if (!value || typeof value !== "object") return null;
  const text = typeof value.text === "string" ? value.text.slice(0, 80) : "";
  const imageNote = typeof value.imageNote === "string" ? value.imageNote.slice(0, 80) : "";
  if (!text.trim() && !imageNote) return null;
  return {
    code: /^[A-Za-z0-9_-]{8,2000}$/.test(value.code || "") ? value.code : "",
    text: text,
    font: String(value.font || "").slice(0, 40),
    fontLabel: String(value.fontLabel || "").slice(0, 40),
    color: String(value.color || "").slice(0, 40),
    colorLabel: String(value.colorLabel || "").slice(0, 40),
    size: String(value.size || "").slice(0, 20),
    sizeLabel: String(value.sizeLabel || "").slice(0, 20),
    shirt: String(value.shirt || "").slice(0, 20),
    shirtLabel: String(value.shirtLabel || "").slice(0, 40),
    garmentLegend: String(value.garmentLegend || "").slice(0, 40),
    sizeNote: String(value.sizeNote || "").slice(0, 40),
    garmentSize: String(value.garmentSize || "").slice(0, 6),
    garmentSizeNote: String(value.garmentSizeNote || "").slice(0, 80),
    place: String(value.place || "").slice(0, 120),
    imageNote: imageNote,
    preview: readStoredPreview(value.preview)
  };
}

function cartQtyButton(label, className, ariaLabel, onClick) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "cart-qty-btn " + className;
  button.setAttribute("aria-label", ariaLabel);
  button.textContent = label;
  button.addEventListener("click", onClick);
  return button;
}

function cartTrashIcon() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("width", "18");
  svg.setAttribute("height", "18");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  const parts = [
    ["polyline", { points: "3 6 5 6 21 6" }],
    ["path", { d: "M8 6V4h8v2" }],
    ["path", { d: "M19 6l-1 14H6L5 6" }],
    ["line", { x1: "10", y1: "11", x2: "10", y2: "17" }],
    ["line", { x1: "14", y1: "11", x2: "14", y2: "17" }]
  ];
  parts.forEach(([tag, attrs]) => {
    const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    svg.append(node);
  });
  return svg;
}

function renderCartItem(item) {
  const quantity = cartQuantity(item);
  const lineKey = cartLineKey(item);
  const row = element("div", "cart-item");
  row.dataset.id = String(item.id);
  row.dataset.line = lineKey;
  const info = element("div", "cart-item-info");
  const shots = item.design && item.design.preview;
  if (shots && (shots.vorne || shots.hinten)) {
    const strip = element("div", "cart-item-previews");
    ["vorne", "hinten"].forEach(side => {
      const url = shots[side] ? previewBlobUrl(shots[side]) : "";
      if (!url) return;
      const img = document.createElement("img");
      img.src = url;
      img.alt = "Entwurf " + (side === "hinten" ? "Rückseite" : "Vorderseite");
      img.width = 56;
      img.height = 67;
      img.loading = "lazy";
      strip.append(img);
    });
    row.classList.add("has-preview");
    row.append(strip);
  }
  info.append(
    element("div", "cart-item-name", item.name),
    element("div", "cart-item-price", formatPrice(item) + " × " + quantity)
  );
  const note = designNoteText(item.design);
  if (note) info.append(element("p", "cart-item-note", note));
  const actions = element("div", "cart-item-actions");
  const stepper = element("div", "cart-item-stepper");
  const minusLabel = quantity === 1 ? "Entfernen" : "Anzahl verringern";
  stepper.append(
    cartQtyButton("−", "cart-qty-minus", minusLabel, () => setCartQuantity(lineKey, quantity - 1, ".cart-qty-minus")),
    element("span", "cart-item-quantity", String(quantity)),
    cartQtyButton("+", "cart-qty-plus", "Anzahl erhöhen", () => setCartQuantity(lineKey, quantity + 1, ".cart-qty-plus"))
  );
  stepper.querySelector(".cart-item-quantity")?.setAttribute("aria-live", "polite");
  stepper.querySelector(".cart-item-quantity")?.setAttribute("aria-label", "Anzahl " + quantity);
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "cart-item-remove";
  remove.setAttribute("aria-label", "Entfernen");
  remove.setAttribute("title", "Entfernen");
  remove.append(cartTrashIcon());
  remove.addEventListener("click", () => setCartQuantity(lineKey, 0));
  actions.append(stepper, remove);
  row.append(info, actions);
  return row;
}

function renderCart() {
  const items = document.getElementById("cartItems");
  const footer = document.getElementById("cartFooter");
  if (!items) return;
  if (!cart.length) {
    items.replaceChildren(element("p", "empty-cart", "Deine Auswahl ist leer"));
    if (footer) footer.hidden = true;
    return;
  }
  items.replaceChildren();
  cart.forEach(item => items.append(renderCartItem(item)));
  if (footer) footer.hidden = false;
  renderCartShipping();
  const shotBox = document.getElementById("cartPreviewSave");
  if (shotBox) shotBox.hidden = !cartPreviews().length;
}

/* Hinweis in der Auswahl: wie viel noch bis zur kostenlosen Lieferung fehlt. Grundlage sind die Ab-Preise. */
function renderCartShipping() {
  const box = document.getElementById("cartShipping");
  if (!box) return;
  const cents = cart.reduce((sum, item) => sum + (typeof item.price === "number" ? Math.round(item.price * 100) * cartQuantity(item) : 0), 0);
  const limit = FREE_SHIPPING_FROM * 100;
  box.classList.toggle("is-free", cents >= limit);
  box.textContent = cents >= limit
    ? "Kostenlose Lieferung: Deine Auswahl liegt über " + FREE_SHIPPING_FROM + " €."
    : "Noch " + (cents > 0 ? "etwa " : "") + formatEuro(limit - cents) + " bis zur kostenlosen Lieferung (ab " + FREE_SHIPPING_FROM + " € Warenwert).";
}

function openCart() {
  const popup = document.getElementById("cartPopup");
  if (!popup) return;
  renderCart();
  popup.classList.add("active");
  document.getElementById("closeCartBtn")?.focus();
}

function closeCart() {
  document.getElementById("cartPopup")?.classList.remove("active");
  document.getElementById("cartHeaderBtn")?.focus();
}

function keepFocusInside(event, box) {
  if (!box) return;
  const nodes = Array.from(box.querySelectorAll('a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex="-1"])')).filter(node =>
    !node.disabled && !node.closest("[hidden]") && node.getClientRects().length > 0 && getComputedStyle(node).visibility !== "hidden"
  );
  if (!nodes.length) { event.preventDefault(); return; }
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  const active = document.activeElement;
  if (!box.contains(active)) { event.preventDefault(); (event.shiftKey ? last : first).focus(); return; }
  if (event.shiftKey && active === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && active === last) { event.preventDefault(); first.focus(); }
}

function setupEventListeners() {
  document.getElementById("cartHeaderBtn")?.addEventListener("click", openCart);
  document.getElementById("closeCartBtn")?.addEventListener("click", closeCart);
  document.getElementById("cartPopupBackground")?.addEventListener("click", closeCart);
  document.getElementById("cartPreviewBtn")?.addEventListener("click", downloadCartPreviews);
  document.getElementById("clearCartBtn")?.addEventListener("click", () => {
    cart = [];
    saveCart();
    updateCartDisplay();
    renderCart();
  });
  document.getElementById("cartFooter")?.addEventListener("click", event => {
    const link = event.target.closest('a[href="#versand"], a[href$="#versand"]');
    if (link) closeCart();
  });
  document.getElementById("closeLightboxBtn")?.addEventListener("click", closeLightbox);
  document.getElementById("popupBackground")?.addEventListener("click", closeLightbox);
  document.getElementById("prevImageBtn")?.addEventListener("click", () => stepLightbox(-1));
  document.getElementById("nextImageBtn")?.addEventListener("click", () => stepLightbox(1));
  document.addEventListener("keydown", event => {
    // Tastatur: Solange ein Dialog offen ist, bleibt der Fokus mit Tab und Umschalt+Tab darin.
    if (event.key === "Tab") {
      if (lightboxOpen()) keepFocusInside(event, document.querySelector("#imagePopup .popup-content"));
      else if (document.getElementById("cartPopup")?.classList.contains("active")) keepFocusInside(event, document.querySelector("#cartPopup .cart-popup-content"));
      return;
    }
    if (lightboxOpen()) {
      if (event.key === "Escape") closeLightbox();
      else if (event.key === "ArrowRight") { event.preventDefault(); stepLightbox(1); }
      else if (event.key === "ArrowLeft") { event.preventDefault(); stepLightbox(-1); }
      return;
    }
    if (event.key === "Escape" && document.getElementById("cartPopup")?.classList.contains("active")) {
      closeCart();
    }
  });
  // Kontaktformular wird über Netlify Forms verschickt (kein mailto mehr).
  document.getElementById("sendRequestBtn")?.addEventListener("click", () => {
    const body = encodeURIComponent(selectionInquiryText());
    window.location.href = "mailto:" + CONTACT_EMAIL + "?subject=" + encodeURIComponent("Produktanfrage Plottelier") + "&body=" + body;
  });
  document.getElementById("whatsappRequestBtn")?.addEventListener("click", () => {
    const text = encodeURIComponent(selectionInquiryText());
    const popup = window.open("https://wa.me/" + WHATSAPP_NUMBER + "?text=" + text, "_blank", "noopener,noreferrer");
    if (popup) popup.opener = null;
  });
}

document.addEventListener("DOMContentLoaded", init);

// Pusteblume in "Über uns": antippen und die Samen fliegen los
document.querySelectorAll(".dandelion").forEach(function (flower) {
  flower.addEventListener("click", function () {
    flower.classList.remove("blow");
    void flower.offsetWidth;
    flower.classList.add("blow");
    clearTimeout(flower._blowTimer);
    flower._blowTimer = setTimeout(function () { flower.classList.remove("blow"); }, 3000);
  });
});


/* Zoom in der Großansicht: Antippen/Klicken vergrößert, Ziehen oder Mausbewegung verschiebt, erneutes Antippen verkleinert */
function setupImageZoom(box, image) {
  const SCALE = 2.5;
  let zoomed = false;
  let origin = { x: 50, y: 50 };
  let drag = null;
  let moved = false;

  const apply = () => {
    image.style.transformOrigin = origin.x + "% " + origin.y + "%";
    image.style.transform = zoomed ? "scale(" + SCALE + ")" : "";
    box.classList.toggle("is-zoomed", zoomed);
  };
  const baseRect = () => {
    const b = box.getBoundingClientRect();
    return { left: b.left + image.offsetLeft, top: b.top + image.offsetTop, width: image.offsetWidth, height: image.offsetHeight };
  };
  const pointAt = event => {
    const rect = baseRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    return { x: Math.min(100, Math.max(0, x)), y: Math.min(100, Math.max(0, y)) };
  };

  image.addEventListener("pointerdown", event => {
    moved = false;
    if (zoomed && event.pointerType !== "mouse") {
      drag = { x: event.clientX, y: event.clientY, ox: origin.x, oy: origin.y };
      image.setPointerCapture?.(event.pointerId);
    }
  });
  image.addEventListener("pointermove", event => {
    if (!zoomed) return;
    if (event.pointerType === "mouse") {
      origin = pointAt(event);
      apply();
      return;
    }
    if (!drag) return;
    const rect = baseRect();
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
    const factor = 100 / (SCALE - 1);
    origin = {
      x: Math.min(100, Math.max(0, drag.ox - (dx / rect.width) * factor)),
      y: Math.min(100, Math.max(0, drag.oy - (dy / rect.height) * factor))
    };
    apply();
  });
  const endDrag = () => { drag = null; };
  image.addEventListener("pointerup", endDrag);
  image.addEventListener("pointercancel", endDrag);
  image.addEventListener("click", event => {
    event.stopPropagation();
    if (moved) { moved = false; return; }
    if (!zoomed) {
      origin = pointAt(event);
      zoomed = true;
    } else {
      zoomed = false;
    }
    apply();
  });
  image.addEventListener("dragstart", event => event.preventDefault());
}
