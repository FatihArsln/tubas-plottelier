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
  if (!["tasse", "shirt", "schild", "aufkleber", "tasche"].includes(raw.type)) return null;
  const maxChars = Math.min(80, Math.max(4, Number(raw.maxChars) || 18));
  const mockup = raw.mockup && MOCKUPS[raw.mockup] ? raw.mockup : (raw.type === "shirt" ? "shirt" : "");
  return {
    type: raw.type,
    maxChars: maxChars,
    lines: raw.lines === 1 ? 1 : 2,
    ink: raw.ink === "weiss" ? "weiss" : "schwarz",
    area: raw.area || null,
    areas: Array.isArray(raw.areas) ? raw.areas : null,
    mockup: mockup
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
  if (placement.active) {
    syncShirtFromField(value);
    const liveShirt = document.getElementById("designerPreviewLive");
    const shirt = garmentColor();
    if (liveShirt) {
      liveShirt.textContent = value.trim()
        ? "Vorschau " + sideLabel(placement.side) + ": " + value.replace(/\n/g, " / ") + ", " + shirt.label
        : "Vorschau ohne Text";
    }
    refreshInquiry();
    return;
  }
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
  if (placement.active) return shirtInquiryBody();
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

const SHIRT_COLORS = [
  { id: "weiss", label: "Weiß", hex: "#f4f4f2" },
  { id: "schwarz", label: "Schwarz", hex: "#1a1a1a" },
  { id: "grau", label: "Grau", hex: "#8a8a8a" },
  { id: "navy", label: "Navy", hex: "#1d2b4a" },
  { id: "rosa", label: "Rosa", hex: "#e7a3b5" },
  { id: "altrosa", label: "Altrosa", hex: "#c47b8a" }
];

const SHIRT_VIEW = { w: 400, h: 480 };
const SHIRT_AREAS = {
  vorne: { x: 128, y: 176, w: 144, h: 180 },
  hinten: { x: 128, y: 148, w: 144, h: 180 }
};
const SHIRT_MAX_BYTES = 10 * 1024 * 1024;
const SHIRT_ART = {
  vorne: {
    body: "M 146 84 C 136 86 124 90 112 94 C 78 108 40 128 22 150 C 10 168 18 190 42 198 C 64 206 88 192 102 178 C 108 170 112 176 114 184 C 118 240 122 310 130 360 C 138 382 164 392 200 394 C 236 392 262 382 270 360 C 278 310 282 240 286 184 C 288 176 292 170 298 178 C 312 192 336 206 358 198 C 382 190 390 168 378 150 C 360 128 322 108 288 94 C 276 90 264 86 254 84 C 254 108 232 122 200 122 C 168 122 146 108 146 84 Z",
    neck: "M 146 84 C 146 108 168 122 200 122 C 232 122 254 108 254 84",
    foldA: "M 154 196 C 146 250 150 320 158 362",
    foldB: "M 246 196 C 254 250 250 320 242 362",
    foldC: "M 200 132 C 188 210 190 300 198 368",
    cuffL: "M 42 198 C 64 206 88 192 102 178",
    cuffR: "M 358 198 C 336 206 312 192 298 178",
    hem: "M 130 360 C 160 382 240 382 270 360"
  },
  hinten: {
    body: "M 150 72 C 138 76 124 82 112 86 C 78 102 40 124 22 146 C 10 164 18 186 42 196 C 64 204 88 190 102 176 C 108 168 112 174 114 182 C 118 238 122 308 130 358 C 138 380 164 390 200 392 C 236 390 262 380 270 358 C 278 308 282 238 286 182 C 288 174 292 168 298 176 C 312 190 336 204 358 196 C 382 186 390 164 378 146 C 360 124 322 102 288 86 C 276 82 262 76 250 72 C 250 90 228 102 200 102 C 172 102 150 90 150 72 Z",
    neck: "M 150 72 C 150 90 172 102 200 102 C 228 102 250 90 250 72",
    foldA: "M 150 160 C 142 240 148 320 156 360",
    foldB: "M 250 160 C 258 240 252 320 244 360",
    foldC: "M 200 86 L 200 372",
    cuffL: "M 42 196 C 64 204 88 190 102 176",
    cuffR: "M 358 196 C 336 204 312 190 298 176",
    hem: "M 130 358 C 160 380 240 380 270 358"
  }
};

const BAG_COLORS = [
  { id: "natur", label: "Natur", hex: "#c6a56a" },
  { id: "schwarz", label: "Schwarz", hex: "#1c1c1c" },
  { id: "weiss", label: "Weiß", hex: "#f6f3ee" }
];
const BAG_BODY = "M 120 228 H 280 A 8 8 0 0 1 288 236 V 416 A 8 8 0 0 1 280 424 H 120 A 8 8 0 0 1 112 416 V 236 A 8 8 0 0 1 120 228 Z";
const BAG_RIM = "M 120 228 H 280 A 8 8 0 0 1 288 236 V 248 H 112 V 236 A 8 8 0 0 1 120 228 Z";
const BAG_HANDLE_L = "M 128 250 L 128 148 C 128 100 176 100 176 148 L 176 250 L 168 250 L 168 152 C 168 112 136 112 136 152 L 136 250 Z";
const BAG_HANDLE_R = "M 224 250 L 224 148 C 224 100 272 100 272 148 L 272 250 L 264 250 L 264 152 C 264 112 232 112 232 152 L 232 250 Z";
const BAG_STITCH = "M 126 234 H 138 M 126 241 H 138 M 128 232 V 243 M 132 232 V 243 M 136 232 V 243 M 166 234 H 178 M 166 241 H 178 M 168 232 V 243 M 172 232 V 243 M 176 232 V 243 M 222 234 H 234 M 222 241 H 234 M 224 232 V 243 M 228 232 V 243 M 232 232 V 243 M 262 234 H 274 M 262 241 H 274 M 264 232 V 243 M 268 232 V 243 M 272 232 V 243";
const WEAVE_TILE = "M 0 1.6 H 2.1 M 3.3 4.5 H 6 M 1.3 0 V 2.1 M 4.6 3.1 V 6";
const BAG_AREAS = {
  vorne: { x: 140, y: 262, w: 120, h: 146 },
  hinten: { x: 140, y: 262, w: 120, h: 146 }
};
const BAG_ART = {
  vorne: {
    body: BAG_BODY,
    handleL: BAG_HANDLE_L,
    handleR: BAG_HANDLE_R,
    weave: BAG_BODY,
    rim: BAG_RIM,
    stitch: BAG_STITCH
  },
  hinten: {
    body: BAG_BODY,
    handleL: BAG_HANDLE_L,
    handleR: BAG_HANDLE_R,
    weave: BAG_BODY,
    rim: BAG_RIM,
    stitch: BAG_STITCH,
    seam: "M 200 254 L 200 408"
  }
};
const MOCKUPS = {
  shirt: {
    colors: SHIRT_COLORS,
    defaultColor: "weiss",
    defaultFoil: "schwarz",
    colorLegend: "Shirt-Farbe",
    areas: SHIRT_AREAS,
    art: SHIRT_ART,
    places: { vorne: "Brust", hinten: "Rücken" },
    aria: { vorne: "T-Shirt Vorderseite", hinten: "T-Shirt Rückseite" },
    note: "Gestrichelter Bereich: etwa 28 × 35 cm.",
    shadow: { cx: 200, cy: 412, rx: 108, ry: 12, opacity: 0.08 },
    stroke: 2
  },
  tasche: {
    colors: BAG_COLORS,
    defaultColor: "natur",
    defaultFoil: "schwarz",
    colorLegend: "Taschenfarbe",
    areas: BAG_AREAS,
    art: BAG_ART,
    places: { vorne: "Vorderseite", hinten: "Rückseite" },
    aria: { vorne: "Jutetasche Vorderseite", hinten: "Jutetasche Rückseite" },
    note: "Gestrichelter Bereich auf der Tasche.",
    shadow: { cx: 200, cy: 440, rx: 74, ry: 4.5, opacity: 0.055 },
    stroke: 1.4,
    depth: false
  }
};
const MOCKUP_DECO = [
  { id: "bagHandleL", key: "handleL", mode: "under" },
  { id: "bagHandleR", key: "handleR", mode: "under" },
  { id: "shirtFoldA", key: "foldA", width: 3, ink: "line" },
  { id: "shirtFoldB", key: "foldB", width: 3, ink: "line" },
  { id: "shirtFoldC", key: "foldC", width: 2.4, ink: "line" },
  { id: "shirtNeck", key: "neck", width: 9, ink: "shade" },
  { id: "shirtCuffL", key: "cuffL", width: 8, ink: "shade" },
  { id: "shirtCuffR", key: "cuffR", width: 8, ink: "shade" },
  { id: "shirtHem", key: "hem", width: 4, ink: "shade" },
  { id: "bagWeave", key: "weave", mode: "pattern" },
  { id: "bagRim", key: "rim", mode: "solid" },
  { id: "bagStitch", key: "stitch", width: 1.05, ink: "stitch" },
  { id: "bagSeam", key: "seam", width: 1.15, ink: "line" }
];

const placement = {
  active: false,
  profile: null,
  side: "vorne",
  selectedId: null,
  foilManual: false,
  shirtId: "weiss",
  seq: 1,
  sides: { vorne: { items: [] }, hinten: { items: [] } }
};

let placeDrag = null;
let measureCtx = null;

function isShirtMockup(config) {
  return !!(config && MOCKUPS[config.mockup]);
}

function fontById(id) {
  return DESIGN_FONTS.find(function (font) { return font.id === id; }) || DESIGN_FONTS[0];
}

function colorById(id) {
  return DESIGN_COLORS.find(function (color) { return color.id === id; }) || DESIGN_COLORS[0];
}

function hexRgb(hex) {
  const n = parseInt(String(hex).slice(1), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function mixHex(hex, other, amount) {
  const a = hexRgb(hex);
  const b = hexRgb(other);
  const channel = function (key) { return Math.round(a[key] + (b[key] - a[key]) * amount); };
  return "#" + [channel("r"), channel("g"), channel("b")].map(function (value) {
    return value.toString(16).padStart(2, "0");
  }).join("");
}

function isDarkHex(hex) {
  const color = hexRgb(hex);
  return color.r * 0.299 + color.g * 0.587 + color.b * 0.114 < 145;
}

function setRadio(name, value) {
  document.querySelectorAll('#designerDialog input[name="' + name + '"]').forEach(function (input) {
    input.checked = input.value === value;
  });
}

function activeProfile() {
  return placement.profile || MOCKUPS.shirt;
}

function garmentColor() {
  return selectedChoice("designerShirt", activeProfile().colors);
}

function shirtArea(side) {
  const areas = activeProfile().areas;
  return areas[side] || areas.vorne;
}

function currentItems() {
  return placement.sides[placement.side].items;
}

function placementItem(id) {
  if (!id) return null;
  const lists = [currentItems(), placement.sides.vorne.items, placement.sides.hinten.items];
  for (let index = 0; index < lists.length; index += 1) {
    const found = lists[index].find(function (item) { return item.id === id; });
    if (found) return found;
  }
  return null;
}

function sideLabel(side) {
  return side === "hinten" ? "Hinten" : "Vorne";
}

function roughPosition(item, side) {
  const places = activeProfile().places;
  const place = places[side] || places.vorne;
  const horizontal = item.nx < 0.4 ? "links" : item.nx > 0.6 ? "rechts" : "mittig";
  const vertical = item.ny < 0.38 ? "oben" : item.ny > 0.62 ? "unten" : "";
  if (horizontal === "mittig" && !vertical) return place + " mittig";
  const bits = [];
  if (horizontal !== "mittig") bits.push(horizontal);
  else if (vertical) bits.push("mittig");
  if (vertical) bits.push(vertical);
  return place + " " + bits.join(" ");
}

function textWidth(line, font, size) {
  if (!measureCtx) measureCtx = document.createElement("canvas").getContext("2d");
  measureCtx.font = font.weight + " " + size + 'px "' + font.family + '"';
  return measureCtx.measureText(line || " ").width;
}

function itemMetrics(item, area) {
  const cx = area.x + item.nx * area.w;
  const cy = area.y + item.ny * area.h;
  if (item.kind === "image") {
    const w = item.nw * area.w;
    const h = w / (item.aspect || 1);
    return { cx: cx, cy: cy, w: w, h: h, fontSize: 0, lines: [] };
  }
  const font = fontById(item.fontId);
  const lines = String(item.text || " ").split("\n");
  const target = Math.max(12, item.nw * area.w);
  const sample = 80;
  const widest = Math.max.apply(null, lines.map(function (line) { return textWidth(line, font, sample); }));
  const fontSize = Math.max(8, widest > 0 ? sample * (target / widest) : 28);
  const w = Math.max.apply(null, lines.map(function (line) { return textWidth(line, font, fontSize); }));
  const h = lines.length * fontSize * 1.15;
  return { cx: cx, cy: cy, w: Math.max(w, 8), h: h, fontSize: fontSize, lines: lines };
}

function rotatedBounds(box, rotate) {
  const rad = (rotate || 0) * Math.PI / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    w: Math.abs(box.w * cos) + Math.abs(box.h * sin),
    h: Math.abs(box.w * sin) + Math.abs(box.h * cos)
  };
}

function clampItem(item, area) {
  item.nw = Math.min(1, Math.max(0.18, item.nw || 0.7));
  item.rotate = Math.max(-180, Math.min(180, item.rotate || 0));
  let guard = 0;
  let box = itemMetrics(item, area);
  let bounds = rotatedBounds(box, item.rotate);
  while (guard < 14 && (bounds.w > area.w || bounds.h > area.h)) {
    item.nw *= 0.9;
    box = itemMetrics(item, area);
    bounds = rotatedBounds(box, item.rotate);
    guard += 1;
  }
  const minX = bounds.w / 2 / area.w;
  const minY = bounds.h / 2 / area.h;
  if (minX >= 0.5) item.nx = 0.5;
  else item.nx = Math.min(1 - minX, Math.max(minX, item.nx));
  if (minY >= 0.5) item.ny = 0.5;
  else item.ny = Math.min(1 - minY, Math.max(minY, item.ny));
}

function clientToSvg(svg, x, y) {
  const point = svg.createSVGPoint();
  point.x = x;
  point.y = y;
  const matrix = svg.getScreenCTM();
  if (!matrix) return { x: 0, y: 0 };
  const local = point.matrixTransform(matrix.inverse());
  return { x: local.x, y: local.y };
}

function resetPlacement() {
  ["vorne", "hinten"].forEach(function (side) {
    placement.sides[side].items.forEach(function (item) {
      if (item.url) URL.revokeObjectURL(item.url);
    });
    placement.sides[side].items = [];
  });
  placement.selectedId = null;
  placement.side = "vorne";
  placement.foilManual = false;
  placement.shirtId = "weiss";
  placement.profile = null;
  placeDrag = null;
}

function setStageMode(mode) {
  const photo = document.getElementById("designerPhotoWrap");
  const fallback = document.getElementById("designerFallback");
  const shirt = document.getElementById("designerShirt");
  photo.hidden = mode !== "photo";
  photo.classList.toggle("is-hidden", mode !== "photo");
  fallback.classList.toggle("is-hidden", mode !== "fallback");
  shirt.classList.toggle("is-hidden", mode !== "shirt");
  document.getElementById("designerSides").hidden = mode !== "shirt";
  document.getElementById("designerShirtColors").hidden = mode !== "shirt";
  document.getElementById("designerImageBlock").hidden = mode !== "shirt";
  document.getElementById("designerPlaceTools").hidden = mode !== "shirt";
  document.getElementById("designerSizeChoice").hidden = mode === "shirt";
}

function weaveStroke(hex) {
  if (isDarkHex(hex)) return "rgba(255,255,255,0.14)";
  if (String(hex).toLowerCase() === "#f6f3ee") return "rgba(80,70,60,0.11)";
  return "rgba(92,60,24,0.16)";
}

function stitchStroke(hex) {
  return isDarkHex(hex) ? "rgba(255,255,255,0.7)" : "rgba(62,40,16,0.7)";
}

function setShirtPath(id, d, stroke, width) {
  const node = document.getElementById(id);
  if (!node) return;
  if (!d) {
    node.setAttribute("d", "");
    node.setAttribute("visibility", "hidden");
    return;
  }
  node.removeAttribute("visibility");
  node.setAttribute("d", d);
  node.setAttribute("stroke", stroke);
  node.setAttribute("stroke-width", String(width));
  node.setAttribute("fill", "none");
}

function paintDeco(slot, art, color, shade, line) {
  const node = document.getElementById(slot.id);
  if (!node) return;
  const d = art[slot.key] || "";
  if (!d) {
    node.setAttribute("d", "");
    node.setAttribute("visibility", "hidden");
    return;
  }
  node.removeAttribute("visibility");
  node.setAttribute("d", d);
  if (slot.mode === "pattern") {
    const mark = document.getElementById("juteWeaveMark");
    if (mark) mark.setAttribute("stroke", weaveStroke(color.hex));
    node.setAttribute("fill", "url(#juteWeave)");
    node.setAttribute("stroke", "none");
    return;
  }
  if (slot.mode === "under" || slot.mode === "solid") {
    node.setAttribute("fill", shade);
    node.setAttribute("stroke", "none");
    return;
  }
  node.setAttribute("fill", "none");
  node.setAttribute("stroke", slot.ink === "stitch" ? stitchStroke(color.hex) : (slot.ink === "shade" ? shade : line));
  node.setAttribute("stroke-width", String(slot.width));
}

function decoStroke(kind, color, shade, line) {
  if (kind === "stitch") return stitchStroke(color.hex);
  if (kind === "weave") return weaveStroke(color.hex);
  return kind === "shade" ? shade : line;
}

function paintShirt() {
  const profile = activeProfile();
  const art = profile.art[placement.side] || profile.art.vorne;
  const color = garmentColor();
  const dark = isDarkHex(color.hex);
  const shade = dark ? mixHex(color.hex, "#ffffff", 0.18) : mixHex(color.hex, "#000000", 0.16);
  const line = dark ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.16)";
  const body = document.getElementById("shirtBody");
  const depth = document.getElementById("shirtDepth");
  MOCKUP_DECO.forEach(function (slot) {
    if (slot.mode === "under") paintDeco(slot, art, color, shade, line);
  });
  body.setAttribute("d", art.body);
  body.setAttribute("fill", color.hex);
  body.setAttribute("stroke", shade);
  body.setAttribute("stroke-width", String(profile.stroke || 2));
  if (profile.depth === false) {
    depth.setAttribute("d", "");
    depth.setAttribute("visibility", "hidden");
  } else {
    depth.removeAttribute("visibility");
    depth.setAttribute("d", art.body);
  }
  MOCKUP_DECO.forEach(function (slot) {
    if (slot.mode !== "under") paintDeco(slot, art, color, shade, line);
  });
  const shadow = document.getElementById("shirtShadow");
  if (shadow) {
    shadow.setAttribute("cx", String(profile.shadow.cx));
    shadow.setAttribute("cy", String(profile.shadow.cy));
    shadow.setAttribute("rx", String(profile.shadow.rx));
    shadow.setAttribute("ry", String(profile.shadow.ry));
    shadow.setAttribute("opacity", String(profile.shadow.opacity == null ? 0.08 : profile.shadow.opacity));
  }
  const area = shirtArea(placement.side);
  const guide = document.getElementById("shirtGuide");
  guide.setAttribute("x", String(area.x));
  guide.setAttribute("y", String(area.y));
  guide.setAttribute("width", String(area.w));
  guide.setAttribute("height", String(area.h));
  guide.setAttribute("stroke", dark ? "#ffffff" : "#3d3d3d");
  guide.setAttribute("opacity", dark ? "0.9" : "0.5");
  const clip = document.getElementById("shirtClipRect");
  clip.setAttribute("x", String(area.x));
  clip.setAttribute("y", String(area.y));
  clip.setAttribute("width", String(area.w));
  clip.setAttribute("height", String(area.h));
  const labels = profile.aria;
  document.getElementById("designerShirt").setAttribute("aria-label", placement.side === "hinten" ? labels.hinten : labels.vorne);
}

function ensureGroup(item) {
  const layer = document.getElementById("shirtItems");
  let group = layer.querySelector('[data-id="' + item.id + '"]');
  if (group) return group;
  group = svgNode("g", { class: "place-item", "data-id": item.id, "data-kind": item.kind });
  group.append(svgNode("rect", { class: "place-hit", fill: "transparent" }));
  if (item.kind === "text") {
    group.append(svgNode("text", { class: "place-text", "text-anchor": "middle", "dominant-baseline": "middle" }));
  } else {
    group.append(svgNode("image", { class: "place-image" }));
  }
  group.append(svgNode("rect", { class: "place-frame" }));
  group.append(svgNode("circle", { class: "place-scale", r: "12" }));
  group.addEventListener("pointerdown", onPlacePointerDown);
  group.addEventListener("pointermove", onPlacePointerMove);
  group.addEventListener("pointerup", onPlacePointerUp);
  group.addEventListener("pointercancel", onPlacePointerUp);
  layer.append(group);
  return group;
}

function paintItem(group, item) {
  const area = shirtArea(placement.side);
  const box = itemMetrics(item, area);
  group.setAttribute("transform", "translate(" + box.cx + " " + box.cy + ") rotate(" + (item.rotate || 0) + ")");
  group.setAttribute("class", "place-item" + (item.id === placement.selectedId ? " is-selected" : ""));
  group.setAttribute("data-nx", String(Math.round(item.nx * 1000) / 1000));
  group.setAttribute("data-ny", String(Math.round(item.ny * 1000) / 1000));
  group.setAttribute("data-nw", String(Math.round(item.nw * 1000) / 1000));
  const hit = group.querySelector(".place-hit");
  hit.setAttribute("x", String(-box.w / 2));
  hit.setAttribute("y", String(-box.h / 2));
  hit.setAttribute("width", String(Math.max(box.w, 24)));
  hit.setAttribute("height", String(Math.max(box.h, 24)));
  if (item.kind === "text") {
    const text = group.querySelector(".place-text");
    const font = fontById(item.fontId);
    const color = colorById(item.colorId);
    text.setAttribute("font-family", '"' + font.family + '"');
    text.setAttribute("font-weight", String(font.weight));
    text.setAttribute("font-size", String(Math.round(box.fontSize * 10) / 10));
    text.setAttribute("fill", color.hex);
    text.setAttribute("opacity", "0.94");
    text.replaceChildren();
    box.lines.forEach(function (line, index) {
      const span = svgNode("tspan", {
        x: "0",
        y: String((index - (box.lines.length - 1) / 2) * box.fontSize * 1.12)
      });
      span.textContent = line || " ";
      text.append(span);
    });
  } else {
    const image = group.querySelector(".place-image");
    image.setAttribute("href", item.url);
    image.setAttribute("x", String(-box.w / 2));
    image.setAttribute("y", String(-box.h / 2));
    image.setAttribute("width", String(box.w));
    image.setAttribute("height", String(box.h));
    image.setAttribute("preserveAspectRatio", "xMidYMid meet");
  }
  const frame = group.querySelector(".place-frame");
  frame.setAttribute("x", String(-box.w / 2));
  frame.setAttribute("y", String(-box.h / 2));
  frame.setAttribute("width", String(box.w));
  frame.setAttribute("height", String(box.h));
  frame.setAttribute("rx", "4");
  const handle = group.querySelector(".place-scale");
  handle.setAttribute("cx", String(box.w / 2));
  handle.setAttribute("cy", String(box.h / 2));
}

function renderItems() {
  const layer = document.getElementById("shirtItems");
  const items = currentItems();
  const ids = items.map(function (item) { return item.id; });
  Array.from(layer.children).forEach(function (node) {
    if (ids.indexOf(node.getAttribute("data-id")) === -1) node.remove();
  });
  items.forEach(function (item) { paintItem(ensureGroup(item), item); });
  syncPlaceTools();
}

function syncPlaceTools() {
  const item = placementItem(placement.selectedId);
  const size = document.getElementById("designerElementSize");
  const rotate = document.getElementById("designerElementRotate");
  const remove = document.getElementById("designerRemove");
  const enabled = !!(placement.active && item);
  size.disabled = !enabled;
  rotate.disabled = !enabled;
  remove.disabled = !enabled;
  if (!item) return;
  size.value = String(Math.round(item.nw * 100));
  rotate.value = String(Math.round(item.rotate || 0));
}

function syncShirtFromField(value) {
  const shirt = garmentColor();
  if (shirt.id !== placement.shirtId) {
    placement.shirtId = shirt.id;
    if (!placement.foilManual) setRadio("designerColor", isDarkHex(shirt.hex) ? "weiss" : "schwarz");
  }
  const font = selectedChoice("designerFont", DESIGN_FONTS);
  const color = selectedChoice("designerColor", DESIGN_COLORS);
  const items = currentItems();
  let item = items.find(function (entry) { return entry.kind === "text"; });
  if (!value.trim()) {
    if (item) removePlacement(item.id, false);
    paintShirt();
    renderItems();
    return;
  }
  if (!item) {
    item = {
      id: "p" + placement.seq,
      kind: "text",
      nx: 0.5,
      ny: 0.42,
      nw: 0.78,
      rotate: 0,
      text: value,
      fontId: font.id,
      colorId: color.id
    };
    placement.seq += 1;
    items.push(item);
    placement.selectedId = item.id;
  } else {
    item.text = value;
    item.fontId = font.id;
    item.colorId = color.id;
  }
  clampItem(item, shirtArea(placement.side));
  paintShirt();
  renderItems();
}

function removePlacement(id, keepSelection) {
  ["vorne", "hinten"].forEach(function (side) {
    const list = placement.sides[side].items;
    const index = list.findIndex(function (item) { return item.id === id; });
    if (index === -1) return;
    if (list[index].url) URL.revokeObjectURL(list[index].url);
    list.splice(index, 1);
  });
  if (!keepSelection && placement.selectedId === id) placement.selectedId = null;
}

function onPlacePointerDown(event) {
  if (!placement.active) return;
  const group = event.currentTarget;
  event.preventDefault();
  event.stopPropagation();
  const id = group.getAttribute("data-id");
  const item = placementItem(id);
  if (!item) return;
  placement.selectedId = id;
  placeDrag = {
    id: id,
    pointerId: event.pointerId,
    mode: event.target.closest(".place-scale") ? "scale" : "move",
    x: event.clientX,
    y: event.clientY,
    nx: item.nx,
    ny: item.ny,
    nw: item.nw,
    side: placement.side
  };
  try { group.setPointerCapture(event.pointerId); } catch (error) { /* synthetische Events */ }
  paintItem(group, item);
  syncPlaceTools();
  const shirt = document.getElementById("designerShirt");
  if (shirt && document.activeElement !== shirt) shirt.focus({ preventScroll: true });
}

function onPlacePointerMove(event) {
  if (!placeDrag || event.pointerId !== placeDrag.pointerId) return;
  event.preventDefault();
  const item = placementItem(placeDrag.id);
  const area = shirtArea(placeDrag.side);
  const svg = document.getElementById("designerShirt");
  if (!item || !svg) return;
  const start = clientToSvg(svg, placeDrag.x, placeDrag.y);
  const now = clientToSvg(svg, event.clientX, event.clientY);
  if (placeDrag.mode === "move") {
    item.nx = placeDrag.nx + (now.x - start.x) / area.w;
    item.ny = placeDrag.ny + (now.y - start.y) / area.h;
  } else {
    const cx = area.x + placeDrag.nx * area.w;
    const cy = area.y + placeDrag.ny * area.h;
    const startDist = Math.max(12, Math.hypot(start.x - cx, start.y - cy));
    const dist = Math.hypot(now.x - cx, now.y - cy);
    item.nw = placeDrag.nw * (dist / startDist);
  }
  clampItem(item, area);
  paintItem(ensureGroup(item), item);
  syncPlaceTools();
  refreshInquiry();
}

function onPlacePointerUp(event) {
  if (!placeDrag || event.pointerId !== placeDrag.pointerId) return;
  placeDrag = null;
  refreshInquiry();
}

function onShirtBackground(event) {
  if (event.target.closest(".place-item")) return;
  placement.selectedId = null;
  renderItems();
}

function nudgeSelected(dx, dy) {
  const item = placementItem(placement.selectedId);
  if (!item) return;
  item.nx += dx;
  item.ny += dy;
  clampItem(item, shirtArea(placement.side));
  paintItem(ensureGroup(item), item);
  syncPlaceTools();
  refreshInquiry();
}

function setShirtSide(side, keepField) {
  placement.side = side;
  const text = currentItems().find(function (item) { return item.kind === "text"; });
  const field = document.getElementById("designerText");
  if (!keepField) field.value = text ? text.text : "";
  placement.selectedId = text ? text.id : null;
  if (text) {
    setRadio("designerFont", text.fontId);
    setRadio("designerColor", text.colorId);
  }
  document.querySelectorAll(".designer-side").forEach(function (button) {
    const on = button.getAttribute("data-side") === side;
    button.classList.toggle("is-selected", on);
    button.setAttribute("aria-pressed", on ? "true" : "false");
  });
  paintShirt();
  renderItems();
  const counter = document.getElementById("designerCount");
  const config = designConfig(designState.product);
  if (counter && config) counter.textContent = field.value.length + " / " + config.maxChars;
  document.querySelectorAll(".designer-font-sample").forEach(function (sample) {
    sample.textContent = field.value.trim() || "Dein Text";
  });
  refreshInquiry();
}

function fillGarmentColors(profile) {
  const field = document.getElementById("designerShirtColors");
  field.replaceChildren();
  field.append(element("legend", null, profile.colorLegend));
  const row = element("div", "designer-colors");
  profile.colors.forEach(function (item) {
    const label = element("label", "designer-option designer-swatch-option");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "designerShirt";
    input.value = item.id;
    input.checked = item.id === profile.defaultColor;
    const mark = element("span", "color-swatch swatch-garment-" + item.id);
    mark.setAttribute("aria-hidden", "true");
    label.append(input, mark, element("span", "swatch-name", item.label));
    row.append(label);
  });
  field.append(row);
}

function startShirt() {
  const config = designConfig(designState.product);
  const profile = MOCKUPS[config && config.mockup] || MOCKUPS.shirt;
  resetPlacement();
  placement.active = true;
  placement.profile = profile;
  fillGarmentColors(profile);
  setRadio("designerShirt", profile.defaultColor);
  setRadio("designerColor", profile.defaultFoil);
  placement.foilManual = false;
  placement.shirtId = profile.defaultColor;
  const note = document.getElementById("designerAreaNote");
  if (note) note.textContent = profile.note;
  setStageMode("shirt");
  document.getElementById("shirtItems").replaceChildren();
  ensureFontCss().then(function () { setShirtSide("vorne", true); });
}

function stopShirt() {
  if (placement.active || document.getElementById("designerShirt")) resetPlacement();
  placement.active = false;
  const shirt = document.getElementById("designerShirt");
  if (!shirt) return;
  setStageMode("fallback");
  shirt.classList.add("is-hidden");
}

function shirtHasImage() {
  return ["vorne", "hinten"].some(function (side) {
    return placement.sides[side].items.some(function (item) { return item.kind === "image"; });
  });
}

function shirtInquiryBody() {
  const product = designState.product;
  const price = product && typeof formatPrice === "function" ? formatPrice(product) : "";
  const profile = activeProfile();
  const shirt = garmentColor();
  const sides = ["vorne", "hinten"].filter(function (side) { return placement.sides[side].items.length; });
  const lines = [
    "Hallo, ich möchte etwas gestalten lassen.",
    "Produkt: " + (product ? product.name : "—") + (price ? " (" + price + ")" : ""),
    profile.colorLegend + ": " + shirt.label,
    "Seiten: " + (sides.length ? sides.map(sideLabel).join(" und ") : "—")
  ];
  sides.forEach(function (side) {
    lines.push("");
    lines.push(sideLabel(side) + ":");
    placement.sides[side].items.forEach(function (item) {
      if (item.kind === "text") {
        lines.push("Text: " + item.text.replace(/\n/g, " / "));
        lines.push("Schrift: " + fontById(item.fontId).label);
        lines.push("Folienfarbe: " + colorById(item.colorId).label);
        lines.push("Position: " + roughPosition(item, side));
      } else {
        lines.push("Bild-Position: " + roughPosition(item, side));
      }
    });
  });
  if (shirtHasImage()) lines.push("Bild schicke ich als Anhang");
  return lines.join("\n");
}

function shirtDesignRecord() {
  const texts = [];
  const places = [];
  let font = null;
  let color = null;
  ["vorne", "hinten"].forEach(function (side) {
    placement.sides[side].items.forEach(function (item) {
      places.push(roughPosition(item, side));
      if (item.kind !== "text") return;
      texts.push(item.text.replace(/\n/g, " / "));
      font = font || fontById(item.fontId);
      color = color || colorById(item.colorId);
    });
  });
  const shirt = garmentColor();
  const image = shirtHasImage();
  return {
    text: texts.join(" / ") || (image ? "Motiv" : ""),
    font: font,
    color: color,
    shirt: shirt,
    place: places.join(", "),
    imageNote: image ? "Bild schicke ich als Anhang" : ""
  };
}

function addShirtToCart() {
  const record = shirtDesignRecord();
  if (!record.text && !record.imageNote) {
    setStatus("Schreib zuerst deinen Text oder füge ein Bild hinzu.");
    document.getElementById("designerText").focus();
    return;
  }
  if (typeof addToCart !== "function" || !designState.product) return;
  addToCart(designState.product, {
    text: record.text,
    font: record.font ? record.font.id : "",
    fontLabel: record.font ? record.font.label : "",
    color: record.color ? record.color.id : "",
    colorLabel: record.color ? record.color.label : "",
    size: "eigen",
    sizeLabel: "Eigene Größe",
    shirt: record.shirt.id,
    shirtLabel: record.shirt.label,
    garmentLegend: activeProfile().colorLegend,
    place: record.place,
    imageNote: record.imageNote
  });
  setStatus("Liegt in deinem Warenkorb. Die Gestaltung steht als Notiz dabei.");
}

function onShirtFile(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = "";
  if (!file || !placement.active) return;
  const allowed = /image\/(png|jpeg|svg\+xml)/.test(file.type) || /\.(png|jpe?g|svg)$/i.test(file.name);
  if (!allowed) {
    setStatus("Bitte ein PNG, JPG oder SVG wählen.");
    return;
  }
  if (file.size > SHIRT_MAX_BYTES) {
    setStatus("Das Bild ist größer als 10 MB.");
    return;
  }
  if (currentItems().length >= 6) {
    setStatus("Auf dieser Seite ist kein Platz für mehr Elemente.");
    return;
  }
  const side = placement.side;
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.onload = function () {
    if (!placement.active) {
      URL.revokeObjectURL(url);
      return;
    }
    const item = {
      id: "p" + placement.seq,
      kind: "image",
      url: url,
      image: image,
      aspect: image.naturalWidth > 0 && image.naturalHeight > 0 ? image.naturalWidth / image.naturalHeight : 1,
      nx: 0.5,
      ny: 0.68,
      nw: 0.46,
      rotate: 0
    };
    placement.seq += 1;
    placement.sides[side].items.push(item);
    clampItem(item, shirtArea(side));
    if (placement.side === side) {
      placement.selectedId = item.id;
      renderItems();
    }
    refreshInquiry();
    setStatus("");
  };
  image.onerror = function () {
    URL.revokeObjectURL(url);
    setStatus("Das Bild konnte nicht gelesen werden.");
  };
  image.src = url;
}

function juteTile(hex) {
  const tile = document.createElement("canvas");
  tile.width = 6;
  tile.height = 6;
  const pen = tile.getContext("2d");
  pen.strokeStyle = weaveStroke(hex);
  pen.lineWidth = 0.4;
  pen.stroke(new Path2D(WEAVE_TILE));
  return tile;
}

function drawCanvasPath(ctx, d, fill, stroke, width) {
  const path = new Path2D(d);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(path);
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke(path);
  }
}

function renderShirtCanvas(side) {
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = SHIRT_VIEW.w * scale;
  canvas.height = SHIRT_VIEW.h * scale;
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.fillStyle = "#f4efe9";
  ctx.fillRect(0, 0, SHIRT_VIEW.w, SHIRT_VIEW.h);
  const profile = activeProfile();
  const shadow = profile.shadow;
  ctx.fillStyle = "rgba(0,0,0," + (shadow.opacity == null ? 0.08 : shadow.opacity) + ")";
  ctx.beginPath();
  ctx.ellipse(shadow.cx, shadow.cy, shadow.rx, shadow.ry, 0, 0, Math.PI * 2);
  ctx.fill();
  const art = profile.art[side] || profile.art.vorne;
  const color = garmentColor();
  const dark = isDarkHex(color.hex);
  const shade = dark ? mixHex(color.hex, "#ffffff", 0.18) : mixHex(color.hex, "#000000", 0.16);
  const line = dark ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.16)";
  MOCKUP_DECO.forEach(function (slot) {
    if (slot.mode !== "under" || !art[slot.key]) return;
    drawCanvasPath(ctx, art[slot.key], shade, null, 0);
  });
  if (profile.depth !== false) {
    ctx.save();
    ctx.translate(0, 6);
    drawCanvasPath(ctx, art.body, "rgba(0,0,0,0.08)", null, 0);
    ctx.restore();
  }
  drawCanvasPath(ctx, art.body, color.hex, shade, profile.stroke || 2);
  const tile = juteTile(color.hex);
  const pattern = ctx.createPattern(tile, "repeat");
  MOCKUP_DECO.forEach(function (slot) {
    if (!art[slot.key] || slot.mode === "under") return;
    if (slot.mode === "pattern") {
      ctx.fillStyle = pattern;
      ctx.fill(new Path2D(art[slot.key]));
      return;
    }
    if (slot.mode === "solid") {
      drawCanvasPath(ctx, art[slot.key], shade, null, 0);
      return;
    }
    drawCanvasPath(ctx, art[slot.key], null, decoStroke(slot.ink, color, shade, line), slot.width);
  });
  const area = shirtArea(side);
  ctx.save();
  ctx.beginPath();
  ctx.rect(area.x, area.y, area.w, area.h);
  ctx.clip();
  placement.sides[side].items.forEach(function (item) {
    const box = itemMetrics(item, area);
    ctx.save();
    ctx.translate(box.cx, box.cy);
    ctx.rotate((item.rotate || 0) * Math.PI / 180);
    if (item.kind === "image" && item.image) {
      ctx.drawImage(item.image, -box.w / 2, -box.h / 2, box.w, box.h);
    } else if (item.kind === "text") {
      const font = fontById(item.fontId);
      const foil = colorById(item.colorId);
      ctx.font = font.weight + " " + box.fontSize + 'px "' + font.family + '"';
      ctx.fillStyle = foil.hex;
      ctx.globalAlpha = 0.94;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      box.lines.forEach(function (lineText, index) {
        const y = (index - (box.lines.length - 1) / 2) * box.fontSize * 1.12;
        ctx.fillText(lineText || " ", 0, y);
      });
    }
    ctx.restore();
  });
  ctx.restore();
  return canvas;
}

function downloadCanvas(canvas, filename) {
  return new Promise(function (resolve, reject) {
    canvas.toBlob(function (blob) {
      if (!blob) {
        reject(new Error("png"));
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
      resolve();
    }, "image/png");
  });
}

function saveShirtPreviews() {
  const sides = ["vorne", "hinten"].filter(function (side) { return placement.sides[side].items.length; });
  if (!sides.length) {
    setStatus("Schreib zuerst deinen Text oder füge ein Bild hinzu.");
    return;
  }
  const loads = [];
  sides.forEach(function (side) {
    placement.sides[side].items.forEach(function (item) {
      if (item.kind !== "text") return;
      const font = fontById(item.fontId);
      if (document.fonts && document.fonts.load) loads.push(document.fonts.load(font.weight + ' 80px "' + font.family + '"'));
    });
  });
  Promise.all(loads).then(function () {
    let chain = Promise.resolve();
    sides.forEach(function (side, index) {
      chain = chain.then(function () {
        return downloadCanvas(renderShirtCanvas(side), side === "hinten" ? "plottelier-entwurf-hinten.png" : "plottelier-entwurf-vorne.png");
      }).then(function () {
        if (index < sides.length - 1) return new Promise(function (resolve) { setTimeout(resolve, 350); });
      });
    });
    return chain;
  }).then(function () {
    setStatus(sides.length > 1 ? "Vorschau gespeichert: Vorderseite und Rückseite." : "Vorschau gespeichert.");
  }).catch(function () {
    setStatus("Die Vorschau konnte nicht gespeichert werden.");
  });
}

function buildShirtSvg() {
  const svg = svgNode("svg", {
    id: "designerShirt",
    class: "designer-shirt is-hidden",
    viewBox: "0 0 " + SHIRT_VIEW.w + " " + SHIRT_VIEW.h,
    tabindex: "0",
    role: "group",
    "aria-label": "T-Shirt Vorderseite"
  });
  svg.append(svgNode("rect", { class: "shirt-deco", width: "400", height: "480", fill: "#f4efe9" }));
  svg.append(svgNode("ellipse", { id: "shirtShadow", class: "shirt-deco", cx: "200", cy: "412", rx: "108", ry: "12", fill: "#000", opacity: "0.08" }));
  svg.append(svgNode("path", { id: "bagHandleL", class: "shirt-deco" }));
  svg.append(svgNode("path", { id: "bagHandleR", class: "shirt-deco" }));
  svg.append(svgNode("path", { id: "shirtDepth", class: "shirt-deco", fill: "#000", opacity: "0.08", transform: "translate(0 6)" }));
  svg.append(svgNode("path", { id: "shirtBody", class: "shirt-deco" }));
  ["shirtFoldA", "shirtFoldB", "shirtFoldC", "shirtNeck", "shirtCuffL", "shirtCuffR", "shirtHem", "bagWeave", "bagRim", "bagStitch", "bagSeam"].forEach(function (id) {
    svg.append(svgNode("path", { id: id, class: "shirt-deco", "stroke-linecap": "round", "stroke-linejoin": "round" }));
  });
  svg.append(svgNode("rect", {
    id: "shirtGuide",
    class: "designer-guide",
    fill: "none",
    "stroke-width": "2",
    "stroke-dasharray": "8 6",
    rx: "8"
  }));
  const defs = svgNode("defs", {});
  const pattern = svgNode("pattern", { id: "juteWeave", width: "6", height: "6", patternUnits: "userSpaceOnUse" });
  pattern.append(svgNode("path", { id: "juteWeaveMark", d: WEAVE_TILE, fill: "none", "stroke-width": "0.4" }));
  defs.append(pattern);
  const clip = svgNode("clipPath", { id: "shirtClip" });
  clip.append(svgNode("rect", { id: "shirtClipRect" }));
  defs.append(clip);
  svg.append(defs);
  svg.append(svgNode("g", { id: "shirtItems", "clip-path": "url(#shirtClip)" }));
  svg.addEventListener("pointerdown", onShirtBackground);
  svg.addEventListener("touchmove", function (event) {
    if (placeDrag) event.preventDefault();
  }, { passive: false });
  return svg;
}

function createTotePreview() {
  const art = BAG_ART.vorne;
  const hex = "#c6a56a";
  const shade = mixHex(hex, "#000000", 0.16);
  const svg = svgNode("svg", { class: "bag-glyph", viewBox: "96 86 208 368" });
  const defs = svgNode("defs", {});
  const pattern = svgNode("pattern", { id: "toteWeaveCard", width: "6", height: "6", patternUnits: "userSpaceOnUse" });
  pattern.append(svgNode("path", { d: WEAVE_TILE, fill: "none", stroke: weaveStroke(hex), "stroke-width": "0.4" }));
  defs.append(pattern);
  svg.append(defs);
  svg.append(svgNode("ellipse", { cx: "200", cy: "440", rx: "74", ry: "4.5", fill: "#000", opacity: "0.055" }));
  svg.append(svgNode("path", { d: art.handleL, fill: shade }));
  svg.append(svgNode("path", { d: art.handleR, fill: shade }));
  svg.append(svgNode("path", { d: art.body, fill: hex, stroke: shade, "stroke-width": "1.4" }));
  svg.append(svgNode("path", { d: art.weave, fill: "url(#toteWeaveCard)" }));
  svg.append(svgNode("path", { d: art.rim, fill: shade }));
  svg.append(svgNode("path", { d: art.stitch, fill: "none", stroke: stitchStroke(hex), "stroke-width": "1.05", "stroke-linecap": "round" }));
  return svg;
}

function designerHeading(name) {
  const label = String(name || "").trim();
  if (/gestalten$/i.test(label)) return label;
  return "Selbst gestalten: " + (label || "Gestaltung");
}

function buildSideToggle() {
  const wrap = element("div", "designer-side-wrap");
  wrap.id = "designerSides";
  wrap.hidden = true;
  const row = element("div", "designer-sides");
  ["vorne", "hinten"].forEach(function (side) {
    const button = element("button", "designer-side" + (side === "vorne" ? " is-selected" : ""), sideLabel(side));
    button.type = "button";
    button.setAttribute("data-side", side);
    button.setAttribute("aria-pressed", side === "vorne" ? "true" : "false");
    button.addEventListener("click", function () { setShirtSide(side); });
    row.append(button);
  });
  const note = element("p", "designer-note", "Gestrichelter Bereich: etwa 28 × 35 cm.");
  note.id = "designerAreaNote";
  wrap.append(row, note);
  return wrap;
}

function buildShirtExtras() {
  const colors = document.createElement("fieldset");
  colors.className = "designer-choice";
  colors.id = "designerShirtColors";
  colors.hidden = true;
  const block = element("div", "designer-image-block");
  block.id = "designerImageBlock";
  block.hidden = true;
  const fileLabel = element("span", "designer-text-label", "Eigenes Motiv");
  const file = document.createElement("input");
  file.type = "file";
  file.id = "designerFile";
  file.className = "designer-file";
  file.accept = "image/png,image/jpeg,image/svg+xml,.png,.jpg,.jpeg,.svg";
  file.tabIndex = -1;
  file.addEventListener("change", onShirtFile);
  const pick = element("button", "designer-secondary", "Bild hinzufügen");
  pick.type = "button";
  pick.id = "designerUpload";
  pick.addEventListener("click", function () { file.click(); });
  block.append(
    fileLabel,
    pick,
    file,
    element("p", "designer-note", "Dein Bild bleibt auf deinem Gerät. Schick es uns zusammen mit der Vorschau per WhatsApp oder E-Mail."),
    element("p", "designer-note", "Bitte nur Bilder verwenden, an denen du die Rechte hast.")
  );
  const tools = element("div", "designer-place-tools");
  tools.id = "designerPlaceTools";
  tools.hidden = true;
  const size = document.createElement("input");
  size.type = "range";
  size.id = "designerElementSize";
  size.className = "designer-range";
  size.min = "18";
  size.max = "100";
  size.value = "78";
  size.disabled = true;
  const sizeLabel = element("label", "designer-range-label", "Größe");
  sizeLabel.setAttribute("for", "designerElementSize");
  sizeLabel.append(size);
  const rotate = document.createElement("input");
  rotate.type = "range";
  rotate.id = "designerElementRotate";
  rotate.className = "designer-range";
  rotate.min = "-180";
  rotate.max = "180";
  rotate.value = "0";
  rotate.disabled = true;
  const rotateLabel = element("label", "designer-range-label", "Drehen");
  rotateLabel.setAttribute("for", "designerElementRotate");
  rotateLabel.append(rotate);
  const remove = element("button", "designer-secondary", "Entfernen");
  remove.type = "button";
  remove.id = "designerRemove";
  remove.disabled = true;
  size.addEventListener("input", function () {
    const item = placementItem(placement.selectedId);
    if (!item) return;
    item.nw = Number(size.value) / 100;
    clampItem(item, shirtArea(placement.side));
    paintItem(ensureGroup(item), item);
    refreshInquiry();
  });
  rotate.addEventListener("input", function () {
    const item = placementItem(placement.selectedId);
    if (!item) return;
    item.rotate = Number(rotate.value);
    clampItem(item, shirtArea(placement.side));
    paintItem(ensureGroup(item), item);
    refreshInquiry();
  });
  remove.addEventListener("click", function () {
    const item = placementItem(placement.selectedId);
    if (!item) return;
    const wasText = item.kind === "text";
    removePlacement(item.id, false);
    if (wasText) document.getElementById("designerText").value = "";
    renderItems();
    refreshInquiry();
    setStatus("");
  });
  tools.append(sizeLabel, rotateLabel, remove);
  return { colors: colors, block: block, tools: tools };
}

function isTypingTarget(node) {
  if (!node || !node.tagName) return false;
  const tag = node.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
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
  stage.append(photoWrap, buildShirtSvg(), choices, fallback, buildSideToggle(), live);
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
  const sizeChoice = choiceGroup("Größe", "designerSize", DESIGN_SIZES, "designer-sizes");
  sizeChoice.id = "designerSizeChoice";
  const shirtExtras = buildShirtExtras();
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
    sizeChoice,
    shirtExtras.colors,
    shirtExtras.block,
    shirtExtras.tools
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
  const save = element("button", "designer-secondary", "Vorschau speichern");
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
      if (event.target.name === "designerColor") placement.foilManual = true;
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
  if (placement.active && placement.selectedId && event.key.indexOf("Arrow") === 0 && !isTypingTarget(event.target)) {
    event.preventDefault();
    const step = event.shiftKey ? 0.04 : 0.012;
    if (event.key === "ArrowLeft") nudgeSelected(-step, 0);
    if (event.key === "ArrowRight") nudgeSelected(step, 0);
    if (event.key === "ArrowUp") nudgeSelected(0, -step);
    if (event.key === "ArrowDown") nudgeSelected(0, step);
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
  designState.photos = isShirtMockup(config) ? [] : productPhotos(product);
  designState.photoIndex = 0;
  document.getElementById("designerTitle").textContent = designerHeading(product.name);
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
  if (isShirtMockup(config)) startShirt();
  else {
    stopShirt();
    ensureFontCss().then(function () {
      showCurrentPhoto();
    });
  }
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
  if (placement.active) {
    resetPlacement();
    placement.active = false;
  }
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
  if (placement.active) {
    addShirtToCart();
    return;
  }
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
  if (placement.active) {
    saveShirtPreviews();
    return;
  }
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
