const DESIGN_FONTS = [
  { id: "schreibschrift", label: "Schreibschrift", family: "Allura", css: "'Allura', 'Allura Fallback', cursive", weight: "400", spacing: "0" },
  { id: "klar", label: "Klar", family: "Open Sans", css: "'Open Sans', 'Open Sans Fallback', sans-serif", weight: "600", spacing: "0" },
  { id: "fett", label: "Fett", family: "Montserrat", css: "'Montserrat', 'Montserrat Fallback', sans-serif", weight: "700", spacing: "0" },
  { id: "verspielt", label: "Verspielt", family: "Montserrat", css: "'Montserrat', 'Montserrat Fallback', sans-serif", weight: "500", spacing: "2.4" }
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
  fitted: 28
};

function designConfig(product) {
  const raw = product && product.designer;
  if (!raw || typeof raw !== "object") return null;
  if (!["tasse", "shirt", "schild", "aufkleber"].includes(raw.type)) return null;
  const maxChars = Math.min(80, Math.max(4, Number(raw.maxChars) || 18));
  return { type: raw.type, maxChars: maxChars, lines: raw.lines === 1 ? 1 : 2 };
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
  if (type === "aufkleber") return { x: 90, y: 108, w: 180, h: 72 };
  return { x: 104, y: 96, w: 116, h: 74 };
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
  const box = printBox(type);
  parent.append(svgNode("rect", {
    x: String(box.x),
    y: String(box.y),
    width: String(box.w),
    height: String(box.h),
    rx: "6",
    class: "designer-print-area"
  }));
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

function layoutPreview() {
  const config = designConfig(designState.product);
  const textNode = document.getElementById("designerSvgText");
  const field = document.getElementById("designerText");
  if (!config || !textNode || !field) return;
  const font = selectedChoice("designerFont", DESIGN_FONTS);
  const color = selectedChoice("designerColor", DESIGN_COLORS);
  const size = selectedChoice("designerSize", DESIGN_SIZES);
  const value = currentLines(config, field.value);
  if (field.value !== value) field.value = value;
  const counter = document.getElementById("designerCount");
  if (counter) counter.textContent = value.length + " / " + config.maxChars;
  const lines = value.trim() ? value.split("\n") : ["Dein Text"];
  const placeholder = !value.trim();
  const box = printBox(config.type);
  let fontSize = Math.min((box.h / lines.length) * 0.72, box.w * 0.42) * size.scale;
  fontSize = Math.max(12, Math.round(fontSize));
  const apply = function (nextSize) {
    textNode.setAttribute("font-family", font.css);
    textNode.setAttribute("font-weight", font.weight);
    textNode.setAttribute("font-size", String(nextSize));
    textNode.setAttribute("letter-spacing", font.spacing);
    textNode.setAttribute("fill", placeholder ? "#9a9086" : color.hex);
    textNode.setAttribute("stroke", !placeholder && color.light ? "#3d3d3d" : "none");
    textNode.setAttribute("stroke-width", !placeholder && color.light ? "1.2" : "0");
    textNode.setAttribute("y", String(box.y + box.h / 2 - ((lines.length - 1) * nextSize * 1.12) / 2));
    textNode.replaceChildren();
    lines.forEach(function (line, index) {
      const span = svgNode("tspan", {
        x: String(box.x + box.w / 2),
        dy: index === 0 ? "0" : String(Math.round(nextSize * 1.12))
      });
      span.textContent = line || " ";
      textNode.append(span);
    });
  };
  apply(fontSize);
  let guard = 0;
  while (fontSize > 11 && guard < 48) {
    const tooWide = Array.from(textNode.childNodes).some(function (span) {
      try { return span.getComputedTextLength() > box.w * 0.92; } catch (error) { return false; }
    });
    const tooTall = lines.length * fontSize * 1.12 > box.h * 0.92;
    if (!tooWide && !tooTall) break;
    fontSize -= 1;
    apply(fontSize);
    guard += 1;
  }
  designState.fitted = fontSize;
  const title = document.getElementById("designerPreviewTitle");
  if (title) {
    title.textContent = placeholder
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
  if (whatsapp) {
    whatsapp.href = "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(text);
  }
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
    input.checked = index === (name === "designerFont" ? 0 : name === "designerColor" ? 1 : 1);
    label.append(input);
    const mark = element("span", "designer-option-label", item.label);
    label.append(mark);
    if (paint) paint(mark, item);
    row.append(label);
  });
  field.append(row);
  return field;
}

function buildDialog() {
  const dialog = element("div", "designer-dialog");
  dialog.id = "designerDialog";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-labelledby", "designerTitle");
  dialog.setAttribute("aria-hidden", "true");
  const backdrop = element("div", "designer-backdrop");
  backdrop.id = "designerBackdrop";
  const panel = element("div", "designer-panel");
  const close = element("button", "close-lightbox-btn designer-close", "×");
  close.type = "button";
  close.id = "designerClose";
  close.setAttribute("aria-label", "Schließen");
  const title = element("h2", "designer-title", "Selbst gestalten");
  title.id = "designerTitle";
  const layout = element("div", "designer-layout");
  const stage = element("div", "designer-stage");
  const svg = svgNode("svg", { viewBox: "0 0 " + DESIGN_VIEW.w + " " + DESIGN_VIEW.h, role: "img", "aria-labelledby": "designerPreviewTitle" });
  svg.id = "designerSvg";
  svg.classList.add("designer-svg");
  svg.append(svgNode("title", { id: "designerPreviewTitle" }));
  const shape = svgNode("g", { id: "designerShape" });
  const text = svgNode("text", { id: "designerSvgText", "text-anchor": "middle", "dominant-baseline": "middle" });
  svg.append(shape, text);
  stage.append(svg);
  const hint = element("p", "designer-hint", DESIGN_HINT);
  hint.id = "designerHint";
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
    choiceGroup("Schrift", "designerFont", DESIGN_FONTS, "designer-fonts", function (mark, item) {
      mark.classList.add("font-sample-" + item.id);
    }),
    choiceGroup("Folienfarbe", "designerColor", DESIGN_COLORS, "designer-colors", function (mark, item) {
      mark.classList.remove("designer-option-label");
      mark.classList.add("color-swatch", "swatch-" + item.id);
      mark.textContent = "";
      mark.setAttribute("aria-hidden", "true");
      mark.parentElement.classList.add("designer-swatch-option");
      const name = element("span", "swatch-name", item.label);
      mark.parentElement.append(name);
    }),
    choiceGroup("Größe", "designerSize", DESIGN_SIZES, "designer-sizes")
  );
  const actions = element("div", "designer-actions");
  actions.append(hint);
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
  actions.append(whatsapp, mail, save, cart, status);
  layout.append(stage, controls);
  panel.append(close, title, layout, actions);
  dialog.append(backdrop, panel);
  document.body.append(dialog);

  backdrop.addEventListener("click", closeDesigner);
  close.addEventListener("click", closeDesigner);
  area.addEventListener("input", function () {
    setStatus("");
    layoutPreview();
  });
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

function openDesigner(product, opener) {
  const config = designConfig(product);
  const dialog = document.getElementById("designerDialog");
  if (!config || !dialog) return;
  designState.product = product;
  designState.opener = opener || null;
  document.getElementById("designerTitle").textContent = "Selbst gestalten: " + product.name;
  const field = document.getElementById("designerText");
  field.value = "";
  field.rows = config.lines;
  field.maxLength = config.maxChars;
  dialog.querySelectorAll('input[name="designerFont"]').forEach(function (input, index) { input.checked = index === 0; });
  dialog.querySelectorAll('input[name="designerColor"]').forEach(function (input) { input.checked = input.value === "schwarz"; });
  dialog.querySelectorAll('input[name="designerSize"]').forEach(function (input) { input.checked = input.value === "mittel"; });
  drawMock(document.getElementById("designerShape"), config.type);
  setStatus("");
  dialog.classList.add("is-open");
  dialog.setAttribute("aria-hidden", "false");
  document.body.classList.add("designer-open");
  const ready = document.fonts && document.fonts.load
    ? Promise.all([
      document.fonts.load("400 48px Allura"),
      document.fonts.load("600 32px 'Open Sans'"),
      document.fonts.load("700 32px Montserrat"),
      document.fonts.load("500 32px Montserrat")
    ]).catch(function () { return null; })
    : Promise.resolve();
  ready.then(function () { layoutPreview(); });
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
  const font = selectedChoice("designerFont", DESIGN_FONTS);
  const color = selectedChoice("designerColor", DESIGN_COLORS);
  const size = selectedChoice("designerSize", DESIGN_SIZES);
  return { text: text, font: font, color: color, size: size };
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
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = DESIGN_VIEW.w * scale;
  canvas.height = DESIGN_VIEW.h * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    setStatus("Die Vorschau konnte nicht gespeichert werden.");
    return;
  }
  const family = payload.font.family;
  const load = document.fonts && document.fonts.load
    ? document.fonts.load(payload.font.weight + " " + (designState.fitted * scale) + "px " + family)
    : Promise.resolve();
  load.then(function () {
    ctx.fillStyle = "#fdf8f6";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.scale(scale, scale);
    paintCanvasMock(ctx, config.type);
    ctx.restore();
    const box = printBox(config.type);
    const lines = payload.text.split("\n");
    ctx.fillStyle = payload.color.hex;
    ctx.strokeStyle = "#3d3d3d";
    ctx.lineWidth = payload.color.light ? 3 : 0;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = payload.font.weight + " " + (designState.fitted * scale) + "px " + family;
    if ("letterSpacing" in ctx) ctx.letterSpacing = payload.font.spacing === "0" ? "0px" : "3px";
    const lineHeight = designState.fitted * scale * 1.12;
    const start = (box.y + box.h / 2) * scale - ((lines.length - 1) * lineHeight) / 2;
    lines.forEach(function (line, index) {
      const x = (box.x + box.w / 2) * scale;
      const y = start + index * lineHeight;
      if (payload.color.light) ctx.strokeText(line, x, y);
      ctx.fillText(line, x, y);
    });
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
