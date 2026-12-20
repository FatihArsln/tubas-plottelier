/* Startseite: Namensvorschau auf der Schneidematte.
   Der eingegebene Name erscheint als Schneidelinie in der gewählten Schrift.
   Die Schriften sind dieselben wie im Gestalter (designer.js, DESIGN_FONTS).
   „Auf der Jutetasche ansehen“ öffnet den Gestalter mit Name und Schrift.
   Ohne JavaScript schickt das Formular zur Taschen-Seite und alle Schriften sind sichtbar. */
(function () {
  "use strict";

  var form = document.getElementById("plotForm");
  var input = document.getElementById("plotName");
  var cut = document.getElementById("plotCut");
  if (!form || !input || !cut) return;

  var PLACEHOLDER = "Dein Name";
  var MAX_CHARS = 24;
  var BOX_W = 540;
  var BOX_H = 120;
  var cutTimer = 0;

  // Schriftfamilie und Stärke je Schrift, aus der Liste des Gestalters
  var FONTS = {};
  if (typeof DESIGN_FONTS !== "undefined") {
    DESIGN_FONTS.forEach(function (font) {
      FONTS[font.id] = { family: "'" + font.family + "'", weight: font.weight || 400 };
    });
  }
  var FALLBACK = { family: "'Great Vibes', cursive", weight: 400 };

  function selectedFont() {
    var checked = form.querySelector('input[name="schrift"]:checked');
    return checked ? checked.value : "great-vibes";
  }

  function fontFor(id) {
    return FONTS[id] || FALLBACK;
  }

  // Schrift so groß wie möglich, ohne die Matte zu verlassen.
  function fit() {
    cut.style.fontSize = "120px";
    var box;
    try { box = cut.getBBox(); } catch (e) { return; }
    if (!box.width || !box.height) return;
    var scale = Math.min(BOX_W / box.width, BOX_H / box.height, 2.2);
    cut.style.fontSize = Math.round(120 * scale) + "px";
  }

  function render(animate) {
    var text = input.value.replace(/\s+/g, " ").trim().slice(0, MAX_CHARS);
    var font = fontFor(selectedFont());
    cut.textContent = text || PLACEHOLDER;
    cut.classList.toggle("is-empty", !text);
    cut.style.fontFamily = font.family;
    cut.style.fontWeight = String(font.weight);
    fit();
    if (animate) {
      cut.classList.remove("is-cutting");
      window.clearTimeout(cutTimer);
      void cut.getBBox();
      cut.classList.add("is-cutting");
      cutTimer = window.setTimeout(function () { cut.classList.remove("is-cutting"); }, 950);
    }
  }

  function loadAndRender(id) {
    var font = fontFor(id);
    if (document.fonts && document.fonts.load) {
      document.fonts.load(font.weight + " 120px " + font.family).then(function () {
        if (selectedFont() === id) render(false);
      });
    }
  }

  input.addEventListener("input", function () { render(true); });
  form.querySelectorAll('input[name="schrift"]').forEach(function (radio) {
    radio.addEventListener("change", function () {
      render(true);
      loadAndRender(radio.value);
    });
  });

  // Weitere Schriften auf- und zuklappen (deren Schriftdateien laden erst beim Aufklappen)
  var more = document.getElementById("plotFontMore");
  var toggle = document.getElementById("plotFontToggle");
  if (more && toggle) {
    if (!more.querySelector("input:checked")) {
      more.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
    }
    toggle.hidden = false;
    var syncLabel = function () {
      toggle.textContent = more.hidden ? "Alle 14 Schriften zeigen" : "Weniger Schriften zeigen";
    };
    syncLabel();
    toggle.addEventListener("click", function () {
      more.hidden = !more.hidden;
      toggle.setAttribute("aria-expanded", String(!more.hidden));
      syncLabel();
    });
  }

  form.addEventListener("submit", function (event) {
    if (typeof openDesigner !== "function" || typeof products === "undefined") return;
    var bag = products.find(function (product) { return product.category === "taschen" && product.designerLead; });
    if (!bag) return;
    event.preventDefault();
    openDesigner(bag, document.getElementById("plotGo"));
    var field = document.getElementById("designerText");
    if (field) {
      field.value = input.value.trim().slice(0, field.maxLength > 0 ? field.maxLength : MAX_CHARS);
      field.dispatchEvent(new Event("input", { bubbles: true }));
    }
    var font = document.querySelector('#designerDialog input[name="designerFont"][value="' + selectedFont() + '"]');
    if (font && !font.checked) {
      font.checked = true;
      font.dispatchEvent(new Event("change", { bubbles: true }));
    }
  });

  render(false);
  loadAndRender(selectedFont());
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { render(false); });
  }
})();
