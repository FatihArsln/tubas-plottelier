// Datenschutz-Hinweis: reine Information, keine Einwilligung nötig (keine Cookies, kein Tracking).
// Das Schließen wird nur lokal im Browser gemerkt, damit der Hinweis nicht bei jedem Seitenaufruf erscheint.
(function () {
  var KEY = "plottelier-hinweis-v1";
  try {
    if (window.localStorage.getItem(KEY) === "ok") return;
  } catch (e) { /* Speicher nicht verfügbar: Hinweis trotzdem zeigen */ }

  function show() {
    var box = document.createElement("div");
    box.className = "privacy-note";
    box.setAttribute("role", "region");
    box.setAttribute("aria-label", "Hinweis zum Datenschutz");

    var text = document.createElement("p");
    text.append("Diese Seite setzt keine Cookies und kein Tracking. Deine Auswahl wird nur in deinem Browser gespeichert. ");
    var link = document.createElement("a");
    link.href = "datenschutz.html";
    link.textContent = "Mehr im Datenschutz";
    text.append(link, ".");

    var button = document.createElement("button");
    button.type = "button";
    button.textContent = "Verstanden";
    button.addEventListener("click", function () {
      try { window.localStorage.setItem(KEY, "ok"); } catch (e) { /* ignorieren */ }
      box.remove();
    });

    box.append(text, button);
    document.body.append(box);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", show);
  } else {
    show();
  }
})();
