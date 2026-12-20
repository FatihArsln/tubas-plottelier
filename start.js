/* Startseite: Namensvorschau auf der Schneidematte.
   Der eingegebene Name erscheint als Schneidelinie. „Auf der Jutetasche ansehen“
   öffnet den vorhandenen Gestalter (designer.js) mit Name und Schrift.
   Ohne JavaScript schickt das Formular zur Taschen-Seite. */
(function () {
  "use strict";

  var form = document.getElementById("plotForm");
  var input = document.getElementById("plotName");
  var cut = document.getElementById("plotCut");
  var svg = document.getElementById("plotMatSvg");
  if (!form || !input || !cut || !svg) return;

  var PLACEHOLDER = "Dein Name";
  var MAX_CHARS = 24;
  var BOX_W = 540;
  var BOX_H = 120;
  var FAMILIES = {
    "great-vibes": "'Great Vibes', cursive",
    "playfair-display": "'Playfair Display', Georgia, serif",
    "bebas-neue": "'Bebas Neue', Impact, sans-serif"
  };
  var cutTimer = 0;
  // Merkt sich, welcher Knopf gedrückt wurde (falls der Browser event.submitter nicht kennt)
  var lastButton = null;
  form.querySelectorAll('button[type="submit"]').forEach(function (button) {
    button.addEventListener("click", function () { lastButton = button; });
  });

  function selectedFont() {
    var checked = form.querySelector('input[name="schrift"]:checked');
    return checked ? checked.value : "great-vibes";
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
    cut.textContent = text || PLACEHOLDER;
    cut.classList.toggle("is-empty", !text);
    cut.style.fontFamily = FAMILIES[selectedFont()] || FAMILIES["great-vibes"];
    fit();
    if (animate) {
      cut.classList.remove("is-cutting");
      window.clearTimeout(cutTimer);
      // kurz neu ansetzen, damit die Linie bei jeder Eingabe neu „geschnitten“ wird
      void cut.getBBox();
      cut.classList.add("is-cutting");
      cutTimer = window.setTimeout(function () { cut.classList.remove("is-cutting"); }, 950);
    }
  }

  input.addEventListener("input", function () { render(true); });
  form.querySelectorAll('input[name="schrift"]').forEach(function (radio) {
    radio.addEventListener("change", function () { render(true); });
  });

  form.addEventListener("submit", function (event) {
    if (typeof openDesigner !== "function" || typeof products === "undefined") return;
    // Welcher Knopf gedrückt wurde: Jutetasche oder T-Shirt
    var button = event.submitter || lastButton || document.getElementById("plotGo");
    lastButton = null;
    var shirt = button && button.value === "shirt";
    var target = products.find(function (product) {
      if (shirt) return product.category === "kleidung-gestalten" && product.designer && product.designer.type === "shirt";
      return product.category === "taschen" && product.designerLead;
    });
    if (!target) return;
    event.preventDefault();
    openDesigner(target, button);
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
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(function () { render(false); });
    // Die Schriften der Vorschau laden erst, wenn sie gebraucht werden.
    Object.keys(FAMILIES).forEach(function (id) {
      document.fonts.load("120px " + FAMILIES[id].split(",")[0]).then(function () {
        if (selectedFont() === id) render(false);
      });
    });
  }
})();
