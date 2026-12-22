/* Startseite: Kleiderstange.
   Name, Schrift und Farbe erscheinen sofort auf den Teilen an der Stange.
   „… gestalten“ öffnet den vorhandenen Gestalter (designer.js) mit genau dieser Auswahl.
   Farben, Schriften und Preise kommen aus designer.js und products-data.js, nichts ist doppelt gepflegt.
   Ohne JavaScript bleibt die Stange sichtbar und die Knöpfe führen zu den Bereichsseiten. */
(function () {
  "use strict";

  var form = document.getElementById("plotForm");
  var input = document.getElementById("plotName");
  var rack = document.getElementById("rackList");
  if (!form || !input || !rack) return;
  if (typeof products === "undefined" || typeof MOCKUPS === "undefined" || typeof openDesigner !== "function") return;

  var PLACEHOLDER = "Dein Name";
  var MAX_CHARS = 24;
  var SHOWN_WIDTH = 420;
  var FOILS = { weiss: "#ffffff", schwarz: "#1c1c1c" };
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Bei der Jutetasche wird die Folienfarbe gewählt, die Tasche selbst ist aus Naturjute.
  var BAG_ID = 71;
  var BAG_FOILS = ["schwarz", "gold", "altrosa", "rosa", "silber", "weiss"];

  // Kleine Auswahl je Teil, die erste Farbe hängt schon an der Stange. Alle weiteren Farben zeigt der Gestalter.
  var PICKS = {
    19: ["bb-taxi-yellow", "bb-white", "bb-black", "bb-ocean-blue", "bb-burgundy", "bb-navy"],
    72: ["jh-burgundy2", "jh-arctic-white", "jh-deep-black", "jh-dusty-green", "jh-baby-pink", "jh-oxford-navy"],
    80: ["bz-white", "bz-powder-pink", "bz-dusty-blue", "bz-mint", "bz-lavender", "bz-soft-yellow"],
    74: ["po-bottle-green", "po-white", "po-black", "po-burgundy", "po-royal-blue", "po-navy"],
    81: ["lk-natural", "lk-white", "lk-babypink", "lk-babyblue", "lk-cherry", "lk-navy"],
    77: ["fl-navy", "fl-black", "fl-pure-grey", "fl-flame-red", "fl-purple", "fl-vivid-green"]
  };

  var FONTS = {};
  DESIGN_FONTS.forEach(function (font) {
    FONTS[font.id] = { family: "'" + font.family + "'", weight: font.weight || 400 };
  });

  /* ---------- Teile an der Stange ---------- */
  var pieces = [];
  rack.querySelectorAll(".rack-item").forEach(function (node) {
    var radio = node.querySelector("input");
    var id = Number(radio.value);
    var product = products.find(function (entry) { return entry.id === id; });
    var profile = product && product.designer ? MOCKUPS[product.designer.mockup] : null;
    if (!profile) { node.hidden = true; return; }
    var isBag = id === BAG_ID;
    var palette = isBag ? DESIGN_COLORS : profile.colors;
    var colors = ((isBag ? BAG_FOILS : PICKS[id]) || []).map(function (colorId) {
      return palette.find(function (color) { return color.id === colorId; });
    }).filter(Boolean);
    pieces.push({
      node: node,
      radio: radio,
      product: product,
      isBag: isBag,
      photo: isBag ? null : photoFor(profile, "vorne"),
      title: node.querySelector(".rack-title").textContent,
      image: node.querySelector("img"),
      print: node.querySelector(".rack-print"),
      text: node.querySelector(".rack-print text"),
      colors: colors,
      color: colors[0]
    });
  });
  if (!pieces.length) return;

  function current() {
    return pieces.find(function (piece) { return piece.radio.checked; }) || pieces[0];
  }

  // Weiße Folie auf dunklem Stoff, schwarze auf hellem
  function foilFor(color) {
    var rgb = hexRgb(color.hex);
    return (rgb.r * 0.299 + rgb.g * 0.587 + rgb.b * 0.114) / 255 > 0.55 ? "schwarz" : "weiss";
  }

  /* ---------- Name und Schrift ---------- */
  function cleanName() {
    return input.value.replace(/\s+/g, " ").trim().slice(0, MAX_CHARS);
  }

  function selectedFont() {
    var checked = form.querySelector('input[name="schrift"]:checked');
    return checked ? checked.value : "great-vibes";
  }

  // Schrift so groß wie möglich, ohne die Fläche für den Aufdruck zu verlassen
  function fitText(node) {
    node.style.fontSize = "56px";
    var box = node.getBBox();
    if (!box.width || !box.height) return;
    node.style.fontSize = Math.round(56 * Math.min(200 / box.width, 130 / box.height, 2)) + "px";
  }

  function renderName() {
    var text = cleanName() || PLACEHOLDER;
    var font = FONTS[selectedFont()];
    pieces.forEach(function (piece) {
      piece.text.textContent = text;
      piece.text.style.fontFamily = font.family;
      piece.text.style.fontWeight = String(font.weight);
      fitText(piece.text);
    });
  }

  // Beim Tippen steht der Name als Schneidelinie da, kurz danach wird er zur Folie.
  var cutTimer = 0;
  function cutName() {
    renderName();
    if (calm.matches) return;
    rack.classList.add("is-cutting");
    window.clearTimeout(cutTimer);
    cutTimer = window.setTimeout(function () { rack.classList.remove("is-cutting"); }, 450);
  }

  function loadFont() {
    var id = selectedFont();
    if (!document.fonts || !document.fonts.load) return;
    document.fonts.load(FONTS[id].weight + " 56px " + FONTS[id].family).then(function () {
      if (selectedFont() === id) renderName();
    }).catch(function () {});
  }

  input.addEventListener("input", cutName);
  form.querySelectorAll('input[name="schrift"]').forEach(function (radio) {
    radio.addEventListener("change", function () { cutName(); loadFont(); });
  });

  /* ---------- Farbe ---------- */
  var colorBox = document.getElementById("stageColors");
  var colorName = document.getElementById("stageColorName");
  var swatches = document.getElementById("stageSwatches");

  // Foto in voller Größe, wird nur zum Einfärben gebraucht
  function preload(piece) {
    if (piece.photo) loadPhoto(piece.photo.src);
  }

  // Gleiche Einfärbung wie im Gestalter (tintedPhoto)
  function paint(piece) {
    var color = piece.color;
    if (piece.isBag) {
      piece.print.style.color = color.hex;
      return;
    }
    var entry = loadPhoto(piece.photo.src);
    var show = function () {
      if (piece.color !== color) return;
      var full = tintedPhoto(piece.photo, color.hex);
      if (!full) return;
      // Für die Stange reicht eine kleine Fassung, die ist deutlich schneller gespeichert
      var canvas = document.createElement("canvas");
      canvas.width = SHOWN_WIDTH;
      canvas.height = Math.round(SHOWN_WIDTH * full.height / full.width);
      canvas.getContext("2d").drawImage(full, 0, 0, canvas.width, canvas.height);
      canvas.toBlob(function (blob) {
        if (!blob || piece.color !== color) return;
        var old = piece.blobUrl;
        piece.blobUrl = URL.createObjectURL(blob);
        piece.image.src = piece.blobUrl;
        piece.print.style.color = FOILS[foilFor(color)];
        if (old) URL.revokeObjectURL(old);
      }, "image/webp", 0.9);
    };
    if (entry.ready) show();
    else entry.img.addEventListener("load", show, { once: true });
  }

  function renderColors(piece) {
    document.getElementById("stageColorKind").textContent = piece.isBag ? "Folie" : "Farbe";
    colorName.textContent = piece.color.label;
    swatches.replaceChildren();
    piece.colors.forEach(function (color) {
      var label = document.createElement("label");
      var radio = document.createElement("input");
      var dot = document.createElement("span");
      radio.type = "radio";
      radio.name = "farbe";
      radio.value = color.id;
      radio.checked = color === piece.color;
      radio.setAttribute("aria-label", color.label);
      dot.style.backgroundColor = color.hex;
      label.title = color.label;
      label.append(radio, dot);
      swatches.appendChild(label);
      radio.addEventListener("change", function () {
        piece.color = color;
        colorName.textContent = color.label;
        paint(piece);
      });
    });
    colorBox.hidden = piece.colors.length < 2;
  }

  /* ---------- Teil wählen ---------- */
  var itemLine = document.getElementById("stageItem");
  var goButton = document.getElementById("plotGo");
  var allLink = document.getElementById("stageAll");

  function renderPiece(piece) {
    var strong = document.createElement("strong");
    strong.textContent = piece.title;
    itemLine.replaceChildren(strong, " ab " + piece.product.price.toFixed(2).replace(".", ",") + " €");
    goButton.textContent = piece.title + " gestalten";
    allLink.textContent = piece.isBag ? "Alle Taschen ansehen" : "Alle Kleidung ansehen";
    allLink.href = piece.isBag ? "/taschen/" : "/kleidung-gestalten/";
    renderColors(piece);
  }

  pieces.forEach(function (piece) {
    // Foto zum Einfärben schon holen, wenn jemand auf das Teil zeigt oder es wählt
    piece.node.addEventListener("pointerenter", function () { preload(piece); }, { once: true });
    piece.radio.addEventListener("change", function () {
      preload(piece);
      renderPiece(piece);
      pieces.forEach(function (other) { other.node.classList.remove("is-swinging"); });
      piece.node.classList.add("is-swinging");
      // Am Handy das gewählte Teil in die Mitte holen
      if (rack.scrollWidth > rack.clientWidth) {
        rack.scrollTo({
          left: piece.node.offsetLeft - (rack.clientWidth - piece.node.offsetWidth) / 2,
          behavior: calm.matches ? "auto" : "smooth"
        });
      }
    });
    piece.node.addEventListener("animationend", function () { piece.node.classList.remove("is-swinging"); });
  });

  /* ---------- Gestalter öffnen ---------- */
  function choose(name, value) {
    var radio = document.querySelector('#designerDialog input[name="' + name + '"][value="' + value + '"]');
    if (!radio || radio.checked) return;
    radio.checked = true;
    radio.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function openWithName(product, opener, piece) {
    openDesigner(product, opener);
    var field = document.getElementById("designerText");
    if (field) {
      field.value = cleanName().slice(0, field.maxLength > 0 ? field.maxLength : MAX_CHARS);
      field.dispatchEvent(new Event("input", { bubbles: true }));
    }
    choose("designerFont", selectedFont());
    if (!piece) return;
    if (piece.isBag) {
      choose("designerColor", piece.color.id);
    } else {
      choose("designerShirt", piece.color.id);
      choose("designerColor", foilFor(piece.color));
    }
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var piece = current();
    openWithName(piece.product, goButton, piece);
  });

  var bagLink = document.getElementById("bagGo");
  var bag = pieces.find(function (piece) { return piece.isBag; });
  if (bagLink && bag) {
    bagLink.addEventListener("click", function (event) {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      openWithName(bag.product, bagLink, bag);
    });
  }

  /* ---------- Weitere Schriften auf- und zuklappen (laden erst beim Aufklappen) ---------- */
  var more = document.getElementById("plotFontMore");
  var toggle = document.getElementById("plotFontToggle");
  if (more && toggle) {
    var syncToggle = function () {
      toggle.setAttribute("aria-expanded", String(!more.hidden));
      toggle.textContent = more.hidden ? "Alle 14 Schriften zeigen" : "Weniger Schriften zeigen";
    };
    more.hidden = !more.querySelector("input:checked");
    toggle.hidden = false;
    syncToggle();
    toggle.addEventListener("click", function () {
      more.hidden = !more.hidden;
      syncToggle();
    });
  }

  renderPiece(current());
  renderName();
  loadFont();
  // Das schon gewählte Teil erst holen, wenn die Farbfelder gebraucht werden könnten
  form.addEventListener("pointermove", function () { preload(current()); }, { once: true, passive: true });
  form.addEventListener("focusin", function () { preload(current()); }, { once: true });
})();
