const DESIGN_FONTS = [
  { id: "great-vibes", label: "Great Vibes", family: "Great Vibes", weight: 400, sample: "gfont-great-vibes", group: "Schreibschrift" },
  { id: "allura", label: "Allura", family: "Allura Gestalter", weight: 400, sample: "gfont-allura", group: "Schreibschrift" },
  { id: "dancing-script", label: "Dancing Script", family: "Dancing Script", weight: 400, sample: "gfont-dancing-script", group: "Schreibschrift" },
  { id: "pacifico", label: "Pacifico", family: "Pacifico", weight: 400, sample: "gfont-pacifico", group: "Schreibschrift" },
  { id: "sacramento", label: "Sacramento", family: "Sacramento", weight: 400, sample: "gfont-sacramento", group: "Schreibschrift" },
  { id: "parisienne", label: "Parisienne", family: "Parisienne", weight: 400, sample: "gfont-parisienne", group: "Schreibschrift" },
  { id: "montserrat", label: "Montserrat", family: "Montserrat Gestalter", weight: 600, sample: "gfont-montserrat", group: "Klar" },
  { id: "playfair-display", label: "Playfair Display", family: "Playfair Display", weight: 400, sample: "gfont-playfair-display", group: "Klar" },
  { id: "lora", label: "Lora", family: "Lora", weight: 400, sample: "gfont-lora", group: "Klar" },
  { id: "bebas-neue", label: "Bebas Neue", family: "Bebas Neue", weight: 400, sample: "gfont-bebas-neue", group: "Fett" },
  { id: "anton", label: "Anton", family: "Anton", weight: 400, sample: "gfont-anton", group: "Fett" },
  { id: "oswald", label: "Oswald", family: "Oswald", weight: 600, sample: "gfont-oswald", group: "Fett" },
  { id: "amatic-sc", label: "Amatic SC", family: "Amatic SC", weight: 700, sample: "gfont-amatic-sc", group: "Verspielt" },
  { id: "baloo-2", label: "Baloo 2", family: "Baloo 2", weight: 500, sample: "gfont-baloo-2", group: "Verspielt" }
];

const DESIGN_COLORS = [
  { id: "weiss", label: "Weiß", hex: "#ffffff", light: true },
  { id: "schwarz", label: "Schwarz", hex: "#1c1c1c", light: false },
  { id: "gold", label: "Gold", hex: "#b08d3e", light: false },
  { id: "silber", label: "Silber", hex: "#b7bec4", light: true },
  { id: "rosa", label: "Rosa", hex: "#e07a9a", light: false },
  { id: "altrosa", label: "Altrosa", hex: "#c47b8a", light: false }
];

const DESIGN_SIZES = [
  { id: "klein", label: "Klein", scale: 0.72 },
  { id: "mittel", label: "Mittel", scale: 1 },
  { id: "gross", label: "Groß", scale: 1.2 }
];

const DESIGN_VIEW = { w: 360, h: 280 };
const DESIGN_HINT = "Vorschau – das fertige Produkt kann leicht abweichen. Wir stimmen den Entwurf vor dem Druck mit dir ab.";

const designState = {
  product: null,
  opener: null,
  photos: [],
  photoIndex: 0,
  fitted: 28,
  box: null,
  mode: "fallback",
  rotate: 0
};

let layoutToken = 0;
let fontCssPromise = null;

function designConfig(product) {
  const raw = product && product.designer;
  if (!raw || typeof raw !== "object") return null;
  if (!["tasse", "shirt", "schild", "aufkleber"].includes(raw.type)) return null;
  const maxChars = Math.min(80, Math.max(4, Number(raw.maxChars) || 18));
  return {
    type: raw.type,
    maxChars: maxChars,
    lines: raw.lines === 1 ? 1 : 2,
    ink: raw.ink === "weiss" ? "weiss" : "schwarz",
    area: raw.area || null,
    areas: Array.isArray(raw.areas) ? raw.areas : null
  };
}

function svgNode(name, attrs) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  Object.entries(attrs || {}).forEach(function (pair) {
    node.setAttribute(pair[0], pair[1]);
  });
  return node;
}

function printBox(type) {
  if (type === "shirt") return { x: 118, y: 112, w: 124, h: 70 };
  if (type === "schild") return { x: 78, y: 102, w: 204, h: 84 };
  if (type === "aufkleber") return { x: 86, y: 104, w: 188, h: 78 };
  return { x: 104, y: 96, w: 116, h: 74 };
}

function areaBox(area, width, height) {
  const source = area || {};
  const x = Number(source.x);
  const y = Number(source.y);
  const w = Number(source.w);
  const h = Number(source.h);
  return {
    x: (Number.isFinite(x) ? x : 20) / 100 * width,
    y: (Number.isFinite(y) ? y : 30) / 100 * height,
    w: (Number.isFinite(w) ? w : 60) / 100 * width,
    h: (Number.isFinite(h) ? h : 28) / 100 * height,
    rotate: Number.isFinite(Number(source.rotate)) ? Number(source.rotate) : 0
  };
}

function productPhotos(product) {
  const listed = typeof getProductImages === "function" ? getProductImages(product) : [];
  return listed.filter(function (src) { return typeof src === "string" && src.startsWith("img/"); });
}

function drawMock(parent, type) {
  parent.replaceChildren();
  if (type === "shirt") {
    parent.append(svgNode("path", {
      d: "M108 86 L142 62 L180 84 L218 62 L252 86 L292 112 L262 128 L248 112 L248 214 L112 214 L112 112 L98 128 L68 112 Z",
      fill: "#f4efe9",
      stroke: "#d9cfc4",
      "stroke-width": "2"
    }));
  } else if (type === "schild") {
    parent.append(svgNode("rect", { x: "58", y: "74", width: "244", height: "132", rx: "10", fill: "#f7f1e6", stroke: "#cbb89a", "stroke-width": "3" }));
    parent.append(svgNode("rect", { x: "168", y: "206", width: "24", height: "28", rx: "3", fill: "#cbb89a" }));
  } else if (type === "aufkleber") {
    parent.append(svgNode("rect", { x: "64", y: "78", width: "232", height: "124", rx: "22", fill: "#fffdfb", stroke: "#e4d5cc", "stroke-width": "2" }));
    parent.append(svgNode("path", { d: "M262 78 L296 112 L262 112 Z", fill: "#f0e4dc", stroke: "#e4d5cc" }));
  } else {
    parent.append(svgNode("path", {
      d: "M238 98 C278 98 278 186 238 186",
      fill: "none",
      stroke: "#d9cfc4",
      "stroke-width": "12",
      "stroke-linecap": "round"
    }));
    parent.append(svgNode("rect", { x: "86", y: "58", width: "156", height: "168", rx: "22", fill: "#f7f3ee", stroke: "#e0d5cb", "stroke-width": "2" }));
    parent.append(svgNode("ellipse", { cx: "164", cy: "64", rx: "74", ry: "14", fill: "#fff", stroke: "#e0d5cb" }));
  }
}

function selectedChoice(name, list) {
  const input = document.querySelector('#designerDialog input[name="' + name + '"]:checked');
  const id = input ? input.value : list[0].id;
  return list.find(function (item) { return item.id === id; }) || list[0];
}

function currentLines(config, raw) {
  const text = String(raw || "").replace(/\r/g, "");
  const limited = config.lines === 1 ? text.replace(/\n/g, " ") : text.split("\n").slice(0, config.lines).join("\n");
  return limited.slice(0, config.maxChars);
}

function ensureFontCss() {
  if (fontCssPromise) return fontCssPromise;
  fontCssPromise = new Promise(function (resolve) {
    const link = document.createElement("link");
    link.id = "designerFontCss";
    link.rel = "stylesheet";
    link.href = "fonts/gestalter/fonts.css";
    link.addEventListener("load", function () { resolve(); }, { once: true });
    link.addEventListener("error", function () { resolve(); }, { once: true });
    document.head.append(link);
  });
  return fontCssPromise;
}

function fitSvgText(textEl, box, lines, font, color, placeholder, scale) {
  let fontSize = Math.min((box.h / lines.length) * 0.78, box.w * 0.5) * (scale || 1);
  fontSize = Math.max(8, Math.round(fontSize));
  const apply = function (size) {
    textEl.setAttribute("font-family", '"' + font.family + '"');
    textEl.setAttribute("font-weight", String(font.weight));
    textEl.setAttribute("font-size", String(size));
    textEl.setAttribute("fill", placeholder ? "#8d847c" : color.hex);
    textEl.setAttribute("opacity", placeholder ? "0.45" : "0.94");
    textEl.setAttribute("y", String(box.y + box.h / 2 - ((lines.length - 1) * size * 1.08) / 2));
    textEl.replaceChildren();
    lines.forEach(function (line, index) {
      const span = svgNode("tspan", {
        x: String(box.x + box.w / 2),
        dy: index === 0 ? "0" : String(Math.round(size * 1.08))
      });
      span.textContent = line || " ";
      textEl.append(span);
    });
  };
  apply(fontSize);
  let guard = 0;
  while (fontSize > 8 && guard < 80) {
    const tooWide = Array.from(textEl.childNodes).some(function (span) {
      try { return span.getComputedTextLength() > box.w * 0.92; } catch (error) { return false; }
    });
    const tooTall = lines.length * fontSize * 1.08 > box.h * 0.9;
    if (!tooWide && !tooTall) break;
    fontSize -= 1;
    apply(fontSize);
    guard += 1;
  }
  return fontSize;
}

function placeGuide(guide, box, lightInk) {
  guide.setAttribute("x", String(box.x));
  guide.setAttribute("y", String(box.y));
  guide.setAttribute("width", String(box.w));
  guide.setAttribute("height", String(box.h));
  guide.setAttribute("stroke", lightInk ? "#ffffff" : "#3d3d3d");
}

function layoutPreview() {
  const token = ++layoutToken;
  const font = selectedChoice("designerFont", DESIGN_FONTS);
  const ready = document.fonts && document.fonts.load
    ? document.fonts.load(font.weight + ' 72px "' + font.family + '"').catch(function () { return null; })
    : Promise.resolve();
  ready.then(function () {
    if (token !== layoutToken) return;
    layoutNow();
  });
}

function layoutNow() {
  const config = designConfig(designState.product);
  const field = document.getElementById("designerText");
  if (!config || !field) return;
  const font = selectedChoice("designerFont", DESIGN_FONTS);
  const color = selectedChoice("designerColor", DESIGN_COLORS);
  const size = selectedChoice("designerSize", DESIGN_SIZES);
  const value = currentLines(config, field.value);
  if (field.value !== value) field.value = value;
  const counter = document.getElementById("designerCount");
  if (counter) counter.textContent = value.length + " / " + config.maxChars;
  const lines = value.trim() ? value.split("\n") : ["Dein Text"];
  const placeholder = !value.trim();
  document.querySelectorAll(".designer-font-sample").forEach(function (sample) {
    sample.textContent = value.trim() || "Dein Text";
  });
  const photo = designState.photos[designState.photoIndex];
  const image = document.getElementById("designerPhoto");
  if (photo && image && image.naturalWidth) {
    const overlay = document.getElementById("designerOverlay");
    overlay.setAttribute("viewBox", "0 0 " + image.naturalWidth + " " + image.naturalHeight);
    const source = config.areas && config.areas[designState.photoIndex] ? config.areas[designState.photoIndex] : config.area;
    const box = areaBox(source, image.naturalWidth, image.naturalHeight);
    const group = document.getElementById("designerPrintGroup");
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    group.setAttribute("transform", "rotate(" + box.rotate + " " + cx + " " + cy + ")");
    placeGuide(document.getElementById("designerGuide"), box, config.ink === "weiss");
    designState.fitted = fitSvgText(document.getElementById("designerPhotoText"), box, lines, font, color, placeholder, size.scale);
    designState.box = box;
    designState.mode = "photo";
  } else {
    const base = printBox(config.type);
    placeGuide(document.getElementById("designerFallbackGuide"), base, false);
    designState.fitted = fitSvgText(document.getElementById("designerFallbackText"), base, lines, font, color, placeholder, size.scale);
    designState.box = { x: base.x, y: base.y, w: base.w, h: base.h, rotate: 0 };
    designState.mode = "fallback";
  }
  const live = document.getElementById("designerPreviewLive");
  if (live) {
    live.textContent = placeholder
      ? "Vorschau ohne Text"
      : "Vorschau: " + value.replace(/\n/g, " / ") + ", " + font.label + ", " + color.label;
  }
  refreshInquiry();
}

function inquiryBody() {
  const product = designState.product;
  const config = designConfig(product);
  const field = document.getElementById("designerText");
  const font = selectedChoice("designerFont", DESIGN_FONTS);
  const color = selectedChoice("designerColor", DESIGN_COLORS);
  const size = selectedChoice("designerSize", DESIGN_SIZES);
  const value = config && field ? currentLines(config, field.value).trim() : "";
  const price = product && typeof formatPrice === "function" ? formatPrice(product) : "";
  return [
    "Hallo, ich möchte etwas gestalten lassen.",
    "Produkt: " + (product ? product.name : "—") + (price ? " (" + price + ")" : ""),
    "Text: " + (value ? value.replace(/\n/g, " / ") : "(noch kein Text)"),
    "Schrift: " + font.label,
    "Farbe: " + color.label,
    "Größe: " + size.label
  ].join("\n");
}

function refreshInquiry() {
  const text = inquiryBody();
  const whatsapp = document.getElementById("designerWhatsapp");
  const mail = document.getElementById("designerMail");
  if (whatsapp) whatsapp.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(text);
  if (mail) {
    const name = designState.product ? designState.product.name : "Gestaltung";
    mail.href = "mailto:" + CONTACT_EMAIL + "?subject=" + encodeURIComponent("Gestaltung: " + name) + "&body=" + encodeURIComponent(text);
  }
}

function setStatus(message) {
  const status = document.getElementById("designerStatus");
  if (status) status.textContent = message || "";
}

function choiceGroup(legend, name, items, className, paint) {
  const field = document.createElement("fieldset");
  field.className = "designer-choice";
  field.append(element("legend", null, legend));
  const row = element("div", className);
  items.forEach(function (item, index) {
    const label = element("label", "designer-option");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = name;
    input.value = item.id;
    input.checked = index === 1;
    label.append(input);
    const mark = element("span", "designer-option-label", item.label);
    label.append(mark);
    if (paint) paint(mark, item);
    row.append(label);
  });
  field.append(row);
  return field;
}

function fontList() {
  const field = document.createElement("fieldset");
  field.className = "designer-choice";
  field.append(element("legend", null, "Schrift"));
  const list = element("div", "designer-font-list");
  list.id = "designerFontList";
  let group = "";
  DESIGN_FONTS.forEach(function (font, index) {
    if (font.group !== group) {
      group = font.group;
      list.append(element("p", "designer-font-group", group));
    }
    const label = element("label", "designer-font-option");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "designerFont";
    input.value = font.id;
    input.checked = index === 0;
    const card = element("span", "designer-font-card");
    const sample = element("span", "designer-font-sample " + font.sample, "Dein Text");
    const name = element("span", "designer-font-name", font.label);
    card.append(sample, name);
    label.append(input, card);
    list.append(label);
  });
  field.append(list);
  return field;
}

function buildPhotoSvg() {
  const svg = svgNode("svg", { id: "designerOverlay", class: "designer-overlay" });
  const group = svgNode("g", { id: "designerPrintGroup" });
  const guide = svgNode("rect", {
    id: "designerGuide",
    class: "designer-guide",
    fill: "none",
    "stroke-width": "3",
    "stroke-dasharray": "10 8",
    rx: "4"
  });
  const text = svgNode("text", {
    id: "designerPhotoText",
    class: "designer-live-text",
    "text-anchor": "middle",
    "dominant-baseline": "middle"
  });
  group.append(guide, text);
  svg.append(group);
  return svg;
}

function buildDialog() {
  const dialog = element("div", "designer-dialog");
  dialog.id = "designerDialog";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-labelledby", "designerTitle");
  dialog.setAttribute("aria-hidden", "true");
  const backdrop = element("div", "designer-backdrop");
  const panel = element("div", "designer-panel");
  const close = element("button", "close-lightbox-btn designer-close", "×");
  close.type = "button";
  close.id = "designerClose";
  close.setAttribute("aria-label", "Schließen");
  const title = element("h2", "designer-title", "Selbst gestalten");
  title.id = "designerTitle";
  const layout = element("div", "designer-layout");
  const stage = element("div", "designer-stage");
  const photoWrap = element("div", "designer-photo");
  photoWrap.id = "designerPhotoWrap";
  photoWrap.hidden = true;
  const photo = document.createElement("img");
  photo.id = "designerPhoto";
  photo.alt = "";
  photo.addEventListener("load", layoutPreview);
  photoWrap.append(photo, buildPhotoSvg());
  const choices = element("div", "designer-photo-choices");
  choices.id = "designerPhotoChoices";
  const fallback = svgNode("svg", {
    id: "designerFallback",
    class: "designer-svg",
    viewBox: "0 0 " + DESIGN_VIEW.w + " " + DESIGN_VIEW.h,
    role: "img"
  });
  const shape = svgNode("g", { id: "designerShape" });
  const guide = svgNode("rect", {
    id: "designerFallbackGuide",
    class: "designer-guide",
    fill: "none",
    "stroke-width": "1.5",
    "stroke-dasharray": "4 3",
    rx: "6"
  });
  const fallbackText = svgNode("text", {
    id: "designerFallbackText",
    class: "designer-live-text",
    "text-anchor": "middle",
    "dominant-baseline": "middle"
  });
  fallback.append(shape, guide, fallbackText);
  const live = element("p", "designer-live");
  live.id = "designerPreviewLive";
  live.setAttribute("aria-live", "polite");
  stage.append(photoWrap, choices, fallback, live);
  const controls = element("div", "designer-controls");
  const textLabel = element("label", "designer-text-label", "Dein Text");
  textLabel.setAttribute("for", "designerText");
  const area = document.createElement("textarea");
  area.id = "designerText";
  area.className = "designer-text";
  area.rows = 2;
  area.maxLength = 18;
  area.placeholder = "Zum Beispiel Tuba";
  area.setAttribute("aria-describedby", "designerCount designerHint");
  const count = element("p", "designer-count", "0 / 18");
  count.id = "designerCount";
  controls.append(
    textLabel,
    area,
    count,
    fontList(),
    choiceGroup("Folienfarbe", "designerColor", DESIGN_COLORS, "designer-colors", function (mark, item) {
      mark.classList.remove("designer-option-label");
      mark.classList.add("color-swatch", "swatch-" + item.id);
      mark.textContent = "";
      mark.setAttribute("aria-hidden", "true");
      mark.parentElement.classList.add("designer-swatch-option");
      mark.parentElement.append(element("span", "swatch-name", item.label));
    }),
    choiceGroup("Größe", "designerSize", DESIGN_SIZES, "designer-sizes")
  );
  const actions = element("div", "designer-actions");
  const hint = element("p", "designer-hint", DESIGN_HINT);
  hint.id = "designerHint";
  const whatsapp = document.createElement("a");
  whatsapp.id = "designerWhatsapp";
  whatsapp.className = "whatsapp-direct-btn designer-whatsapp";
  whatsapp.target = "_blank";
  whatsapp.rel = "noopener";
  whatsapp.textContent = "Per WhatsApp anfragen";
  const mail = document.createElement("a");
  mail.id = "designerMail";
  mail.className = "designer-secondary";
  mail.textContent = "Per E-Mail anfragen";
  const save = element("button", "designer-secondary", "Vorschau als Bild speichern");
  save.type = "button";
  save.id = "designerSave";
  const cart = element("button", "add-to-cart-btn designer-cart", "In den Warenkorb");
  cart.type = "button";
  cart.id = "designerCart";
  const status = element("p", "designer-status");
  status.id = "designerStatus";
  status.setAttribute("aria-live", "polite");
  actions.append(hint, whatsapp, mail, save, cart, status);
  layout.append(stage, controls);
  panel.append(close, title, layout, actions);
  dialog.append(backdrop, panel);
  document.body.append(dialog);
  backdrop.addEventListener("click", closeDesigner);
  close.addEventListener("click", closeDesigner);
  area.addEventListener("input", function () { setStatus(""); layoutPreview(); });
  dialog.addEventListener("change", function (event) {
    if (event.target && event.target.name) {
      setStatus("");
      layoutPreview();
    }
  });
  save.addEventListener("click", savePreview);
  cart.addEventListener("click", addDesignToCart);
  document.addEventListener("keydown", onDesignerKey, true);
}

function onDesignerKey(event) {
  const dialog = document.getElementById("designerDialog");
  if (!dialog || !dialog.classList.contains("is-open")) return;
  if (event.key === "Escape") {
    event.preventDefault();
    event.stopPropagation();
    closeDesigner();
    return;
  }
  if (event.key !== "Tab") return;
  const nodes = Array.from(dialog.querySelectorAll("button, a[href], textarea, input")).filter(function (node) {
    return !node.disabled;
  });
  if (!nodes.length) return;
  const first = nodes[0];
  const last = nodes[nodes.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function createDesignerButton(product, className) {
  const button = element("button", className, "Selbst gestalten");
  button.type = "button";
  button.addEventListener("click", function () { openDesigner(product, button); });
  return button;
}

function renderPhotoChoices() {
  const box = document.getElementById("designerPhotoChoices");
  box.replaceChildren();
  if (designState.photos.length < 2) return;
  designState.photos.forEach(function (src, index) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "designer-photo-choice" + (index === designState.photoIndex ? " is-selected" : "");
    button.setAttribute("aria-label", "Foto " + (index + 1));
    if (index === designState.photoIndex) button.setAttribute("aria-current", "true");
    const thumb = document.createElement("img");
    thumb.src = src;
    thumb.alt = "";
    button.append(thumb);
    button.addEventListener("click", function () {
      designState.photoIndex = index;
      showCurrentPhoto();
      renderPhotoChoices();
    });
    box.append(button);
  });
}

function showCurrentPhoto() {
  const wrap = document.getElementById("designerPhotoWrap");
  const fallback = document.getElementById("designerFallback");
  const photo = designState.photos[designState.photoIndex];
  if (!photo) {
    wrap.hidden = true;
    wrap.classList.add("is-hidden");
    fallback.classList.remove("is-hidden");
    const config = designConfig(designState.product);
    if (config) drawMock(document.getElementById("designerShape"), config.type);
    layoutPreview();
    return;
  }
  wrap.hidden = false;
  wrap.classList.remove("is-hidden");
  fallback.classList.add("is-hidden");
  const image = document.getElementById("designerPhoto");
  image.alt = designState.product ? designState.product.name : "";
  if (image.getAttribute("src") !== photo) image.src = photo;
  else if (image.complete) layoutPreview();
}

function openDesigner(product, opener) {
  const config = designConfig(product);
  const dialog = document.getElementById("designerDialog");
  if (!config || !dialog) return;
  designState.product = product;
  designState.opener = opener || null;
  designState.photos = productPhotos(product);
  designState.photoIndex = 0;
  document.getElementById("designerTitle").textContent = "Selbst gestalten: " + product.name;
  const field = document.getElementById("designerText");
  field.value = "";
  field.rows = config.lines;
  field.maxLength = config.maxChars;
  dialog.querySelectorAll('input[name="designerFont"]').forEach(function (input, index) { input.checked = index === 0; });
  dialog.querySelectorAll('input[name="designerColor"]').forEach(function (input) { input.checked = input.value === config.ink; });
  dialog.querySelectorAll('input[name="designerSize"]').forEach(function (input) { input.checked = input.value === "mittel"; });
  setStatus("");
  dialog.classList.add("is-open");
  dialog.setAttribute("aria-hidden", "false");
  document.body.classList.add("designer-open");
  renderPhotoChoices();
  ensureFontCss().then(function () {
    showCurrentPhoto();
  });
  field.focus();
}

function closeDesigner() {
  const dialog = document.getElementById("designerDialog");
  if (!dialog) return;
  dialog.classList.remove("is-open");
  dialog.setAttribute("aria-hidden", "true");
  document.body.classList.remove("designer-open");
  if (designState.opener && designState.opener.isConnected) designState.opener.focus();
  designState.opener = null;
}

function designPayload() {
  const config = designConfig(designState.product);
  const field = document.getElementById("designerText");
  const text = config && field ? currentLines(config, field.value).trim() : "";
  return {
    text: text,
    font: selectedChoice("designerFont", DESIGN_FONTS),
    color: selectedChoice("designerColor", DESIGN_COLORS),
    size: selectedChoice("designerSize", DESIGN_SIZES)
  };
}

function addDesignToCart() {
  const payload = designPayload();
  if (!payload.text) {
    setStatus("Schreib zuerst deinen Text.");
    document.getElementById("designerText")?.focus();
    return;
  }
  if (typeof addToCart !== "function" || !designState.product) return;
  addToCart(designState.product, {
    text: payload.text,
    font: payload.font.id,
    fontLabel: payload.font.label,
    color: payload.color.id,
    colorLabel: payload.color.label,
    size: payload.size.id,
    sizeLabel: payload.size.label
  });
  setStatus("Liegt in deinem Warenkorb. Die Gestaltung steht als Notiz dabei.");
}

function savePreview() {
  const payload = designPayload();
  const config = designConfig(designState.product);
  if (!payload.text || !config) {
    setStatus("Schreib zuerst deinen Text.");
    document.getElementById("designerText")?.focus();
    return;
  }
  const load = document.fonts && document.fonts.load
    ? document.fonts.load(payload.font.weight + " " + designState.fitted + 'px "' + payload.font.family + '"')
    : Promise.resolve();
  load.then(function () {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setStatus("Die Vorschau konnte nicht gespeichert werden.");
      return;
    }
    if (designState.mode === "photo") {
      const image = document.getElementById("designerPhoto");
      const scale = Math.min(1, 1200 / image.naturalWidth);
      canvas.width = Math.round(image.naturalWidth * scale);
      canvas.height = Math.round(image.naturalHeight * scale);
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      drawCanvasText(ctx, payload, designState.box, scale);
    } else {
      canvas.width = DESIGN_VIEW.w * 2;
      canvas.height = DESIGN_VIEW.h * 2;
      ctx.scale(2, 2);
      ctx.fillStyle = "#fdf8f6";
      ctx.fillRect(0, 0, DESIGN_VIEW.w, DESIGN_VIEW.h);
      paintCanvasMock(ctx, config.type);
      drawCanvasText(ctx, payload, designState.box, 1);
    }
    canvas.toBlob(function (blob) {
      if (!blob) {
        setStatus("Die Vorschau konnte nicht gespeichert werden.");
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "plottelier-vorschau.png";
      link.click();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      setStatus("Bild gespeichert. Du kannst es der Anfrage anhängen.");
    }, "image/png");
  }).catch(function () {
    setStatus("Die Vorschau konnte nicht gespeichert werden.");
  });
}

function drawCanvasText(ctx, payload, box, scale) {
  if (!box) return;
  const lines = payload.text.split("\n");
  ctx.save();
  ctx.translate((box.x + box.w / 2) * scale, (box.y + box.h / 2) * scale);
  ctx.rotate((box.rotate || 0) * Math.PI / 180);
  ctx.font = payload.font.weight + " " + (designState.fitted * scale) + 'px "' + payload.font.family + '"';
  ctx.fillStyle = payload.color.hex;
  ctx.globalAlpha = 0.94;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const lineHeight = designState.fitted * scale * 1.08;
  const start = -((lines.length - 1) * lineHeight) / 2;
  lines.forEach(function (line, index) {
    ctx.fillText(line, 0, start + index * lineHeight);
  });
  ctx.restore();
}

function paintCanvasMock(ctx, type) {
  ctx.lineJoin = "round";
  if (type === "shirt") {
    ctx.fillStyle = "#f4efe9";
    ctx.strokeStyle = "#d9cfc4";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(108, 86); ctx.lineTo(142, 62); ctx.lineTo(180, 84); ctx.lineTo(218, 62); ctx.lineTo(252, 86);
    ctx.lineTo(292, 112); ctx.lineTo(262, 128); ctx.lineTo(248, 112); ctx.lineTo(248, 214);
    ctx.lineTo(112, 214); ctx.lineTo(112, 112); ctx.lineTo(98, 128); ctx.lineTo(68, 112); ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (type === "schild") {
    roundRect(ctx, 58, 74, 244, 132, 10, "#f7f1e6", "#cbb89a", 3);
    roundRect(ctx, 168, 206, 24, 28, 3, "#cbb89a", "#cbb89a", 1);
  } else if (type === "aufkleber") {
    roundRect(ctx, 64, 78, 232, 124, 22, "#fffdfb", "#e4d5cc", 2);
  } else {
    ctx.strokeStyle = "#d9cfc4";
    ctx.lineWidth = 12;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(238, 98);
    ctx.bezierCurveTo(278, 98, 278, 186, 238, 186);
    ctx.stroke();
    roundRect(ctx, 86, 58, 156, 168, 22, "#f7f3ee", "#e0d5cb", 2);
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#e0d5cb";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(164, 64, 74, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function roundRect(ctx, x, y, w, h, r, fill, stroke, width) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.fill();
  ctx.stroke();
}

buildDialog();
