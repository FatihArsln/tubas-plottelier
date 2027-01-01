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
    mockup: mockup,
    sizes: cleanSizes(raw.sizes),
    garmentSizes: Array.isArray(raw.garmentSizes) ? raw.garmentSizes.map(String).slice(0, 12) : [],
    colorSizeMax: cleanColorSizeMax(raw.colorSizeMax),
    defaultSize: String(raw.defaultSize || "")
  };
}

function cleanColorSizeMax(raw) {
  if (!raw || typeof raw !== "object") return null;
  const limits = {};
  Object.keys(raw).forEach(function (key) {
    const max = String(raw[key] || "").slice(0, 6);
    if (key && max) limits[String(key).slice(0, 40)] = max;
  });
  return Object.keys(limits).length ? limits : null;
}

function cleanSizes(list) {
  if (!Array.isArray(list)) return null;
  const sizes = list.filter(function (item) {
    return item && item.id && item.label && Number.isFinite(Number(item.price));
  }).map(function (item) {
    const size = { id: String(item.id), label: String(item.label), dim: String(item.dim || ""), price: Number(item.price) };
    if (Object.prototype.hasOwnProperty.call(item, "material")) size.material = String(item.material || "");
    if (Object.prototype.hasOwnProperty.call(item, "hersteller")) size.hersteller = item.hersteller === true;
    return size;
  });
  return sizes.length ? sizes : null;
}

/* Gewählte Größe samt Preis (nur bei Produkten mit Größenpreisen, im Platzier-Modus). */
function selectedVariant() {
  const config = designConfig(designState.product);
  if (!config || !config.sizes || !placement.active) return null;
  const input = document.querySelector('input[name="designerBagSize"]:checked');
  return config.sizes.find(function (item) { return input && item.id === input.value; }) || config.sizes[0];
}

function variantPriceText(variant) {
  return typeof formatPrice === "function" ? formatPrice({ price: variant.price }) : String(variant.price);
}

function currentPriceText() {
  const variant = selectedVariant();
  if (variant) return variantPriceText(variant);
  const product = designState.product;
  return product && typeof formatPrice === "function" ? formatPrice(product) : "";
}

function fillGarmentSizes(config) {
  const field = document.getElementById("designerGarmentSizeChoice");
  if (!field) return;
  const row = field.querySelector(".designer-sizes");
  row.replaceChildren();
  const list = config && config.type === "shirt" ? config.garmentSizes : [];
  list.forEach(function (size) {
    const label = element("label", "designer-option");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "designerGarmentSize";
    input.value = size;
    input.checked = size === "M";
    label.append(input, element("span", "designer-option-label", size));
    row.append(label);
  });
  if (list.length && !row.querySelector("input:checked")) row.querySelector("input").checked = true;
  let hint = field.querySelector("#designerGarmentSizeHint");
  if (!hint) {
    hint = element("p", "designer-size-hint");
    hint.id = "designerGarmentSizeHint";
    hint.setAttribute("aria-live", "polite");
    field.append(hint);
  }
  hint.textContent = "";
  hint.hidden = true;
  field.hidden = !list.length;
  syncGarmentSizeLimit();
}

function garmentSizeAllowed(config, colorId, size) {
  const limits = config && config.colorSizeMax;
  const sizes = config && config.garmentSizes;
  if (!limits || !colorId || !size || !limits[colorId] || !Array.isArray(sizes)) return true;
  const maxIndex = sizes.indexOf(limits[colorId]);
  const sizeIndex = sizes.indexOf(size);
  return maxIndex < 0 || sizeIndex < 0 || sizeIndex <= maxIndex;
}

function syncGarmentSizeLimit() {
  const config = designConfig(designState.product);
  const field = document.getElementById("designerGarmentSizeChoice");
  if (!field || !config || config.type !== "shirt") return;
  const color = placement.active ? garmentColor() : null;
  const colorId = color && color.id;
  const limits = config.colorSizeMax || {};
  const max = colorId && limits[colorId];
  field.querySelectorAll('input[name="designerGarmentSize"]').forEach(function (input) {
    const allowed = garmentSizeAllowed(config, colorId, input.value);
    input.disabled = !allowed;
    input.closest("label").classList.toggle("is-unavailable", !allowed);
  });
  const checked = field.querySelector('input[name="designerGarmentSize"]:checked');
  if (checked && checked.disabled && max) {
    const fallback = field.querySelector('input[name="designerGarmentSize"][value="' + max + '"]');
    if (fallback) fallback.checked = true;
  }
  const hint = document.getElementById("designerGarmentSizeHint");
  if (!hint) return;
  if (max && color) {
    hint.textContent = color.label + " gibt es bis " + max + ".";
    hint.hidden = false;
  } else {
    hint.textContent = "";
    hint.hidden = true;
  }
}

function selectedGarmentSize() {
  const input = document.querySelector('#designerDialog input[name="designerGarmentSize"]:checked');
  return input ? input.value : "";
}

function fillBagSizes(config) {
  const field = document.getElementById("designerBagSizeChoice");
  const row = field.querySelector(".designer-sizes");
  row.replaceChildren();
  (config.sizes || []).forEach(function (item) {
    const label = element("label", "designer-option");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "designerBagSize";
    input.value = item.id;
    input.checked = item.id === config.defaultSize;
    const mark = element("span", "designer-option-label");
    mark.append(element("strong", null, item.label + " · " + variantPriceText(item)), element("small", null, item.dim));
    label.append(input, mark);
    row.append(label);
  });
  if (config.sizes && !row.querySelector("input:checked")) row.querySelector("input").checked = true;
}

function updateDesignerFacts() {
  const product = designState.product;
  const config = designConfig(product);
  const input = document.querySelector('#designerDialog input[name="designerBagSize"]:checked');
  const size = config && config.sizes && input
    ? config.sizes.find(function (item) { return item.id === input.value; })
    : null;
  const sized = Boolean(size && Object.prototype.hasOwnProperty.call(size, "material"));
  const material = sized ? size.material : (product && product.details && product.details.material);
  const showMaker = !sized || size.hersteller === true;
  const makerBox = document.getElementById("designerManufacturer");
  if (makerBox) {
    makerBox.replaceChildren();
    const maker = showMaker && typeof manufacturerBlock === "function" ? manufacturerBlock(product) : null;
    makerBox.hidden = !maker;
    if (maker) makerBox.append(maker);
  }
  const fibreBox = document.getElementById("designerMaterial");
  if (fibreBox) {
    fibreBox.hidden = !material;
    fibreBox.textContent = material ? "Material: " + material : "";
  }
}

function updateDesignerPrice() {
  const amount = document.getElementById("designerBarPrice");
  if (!amount) return;
  const product = designState.product;
  amount.textContent = currentPriceText();
  document.getElementById("designerBarTax").hidden = !product || typeof product.price !== "number";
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
    textEl.setAttribute("y", String(box.y + box.h / 2 - ((lines.length - 1) * size * 1.08) / 2 + textMiddle(font, size)));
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
    "Logo oder Motiv: auf Wunsch entwerfen oder einsenden.",
    "Text: " + (value ? value.replace(/\n/g, " / ") : "(noch kein Text)"),
    "Schrift: " + font.label,
    "Farbe: " + color.label,
    "Größe: " + size.label,
    ...designLinkLines()
  ].join("\n");
}

function refreshInquiry() {
  updateDesignerPrice();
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
  const barStatus = document.getElementById("designerBarStatus");
  if (barStatus) barStatus.textContent = message || "";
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
  { id: "bb-black", label: "Black", hex: "#000000" },
  { id: "bb-bottle-green", label: "Bottle Green", hex: "#324544" },
  { id: "bb-burgundy", label: "Burgundy", hex: "#862336" },
  { id: "bb-c-green", label: "C. Green", hex: "#006A41" },
  { id: "bb-charcoal", label: "Charcoal", hex: "#4E5054" },
  { id: "bb-cherry", label: "Cherry", hex: "#5A3C44" },
  { id: "bb-city-red", label: "City Red", hex: "#B82136" },
  { id: "bb-cobaltblue", label: "Cobaltblue", hex: "#221BC3" },
  { id: "bb-green", label: "Green", hex: "#145A4D" },
  { id: "bb-heather-grey", label: "Heather Grey", hex: "#99999B" },
  { id: "bb-navy", label: "Navy", hex: "#221C35" },
  { id: "bb-ocean-blue", label: "Ocean Blue", hex: "#9DC3D4" },
  { id: "bb-olive", label: "Olive", hex: "#80905F" },
  { id: "bb-sand", label: "Sand", hex: "#D6CBB8" },
  { id: "bb-taxi-yellow", label: "Taxi Yellow", hex: "#FFC72C" },
  { id: "bb-u-beige", label: "U. Beige", hex: "#A69173" },
  { id: "bb-white", label: "White", hex: "#FFFFFF" }
];

const POLO_COLORS = [
  { id: "po-athletic-heather", label: "Athletic Heather", hex: "#B8B9BD" },
  { id: "po-azure-blue", label: "Azure Blue", hex: "#0076AD" },
  { id: "po-black", label: "Black", hex: "#000000" },
  { id: "po-bottle-green", label: "Bottle Green", hex: "#1E4026" },
  { id: "po-burgundy", label: "Burgundy", hex: "#66001E" },
  { id: "po-deep-navy", label: "Deep Navy", hex: "#000428" },
  { id: "po-heather-grey", label: "Heather Grey", hex: "#D4D9DC" },
  { id: "po-kelly-green", label: "Kelly Green", hex: "#00A056" },
  { id: "po-light-graphite-so", label: "Light Graphite (Solid)", hex: "#554B47" },
  { id: "po-lime", label: "Lime", hex: "#88BC53" },
  { id: "po-orange", label: "Orange", hex: "#FF3300" },
  { id: "po-red", label: "Red", hex: "#FF0A07" },
  { id: "po-royal-blue", label: "Royal Blue", hex: "#004CFF" },
  { id: "po-sky-blue", label: "Sky Blue", hex: "#7FF9FF" },
  { id: "po-sunflower", label: "Sunflower", hex: "#FFB516" },
  { id: "po-white", label: "White", hex: "#FFFFFF" },
  { id: "po-navy", label: "navy", hex: "#00223C" },
];

const JH_COLORS = [
  { id: "jh-airforce-blue", label: "Airforce Blue", hex: "#4F758B" },
  { id: "jh-airforce-blue2", label: "Airforce Blue", hex: "#647C9C" },
  { id: "jh-apple-green", label: "Apple Green", hex: "#E1E18E" },
  { id: "jh-arctic-white", label: "Arctic White", hex: "#FFFFFF" },
  { id: "jh-ash-heather", label: "Ash (Heather)", hex: "#DCDAD8" },
  { id: "jh-atlantic-blue", label: "Atlantic Blue", hex: "#5174A8" },
  { id: "jh-baby-pink", label: "Baby Pink", hex: "#F5CADE" },
  { id: "jh-baby-pink2", label: "Baby Pink", hex: "#FFB3FA" },
  { id: "jh-black-smoke1", label: "Black Smoke1", hex: "#343731" },
  { id: "jh-bottle-green", label: "Bottle Green", hex: "#004035" },
  { id: "jh-bottle-green2", label: "Bottle Green", hex: "#105017" },
  { id: "jh-brick-red", label: "Brick Red", hex: "#761435" },
  { id: "jh-bright-royal", label: "Bright Royal", hex: "#002DCB" },
  { id: "jh-bubblegum-pink", label: "Bubblegum Pink", hex: "#F28D96" },
  { id: "jh-burgundy-smoke3", label: "Burgundy Smoke3", hex: "#6A2C3E" },
  { id: "jh-burgundy", label: "Burgundy", hex: "#8E0036" },
  { id: "jh-burgundy2", label: "Burgundy", hex: "#651C32" },
  { id: "jh-burnt-orange2", label: "Burnt Orange2", hex: "#CF4520" },
  { id: "jh-cactus-green", label: "Cactus Green", hex: "#6B9973" },
  { id: "jh-candyfloss-pink", label: "Candyfloss Pink", hex: "#E97FB0" },
  { id: "jh-caramel-latte", label: "Caramel Latte", hex: "#A37C68" },
  { id: "jh-caramel-toffee", label: "Caramel Toffee", hex: "#755139" },
  { id: "jh-charcoal-heather", label: "Charcoal (Heather)", hex: "#554B47" },
  { id: "jh-charcoal-heather2", label: "Charcoal (Heather)", hex: "#364747" },
  { id: "jh-chocolate-fudge-b", label: "Chocolate Fudge Brownie", hex: "#362421" },
  { id: "jh-citrus", label: "Citrus", hex: "#C2FA0F" },
  { id: "jh-combat-green", label: "Combat Green", hex: "#36362D" },
  { id: "jh-cornflower-blue", label: "Cornflower Blue", hex: "#5E8FCB" },
  { id: "jh-cranberry", label: "Cranberry", hex: "#DF0044" },
  { id: "jh-deep-black", label: "Deep Black", hex: "#000000" },
  { id: "jh-deep-sea-blue", label: "Deep Sea Blue", hex: "#005265" },
  { id: "jh-denim-blue", label: "Denim Blue", hex: "#0D5AC9" },
  { id: "jh-denim", label: "Denim", hex: "#0D5AC9" },
  { id: "jh-desert-sand", label: "Desert Sand", hex: "#EEE0C4" },
  { id: "jh-digital-lavender", label: "Digital Lavender", hex: "#B09FCA" },
  { id: "jh-dusty-blue", label: "Dusty Blue", hex: "#798EA4" },
  { id: "jh-dusty-green", label: "Dusty Green", hex: "#759D8B" },
  { id: "jh-dusty-lilac", label: "Dusty Lilac", hex: "#6B7292" },
  { id: "jh-dusty-pink", label: "Dusty Pink", hex: "#CE6EAD" },
  { id: "jh-dusty-purple", label: "Dusty Purple", hex: "#9A7182" },
  { id: "jh-dusty-rose", label: "Dusty Rose", hex: "#AF628D" },
  { id: "jh-earthy-green", label: "Earthy Green", hex: "#476240" },
  { id: "jh-festival-fuchsia", label: "Festival Fuchsia", hex: "#A42366" },
  { id: "jh-fire-red", label: "Fire Red", hex: "#BA0C2F" },
  { id: "jh-fire-red2", label: "Fire Red", hex: "#E61709" },
  { id: "jh-fizzy-lemon", label: "Fizzy Lemon", hex: "#F5DB6E" },
  { id: "jh-forest-green", label: "Forest Green", hex: "#091B10" },
  { id: "jh-ginger-biscuit", label: "Ginger Biscuit", hex: "#8F3923" },
  { id: "jh-gold", label: "Gold", hex: "#FFD100" },
  { id: "jh-graphite-heather", label: "Graphite Heather", hex: "#4E5F61" },
  { id: "jh-hawaiian-blue", label: "Hawaiian Blue", hex: "#00AAD8" },
  { id: "jh-heather-grey", label: "Heather Grey", hex: "#D4D9DC" },
  { id: "jh-hot-chocolate", label: "Hot Chocolate", hex: "#3F0301" },
  { id: "jh-hot-pink", label: "Hot Pink", hex: "#DF0F89" },
  { id: "jh-ice-blue", label: "Ice Blue", hex: "#B1EBFC" },
  { id: "jh-ink-blue", label: "Ink Blue", hex: "#123955" },
  { id: "jh-jade", label: "Jade", hex: "#00937D" },
  { id: "jh-jet-black", label: "Jet Black", hex: "#000125" },
  { id: "jh-kelly-green", label: "Kelly Green", hex: "#00832F" },
  { id: "jh-khaki", label: "Khaki", hex: "#737533" },
  { id: "jh-lagoon-blue", label: "Lagoon Blue", hex: "#29A891" },
  { id: "jh-lavender", label: "Lavender", hex: "#BFB8DB" },
  { id: "jh-light-orange", label: "Light Orange", hex: "#F59862" },
  { id: "jh-lilac", label: "Lilac", hex: "#CAC8DE" },
  { id: "jh-lime-green", label: "Lime Green", hex: "#AEBF59" },
  { id: "jh-lipstick-pink", label: "Lipstick Pink", hex: "#D32F6F" },
  { id: "jh-magenta-magic", label: "Magenta Magic", hex: "#6B1668" },
  { id: "jh-mocha-brown", label: "Mocha Brown", hex: "#65554A" },
  { id: "jh-moondust-grey-sol", label: "Moondust Grey (Solid)", hex: "#EAE9F0" },
  { id: "jh-moss-green", label: "Moss Green", hex: "#63673F" },
  { id: "jh-mustard", label: "Mustard", hex: "#C58802" },
  { id: "jh-natural-clay", label: "Natural Clay", hex: "#8C8277" },
  { id: "jh-natural-stone", label: "Natural Stone", hex: "#A4ADA6" },
  { id: "jh-navy-smoke", label: "Navy Smoke", hex: "#041848" },
  { id: "jh-new-french-navy", label: "New French Navy", hex: "#040542" },
  { id: "jh-nude", label: "Nude", hex: "#CDA788" },
  { id: "jh-olive-green", label: "Olive Green", hex: "#504317" },
  { id: "jh-orange-crush", label: "Orange Crush", hex: "#F08800" },
  { id: "jh-oxford-navy", label: "Oxford Navy", hex: "#06254B" },
  { id: "jh-peach-perfect", label: "Peach Perfect", hex: "#FFCCC9" },
  { id: "jh-peppermint", label: "Peppermint", hex: "#A3D6D8" },
  { id: "jh-pina-colada", label: "Pina Colada", hex: "#FAFACA" },
  { id: "jh-pinky-purple", label: "Pinky Purple", hex: "#B67094" },
  { id: "jh-pistachio-green", label: "Pistachio Green", hex: "#98C18C" },
  { id: "jh-platinum-grey", label: "Platinum Grey", hex: "#9AA6A4" },
  { id: "jh-plum", label: "Plum", hex: "#641B45" },
  { id: "jh-pumpkin-pie", label: "Pumpkin Pie", hex: "#C26415" },
  { id: "jh-purple", label: "Purple", hex: "#412E70" },
  { id: "jh-purple2", label: "Purple", hex: "#470A68" },
  { id: "jh-rainforest-green", label: "Rainforest Green", hex: "#0B5E44" },
  { id: "jh-red-hot-chilli", label: "Red Hot Chilli", hex: "#AD002B" },
  { id: "jh-red-rust", label: "Red Rust", hex: "#622938" },
  { id: "jh-royal-blue", label: "Royal Blue", hex: "#003594" },
  { id: "jh-royal-blue2", label: "Royal Blue", hex: "#004F9C" },
  { id: "jh-sapphire-blue", label: "Sapphire Blue", hex: "#00A1E4" },
  { id: "jh-sapphire-blue2", label: "Sapphire Blue", hex: "#005EB8" },
  { id: "jh-seafoam", label: "Seafoam", hex: "#61BBAA" },
  { id: "jh-shark-grey", label: "Shark Grey", hex: "#2A353C" },
  { id: "jh-sherbet-lemon", label: "Sherbet Lemon", hex: "#F0E35E" },
  { id: "jh-sky-blue", label: "Sky Blue", hex: "#9BB8D3" },
  { id: "jh-sky-blue2", label: "Sky Blue", hex: "#AED1EE" },
  { id: "jh-soft-red", label: "Soft Red", hex: "#E12A66" },
  { id: "jh-spring-green", label: "Spring Green", hex: "#29FF69" },
  { id: "jh-steel-grey-solid", label: "Steel Grey (Solid)", hex: "#766F7A" },
  { id: "jh-storm-grey-solid", label: "Storm Grey (Solid)", hex: "#404953" },
  { id: "jh-sun-yellow", label: "Sun Yellow", hex: "#FFE400" },
  { id: "jh-teal", label: "Teal", hex: "#33595E" },
  { id: "jh-tropical-blue", label: "Tropical Blue", hex: "#3B76C4" },
  { id: "jh-true-violet", label: "True Violet", hex: "#5658A4" },
  { id: "jh-turquoise-surf", label: "Turquoise Surf", hex: "#58AFC5" },
  { id: "jh-ultra-violet", label: "Ultra Violet", hex: "#1702EB" },
  { id: "jh-vanilla-milkshake", label: "Vanilla Milkshake", hex: "#F1E3C7" },
  { id: "jh-wild-mulberry", label: "Wild Mulberry", hex: "#403380" },
];

const HEAVY_COLORS = [
  { id: "hh-bark", label: "Bark", hex: "#AD6D5B" },
  { id: "hh-black", label: "Black", hex: "#000000" },
  { id: "hh-bottle-green", label: "Bottle Green", hex: "#324241" },
  { id: "hh-burgundy", label: "Burgundy", hex: "#862336" },
  { id: "hh-charcoal-heather", label: "Charcoal (Heather)", hex: "#4E5054" },
  { id: "hh-chocolate-brown", label: "Chocolate Brown", hex: "#5A3F38" },
  { id: "hh-city-red", label: "City Red", hex: "#BE132D" },
  { id: "hh-cobalt-blue", label: "Cobalt Blue", hex: "#221BC3" },
  { id: "hh-cobaltblue", label: "Cobaltblue", hex: "#221BC3" },
  { id: "hh-dark-green", label: "Dark Green", hex: "#37604E" },
  { id: "hh-forest-green", label: "Forest Green", hex: "#12674A" },
  { id: "hh-heather-grey", label: "Heather Grey", hex: "#99999B" },
  { id: "hh-hibiskus-pink", label: "Hibiskus Pink", hex: "#CF2D71" },
  { id: "hh-light-asphalt", label: "Light Asphalt", hex: "#ABB1B3" },
  { id: "hh-light-navy", label: "Light Navy", hex: "#1B2848" },
  { id: "hh-lilac", label: "Lilac", hex: "#BCAFCF" },
  { id: "hh-navy", label: "Navy", hex: "#1B2848" },
  { id: "hh-navy2", label: "Navy", hex: "#221C35" },
  { id: "hh-neo-mint", label: "Neo Mint", hex: "#A0DAA9" },
  { id: "hh-ocean-blue", label: "Ocean Blue", hex: "#9DC3D4" },
  { id: "hh-olive", label: "Olive", hex: "#80905F" },
  { id: "hh-pale-leaf", label: "Pale Leaf", hex: "#466B66" },
  { id: "hh-paradise-orange", label: "Paradise Orange", hex: "#FF8C55" },
  { id: "hh-plum-purple", label: "Plum Purple", hex: "#4F3643" },
  { id: "hh-powder-blue", label: "Powder Blue", hex: "#91A5CF" },
  { id: "hh-purple-night", label: "Purple Night", hex: "#3B3047" },
  { id: "hh-ruby", label: "Ruby", hex: "#8A2232" },
  { id: "hh-sand", label: "Sand", hex: "#D6CBB8" },
  { id: "hh-soft-pink", label: "Soft Pink", hex: "#E9ADCA" },
  { id: "hh-soft-yellow", label: "Soft Yellow", hex: "#E0DBA9" },
  { id: "hh-taxi-yellow", label: "Taxi Yellow", hex: "#FFC72C" },
  { id: "hh-ultraviolett", label: "Ultraviolett", hex: "#5F4A8B" },
  { id: "hh-white-sand", label: "White Sand", hex: "#ECE3D6" },
  { id: "hh-white", label: "White", hex: "#FFFFFF" },
];

const SOFT_COLORS = [
  { id: "ss-black", label: "Black", hex: "#000000" },
  { id: "ss-grey-black", label: "Grey / Black", hex: "#36424A" },
  { id: "ss-navy-black", label: "Navy / Black", hex: "#161E44" },
  { id: "ss-royal-black", label: "Royal / Black", hex: "#3F479A" },
];

const FLEECE_COLORS = [
  { id: "fl-black", label: "Black", hex: "#000000" },
  { id: "fl-electric-blue", label: "Electric Blue", hex: "#002878" },
  { id: "fl-flame-red", label: "Flame Red", hex: "#C8102E" },
  { id: "fl-navy", label: "Navy", hex: "#161E44" },
  { id: "fl-pure-grey", label: "Pure Grey", hex: "#5B6770" },
  { id: "fl-purple", label: "Purple", hex: "#571B76" },
  { id: "fl-vivid-green", label: "Vivid Green", hex: "#00B140" },
];


const SHIRT_VIEW = { w: 400, h: 480 };
const SHIRT_AREAS = {
  vorne: { x: 150, y: 168, w: 100, h: 125 },
  hinten: { x: 150, y: 136, w: 100, h: 125 }
};
const SHIRT_ART = {
  vorne: {
    body: "M 168 78 L 96 100 L 28 142 L 51 179 L 108 192 Q 114 198 114 206 L 114 364 Q 114 370 120 370 L 280 370 Q 286 370 286 364 L 286 206 Q 286 198 292 192 L 349 179 L 372 142 L 304 100 L 232 78 C 232 116 218 140 200 140 C 182 140 168 116 168 78 Z",
    neck: "M 168 78 C 168 116 182 140 200 140 C 218 140 232 116 232 78 L 224 78 C 224 108 214 128 200 128 C 186 128 176 108 176 78 Z",
    foldA: "M 128 214 C 136 228 134 244 128 256",
    foldB: "M 272 214 C 264 228 266 244 272 256",
    cuffL: "M 28 142 L 51 179",
    cuffR: "M 372 142 L 349 179",
    hem: "M 120 370 L 280 370"
  },
  hinten: {
    body: "M 174 74 L 96 100 L 28 142 L 51 179 L 108 192 Q 114 198 114 206 L 114 364 Q 114 370 120 370 L 280 370 Q 286 370 286 364 L 286 206 Q 286 198 292 192 L 349 179 L 372 142 L 304 100 L 226 74 C 226 96 214 110 200 110 C 186 110 174 96 174 74 Z",
    neck: "M 174 74 C 174 96 186 110 200 110 C 214 110 226 96 226 74 L 218 74 C 218 90 210 100 200 100 C 190 100 182 90 182 74 Z",
    foldA: "M 128 214 C 136 228 134 244 128 256",
    foldB: "M 272 214 C 264 228 266 244 272 256",
    cuffL: "M 28 142 L 51 179",
    cuffR: "M 372 142 L 349 179",
    hem: "M 120 370 L 280 370"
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
const BASIC_COLORS = [
  { id: "weiss", label: "Weiß", hex: "#f4f4f2" },
  { id: "schwarz", label: "Schwarz", hex: "#1a1a1a" }
];
const LANGARM_COLORS = [
  { id: "la-black", label: "Black", hex: "#120F14" },
  { id: "la-white", label: "White", hex: "#FFFFFF" }
];
const WORK_COLORS = BASIC_COLORS.concat([
  { id: "grau", label: "Grau", hex: "#8a8a8a" },
  { id: "navy", label: "Navy", hex: "#1d2b4a" }
]);
const CAP_COLORS = [
  { id: "bf-black", label: "Black", hex: "#111111" },
  { id: "bf-bottle-green", label: "Bottle Green", hex: "#1F3D2F" },
  { id: "bf-bright-red", label: "Bright Red", hex: "#D4202B" },
  { id: "bf-bright-royal", label: "Bright Royal", hex: "#1F4FB5" },
  { id: "bf-burgundy", label: "Burgundy", hex: "#6D1F2E" },
  { id: "bf-classic-pink", label: "Classic Pink", hex: "#F2B6C6" },
  { id: "bf-classic-red", label: "Classic Red", hex: "#C8102E" },
  { id: "bf-emerald", label: "Emerald", hex: "#00875A" },
  { id: "bf-french-navy", label: "French Navy", hex: "#1C2340" },
  { id: "bf-fuchsia", label: "Fuchsia", hex: "#D6247C" },
  { id: "bf-graphite-grey", label: "Graphite Grey", hex: "#4B4F54" },
  { id: "bf-kelly-green", label: "Kelly Green", hex: "#2F9A41" },
  { id: "bf-lime-green", label: "Lime Green", hex: "#8CC63F" },
  { id: "bf-orange", label: "Orange", hex: "#F26B21" },
  { id: "bf-purple", label: "Purple", hex: "#5B2C83" },
  { id: "bf-sky-blue", label: "Sky Blue", hex: "#8EC5E8" },
  { id: "bf-surf-blue", label: "Surf Blue", hex: "#2A8FC7" },
  { id: "bf-white", label: "White", hex: "#FFFFFF" },
  { id: "bf-yellow", label: "Yellow", hex: "#F7D417" }
];
const CAP_BODY = "M 92 300 C 92 196 136 124 200 120 C 264 124 308 196 308 300 C 330 304 342 318 336 334 C 324 362 270 376 200 378 C 130 376 76 362 64 334 C 58 318 70 304 92 300 Z";
const CAP_ART = {
  vorne: {
    body: CAP_BODY,
    neck: "M 192 121 a 8 5 0 1 0 16 0 a 8 5 0 1 0 -16 0 Z",
    foldA: "M 198 128 C 160 150 138 214 134 296",
    foldB: "M 202 128 C 240 150 262 214 266 296",
    hem: "M 92 300 C 150 290 250 290 308 300",
    pocket: "M 82 324 C 130 350 270 350 318 324 M 76 336 C 124 364 276 364 324 336"
  }
};
const CM = 100 / 28;
const LANGARM_FRONT = "M 168 78 L 96 100 L 72 156 L 64 312 L 90 324 L 104 308 L 112 190 Q 114 198 114 206 L 114 364 Q 114 370 120 370 L 280 370 Q 286 370 286 364 L 286 206 Q 286 198 288 190 L 296 308 L 310 324 L 336 312 L 328 156 L 304 100 L 232 78 C 232 116 218 140 200 140 C 182 140 168 116 168 78 Z";
const LANGARM_BACK = "M 174 74 L 96 100 L 72 156 L 64 312 L 90 324 L 104 308 L 112 190 Q 114 198 114 206 L 114 364 Q 114 370 120 370 L 280 370 Q 286 370 286 364 L 286 206 Q 286 198 288 190 L 296 308 L 310 324 L 336 312 L 328 156 L 304 100 L 226 74 C 226 96 214 110 200 110 C 186 110 174 96 174 74 Z";
const LANGARM_CUFF_L = "M 66 296 L 64 312 L 90 324 L 92 308 Z";
const LANGARM_CUFF_R = "M 334 296 L 336 312 L 310 324 L 308 308 Z";
const HOODIE_BODY = "M 120 132 C 128 72 156 34 200 32 C 244 34 272 72 280 132 L 304 154 L 328 196 L 318 332 L 294 344 L 276 328 L 268 206 L 268 404 Q 268 412 260 412 L 140 412 Q 132 412 132 404 L 132 206 L 124 328 L 106 344 L 82 332 L 72 196 L 96 154 Z";
const HOODIE_CUFF_L = "M 78 314 L 82 332 L 106 344 L 102 326 Z";
const HOODIE_CUFF_R = "M 322 314 L 318 332 L 294 344 L 298 326 Z";
const HOODIE_RIB = "M 132 384 L 268 384 L 268 404 Q 268 412 260 412 L 140 412 Q 132 412 132 404 Z";
const HOODIE_POCKET = "M 150 312 Q 150 298 164 298 L 236 298 Q 250 298 250 312 L 250 368 Q 250 382 234 382 L 166 382 Q 150 382 150 368 Z M 164 318 Q 200 340 236 318";
const POLO_FRONT = "M 168 78 L 96 100 L 28 142 L 51 179 L 108 192 Q 114 198 114 206 L 114 364 Q 114 370 120 370 L 280 370 Q 286 370 286 364 L 286 206 Q 286 198 292 192 L 349 179 L 372 142 L 304 100 L 232 78 Q 214 108 200 112 Q 186 108 168 78 Z";
const POLO_COLLAR = "M 172 80 Q 188 104 198 110 L 186 134 L 200 116 L 214 134 L 202 110 Q 212 104 228 80 L 220 80 Q 208 98 200 104 Q 192 98 180 80 Z M 186 112 L 164 132 L 184 126 Z M 214 112 L 236 132 L 216 126 Z";
const POLO_PLACKET = "M 200 116 L 200 176";
const POLO_BUTTONS = "M 197.6 132 a 2.4 2.4 0 1 0 4.8 0 a 2.4 2.4 0 1 0 -4.8 0 M 197.6 150 a 2.4 2.4 0 1 0 4.8 0 a 2.4 2.4 0 1 0 -4.8 0 M 197.6 168 a 2.4 2.4 0 1 0 4.8 0 a 2.4 2.4 0 1 0 -4.8 0";
const JACKET_FRONT = "M 168 86 L 100 108 L 74 164 L 66 318 L 92 332 L 106 316 L 116 198 L 116 392 Q 116 400 124 400 L 276 400 Q 284 400 284 392 L 284 198 L 294 316 L 308 332 L 334 318 L 326 164 L 300 108 L 232 86 L 238 66 Q 238 52 220 52 L 180 52 Q 162 52 162 66 L 168 86 Z";
const JACKET_BACK = "M 174 82 L 100 108 L 74 164 L 66 318 L 92 332 L 106 316 L 116 198 L 116 392 Q 116 400 124 400 L 276 400 Q 284 400 284 392 L 284 198 L 294 316 L 308 332 L 334 318 L 326 164 L 300 108 L 226 82 L 236 64 Q 236 50 218 50 L 182 50 Q 164 50 164 64 L 174 82 Z";
const JACKET_CUFF_L = "M 68 302 L 66 318 L 92 332 L 94 316 Z";
const JACKET_CUFF_R = "M 332 302 L 334 318 L 308 332 L 306 316 Z";
const JACKET_HEM = "M 116 376 L 284 376 L 284 392 Q 284 400 276 400 L 124 400 Q 116 400 116 392 Z";
const JACKET_COLLAR_LINE = "M 176 92 L 176 70 Q 176 64 186 64 L 214 64 Q 224 64 224 70 L 224 92";
const JACKET_ZIP = "M 197 122 L 197 386 M 203 122 L 203 386 M 193 148 H 207 V 160 H 193 Z";

const MOCKUPS = {
  shirt: {
    colors: SHIRT_COLORS,
    defaultColor: "bb-white",
    defaultFoil: "schwarz",
    colorLegend: "Shirt-Farbe",
    areas: SHIRT_AREAS,
    art: SHIRT_ART,
    places: { vorne: "Brust", hinten: "Rücken" },
    aria: { vorne: "T-Shirt Vorderseite", hinten: "T-Shirt Rückseite" },
    note: "Gestrichelter Bereich: etwa 28 × 35 cm.",
    shadow: { cx: 200, cy: 374, rx: 86, ry: 5.5, opacity: 0.07 },
    stroke: 1.5,
    depth: false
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
  },
  hoodie: {
    colors: JH_COLORS,
    defaultColor: "jh-arctic-white",
    defaultFoil: "schwarz",
    colorLegend: "Hoodie-Farbe",
    areas: {
      vorne: { x: 155, y: 214, w: Math.round(25 * CM), h: Math.round(20 * CM) },
      hinten: { x: 146, y: 168, w: Math.round(30 * CM), h: 125 }
    },
    art: {
      vorne: {
        body: HOODIE_BODY,
        neck: "M 170 158 C 174 136 186 126 200 126 C 214 126 226 136 230 158 L 222 160 C 218 144 210 136 200 136 C 190 136 182 144 178 160 Z",
        rib: HOODIE_RIB,
        cuffBandL: HOODIE_CUFF_L,
        cuffBandR: HOODIE_CUFF_R,
        pocket: HOODIE_POCKET,
        cord: "M 188 160 C 184 180 176 192 168 202 M 212 160 C 216 180 224 192 232 202",
        hem: "M 160 386 V 408 M 186 386 V 408 M 214 386 V 408 M 240 386 V 408",
        foldA: "M 148 220 C 156 234 154 250 148 262",
        foldB: "M 252 220 C 244 234 246 250 252 262"
      },
      hinten: {
        body: HOODIE_BODY,
        neck: "",
        rib: HOODIE_RIB,
        cuffBandL: HOODIE_CUFF_L,
        cuffBandR: HOODIE_CUFF_R,
        hem: "M 160 386 V 408 M 186 386 V 408 M 214 386 V 408 M 240 386 V 408",
        seam: "M 200 40 L 200 150",
        foldA: "M 148 220 C 156 234 154 250 148 262",
        foldB: "M 252 220 C 244 234 246 250 252 262"
      }
    },
    places: { vorne: "Brust", hinten: "Rücken" },
    aria: { vorne: "Hoodie Vorderseite", hinten: "Hoodie Rückseite" },
    notes: {
      vorne: "Gestrichelter Bereich: etwa 25 × 20 cm, über der Tasche.",
      hinten: "Gestrichelter Bereich: etwa 30 × 35 cm."
    },
    shadow: { cx: 200, cy: 416, rx: 78, ry: 5, opacity: 0.07 },
    stroke: 1.5,
    depth: false
  },
  langarm: {
    colors: LANGARM_COLORS,
    defaultColor: "la-white",
    defaultFoil: "schwarz",
    colorLegend: "Langarm-Farbe",
    areas: SHIRT_AREAS,
    art: {
      vorne: {
        body: LANGARM_FRONT,
        neck: SHIRT_ART.vorne.neck,
        rib: "",
        cuffBandL: LANGARM_CUFF_L,
        cuffBandR: LANGARM_CUFF_R,
        hem: SHIRT_ART.vorne.hem,
        foldA: SHIRT_ART.vorne.foldA,
        foldB: SHIRT_ART.vorne.foldB
      },
      hinten: {
        body: LANGARM_BACK,
        neck: SHIRT_ART.hinten.neck,
        cuffBandL: LANGARM_CUFF_L,
        cuffBandR: LANGARM_CUFF_R,
        hem: SHIRT_ART.hinten.hem,
        foldA: SHIRT_ART.hinten.foldA,
        foldB: SHIRT_ART.hinten.foldB
      }
    },
    places: { vorne: "Brust", hinten: "Rücken" },
    aria: { vorne: "Langarmshirt Vorderseite", hinten: "Langarmshirt Rückseite" },
    note: "Gestrichelter Bereich: etwa 28 × 35 cm.",
    shadow: { cx: 200, cy: 374, rx: 86, ry: 5.5, opacity: 0.07 },
    stroke: 1.5,
    depth: false
  },
  polo: {
    colors: POLO_COLORS,
    defaultColor: "po-white",
    defaultFoil: "schwarz",
    colorLegend: "Polo-Farbe",
    areas: {
      vorne: { x: 216, y: 156, w: Math.round(8 * CM), h: Math.round(8 * CM) },
      hinten: SHIRT_AREAS.hinten
    },
    art: {
      vorne: {
        body: POLO_FRONT,
        neck: POLO_COLLAR,
        placket: POLO_PLACKET,
        buttons: POLO_BUTTONS,
        cuffL: SHIRT_ART.vorne.cuffL,
        cuffR: SHIRT_ART.vorne.cuffR,
        hem: SHIRT_ART.vorne.hem,
        foldA: SHIRT_ART.vorne.foldA,
        foldB: SHIRT_ART.vorne.foldB
      },
      hinten: {
        body: SHIRT_ART.hinten.body,
        neck: "M 170 74 C 170 96 184 112 200 112 C 216 112 230 96 230 74 L 220 74 C 220 90 212 100 200 100 C 188 100 180 90 180 74 Z",
        cuffL: SHIRT_ART.hinten.cuffL,
        cuffR: SHIRT_ART.hinten.cuffR,
        hem: SHIRT_ART.hinten.hem,
        foldA: SHIRT_ART.hinten.foldA,
        foldB: SHIRT_ART.hinten.foldB
      }
    },
    places: { vorne: "Brust links", hinten: "Rücken" },
    aria: { vorne: "Poloshirt Vorderseite", hinten: "Poloshirt Rückseite" },
    notes: {
      vorne: "Gestrichelter Bereich: etwa 8 × 8 cm, Brust links.",
      hinten: "Gestrichelter Bereich: etwa 28 × 35 cm."
    },
    shadow: { cx: 200, cy: 374, rx: 86, ry: 5.5, opacity: 0.07 },
    stroke: 1.5,
    depth: false
  },
  jacke: {
    colors: SOFT_COLORS,
    defaultColor: "ss-black",
    defaultFoil: "schwarz",
    colorLegend: "Jackenfarbe",
    areas: {
      vorne: { x: 214, y: 176, w: Math.round(8 * CM), h: Math.round(8 * CM) },
      hinten: { x: 150, y: 148, w: 100, h: Math.round(34 * CM) }
    },
    art: {
      vorne: {
        body: JACKET_FRONT,
        neck: "",
        placket: JACKET_COLLAR_LINE,
        rib: JACKET_HEM,
        cuffBandL: JACKET_CUFF_L,
        cuffBandR: JACKET_CUFF_R,
        zipper: JACKET_ZIP
      },
      hinten: {
        body: JACKET_BACK,
        neck: "",
        placket: JACKET_COLLAR_LINE,
        rib: JACKET_HEM,
        cuffBandL: JACKET_CUFF_L,
        cuffBandR: JACKET_CUFF_R
      }
    },
    places: { vorne: "Brust links", hinten: "Rücken" },
    aria: { vorne: "Arbeitsjacke Vorderseite", hinten: "Arbeitsjacke Rückseite" },
    notes: {
      vorne: "Gestrichelter Bereich: etwa 8 × 8 cm, Brust links.",
      hinten: "Gestrichelter Bereich: etwa 28 × 34 cm."
    },
    shadow: { cx: 200, cy: 404, rx: 86, ry: 5, opacity: 0.07 },
    stroke: 1.5,
    depth: false
  }
};

MOCKUPS.heavy = Object.assign({}, MOCKUPS.hoodie, {
  colors: HEAVY_COLORS,
  defaultColor: "hh-white",
  colorLegend: "Hoodie-Farbe",
  aria: { vorne: "Heavy Hoody Vorderseite", hinten: "Heavy Hoody Rückseite" }
});
MOCKUPS.fleece = Object.assign({}, MOCKUPS.jacke, {
  colors: FLEECE_COLORS,
  defaultColor: "fl-black",
  colorLegend: "Jackenfarbe",
  aria: { vorne: "Fleecejacke Vorderseite", hinten: "Fleecejacke Rückseite" }
});

MOCKUPS.kappe = {
  colors: CAP_COLORS,
  defaultColor: "bf-white",
  defaultFoil: "schwarz",
  colorLegend: "Kappenfarbe",
  frontOnly: true,
  areas: { vorne: { x: 146, y: 196, w: 130, h: 76 } },
  art: CAP_ART,
  places: { vorne: "Stirnseite" },
  aria: { vorne: "Kappe Vorderseite" },
  note: "Gestrichelter Bereich: etwa 10 × 6 cm auf der Stirnseite.",
  shadow: { cx: 200, cy: 388, rx: 120, ry: 5, opacity: 0.07 },
  stroke: 1.5,
  depth: false
};
MOCKUPS["kappe-kinder"] = Object.assign({}, MOCKUPS.kappe, {
  areas: { vorne: { x: 154, y: 202, w: 112, h: 64 } },
  aria: { vorne: "Kinderkappe Vorderseite" },
  note: "Gestrichelter Bereich: etwa 8 × 5 cm auf der Stirnseite."
});

const PHOTO_SIZES = {
  "shirt-vorne": [721, 760], "shirt-hinten": [737, 760],
  "langarm-vorne": [760, 672], "langarm-hinten": [619, 760],
  "polo-vorne": [570, 760], "polo-hinten": [570, 760],
  "hoodie-vorne": [601, 760], "hoodie-hinten": [597, 760],
  "jacke-vorne": [615, 760], "jacke-hinten": [617, 760],
  "fleece-vorne": [593, 760], "fleece-hinten": [592, 760],
  "baby-shirt-vorne": [658, 554], "baby-body-vorne": [742, 656], "laetzchen-vorne": [476, 620], "anglerhut-vorne": [649, 463], "kappe-vorne": [743, 720]
};

const PHOTO_ZOOM = 1.15;

function photoSet(key, dw, front, back) {
  dw = Math.round(dw * PHOTO_ZOOM);
  const make = function (side, spot) {
    const size = PHOTO_SIZES[key + "-" + side];
    const dh = Math.round(dw * size[1] / size[0]);
    return {
      src: "img/kleidung/" + key + "-" + side + ".webp",
      x: Math.round(200 - dw / 2), y: Math.round(238 - dh / 2), w: dw, h: dh,
      ax: spot[0], ay: spot[1], k: PHOTO_ZOOM
    };
  };
  return back ? { vorne: make("vorne", front), hinten: make("hinten", back) } : { vorne: make("vorne", front) };
}

MOCKUPS.shirt.photos = photoSet("shirt", 300, [0.5, 0.4], [0.5, 0.36]);
MOCKUPS.langarm.photos = photoSet("langarm", 340, [0.5, 0.4], [0.5, 0.36]);
MOCKUPS.polo.photos = photoSet("polo", 300, [0.62, 0.3], [0.5, 0.34]);
MOCKUPS.hoodie.photos = photoSet("hoodie", 310, [0.5, 0.5], [0.5, 0.48]);
MOCKUPS.jacke.photos = photoSet("jacke", 310, [0.64, 0.3], [0.5, 0.36]);
MOCKUPS.heavy.photos = MOCKUPS.hoodie.photos;
MOCKUPS.fleece.photos = photoSet("fleece", 305, [0.64, 0.3], [0.5, 0.36]);

/* Jutetasche: eigene Fotos, einmal mit hellem Leinenfeld und einmal aus reiner Jute.
   „raw“ = in dieser Farbe das Foto unverändert zeigen, sonst wird es eingefärbt. */
const BAG_NATURAL = "#c6a56a";

function bagPhoto(name) {
  return { src: "img/kleidung/" + name + ".webp", x: 50, y: 54, w: 300, h: 368, raw: BAG_NATURAL, area: { x: 82, y: 232, w: 238, h: 164 } };
}

MOCKUPS.tasche.photos = { vorne: bagPhoto("tasche-leinenfeld"), hinten: bagPhoto("tasche-jute") };
MOCKUPS.tasche.fullArea = false;

// Naturjute hat in allen Größen vorne ein helles Leinenfeld (siehe Größenübersicht), Schwarz und Weiß sind durchgehend gefärbt.
function bagHasPanel() {
  return selectedChoice("designerShirt", BAG_COLORS).id === "natur";
}

/* Baby & Kind */
const BZ_COLORS = [
  { id: "bz-white", label: "White", hex: "#FFFFFF" },
  { id: "bz-powder-pink", label: "Powder Pink", hex: "#F4CFD6" },
  { id: "bz-dusty-blue", label: "Dusty Blue", hex: "#8FA9C0" },
  { id: "bz-mint", label: "Mint", hex: "#A8E0C8" },
  { id: "bz-lavender", label: "Lavender", hex: "#B9A6D6" },
  { id: "bz-soft-yellow", label: "Soft Yellow", hex: "#F7E08A" },
  { id: "bz-organic-natural", label: "Organic Natural", hex: "#EFE6D2" },
  { id: "bz-heather-grey-melange", label: "Heather Grey Melange", hex: "#B9B9BB" },
  { id: "bz-bubble-gum-pink", label: "Bubble Gum Pink", hex: "#E87BAC" },
  { id: "bz-fuchsia", label: "Fuchsia", hex: "#D6247C" },
  { id: "bz-red", label: "Red", hex: "#C8102E" },
  { id: "bz-orange", label: "Orange", hex: "#F26B21" },
  { id: "bz-kelly-green", label: "Kelly Green", hex: "#2F9A41" },
  { id: "bz-surf-blue", label: "Surf Blue", hex: "#2A8FC7" },
  { id: "bz-heather-blue", label: "Heather Blue", hex: "#7C9CC2" },
  { id: "bz-cobalt-blue", label: "Cobalt Blue", hex: "#1F4FB5" },
  { id: "bz-nautical-navy", label: "Nautical Navy", hex: "#1F2A44" },
  { id: "bz-mocha", label: "Mocha", hex: "#6F4E37" },
  { id: "bz-charcoal-grey-melange", label: "Charcoal Grey Melange", hex: "#4B4F54" },
  { id: "bz-black", label: "Black", hex: "#111111" }
];
const LK_COLORS = [
  { id: "lk-white", label: "White", hex: "#FFFFFF" },
  { id: "lk-natural", label: "Natural", hex: "#EFE6D2" },
  { id: "lk-babypink", label: "Babypink", hex: "#F4C6D3" },
  { id: "lk-babyblue", label: "Babyblue", hex: "#A9CBE8" },
  { id: "lk-lime-green", label: "Lime Green", hex: "#8DC63F" },
  { id: "lk-heather-grey", label: "Heather Grey", hex: "#B9B9BB" },
  { id: "lk-cherry", label: "Cherry", hex: "#B0122A" },
  { id: "lk-deep-royal", label: "Deep Royal", hex: "#1F3F99" },
  { id: "lk-navy", label: "Navy", hex: "#1C2340" },
  { id: "lk-black", label: "Black", hex: "#111111" }
];
const AT_COLORS = [
  { id: "at-white", label: "White", hex: "#FFFFFF" },
  { id: "at-stone", label: "Stone", hex: "#D8CDB8" },
  { id: "at-pink", label: "Pink", hex: "#F2B6C6" },
  { id: "at-columbia-blue", label: "Columbia Blue", hex: "#9CC3E4" },
  { id: "at-red", label: "Red", hex: "#C8102E" },
  { id: "at-navy", label: "Navy", hex: "#1C2340" },
  { id: "at-black", label: "Black", hex: "#111111" }
];
const FK_COLORS = [
  { id: "fk-white", label: "White", hex: "#FFFFFF" },
  { id: "fk-natural", label: "Natural", hex: "#EFE6D2" },
  { id: "fk-light-pink", label: "Light Pink", hex: "#F4C6D3" },
  { id: "fk-fuchsia", label: "Fuchsia", hex: "#D6247C" },
  { id: "fk-red", label: "Red", hex: "#C8102E" },
  { id: "fk-vintage-heather-red", label: "Vintage Heather Red", hex: "#B5474E" },
  { id: "fk-burgundy", label: "Burgundy", hex: "#6D1F2E" },
  { id: "fk-orange", label: "Orange", hex: "#F26B21" },
  { id: "fk-sunflower", label: "Sunflower", hex: "#F7C21B" },
  { id: "fk-yellow", label: "Yellow", hex: "#F7E21B" },
  { id: "fk-lime", label: "Lime", hex: "#A6CE39" },
  { id: "fk-kelly-green", label: "Kelly Green", hex: "#2F9A41" },
  { id: "fk-retro-heather-green", label: "Retro Heather Green", hex: "#4E8E5E" },
  { id: "fk-bottle-green", label: "Bottle Green", hex: "#1F3D2F" },
  { id: "fk-sky-blue", label: "Sky Blue", hex: "#8EC5E8" },
  { id: "fk-azure-blue", label: "Azure Blue", hex: "#3B8FD0" },
  { id: "fk-royal-blue", label: "Royal Blue", hex: "#1F4FB5" },
  { id: "fk-retro-heather-royal", label: "Retro Heather Royal", hex: "#4A6BB0" },
  { id: "fk-navy", label: "Navy", hex: "#1C2340" },
  { id: "fk-vintage-heather-navy", label: "Vintage Heather Navy", hex: "#3A4660" },
  { id: "fk-deep-navy", label: "Deep Navy", hex: "#1A1F33" },
  { id: "fk-purple", label: "Purple", hex: "#5B2C83" },
  { id: "fk-heather-grey", label: "Heather Grey", hex: "#B9B9BB" },
  { id: "fk-dark-grey-heather", label: "Dark Grey Heather", hex: "#4B4F54" },
  { id: "fk-black", label: "Black", hex: "#111111" }
];
const FP_COLORS = [
  { id: "fp-white", label: "White", hex: "#FFFFFF" },
  { id: "fp-light-pink", label: "Light Pink", hex: "#F4C6D3" },
  { id: "fp-sunflower", label: "Sunflower", hex: "#F7C21B" },
  { id: "fp-red", label: "Red", hex: "#C8102E" },
  { id: "fp-burgundy", label: "Burgundy", hex: "#6D1F2E" },
  { id: "fp-purple", label: "Purple", hex: "#5B2C83" },
  { id: "fp-sky-blue", label: "Sky Blue", hex: "#8EC5E8" },
  { id: "fp-royal-blue", label: "Royal Blue", hex: "#1F4FB5" },
  { id: "fp-navy", label: "Navy", hex: "#1C2340" },
  { id: "fp-deep-navy", label: "Deep Navy", hex: "#1A1F33" },
  { id: "fp-bottle-green", label: "Bottle Green", hex: "#1F3D2F" },
  { id: "fp-heather-grey", label: "Heather Grey", hex: "#B9B9BB" },
  { id: "fp-black", label: "Black", hex: "#111111" }
];
const BIB_COLORS = [{ id: "bib-weiss", label: "Weiß", hex: "#FFFFFF" }];
const BODY_LANG = "M 168 98 L 110 116 L 80 170 L 70 300 L 94 312 L 108 296 L 116 200 L 118 330 C 118 360 150 380 176 392 L 176 410 L 224 410 L 224 392 C 250 380 282 360 282 330 L 284 200 L 292 296 L 306 312 L 330 300 L 320 170 L 290 116 L 232 98 C 232 124 218 140 200 140 C 182 140 168 124 168 98 Z";
const BODY_ART = {
  vorne: {
    body: BODY_LANG,
    neck: "M 168 98 C 168 124 182 140 200 140 C 218 140 232 124 232 98 L 224 98 C 224 118 214 130 200 130 C 186 130 176 118 176 98 Z",
    cuffBandL: "M 72 288 L 70 300 L 94 312 L 96 300 Z",
    cuffBandR: "M 328 288 L 330 300 L 306 312 L 304 300 Z",
    hem: "M 176 400 L 224 400",
    buttons: "M 183 404 a 3 3 0 1 0 6 0 a 3 3 0 1 0 -6 0 M 197 404 a 3 3 0 1 0 6 0 a 3 3 0 1 0 -6 0 M 211 404 a 3 3 0 1 0 6 0 a 3 3 0 1 0 -6 0",
    foldA: "M 130 220 C 138 234 136 250 130 262",
    foldB: "M 270 220 C 262 234 264 250 270 262"
  }
};
const BIB_BODY = "M 130 112 C 110 112 96 132 96 160 L 96 312 C 96 372 140 404 200 404 C 260 404 304 372 304 312 L 304 160 C 304 132 290 112 270 112 C 262 144 236 166 200 166 C 164 166 138 144 130 112 Z";
const BIB_ART = {
  vorne: {
    body: BIB_BODY,
    pocket: "M 132 120 C 116 122 104 138 104 162 L 104 312 C 104 366 144 396 200 396 C 256 396 296 366 296 312 L 296 162 C 296 138 284 122 268 120 C 258 152 234 174 200 174 C 166 174 142 152 132 120 Z"
  }
};
const HAT_ART = {
  vorne: {
    body: "M 132 270 C 132 190 150 150 200 148 C 250 150 268 190 268 270 C 320 276 352 300 356 326 C 300 342 100 342 44 326 C 48 300 80 276 132 270 Z",
    hem: "M 132 270 C 170 262 230 262 268 270",
    foldA: "M 150 188 C 180 176 220 176 250 188",
    pocket: "M 60 318 C 140 332 260 332 340 318 M 72 306 C 150 320 250 320 328 306"
  }
};
function kidProfile(base, extra) {
  return Object.assign({}, base, extra);
}
MOCKUPS["baby-shirt"] = kidProfile(MOCKUPS.shirt, {
  colors: BZ_COLORS, defaultColor: "bz-white", colorLegend: "Shirt-Farbe", frontOnly: true,
  areas: { vorne: { x: 150, y: 168, w: 100, h: 100 } },
  aria: { vorne: "Baby-T-Shirt Vorderseite" },
  notes: null, note: "Gestrichelter Bereich: etwa 12 × 12 cm auf der Brust. Foto: KI-Visualisierung."
});
MOCKUPS["baby-body"] = {
  colors: LK_COLORS, defaultColor: "lk-white", defaultFoil: "schwarz", colorLegend: "Body-Farbe", frontOnly: true,
  areas: { vorne: { x: 150, y: 176, w: 100, h: 100 } },
  art: BODY_ART,
  places: { vorne: "Brust" },
  aria: { vorne: "Babybody Langarm Vorderseite" },
  note: "Gestrichelter Bereich: etwa 12 × 12 cm auf der Brust. Foto: KI-Visualisierung.",
  shadow: { cx: 200, cy: 416, rx: 90, ry: 5, opacity: 0.07 },
  stroke: 1.5,
  depth: false
};
MOCKUPS.laetzchen = {
  colors: BIB_COLORS, defaultColor: "bib-weiss", defaultFoil: "schwarz", colorLegend: "Lätzchen", frontOnly: true,
  areas: { vorne: { x: 140, y: 206, w: 120, h: 130 } },
  art: BIB_ART,
  places: { vorne: "Vorderseite" },
  aria: { vorne: "Lätzchen Vorderseite" },
  note: "Gestrichelter Bereich: etwa 14 × 14 cm. Foto: KI-Visualisierung.",
  shadow: { cx: 200, cy: 412, rx: 96, ry: 5, opacity: 0.07 },
  stroke: 1.5,
  depth: false
};
MOCKUPS.anglerhut = {
  colors: AT_COLORS, defaultColor: "at-white", defaultFoil: "schwarz", colorLegend: "Hutfarbe", frontOnly: true,
  areas: { vorne: { x: 152, y: 196, w: 96, h: 58 } },
  art: HAT_ART,
  places: { vorne: "Vorne an der Krone" },
  aria: { vorne: "Kinder-Anglerhut Vorderseite" },
  note: "Gestrichelter Bereich: etwa 8 × 5 cm vorne an der Krone. Foto: KI-Visualisierung.",
  shadow: { cx: 200, cy: 348, rx: 140, ry: 5, opacity: 0.07 },
  stroke: 1.5,
  depth: false
};
MOCKUPS["kinder-shirt"] = kidProfile(MOCKUPS.shirt, {
  colors: FK_COLORS, defaultColor: "fk-white", colorLegend: "Shirt-Farbe",
  aria: { vorne: "Kinder-T-Shirt Vorderseite", hinten: "Kinder-T-Shirt Rückseite" },
  notes: { vorne: "Gestrichelter Bereich: etwa 20 × 25 cm (je nach Größe).", hinten: "Gestrichelter Bereich: etwa 20 × 25 cm (je nach Größe)." }
});
MOCKUPS["kinder-polo"] = kidProfile(MOCKUPS.polo, {
  colors: FP_COLORS, defaultColor: "fp-white", colorLegend: "Polo-Farbe",
  aria: { vorne: "Kinder-Poloshirt Vorderseite", hinten: "Kinder-Poloshirt Rückseite" },
  notes: { vorne: "Gestrichelter Bereich: etwa 7 × 7 cm, Brust links.", hinten: "Gestrichelter Bereich: etwa 20 × 25 cm (je nach Größe)." }
});

const BZ11_IDS = ["bz-white", "bz-powder-pink", "bz-bubble-gum-pink", "bz-red", "bz-dusty-blue", "bz-nautical-navy", "bz-heather-grey-melange", "bz-black"];
const F240K_IDS = ["fk-white", "fk-red", "fk-royal-blue", "fk-deep-navy", "fk-heather-grey", "fk-dark-grey-heather", "fk-black"];
const PW_COLORS = [
  { id: "pw-white", label: "White", hex: "#FFFFFF" },
  { id: "pw-natural", label: "Natural", hex: "#EFE6D2" },
  { id: "pw-khaki", label: "Khaki", hex: "#B9A77E" },
  { id: "pw-red", label: "Red", hex: "#C8102E" },
  { id: "pw-turquoise", label: "Turquoise", hex: "#1FA5B8" },
  { id: "pw-royal", label: "Royal", hex: "#1F4FB5" },
  { id: "pw-navy", label: "Navy", hex: "#1C2340" },
  { id: "pw-black", label: "Black", hex: "#111111" }
];
const APRON_BODY = "M 150 70 L 250 70 L 250 160 C 262 175 278 182 300 186 L 306 440 Q 306 448 298 448 L 102 448 Q 94 448 94 440 L 100 186 C 122 182 138 175 150 160 Z";
const APRON_ART = {
  vorne: {
    body: APRON_BODY,
    cord: "M 152 72 C 156 26 244 26 248 72 M 100 190 C 80 200 66 214 60 236 M 300 190 C 320 200 334 214 340 236",
    hem: "M 150 80 L 250 80 M 102 438 L 298 438",
    foldA: "M 140 300 C 146 340 144 380 138 420",
    foldB: "M 260 300 C 254 340 256 380 262 420"
  }
};
MOCKUPS["baby-langarm"] = kidProfile(MOCKUPS.langarm, {
  colors: BZ_COLORS.filter(function (c) { return BZ11_IDS.indexOf(c.id) !== -1; }), defaultColor: "bz-white", colorLegend: "Shirt-Farbe", frontOnly: true,
  areas: { vorne: { x: 155, y: 170, w: 90, h: 90 }, hinten: { x: 155, y: 170, w: 90, h: 90 } },
  aria: { vorne: "Baby-Langarmshirt Vorderseite" },
  notes: null, note: "Gestrichelter Bereich: etwa 12 × 12 cm auf der Brust."
});
MOCKUPS["kinder-langarm"] = kidProfile(MOCKUPS.langarm, {
  colors: FK_COLORS.filter(function (c) { return F240K_IDS.indexOf(c.id) !== -1; }), defaultColor: "fk-white", colorLegend: "Shirt-Farbe",
  aria: { vorne: "Kinder-Langarmshirt Vorderseite", hinten: "Kinder-Langarmshirt Rückseite" },
  notes: { vorne: "Gestrichelter Bereich: etwa 20 × 25 cm (je nach Größe).", hinten: "Gestrichelter Bereich: etwa 20 × 25 cm (je nach Größe)." }
});
MOCKUPS.schuerze = {
  colors: PW_COLORS, defaultColor: "pw-black", defaultFoil: "weiss", colorLegend: "Schürzenfarbe", frontOnly: true,
  areas: { vorne: { x: 140, y: 140, w: 120, h: 140 } },
  art: APRON_ART,
  places: { vorne: "Brust" },
  aria: { vorne: "Küchenschürze Vorderseite" },
  note: "Gestrichelter Bereich: etwa 22 × 26 cm auf Latz und Brust.",
  shadow: { cx: 200, cy: 456, rx: 110, ry: 5, opacity: 0.07 },
  stroke: 1.5,
  depth: false
};
MOCKUPS.kappe.photos = photoSet("kappe", 330, [0.5, 0.38], null);
MOCKUPS["kappe-kinder"].photos = MOCKUPS.kappe.photos;
MOCKUPS["baby-shirt"].photos = photoSet("baby-shirt", 320, [0.5, 0.42], null);
MOCKUPS["baby-body"].photos = photoSet("baby-body", 320, [0.5, 0.4], null);
MOCKUPS.laetzchen.photos = photoSet("laetzchen", 250, [0.5, 0.62], null);
MOCKUPS.anglerhut.photos = photoSet("anglerhut", 330, [0.5, 0.36], null);
// Kappen und Hut: nur vorne bedruckbar, daher bleibt dort der kleine Bereich.
MOCKUPS.kappe.fullArea = false;
MOCKUPS["kappe-kinder"].fullArea = false;
MOCKUPS.anglerhut.fullArea = false;
// Reißverschluss vorne: dort bleibt der Brustbereich, hinten ist alles frei.
["jacke", "fleece"].forEach(function (id) {
  if (MOCKUPS[id]) MOCKUPS[id].fullArea = { vorne: false };
});

function fullAreaAllowed(profile, side) {
  if (!profile || !profile.photos) return false;
  const rule = profile.fullArea;
  if (rule === false) return false;
  if (rule && rule[side] === false) return false;
  return true;
}



function alphaBounds(data, width, height) {
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      if (data[(y * width + x) * 4 + 3] < 40) continue;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  if (x1 < 0) return null;
  // Breite des Rumpfs (ohne Ärmel): Zeile im unteren Teil des Kleidungsstücks.
  // Von der Mitte aus bis zur ersten Lücke messen, damit anliegende Ärmel nicht mitzählen.
  const row = Math.round(y0 + (y1 - y0) * 0.78);
  const mid = Math.round((x0 + x1) / 2);
  const solid = function (x) { return data[(row * width + x) * 4 + 3] >= 40; };
  // Kleine durchsichtige Stellen im Foto (Nähte, Tasche) zählen nicht als Lücke.
  const gap = Math.max(4, Math.round(width * 0.012));
  const walk = function (from, step, limit) {
    let edge = from;
    let miss = 0;
    for (let x = from; step < 0 ? x >= limit : x <= limit; x += step) {
      if (solid(x)) { edge = x; miss = 0; } else if (++miss > gap) break;
    }
    return edge;
  };
  const bx0 = walk(mid, -1, x0);
  const bx1 = walk(mid, 1, x1);
  const narrow = bx1 - bx0 < (x1 - x0) * 0.2;
  // Schulterlinie: erste Zeile von oben, die fast so breit ist wie der Rumpf (unter Kragen bzw. Kapuze).
  let top = y0;
  for (let y = y0; y < y1; y += 2) {
    let rx0 = -1, rx1 = -1;
    for (let x = x0; x <= x1; x += 2) {
      if (data[(y * width + x) * 4 + 3] < 40) continue;
      if (rx0 < 0) rx0 = x;
      rx1 = x;
    }
    if (rx0 >= 0 && rx1 - rx0 >= (narrow ? x1 - x0 : bx1 - bx0) * 0.9) { top = y; break; }
  }
  return {
    topY: top / height,
    x0: x0 / width, y0: y0 / height, x1: (x1 + 1) / width, y1: (y1 + 1) / height,
    bodyX: (narrow ? x0 : bx0) / width,
    bodyW: ((narrow ? x1 - x0 : bx1 - bx0) + 1) / width
  };
}

function photoFor(profile, side) {
  if (profile === MOCKUPS.tasche && side !== "hinten" && !bagHasPanel()) return profile.photos.hinten;
  return profile && profile.photos ? (profile.photos[side] || profile.photos.vorne) : null;
}

const photoCache = {};

function loadPhoto(src) {
  let entry = photoCache[src];
  if (!entry) {
    entry = photoCache[src] = { img: new Image(), ready: false, tints: {}, ref: 1 };
    entry.img.onload = function () {
      entry.ready = true;
      const probe = document.createElement("canvas");
      probe.width = entry.img.naturalWidth;
      probe.height = entry.img.naturalHeight;
      const pctx = probe.getContext("2d");
      pctx.drawImage(entry.img, 0, 0);
      const data = pctx.getImageData(0, 0, probe.width, probe.height).data;
      const hist = new Uint32Array(256);
      let count = 0;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 250) continue;
        hist[Math.round(data[i] * 0.299 + data[i + 1] * 0.587 + data[i + 2] * 0.114)] += 1;
        count += 1;
      }
      let acc = 0;
      for (let v = 255; v >= 0; v -= 1) {
        acc += hist[v];
        if (acc > count * 0.2) { entry.ref = Math.max(v, 1) / 255; break; }
      }
      entry.pixels = data;
      entry.width = probe.width;
      entry.height = probe.height;
      entry.bbox = alphaBounds(data, probe.width, probe.height);
      if (typeof entry.onready === "function") entry.onready();
    };
    entry.img.onerror = function () {
      entry.failed = true;
      if (placement.active) paintShirt();
    };
    entry.img.src = src;
  }
  return entry;
}

function tintedPhoto(photo, hex) {
  const entry = loadPhoto(photo.src);
  if (!entry.ready) {
    entry.onready = function () { if (placement.active) paintShirt(); };
    return null;
  }
  if (entry.tints[hex]) return entry.tints[hex];
  if (photo.raw === hex) {
    const plain = document.createElement("canvas");
    plain.width = entry.width;
    plain.height = entry.height;
    plain.getContext("2d").drawImage(entry.img, 0, 0);
    entry.tints[hex] = plain;
    return plain;
  }
  const base = hexRgb(hex);
  const lum = (base.r * 0.299 + base.g * 0.587 + base.b * 0.114) / 255;
  const dark = Math.pow(1 - lum, 1.5);
  const gain = 1 + dark * 1.4;
  const lift = dark * 30;
  const canvas = document.createElement("canvas");
  canvas.width = entry.width;
  canvas.height = entry.height;
  const ctx = canvas.getContext("2d");
  const out = ctx.createImageData(entry.width, entry.height);
  const src = entry.pixels;
  const dst = out.data;
  for (let i = 0; i < src.length; i += 4) {
    const l = (src[i] * 0.299 + src[i + 1] * 0.587 + src[i + 2] * 0.114) / 255;
    let d = l / entry.ref - 1;
    if (d > 0.08) d = 0.08;
    if (photo.raw) d *= 0.35 + 0.65 * dark; // grobes Jutegewebe auf hellen Farben ruhiger zeigen
    const k = 1 + d * gain;
    const extra = lift * Math.max(0, 1 + d * 4);
    const wash = 1 - dark;
    dst[i] = Math.max(0, Math.min(255, base.r * k + extra * (1 - 0.5 * wash) * 0.9));
    dst[i + 1] = Math.max(0, Math.min(255, base.g * k + extra * 0.9));
    dst[i + 2] = Math.max(0, Math.min(255, base.b * k + extra * 0.9));
    dst[i + 3] = src[i + 3];
  }
  ctx.putImageData(out, 0, 0);
  entry.tints[hex] = canvas;
  return canvas;
}

function tintedUrl(photo, hex) {
  const canvas = tintedPhoto(photo, hex);
  if (!canvas) return null;
  if (canvas.photoUrl) return canvas.photoUrl;
  if (!canvas.photoPending) {
    canvas.photoPending = true;
    canvas.toBlob(function (blob) {
      if (blob) canvas.photoUrl = URL.createObjectURL(blob);
      if (placement.active) paintShirt();
    }, "image/png");
  }
  return null;
}

function photoArea(photo, base) {
  if (photo.area) return photo.area;
  const w = Math.round(base.w * photo.k);
  const h = Math.round(base.h * photo.k);
  return {
    x: Math.round(photo.x + photo.ax * photo.w - w / 2),
    y: Math.round(photo.y + photo.ay * photo.h - h / 2),
    w: w, h: h
  };
}

const MOCKUP_DECO = [
  { id: "bagHandleL", key: "handleL", mode: "under" },
  { id: "bagHandleR", key: "handleR", mode: "under" },
  { id: "shirtFoldA", key: "foldA", width: 1.6, ink: "whisper" },
  { id: "shirtFoldB", key: "foldB", width: 1.6, ink: "whisper" },
  { id: "shirtFoldC", key: "foldC", width: 1.6, ink: "whisper" },
  { id: "shirtNeck", key: "neck", mode: "solid" },
  { id: "garmentRib", key: "rib", mode: "solid" },
  { id: "garmentCuffBandL", key: "cuffBandL", mode: "solid" },
  { id: "garmentCuffBandR", key: "cuffBandR", mode: "solid" },
  { id: "shirtCuffL", key: "cuffL", width: 3.2, ink: "shade" },
  { id: "shirtCuffR", key: "cuffR", width: 3.2, ink: "shade" },
  { id: "shirtHem", key: "hem", width: 2.2, ink: "shade" },
  { id: "garmentPocket", key: "pocket", width: 1.6, ink: "shade" },
  { id: "garmentPlacket", key: "placket", width: 1.8, ink: "shade" },
  { id: "garmentZipper", key: "zipper", width: 1.5, ink: "shade" },
  { id: "garmentButtons", key: "buttons", width: 1.35, ink: "shade" },
  { id: "garmentCord", key: "cord", width: 1.25, ink: "shade" },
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

function printArea(side) {
  const profile = activeProfile();
  const areas = profile.areas;
  const base = areas[side] || areas.vorne;
  const photo = photoFor(profile, side);
  return photo ? photoArea(photo, base) : base;
}

/* Ganzes Kleidungsstück als Fläche (aus dem Umriss des Fotos). Kappen/Hut und gezeichnete Artikel behalten printArea. */
const MAX_PRINT_CM = 48;

function garmentArea(side) {
  const profile = activeProfile();
  if (!fullAreaAllowed(profile, side)) return null;
  const photo = photoFor(profile, side);
  const entry = photo && photoCache[photo.src];
  if (!entry || !entry.ready || entry.failed || !entry.bbox) return null;
  const b = entry.bbox;
  const inset = photo.w * 0.015;
  // Realistische Druckbreite: höchstens Rumpfbreite und höchstens MAX_PRINT_CM.
  const print = printArea(side);
  const bodyLeft = photo.x + b.bodyX * photo.w + inset * 2;
  const bodyRight = bodyLeft + b.bodyW * photo.w - inset * 4;
  const factor = cmPerUnit(side);
  const cap = factor ? MAX_PRINT_CM / factor : print.w * 1.6;
  const maxW = Math.min(bodyRight - bodyLeft, cap);
  const center = (bodyLeft + bodyRight) / 2;
  const left = Math.max(bodyLeft, Math.min(center - maxW / 2, bodyRight - maxW));
  return {
    x: photo.x + b.x0 * photo.w + inset,
    y: photo.y + b.y0 * photo.h + inset,
    w: (b.x1 - b.x0) * photo.w - inset * 2,
    h: (b.y1 - b.y0) * photo.h - inset * 2,
    maxW: maxW,
    bodyX: left,
    minTop: Math.min(photo.y + (b.topY || b.y0) * photo.h + photo.h * 0.03, print.y),
    full: true
  };
}

function shirtArea(side) {
  return garmentArea(side) || printArea(side);
}

/* Startplatz und -größe wie bisher (Brust), umgerechnet auf die ganze Fläche. */
function defaultSpot(side) {
  const area = shirtArea(side);
  const print = printArea(side);
  return {
    nx: (print.x + print.w * 0.5 - area.x) / area.w,
    ny: (print.y + print.h * 0.42 - area.y) / area.h,
    nw: (print.w * 0.78) / area.w
  };
}

/* Zentimeter je SVG-Einheit, aus der Angabe „etwa A × B cm“ des bisherigen Bereichs. */
function cmPerUnit(side) {
  const note = areaNoteText(activeProfile(), side);
  const match = /(\d+)\s*×\s*(\d+)\s*cm/.exec(note || "");
  if (!match) return null;
  return Number(match[1]) / printArea(side).w;
}

function itemSizeCm(item, side) {
  const factor = cmPerUnit(side);
  if (!factor) return null;
  const box = itemMetrics(item, shirtArea(side));
  const b = rotatedBounds(box, item.rotate);
  return { w: Math.max(1, Math.round(b.w * factor)), h: Math.max(1, Math.round(b.h * factor)) };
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
  const area = shirtArea(side);
  const print = printArea(side);
  const px = (area.x + item.nx * area.w - print.x) / print.w;
  const py = (area.y + item.ny * area.h - print.y) / print.h;
  const horizontal = px < 0.4 ? "links" : px > 0.6 ? "rechts" : "mittig";
  const vertical = py < 0.38 ? "oben" : py > 0.62 ? "unten" : "";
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

/* Abstand Zeilenmitte → Grundlinie (halbe x-Höhe). Safari und Chrome rechnen „middle“ verschieden,
   deshalb überall selbst bestimmen: Vorschau, gespeichertes Bild und Auswahl sehen dann gleich aus. */
function textMiddle(font, size) {
  textWidth("x", font, 100);
  return measureCtx.measureText("x").actualBoundingBoxAscent / 200 * size;
}

function itemMetrics(item, area) {
  const cx = area.x + item.nx * area.w;
  const cy = area.y + item.ny * area.h;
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
  item.nw = Math.min(1, Math.max(area.full ? 0.06 : 0.18, item.nw || 0.7));
  item.rotate = Math.max(-180, Math.min(180, item.rotate || 0));
  let guard = 0;
  let box = itemMetrics(item, area);
  let bounds = rotatedBounds(box, item.rotate);
  const maxW = Math.min(area.w, area.maxW || area.w);
  while (guard < 30 && (bounds.w > maxW || bounds.h > area.h)) {
    item.nw *= 0.9;
    box = itemMetrics(item, area);
    bounds = rotatedBounds(box, item.rotate);
    guard += 1;
  }
  const minX = bounds.w / 2 / area.w;
  const minY = bounds.h / 2 / area.h;
  if (area.bodyX != null && area.maxW) {
    // Seitlich im Rumpf bleiben (nicht auf die Ärmel oder daneben).
    const left = (area.bodyX + bounds.w / 2 - area.x) / area.w;
    const right = (area.bodyX + area.maxW - bounds.w / 2 - area.x) / area.w;
    item.nx = right <= left ? (left + right) / 2 : Math.min(right, Math.max(left, item.nx));
  } else if (minX >= 0.5) item.nx = 0.5;
  else item.nx = Math.min(1 - minX, Math.max(minX, item.nx));
  if (minY >= 0.5) item.ny = 0.5;
  else item.ny = Math.min(1 - minY, Math.max(minY, item.ny));
  if (area.minTop != null) {
    // Nicht über Kragen oder Kapuze.
    const topLimit = (area.minTop + bounds.h / 2 - area.y) / area.h;
    if (item.ny < topLimit) item.ny = Math.min(topLimit, 1 - minY);
  }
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
  document.getElementById("designerPlaceTools").hidden = mode !== "shirt";
  document.getElementById("designerSizeChoice").hidden = mode === "shirt";
  const config = designConfig(designState.product);
  document.getElementById("designerBagSizeChoice").hidden = mode !== "shirt" || !(config && config.sizes);
}

function weaveStroke(hex) {
  if (isDarkHex(hex)) return "rgba(255,255,255,0.14)";
  if (String(hex).toLowerCase() === "#f6f3ee") return "rgba(80,70,60,0.11)";
  return "rgba(92,60,24,0.16)";
}

function stitchStroke(hex) {
  return isDarkHex(hex) ? "rgba(255,255,255,0.7)" : "rgba(62,40,16,0.7)";
}

function whisperStroke(hex) {
  return isDarkHex(hex) ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.07)";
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
  node.setAttribute("stroke", decoStroke(slot.ink, color, shade, line));
  node.setAttribute("stroke-width", String(slot.width));
}

function decoStroke(kind, color, shade, line) {
  if (kind === "stitch") return stitchStroke(color.hex);
  if (kind === "whisper") return whisperStroke(color.hex);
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
  const photo = photoFor(profile, placement.side);
  const url = photo ? tintedUrl(photo, color.hex) : null;
  const tinted = photo && photoCache[photo.src] && !photoCache[photo.src].failed ? photo : null;
  const svgEl = document.getElementById("designerShirt");
  const photoEl = document.getElementById("shirtPhoto");
  svgEl.classList.toggle("is-photo", Boolean(tinted));
  if (tinted) {
    photoEl.setAttribute("x", String(photo.x));
    photoEl.setAttribute("y", String(photo.y));
    photoEl.setAttribute("width", String(photo.w));
    photoEl.setAttribute("height", String(photo.h));
    if (url) photoEl.setAttribute("href", url);
    if (url || photoEl.getAttribute("href")) photoEl.removeAttribute("visibility");
  } else {
    photoEl.setAttribute("visibility", "hidden");
  }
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
    shadow.setAttribute("cx", String(tinted ? 200 : profile.shadow.cx));
    shadow.setAttribute("cy", String(tinted ? photo.y + photo.h + 3 : profile.shadow.cy));
    shadow.setAttribute("rx", String(tinted ? Math.round(photo.w * 0.34) : profile.shadow.rx));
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
  if (area.full) guide.setAttribute("visibility", "hidden");
  else guide.removeAttribute("visibility");
  const itemsLayer = document.getElementById("shirtItems");
  if (area.full) {
    const maskEl = document.getElementById("garmentMask");
    const maskImage = document.getElementById("garmentMaskImage");
    [maskEl, maskImage].forEach(function (node) {
      node.setAttribute("x", String(photo.x));
      node.setAttribute("y", String(photo.y));
      node.setAttribute("width", String(photo.w));
      node.setAttribute("height", String(photo.h));
    });
    if (maskImage.getAttribute("href") !== photo.src) maskImage.setAttribute("href", photo.src);
    itemsLayer.removeAttribute("clip-path");
    itemsLayer.setAttribute("mask", "url(#garmentMask)");
  } else {
    itemsLayer.removeAttribute("mask");
    itemsLayer.setAttribute("clip-path", "url(#shirtClip)");
  }
  // Der Text bleibt per clampItem im Druckbereich; der Rand hier hält nur Rahmen und Griff greifbar.
  const clip = document.getElementById("shirtClipRect");
  const clipPad = 30 * svgUnitsPerPixel();
  clip.setAttribute("x", String(area.x - clipPad));
  clip.setAttribute("y", String(area.y - clipPad));
  clip.setAttribute("width", String(area.w + clipPad * 2));
  clip.setAttribute("height", String(area.h + clipPad * 2));
  const labels = profile.aria;
  document.getElementById("designerShirt").setAttribute("aria-label", placement.side === "hinten" ? labels.hinten : labels.vorne);
}

function ensureGroup(item) {
  const layer = document.getElementById("shirtItems");
  let group = layer.querySelector('[data-id="' + item.id + '"]');
  if (group) return group;
  group = svgNode("g", { class: "place-item", "data-id": item.id, "data-kind": "text" });
  group.append(svgNode("rect", { class: "place-hit", fill: "transparent" }));
  group.append(svgNode("text", { class: "place-text", "text-anchor": "middle" }));
  // Rahmen und Griff liegen in einer eigenen Ebene, damit sie am Rand des Shirts nicht mit ausgeblendet werden.
  const overlay = svgNode("g", { class: "place-item place-overlay", "data-id": item.id });
  overlay.append(svgNode("rect", { class: "place-frame", "vector-effect": "non-scaling-stroke" }));
  overlay.append(svgNode("circle", { class: "place-scale-hit", r: "24", fill: "transparent" }));
  overlay.append(svgNode("circle", { class: "place-scale", r: "12", "vector-effect": "non-scaling-stroke" }));
  // Dreh-Griff oben rechts: funktioniert mit Maus und Finger.
  overlay.append(svgNode("circle", { class: "place-rotate-hit", r: "24", fill: "transparent" }));
  const turn = svgNode("g", { class: "place-rotate" });
  turn.append(svgNode("circle", { r: "13", "vector-effect": "non-scaling-stroke" }));
  turn.append(svgNode("path", { class: "place-rotate-icon", d: "M5.6 -3.6 A6.4 6.4 0 1 0 6.3 1.8 M6.6 -7.6 L5.6 -3.6 L1.6 -4.6", "vector-effect": "non-scaling-stroke" }));
  overlay.append(turn);
  [group, overlay].forEach(function (node) {
    node.addEventListener("pointerdown", onPlacePointerDown);
    node.addEventListener("pointermove", onPlacePointerMove);
    node.addEventListener("pointerup", onPlacePointerUp);
    node.addEventListener("pointercancel", onPlacePointerUp);
  });
  layer.append(group);
  document.getElementById("shirtHandles").append(overlay);
  return group;
}

function overlayFor(item) {
  return document.querySelector('#shirtHandles [data-id="' + item.id + '"]');
}

function paintItem(group, item) {
  const area = shirtArea(placement.side);
  const box = itemMetrics(item, area);
  const overlay = overlayFor(item) || group;
  const transform = "translate(" + box.cx + " " + box.cy + ") rotate(" + (item.rotate || 0) + ")";
  const selected = item.id === placement.selectedId ? " is-selected" : "";
  group.setAttribute("transform", transform);
  group.setAttribute("class", "place-item" + selected);
  if (overlay !== group) {
    overlay.setAttribute("transform", transform);
    overlay.setAttribute("class", "place-item place-overlay" + selected);
  }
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
        y: String((index - (box.lines.length - 1) / 2) * box.fontSize * 1.12 + textMiddle(font, box.fontSize))
      });
      span.textContent = line || " ";
      text.append(span);
    });
  }
  const frame = overlay.querySelector(".place-frame");
  frame.setAttribute("x", String(-box.w / 2));
  frame.setAttribute("y", String(-box.h / 2));
  frame.setAttribute("width", String(box.w));
  frame.setAttribute("height", String(box.h));
  frame.setAttribute("rx", "4");
  // Griff und Trefferfläche bleiben auf dem Bildschirm gleich groß, egal wie klein die Vorschau ist.
  const unit = svgUnitsPerPixel();
  const handle = overlay.querySelector(".place-scale");
  handle.setAttribute("cx", String(box.w / 2));
  handle.setAttribute("cy", String(box.h / 2));
  handle.setAttribute("r", String(Math.round(11 * unit * 10) / 10));
  const turnHandle = overlay.querySelector(".place-rotate");
  if (turnHandle) {
    // Etwas schräg außerhalb der Ecke, damit er auch bei kleinem Text nicht am Größen-Griff klebt.
    const tx = box.w / 2 + 14 * unit;
    const ty = -box.h / 2 - 14 * unit;
    turnHandle.setAttribute("transform", "translate(" + tx + " " + ty + ") scale(" + unit + ")");
    const turnHit = overlay.querySelector(".place-rotate-hit");
    turnHit.setAttribute("cx", String(tx));
    turnHit.setAttribute("cy", String(ty));
    turnHit.setAttribute("r", String(Math.round(24 * unit * 10) / 10));
  }
  const handleHit = overlay.querySelector(".place-scale-hit");
  handleHit.setAttribute("cx", String(box.w / 2));
  handleHit.setAttribute("cy", String(box.h / 2));
  handleHit.setAttribute("r", String(Math.round(24 * unit * 10) / 10));
  // Kleine Texte bekommen eine größere Fläche zum Anfassen.
  const minHit = 44 * unit;
  hit.setAttribute("x", String(-Math.max(box.w, minHit) / 2));
  hit.setAttribute("y", String(-Math.max(box.h, minHit) / 2));
  hit.setAttribute("width", String(Math.max(box.w, minHit)));
  hit.setAttribute("height", String(Math.max(box.h, minHit)));
}

function svgUnitsPerPixel() {
  const svg = document.getElementById("designerShirt");
  if (!svg) return 1;
  const width = svg.getBoundingClientRect().width;
  const box = svg.viewBox && svg.viewBox.baseVal;
  if (!width || !box || !box.width) return 1;
  return box.width / width;
}

function renderItems() {
  const layer = document.getElementById("shirtItems");
  const items = currentItems();
  const ids = items.map(function (item) { return item.id; });
  const handles = document.getElementById("shirtHandles");
  Array.from(layer.children).concat(Array.from(handles.children)).forEach(function (node) {
    if (ids.indexOf(node.getAttribute("data-id")) === -1) node.remove();
  });
  items.forEach(function (item) { paintItem(ensureGroup(item), item); });
  updateSizeCm();
  syncPlaceTools();
}

function syncPlaceTools() {
  const item = placementItem(placement.selectedId);
  const size = document.getElementById("designerElementSize");
  const remove = document.getElementById("designerRemove");
  const enabled = !!(placement.active && item);
  size.disabled = !enabled;
  remove.disabled = !enabled;
  size.min = shirtArea(placement.side).full ? "6" : "18";
  if (!item) return;
  size.value = String(Math.round(item.nw * 100));
}

function updateSizeCm() {
  const out = document.getElementById("designerSizeCm");
  if (!out) return;
  const item = placementItem(placement.selectedId) || currentItems()[0];
  const cm = item && placement.active ? itemSizeCm(item, placement.side) : null;
  out.hidden = !cm;
  out.textContent = cm ? "Dein Text: etwa " + cm.w + " × " + cm.h + " cm" : "";
  // Unter der Vorschau: Größe in cm, sobald es einen Text gibt.
  const note = document.querySelector("#designerDialog .designer-side-wrap .designer-note");
  if (note && placement.active) {
    const base = displayNoteText(activeProfile(), placement.side);
    const full = shirtArea(placement.side).full;
    note.textContent = cm ? (full ? out.textContent : out.textContent + " · " + base) : base;
    note.classList.toggle("is-size", !!cm);
  }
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
    const spot = defaultSpot(placement.side);
    item = {
      id: "p" + placement.seq,
      kind: "text",
      nx: spot.nx,
      ny: spot.ny,
      nw: spot.nw,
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
    mode: event.target.closest(".place-rotate, .place-rotate-hit") ? "rotate"
      : event.target.closest(".place-scale, .place-scale-hit") ? "scale" : "move",
    rotate: item.rotate || 0,
    x: event.clientX,
    y: event.clientY,
    nx: item.nx,
    ny: item.ny,
    nw: item.nw,
    side: placement.side
  };
  try { group.setPointerCapture(event.pointerId); } catch (error) { /* synthetische Events */ }
  paintItem(ensureGroup(item), item);
  syncPlaceTools();
  const shirt = document.getElementById("designerShirt");
  if (shirt && document.activeElement !== shirt) shirt.focus({ preventScroll: true, focusVisible: false });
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
  } else if (placeDrag.mode === "rotate") {
    const cx = area.x + placeDrag.nx * area.w;
    const cy = area.y + placeDrag.ny * area.h;
    const a0 = Math.atan2(start.y - cy, start.x - cx);
    const a1 = Math.atan2(now.y - cy, now.x - cx);
    let turn = placeDrag.rotate + (a1 - a0) * 180 / Math.PI;
    while (turn > 180) turn -= 360;
    while (turn < -180) turn += 360;
    // Rastet bei gerade, senkrecht und Kopfstand ein.
    const snap = Math.round(turn / 90) * 90;
    item.rotate = Math.abs(turn - snap) < 5 ? (snap === -180 ? 180 : snap) : Math.round(turn);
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
  updateSizeCm();
  refreshInquiry();
}

function onPlacePointerUp(event) {
  if (!placeDrag || event.pointerId !== placeDrag.pointerId) return;
  placeDrag = null;
  refreshInquiry();
}

/* Zwei Finger auf der Vorschau: auseinanderziehen = größer, zusammen = kleiner. */
const pinchPointers = new Map();
let pinch = null;

function pinchGeometry() {
  const points = Array.from(pinchPointers.values());
  const dx = points[1].x - points[0].x;
  const dy = points[1].y - points[0].y;
  return { dist: Math.max(8, Math.hypot(dx, dy)), angle: Math.atan2(dy, dx) * 180 / Math.PI };
}

function pinchTarget() {
  const selected = placementItem(placement.selectedId);
  if (selected) return selected;
  return currentItems().find(function (entry) { return entry.kind === "text"; }) || null;
}

function onPinchDown(event) {
  if (!placement.active || event.pointerType === "mouse") return;
  pinchPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (pinchPointers.size !== 2) return;
  const item = pinchTarget();
  if (!item) return;
  placement.selectedId = item.id;
  placeDrag = null;
  const geo = pinchGeometry();
  pinch = { id: item.id, side: placement.side, dist: geo.dist, angle: geo.angle, nw: item.nw, rotate: item.rotate || 0 };
  event.preventDefault();
  event.stopPropagation();
  renderItems();
}

function onPinchMove(event) {
  if (!pinchPointers.has(event.pointerId)) return;
  pinchPointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (!pinch || pinchPointers.size < 2) return;
  event.preventDefault();
  event.stopPropagation();
  const item = placementItem(pinch.id);
  if (!item) return;
  const geo = pinchGeometry();
  item.nw = pinch.nw * (geo.dist / pinch.dist);
  clampItem(item, shirtArea(pinch.side));
  paintItem(ensureGroup(item), item);
  syncPlaceTools();
  updateSizeCm();
  refreshInquiry();
}

function onPinchUp(event) {
  if (!pinchPointers.delete(event.pointerId)) return;
  if (pinch && pinchPointers.size < 2) {
    pinch = null;
    refreshInquiry();
  }
}

function onShirtWheel(event) {
  if (!placement.active || !event.target.closest(".place-item")) return;
  const item = placementItem(event.target.closest(".place-item").getAttribute("data-id"));
  if (!item) return;
  event.preventDefault();
  placement.selectedId = item.id;
  item.nw *= event.deltaY < 0 ? 1.06 : 1 / 1.06;
  clampItem(item, shirtArea(placement.side));
  renderItems();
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

/* Drehen per Tastatur: R nach rechts, L nach links, solange die Vorschau den Fokus hat. */
function turnSelected(step) {
  const item = placementItem(placement.selectedId);
  if (!item) return;
  let turn = (Math.round((item.rotate || 0) / 5) * 5) + step;
  if (turn > 180) turn -= 360;
  if (turn <= -180) turn += 360;
  item.rotate = turn;
  clampItem(item, shirtArea(placement.side));
  paintItem(ensureGroup(item), item);
  syncPlaceTools();
  updateSizeCm();
  refreshInquiry();
  setStatus("Text gedreht: " + turn + "°");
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
  const note = document.getElementById("designerAreaNote");
  if (note) note.textContent = displayNoteText(activeProfile(), side);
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
  ["vorne", "hinten"].forEach(function (side) {
    const photo = photoFor(profile, side);
    if (photo) loadPhoto(photo.src);
  });
  fillGarmentColors(profile);
  setRadio("designerShirt", profile.defaultColor);
  syncGarmentSizeLimit();
  setRadio("designerColor", profile.defaultFoil);
  placement.foilManual = false;
  placement.shirtId = profile.defaultColor;
  const note = document.getElementById("designerAreaNote");
  if (note) note.textContent = displayNoteText(profile, "vorne");
  setStageMode("shirt");
  const sideRow = document.querySelector("#designerSides .designer-sides");
  if (sideRow) sideRow.style.display = profile.frontOnly ? "none" : "";
  document.getElementById("shirtItems").replaceChildren();
  document.getElementById("shirtHandles").replaceChildren();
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

function shirtInquiryBody() {
  const product = designState.product;
  const variant = selectedVariant();
  const price = currentPriceText();
  const profile = activeProfile();
  const shirt = garmentColor();
  const sides = ["vorne", "hinten"].filter(function (side) { return placement.sides[side].items.length; });
  const lines = [
    "Hallo, ich möchte etwas gestalten lassen.",
    "Produkt: " + (product ? product.name : "—") + (price ? " (" + price + ")" : ""),
    profile.colorLegend + ": " + shirt.label,
    ...(selectedGarmentSize() ? ["Kleidergröße: " + selectedGarmentSize()] : []),
    ...(variant ? ["Größe: " + variant.label + (variant.dim ? " (" + variant.dim + ")" : "")] : []),
    "Seiten: " + (sides.length ? sides.map(sideLabel).join(" und ") : "—"),
    "Logo oder Motiv: auf Wunsch entwerfen oder einsenden."
  ];
  sides.forEach(function (side) {
    lines.push("");
    lines.push(sideLabel(side) + ":");
    placement.sides[side].items.forEach(function (item) {
      lines.push("Text: " + item.text.replace(/\n/g, " / "));
      lines.push("Schrift: " + fontById(item.fontId).label);
      lines.push("Folienfarbe: " + colorById(item.colorId).label);
      lines.push("Position: " + roughPosition(item, side));
      const cm = itemSizeCm(item, side);
      if (cm) lines.push("Größe ca.: " + cm.w + " × " + cm.h + " cm");
      if (item.rotate) lines.push("Gedreht: " + Math.round(item.rotate) + "°");
    });
  });
  return lines.concat(designLinkLines()).join("\n");
}

/* Entwurf als Link: WhatsApp und E-Mail übertragen nur Text. Der Entwurf steckt deshalb komplett im Link
   (hinter dem #, geht also nicht an den Server) und öffnet sich beim Antippen wieder im Gestalter. */
const DESIGN_LINK = "https://plottelier.de/#entwurf=";
const DESIGN_CODE_MAX = 2000;

function designCode() {
  const product = designState.product;
  const config = designConfig(product);
  if (!product || !config) return "";
  const data = { v: 1, p: product.id };
  if (placement.active) {
    const variant = selectedVariant();
    data.s = garmentColor().id;
    if (selectedGarmentSize()) data.g = selectedGarmentSize();
    if (variant) data.b = variant.id;
    data.i = [];
    ["vorne", "hinten"].forEach(function (side, index) {
      const area = shirtArea(side);
      placement.sides[side].items.forEach(function (item) {
        // Feste Punkte auf der Zeichenfläche statt Anteile: bleibt gleich, auch wenn das Foto noch lädt.
        const point = [area.x + item.nx * area.w, area.y + item.ny * area.h, item.nw * area.w];
        data.i.push([index, item.text, item.fontId, item.colorId].concat(point.map(function (n) { return Math.round(n * 10) / 10; }), Math.round(item.rotate || 0)));
      });
    });
    if (!data.i.length) return "";
  } else {
    const payload = designPayload();
    if (!payload.text) return "";
    data.t = payload.text;
    data.f = payload.font.id;
    data.c = payload.color.id;
    data.z = payload.size.id;
    data.n = designState.photoIndex;
  }
  const bytes = Array.from(new TextEncoder().encode(JSON.stringify(data)), function (b) { return String.fromCharCode(b); }).join("");
  // Das „x“ am Ende verhindert, dass Messenger ein „-“ oder „_“ am Linkende abschneiden.
  return btoa(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") + "x";
}

function designLinkLines() {
  const code = designCode();
  return code ? ["", "Entwurf ansehen: " + DESIGN_LINK + code] : [];
}

/* Der Link kann von jedem stammen: nur bekannte Artikel, Farben, Schriften und Zahlen übernehmen. */
function readDesignCode(code) {
  if (!code || code.length > DESIGN_CODE_MAX || !/^[A-Za-z0-9_-]+x$/.test(code)) return null;
  try {
    const raw = atob(code.slice(0, -1).replace(/-/g, "+").replace(/_/g, "/"));
    const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(raw, function (c) { return c.charCodeAt(0); })));
    if (!data || data.v !== 1) return null;
    data.i = Array.isArray(data.i) ? data.i.slice(0, 4) : [];
    const product = products.find(function (item) { return item.id === data.p && !item.hidden; });
    if (!product || !designConfig(product) || (typeof isBeispielarbeit === "function" && isBeispielarbeit(product))) return null;
    return { product: product, data: data };
  } catch (error) {
    return null;
  }
}

/* Wartet auf die Fotos (höchstens 8 Sekunden), damit die Druckfläche beim Platzieren schon stimmt. */
function waitForPhotos(profile) {
  const entries = ["vorne", "hinten"].map(function (side) { return photoFor(profile, side); }).filter(Boolean)
    .map(function (photo) { return loadPhoto(photo.src); });
  return new Promise(function (resolve) {
    let tries = 0;
    (function check() {
      tries += 1;
      if (tries > 160 || entries.every(function (entry) { return entry.failed || (entry.ready && entry.bbox); })) resolve();
      else setTimeout(check, 50);
    })();
  });
}

function restoreShirt(data) {
  const config = designConfig(designState.product);
  const profile = activeProfile();
  if (profile.colors.some(function (color) { return color.id === data.s; })) setRadio("designerShirt", data.s);
  placement.shirtId = garmentColor().id;
  placement.foilManual = true;
  if (config.garmentSizes.includes(data.g)) setRadio("designerGarmentSize", data.g);
  if (config.sizes && config.sizes.some(function (size) { return size.id === data.b; })) setRadio("designerBagSize", data.b);
  syncGarmentSizeLimit();
  updateDesignerFacts();
  data.i.forEach(function (row) {
    if (!Array.isArray(row) || typeof row[1] !== "string" || !row.slice(4, 8).every(Number.isFinite)) return;
    const side = row[0] === 1 && !profile.frontOnly ? "hinten" : "vorne";
    const text = currentLines(config, row[1]);
    if (!text.trim()) return;
    placement.side = side;
    const area = shirtArea(side);
    const item = {
      id: "p" + placement.seq,
      kind: "text",
      nx: (row[4] - area.x) / area.w,
      ny: (row[5] - area.y) / area.h,
      nw: row[6] / area.w,
      rotate: row[7],
      text: text,
      fontId: fontById(row[2]).id,
      colorId: colorById(row[3]).id
    };
    placement.seq += 1;
    clampItem(item, area);
    placement.sides[side].items.push(item);
  });
  setShirtSide(placement.sides.vorne.items.length || !placement.sides.hinten.items.length ? "vorne" : "hinten");
}

function restoreSimple(data) {
  const config = designConfig(designState.product);
  document.getElementById("designerText").value = currentLines(config, typeof data.t === "string" ? data.t : "");
  setRadio("designerFont", fontById(data.f).id);
  setRadio("designerColor", colorById(data.c).id);
  if (DESIGN_SIZES.some(function (size) { return size.id === data.z; })) setRadio("designerSize", data.z);
  if (Number.isInteger(data.n) && designState.photos[data.n]) {
    designState.photoIndex = data.n;
    renderPhotoChoices();
  }
  showCurrentPhoto();
  layoutPreview();
}

function openDesignFromLink() {
  const match = /^#entwurf=(.+)$/.exec(location.hash);
  if (!match) return;
  const found = readDesignCode(match[1]);
  if (!found) return;
  openDesigner(found.product, null);
  const opened = designState.product;
  const fonts = found.data.i.map(function (row) { return fontById(row && row[2]); }).concat(fontById(found.data.f));
  ensureFontCss().then(function () {
    return Promise.all(fonts.map(function (font) {
      return document.fonts && document.fonts.load ? document.fonts.load(font.weight + ' 80px "' + font.family + '"').catch(function () { return null; }) : null;
    }).concat(placement.active ? waitForPhotos(activeProfile()) : []));
  }).then(function () {
    if (designState.product !== opened || !document.getElementById("designerDialog").classList.contains("is-open")) return;
    if (placement.active) restoreShirt(found.data);
    else restoreSimple(found.data);
    setStatus("Entwurf aus dem Link geöffnet.");
  });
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
  return {
    text: texts.join(" / "),
    font: font,
    color: color,
    shirt: shirt,
    place: places.join(", ")
  };
}

function cartPreviewData(side) {
  try {
    const full = renderShirtCanvas(side);
    const small = document.createElement("canvas");
    small.width = 440;
    small.height = Math.round(440 * full.height / full.width);
    const ctx = small.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(full, 0, 0, small.width, small.height);
    return small.toDataURL("image/jpeg", 0.82);
  } catch (error) {
    return "";
  }
}

function addShirtToCart() {
  const record = shirtDesignRecord();
  if (!record.text) {
    setStatus("Schreib zuerst deinen Text.");
    document.getElementById("designerText").focus();
    return;
  }
  const sizeConfig = designConfig(designState.product);
  const garmentSize = selectedGarmentSize();
  if (sizeConfig && sizeConfig.garmentSizes.length && (!garmentSize || !garmentSizeAllowed(sizeConfig, record.shirt && record.shirt.id, garmentSize))) {
    setStatus("Bitte eine verfügbare Kleidergröße wählen.");
    return;
  }
  if (typeof addToCart !== "function" || !designState.product) return;
  const variant = selectedVariant();
  const preview = {};
  const frontShot = cartPreviewData("vorne");
  if (frontShot) preview.vorne = frontShot;
  if (placement.sides.hinten.items.length) {
    const backShot = cartPreviewData("hinten");
    if (backShot) preview.hinten = backShot;
  }
  addToCart(designState.product, {
    code: designCode(),
    garmentSize: selectedGarmentSize(),
    preview: preview,
    text: record.text,
    font: record.font ? record.font.id : "",
    fontLabel: record.font ? record.font.label : "",
    color: record.color ? record.color.id : "",
    colorLabel: record.color ? record.color.label : "",
    size: variant ? variant.id : "eigen",
    sizeLabel: variant ? variant.label : "Eigene Größe",
    sizeNote: variant ? variant.label + (variant.dim ? " (" + variant.dim + ")" : "") : "",
    shirt: record.shirt.id,
    shirtLabel: record.shirt.label,
    garmentLegend: activeProfile().colorLegend,
    place: record.place
  });
  setStatus("");
  return true;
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
  const photo = photoFor(profile, side);
  const tinted = photo ? tintedPhoto(photo, color.hex) : null;
  if (tinted) {
    ctx.fillStyle = "#f4efe9";
    ctx.fillRect(0, 0, SHIRT_VIEW.w, SHIRT_VIEW.h);
    ctx.fillStyle = "rgba(0,0,0,0.08)";
    ctx.beginPath();
    ctx.ellipse(200, photo.y + photo.h + 3, photo.w * 0.34, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(tinted, photo.x, photo.y, photo.w, photo.h);
  }
  MOCKUP_DECO.forEach(function (slot) {
    if (tinted || slot.mode !== "under" || !art[slot.key]) return;
    drawCanvasPath(ctx, art[slot.key], shade, null, 0);
  });
  if (profile.depth !== false && !tinted) {
    ctx.save();
    ctx.translate(0, 6);
    drawCanvasPath(ctx, art.body, "rgba(0,0,0,0.08)", null, 0);
    ctx.restore();
  }
  if (!tinted) drawCanvasPath(ctx, art.body, color.hex, shade, profile.stroke || 2);
  const tile = juteTile(color.hex);
  const pattern = ctx.createPattern(tile, "repeat");
  MOCKUP_DECO.forEach(function (slot) {
    if (tinted || !art[slot.key] || slot.mode === "under") return;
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
    if (item.kind === "text") {
      const font = fontById(item.fontId);
      const foil = colorById(item.colorId);
      ctx.font = font.weight + " " + box.fontSize + 'px "' + font.family + '"';
      ctx.fillStyle = foil.hex;
      ctx.globalAlpha = 0.94;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      box.lines.forEach(function (lineText, index) {
        const y = (index - (box.lines.length - 1) / 2) * box.fontSize * 1.12 + textMiddle(font, box.fontSize);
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
    setStatus("Schreib zuerst deinen Text.");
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
    "aria-describedby": "designerPlaceHint",
    "aria-label": "T-Shirt Vorderseite"
  });
  svg.append(svgNode("rect", { class: "shirt-deco shirt-bg", width: "400", height: "480", fill: "#f4efe9" }));
  svg.append(svgNode("ellipse", { id: "shirtShadow", class: "shirt-deco", cx: "200", cy: "412", rx: "108", ry: "12", fill: "#000", opacity: "0.08" }));
  svg.append(svgNode("path", { id: "bagHandleL", class: "shirt-deco" }));
  svg.append(svgNode("path", { id: "bagHandleR", class: "shirt-deco" }));
  svg.append(svgNode("path", { id: "shirtDepth", class: "shirt-deco", fill: "#000", opacity: "0.08", transform: "translate(0 6)" }));
  svg.append(svgNode("path", { id: "shirtBody", class: "shirt-deco", "stroke-linejoin": "round", "stroke-linecap": "round" }));
  svg.append(svgNode("image", { id: "shirtPhoto", class: "shirt-photo", visibility: "hidden", preserveAspectRatio: "none" }));
  ["shirtFoldA", "shirtFoldB", "shirtFoldC", "shirtNeck", "garmentRib", "garmentCuffBandL", "garmentCuffBandR", "shirtCuffL", "shirtCuffR", "shirtHem", "garmentPocket", "garmentPlacket", "garmentZipper", "garmentButtons", "garmentCord", "bagWeave", "bagRim", "bagStitch", "bagSeam"].forEach(function (id) {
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
  // Maske aus dem Umriss des Fotos: Text, der über das Shirt hinausragt, wird ausgeblendet.
  const mask = svgNode("mask", { id: "garmentMask", maskUnits: "userSpaceOnUse" });
  mask.append(svgNode("image", { id: "garmentMaskImage", preserveAspectRatio: "none" }));
  defs.append(mask);
  svg.append(defs);
  svg.append(svgNode("g", { id: "shirtItems", "clip-path": "url(#shirtClip)" }));
  svg.append(svgNode("g", { id: "shirtHandles" }));
  svg.addEventListener("pointerdown", onShirtBackground);
  svg.addEventListener("pointerdown", onPinchDown, true);
  svg.addEventListener("pointermove", onPinchMove, true);
  svg.addEventListener("pointerup", onPinchUp, true);
  svg.addEventListener("pointercancel", onPinchUp, true);
  svg.addEventListener("wheel", onShirtWheel, { passive: false });
  svg.addEventListener("touchmove", function (event) {
    if (placeDrag) event.preventDefault();
  }, { passive: false });
  return svg;
}

function createTotePreview() {
  const img = document.createElement("img");
  img.className = "bag-glyph";
  img.src = "img/stange/jutetasche.webp";
  img.width = 400;
  img.height = 490;
  img.alt = "";
  img.decoding = "async";
  return img;
}

function displayNoteText(profile, side) {
  if (fullAreaAllowed(profile, side)) {
    const ki = /KI-Visualisierung/.test(areaNoteText(profile, side)) ? " Foto: KI-Visualisierung." : "";
    return "Du kannst den Text überall auf dem Kleidungsstück platzieren." + ki;
  }
  return areaNoteText(profile, side);
}

function areaNoteText(profile, side) {
  const notes = profile && profile.notes;
  if (notes && notes[side]) return notes[side];
  return (profile && profile.note) || "";
}

function createGarmentPreview(mockupId) {
  const profile = MOCKUPS[mockupId];
  if (!profile) return svgNode("svg", {});
  const art = profile.art.vorne;
  const color = profile.colors.find(function (item) { return item.id === profile.defaultColor; }) || profile.colors[0];
  const hex = color.hex;
  const cardPhoto = photoFor(profile, "vorne");
  if (cardPhoto) {
    const box = svgNode("svg", { class: "garment-glyph", viewBox: "0 0 " + SHIRT_VIEW.w + " " + SHIRT_VIEW.h, role: "img" });
    box.setAttribute("aria-label", profile.aria.vorne);
    box.append(svgNode("ellipse", { cx: "200", cy: String(cardPhoto.y + cardPhoto.h + 3), rx: String(Math.round(cardPhoto.w * 0.34)), ry: "8", fill: "#000", opacity: "0.07" }));
    const img = svgNode("image", { x: String(cardPhoto.x), y: String(cardPhoto.y), width: String(cardPhoto.w), height: String(cardPhoto.h), preserveAspectRatio: "none", visibility: "hidden" });
    box.append(img);
    let tries = 0;
    (function fill() {
      const url = tintedUrl(cardPhoto, hex);
      if (url) {
        img.setAttribute("href", url);
        img.removeAttribute("visibility");
      } else if (tries < 60) {
        tries += 1;
        setTimeout(fill, 150);
      }
    })();
    return box;
  }
  const dark = isDarkHex(hex);
  const shade = dark ? mixHex(hex, "#ffffff", 0.18) : mixHex(hex, "#000000", 0.16);
  const line = dark ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.16)";
  const svg = svgNode("svg", { class: "garment-glyph", viewBox: "0 0 " + SHIRT_VIEW.w + " " + SHIRT_VIEW.h, role: "img" });
  svg.setAttribute("aria-label", profile.aria.vorne);
  const shadow = profile.shadow;
  svg.append(svgNode("ellipse", {
    cx: String(shadow.cx),
    cy: String(shadow.cy),
    rx: String(shadow.rx),
    ry: String(shadow.ry),
    fill: "#000",
    opacity: String(shadow.opacity == null ? 0.07 : shadow.opacity)
  }));
  function add(d, attrs) {
    if (!d) return;
    const node = svgNode("path", attrs || {});
    node.setAttribute("d", d);
    svg.append(node);
  }
  MOCKUP_DECO.forEach(function (slot) {
    if (slot.mode === "under" && art[slot.key]) add(art[slot.key], { fill: shade });
  });
  add(art.body, {
    fill: hex,
    stroke: shade,
    "stroke-width": String(profile.stroke || 1.5),
    "stroke-linejoin": "round",
    "stroke-linecap": "round"
  });
  MOCKUP_DECO.forEach(function (slot) {
    if (!art[slot.key] || slot.mode === "under" || slot.mode === "pattern") return;
    if (slot.mode === "solid") {
      add(art[slot.key], { fill: shade });
      return;
    }
    add(art[slot.key], {
      fill: "none",
      stroke: decoStroke(slot.ink, color, shade, line),
      "stroke-width": String(slot.width),
      "stroke-linecap": "round",
      "stroke-linejoin": "round"
    });
  });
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

function buildLogoNote() {
  const block = element("div", "designer-logo-note");
  block.id = "designerLogoNote";
  const text = element("p", "designer-note");
  text.append(element("strong", null, "Logo oder Motiv gewünscht?"));
  text.append(document.createTextNode(" Wir entwerfen dir auf Wunsch ein Logo, oder du schickst uns dein eigenes per "));
  const whatsapp = document.createElement("a");
  whatsapp.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent("Hallo, ich hätte gern ein Logo oder Motiv.");
  whatsapp.target = "_blank";
  whatsapp.rel = "noopener";
  whatsapp.textContent = "WhatsApp";
  const mail = document.createElement("a");
  mail.href = "mailto:" + CONTACT_EMAIL + "?subject=" + encodeURIComponent("Logo oder Motiv") + "&body=" + encodeURIComponent("Hallo, ich hätte gern ein Logo oder Motiv.\n");
  mail.textContent = "E-Mail";
  text.append(whatsapp, document.createTextNode(" oder "), mail, document.createTextNode("."));
  block.append(text);
  return block;
}

function buildShirtExtras() {
  const colors = document.createElement("fieldset");
  colors.className = "designer-choice";
  colors.id = "designerShirtColors";
  colors.hidden = true;
  const block = buildLogoNote();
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
    updateSizeCm();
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
  const hint = element("p", "designer-place-hint", "Text ziehen zum Verschieben. Kreis unten rechts = Größe, Pfeil oben rechts = drehen. Am Handy geht die Größe auch mit zwei Fingern. Mit der Tastatur: Vorschau anwählen, dann Pfeiltasten = verschieben, R und L = drehen.");
  hint.id = "designerPlaceHint";
  const cm = element("p", "designer-size-cm");
  cm.id = "designerSizeCm";
  cm.hidden = true;
  tools.append(hint, cm, sizeLabel, remove);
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
    "text-anchor": "middle"
  });
  group.append(guide, text);
  svg.append(group);
  return svg;
}

/* Handy-Ansicht: Vorschau bleibt oben, darunter Reiter, unten eine feste Leiste. */
const DESIGNER_MOBILE = "(max-width: 799.98px)";
const DESIGNER_TABS = [["text", "Text"], ["schrift", "Schrift"], ["farbe", "Farbe & Größe"]];

function designerIsMobile() {
  return window.matchMedia(DESIGNER_MOBILE).matches;
}

function setDesignerTab(tab) {
  const dialog = document.getElementById("designerDialog");
  dialog.setAttribute("data-tab", tab);
  dialog.querySelectorAll(".designer-tab").forEach(function (button) {
    button.setAttribute("aria-pressed", button.getAttribute("data-tab") === tab ? "true" : "false");
  });
  dialog.querySelector(".designer-controls").scrollTop = 0;
  const layout = dialog.querySelector(".designer-layout");
  if (layout && designerIsMobile()) layout.scrollTop = 0;
}

function setDesignerSheet(open) {
  const dialog = document.getElementById("designerDialog");
  dialog.classList.toggle("is-sheet-open", open);
  document.getElementById("designerNext").setAttribute("aria-expanded", open ? "true" : "false");
}

function fitDesignerViewport() {
  const dialog = document.getElementById("designerDialog");
  const view = window.visualViewport;
  if (!dialog || !view) return;
  const panel = dialog.querySelector(".designer-panel");
  // Nur beim Tippen anpassen: Safari meldet nach dem Schließen der Tastatur teils noch einen alten Versatz.
  const fit = dialog.classList.contains("is-open") && dialog.classList.contains("is-typing") && designerIsMobile();
  panel.style.height = fit ? view.height + "px" : "";
  // dvh schrumpft in Safari nicht mit der Tastatur, deshalb bekommt das CSS die echte sichtbare Höhe.
  if (fit) dialog.style.setProperty("--designer-visible", view.height + "px");
  else dialog.style.removeProperty("--designer-visible");
  panel.style.transform = fit ? "translateY(" + view.offsetTop + "px)" : "";
}

function setupMobileDesigner(dialog, panel, controls, actions) {
  const tabs = element("div", "designer-tabs");
  DESIGNER_TABS.forEach(function (tab) {
    const button = element("button", "designer-tab", tab[1]);
    button.type = "button";
    button.setAttribute("data-tab", tab[0]);
    button.addEventListener("click", function () { setDesignerTab(tab[0]); });
    tabs.append(button);
  });
  controls.before(tabs);

  const fine = element("button", "designer-secondary designer-fine-toggle", "Größe fein einstellen");
  fine.type = "button";
  fine.id = "designerFine";
  fine.setAttribute("data-pane", "text");
  fine.setAttribute("aria-controls", "designerPlaceTools");
  fine.addEventListener("click", function () {
    const open = dialog.classList.toggle("is-fine-open");
    fine.setAttribute("aria-expanded", open ? "true" : "false");
  });
  document.getElementById("designerPlaceTools").before(fine);

  const bar = element("div", "designer-bar");
  const status = element("p", "designer-bar-status");
  status.id = "designerBarStatus";
  const price = element("div", "designer-bar-price");
  const amount = element("strong");
  amount.id = "designerBarPrice";
  const tax = element("span", null, "zzgl. Versand (ab 50 € frei), keine USt. gem. § 19 UStG");
  tax.id = "designerBarTax";
  price.append(amount, tax);
  const next = element("button", "add-to-cart-btn designer-next", "In die Auswahl");
  next.type = "button";
  next.id = "designerNext";
  next.addEventListener("mousedown", function (event) { event.preventDefault(); });
  next.addEventListener("click", function () {
    setStatus("");
    addDesignToCart();
  });
  bar.append(status, price, next);
  panel.append(bar);

  const back = element("button", "designer-back", "Zurück zum Gestalten");
  back.type = "button";
  back.addEventListener("click", function () {
    setDesignerSheet(false);
    next.focus();
  });
  actions.append(back);

  const field = document.getElementById("designerText");
  field.addEventListener("focus", function () {
    setDesignerSheet(false);
    setDesignerTab("text");
    const layout = dialog.querySelector(".designer-layout");
    if (layout && designerIsMobile()) layout.scrollTop = 0;
    // Mit offener Tastatur braucht die Vorschau den Platz von Reitern und Leiste.
    if (window.matchMedia("(pointer: coarse)").matches) dialog.classList.add("is-typing");
    fitDesignerViewport();
  });
  field.addEventListener("blur", function () {
    dialog.classList.remove("is-typing");
    fitDesignerViewport();
  });

  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", fitDesignerViewport);
    window.visualViewport.addEventListener("scroll", fitDesignerViewport);
  }
}

function placeDesignerNotice() {
  const dialog = document.getElementById("designerDialog");
  if (!dialog) return;
  const notice = dialog.querySelector(".eu-guarantee-notice");
  const actions = dialog.querySelector(".designer-actions");
  const controls = dialog.querySelector(".designer-controls");
  if (!notice || !actions || !controls) return;
  // Handy: Hinweis ans Ende des scrollbaren Bereichs, die Anfrage sitzt in der unteren Leiste.
  // Desktop: Hinweis direkt vor dem ersten Anfrage-Knopf, nach Hinweistext und Angaben.
  if (designerIsMobile()) controls.append(notice);
  else {
    const cart = document.getElementById("designerCart");
    if (cart && cart.parentElement === actions) actions.insertBefore(notice, cart);
    else actions.append(notice);
  }
}

function resetMobileDesigner(product, config) {
  const dialog = document.getElementById("designerDialog");
  dialog.classList.remove("is-sheet-open", "is-fine-open", "is-typing");
  dialog.classList.toggle("is-shirt", isShirtMockup(config));
  document.getElementById("designerFine").setAttribute("aria-expanded", "false");
  updateDesignerPrice();
  setDesignerTab("text");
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
    "text-anchor": "middle"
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
  area.rows = 3;
  area.maxLength = 18;
  area.placeholder = "Dein Text";
  area.setAttribute("aria-describedby", "designerCount designerHint");
  const count = element("p", "designer-count", "0 / 18");
  count.id = "designerCount";
  const sizeChoice = choiceGroup("Größe", "designerSize", DESIGN_SIZES, "designer-sizes");
  sizeChoice.setAttribute("data-pane", "text");
  sizeChoice.id = "designerSizeChoice";
  const bagSizeChoice = choiceGroup("Größe der Tasche", "designerBagSize", [], "designer-sizes designer-bag-sizes");
  bagSizeChoice.id = "designerBagSizeChoice";
  bagSizeChoice.hidden = true;
  bagSizeChoice.setAttribute("data-pane", "text");
  const garmentSizeChoice = choiceGroup("Kleidergröße", "designerGarmentSize", [], "designer-sizes designer-garment-sizes");
  garmentSizeChoice.id = "designerGarmentSizeChoice";
  garmentSizeChoice.hidden = true;
  garmentSizeChoice.setAttribute("data-pane", "farbe");
  const shirtExtras = buildShirtExtras();
  const fonts = fontList();
  fonts.setAttribute("data-pane", "schrift");
  [textLabel, area, count, shirtExtras.block, shirtExtras.tools].forEach(function (node) {
    node.setAttribute("data-pane", "text");
  });
  shirtExtras.colors.setAttribute("data-pane", "farbe");
  controls.append(
    textLabel,
    area,
    count,
    bagSizeChoice,
    fonts,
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
    garmentSizeChoice,
    shirtExtras.tools,
    shirtExtras.block
  );
  const makerBox = element("div", "product-manufacturer");
  makerBox.id = "designerManufacturer";
  makerBox.hidden = true;
  const fibreBox = element("p", "product-material");
  fibreBox.id = "designerMaterial";
  fibreBox.hidden = true;
  controls.append(makerBox, fibreBox);
  const notice = typeof euGuaranteeNotice === "function" ? euGuaranteeNotice() : null;
  if (notice) controls.append(notice);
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
  const cart = element("button", "add-to-cart-btn designer-cart", "In die Auswahl");
  cart.type = "button";
  cart.id = "designerCart";
  const status = element("p", "designer-status");
  status.id = "designerStatus";
  status.setAttribute("aria-live", "polite");
  actions.append(hint, cart, whatsapp, mail, save, status);
  window.addEventListener("resize", placeDesignerNotice);
  placeDesignerNotice();
  layout.append(stage, controls);
  panel.append(close, title, layout, actions);
  dialog.append(backdrop, panel);
  const added = element("div", "designer-added");
  added.id = "designerAdded";
  added.hidden = true;
  added.setAttribute("role", "dialog");
  added.setAttribute("aria-label", "In deiner Auswahl");
  const addedCard = element("div", "designer-added-card");
  const addedMark = element("span", "designer-added-mark", "✓");
  addedMark.setAttribute("aria-hidden", "true");
  const addedTitle = element("h3", "designer-added-title", "Liegt in deiner Auswahl");
  const addedName = element("p", "designer-added-name");
  const addedGo = element("button", "add-to-cart-btn designer-added-primary", "Zur Auswahl und anfragen");
  addedGo.type = "button";
  const addedMore = element("button", "designer-secondary designer-added-more", "Weiter gestalten");
  addedMore.type = "button";
  addedGo.addEventListener("click", function () {
    added.hidden = true;
    closeDesigner();
    if (typeof openCart === "function") openCart();
  });
  addedMore.addEventListener("click", function () {
    added.hidden = true;
  });
  addedCard.append(addedMark, addedTitle, addedName, addedGo, addedMore);
  added.append(addedCard);
  dialog.append(added);
  document.body.append(dialog);
  backdrop.addEventListener("click", closeDesigner);
  close.addEventListener("click", closeDesigner);
  area.addEventListener("input", function () { setStatus(""); layoutPreview(); });
  dialog.addEventListener("change", function (event) {
    if (event.target && event.target.name) {
      if (event.target.name === "designerColor") placement.foilManual = true;
      if (event.target.name === "designerBagSize") updateDesignerFacts();
      if (event.target.name === "designerShirt") syncGarmentSizeLimit();
      setStatus("");
      layoutPreview();
    }
  });
  controls.querySelector(".designer-colors").closest("fieldset").setAttribute("data-pane", "farbe");
  setupMobileDesigner(dialog, panel, controls, actions);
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
    if (designerIsMobile() && dialog.classList.contains("is-sheet-open")) setDesignerSheet(false);
    else closeDesigner();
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
  if (placement.active && placement.selectedId && !event.ctrlKey && !event.metaKey && !event.altKey
    && event.target && event.target.id === "designerShirt" && /^[rl]$/i.test(event.key)) {
    event.preventDefault();
    turnSelected(event.key.toLowerCase() === "r" ? 5 : -5);
    return;
  }
  if (event.key !== "Tab") return;
  const nodes = Array.from(dialog.querySelectorAll("button, a[href], textarea, input")).filter(function (node) {
    return !node.disabled && node.getClientRects().length > 0 && getComputedStyle(node).visibility !== "hidden";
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
  if (typeof isBeispielarbeit === "function" && isBeispielarbeit(product)) return null;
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
  if (typeof isBeispielarbeit === "function" && isBeispielarbeit(product)) return;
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
  fillBagSizes(config);
  fillGarmentSizes(config);
  updateDesignerFacts();
  dialog.querySelectorAll('input[name="designerFont"]').forEach(function (input, index) { input.checked = index === 0; });
  dialog.querySelectorAll('input[name="designerColor"]').forEach(function (input) { input.checked = input.value === config.ink; });
  dialog.querySelectorAll('input[name="designerSize"]').forEach(function (input) { input.checked = input.value === "mittel"; });
  setStatus("");
  dialog.classList.add("is-open");
  dialog.setAttribute("aria-hidden", "false");
  document.body.classList.add("designer-open");
  const addedBox = document.getElementById("designerAdded");
  if (addedBox) addedBox.hidden = true;
  resetMobileDesigner(product, config);
  placeDesignerNotice();
  fitDesignerViewport();
  renderPhotoChoices();
  if (isShirtMockup(config)) startShirt();
  else {
    stopShirt();
    ensureFontCss().then(function () {
      showCurrentPhoto();
    });
  }
  // Am Handy nicht sofort die Tastatur öffnen, sonst ist die Vorschau halb verdeckt.
  if (designerIsMobile()) document.getElementById("designerClose").focus();
  else field.focus();
}

function closeDesigner() {
  const dialog = document.getElementById("designerDialog");
  if (!dialog) return;
  dialog.classList.remove("is-open");
  dialog.setAttribute("aria-hidden", "true");
  document.body.classList.remove("designer-open");
  fitDesignerViewport();
  if (designState.opener && designState.opener.isConnected) designState.opener.focus();
  designState.opener = null;
  if (/^#entwurf=/.test(location.hash)) history.replaceState(null, "", location.pathname + location.search);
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

function showAddedConfirm() {
  const box = document.getElementById("designerAdded");
  if (!box) return;
  const name = designState.product ? designState.product.name : "Dein Entwurf";
  box.querySelector(".designer-added-name").textContent = name;
  const field = document.getElementById("designerText");
  if (field && document.activeElement === field) field.blur();
  box.hidden = false;
  box.querySelector(".designer-added-primary").focus();
}

function addDesignToCart() {
  const added = addDesignToCartRaw();
  if (added) showAddedConfirm();
}

function addDesignToCartRaw() {
  if (placement.active) {
    return addShirtToCart();
  }
  const payload = designPayload();
  if (!payload.text) {
    setStatus("Schreib zuerst deinen Text.");
    document.getElementById("designerText")?.focus();
    return;
  }
  if (typeof addToCart !== "function" || !designState.product) return;
  addToCart(designState.product, {
    code: designCode(),
    text: payload.text,
    font: payload.font.id,
    fontLabel: payload.font.label,
    color: payload.color.id,
    colorLabel: payload.color.label,
    size: payload.size.id,
    sizeLabel: payload.size.label
  });
  setStatus("");
  return true;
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
      setStatus("Vorschau gespeichert.");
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
  ctx.textBaseline = "alphabetic";
  const lineHeight = designState.fitted * scale * 1.08;
  const start = -((lines.length - 1) * lineHeight) / 2 + textMiddle(payload.font, designState.fitted * scale);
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
document.addEventListener("DOMContentLoaded", openDesignFromLink);
window.addEventListener("hashchange", openDesignFromLink);
